import { Hono } from "hono";
import { z } from "zod";
import { body, sql, ok, requireUser, limit, refuse, type App } from "./core";
import {
  question,
  blankQuiz,
  quiz,
  publishIssue,
} from "../../../packages/validation/studio";
import { validTerms, safe } from "./studio";
import { policy } from "./policy";
const app = new Hono<App>();
app.get("/", async (c) => {
  const page = Number(c.req.query("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
    refuse(400, "Invalid page.");
  const { results } = await sql(
    c,
    "SELECT id,doc FROM official_bank WHERE published=1 AND archived=0 AND reviewer IS NOT NULL AND instr(lower(json_extract(doc,'$.title')),?) ORDER BY updated DESC,id LIMIT 11 OFFSET ?",
    (c.req.query("q") ?? "").slice(0, 120).toLowerCase(),
    (page - 1) * 10,
  ).all<{ id: string; doc: string }>();
  return ok(c, {
    more: results.length > 10,
    rows: results
      .slice(0, 10)
      .map((r) => ({ id: r.id, doc: safe(question.parse(JSON.parse(r.doc))) })),
  });
});
app.post("/review", async (c) => {
  const u = requireUser(c, "operations.read");
  await limit(c, "official-review", u.id, 60, 60);
  const x = await body(
    c,
    z.strictObject({
      items: z
        .array(z.strictObject({ id: z.uuid(), version: z.int().positive() }))
        .min(1)
        .max(10),
      action: z.enum(["approve", "publish", "withdraw"]),
      title: z.string().trim().min(1).max(120).optional(),
      reason: z.string().trim().min(4).max(300),
      confirm: z.literal(true),
    }),
  );
  const publish = x.action === "publish",
    approve = x.action === "approve";
  if (!approve && u.role !== "super_admin")
    refuse(403, "Only the Super Admin may publish or withdraw a test.");
  if (publish && (!x.title || !(await policy(c)).publication))
    refuse(403, "Enter a title and check publication availability.");
  if (new Set(x.items.map((t) => t.id)).size !== x.items.length)
    refuse(400, "Select distinct questions.");
  const input = JSON.stringify(x.items);
  const match =
    ` FROM official_bank b JOIN json_each(?) j ON b.id=json_extract(j.value,'$.id') AND b.version=json_extract(j.value,'$.version') WHERE archived=0 AND ` +
    (approve
      ? "reviewer IS NULL AND (editor<>? OR ?='super_admin')"
      : publish
        ? "reviewer IS NOT NULL AND published=0"
        : "published=1");
  const args = approve ? [input, u.id, u.role] : [input];
  const list = await sql(
    c,
    "SELECT b.doc" + match + " ORDER BY j.key",
    ...args,
  ).all<{ doc: string }>();
  if (list.results.length !== x.items.length)
    refuse(409, "Check versions, approval status and review permissions.");
  const questions = list.results.map((r) => question.parse(JSON.parse(r.doc)));
  if (approve || publish) await validTerms(c, questions);
  const work = crypto.randomUUID(),
    release = crypto.randomUUID();
  // The audit insert is the transaction gate. Recheck every selected version at write time.
  const event = crypto.randomUUID();
  const ops = [
    sql(
      c,
      "INSERT INTO audit(actor,action,detail,reason) SELECT ?,?,?,? WHERE (SELECT count(*)" +
        match +
        ")=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND expires_at>unixepoch() AND mfa=1)",
      u.id,
      "official_" + x.action,
      JSON.stringify({
        event,
        items: x.items,
        work: publish ? work : undefined,
      }),
      x.reason,
      ...args,
      x.items.length,
      u.session,
    ),
    sql(
      c,
      "UPDATE official_bank SET " +
        (approve ? "reviewer=?" : "published=?") +
        " WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?)) AND changes()>0",
      approve ? u.id : +publish,
      input,
    ),
  ];
  if (publish) {
    const items = questions.map((q) => ({
      id: crypto.randomUUID(),
      version: 1,
      marks: q.marks,
    }));
    const doc = quiz.parse({
      ...blankQuiz(questions[0]!.category),
      difficulty: questions[0]!.difficulty,
      title: x.title,
      access: "public",
      attempts: 100,
      items,
    });
    if (publishIssue(doc)) refuse(400, "Check the selected questions.");
    // Hidden snapshot rows stay outside personal libraries. Scoring reads their immutable revisions.
    ops.push(
      sql(
        c,
        "INSERT INTO works(id,owner,kind,doc) SELECT ?,?,'quiz',? WHERE changes()>0",
        work,
        u.id,
        JSON.stringify(doc),
      ),
      sql(
        c,
        "INSERT INTO works(id,owner,kind,doc,deleted) SELECT json_extract(j.value,'$.id'),?,'question',b.doc,1 FROM json_each(?) j JOIN official_bank b ON b.id=json_extract(j.value,'$.source') WHERE changes()>0",
        u.id,
        JSON.stringify(items.map((t, i) => ({ ...t, source: x.items[i]!.id }))),
      ),
      sql(
        c,
        "INSERT INTO official_tests SELECT ?,json_extract(value,'$.id') FROM json_each(?) WHERE changes()>0",
        work,
        input,
      ),
      sql(
        c,
        "INSERT INTO releases(id,work,version,access,state,reviewer,reason,official) SELECT ?,?,1,'public','live',?,?,1 WHERE changes()>0",
        release,
        work,
        u.id,
        x.reason,
      ),
    );
  }
  const [r] = await c.env.DB.batch(ops);
  if (!r!.meta.changes) refuse(409, "Selection changed. Reload the bank.");
  return ok(c, { release: publish ? release : null });
});
export default app;
