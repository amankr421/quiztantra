import { DurableObject } from "cloudflare:workers";
import type { Env } from "./core";
import type { Quiz, Question } from "../../../packages/validation/studio";
import type { Command, Progress } from "../../../packages/validation/exam";
import { valid, grade } from "./grading";
import { expire } from "./practice-data";
import { observe, trail, enforce } from "./integrity";
import type { Signal } from "../../../packages/validation/integrity";

export type Seed = {
  integrity?: Quiz["integrity"];
  id: string;
  started: number;
  deadline: number;
  timer: number;
  forward: boolean;
  instant: boolean;
  shuffle: boolean;
  mix: boolean;
  types: Question["type"][];
  counts: number[];
};
function order(n: number, mix: boolean) {
  const a = Array.from({ length: n }, (_, i) => i);
  if (mix)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(
        (crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32) * (i + 1),
      );
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
  return a;
}
export function begin(p: Seed): Progress {
  return {
    ...(p.integrity?.enabled ? { integrity: trail(p.started) } : {}),
    id: p.id,
    rev: 0,
    started: p.started,
    deadline: p.deadline,
    finished: 0,
    current: 0,
    since: p.started,
    items: order(p.types.length, p.shuffle).map((index, i) => ({
      index,
      order: order(p.counts[index]!, p.mix),
      value: [],
      visited: i === 0,
      marked: false,
      locked: false,
      left: p.timer * 1000,
    })),
  };
}
function nextOpen(s: Progress, forward: boolean) {
  for (let i = 1; i <= s.items.length; i++) {
    const n = s.current + i;
    if (forward && n >= s.items.length) break;
    const k = n % s.items.length;
    if (!s.items[k]!.locked) return k;
  }
  return -1;
}
function move(s: Progress, n: number, at: number) {
  s.current = n;
  s.since = at;
  s.items[n]!.visited = true;
}
// Apply elapsed time even after sleep or delayed alarms. A revisit gets only
// the unused budget. An expired item can never accept another response.
export function advance(s: Progress, p: Seed, now: number) {
  const until = Math.min(now, s.integrity?.due || Infinity);
  while (!s.finished) {
    const item = s.items[s.current]!;
    const due = p.timer
      ? Math.min(s.deadline, s.since + item.left)
      : s.deadline;
    if (until < due) break;
    item.locked = true;
    s.rev++;
    const next = nextOpen(s, p.forward);
    if (due === s.deadline || next < 0) s.finished = due;
    else move(s, next, due);
  }
  enforce(s, now);
}
export function apply(s: Progress, p: Seed, c: Command, now: number) {
  const item = s.items[s.current]!;
  if (
    c.rev !== s.rev ||
    item.locked ||
    !valid(item, p.types[item.index]!, c.value)
  )
    return false;
  if (
    c.check &&
    (!p.instant || !c.value[0]?.trim() || c.submit || c.next !== undefined)
  )
    return false;
  if (
    c.next !== undefined &&
    (!s.items[c.next] ||
      s.items[c.next]!.locked ||
      (p.forward && c.next !== s.current + 1))
  )
    return false;
  item.value = c.value.length === 1 && !c.value[0]!.trim() ? [] : c.value;
  item.marked = c.marked;
  s.rev++;
  if (c.submit) s.finished = now;
  else if (c.check) {
    item.locked = true;
    // Stay on the checked item for feedback. A navigation command may leave it.
  } else if (c.next !== undefined) {
    if (p.timer) item.left -= now - s.since;
    if (p.forward) item.locked = true;
    move(s, c.next, now);
  }
  return true;
}
type Stored = { seed: Seed; state: Progress; synced: boolean };
export class Solo extends DurableObject<Env> {
  async practiceTimer(id: string, deadline: number) {
    if (
      this.ctx.id.toString() !==
      this.env.SOLO.idFromName("practice:" + id).toString()
    )
      throw Error("Invalid timer");
    await this.ctx.storage.put("practice", id);
    await this.ctx.storage.setAlarm(deadline);
  }
  async alarm() {
    const id = await this.ctx.storage.get<string>("practice");
    if (id) {
      const due = await expire(this.env.DB, id);
      if (due) await this.ctx.storage.setAlarm(due);
      return;
    }
    await this.turn();
  }
  async turn(seed?: Seed, cmd?: Command, signal?: Signal) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const store = this.ctx.storage;
      let data = await store.get<Stored>("attempt");
      const fresh = !data;
      if (!data) {
        if (!seed) throw Error("Reservation required");
        data = { seed, state: begin(seed), synced: false };
      }
      const { state: s, seed: p } = data;
      const before = s.rev,
        now = Date.now();
      advance(s, p, now);
      const observed = signal && observe(s, p.integrity, signal, now);
      let conflict = false;
      if (cmd && !s.finished) {
        const item = s.items[s.current]!;
        if (
          item.locked &&
          p.instant &&
          cmd.rev === s.rev &&
          !cmd.check &&
          (cmd.submit || cmd.next !== undefined)
        ) {
          const n = cmd.next;
          if (cmd.submit) {
            s.finished = now;
            s.rev++;
          } else if (
            n !== undefined &&
            s.items[n] &&
            !s.items[n]!.locked &&
            (!p.forward || n === s.current + 1)
          ) {
            move(s, n, now);
            s.rev++;
          } else conflict = true;
        } else conflict = !apply(s, p, cmd, now);
      }
      if (fresh || s.rev !== before || observed) {
        const due = p.timer
          ? Math.min(s.deadline, s.since + s.items[s.current]!.left)
          : s.deadline;
        await store.transaction(async (tx) => {
          await tx.put("attempt", data!);
          await tx.setAlarm(
            s.finished
              ? now + 5000
              : Math.min(due, s.integrity?.due || Infinity),
          );
        });
      }
      if (s.finished && !data.synced) {
        // Durable sealed state doubles as an outbox. A failed projection can be
        // replayed by the alarm or by a subsequent read, never re-graded from a client.
        try {
          const projected = await this.project(s);
          if (!projected) {
            // A removed reservation has no valid projection target.
            await store.deleteAlarm();
            await store.deleteAll();
            return { pending: true as const };
          }
          data.synced = true;
          await store.put("attempt", data);
          await store.deleteAlarm();
        } catch {
          await store.setAlarm(Date.now() + 15000);
          return { pending: true as const };
        }
      }
      return { state: s, conflict, now };
    });
  }
  private async project(s: Progress) {
    const db = this.env.DB;
    const row = await db
      .prepare(
        "SELECT v.doc FROM attempts a JOIN releases r ON r.id=a.release JOIN revisions v ON v.work=r.work AND v.version=r.version WHERE a.id=?",
      )
      .bind(s.id)
      .first<string>("doc");
    if (!row) return false;
    const d = JSON.parse(row) as Quiz;
    const { results } = await db
      .prepare(
        `SELECT json_remove(v.doc,'$.image','$.code','$.explanation') doc FROM json_each(?) j JOIN revisions v ON v.work=json_extract(j.value,'$.id') AND v.version=json_extract(j.value,'$.version') ORDER BY CAST(j.key AS INTEGER)`,
      )
      .bind(JSON.stringify(d.items))
      .all<{ doc: string }>();
    const summary = grade(
      s,
      d,
      results.map((r) => JSON.parse(r.doc)),
    );
    const result = await db
      .prepare(
        "UPDATE attempts SET finished=?,summary=?,responses=?,released=? WHERE id=? AND finished IS NULL",
      )
      .bind(
        s.finished,
        JSON.stringify(summary),
        JSON.stringify(s),
        d.feedback === "manual" ? null : s.finished,
        s.id,
      )
      .run();
    if (!result.meta.changes) {
      const prior = await db
        .prepare("SELECT responses FROM attempts WHERE id=?")
        .bind(s.id)
        .first<string>("responses");
      if (prior !== JSON.stringify(s)) throw Error("Receipt mismatch");
    }
    return true;
  }
}
