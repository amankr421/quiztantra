import { useEffect, useRef, useState } from "react";
import { api, RateLimited, RequestFailure } from "@/lib/session";
import { enterFullscreen } from "@/components/Integrity";
import { device } from "../live/device";
import {
  labels,
  type Trail,
  type Signal,
  type EventKind,
} from "../../../../packages/validation/integrity";
import type { View } from "../../../../packages/validation/exam";

export function Monitor({
  view,
  now,
  onDue,
}: {
  view: View;
  now: number;
  onDue: (due: number) => void;
}) {
  const p = view.rules.integrity!,
    s = view.state;
  const [log, set] = useState(s.integrity!),
    [message, warn] = useState(""),
    [full, change] = useState(!!document.fullscreenElement);
  const latest = useRef({ s, log });
  useEffect(() => {
    latest.current = { s, log };
    if (s.integrity!.events.length > log.events.length) set(s.integrity!);
  }, [s, log]);
  useEffect(() => {
    if (log.due) onDue(log.due);
  }, [log.due, onDue]);
  const room = view.room;
  useEffect(() => {
    let stopped = false,
      sending = false,
      leaving = false,
      hiddenAt = 0,
      hadFull = !!document.fullscreenElement;
    let delayed = 0,
      retry = 0,
      offline = !navigator.onLine,
      failures = 0;
    const queue: Signal[] = [];
    async function send() {
      if (stopped || sending || retry || !navigator.onLine || !queue.length)
        return;
      sending = true;
      const signal = queue[0]!;
      try {
        const r = await api<{ integrity?: Trail; finished?: boolean }>(
          room ? "rooms/" + room + "/state" : "exams/observe",
          room ? { device, signal } : { attempt: s.id, signal },
        );
        if (stopped) return;
        if (r.finished) {
          onDue(1);
          return;
        }
        if (
          r.integrity &&
          r.integrity.events.length >= latest.current.log.events.length
        ) {
          latest.current.log = r.integrity;
          set(r.integrity);
        }
        queue.shift();
        failures = 0;
        warn("");
      } catch (e) {
        if (stopped) return;
        if (e instanceof RequestFailure && e.status < 500) {
          warn("Monitoring paused. Refresh to check your attempt.");
          queue.length = 0;
          return;
        }
        warn("Observation pending. Keep this tab open to reconnect.");
        retry = window.setTimeout(
          () => {
            retry = 0;
            void send();
          },
          e instanceof RateLimited
            ? Math.max(1000, e.until - Date.now())
            : Math.min(30000, 3000 * 2 ** failures++),
        );
      } finally {
        sending = false;
      }
      void send();
    }
    function record(kind: EventKind) {
      if (leaving || stopped || queue.length >= 8) return;
      const { log, s } = latest.current;
      if (log.events.length >= 160) return;
      queue.push({
        kind,
        id: crypto.randomUUID(),
        position: s.current,
        sequence: log.events.length + queue.length,
      });
      void send();
    }
    function visibility() {
      clearTimeout(delayed);
      if (document.hidden) {
        hiddenAt = Date.now();
        if (p.tab)
          delayed = window.setTimeout(() => {
            if (document.hidden) {
              record("tab");
              hiddenAt = 0;
            }
          }, 1100);
      } else {
        if (p.tab && hiddenAt && Date.now() - hiddenAt >= 1100) record("tab");
        hiddenAt = 0;
      }
    }
    function blur() {
      if (!p.focus || document.hidden) return;
      clearTimeout(delayed);
      delayed = window.setTimeout(() => {
        if (!document.hidden && !document.hasFocus()) record("focus");
      }, 1600);
    }
    function focus() {
      if (!document.hidden) clearTimeout(delayed);
    }
    function fullscreen() {
      const active = !!document.fullscreenElement;
      change(active);
      if (!active && hadFull && p.exit && !(document.hidden && p.tab)) {
        clearTimeout(delayed);
        delayed = window.setTimeout(() => {
          if (!document.fullscreenElement) record("exit");
        }, 900);
      }
      hadFull = active;
    }
    function clipboard(e: Event) {
      if (
        p.clipboard === "off" ||
        !(e.target instanceof Element) ||
        !e.target.closest(".sitting")
      )
        return;
      if (p.clipboard === "restrict") e.preventDefault();
      record(e.type === "copy" ? "copy" : "paste");
    }
    function disconnect() {
      offline = true;
      warn("Offline. Reconnect to sync. This does not count.");
    }
    function online() {
      if (offline) {
        offline = false;
        record("offline");
      }
      void send();
    }
    function hide() {
      leaving = true;
      clearTimeout(delayed);
    }
    function show() {
      leaving = false;
      change(!!document.fullscreenElement);
    }
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", fullscreen);
    document.addEventListener("copy", clipboard);
    document.addEventListener("paste", clipboard);
    const listeners = {
      offline: disconnect,
      online,
      blur,
      focus,
      pagehide: hide,
      pageshow: show,
    };
    for (const [k, f] of Object.entries(listeners))
      window.addEventListener(k, f);
    return () => {
      stopped = true;
      clearTimeout(delayed);
      clearTimeout(retry);
      for (const [k, f] of Object.entries(listeners))
        window.removeEventListener(k, f);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", fullscreen);
      document.removeEventListener("copy", clipboard);
      document.removeEventListener("paste", clipboard);
    };
  }, [s.id, p.enabled, p.tab, p.exit, p.focus, p.clipboard, room, onDue]);
  const last = log.events.at(-1);
  return (
    <aside className="integrity-warning" aria-label="Integrity monitoring">
      <div role="status">
        Monitoring on · {log.count}{" "}
        {log.count === 1 ? "violation" : "violations"} ·{" "}
        {Math.max(0, p.max - log.count)} remaining
        {last && (
          <p>
            {last.counted ? "Warning " + log.count + " · " : "Advisory · "}
            {labels[last.kind]}.{" "}
            {last.counted
              ? "Stay in the exam and follow the agreed rules."
              : "This does not count."}
          </p>
        )}
        {message && <p>{message}</p>}
      </div>
      {log.due > 0 && (
        <>
          <strong role="alert">
            Limit reached. Saved answers will submit automatically.
          </strong>{" "}
          {Math.min(10, Math.max(0, Math.ceil((log.due - now) / 1000)))}s
        </>
      )}
      {p.fullscreen &&
        !full &&
        (document.fullscreenEnabled ? (
          <div>
            <button
              onClick={() => enterFullscreen().catch((e) => warn(e.message))}
            >
              Return to fullscreen
            </button>
          </div>
        ) : (
          <p>Fullscreen unavailable on this browser. Continue without it.</p>
        ))}
    </aside>
  );
}
