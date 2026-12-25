import { Hono } from "hono";
import { setCookie, getCookie } from "hono/cookie";
import { z } from "zod";
import {
  body,
  hashes,
  limit,
  local,
  ok,
  refuse,
  sql,
  type C,
  type App,
} from "./core";
import { digest, random } from "./security";
import { owner, questions, safe } from "./studio";
import { command } from "./exams";
import { review } from "./review";
import { signal } from "../../../packages/validation/integrity";
import { points } from "./grading";
import { grants, type Quiz } from "../../../packages/validation/studio";
import type { Snapshot } from "../../../packages/validation/live";
const app = new Hono<App>();
const uuid = z.uuid(),
  device = z.uuid(),
  code = z.string().regex(/^\d{6}$/);
const unavailable = () =>
  refuse(404, "Room unavailable. Check the invitation, account and time.");
const room = (c: C, id: string) => c.env.ROOMS.getByName(id);
const network = (c: C) => c.req.header("cf-connecting-ip") ?? "local";
const secure = (c: C, path: string, maxAge: number) => ({
  httpOnly: true,
  secure: !local(c.env),
  sameSite: "Strict" as const,
  path,
  maxAge,
});
const codeHash = (c: C, v: string) => digest(c.env.RATE_SECRET + "/room/" + v);
type Row = {
  id: string;
  host: string;
  release: string;
  phase: string;
  password: string | null;
  guests: number;
  doc: string;
  live: number;
  expires: number;
  access: string;
  published: number;
};
async function load(c: C, by: "id" | "code_hash", key: string) {
  const r = await sql(
    c,
    `SELECT l.*,x.access,json_remove(v.doc,'$.image') doc,(x.state='live' AND w.deleted=0 AND w.archived=0 AND u.status='active') live,
 CASE WHEN x.access='unlisted' THEN max(x.created,json_extract(v.doc,'$.opens'))+2592000 ELSE 0 END expires
 FROM live_rooms l JOIN releases x ON x.id=l.release JOIN works w ON w.id=x.work JOIN revisions v ON v.work=x.work AND v.version=x.version JOIN users u ON u.id=l.host WHERE l.${by}=?`,
    key,
  ).first<Row>();
  if (!r) return unavailable();
  return r;
}
function cutoff(q: Quiz, expires: number) {
  return Math.min(q.closes || 4102444800, expires || 4102444800) * 1000;
}
async function identity(c: C, r: Row) {
  const u = c.get("user");
  if (u) {
    const uid = owner(c);
    if (uid === r.host)
      return {
        id: uid,
        host: true,
        name: u.name,
        guest: false,
        session: u.session,
      };
  }
  const guest = getCookie(c, "qt-seat");
  const seat = await sql(
    c,
    "SELECT id,name FROM live_seats WHERE room=? AND " +
      (u ? "account=?" : "guest=?"),
    r.id,
    u ? u.id : await digest(guest || ""),
  ).first<{ id: string; name: string }>();
  if (!seat) return unavailable();
  return { ...seat, host: false, guest: !u, session: u?.session ?? seat.id };
}
app.get("/", async (c) => {
  const uid = owner(c);
  const list = await sql(
    c,
    `SELECT l.id,l.phase,l.host=? hosting,l.created,json_extract(v.doc,'$.title') title FROM live_rooms l JOIN releases x ON x.id=l.release JOIN revisions v ON v.work=x.work AND v.version=x.version WHERE l.host=? OR EXISTS(SELECT 1 FROM live_seats s WHERE s.room=l.id AND s.account=? AND s.admitted=1) ORDER BY l.created DESC LIMIT 100`,
    uid,
    uid,
    uid,
  ).all();
  return ok(c, list.results);
});
app.post("/create", async (c) => {
  const host = owner(c);
  await limit(c, "live-create", host, 12, 900);
  const p = await body(
    c,
    z.strictObject({
      release: uuid,
      pace: z.enum(["host", "participant"]),
      limit: z.int().min(1).max(25),
      late: z.boolean(),
      guests: z.boolean(),
      password: z.string().max(128),
      device,
    }),
  );
  if (p.password && p.password.length < 8)
    refuse(400, "Use at least eight characters for the room password.");
  const row = await sql(
    c,
    `SELECT v.doc,x.created FROM releases x JOIN works w ON w.id=x.work JOIN revisions v ON v.work=x.work AND v.version=x.version WHERE x.id=? AND x.state='live' AND w.kind='quiz' AND w.owner=? AND w.archived=0 AND w.deleted=0`,
    p.release,
    host,
  ).first<{ doc: string; created: number }>();
  if (!row) return unavailable();
  const q = JSON.parse(row.doc) as Quiz;
  const now = Date.now(),
    end = cutoff(
      q,
      q.access === "unlisted" ? Math.max(row.created, q.opens) + 2592000 : 0,
    );
  if (now < q.opens * 1000 || now >= end) return unavailable();
  if (p.guests && q.access !== "unlisted")
    refuse(400, "Guest practice is available only on unlisted quizzes.");
  const list = await questions(c, q, host),
    id = crypto.randomUUID();
  const value = String(
    crypto.getRandomValues(new Uint32Array(1))[0]! % 1000000,
  ).padStart(6, "0");
  const lobbyEnd = Math.min(end, now + 3600000);
  const result = await sql(
    c,
    `INSERT OR IGNORE INTO live_rooms(id,host,release,code_hash,password,guests,created,wake)
 SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM live_rooms WHERE created>?)<8`,
    id,
    host,
    p.release,
    await codeHash(c, value),
    p.password ? await hashes(c).encode(p.password) : null,
    +p.guests,
    now,
    lobbyEnd,
    now - 86400000,
  ).run();
  if (!result.meta.changes)
    refuse(
      409,
      "The local pilot allows one open room and eight starts in 24 hours. Close the current room first.",
    );
  await room(c, id).turn({
    actor: { id: host, host: true, name: "", guest: false },
    input: { device: p.device },
    init: {
      id,
      code: value,
      limit: p.limit,
      guests: p.guests,
      pace: p.pace,
      late: p.late,
      duration: q.duration,
      manual: q.feedback === "manual",
      cutoff: end,
      lobbyEnd,
      seed: {
        integrity: q.integrity,
        id,
        started: 0,
        deadline: 0,
        shuffle: q.shuffle,
        mix: q.mix,
        types: list.map((i) => i.type),
        counts: list.map((i) => i.options.length),
        timer: q.timer,
        forward: q.forward,
        instant: false,
      },
    },
  });
  return ok(c, { id });
});
app.post("/join", async (c) => {
  const u = c.get("user");
  await limit(c, "room-join-net", network(c), 100, 60);
  if (u) await limit(c, "room-join", owner(c), 15, 60);
  const p = await body(
    c,
    z.strictObject({
      code,
      accepted: uuid.optional(),
      device,
      password: z.string().max(128),
      name: z
        .string()
        .trim()
        .max(70)
        .regex(/^[^\p{Cc}]*$/u),
    }),
  );
  const r = await load(c, "code_hash", await codeHash(c, p.code));
  const q = JSON.parse(r.doc) as Quiz;
  if (
    !r.live ||
    Date.now() >= cutoff(q, r.expires) ||
    q.opens * 1000 > Date.now() ||
    (!u && (!r.guests || !p.name)) ||
    (r.access === "private" &&
      (!u || (!grants(q).includes(u.id) && r.host !== u.id)))
  )
    return unavailable();
  if (u?.id === r.host) return ok(c, { id: r.id });
  if (r.password && !(await hashes(c).matches(p.password, r.password)))
    return unavailable();
  if (q.integrity?.enabled && p.accepted !== r.id)
    return ok(c, { rules: q.integrity, challenge: r.id });
  const guest = getCookie(c, "qt-seat") || random(),
    guestHash = await digest(guest);
  const key = u ? u.id : guestHash;
  const reservation = crypto.randomUUID();
  await sql(
    c,
    "INSERT OR IGNORE INTO live_seats(id,room,account,guest,name,created) VALUES(?,?,?,?,?,?)",
    reservation,
    r.id,
    u?.id ?? null,
    u ? null : guestHash,
    u?.name ?? p.name,
    Date.now(),
  ).run();
  const seat = await sql(
    c,
    "SELECT id,name FROM live_seats WHERE room=? AND " +
      (u ? "account=?" : "guest=?"),
    r.id,
    key,
  ).first<{ id: string; name: string }>();
  if (!seat) return unavailable();
  const v = await room(c, r.id).turn({
    actor: { ...seat, host: false, guest: !u },
    join: true,
    input: { device: await digest((u?.session ?? seat.id) + p.device) },
  });
  if (v.error || v.removed) {
    if (!v.seat)
      await sql(
        c,
        "DELETE FROM live_seats WHERE id=? AND admitted=0",
        reservation,
      ).run();
    refuse(409, v.error || "You have been removed.");
  }
  if (!u) setCookie(c, "qt-seat", guest, secure(c, "/api/v1/rooms", 172800));
  return ok(c, { id: r.id });
});
const control = z.strictObject({
  type: z.enum([
    "lock",
    "unlock",
    "start",
    "pause",
    "resume",
    "announce",
    "remove",
    "advance",
    "cancel",
    "end",
    "release",
  ]),
  rev: z.int().nonnegative(),
  commandId: uuid,
  target: uuid.optional(),
  text: z.string().trim().min(1).max(300).optional(),
});
app.post("/:id/state", async (c) => {
  const r = await load(c, "id", c.req.param("id")),
    actor = await identity(c, r);
  const p = await body(
    c,
    z.strictObject({
      device,
      control: control.optional(),
      commandId: uuid.optional(),
      change: command.optional(),
      signal: signal.optional(),
      takeover: z.boolean().optional(),
    }),
  );
  if (
    (p.signal &&
      (actor.host || p.change || p.control || p.takeover || p.commandId)) ||
    (p.control && (!actor.host || p.change || p.commandId || p.takeover)) ||
    (p.change && (actor.host || !p.commandId || p.takeover)) ||
    (p.commandId && !p.change)
  )
    refuse(403, "Access denied.");
  if (
    !r.live &&
    r.phase !== "closed" &&
    r.phase !== "cancelled" &&
    !(actor.host && (!p.control || ["end", "cancel"].includes(p.control.type)))
  )
    return unavailable();
  if (p.signal) await limit(c, "room-observe", actor.id, 60, 60);
  else await limit(c, "room-action", actor.id, 200, 60);
  const q = JSON.parse(r.doc) as Quiz;
  const { state, currentIndex, ...raw } = await room(c, r.id).turn({
    actor,
    input: { ...p, device: await digest(actor.session + p.device) },
  });
  const { title, forward, timer, penalty, pass, instructions, duration } = q;
  if (p.signal) {
    if (!state || raw.phase !== "running" || state.finished)
      return ok(c, { finished: true });
    return ok(c, { integrity: state.integrity, now: raw.now });
  }
  const out: Snapshot = {
    integrity: q.integrity,
    ...raw,
    title,
    forward,
    timer,
    penalty,
    pass,
    instructions,
    duration,
    total: q.items.length,
  };
  if (out.error && p.control) refuse(409, out.error);
  if (!r.live) out.withdrawn = true;
  if (currentIndex !== undefined && actor.host) {
    const item = q.items[currentIndex]!;
    const [prompt] = await questions(c, { ...q, items: [item] }, r.host);
    out.current = { ...safe(prompt!), marks: item.marks };
  }
  if (out.members && out.phase === "closed" && !out.syncing) {
    const data = await sql(
      c,
      "SELECT id,summary FROM live_seats WHERE room=? AND summary IS NOT NULL",
      r.id,
    ).all<{ id: string; summary: string }>();
    for (const row of data.results) {
      const member = out.members.find((m) => m.id === row.id);
      if (member) member.summary = JSON.parse(row.summary);
    }
  }
  if (state && !out.removed && !out.other) {
    const rules = {
      integrity: q.integrity,
      title,
      forward: forward || out.pace === "host",
      timer,
      penalty,
      pass,
      feedback: "manual" as const,
    };
    out.view = {
      state,
      now: out.now,
      rules,
      room: r.id,
      conflict: !!out.error,
    };
    if (
      state.finished &&
      !(out.phase === "closed" && out.published && r.published)
    ) {
      out.view.automatic = state.integrity?.automatic;
      delete state.integrity;
    }
    if (out.phase === "running" && !state.finished) {
      const item = state.items[state.current]!;
      const [prompt] = await questions(
        c,
        { ...q, items: [q.items[item.index]!] },
        r.host,
      );
      out.view.prompt = {
        ...safe(prompt!),
        marks: q.items[item.index]!.marks,
        options: item.order.map((i) => prompt!.options[i]!),
      };
    }
    if (out.phase === "closed" && out.published && r.published) {
      const row = await sql(
        c,
        "SELECT summary,responses,fingerprint FROM live_seats WHERE id=? AND room=?",
        actor.id,
        r.id,
      ).first<{ summary: string; responses: string; fingerprint: string }>();
      if (
        !row ||
        (await digest(row.responses + row.summary)) !== row.fingerprint
      )
        return refuse(503, "Results are syncing.");
      const list = await questions(c, q, r.host);
      out.view.summary = JSON.parse(row.summary);
      out.view.review = state.items.map((item) => {
        const prompt = list[item.index]!;
        return {
          ...safe(prompt),
          marks: q.items[item.index]!.marks,
          options: item.order.map((i) => prompt.options[i]!),
          answers: prompt.answers,
          explanation: prompt.explanation,
          points: points(item, prompt, q),
        };
      });
    }
  }
  return ok(c, out);
});
app.post("/:id/review", async (c) => {
  const r = await load(c, "id", c.req.param("id")),
    actor = await identity(c, r);
  return review(c, actor.id, r.id, actor.host);
});
app.post("/:id/ticket", async (c) => {
  const r = await load(c, "id", c.req.param("id")),
    actor = await identity(c, r);
  const input = await body(c, z.strictObject({ device }));
  await limit(c, "live-ticket", actor.id, 30, 60);
  const raw = random(),
    ticket = await digest(raw + actor.session);
  const view = await room(c, r.id).turn({
    actor,
    input: { device: await digest(actor.session + input.device) },
    ticket,
  });
  if (view.other || view.removed) return unavailable();
  setCookie(
    c,
    "qt-live",
    raw,
    secure(c, "/api/v1/rooms/" + r.id + "/socket", 15),
  );
  return ok(c);
});
app.get("/:id/socket", async (c) => {
  if (
    c.req.header("Origin") !== c.env.ORIGIN ||
    c.req.header("Upgrade")?.toLowerCase() !== "websocket"
  )
    return refuse(403, "Upgrade denied.");
  const r = await load(c, "id", c.req.param("id")),
    actor = await identity(c, r);
  const raw = getCookie(c, "qt-live");
  if (!raw) return unavailable();
  return room(c, r.id).fetch("https://room.invalid/", {
    headers: {
      Upgrade: "websocket",
      actor: actor.id,
      "host-role": actor.host ? "yes" : "no",
      ticket: await digest(raw + actor.session),
    },
  });
});
export default app;
