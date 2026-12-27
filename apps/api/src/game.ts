import { DurableObject } from "cloudflare:workers";
import type { Env } from "./core";
import { deck } from "./arena-bank";
import { safe } from "./studio";
import { points } from "./grading";
import { blankQuiz, type Question } from "../../../packages/validation/studio";
import {
  rewards,
  type Game,
  type Rules,
  type Move,
} from "../../../packages/validation/arena";

type Player = {
  uid: string;
  alias: string;
  ready: boolean;
  answers: Record<number, { choice: number; ms: number; hit: boolean }>;
};
type Match = {
  invite?: string;
  code: string;
  config: Rules;
  ranked: boolean;
  password: string;
  phase: Game["phase"];
  until: number;
  start: number;
  round: number;
  players: Player[];
  questions: Question[];
  day: string;
  blocked: string[];
};
type Init = {
  invite?: string;
  config: Rules;
  ranked: boolean;
  password: string;
  day: string;
};
export const utc = (now = Date.now()) =>
  new Date(now).toISOString().slice(0, 10);
export async function readGame(
  db: D1Database,
  code: string,
): Promise<Match | undefined> {
  const row = await db
    .prepare("SELECT state FROM games WHERE code=?")
    .bind(code)
    .first<string>("state");
  return row ? JSON.parse(row) : undefined;
}
function standings(m: Match) {
  const finished = m.phase === "finished";
  const rows = m.players
    .map((p) => {
      const answers = Object.entries(p.answers).filter(([i]) => +i < m.round);
      const hits = answers.filter(([, a]) => a.hit).length,
        attempts = answers.length;
      return {
        alias: p.alias,
        ready: p.ready,
        answered: !!p.answers[m.round],
        attempts,
        hits,
        elapsed:
          answers.reduce((t, [, a]) => t + a.ms, 0) +
          (m.round - attempts) * m.config.seconds * 1000,
        outcome: "",
        xp: 0,
      };
    })
    .sort((a, b) => b.hits - a.hits || a.alias.localeCompare(b.alias));
  if (finished) {
    const top = rows[0]!.hits,
      tied = rows[1]?.hits === top;
    const contested =
      rows.filter((p) => p.attempts >= Math.ceil(m.config.count / 2)).length >=
      2;
    for (const p of rows) {
      const complete = p.attempts >= Math.ceil(m.config.count / 2);
      if (m.config.capacity === 1) {
        p.outcome = m.ranked ? "Ranked" : "Practice";
        if (m.ranked && p.attempts === m.config.count) p.xp = rewards.daily;
      } else {
        p.outcome = p.hits < top ? "Loss" : tied ? "Draw" : "Win";
        if (complete && contested)
          p.xp = rewards.battle + (p.outcome === "Win" ? rewards.win : 0);
      }
    }
  }
  return rows;
}
export function present(m: Match, uid: string): Game | undefined {
  const p = m.players.find((x) => x.uid === uid);
  if (!p) return;
  const { code, config, ranked, phase, until, start, round } = m,
    now = Date.now();
  return {
    code,
    config,
    ranked,
    invite: phase === "lobby" ? m.invite : undefined,
    locked: !!m.password,
    phase,
    host: p === m.players[0],
    me: p.alias,
    now,
    until,
    start,
    round,
    players: standings(m),
    choice: p.answers[round]?.choice,
    prompt:
      phase === "playing" && now >= start && now < until
        ? safe(m.questions[round]!)
        : undefined,
    review:
      phase === "finished"
        ? m.questions.map((q, i) => ({
            title: q.title,
            answer: q.answers[0]!,
            chosen: q.options[p.answers[i]?.choice ?? -1],
            why: q.explanation,
          }))
        : undefined,
  };
}
function advance(m: Match, now: number) {
  if (m.phase === "lobby" && now >= m.until) m.phase = "closed";
  while (m.phase === "playing" && now >= m.until) {
    if (++m.round === m.config.count) {
      m.phase = "finished";
      break;
    }
    m.start = m.until;
    m.until += m.config.seconds * 1000;
  }
}
function change(
  m: Match,
  p: Player,
  input: Exclude<Move, { action: "join" }>,
  now: number,
) {
  if (input.action === "answer") {
    if (
      m.phase !== "playing" ||
      m.round !== input.round ||
      now < m.start ||
      now >= m.until
    )
      return "This round is closed.";
    if (p.answers[m.round]) return "Answer already locked.";
    const q = m.questions[m.round]!;
    const hit =
      points(
        {
          index: 0,
          order: [0, 1, 2, 3],
          value: [String(input.choice)],
          marked: false,
          visited: true,
          left: 0,
          locked: true,
        },
        q,
        { ...blankQuiz(), items: [{ id: "", version: 1, marks: 1 }] },
      ) > 0;
    p.answers[m.round] = { choice: input.choice, ms: now - m.start, hit };
    if (m.players.every((x) => x.answers[m.round])) {
      m.until = now;
      advance(m, now);
    }
    return;
  }
  if (m.phase !== "lobby") return "Lobby closed.";
  if (input.action === "ready") {
    p.ready = input.ready;
    return;
  }
  const host = m.players[0] === p;
  if (input.action === "leave") {
    if (host) m.phase = "closed";
    else m.players = m.players.filter((x) => x !== p);
    return;
  }
  if (!host) return "Only the host can do that.";
  if (input.action === "remove") {
    const target = m.players.find((x) => x.alias === input.alias);
    if (!target || target === p) return "Select a guest.";
    m.blocked.push(target.uid);
    m.players = m.players.filter((x) => x !== target);
    return;
  }
  if (m.players.length < 2 || !m.players.every((x) => x.ready))
    return "Wait for at least two players and all ready signals.";
  m.phase = "playing";
  m.password = "";
  delete m.invite;
  m.blocked = [];
  m.start = now + 3000;
  m.until = m.start + m.config.seconds * 1000;
}
export class GameRoom extends DurableObject<Env> {
  private async save(m: Match) {
    const db = this.env.DB,
      { code, phase, config, players } = m;
    if (phase === "closed") {
      await db.prepare("DELETE FROM games WHERE code=?").bind(code).run();
    } else {
      const pending = phase !== "finished";
      if (pending) {
        await this.ctx.storage.put("code", code);
        await this.ctx.storage.setAlarm(m.until);
      }
      const ops = [
        db
          .prepare(
            "INSERT INTO games VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET phase=excluded.phase,state=excluded.state,seats=excluded.seats,wake=excluded.wake",
          )
          .bind(
            code,
            phase,
            JSON.stringify(config),
            JSON.stringify(m),
            +config.public,
            +!!m.password,
            players.length,
            m.until,
          ),
      ];
      if (phase === "lobby" || config.capacity === 1 || !pending) {
        ops.push(
          db.prepare("DELETE FROM game_members WHERE code=?").bind(code),
        );
        if (pending)
          ops.push(
            db
              .prepare(
                "INSERT INTO game_members SELECT ?,value FROM json_each(?)",
              )
              .bind(code, JSON.stringify(players.map((p) => p.uid))),
          );
      }
      if (!pending) {
        const solo = config.capacity === 1,
          rows = standings(m);
        const results = players.map((p) => {
          const r = rows.find((x) => x.alias === p.alias)!;
          return [
            p.uid,
            code,
            solo ? (m.ranked ? "Daily" : "Replay") : "Battle",
            solo ? "Daily" : config.category,
            solo ? m.day : utc(m.until),
            m.until,
            r.hits,
            r.attempts,
            config.count,
            r.outcome,
            r.xp,
            r.elapsed,
          ];
        });
        ops.push(
          db
            .prepare(
              "INSERT INTO activity SELECT " +
                results[0]!
                  .map((_, i) => "json_extract(value,'$[" + i + "]')")
                  .join(",") +
                " FROM json_each(?) WHERE true ON CONFLICT(owner,event) DO NOTHING",
            )
            .bind(JSON.stringify(results)),
        );
      }
      await db.batch(ops);
    }
    const terminal = phase === "closed" || phase === "finished";
    // Invalidate only. Fresh authenticated reads deliver member-specific fields.
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send("update");
        if (terminal) socket.close(1000);
      } catch {
        /* disconnected */
      }
    }
    if (terminal) {
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.delete("code");
    }
  }
  async alarm() {
    await this.ctx.blockConcurrencyWhile(async () => {
      const code = await this.ctx.storage.get<string>("code");
      if (!code) return;
      const m = await readGame(this.env.DB, code);
      if (!m || m.phase === "finished") {
        await this.ctx.storage.delete("code");
        return;
      }
      advance(m, Date.now());
      await this.save(m);
    });
  }
  // One coordinator per exact rule set. Concurrent searches cannot both see an empty queue.
  async pair(
    uid: string,
    alias: string,
    rules: Rules,
    id: string,
    invite: string,
  ): Promise<Game | string | null> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const candidates = await this.env.DB.prepare(
        "SELECT code FROM games WHERE public=1 AND phase='lobby' AND locked=0 AND wake>? AND config=? AND seats<? ORDER BY wake LIMIT 8",
      )
        .bind(Date.now(), JSON.stringify(rules), rules.capacity)
        .all<{ code: string }>();
      for (const { code } of candidates.results) {
        const result = await this.env.GAMES.getByName(code).act(
          code,
          uid,
          alias,
          { action: "join", password: "" },
        );
        if (result && typeof result !== "string") return result;
      }
      return this.env.GAMES.getByName(id).act(id, uid, alias, undefined, {
        config: rules,
        invite,
        ranked: false,
        day: utc(),
        password: "",
      });
    });
  }
  async act(
    code: string,
    uid: string,
    alias: string,
    input?: Move,
    init?: Init,
  ) {
    return this.ctx.blockConcurrencyWhile(async () => {
      let m = await readGame(this.env.DB, code);
      const player: Player = { uid, alias, answers: {}, ready: false };
      const now = Date.now();
      if (!m) {
        if (!init) return "Room not found or expired.";
        const solo = init.config.capacity === 1;
        m = {
          ...init,
          code,
          players: [player],
          blocked: [],
          round: 0,
          phase: solo ? "playing" : "lobby",
          start: now + 3000,
          until: now + (solo ? 3000 + init.config.seconds * 1000 : 1800000),
          questions: await deck(
            init.config,
            solo ? init.day : crypto.randomUUID(),
          ),
        };
        await this.save(m);
      } else {
        if (m.phase !== "finished" && now >= m.until) {
          advance(m, now);
          await this.save(m);
        }
        if (m.phase === "closed") return "Room expired.";
        const p = m.players.find((x) => x.uid === uid);
        if (input?.action === "join" && !p) {
          if (
            m.phase !== "lobby" ||
            m.players.length >= m.config.capacity ||
            m.blocked.includes(uid)
          )
            return "Room closed or full.";
          if (
            m.password &&
            !(await this.env.HASHER.getByName("game-" + code).matches(
              input.password,
              m.password,
            ))
          )
            return "Incorrect room password.";
          m.players.push(player);
          await this.save(m);
        } else if (!p) return "Join this room first.";
        else if (input && input.action !== "join") {
          const err = change(m, p, input, now);
          if (err) return err;
          await this.save(m);
        }
      }
      return present(m, uid) ?? null;
    });
  }
  async fetch() {
    if (this.ctx.getWebSockets().length >= 100)
      return new Response(null, { status: 429 });
    const [client, server] = Object.values(new WebSocketPair()) as [
      WebSocket,
      WebSocket,
    ];
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008);
  }
  webSocketClose(ws: WebSocket) {
    ws.close();
  }
  webSocketError(ws: WebSocket) {
    ws.close();
  }
}
