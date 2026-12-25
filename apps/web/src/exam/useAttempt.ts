import { useEffect, useRef, useState } from "react";
import { api, RateLimited, RequestFailure } from "@/lib/session";
import type { View, Command } from "../../../../packages/validation/exam";
type Draft = Pick<Command, "value" | "marked">;
type Action = Partial<Pick<Command, "check" | "next" | "submit">>;
function restore(key: string, v: View): Draft {
  const i = v.state.items[v.state.current]!;
  try {
    const pending = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      pending?.rev === v.state.rev &&
      Array.isArray(pending.value) &&
      !i.locked
    )
      return { value: pending.value, marked: pending.marked };
  } catch {
    /* Storage may be disabled. */
  }
  return { value: i.value, marked: i.marked };
}
export type Channel = {
  hostPaced: boolean;
  send: (change?: Command) => Promise<View>;
};
export function useAttempt(initial: View, uid: string, channel?: Channel) {
  const key = "qt-pending-" + uid + "-" + initial.state.id;
  const [view, setView] = useState(initial),
    [draft, setDraft] = useState(() => restore(key, initial));
  const [message, notify] = useState(""),
    [busy, setBusy] = useState(false),
    [moving, move] = useState(false);
  const [tick, tock] = useState(Date.now),
    offset = useRef(initial.now - Date.now());
  const [retry, wait] = useState(0);
  const [seal, onDue] = useState(initial.state.integrity?.due ?? 0);
  const [stopped, stop] = useState(false);
  const current = useRef(draft),
    running = useRef(false),
    queue = useRef<Action | undefined>(undefined);
  const s = view.state,
    i = s.items[s.current]!;
  const due = Math.min(
    seal || Infinity,
    view.rules.timer ? Math.min(s.deadline, s.since + i.left) : s.deadline,
  );
  const now = tick + offset.current;
  const dirty =
    draft.marked !== i.marked ||
    JSON.stringify(draft.value) !== JSON.stringify(i.value);
  function remember(d: Draft | null, rev = s.rev) {
    try {
      if (d) sessionStorage.setItem(key, JSON.stringify({ ...d, rev }));
      else sessionStorage.removeItem(key);
    } catch {
      /* Server saves remain available. */
    }
  }
  function update(patch: Partial<Draft>) {
    const d = { ...current.current, ...patch };
    current.current = d;
    setDraft(d);
    remember(d);
  }
  function act(action: Action) {
    if (running.current) {
      queue.current = action;
      move(true);
      return;
    }
    void sync(action);
  }
  async function sync(action?: Action, read = false) {
    if (running.current || s.finished) return;
    running.current = true;
    setBusy(true);
    move(!!action || read);
    const sent = current.current;
    try {
      const next = channel
        ? await channel.send(
            read ? undefined : { ...sent, rev: s.rev, ...action },
          )
        : read
          ? await api<View>("exams/attempt/" + s.id)
          : await api<View>("exams/save", {
              attempt: s.id,
              change: { ...sent, rev: s.rev, ...action },
            });
      offset.current = next.now - Date.now();
      tock(Date.now());
      const n = next.state.items[next.state.current]!;
      if (!next.prompt && !next.state.finished) next.prompt = view.prompt;
      if (
        next.conflict ||
        next.state.finished ||
        action ||
        read ||
        current.current === sent
      ) {
        const d = { value: n.value, marked: n.marked };
        current.current = d;
        setDraft(d);
        remember(null);
      } else remember(current.current, next.state.rev);
      if (next.conflict || next.state.finished) queue.current = undefined;
      notify(
        next.conflict
          ? "The server advanced this attempt. The latest saved response is shown."
          : "",
      );
      setView(next);
      wait(0);
      if (next.state.current !== s.current || next.state.finished) {
        window.scrollTo(0, 0);
        document.querySelector("main")?.focus();
      }
    } catch (e) {
      if (e instanceof RequestFailure && e.status < 500) {
        queue.current = undefined;
        stop(true);
        notify(e.message + " Return to history to check this attempt.");
        return;
      }
      const delay = e instanceof RateLimited ? e.until : Date.now() + 5000;
      if (action) queue.current = action;
      notify(
        e instanceof TypeError
          ? "Connection lost. Keep this tab open to sync."
          : e instanceof Error
            ? e.message
            : "Save failed.",
      );
      wait(delay);
    } finally {
      running.current = false;
      setBusy(false);
      move(!!queue.current);
    }
  }
  useEffect(() => {
    if (s.finished) return;
    const timer = setInterval(() => tock(Date.now()), 300);
    const online = () => {
      wait(0);
      tock(Date.now());
    };
    window.addEventListener("online", online);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", online);
    };
  }, [s.finished]);
  useEffect(() => {
    if (stopped || busy || s.finished || retry > Date.now()) return;
    if (now >= due) {
      queue.current = undefined;
      void sync(undefined, true);
      return;
    }
    if (queue.current) {
      const action = queue.current;
      queue.current = undefined;
      void sync(action);
      return;
    }
    if (!dirty) return;
    const timer = setTimeout(() => void sync(), 450);
    return () => clearTimeout(timer);
  }, [stopped, busy, dirty, draft, s, now >= due, retry, retry > tick]);
  useEffect(() => {
    const flush = () => {
      if (dirty && !running.current && !s.finished)
        void (
          channel
            ? channel.send({ ...current.current, rev: s.rev })
            : api("exams/save", {
                attempt: s.id,
                change: { ...current.current, rev: s.rev },
              })
        ).catch(() => {});
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [dirty, s]);
  return {
    view,
    onDue,
    draft,
    update,
    act,
    now,
    due,
    stopped,
    blocked: stopped || moving || now >= due || retry > tick,
    status:
      message +
        (retry > tick
          ? " Retrying in " + Math.ceil((retry - tick) / 1000) + "s."
          : "") || (busy ? "Saving…" : dirty ? "Unsaved changes" : "Saved"),
    problem: !!message,
  };
}
