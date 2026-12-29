import {
  assessedSubjects,
  subjectPacks,
} from "../../../packages/validation/subjectPacks";
import {
  studyGroups,
  studyTopics,
} from "../../../packages/validation/curriculum";
import packs, { pack } from "./packs";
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
app.route("/packs", packs);
app.get("/", async (c) => {
  const page = Number(c.req.query("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
    refuse(400, "Invalid page.");
  const category = Number(c.req.query("category") || 0),
    difficulty = c.req.query("level") || "",
    size = Number(c.req.query("draw") || 0);
  if (
    !Number.isSafeInteger(category) ||
    category < 0 ||
    !["", "Easy", "Medium", "Hard"].includes(difficulty) ||
    ![0, 10, 20, 30, 50, 100].includes(size)
  )
    refuse(400, "Invalid practice filters.");
  const args: unknown[] = [],
    where = ["published=1", "archived=0", "reviewer IS NOT NULL"];
  if (!category) where.push("json_extract(doc,'$.category')<>29");
  if (category) {
    where.push(
      "json_extract(doc,'$.category') IN (WITH RECURSIVE branch(id) AS (SELECT ? UNION ALL SELECT t.id FROM taxonomy t JOIN branch b ON t.parent=b.id) SELECT id FROM branch)",
    );
    args.push(category);
  }
  if (difficulty) {
    where.push("json_extract(doc,'$.difficulty')=?");
    args.push(difficulty);
  }
  const language = c.req.query("language") || "";
  if (language) {
    if (!["en", "hi", "roman"].includes(language))
      refuse(400, "Invalid language.");
    where.push("content_language=?");
    args.push(language);
  }
  const q = (c.req.query("q") ?? "").trim().slice(0, 120);
  if (q) {
    where.push("instr(lower(json_extract(doc,'$.title')),?)");
    args.push(q.toLowerCase());
  }
  const subject = (c.req.query("subject") ?? "").trim();
  if (subject) {
    if (subject.length > 80 || subject.includes(","))
      refuse(400, "Invalid subject.");
    const canonical =
      assessedSubjects.find((x) => x.toLowerCase() === subject.toLowerCase()) ??
      subject;
    const labels = studyGroups.get(canonical) ?? [canonical];
    const supplements = [
      ...new Set(labels.flatMap((label) => subjectPacks.get(label) ?? [])),
    ];
    where.push(
      "(" +
        labels
          .map(() => "instr(','||lower(json_extract(doc,'$.tags'))||',',?)=1")
          .join(" OR ") +
        (supplements.length
          ? " OR b.id IN (SELECT ot.source FROM official_tests ot JOIN content_packs p ON p.published_work=ot.work WHERE p.id IN (SELECT value FROM json_each(?)))"
          : "") +
        ")",
    );
    args.push(...labels.map((label) => "," + label.toLowerCase() + ","));
    if (supplements.length) args.push(JSON.stringify(supplements));
  }
  const topic = c.req.query("topic")?.trim();
  if (topic) {
    if (!studyTopics.get(subject)?.includes(topic))
      refuse(400, "Choose a topic within the selected subject.");
    where.push("instr(','||lower(json_extract(doc,'$.tags'))||',',?)>0");
    args.push("," + topic.toLowerCase() + ",");
  }
  const filter = where.join(" AND ");
  if (size) {
    const u = requireUser(c);
    await limit(c, "practice-draw", u.id, 60, 60);
    const { results } = await sql(
      c,
      "SELECT b.id FROM official_bank b LEFT JOIN practice_seen s ON s.question=b.id AND s.owner=? WHERE " +
        filter +
        " ORDER BY s.seen IS NOT NULL,s.seen,random() LIMIT ?",
      u.id,
      ...args,
      size,
    ).all<{ id: string }>();
    if (results.length < size)
      refuse(
        400,
        "Only " +
          results.length +
          " matching questions. Choose fewer or broaden your filters.",
      );
    return ok(c, { ids: results.map((r) => r.id) });
  }
  const { results } = await sql(
    c,
    "SELECT b.id,b.doc FROM official_bank b WHERE " +
      filter +
      " ORDER BY updated DESC,id LIMIT 11 OFFSET ?",
    ...args,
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
        .max(50),
      pack: z
        .strictObject({
          id: z.string().max(100),
          revision: z.string().length(64),
        })
        .optional(),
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
  const batch = x.pack ? await pack(c, x.pack.id) : null;
  if (
    batch &&
    (!publish ||
      batch.revision !== x.pack?.revision ||
      batch.title !== x.title ||
      batch.rows.length !== x.items.length ||
      batch.rows.some(
        (r, i) => r.id !== x.items[i]?.id || x.items[i]?.version !== 1,
      ))
  )
    refuse(409, "Review the exact pack before publication.");
  const input = JSON.stringify(x.items);
  const match =
    ` FROM official_bank b JOIN json_each(?) j ON b.id=json_extract(j.value,'$.id') AND b.version=json_extract(j.value,'$.version') WHERE archived=0 AND ` +
    (approve
      ? "reviewer IS NULL AND (editor<>? OR ?='super_admin')"
      : publish
        ? "reviewer IS NOT NULL AND published=0"
        : "published=1");
  const args = approve ? [input, u.id, u.role] : [input];
  const list = batch
    ? { results: batch.rows.map((r) => ({ doc: JSON.stringify(r.doc) })) }
    : await sql(c, "SELECT b.doc" + match + " ORDER BY j.key", ...args).all<{
        doc: string;
      }>();
  if (list.results.length !== x.items.length)
    refuse(409, "Check versions, approval status and review permissions.");
  const questions = list.results.map((r) => question.parse(JSON.parse(r.doc)));
  if (approve || publish) await validTerms(c, questions);
  const work = crypto.randomUUID(),
    release = crypto.randomUUID();
  // The audit insert is the transaction gate. Recheck every selected version at write time.
  const event = crypto.randomUUID();
  const ops = [
    ...(batch
      ? [
          sql(
            c,
            "UPDATE content_packs SET published_work=NULL WHERE id=? AND revision=? AND published_work IS NULL AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mfa=1 AND strong_at>=unixepoch()-600 AND expires_at>unixepoch())",
            batch.id,
            batch.revision,
            u.session,
          ),
          sql(
            c,
            "INSERT INTO official_bank(id,doc,fingerprint,editor,reviewer) SELECT json_extract(value,'$.id'),json_extract(value,'$.doc'),json_extract(value,'$.fingerprint'),?,? FROM json_each(?) WHERE changes()>0",
            u.id,
            u.id,
            batch.payload,
          ),
          sql(
            c,
            "INSERT INTO audit(actor,action,detail,reason) SELECT ?,'official_approve',?,? WHERE changes()>0",
            u.id,
            JSON.stringify({
              pack: batch.id,
              revision: batch.revision,
              items: x.items,
            }),
            x.reason,
          ),
        ]
      : []),
    sql(
      c,
      "INSERT INTO audit(actor,action,detail,reason) SELECT ?,?,?,? WHERE " +
        (batch ? "changes()>0 AND " : "") +
        "(SELECT count(*)" +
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
      ...blankQuiz(batch?.category ?? questions[0]!.category),
      difficulty: batch?.difficulty ?? questions[0]!.difficulty,
      title: x.title,
      access: "public",
      ...(batch
        ? {
            duration: batch.minutes,
            penalty: batch.penalty,
            mix: true,
            shuffle: true,
            instructions:
              batch.language === "hi"
                ? "सभी प्रश्न हल करें। संख्यात्मक उत्तर में केवल संख्या लिखें। जमा करने के बाद समाधान देखें।"
                : batch.language === "roman"
                  ? "Sabhi sawaal hal karein. Sankhya wale uttar mein sirf sankhya likhein. Jama karne ke baad hal dekhein."
                  : "Attempt all questions. For numerical responses enter only the number. Review worked solutions after submission.",
          }
        : {}),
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
  if (batch)
    ops.push(
      sql(
        c,
        "UPDATE content_packs SET published_work=? WHERE id=? AND changes()>0",
        work,
        batch.id,
      ),
    );
  const results = await c.env.DB.batch(ops);
  if (!results.at(-1)!.meta.changes)
    refuse(409, "Selection changed. Reload the bank.");
  return ok(c, { release: publish ? release : null });
});
export default app;
