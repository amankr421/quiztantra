import { Hono } from "hono";
import { z } from "zod";
import { type App, type C, requireUser, sql, ok, refuse } from "./core";
import { digest } from "./security";
import { fp, validTerms } from "./studio";
import { question } from "../../../packages/validation/studio";
const app = new Hono<App>();
const authorize = (c: C) => {
  const u = requireUser(c, "operations.read");
  if (u.role !== "super_admin")
    refuse(403, "Only the Super Admin may install packs.");
  return u;
};
app.get("/coverage", async (c) => {
  requireUser(c, "operations.read");
  const [counts, queue, tests] = await c.env.DB.batch([
    sql(
      c,
      `SELECT t.name,t.id,json_extract(b.doc,'$.difficulty') level,json_extract(b.doc,'$.type') format,
 CASE WHEN instr(','||json_extract(b.doc,'$.tags')||',',',lang:hi,') THEN 'hi' WHEN instr(','||json_extract(b.doc,'$.tags')||',',',lang:en,') THEN 'en' ELSE 'unknown' END language,
 count(b.id) total,sum(b.published) published,count(b.reviewer) approved
 FROM taxonomy t LEFT JOIN official_bank b ON json_extract(b.doc,'$.category')=t.id AND b.archived=0 WHERE t.retired=0 GROUP BY t.id,level,format,language ORDER BY t.id`,
    ),
    sql(
      c,
      "SELECT id,title,language,difficulty,minutes,penalty,json_array_length(payload) n FROM content_packs WHERE published_work IS NULL ORDER BY id LIMIT 100",
    ),
    sql(c, "SELECT count(*) n FROM releases WHERE official=1 AND state='live'"),
  ]);
  return ok(c, {
    counts: counts!.results,
    queue: queue!.results,
    tests: (tests!.results[0] as { n: number }).n,
  });
});
export async function pack(c: C, id: string) {
  authorize(c);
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
      r.doc.category !== p.category ||
      r.doc.difficulty !== p.difficulty ||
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
app.get("/preview", async (c) => {
  const p = await pack(c, c.req.query("id") ?? "");
  return ok(c, {
    revision: p.revision,
    rows: p.rows.map((r) => ({ id: r.id, doc: r.doc })),
  });
});
export default app;
