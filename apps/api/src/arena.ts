import creator, { identityCode, launchGame } from "./creator";
import { modes, type RecordRow } from "../../../packages/validation/arcade";
import { Hono } from "hono";
import { z } from "zod";
import { body, limit, ok, sql, refuse, type App, type C } from "./core";
import { owner } from "./studio";
import { digest, random } from "./security";
import {
  boards,
  subjects,
  code,
  config,
  move,
  pass,
  type Listing,
  type Profile,
} from "../../../packages/validation/arena";
import { readGame, present, utc } from "./game";

import { dailyQuestions } from "./discovery";
import { policy } from "./policy";
const app = new Hono<App>();
app.route("/", creator);
app.post("/launch", async (c) => {
  const { uid, alias } = await player(c, "launch", 30);
  return launchGame(c, uid, alias);
});
async function player(c: C, scope: string, max: number) {
  const uid = owner(c);
  await limit(c, "arena-" + scope, uid, max, 60);
  const get = () =>
    sql(
      c,
      "SELECT coalesce((SELECT name FROM gamer WHERE owner=players.owner),alias) alias FROM players WHERE owner=?",
      uid,
    ).first<string>("alias");
  let alias = await get();
  if (!alias) {
    await sql(
      c,
      "INSERT OR IGNORE INTO players VALUES(?,'Player '||upper(hex(randomblob(5))))",
      uid,
    ).run();
    alias = await get();
  }
  if (!alias) return refuse(503, "Try again.");
  return { uid, alias };
}
const address = async (invite: string) =>
  (await digest("arena:" + invite)).slice(0, 32).toUpperCase();
