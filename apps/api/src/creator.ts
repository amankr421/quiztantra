import { Hono } from "hono";
import { z } from "zod";
import {
  avatars,
  blueprint,
  settings,
  compatibility,
  rapid,
  survival,
  memory,
  word,
  type Draft,
  type Mode,
} from "../../../packages/validation/arcade";
import { source } from "../../../packages/validation/practice";
import { pass, type Rules } from "../../../packages/validation/arena";
import {
  body,
  ok,
  refuse,
  sql,
  requireUser,
  limit,
  type App,
  type C,
} from "./core";
import { owner } from "./studio";
import { material } from "./practice";
import { catalog, library, shuffle } from "./subjects";
import { readGame, utc } from "./game";
import { digest } from "./security";
import { policy, curated, collections } from "./policy";
const app = new Hono<App>();
const id = z.uuid(),
  version = z.int().positive();
export async function identityCode() {
  const invite = Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
  ).join("");
  return {
    invite,
    id: (await digest("arena:" + invite)).slice(0, 32).toUpperCase(),
  };
}
async function get(c: C, key: string, review = false) {
  const row = await sql(
    c,
    "SELECT id,version,status,doc FROM blueprints WHERE id=? AND " +
      (review
        ? "owner<>? AND status='Pending'"
        : "owner=? AND status<>'Archived'"),
    key,
    owner(c),
  ).first<Omit<Draft, "doc"> & { doc: string }>();
  if (!row) return refuse(404, "Game unavailable.");
  return { ...row, doc: blueprint.parse(JSON.parse(row.doc)) };
}
app.get("/catalog", async (c) => {
  const uid = owner(c);
  await limit(c, "game-catalog", uid, 90, 60);
  const sources = await sql(
    c,
    `SELECT CASE kind WHEN 'quiz' THEN 'Quiz' ELSE 'Bank' END kind,id,json_extract(doc,'$.title') title,1 version,1 size FROM works WHERE owner=? AND NOT EXISTS(SELECT 1 FROM official_tests WHERE work=works.id) AND deleted=0 AND archived=0 UNION ALL SELECT 'AI',id,json_extract(settings,'$.title'),version,json_array_length(items) FROM ai_drafts WHERE owner=? AND json_array_length(items)>0`,
    uid,
    uid,
  ).all();
  const drafts = await sql(
    c,
    "SELECT id,version,status,json_extract(doc,'$.title') title FROM blueprints WHERE owner=? AND status<>'Archived' ORDER BY updated DESC",
    uid,
  ).all();
  return ok(c, {
    sources: sources.results,
    drafts: drafts.results,
    topics: [...catalog, ...(await collections(c))],
  });
});
app.post("/import", async (c) => {
  await limit(c, "game-source", owner(c), 60, 60);
  const x = await body(
    c,
    z.union([
      z.strictObject({ settings }),
      z.strictObject({ source, reviewed: z.literal(true) }),
    ]),
  );
  return ok(
    c,
    "source" in x
      ? await material(c, x.source)
      : ((await curated(c, x.settings)) ?? (await library(x.settings))),
  );
});
app.post("/design", async (c) => {
  const uid = owner(c);
  await limit(c, "game-save", uid, 50, 60);
  const {
    doc,
    id: key,
    version: v,
  } = await body(
    c,
    z.strictObject({
      doc: blueprint,
      id,
      version: z.int().nonnegative(),
      reviewed: z.literal(true),
    }),
  );
  const issue = compatibility(doc.settings.mode, doc.items);
  if (issue || doc.items.length < doc.settings.count)
    return refuse(400, issue || "Add more items or reduce the count.");
  const status = doc.settings.public ? "Pending" : "Private";
  const r = v
    ? await sql(
        c,
        "UPDATE blueprints SET version=version+1,doc=?,status=?,updated=unixepoch() WHERE id=? AND owner=? AND version=? AND status<>'Archived'",
        JSON.stringify(doc),
        status,
        key,
        uid,
        v,
      ).run()
    : await sql(
        c,
        "INSERT OR IGNORE INTO blueprints VALUES(?,?,1,?,?,unixepoch())",
        key,
        uid,
        JSON.stringify(doc),
        status,
      ).run();
  if (!r.meta.changes)
    return refuse(409, "Game changed. Reopen it before editing.");
  return ok(c, await get(c, key));
});
app.get("/design/:id", async (c) => ok(c, await get(c, c.req.param("id"))));
app.post("/archive", async (c) => {
  const x = await body(c, z.strictObject({ id, version }));
  if (
    !(
      await sql(
        c,
        "UPDATE blueprints SET status='Archived' WHERE id=? AND version=? AND owner=?",
        x.id,
        x.version,
        owner(c),
      ).run()
    ).meta.changes
  )
    return refuse(409, "Reopen this game.");
  return ok(c);
});
app.get("/queue", async (c) => {
  const uid = requireUser(c, "content.review").id;
  return ok(
    c,
    (
      await sql(
        c,
        "SELECT id,version,json_extract(doc,'$.title') title FROM blueprints WHERE status='Pending' AND owner<>? ORDER BY updated LIMIT 30",
        uid,
      ).all()
    ).results,
  );
});
app.get("/queue/:id", async (c) => {
  requireUser(c, "content.review");
  return ok(c, await get(c, c.req.param("id"), true));
});
app.post("/decision", async (c) => {
  const uid = requireUser(c, "content.review").id;
  const x = await body(
    c,
    z.strictObject({
      id,
      version,
      reason: z.string().trim().min(4).max(300),
      status: z.enum(["Approved", "Rejected"]),
    }),
  );
  const [r] = await c.env.DB.batch([
    sql(
      c,
      "INSERT OR IGNORE INTO game_reviews SELECT id,version,?,?,unixepoch(),? FROM blueprints WHERE id=? AND version=? AND owner<>? AND status='Pending'",
      uid,
      x.status,
      x.reason,
      x.id,
      x.version,
      uid,
    ),
    sql(
      c,
      "UPDATE blueprints SET status=? WHERE id=? AND version=? AND status='Pending' AND EXISTS(SELECT 1 FROM game_reviews WHERE id=? AND version=? AND decision=? AND moderator=?)",
      x.status,
      x.id,
      x.version,
      x.id,
      x.version,
      x.status,
      uid,
    ),
  ]);
  if (!r!.meta.changes) return refuse(409, "Review expired.");
  return ok(c);
});
app.post("/identity", async (c) => {
  const uid = owner(c);
  await limit(c, "gamer-name", uid, 12, 60);
  const x = await body(
    c,
    z.strictObject({
      name: z
        .string()
        .trim()
        .regex(/^[A-Za-z][A-Za-z0-9_]{2,19}$/),
      avatar: z.enum(avatars),
    }),
  );
  if (
    /admin|system|moderator|staff|support|quiztantra|official|root|player/i.test(
      x.name
        .replaceAll("_", "")
        .replaceAll("0", "o")
        .replaceAll("1", "i")
        .replaceAll("4", "a")
        .replaceAll("5", "s"),
    )
  )
    return refuse(400, "Choose a non-reserved player name.");
  if (await sql(c, "SELECT 1 FROM game_members WHERE owner=?", uid).first())
    return refuse(409, "Finish or leave active games before renaming.");
  const [r] = await c.env.DB.batch([
    sql(
      c,
      "INSERT OR IGNORE INTO gamer VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name,avatar=excluded.avatar WHERE NOT EXISTS(SELECT 1 FROM gamer WHERE name=? AND owner<>?)",
      uid,
      x.name,
      x.avatar,
      x.name,
      uid,
    ),
    sql(
      c,
      "UPDATE players SET alias=(SELECT name FROM gamer WHERE owner=?) WHERE owner=? AND EXISTS(SELECT 1 FROM gamer WHERE owner=?)",
      uid,
      uid,
      uid,
    ),
  ]);
  if (!r!.meta.changes) return refuse(409, "That name is taken.");
  return ok(c);
});
const launch = z.strictObject({
  password: pass,
  source: z.union([
    z.strictObject({ settings }),
    z.strictObject({ id, version, solo: z.boolean() }),
    z.strictObject({ previous: z.string().length(32), retry: z.boolean() }),
  ]),
});
export async function launchGame(c: C, uid: string, alias: string) {
  const { source: x, password } = await body(c, launch);
  let spec: import("../../../packages/validation/arcade").Spec, qs;
  if ("previous" in x) {
    const m = await readGame(c.env.DB, x.previous),
      p = m?.players.find((a) => a.uid === uid);
    if (!m || !p || m.phase !== "finished" || !m.config.spec)
      return refuse(403, "Finish a game first.");
    if (m.config.spec.custom && m.players[0] !== p && !x.retry)
      return refuse(403, "Only the creator can host this custom game.");
    qs = m.questions.filter((_, i) => !x.retry || !p.answers[i]?.hit);
    if (!qs.length) return refuse(400, "No missed items.");
    spec = {
      ...m.config.spec,
      custom: true,
      public: false,
      capacity: x.retry ? 1 : m.config.capacity,
      count: qs.length,
    };
  } else if ("settings" in x) {
    const s = x.settings;
    if (
      ![5, 10, 15, 20, 30, 45, 60, 90, 120].includes(s.seconds) ||
      (s.seconds === 120 && s.mode !== rapid && s.mode !== memory)
    )
      return refuse(400, "Choose a supported clock.");
    if (s.mode === rapid && ![30, 60, 90, 120].includes(s.seconds))
      return refuse(400, "Choose a Rapid Fire duration.");
    if (s.mode === memory && ![4, 6, 8].includes(s.count))
      return refuse(400, "Choose 4, 6 or 8 pairs.");
    const size = catalog.find(
      (t) => t.topic === s.topic && t.category === s.category,
    )?.size;
    spec = {
      ...s,
      count: (s.mode === rapid || s.mode === survival) && size ? size : s.count,
      positive: 1,
      negative: 0,
      lives: 3,
      custom: false,
      title: s.mode,
      description: "",
      instant: true,
    };
    qs = (await curated(c, spec)) ?? (await library(spec));
  } else {
    const d = await get(c, x.id);
    if (d.version !== x.version)
      return refuse(409, "Reopen the current version.");
    if (!x.solo && d.doc.settings.public && d.status !== "Approved")
      return refuse(
        403,
        "Public hosting requires moderator approval. You can play solo now.",
      );
    const s = d.doc.settings;
    spec = {
      ...s,
      title: d.doc.title,
      description: d.doc.description,

      custom: true,
      capacity: x.solo ? 1 : s.capacity,
      public: !x.solo && s.public,
    };
    qs = (s.shuffle ? shuffle(d.doc.items) : d.doc.items).slice(0, s.count);
    if (s.mix) for (const q of qs) if (q.type === "single") shuffle(q.options);
  }
  const rules = await policy(c);
  if (
    rules.disabled.includes(spec.mode) ||
    (!rules.publicGames && spec.custom && spec.public)
  )
    return refuse(403, "Hosting is paused for this game.");
  const issue = compatibility(spec.mode as Mode, qs);
  if (issue) return refuse(400, issue);
  if (spec.mode === word)
    qs.sort((a, b) => a.answers[0]!.length - b.answers[0]!.length);
  const { invite, id: key } = await identityCode();
  const config: Rules = {
    category: spec.category,
    topic: spec.topic,
    difficulty: spec.difficulty,
    count: qs.length,
    seconds: spec.seconds,
    capacity: spec.capacity,
    public: spec.public,
    spec,
  };
  const game = await c.env.GAMES.getByName(key).act(
    key,
    uid,
    alias,
    undefined,
    {
      config,
      questions: qs,
      invite,
      day: utc(),
      ranked: !spec.custom,
      password:
        password && spec.capacity > 1
          ? await c.env.HASHER.getByName("game-" + key).encode(password)
          : "",
    },
  );
  if (!game || typeof game === "string")
    return refuse(409, "Try creating again.");
  return ok(c, game);
}
export default app;
