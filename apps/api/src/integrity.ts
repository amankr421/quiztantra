import type { Progress } from "../../../packages/validation/exam";
import {
  grace,
  type Policy,
  type Signal,
  type Trail,
} from "../../../packages/validation/integrity";

// Actor and attempt come from the authorized object, never from event data.
// The ordered log belongs to that attempt or room seat, including for guests.
export function observe(
  s: Progress,
  p: Policy | undefined,
  event: Signal,
  now: number,
) {
  const log = s.integrity;
  if (
    !log ||
    !p?.enabled ||
    s.finished ||
    event.sequence !== log.events.length ||
    event.position !== s.current ||
    log.events.some((e) => e.id === event.id)
  )
    return false;
  const kind = event.kind;
  if (kind === "copy" || kind === "paste") {
    if (p.clipboard === "off") return false;
  } else if (kind !== "offline" && !p[kind]) return false;
  const counted = kind !== "offline" && kind !== "focus";
  const group = (k: Signal["kind"]) =>
    k === "offline"
      ? "offline"
      : k === "copy" || k === "paste"
        ? "clipboard"
        : "window";
  // One transition may fire blur, fullscreenchange and visibilitychange.
  const prev = log.events
    .slice()
    .reverse()
    .find((e) => group(e.kind) === group(kind));
  if (prev && now - prev.at < 2500 && (!counted || prev.counted)) return false;
  if (
    log.events.length >= 160 ||
    (!counted && log.events.length - log.count >= 80)
  )
    return false;
  log.events.push({ ...event, at: now, counted });
  if (counted && ++log.count === p.max && p.auto) log.due = now + grace;
  return true;
}
export function trail(accepted: number): Trail {
  return { accepted, count: 0, events: [], due: 0, automatic: false };
}
export function enforce(s: Progress, now: number) {
  const t = s.integrity;
  if (!s.finished && t?.due && now >= t.due && t.due < s.deadline) {
    s.finished = t.due;
    s.rev++;
    t.automatic = true;
  }
}
