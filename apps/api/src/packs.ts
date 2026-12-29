import { Hono } from "hono";
import { z } from "zod";
import {
  type App,
  type C,
  requireUser,
  limit,
  body,
  sql,
  ok,
  refuse,
} from "./core";
import { digest } from "./security";
import { fp, validTerms } from "./studio";
import { question } from "../../../packages/validation/studio";
// Immutable v2 identities. Keep the original preview for editorial remediation.
const holds = new Map([
  [
    "wn-programming-concepts-easy-1",
    "Entertainment billing and dated search services under programming",
  ],
  [
    "wn-information-management-easy-1",
    "Calendar and appraisal meanings need subject review",
  ],
  ["wn-concepts-and-reasoning-easy-1", "Atomic structure under reasoning"],
  ["wn-measurements-and-units-easy-1", "Financial reserves under units"],
  ["wn-civics-and-public-institutions-easy-1", "Laws of motion under civics"],
  ["wn-civics-and-public-institutions-hard-1", "Laws of motion under civics"],
  [
    "wn-work-and-organisations-easy-1",
    "Family circumstances under workplace studies",
  ],
  [
    "wn-people-and-environment-easy-1",
    "Particle physics under people and environment",
  ],
]);
const app = new Hono<App>();
const authorize = (c: C) => {
  const u = requireUser(c, "operations.read");
  if (u.role !== "super_admin")
    refuse(403, "Only the Super Admin may install packs.");
  return u;
};
app.get("/coverage", async (c) => {
  requireUser(c, "operations.read");
  const [counts, queue, tests, live, staged] = await c.env.DB.batch([
    sql(
      c,
      `SELECT t.name,t.id,json_extract(b.doc,'$.difficulty') level,json_extract(b.doc,'$.type') format,
 b.content_language language,
 count(b.id) total,sum(b.published) published,count(b.reviewer) approved
 FROM taxonomy t LEFT JOIN official_bank b ON json_extract(b.doc,'$.category')=t.id AND b.archived=0 WHERE t.retired=0 GROUP BY t.id,level,format,language ORDER BY t.id`,
    ),
    sql(
      c,
      "SELECT p.id,p.title,p.language,p.difficulty,p.minutes,p.penalty,p.revision,p.category,t.name,json_array_length(p.payload) n FROM content_packs p JOIN taxonomy t ON t.id=p.category WHERE published_work IS NULL ORDER BY p.id",
    ),
    sql(c, "SELECT count(*) n FROM releases WHERE official=1 AND state='live'"),
    sql(
      c,
      "SELECT p.id,p.revision,p.title,p.category,t.name FROM content_packs p JOIN taxonomy t ON t.id=p.category JOIN releases r ON r.work=p.published_work WHERE r.official=1 AND r.state='live' ORDER BY p.id",
    ),
    sql(
      c,
      `SELECT json_extract(j.value,'$.doc.category') category,json_extract(j.value,'$.doc.difficulty') difficulty,p.language,count(*) n, CASE WHEN p.id LIKE 'course-native-%' OR p.id LIKE 'course-sql-%' THEN 'Authored' WHEN p.id LIKE 'course-%' THEN 'Adapted' WHEN p.id LIKE 'wn-%' OR p.id LIKE 'vocab-%' OR p.id='applied-memory' THEN 'Terminology' WHEN p.id LIKE 'history-%' THEN 'Award facts' WHEN p.id LIKE 'rules-%' OR p.id LIKE 'js-trace-%' OR p.id LIKE 'cross-%' OR p.id LIKE 'dice-%' THEN 'Variations' ELSE 'Authored' END origin
 FROM content_packs p JOIN json_each(p.payload) j WHERE p.published_work IS NULL GROUP BY 1,2,3,5`,
    ),
  ]);
  return ok(c, {
    staged: staged!.results,
    live: live!.results,
    counts: counts!.results,
    queue: (queue!.results as { id: string }[]).map((p) => ({
      ...p,
      hold: holds.get(p.id),
    })),
    tests: (tests!.results[0] as { n: number }).n,
  });
});
export async function pack(c: C, id: string, preview = false) {
  authorize(c);
  const hold = holds.get(id);
  if (hold && !preview) refuse(409, "Editorial hold. " + hold);
  const p = await sql(
    c,
    "SELECT * FROM content_packs WHERE id=? AND published_work IS NULL",
    id,
  ).first<{
    id: string;
    title: string;
    category: number;
    language: string;
    difficulty: string;
    minutes: number;
    penalty: number;
    payload: string;
    revision: string;
  }>();
  if (!p) refuse(409, "Pack unavailable or already installed.");
  const revision = await digest(
    JSON.stringify([
      p.id,
      p.title,
      p.category,
      p.difficulty,
      p.language,
      p.minutes,
      p.penalty,
      p.payload,
    ]),
  );
  if (revision !== p.revision) refuse(409, "Pack changed. Rebuild and review.");
  const rows = z
    .array(
      z.strictObject({ id: z.uuid(), fingerprint: z.string(), doc: question }),
    )
    .min(1)
    .max(50)
    .parse(JSON.parse(p.payload));
  await validTerms(
    c,
    rows.map((r) => r.doc),
  );
  const keys = new Set<string>();
  for (const r of rows) {
    if (
      keys.has(r.id) ||
      keys.has(r.fingerprint) ||
      (r.doc.category !== p.category &&
        !(p.category === 22 && p.id.startsWith("cross-"))) ||
      (r.doc.difficulty !== p.difficulty && !/^(applied|course)-/.test(p.id)) ||
      r.doc.explanation.trim().length < 12 ||
      !r.doc.source.trim() ||
      r.doc.answers.some(
        (a) =>
          a.trim().toLowerCase() === r.doc.explanation.trim().toLowerCase(),
      ) ||
      !r.doc.tags.split(",").includes("lang:" + p.language) ||
      (await fp(r.doc)) !== r.fingerprint
    )
      refuse(409, "Invalid or duplicate row in pack.");
    keys.add(r.id);
    keys.add(r.fingerprint);
  }
  if (
    await sql(
      c,
      "SELECT 1 FROM json_each(?) j JOIN official_bank b ON b.fingerprint=json_extract(j.value,'$.fingerprint') OR b.id=json_extract(j.value,'$.id') LIMIT 1",
      p.payload,
    ).first()
  )
    refuse(409, "This pack overlaps an existing question.");
  return { ...p, rows };
}
app.get("/validate", async (c) => {
  const p = await pack(c, c.req.query("id") ?? "");
  return ok(c, {
    revision: p.revision,
    rows: p.rows.map(({ id }) => ({ id })),
  });
});
app.get("/preview", async (c) => {
  const p = await pack(c, c.req.query("id") ?? "", true);
  return ok(c, {
    revision: p.revision,
    rows: p.rows.map((r) => ({ id: r.id, doc: r.doc })),
  });
});
app.post("/withdraw", async (c) => {
  const u = authorize(c);
  await limit(c, "official-review", u.id, 60, 60);
  const x = await body(
    c,
    z.strictObject({
      id: z.string().max(100),
      revision: z.string().length(64),
      reason: z.string().trim().min(4).max(300),
      confirm: z.literal(true),
    }),
  );
  const result = await c.env.DB.batch([
    sql(
      c,
      `INSERT INTO audit(actor,action,detail,reason)
 SELECT ?,'official_withdraw',json_object('pack',p.id,'work',p.published_work,'revision',p.revision),?
 FROM content_packs p WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM releases WHERE work=p.published_work AND state='live' AND official=1)
 AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mfa=1 AND strong_at>=unixepoch()-600 AND expires_at>unixepoch())`,
      u.id,
      x.reason,
      x.id,
      x.revision,
      u.session,
    ),
    sql(
      c,
      `UPDATE official_bank SET published=0 WHERE changes()>0 AND published=1 AND id IN
 (SELECT source FROM official_tests JOIN content_packs ON published_work=work WHERE content_packs.id=? AND revision=?) RETURNING id`,
      x.id,
      x.revision,
    ),
  ]);
  if (!result[1]!.results.length)
    refuse(409, "Already withdrawn or no longer current.");
  return ok(c, { withdrawn: result[1]!.results.length });
});
export default app;
