import type { Progress } from "../../../packages/validation/exam";
import type {
  Settings,
  Phase,
  Action,
} from "../../../packages/validation/live";
import { begin, advance, type Seed } from "./solo";
import { enforce } from "./integrity";
export type Config = Settings & {
  id: string;
  code: string;
  cutoff: number;
  lobbyEnd: number;
  duration: number;
  manual: boolean;
  seed: Seed;
};
export type Room = Config & {
  phase: Phase;
  seq: number;
  rev: number;
  locked: boolean;
  started: number;
  paused: number;
  deadline: number;
  itemDue: number;
  position: number;
  announcement: string;
  published: boolean;
  pending: boolean;
  retry: number;
  failures: number;
  order: number[];
};
export type Seat = {
  accepted?: number;
  id: string;
  device: string;
  name: string;
  guest: boolean;
  removed: string;
  state?: Progress;
  pauseTime: number;
  synced: boolean;
};
export function lobby(config: Config): Room {
  return {
    ...config,
    phase: "lobby",
    seq: 1,
    rev: 0,
    locked: false,
    started: 0,
    paused: 0,
    deadline: 0,
    itemDue: 0,
    position: 0,
    announcement: "",
    published: false,
    pending: false,
    retry: 0,
    failures: 0,
    order: [],
  };
}
export function enter(r: Room, m: Seat, at: number) {
  const s = begin({
    ...r.seed,
    shuffle: r.pace === "participant" && r.seed.shuffle,
    id: m.id,
    started: at,
    deadline: r.deadline,
  });
  if (r.pace === "host") {
    const original = s.items;
    s.items = r.order.map((index, i) => ({
      ...original[index]!,
      visited: i === r.position,
      locked: i < r.position,
    }));
    s.current = r.position;
    if (r.itemDue) s.items[s.current]!.left = r.itemDue - at;
  }
  m.state = s;
  if (s.integrity) s.integrity.accepted = m.accepted ?? at;
}
function finish(m: Seat, at: number) {
  if (m.state && !m.state.finished) {
    m.state.finished = at;
    m.state.rev++;
  }
}
export function end(r: Room, seats: Seat[], at: number) {
  for (const m of seats) finish(m, r.paused || at);
  r.phase = "closing";
  r.locked = true;
  r.rev++;
  r.paused = 0;
}
function step(r: Room, seats: Seat[], at: number) {
  if (r.position + 1 === r.seed.types.length) {
    end(r, seats, at);
    return;
  }
  ++r.position;
  r.rev++;
  r.itemDue = r.seed.timer ? Math.min(at + r.seed.timer * 1000, r.deadline) : 0;
  for (const { state: s } of seats) {
    if (!s || s.finished) continue;
    s.items[s.current]!.locked = true;
    s.current = r.position;
    s.since = at;
    s.rev++;
    s.items[s.current]!.visited = true;
  }
}
export function expire(r: Room, seats: Seat[], now: number) {
  if (r.phase === "lobby" && now >= r.lobbyEnd) {
    r.phase = "cancelled";
    r.rev++;
  }
  if (r.phase === "paused" && now >= Math.min(r.cutoff, r.paused + 300000))
    end(r, seats, now);
  if (r.phase !== "running") return;
  if (r.pace === "participant") {
    for (const m of seats)
      if (m.state && !m.state.finished) advance(m.state, r.seed, now);
  } else {
    for (const { state: s } of seats)
      if (s) enforce(s, Math.min(now, r.itemDue || now));
    while (
      r.phase === "running" &&
      r.itemDue &&
      r.itemDue < r.deadline &&
      now >= r.itemDue
    ) {
      step(r, seats, r.itemDue);
      for (const { state: s } of seats)
        if (s) enforce(s, Math.min(now, r.itemDue || now));
    }
  }
  if (r.phase === "running" && now >= r.deadline) end(r, seats, r.deadline);
}
export function wake(r: Room, seats: Seat[]) {
  let due = r.pending ? r.retry : Infinity;
  if (r.phase === "lobby") due = Math.min(due, r.lobbyEnd);
  if (r.phase === "paused") due = Math.min(due, r.cutoff, r.paused + 300000);
  if (r.phase === "running") {
    for (const { state: s } of seats)
      if (s && !s.finished && s.integrity?.due)
        due = Math.min(due, s.integrity.due);
    due = Math.min(due, r.deadline, r.itemDue || Infinity);
    if (r.seed.timer && r.pace === "participant")
      for (const { state: s } of seats)
        if (s && !s.finished)
          due = Math.min(due, s.since + s.items[s.current]!.left);
  }
  return due;
}
export function control(r: Room, seats: Seat[], a: Action, at: number) {
  if (a.rev !== r.rev)
    return "The host controls changed. Check the latest state.";
  const running = r.phase === "running",
    waiting = r.phase === "lobby",
    paused = r.phase === "paused";
  const bad = "This control is unavailable now.";
  switch (a.type) {
    case "start":
      if (!waiting || !seats.some((m) => !m.removed))
        return "Wait for a participant before starting.";
      r.phase = "running";
      r.started = at;
      r.deadline = Math.min(at + r.duration * 60000, r.cutoff);
      r.order = begin(r.seed).items.map((i) => i.index);
      if (!r.late) r.locked = true;
      if (r.pace === "host" && r.seed.timer)
        r.itemDue = Math.min(at + r.seed.timer * 1000, r.deadline);
      for (const m of seats) if (!m.removed) enter(r, m, at);
      break;
    case "lock":
    case "unlock":
      if (!waiting && !(running && r.late)) return bad;
      r.locked = a.type === "lock";
      break;
    case "pause":
      if (!running) return bad;
      r.phase = "paused";
      r.paused = at;
      break;
    case "resume": {
      if (!paused) return bad;
      const delta = at - r.paused;
      r.deadline = Math.min(r.cutoff, r.deadline + delta);
      if (r.itemDue) r.itemDue = Math.min(r.deadline, r.itemDue + delta);
      for (const m of seats)
        if (m.state && !m.state.finished) {
          m.state.since += delta;
          if (m.state.integrity?.due) m.state.integrity.due += delta;
          m.state.deadline = r.deadline;
          m.pauseTime += delta;
        }
      r.phase = "running";
      r.paused = 0;
      break;
    }
    case "remove": {
      const m = seats.find((s) => s.id === a.target);
      if (!(waiting || running || paused) || !m || m.removed || !a.text)
        return bad;
      m.removed = a.text;
      finish(m, r.paused || at);
      break;
    }
    case "announce":
      if (!a.text || !(waiting || running || paused)) return bad;
      r.announcement = a.text;
      break;
    case "end":
      if (!running && !paused) return bad;
      end(r, seats, at);
      return "";
    case "advance":
      if (!running || r.pace !== "host") return bad;
      step(r, seats, at);
      return "";
    case "cancel":
      if (!waiting) return bad;
      r.phase = "cancelled";
      break;
    case "release":
      if (r.phase !== "closed" || r.published) return bad;
      r.published = true;
      break;
  }
  r.rev++;
  return "";
}
