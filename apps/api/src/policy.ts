import { z } from "zod";
import {
  daily,
  config,
  achievements,
} from "../../../packages/validation/arena";
import {
  modes,
  survival,
  compatibility,
  type Settings,
} from "../../../packages/validation/arcade";
import { type Question } from "../../../packages/validation/studio";
import { sql, refuse, local, type C } from "./core";
const allowance = z.int().min(0).max(999999);
export const settings = z.strictObject({
  registration: z.boolean(),
  publication: z.boolean(),
  ai: z.boolean(),
  live: z.boolean(),
  gaming: z.boolean(),
  publicGames: z.boolean(),
  challenge: z.boolean(),
  hiddenBadges: z
    .array(z.enum(achievements))
    .max(achievements.length)
    .default([]),
  disabled: z.array(z.enum(modes)).max(8),
  quota: allowance,
  globalLimit: allowance,
  daily: config.safeExtend({
    capacity: z.literal(1),
    public: z.literal(false),
    count: z.literal(5),
  }),
});
const cap = (s: string | undefined, n: number) =>
  s && /^\d{1,6}$/.test(s) ? Number(s) : n;
export async function current(c: C) {
  const row = await sql(
    c,
    "SELECT version,doc FROM platform WHERE id=1",
  ).first<{ version: number; doc: string }>();
  return {
    version: row?.version ?? 0,
    doc: settings.parse(
      row
        ? JSON.parse(row.doc)
        : {
            registration: true,
            publication: true,
            ai: true,
            live: true,
            gaming: true,
            publicGames: true,
            challenge: true,
            disabled: [],
            daily,
            quota: cap(c.env.AI_DAILY, 200),
            globalLimit: cap(c.env.AI_GLOBAL, 1000),
          },
    ),
  };
}
const cache = new WeakMap<C, Promise<z.infer<typeof settings>>>();
export function policy(c: C) {
  if (!cache.has(c))
    cache.set(
      c,
      current(c).then(({ doc }) =>
        local(c.env)
          ? doc
          : {
              ...doc,
              quota: Math.min(10, doc.quota),
              globalLimit: Math.min(15, doc.globalLimit),
            },
      ),
    );
  return cache.get(c)!;
}
// Only reviewed items explicitly tagged for public game use are eligible.
const pool = ` FROM official_bank b JOIN taxonomy t ON t.id=json_extract(b.doc,'$.category')
 WHERE b.archived=0 AND b.reviewer IS NOT NULL AND t.retired=0 AND b.published=1 AND json_extract(doc,'$.image')=''
 AND json_extract(doc,'$.type') IN ('single','short','boolean')`;
const gameType =
  "CASE WHEN json_extract(doc,'$.type')='single' AND json_extract(doc,'$.code')<>'' THEN 'code' WHEN json_extract(doc,'$.type')='single' AND instr(','||lower(replace(json_extract(doc,'$.tags'),' ',''))||',',',math,')>0 THEN 'math' ELSE json_extract(doc,'$.type') END";
const topic = "substr(t.name,1,35)||' # '||t.id||' '||" + gameType;
const localized = topic + "||' · '||b.content_language";
const levelsSQL = ["Easy", "Medium", "Hard"]
  .map(
    (level) =>
      "min(60,sum(json_extract(doc,'$.difficulty')='" + level + "')) " + level,
  )
  .join(",");
export async function collections(c: C) {
  return (
    await sql(
      c,
      `SELECT 'Reviewed' category,${topic} topic,min(60,count(*)) size,${gameType} type,'' language,${levelsSQL}${pool} GROUP BY t.id,type UNION ALL SELECT 'Reviewed',${localized},min(60,count(*)),${gameType} type,b.content_language,${levelsSQL}${pool} AND b.content_language<>'unknown' GROUP BY t.id,type,b.content_language ORDER BY topic LIMIT 600`,
    ).all()
  ).results;
}
export async function curated(c: C, s: Settings) {
  if (s.category !== "Reviewed") return null;
  const match =
    pool +
    " AND " +
    (/ · (en|hi|roman)$/.test(s.topic) ? localized : topic) +
    "=?";
  const select =
    s.mode === survival
      ? "SELECT doc FROM official_bank WHERE id IN (SELECT b.id" +
        match +
        " ORDER BY row_number() OVER (PARTITION BY json_extract(doc,'$.difficulty') ORDER BY random()) LIMIT ?)"
      : "SELECT doc FROM official_bank WHERE id IN (SELECT b.id" +
        match +
        " AND json_extract(doc,'$.difficulty')=? ORDER BY random() LIMIT ?) ORDER BY random()";
  const rows = await sql(
    c,
    select,
    s.topic,
    ...(s.mode === survival ? [] : [s.difficulty]),
    s.count,
  ).all<{ doc: string }>();
  const qs = rows.results.map((r) => JSON.parse(r.doc) as Question);
  if (s.mode === survival) {
    const order = ["Easy", "Medium", "Hard"];
    qs.sort(
      (a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty),
    );
  }
  const error = compatibility(s.mode, qs);
  if (qs.length !== s.count || error)
    refuse(400, error || "Choose a smaller set or reload available topics.");
  return qs;
}
