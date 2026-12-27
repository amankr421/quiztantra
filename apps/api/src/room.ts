import { DurableObject } from "cloudflare:workers";
import type { Env } from "./core";
import { digest } from "./security";
import { apply } from "./solo";
import { observe } from "./integrity";
import { grade } from "./grading";
import type { Quiz } from "../../../packages/validation/studio";
import type {
  Request as Input,
  Member,
} from "../../../packages/validation/live";
import {
  type Room,
  type Config,
  type Seat,
  control,
  end,
  expire,
  wake,
  lobby,
  enter,
} from "./room-state";

type Caller = { id: string; host: boolean; name: string; guest: boolean };
type SocketInfo = { id: string; device: string; host: boolean; until: number };
type Operation = {
  actor: Caller;
  input: Input;
  join?: boolean;
  ticket?: string;
  init?: Config;
};
export class ExamRoom extends DurableObject<Env> {
  private get db() {
    return this.ctx.storage.sql;
  }
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.db.exec(`CREATE TABLE IF NOT EXISTS data(k TEXT PRIMARY KEY,v TEXT);
 CREATE TABLE IF NOT EXISTS commands(id TEXT PRIMARY KEY,hash TEXT,err TEXT);
 CREATE TABLE IF NOT EXISTS tickets(hash TEXT PRIMARY KEY,actor TEXT,device TEXT,expires INTEGER);`);
  }
  private save(key: string, data: unknown) {
    this.db.exec(
      "INSERT OR REPLACE INTO data VALUES (?,?)",
      key,
      JSON.stringify(data),
    );
  }
  private load() {
    const records = this.db
      .exec<{ k: string; v: string }>("SELECT k,v FROM data")
      .toArray();
    const header = records.find((x) => x.k === "room");
    return {
      r: header ? (JSON.parse(header.v) as Room) : undefined,
      seats: records
        .filter((x) => x.k !== "room")
        .map((x) => JSON.parse(x.v) as Seat),
    };
  }
  private notify(hostOnly = false, except?: WebSocket) {
    for (const ws of this.ctx.getWebSockets()) {
      const t = ws.deserializeAttachment() as SocketInfo;
      if (ws === except || ws.readyState !== 1) continue;
      if (Date.now() >= t.until) ws.close(4001, "Renew");
      else if (!hostOnly || t.host) ws.send(t.host ? "progress" : "refresh");
    }
  }
  private async schedule(r: Room, seats: Seat[]) {
    let due = wake(r, seats);
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as SocketInfo;
      if (ws.readyState !== 1) continue;
      if (a.until <= Date.now() || seats.find((s) => s.id === a.id)?.removed)
        ws.close(4001, "Renew");
      else due = Math.min(due, a.until);
    }
    const current = await this.ctx.storage.getAlarm();
    if (Number.isFinite(due)) {
      if (current !== due) await this.ctx.storage.setAlarm(due);
    } else if (current !== null) await this.ctx.storage.deleteAlarm();
  }
  async turn(op: Operation) {
    const { actor, input } = op;
    const command = input.control?.commandId || input.commandId;
    const hash = command ? await digest(JSON.stringify(input)) : "";
    return this.ctx.blockConcurrencyWhile(async () => {
      const { r: stored, seats } = this.load();
      const r = stored ?? (op.init ? lobby(op.init) : null);
      if (!r) throw Error("Room not initialized");
      const before = r.rev,
        now = Date.now();
      const previous = seats.map((m) => JSON.stringify(m));
      let me = seats.find((m) => m.id === actor.id),
        err = "",
        other = false,
        publicChange = false;
      this.ctx.storage.transactionSync(() => {
        expire(r, seats, now);
        const k = actor.id + ":" + command;
        const used = command
          ? this.db
              .exec<{ hash: string; err: string }>(
                "SELECT hash,err FROM commands WHERE id=?",
                k,
              )
              .toArray()[0]
          : undefined;
        if (!actor.host && !me) {
          if (
            !op.join ||
            r.locked ||
            !(r.phase === "lobby" || (r.phase === "running" && r.late))
          )
            err = "Admission is closed.";
          else if (seats.length >= r.limit)
            err = "All seats have been reserved.";
          else {
            me = {
              id: actor.id,
              accepted: now,
              name: actor.name,
              guest: actor.guest,
              device: input.device,
              removed: "",
              pauseTime: 0,
              synced: false,
            };
            seats.push(me);
            if (r.phase === "running") enter(r, me, now);
            publicChange = true;
          }
        }
        if (me && me.device !== input.device) {
          if (input.takeover && !me.removed) {
            me.device = input.device;
            if (me.state && !me.state.finished) me.state.rev++;
          } else other = true;
        }
        if (!other && !err) {
          if (used)
            err = used.hash === hash ? used.err : "Command ID already used.";
          else if (input.control)
            err = actor.host
              ? control(r, seats, input.control, now)
              : "Host only.";
          else if (input.signal) {
            if (me?.state && !me.removed && r.phase === "running")
              observe(me.state, r.seed.integrity, input.signal, now);
          } else if (input.change) {
            const c = input.change;
            if (
              !me?.state ||
              me.removed ||
              actor.host ||
              r.phase !== "running" ||
              me.state.finished ||
              c.check ||
              (r.pace === "host" && c.next !== undefined) ||
              !apply(me.state, r.seed, c, now)
            )
              err = "Response was not accepted. Refresh the current question.";
          }
          if (command && !used)
            this.db.exec("INSERT INTO commands VALUES(?,?,?)", k, hash, err);
          if (op.ticket && !me?.removed) {
            this.db.exec("DELETE FROM tickets WHERE expires<=?", now);
            this.db.exec(
              "INSERT INTO tickets VALUES(?,?,?,?)",
              op.ticket,
              actor.id,
              input.device,
              now + 15000,
            );
          }
        }
        const changed = seats.filter(
          (s, j) => JSON.stringify(s) !== previous[j],
        );
        publicChange ||=
          r.rev !== before ||
          changed.some((m) => !!m.state?.finished || m.removed);
        if (publicChange || changed.length || !stored) {
          r.seq++;
          if (publicChange || !stored) {
            r.pending = true;
            r.retry = now + 120;
          }
          this.save("room", r);
          for (const m of changed) this.save(m.id, m);
        }
      });
      for (const ws of this.ctx.getWebSockets()) {
        const a = ws.deserializeAttachment() as SocketInfo;
        if (me && me.id === a.id && me.device !== a.device)
          ws.close(4002, "Replaced");
      }
      await this.schedule(r, seats);
      if (publicChange) this.notify();
      else if (input.change || input.signal) this.notify(true);
      const online = new Set(
        this.ctx
          .getWebSockets()
          .filter((w) => w.readyState === 1)
          .map((w) => (w.deserializeAttachment() as SocketInfo).id),
      );
      const members: Member[] | undefined = actor.host
        ? seats.map((m) => ({
            id: m.id,
            integrity: m.state?.integrity,
            name: m.name,
            guest: m.guest,
            removed: m.removed,
            online: online.has(m.id),
            position: m.state ? m.state.current + 1 : 0,
            answered: m.state?.items.filter((i) => i.value.length).length ?? 0,
            marked: m.state?.items.filter((i) => i.marked).length ?? 0,
            submitted: !!m.state?.finished,
          }))
        : undefined;
      const {
        id,
        pace,
        limit,
        late,
        guests,
        phase,
        rev,
        seq,
        locked,
        started,
        deadline,
        paused,
        cutoff,
        position,
        itemDue,
        announcement,
        manual,
      } = r;
      return {
        id,
        pace,
        limit,
        late,
        guests,
        phase,
        rev,
        seq,
        locked,
        started,
        deadline,
        paused,
        cutoff,
        position,
        itemDue,
        announcement,
        manual,
        now,
        count: seats.filter((m) => !m.removed).length,
        host: actor.host,
        code:
          actor.host && ["lobby", "running"].includes(phase)
            ? r.code
            : undefined,
        published: r.published && !r.pending,
        syncing: r.pending,
        members,
        currentIndex:
          actor.host && pace === "host" && phase === "running"
            ? r.order[position]
            : undefined,
        seat: me?.id,
        removed: me?.removed,
        other,
        error: err,
        state: other || me?.removed ? undefined : me?.state,
      };
    });
  }
  async fetch(req: Request) {
    const h = req.headers,
      identity = h.get("actor")!,
      ticket = h.get("ticket")!;
    const t = this.db
      .exec<{ device: string }>(
        "DELETE FROM tickets WHERE hash=? AND actor=? AND expires>? RETURNING device",
        ticket,
        identity,
        Date.now(),
      )
      .toArray()[0];
    if (!t) return new Response(null, { status: 403 });
    const { r, seats } = this.load(),
      m = seats.find((s) => s.id === identity);
    const host = h.get("host-role") === "yes";
    if (!r || (!host && (!m || m.removed || m.device !== t.device)))
      return new Response(null, { status: 403 });
    const [client, server] = Object.values(new WebSocketPair()) as [
      WebSocket,
      WebSocket,
    ];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      id: identity,
      host,
      device: t.device,
      until: Date.now() + 60000,
    });
    server.send("refresh");
    this.notify(true, server);
    await this.schedule(r, seats);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008, "Use authenticated commands");
  }
  webSocketClose(ws: WebSocket) {
    ws.close(1000);
    this.notify(true, ws);
  }
  webSocketError(ws: WebSocket) {
    this.notify(true, ws);
  }
  async reconcile() {
    await this.alarm();
  }
  async alarm() {
    return this.tick(false);
  }
  async moderateClose() {
    return this.tick(true);
  }
  private async tick(close: boolean) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const { r, seats } = this.load();
      if (!r) return;
      const now = Date.now(),
        before = r.rev,
        versions = seats.map((m) => m.state?.rev);
      expire(r, seats, now);
      if (close) {
        if (r.phase === "lobby") {
          r.phase = "cancelled";
          r.rev++;
        } else if (r.phase === "running" || r.phase === "paused")
          end(r, seats, now);
      }
      const changed = seats.filter((m, i) => versions[i] !== m.state?.rev);
      if (before !== r.rev || changed.length) {
        r.seq++;
        r.pending = true;
        r.retry = now;
        this.ctx.storage.transactionSync(() => {
          this.save("room", r);
          for (const m of changed) this.save(m.id, m);
        });
        this.notify();
      }
      if (r.pending && now >= r.retry) {
        try {
          if (
            !(await this.env.DB.prepare("SELECT 1 FROM live_rooms WHERE id=?")
              .bind(r.id)
              .first())
          ) {
            await this.ctx.storage.deleteAlarm();
            await this.ctx.storage.deleteAll();
            return;
          }
          await this.project(r, seats);
          if (r.phase === "closing") {
            r.phase = "closed";
            r.published = !r.manual;
            r.rev++;
          }
          r.pending = false;
          r.failures = 0;
          this.ctx.storage.transactionSync(() => {
            for (const m of seats)
              if (m.state?.finished && !m.synced) {
                m.synced = true;
                this.save(m.id, m);
              }
            this.save("room", r);
          });
          this.notify();
        } catch {
          r.retry =
            Date.now() + Math.min(60000, 1000 * 2 ** Math.min(6, r.failures++));
          this.save("room", r);
          console.warn("Live report projection pending", r.failures);
        }
      }
      await this.schedule(r, seats);
    });
  }
  private async project(r: Room, seats: Seat[]) {
    const db = this.env.DB;
    const batch: D1PreparedStatement[] = [];
    const pending = seats.filter((m) => m.state?.finished && !m.synced);
    if (pending.length) {
      const raw = await db
        .prepare(
          "SELECT v.doc FROM live_rooms l JOIN releases x ON x.id=l.release JOIN revisions v ON v.work=x.work AND v.version=x.version WHERE l.id=?",
        )
        .bind(r.id)
        .first<string>("doc");
      if (!raw) throw Error("Missing sitting");
      const quiz = JSON.parse(raw) as Quiz;
      const rows = await db
        .prepare(
          `SELECT json_remove(v.doc,'$.image','$.code','$.explanation') doc FROM json_each(?) j JOIN revisions v ON v.work=json_extract(j.value,'$.id') AND v.version=json_extract(j.value,'$.version') ORDER BY CAST(j.key AS INTEGER)`,
        )
        .bind(JSON.stringify(quiz.items))
        .all<{ doc: string }>();
      const questions = rows.results.map((x) => JSON.parse(x.doc));
      for (const m of pending) {
        const s = m.state!,
          summary = grade(
            { ...s, started: s.started + m.pauseTime },
            quiz,
            questions,
          ),
          data = JSON.stringify(s),
          score = JSON.stringify(summary);
        const hash = await digest(data + score);
        batch.push(
          db
            .prepare(
              "UPDATE live_seats SET responses=?,summary=?,fingerprint=? WHERE id=? AND room=? AND (fingerprint IS NULL OR fingerprint=?)",
            )
            .bind(data, score, hash, m.id, r.id, hash),
        );
      }
    }
    for (const m of seats)
      batch.push(
        db
          .prepare(
            "UPDATE live_seats SET admitted=1,removed=? WHERE room=? AND id=?",
          )
          .bind(m.removed, r.id, m.id),
      );
    if (batch.length) {
      const results = await db.batch(batch);
      if (results.some((x) => x.meta.changes !== 1))
        throw Error("Receipt mismatch");
    }
    const phase = r.phase === "closing" ? "closed" : r.phase;
    if (phase === "closed") {
      // Acknowledge the projection only after all sealed seats match the outbox.
      const saved = await db
        .prepare(
          "SELECT id,responses,summary,fingerprint FROM live_seats WHERE room=? AND admitted=1",
        )
        .bind(r.id)
        .all<{
          id: string;
          responses: string | null;
          summary: string | null;
          fingerprint: string | null;
        }>();
      if (saved.results.length !== seats.length)
        throw Error("Seat count mismatch");
      for (const row of saved.results) {
        const m = seats.find((x) => x.id === row.id);
        if (
          !m ||
          (m.state &&
            (!m.state.finished ||
              row.responses !== JSON.stringify(m.state) ||
              !row.summary ||
              (await digest(row.responses + row.summary)) !== row.fingerprint))
        )
          throw Error("Report mismatch");
      }
    }
    const released = phase === "closed" && (r.published || !r.manual);
    const write = await db
      .prepare(
        "UPDATE live_rooms SET phase=?,seq=?,published=?,code_hash=CASE WHEN ? THEN NULL ELSE code_hash END,wake=? WHERE id=? AND seq<=?",
      )
      .bind(
        phase,
        r.seq,
        +released,
        +["closed", "cancelled"].includes(phase),
        Math.min(wake({ ...r, pending: false }, seats), r.cutoff),
        r.id,
        r.seq,
      )
      .run();
    if (!write.meta.changes) throw Error("Room mismatch");
  }
}
