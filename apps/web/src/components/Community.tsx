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
export function Notices() {
  const user = useSession();
  const { data } = useQuery({
    queryKey: ["announcements", user.data?.id],
    enabled: !user.isPending,
    queryFn: () => api<Announcement[]>("community/announcements"),
    refetchInterval: 60000,
  });
  const [closed, hide] = useState<string[]>([]);
  return data?.map((a) => {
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