const room = (c: C, id: string) => c.env.GAMES.getByName(id);
function response(c: C, result: unknown) {
  if (typeof result === "string") return refuse(409, result);
  return ok(c, result);
}
type Row = Omit<Listing, "config"> & { config: string };
const listing = (r: Row): Listing => ({ ...r, config: JSON.parse(r.config) });
const columns = "g.code,g.config,g.seats,g.locked,g.phase";
async function open(c: C) {
  return (
    await sql(
      c,
      "SELECT " +
        columns +
        " FROM games g WHERE phase='lobby' AND public=1 AND wake>? AND seats<json_extract(config,'$.capacity')" +
        " ORDER BY wake LIMIT 50",
      Date.now(),
    ).all<Row>()
  ).results.map(listing);
}
app.post("/create", async (c) => {
  const { uid, alias } = await player(c, "create", 12);
  const { rules, password, match } = await body(
    c,
    z.strictObject({ rules: config, password: pass, match: z.boolean() }),
  );
  if ((await policy(c)).disabled.includes("Quiz Battle"))
    refuse(403, "New battles are paused.");
  const { invite, id } = await identityCode();
  if (match) {
    if (password || !rules.public)
      return refuse(400, "Matchmaking needs an open public room.");
    const queue = room(c, "queue-" + (await digest(JSON.stringify(rules))));
    return response(c, await queue.pair(uid, alias, rules, id, invite));
  }
  return response(
    c,
    await room(c, id).act(id, uid, alias, undefined, {
      config: rules,
      invite,
      ranked: false,
      day: utc(),
      password: password
        ? await c.env.HASHER.getByName("game-" + id).encode(password)
        : "",
    }),
  );
});
app.post("/daily", async (c) => {
  const { uid, alias } = await player(c, "daily", 15);
  const { challenge, daily } = await policy(c);
  if (!challenge) refuse(403, "Daily Challenge is paused.");
  const day = utc(),
    key = (await digest("daily:" + uid + day)).slice(0, 32).toUpperCase();
  const ranked = !(await sql(
    c,
    "SELECT 1 FROM activity WHERE owner=? AND event=?",
    uid,
    key,
  ).first());
  const id = ranked ? key : random().slice(0, 32).toUpperCase();
  return response(
    c,
    await room(c, id).act(id, uid, alias, undefined, {
      config: daily,
      questions: await dailyQuestions(c, daily, day),
      ranked,
      day,
      password: "",
    }),
  );
});
app.post("/move", async (c) => {
  const { id: raw, input } = await body(
    c,
    z.strictObject({ id: code, input: move }),
  );
  const join = input.action === "join";
  const id = join && raw.length <= 12 ? await address(raw) : raw;
  const { uid, alias } = await player(
    c,
    join ? "join" : "play",
    join ? 35 : 480,
  );
  if (
    join &&
    raw.length > 12 &&
    !(await sql(c, "SELECT 1 FROM games WHERE code=? AND public=1", id).first())
  )
    return refuse(403, "Use the invitation code.");
  if (join && input.password) await limit(c, "arena-pass-" + id, uid, 10, 60);
  return response(c, await room(c, id).act(id, uid, alias, input));
});
function roomCode(c: C) {
  const id = code.safeParse(c.req.param("id"));
  if (!id.success) return refuse(400, "Check the room code.");
  return id.data;
}
app.get("/game/:id", async (c) => {
  const id = roomCode(c),
    uid = owner(c);
  await limit(c, "arena-read", uid, 600, 60);
  const m = await readGame(c.env.DB, id);
  if (!m) return refuse(404, "Room expired or unavailable.");
  const view = present(m, uid);
  if (!view) return refuse(403, "Join this room first.");
  if (m.phase !== "finished" && m.until <= Date.now())
    return response(c, await room(c, id).act(id, uid, view.me));
  return ok(c, view);
});
app.get("/stream/:id", async (c) => {
  const id = roomCode(c),
    uid = owner(c);
  if (
    c.req.header("Origin") !== c.env.ORIGIN ||
    c.req.header("Upgrade")?.toLowerCase() !== "websocket"
  )
    return refuse(403, "Upgrade denied.");
  await limit(c, "arena-socket", uid, 50, 60);
  if (
    !(await sql(
      c,
      "SELECT 1 FROM game_members WHERE code=? AND owner=?",
      id,
      uid,
    ).first())
  )
    return refuse(403, "Membership required.");
  return room(c, id).fetch("https://game.invalid/", {
    headers: { Upgrade: "websocket" },
  });
});
const offset = z.coerce.number().int().min(0).max(100000).catch(0);
app.get("/board", async (c) => {
  const uid = owner(c);
  await limit(c, "arena-board", uid, 90, 60);
  const type = z.enum(boards).catch("Daily").parse(c.req.query("type"));
  const date = new Date(),
    day = utc();
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  const since =
    type === "Weekly"
      ? utc(+date)
      : type === "Monthly"
        ? day.slice(0, 7) + "-01"
        : day;
  const custom = type.startsWith("Custom "),
    game = custom ? type.slice(7) : type;
  const byGame = modes.some((m) => m === game);
  const challenge = type === "Daily Challenge";
  const filter = challenge
    ? "kind='Daily' AND day=?"
    : type === "Battles"
      ? "outcome IN ('Win','Draw','Loss') AND kind NOT LIKE 'Custom %' AND xp>0"
      : type === "All time"
        ? "xp>0"
        : subjects.some((x) => x === type)
          ? "xp>0 AND category=? AND kind NOT LIKE 'Custom %'"
          : "day>=? AND xp>0";
  const args = byGame
    ? [game, +custom]
    : filter.includes("?")
      ? [filter.includes("category") ? type : since]
      : [];
  const points = challenge
    ? "max(hits)"
    : type === "Battles"
      ? "sum(outcome='Win')"
      : "sum(xp)";
  const skip = offset.parse(c.req.query("offset"));
  const { results } = await sql(
    c,
    `WITH scores AS (SELECT owner,${byGame ? "max(score)" : points} points,min(at) first_at FROM activity ${byGame ? "JOIN records USING(owner,event) WHERE mode=? AND custom=?" : "WHERE " + filter} AND NOT EXISTS(SELECT 1 FROM exclusions e WHERE e.owner=activity.owner AND e.event=activity.event) GROUP BY owner), ranked AS (SELECT alias,owner,points,row_number() OVER(ORDER BY points DESC,first_at,alias) position FROM scores JOIN players USING(owner)) SELECT alias,points,position,owner=? mine FROM ranked WHERE owner=? OR position BETWEEN ? AND ? ORDER BY position`,
    ...args,
    uid,
    uid,
    skip + 1,
    skip + 11,
  ).all<{ alias: string; points: number; position: number; mine: number }>();
  const page = results.filter(
    (r) => r.position > skip && r.position <= skip + 11,
  );
  return ok(c, {
    mine: results.find((x) => x.mine)?.position ?? null,
    more: page.length > 10,
    rows: page
      .slice(0, 10)
      .map(({ alias, points, position }) => ({ alias, points, position })),
  });
});
app.get("/profile", async (c) => {
  const { uid, alias } = await player(c, "profile", 80);
  const today = utc(),
    skip = offset.parse(c.req.query("offset"));
  const kind = z
    .enum([
      "Daily",
      "Battle",
      "Practice",
      "All",
      ...modes,
      ...modes.map((m) => "Custom " + m),
    ])
    .catch("All")
    .parse(c.req.query("kind"));
  const history = (
    await sql(
      c,
      "SELECT event,kind,category,day,hits,total,outcome,xp FROM activity WHERE owner=?" +
        (kind === "Daily"
          ? " AND kind IN ('Daily','Replay')"
          : kind === "All"
            ? ""
            : " AND kind='" + kind + "'") +
        " ORDER BY at DESC,event LIMIT 11 OFFSET ?",
      uid,
      skip,
    ).all<Profile["history"][number]>()
  ).results;
  const stats = await sql(
    c,
    `SELECT total(xp) xp,total(outcome='Win' AND kind NOT LIKE 'Custom %') wins,total(outcome='Loss' AND kind NOT LIKE 'Custom %') losses,total(outcome='Draw' AND kind NOT LIKE 'Custom %') draws,
coalesce(round(100.0*sum(hits) FILTER(WHERE outcome IN ('Win','Loss','Draw') AND kind NOT LIKE 'Custom %')/sum(attempts) FILTER(WHERE outcome IN ('Win','Loss','Draw') AND kind NOT LIKE 'Custom %'),1),0) accuracy,
total(CASE WHEN kind IN ('Practice','Replay','Daily') THEN attempts ELSE 0 END) questions,total(hits=total AND kind NOT LIKE 'Custom %') perfect,total(kind='Daily' AND day=?) played FROM activity WHERE owner=?`,
    today,
    uid,
  ).first<Record<string, number>>();
  const {
    xp = 0,
    wins = 0,
    losses = 0,
    draws = 0,
    accuracy = 0,
    questions = 0,
    perfect = 0,
    played = 0,
  } = stats!;
  // Measure calendar days in the learner's zone, including across DST boundaries.
  const zone = c.req.query("zone") ?? "UTC";
  let calendar: Intl.DateTimeFormat;
  try {
    calendar = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return refuse(400, "Unknown time zone.");
  }
  const localToday = calendar.format(Date.now());
  const activity = await sql(
    c,
    "SELECT at FROM activity WHERE owner=? AND attempts>0 ORDER BY at DESC",
    uid,
  ).all<{ at: number }>();
  const dates = Array.from(
    new Set(activity.results.map((row) => calendar.format(row.at))),
  );
  let longest = 0,
    run = 0,
    streak = 0;
  dates.forEach((day, i) => {
    const ms = Date.parse(day);
    run = i && Date.parse(dates[i - 1]!) - ms === 86400000 ? run + 1 : 1;
    longest = Math.max(longest, run);
    if (run === i + 1 && Date.parse(localToday) - ms <= run * 86400000)
      streak = run;
  });
  const achievements: Record<string, number> = {
    "First practice": questions,
    "First battle": wins + losses + draws,
    "First win": wins,
    "10 wins": wins >= 10 ? 1 : 0,
    "100 questions": +(questions >= 100),
    "500 questions": +(questions >= 500),
    "Perfect score": perfect,
  };
  for (const n of [3, 7, 30]) achievements[n + " day streak"] = +(longest >= n);
  const active = (
    await sql(
      c,
      "SELECT " +
        columns +
        " FROM games g JOIN game_members USING(code) WHERE owner=? AND (phase='playing' OR wake>?) ORDER BY wake",
      uid,
      Date.now(),
    ).all<Row>()
  ).results.map(listing);
  const records = (
    await sql(
      c,
      "SELECT mode,custom,max(score) best,count(*) plays,sum(outcome='Win') wins FROM records JOIN activity USING(owner,event) WHERE owner=? GROUP BY mode,custom",
      uid,
    ).all<RecordRow>()
  ).results;
  for (const r of records)
    if (!r.custom && r.best > 0) achievements[r.mode + " · First point"] = 1;
  const event = c.req.query("event");
  const comparison = event
    ? await sql(
        c,
        "SELECT r.mode,r.custom,r.score,(SELECT max(b.score) FROM records b JOIN activity ab ON ab.owner=b.owner AND ab.event=b.event WHERE b.owner=r.owner AND b.custom=r.custom AND b.mode=r.mode AND ab.at<a.at) prior FROM records r JOIN activity a USING(owner,event) WHERE r.owner=? AND r.event=?",
        uid,
        event,
      ).first<{
        mode: string;
        custom: number;
        score: number;
        prior: number | null;
      }>()
    : undefined;
  const avatar =
    (await sql(c, "SELECT avatar FROM gamer WHERE owner=?", uid).first<string>(
      "avatar",
    )) ?? "Rocket";
  const { daily, hiddenBadges } = await policy(c);
  return ok(c, {
    daily,
    alias,
    avatar,
    previousBest: comparison?.prior,
    unlocked:
      comparison &&
      !comparison.custom &&
      comparison.score > 0 &&
      !hiddenBadges.includes(comparison.mode + " · First point") &&
      !(comparison.prior && comparison.prior > 0)
        ? [comparison.mode + " · First point"]
        : [],
    records,
    xp,
    wins,
    losses,
    draws,
    accuracy,
    questions,
    badges: Object.keys(achievements).filter(
      (k) => achievements[k] && !hiddenBadges.includes(k),
    ),
    streak,
    longest,
    days: dates.length,
    active,
    open: await open(c),
    today,
    played: !!played,
    history: history.slice(0, 10),
    more: history.length > 10,
  } satisfies Profile);
});
export default app;
