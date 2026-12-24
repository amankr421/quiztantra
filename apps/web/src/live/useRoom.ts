import { useCallback, useEffect, useRef, useState } from "react";
import { api, RequestFailure, RateLimited } from "@/lib/session";
import { device } from "./device";
import type { Snapshot, Request } from "../../../../packages/validation/live";
import type { Command } from "../../../../packages/validation/exam";
export function useRoom(id: string) {
  const path = "rooms/" + id;
  const [room, set] = useState<Snapshot>(),
    [error, warn] = useState(""),
    [online, status] = useState(false);
  const last = useRef({ payload: "", id: "" });
  const [denied, deny] = useState(false);
  const request = useCallback(
    async (input: Partial<Request> = {}) => {
      try {
        const r = await api<Snapshot>(path + "/state", { device, ...input });
        set((old) =>
          old && (old.seq > r.seq || (old.seq === r.seq && old.now > r.now))
            ? old
            : r,
        );
        warn("");
        return r;
      } catch (e) {
        if (e instanceof RequestFailure && e.status === 409) {
          void api<Snapshot>(path + "/state", { device })
            .then(set)
            .catch(() => {});
        } else if (e instanceof RequestFailure && e.status < 500) {
          warn(e.message);
          if ([401, 403, 404].includes(e.status)) {
            deny(true);
            set(undefined);
          }
        } else
          warn(
            e instanceof RateLimited
              ? "Rate limited. Reconnecting…"
              : "Connection interrupted. Keep this tab open.",
          );
        throw e;
      }
    },
    [path],
  );
  const stopped = !!(
    denied ||
    room?.other ||
    room?.removed ||
    room?.phase === "cancelled" ||
    room?.published
  );
  useEffect(() => {
    let dead = false,
      ws: WebSocket | undefined,
      timer: number | undefined,
      poll: number | undefined,
      queued: number | undefined,
      failures = 0;
    const refresh = () => {
      if (dead || queued) return;
      queued = window.setTimeout(() => {
        queued = undefined;
        void request().catch(() => {});
      }, 180);
    };
    const reconnect = (wait = 0) => {
      if (dead) return;
      status(false);
      clearTimeout(timer);
      timer = window.setTimeout(
        connect,
        Math.max(
          wait,
          Math.min(15000, 500 * 2 ** failures++) + Math.random() * 500,
        ),
      );
    };
    async function connect() {
      if (dead || ws?.readyState === 1) return;
      try {
        const r = await request();
        if (
          dead ||
          r.other ||
          r.removed ||
          r.published ||
          r.phase === "cancelled"
        )
          return;
        await api(path + "/ticket", { device });
        if (dead) return;
        ws = new WebSocket(
          (location.protocol === "https:" ? "wss:" : "ws:") +
            "//" +
            location.host +
            "/api/v1/" +
            path +
            "/socket",
        );
        ws.onopen = () => {
          if (!dead) {
            status(true);
            failures = 0;
          }
        };
        ws.onmessage = refresh;
        ws.onclose = (ev) => {
          if (ev.code === 4002) refresh();
          else reconnect();
        };
      } catch (e) {
        if (e instanceof RequestFailure && [401, 403, 404].includes(e.status))
          return;
        reconnect(e instanceof RateLimited ? e.until - Date.now() : 0);
      }
    }
    function resume() {
      if (ws?.readyState === 1) refresh();
      else {
        clearTimeout(timer);
        void connect();
      }
    }
    if (!stopped) {
      timer = window.setTimeout(connect, 0);
      poll = window.setInterval(() => {
        if (ws?.readyState !== 1 && navigator.onLine) refresh();
      }, 10000);
      window.addEventListener("online", resume);
      window.addEventListener("pageshow", resume);
      window.addEventListener("focus", resume);
    }
    return () => {
      dead = true;
      clearTimeout(timer);
      clearTimeout(queued);
      clearInterval(poll);
      ws?.close();
      window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
    };
  }, [path, request, stopped]);
  const send = async (change?: Command) => {
    const payload = JSON.stringify(change);
    if (change && last.current.payload !== payload)
      last.current = { payload, id: crypto.randomUUID() };
    const r = await request(
      change ? { change, commandId: last.current.id } : {},
    );
    if (!r.view || r.phase === "paused") throw Error("Check the room status.");
    return r.view;
  };
  return { room, request, online, error, send };
}
