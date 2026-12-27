import { DurableObject } from "cloudflare:workers";
import type { Env } from "./core";
import { extra, stats, prepare, specialMove, answered } from "./rounds";
import {
  memory,
  rapid,
  survival,
  word,
  totalClock,
} from "../../../packages/validation/arcade";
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

export type Player = {
  avatar?: string;
  flips?: number[];
  hints?: number[];
  completed?: number;
  uid: string;
  alias: string;
  ready: boolean;
  answers: Record<
    number,
    { text?: string; choice: number; ms: number; hit: boolean }
  >;
};
export type Match = {
  awards?: Record<string, number>;
  cards?: number[];
  scrambles?: string[];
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
  questions?: Question[];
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
    .map((p) => stats(m, p))
    .sort((a, b) => b.score - a.score || a.alias.localeCompare(b.alias));
  if (finished) {
    const top = rows[0]!.score,
      tied = rows[1]?.score === top;
    const contested =
      rows.filter((p) => p.attempts >= Math.ceil(m.config.count / 2)).length >=
      2;
    for (const p of rows) {
      const complete = p.attempts >= Math.ceil(m.config.count / 2);
      if (m.config.spec) {
        p.outcome =
          m.config.capacity === 1
            ? "Complete"
            : p.score < top
              ? "Loss"
              : tied
                ? "Draw"
                : "Win";
        p.xp = m.awards?.[p.alias] ?? 0;
      } else if (m.config.capacity === 1) {
        p.outcome = m.ranked ? "Ranked" : "Practice";
        if (m.ranked && p.attempts === m.config.count) p.xp = rewards.daily;
      } else {
        p.outcome = p.score < top ? "Loss" : tied ? "Draw" : "Win";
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
    ...extra(m, p),
    review:
      phase === "finished"
        ? m.questions.map((q, i) => ({
            title: q.title,
            answer: q.answers[0]!,
            chosen:
              p.answers[i]?.text ??
              (config.spec?.mode === memory
                ? p.answers[i]
                  ? "Matched"
                  : undefined
                : q.options[p.answers[i]?.choice ?? -1]),
            code: q.code,
            why: q.explanation,
          }))
        : undefined,
  };
}
function advance(m: Match, now: number) {
  if (m.phase === "lobby" && now >= m.until) m.phase = "closed";
  while (m.phase === "playing" && now >= m.until) {
    const mode = m.config.spec?.mode;
    if (mode && totalClock(mode)) {
      m.round = m.config.count;
      m.phase = "finished";
      break;
    }
    m.round++;
    if (
      m.round === m.config.count ||
      (mode === survival && m.players.every((p) => !stats(m, p).lives))
    ) {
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
  if (
    input.action === "flip" ||
    input.action === "hint" ||
    input.action === "guess"
  ) {
    const problem = specialMove(m, p, input, now);
    if (!problem) advance(m, now);
    return problem;
  }
  if (input.action === "answer") {
    const mode = m.config.spec?.mode,
      fast = mode === rapid,
      i = fast ? answered(p) : m.round;
    if (
      mode === memory ||
      mode === word ||
      (mode === survival && !stats(m, p).lives) ||
      !m.questions[i]?.options[input.choice]
    )
      return "Invalid choice.";
    if (
      m.phase !== "playing" ||
      i !== input.round ||
      now < m.start ||
      now >= m.until
    )
      return "This round is closed.";
    if (p.answers[i]) return "Answer already locked.";
    const q = m.questions[i]!;
    const hit =
      points(
        {
          index: 0,
          order: q.options.map((_, j) => j),
          value: [String(input.choice)],
          marked: false,
          visited: true,
          left: 0,
          locked: true,
        },
        q,
        { ...blankQuiz(), items: [{ id: "", version: 1, marks: 1 }] },
      ) > 0;
    p.answers[i] = { choice: input.choice, ms: now - m.start, hit };
    if (fast) {
      if (answered(p) === m.config.count) p.completed = now;
      if (m.players.every((x) => x.completed)) {
        m.until = now;
        advance(m, now);
      }
      return;
    }
    if (
      m.players.every(
        (x) => x.answers[m.round] || (mode === survival && !stats(m, x).lives),
      )
    ) {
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
      const spec = config.spec;
      if (!pending && spec && !spec.custom) {
        m.awards = Object.fromEntries(
          players.map((p) => [
            p.alias,
            !stats(m, p).hits ? 0 : Math.min(50, stats(m, p).hits * 5),
          ]),
        );
      }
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
            spec
              ? (spec.custom ? "Custom " : "") + spec.mode
              : solo
                ? m.ranked
                  ? "Daily"
                  : "Replay"
                : "Battle",
            solo && !spec ? "Daily" : config.category,
            solo && !spec ? m.day : utc(m.until),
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
      if (!pending) {
        const results = players.map((p) => [p.uid, stats(m, p).score]);
        const mode =
          spec?.mode ?? (config.capacity === 1 ? "Daily" : "Quiz Battle");
        ops.push(
          db
            .prepare(
              "INSERT OR IGNORE INTO records SELECT json_extract(value,'$[0]'),?,?,?,json_extract(value,'$[1]'),?,? FROM json_each(?)",
            )
            .bind(
              code,
              mode,
              +(spec?.custom ?? false),
              config.topic,
              utc(m.until),
              JSON.stringify(results),
            ),
        );
      }
      // Apply the daily bonus condition in the same D1 transaction as the receipt.
      if (!pending && spec && !spec.custom) {
        ops.push(
          db
            .prepare(
              "UPDATE activity SET xp=0 WHERE event=? AND EXISTS(SELECT 1 FROM records r WHERE r.owner=activity.owner AND r.event<>activity.event AND r.mode=? AND r.custom=0 AND r.day=activity.day AND EXISTS(SELECT 1 FROM activity prior WHERE prior.owner=r.owner AND prior.event=r.event AND prior.xp>0))",
            )
            .bind(code, spec.mode),
          db
            .prepare(
              "UPDATE games SET state=json_set(state,'$.awards',(SELECT json_group_object(json_extract(p.value,'$.alias'),a.xp) FROM json_each(games.state,'$.players') p JOIN activity a ON a.owner=json_extract(p.value,'$.uid') AND a.event=games.code)) WHERE code=? RETURNING json_extract(state,'$.awards') awards",
            )
            .bind(code),
        );
      }
      const receipt = await db.batch<{ awards: string }>(ops);
      if (!pending && spec && !spec.custom)
        m.awards = JSON.parse(receipt.at(-1)!.results[0]!.awards);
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
  async moderateClose(code: string) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const m = await readGame(this.env.DB, code);
      if (!m || m.phase === "finished") return false;
      advance(m, Date.now());
      if ((m.phase as string) === "finished") {
        await this.save(m);
        return false;
      }
      m.phase = "closed";
      await this.save(m);
      return true;
    });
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
      if (!m || input?.action === "join")
        player.avatar =
          (await this.env.DB.prepare("SELECT avatar FROM gamer WHERE owner=?")
            .bind(uid)
            .first<string>("avatar")) ?? "Rocket";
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
          questions:
            init.questions ??
            (await deck(init.config, solo ? init.day : crypto.randomUUID())),
        };
        prepare(m);
        await this.save(m);
      } else {
        if (init?.invite) return "Room code collision. Create again.";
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
