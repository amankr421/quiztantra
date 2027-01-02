import { useQuery } from "@tanstack/react-query";
import { api, useSession } from "@/lib/session";
import { useState } from "react";
type Announcement = {
  id: string;
  version: number;
  message: string;
  kind: string;
  title: string;
  dismissible: number;
  expires: number | null;
};
export function Notices({ panel = false }: { panel?: boolean }) {
  const user = useSession();
  const { data, error } = useQuery({
    queryKey: ["announcements", user.data?.id],
    enabled: !user.isPending,
    queryFn: () => api<Announcement[]>("community/announcements"),
    refetchInterval: panel ? false : 60000,
  });
  const [closed, hide] = useState<string[]>([]);
  if (panel && error) return <p role="alert">Announcements are unavailable.</p>;
  if (panel && !data) return <p role="status">Loading announcements…</p>;
  const items = data?.map((a) => {
    const key = "notice-" + a.id + "-" + a.version;
    if (
      closed.includes(key) ||
      sessionStorage.getItem(key) ||
      (a.expires && a.expires * 1000 < Date.now())
    )
      return null;
    return (
      <aside
        key={key}
        className="wrap py-3 text-sm break-words"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <strong>
          {a.kind} · {a.title}
        </strong>{" "}
        {a.message}{" "}
        {a.dismissible ? (
          <button
            className="min-h-[44px] underline"
            onClick={() => {
              hide([...closed, key]);
              sessionStorage.setItem(key, "1");
            }}
          >
            Dismiss
          </button>
        ) : null}
      </aside>
    );
  });
  return panel && !items?.some(Boolean) ? (
    <p>No active announcements.</p>
  ) : (
    items
  );
}
export function PlayerReport({ alias }: { alias: string }) {
  const [busy, set] = useState(false),
    [status, say] = useState("");
  return (
    <>
      {" "}
      <button
        className="text-sm underline"
        disabled={busy}
        aria-label={"Report " + alias}
        onClick={async () => {
          const reason = prompt(
            "Describe the problem with " + alias + " (4–500 characters).",
          );
          if (!reason) return;
          set(true);
          try {
            await api("community/report", { alias, reason });
            say("Report sent.");
          } catch (e) {
            say((e as Error).message);
          } finally {
            set(false);
          }
        }}
      >
        Report
      </button>
      <small role="status">{status}</small>
    </>
  );
}
