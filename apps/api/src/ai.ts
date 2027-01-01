import { Hono } from "hono";
import { z } from "zod";
import {
  type App,
  type C,
  ok,
  refuse,
  sql,
  body,
  limit,
  local,
  staff,
} from "./core";
import { owner, validTerms, fp, duplicates } from "./studio";
import {
  blankQuiz,
  question,
  normal,
} from "../../../packages/validation/studio";
import {
  settings,
  type Draft,
  type Settings,
  type Item,
} from "../../../packages/validation/ai";
import { model, prepare, provider, InvalidOutput } from "./generation";
const app = new Hono<App>();
const base = { id: z.uuid(), version: z.int().positive() };
const index = z.int().min(0).max(99);
const conflict = () =>
  refuse(409, "The draft changed or is generating. Reopen it from history.");
type Stored = Omit<Draft, "settings" | "items"> & {
  settings: string;
  items: string;
  lease: number;
};
const day = () => Math.floor(Date.now() / 86400000);
import { policy } from "./policy";
async function read(c: C, id: string, version?: number): Promise<Draft> {
  const row = await sql(
    c,
    "SELECT id,version,settings,items,status,goal,updated,quiz,lease FROM ai_drafts WHERE owner=? AND id=?",
    owner(c),
    id,
  ).first<Stored>();
  if (!row) return refuse(404, "Draft unavailable.");
  const busy = row.lease > Date.now() / 1000;
  if (version !== undefined && (version !== row.version || busy))
    return conflict();
  const { lease, ...rest } = row;
  return {
    ...rest,
    busy,
    status: lease ? (busy ? "Generating" : "Interrupted") : row.status,
    settings: JSON.parse(row.settings) as Settings,
    items: JSON.parse(row.items) as Item[],
  };
}
app.use("*", async (c, next) => {
  if (!local(c.env) && !c.env.AI)
    return refuse(503, "AI Studio is unavailable.");
  const uid = owner(c);
  if (!c.get("user")?.verified) refuse(403, "Verify your account first.");
  if (c.req.method === "POST")
    await limit(
      c,
      c.req.path.endsWith("/generate") ? "ai-generation" : "ai-edit",
      uid,
      c.req.path.endsWith("/generate") ? 240 : 90,
      60,
    );
  await next();
});
app.get("/", async (c) => {
  const uid = owner(c),
    page = Number(c.req.query("page") ?? 0);
  if (!Number.isSafeInteger(page) || page < 0 || page > 100000)
    refuse(400, "Invalid page.");
  const rows = await sql(
    c,
    `SELECT id,updated,goal,CASE WHEN lease>unixepoch() THEN 'Generating' WHEN lease>0 THEN 'Interrupted' ELSE status END status,json_array_length(items) size,json_extract(settings,'$.title') title,json_extract(settings,'$.subject') subject,json_extract(settings,'$.language') language,json_extract(settings,'$.difficulty') difficulty FROM ai_drafts WHERE owner=? ORDER BY updated DESC,rowid DESC LIMIT 16 OFFSET ?`,
    uid,
    page * 15,
  ).all();
  const usage = await sql(
    c,
    "SELECT count(*) total,coalesce(sum(owner=?),0) used FROM ai_usage WHERE day=?",
    uid,
    day(),
  ).first<{ used: number; total: number }>();
  const u = c.get("user")!;
  return ok(c, {
    rows: rows.results.slice(0, 15),
    more: rows.results.length > 15,
    page,
    model: model(c),
    processing: local(c.env) ? "local" : "cloudflare",
    enabled: (await policy(c)).ai,
    capacity: usage!.total < (await policy(c)).globalLimit,
    quota: (await policy(c)).quota,
    used: usage!.used,
    global:
      staff(u.role) && u.mfa
        ? { limit: (await policy(c)).globalLimit, used: usage!.total }
        : undefined,
  });
});
app.get("/:id", async (c) => ok(c, await read(c, c.req.param("id"))));
app.post("/new", async (c) => {
  const p = await body(c, z.strictObject({ id: z.uuid(), settings }));
  await validTerms(c, [blankQuiz(p.settings.category)]);
  await sql(
    c,
    "INSERT OR IGNORE INTO ai_drafts(id,owner,settings,goal) VALUES(?,?,?,?)",
    p.id,
    owner(c),
    JSON.stringify(p.settings),
    p.settings.count,
  ).run();
  return ok(c, await read(c, p.id));
});
app.post("/delete", async (c) => {
  const p = await body(c, z.strictObject(base));
  const result = await sql(
    c,
    "DELETE FROM ai_drafts WHERE owner=? AND id=? AND version=? AND lease<=unixepoch()",
    owner(c),
    p.id,
    p.version,
  ).run();
  if (!result.meta.changes) return conflict();
  return ok(c);
});
app.post("/generate", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...base,
      replace: index.optional(),
      add: z.boolean().optional(),
      source: z.string().trim().max(24000),
      instructions: z.string().trim().max(600),
      consent: z.literal(true),
      processing: local(c.env)
        ? z.literal("local").optional()
        : z.literal("cloudflare"),
    }),
  );
  const d = await read(c, p.id, p.version),
    s = d.settings,
    uid = owner(c);
  if (s.method !== "Topic" && !p.source)
    return refuse(400, "Provide the original material again to continue.");
  if (p.replace !== undefined && (!d.items[p.replace] || p.add))
    return refuse(400, "Choose one question.");
  if (
    p.replace === undefined &&
    (d.items.length >= 100 || (!p.add && d.items.length >= d.goal))
  )
    return refuse(400, "Question target reached.");
  const engine = provider(c),
    slot = p.replace ?? d.items.length,
    prior = d.items.map((i) => i.doc);
  const token = crypto.randomUUID(),
    today = day();
  const [, claim] = await c.env.DB.batch([
    sql(
      c,
      "UPDATE ai_drafts SET lease=0,token=NULL,status='Interrupted' WHERE owner=? AND lease>0 AND lease<=unixepoch()",
      uid,
    ),
    sql(
      c,
      `UPDATE ai_drafts SET token=?,lease=unixepoch()+130,status='Generating',version=version+1 WHERE id=? AND owner=? AND version=? AND NOT EXISTS(SELECT 1 FROM ai_drafts WHERE owner=? AND lease>0)
 AND (SELECT count(*) FROM ai_usage WHERE day=? AND owner=?)<? AND (SELECT count(*) FROM ai_usage WHERE day=?)<?`,
      token,
      d.id,
      uid,
      d.version,
      uid,
      today,
      uid,
      (await policy(c)).quota,
      today,
      (await policy(c)).globalLimit,
    ),
    sql(
      c,
      "INSERT INTO ai_usage(id,owner,day) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM ai_drafts WHERE token=? AND id=?)",
      token,
      uid,
      today,
      token,
      d.id,
    ),
  ]);
  if (!claim!.meta.changes) {
    const totals = await sql(
      c,
      "SELECT count(*) total,coalesce(sum(owner=?),0) used FROM ai_usage WHERE day=?",
      uid,
      today,
    ).first<{ total: number; used: number }>();
    if (
      totals!.total >= (await policy(c)).globalLimit ||
      totals!.used >= (await policy(c)).quota
    ) {
      c.header(
        "Retry-After",
        String((today + 1) * 86400 - Math.floor(Date.now() / 1000)),
      );
      return refuse(
        429,
        "Daily AI allowance used. Existing drafts remain editable.",
      );
    }
    return conflict();
  }
  let error = "",
    outcome = "accepted";
  let fingerprint = "";
  try {
    const previous = local(c.env)
      ? await sql(
          c,
          "SELECT json_extract(j.value,'$.doc.title') title FROM ai_drafts a,json_each(a.items) j WHERE a.owner=? AND a.id<>? AND json_extract(a.settings,'$.subject')=? ORDER BY a.updated DESC LIMIT 5",
          uid,
          d.id,
          s.subject,
        ).all<{ title: string }>()
      : undefined;
    const prepared = prepare(
      s,
      slot,
      p.source,
      p.instructions,
      prior,
      d.version,
      previous?.results.map((r) => r.title) ?? [],
    );
    const doc = prepared.parse(await engine.generate(prepared.request));
    const hash = await fp(doc);
    if (
      (await duplicates(c, [hash]))[0] ||
      (await sql(
        c,
        "SELECT 1 FROM ai_seen WHERE owner=? AND fingerprint=?",
        uid,
        hash,
      ).first()) ||
      (await sql(
        c,
        "SELECT 1 FROM ai_drafts a,json_each(a.items) j WHERE a.owner=? AND a.id<>? AND lower(trim(json_extract(j.value,'$.doc.title')))=lower(?) LIMIT 1",
        uid,
        d.id,
        doc.title,
      ).first()) ||
      (await sql(
        c,
        "SELECT 1 FROM practice p,json_each(p.questions) j WHERE p.owner=? AND lower(trim(json_extract(j.value,'$.title')))=lower(?) LIMIT 1",
        uid,
        doc.title,
      ).first())
    )
      throw new InvalidOutput(
        "This prompt already exists in your history or bank. Try another subtopic.",
      );
    fingerprint = hash;
    d.items[slot] = { doc };
    d.goal = Math.max(d.goal, d.items.length);
  } catch (e) {
    outcome = e instanceof InvalidOutput ? "invalid" : "failed";
    error =
      e instanceof InvalidOutput
        ? (e.message || "The model returned invalid output.") +
          " Saved questions are intact. Continue to retry."
        : "Generation unavailable. Try later.";
  }
  const status = error
    ? d.items.length
      ? "Partial"
      : "Failed"
    : d.items.length < d.goal
      ? "Partial"
      : "Review";
  const [write] = await c.env.DB.batch([
    sql(
      c,
      "UPDATE ai_drafts SET status=?,items=?,goal=?,lease=0,token=NULL,updated=unixepoch() WHERE id=? AND owner=? AND token=?",
      status,
      JSON.stringify(d.items),
      d.goal,
      d.id,
      uid,
      token,
    ),
    sql(
      c,
      "INSERT OR IGNORE INTO ai_seen(owner,fingerprint,draft) SELECT ?,?,? WHERE ?<>'' AND EXISTS (SELECT 1 FROM ai_drafts WHERE id=? AND version=? AND lease=0)",
      uid,
      fingerprint,
      d.id,
      fingerprint,
      d.id,
      d.version + 1,
    ),
    sql(c, "UPDATE ai_usage SET outcome=? WHERE id=?", outcome, token),
  ]);
  if (!write!.meta.changes) return conflict();
  return ok(c, { draft: await read(c, d.id), error, outcome });
});
app.post("/edit", async (c) => {
  const p = await body(
    c,
    z.strictObject({ ...base, index, doc: question.optional() }),
  );
  const d = await read(c, p.id, p.version);
  if (!d.items[p.index]) return conflict();
  if (p.doc) {
    const doc = p.doc;
    if (
      doc.image ||
      !["single", "boolean", "multiple"].includes(doc.type) ||
      d.items.some(
        (i, n) => n !== p.index && normal(i.doc.title) === normal(doc.title),
      )
    )
      return refuse(400, "Use a distinct choice question without an image.");
    await validTerms(c, [doc]);
    d.items[p.index] = { doc };
  } else {
    d.items.splice(p.index, 1);
    d.goal = Math.max(1, d.goal - 1);
  }
  if (new TextEncoder().encode(JSON.stringify(d.items)).length > 1400000)
    return refuse(400, "Shorten this draft before saving.");
  const change = await sql(
    c,
    "UPDATE ai_drafts SET items=?,goal=?,version=version+1,status='Edited',updated=unixepoch() WHERE id=? AND owner=? AND version=? AND lease<=unixepoch()",
    JSON.stringify(d.items),
    d.goal,
    d.id,
    owner(c),
    d.version,
  ).run();
  if (!change.meta.changes) return conflict();
  return ok(c, await read(c, d.id));
});
app.post("/save", async (c) => {
  const p = await body(
    c,
    z.strictObject({
      ...base,
      selected: z.array(index).min(1).max(100),
      quiz: z.boolean(),
      reviewed: z.literal(true),
    }),
  );
  const d = await read(c, p.id, p.version),
    uid = owner(c);
  if (
    new Set(p.selected).size !== p.selected.length ||
    p.selected.some((i) => !d.items[i])
  )
    return refuse(400, "Check the selection.");
  if (p.quiz && p.selected.length > 50)
    return refuse(
      400,
      "Hosted quizzes support 50 questions. Practice up to 100 or select a smaller quiz.",
    );
  const chosen = p.selected.map((i) => d.items[i]!);
  const quiz = {
    ...blankQuiz(d.settings.category),
    title: d.settings.title,
    difficulty:
      d.settings.difficulty === "Mixed"
        ? ("Medium" as const)
        : d.settings.difficulty,
  };
  await validTerms(c, [quiz, ...chosen.map((i) => i.doc)]);
  const fresh = chosen.filter((i) => !i.bank);
  const keys = await Promise.all(fresh.map((i) => fp(i.doc)));
  if (keys.length && (await duplicates(c, keys)).some(Boolean))
    return refuse(
      409,
      "A selected prompt already exists in your bank. Edit or deselect it.",
    );
  for (const i of fresh) i.bank = crypto.randomUUID();
  const batch = fresh.map((i, n) => ({
    key: i.bank!,
    kind: "question",
    doc: i.doc as unknown,
    hash: keys[n] as string | null,
  }));
  if (p.quiz) {
    quiz.items = chosen.map((i) => ({
      id: i.bank!,
      version: 1,
      marks: i.doc.marks,
    }));
    const existing = chosen.filter((i) => !fresh.includes(i));
    if (existing.length) {
      const found = await sql(
        c,
        "SELECT count(*) n FROM works WHERE owner=? AND deleted=0 AND archived=0 AND id IN (SELECT value FROM json_each(?))",
        uid,
        JSON.stringify(existing.map((i) => i.bank)),
      ).first<number>("n");
      if (found !== existing.length)
        return refuse(
          409,
          "Restore the archived questions or deselect unavailable ones.",
        );
    }
    d.quiz = crypto.randomUUID();
    batch.push({ key: d.quiz, kind: "quiz", doc: quiz, hash: null });
  }
  const token = crypto.randomUUID();
  const writes = [
    sql(
      c,
      "UPDATE ai_drafts SET items=?,quiz=?,version=version+1,updated=unixepoch(),status='Saved',token=? WHERE id=? AND owner=? AND version=? AND lease<=unixepoch()",
      JSON.stringify(d.items),
      d.quiz ?? null,
      token,
      d.id,
      uid,
      d.version,
    ),
    ...batch.map((i) =>
      sql(
        c,
        "INSERT INTO works(id,kind,owner,doc,fingerprint) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM ai_drafts WHERE id=? AND token=?)",
        i.key,
        i.kind,
        uid,
        JSON.stringify(i.doc),
        i.hash,
        d.id,
        token,
      ),
    ),
  ];
  const result = await c.env.DB.batch(writes).catch(() =>
    refuse(
      409,
      "Could not save the selection. Check for duplicate prompts and retry.",
    ),
  );
  if (!result[0]!.meta.changes) return conflict();
  return ok(c, await read(c, d.id));
});
export default app;
