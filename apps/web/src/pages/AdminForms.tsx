import { useSearchParams } from "react-router";
import { useState } from "react";
import { api } from "@/lib/session";
import { Action, Current } from "@/components/Action";
import { Run } from "@/studio/Controls";
import { useQuery } from "@tanstack/react-query";
import { Loading, Notice } from "@/components/ui/common";
import { modes, type Draft } from "../../../../packages/validation/arcade";
import {
  topics,
  clocks,
  achievements,
  type daily,
} from "../../../../packages/validation/arena";
import { Preview } from "@/studio/Question";
export type Row = Record<string, string | number | null>;
type Switch =
  | "registration"
  | "publication"
  | "ai"
  | "live"
  | "gaming"
  | "publicGames"
  | "challenge";
type Config = {
  version: number;
  doc: Record<Switch, boolean> & {
    quota: number;
    globalLimit: number;
    daily: typeof daily;
    disabled: string[];
    hiddenBadges: string[];
  };
};
const features: Record<Switch, string> = {
  registration: "Account registration",
  publication: "Quiz and question publication",
  ai: "AI drafts and generation",
  live: "New live exams",
  gaming: "New games",
  publicGames: "Public custom game hosting",
  challenge: "Daily Challenge",
};
const why = (
  <label>
    Reason
    <input
      name="reason"
      autoComplete="off"
      className="field"
      required
      minLength={4}
      maxLength={300}
    />
  </label>
);
export function Platform() {
  const [params] = useSearchParams();
  const sections = ["General", "AI limits", "Gaming", "Daily Challenge"];
  const [tab, show] = useState(
    Math.max(
      0,
      ["general", "ai", "gaming", "daily"].indexOf(
        params.get("panel") ?? "general",
      ),
    ),
  );
  const [message, notify] = useState("");
  const scope: Record<string, number> = {
    ai: 1,
    gaming: 2,
    publicGames: 2,
    challenge: 3,
  };
  const config = useQuery({
    queryKey: ["platform"],
    queryFn: () => api<Config>("admin/settings"),
    staleTime: 0,
  });
  if (config.error) return <Notice urgent>{config.error.message}</Notice>;
  if (!config.data) return <Loading />;
  const { doc, version } = config.data;
  return (
    <>
      <div className="cp-tabs">
        {sections.map((name, i) => (
          <button
            key={name}
            aria-pressed={i === tab}
            onClick={() => {
              show(i);
              notify("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      <Action
        key={version + "-" + tab}
        label="Save settings"
        run={async (f) => {
          const next = { ...doc };
          for (const k of Object.keys(features) as Switch[])
            if ((scope[k] ?? 0) === tab) next[k] = f.has(k);
          if (!confirm("Apply these platform settings?"))
            throw Error("No settings changed.");
          const [category, topic] = String(f.get("deck")).split("/");
          await api("admin/settings", {
            version,
            current: f.get("current"),
            reason: f.get("reason"),
            doc: {
              ...next,
              quota: tab === 1 ? Number(f.get("quota")) : doc.quota,
              globalLimit:
                tab === 1 ? Number(f.get("globalLimit")) : doc.globalLimit,
              hiddenBadges:
                tab !== 2
                  ? doc.hiddenBadges
                  : achievements.filter((b) => !f.has(b)),
              disabled:
                tab !== 2 ? doc.disabled : modes.filter((m) => !f.has(m)),
              daily:
                tab !== 3
                  ? doc.daily
                  : {
                      ...doc.daily,
                      category,
                      topic,
                      seconds: Number(f.get("seconds")),
                      difficulty: f.get("difficulty"),
                    },
            },
          });
          await config.refetch();
          notify("Settings saved.");
        }}
      >
        <h2>Feature availability · v{version}</h2>
        <p>
          Changes apply to new requests. Existing sessions keep their rules.
        </p>
        <div className="op-options">
          {Object.entries(features)
            .filter(([k]) => (scope[k] ?? 0) === tab)
            .map(([k, label]) => (
              <label className="check" htmlFor={"flag-" + k} key={k}>
                <input
                  id={"flag-" + k}
                  role="switch"
                  name={k}
                  type="checkbox"
                  defaultChecked={doc[k as Switch]}
                />
                {label}
              </label>
            ))}
        </div>
        {tab === 1 && (
          <>
            <h2>Generation requests per UTC day</h2>
            {(["quota", "globalLimit"] as const).map((k) => (
              <label key={k}>
                {k === "quota" ? "Per account" : "Platform total"}
                <input
                  className="field"
                  type="number"
                  name={k}
                  defaultValue={doc[k]}
                  min={0}
                  max={999999}
                  required
                />
              </label>
            ))}
          </>
        )}
        {tab === 2 && (
          <>
            <h2>Enabled games</h2>
            <div className="op-options">
              {modes.map((m) => (
                <label key={m} className="check">
                  <input
                    type="checkbox"
                    name={m}
                    defaultChecked={!doc.disabled.includes(m)}
                  />
                  {m}
                </label>
              ))}
            </div>
            <details>
              <summary>Visible achievements</summary>
              <p>Hiding a badge preserves the underlying milestones and XP.</p>
              <div className="op-options">
                {achievements.map((b) => (
                  <label className="check" key={b}>
                    <input
                      type="checkbox"
                      name={b}
                      defaultChecked={!doc.hiddenBadges.includes(b)}
                    />
                    {b}
                  </label>
                ))}
              </div>
            </details>
          </>
        )}
        {tab === 3 && (
          <>
            <h2>Daily Challenge · five questions</h2>
            <label>
              Deck
              <select
                name="deck"
                className="field"
                defaultValue={doc.daily.category + "/" + doc.daily.topic}
              >
                {Object.entries(topics).flatMap(([k, ts]) =>
                  ts.map((t) => <option key={t}>{k + "/" + t}</option>),
                )}
              </select>
            </label>
            <label>
              Difficulty
              <select
                name="difficulty"
                className="field"
                defaultValue={doc.daily.difficulty}
              >
                {["Easy", "Medium", "Hard"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label>
              Seconds per question
              <select
                className="field"
                name="seconds"
                defaultValue={doc.daily.seconds}
              >
                {clocks.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <h2>Confirm changes</h2>
        {why}
        <Current />
      </Action>
    </>
  );
}
function localDate(value: number) {
  const d = new Date(value * 1000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function Announcement({
  row = {},
  refresh,
}: {
  row?: Row;
  refresh: () => void;
}) {
  return (
    <Action
      label="Save announcement"
      run={async (f) => {
        const date = (k: string) => new Date(String(f.get(k))).getTime() / 1000;
        if (!confirm("Save this announcement and its visibility?"))
          throw Error("No changes saved.");
        await api("admin/notice", {
          id: row.id,
          version: row.version ?? 0,
          title: f.get("title"),
          message: f.get("message"),
          kind: f.get("kind"),
          audience: f.get("audience"),
          published: f.has("published"),
          dismissible: f.has("dismissible"),
          starts: date("starts"),
          expires: f.get("expires") ? date("expires") : null,
        });
        refresh();
      }}
    >
      <label>
        Title
        <input
          className="field"
          required
          name="title"
          maxLength={100}
          defaultValue={row.title ?? ""}
        />
      </label>
      <label>
        Message
        <textarea
          className="field"
          required
          name="message"
          maxLength={800}
          defaultValue={row.message ?? ""}
        />
      </label>
      <label>
        Type
        <select
          name="kind"
          className="field"
          defaultValue={row.kind ?? "Information"}
        >
          <option>Information</option>
          <option>Warning</option>
          <option>Maintenance</option>
        </select>
      </label>
      <label>
        Audience
        <select
          name="audience"
          className="field"
          defaultValue={row.audience ?? "Everyone"}
        >
          <option>Everyone</option>
          <option>Members</option>
          <option>Visitors</option>
        </select>
      </label>
      <label>
        Starts · local time
        <input
          className="field"
          name="starts"
          type="datetime-local"
          required
          defaultValue={localDate(Number(row.starts ?? Date.now() / 1000))}
        />
      </label>
      <label>
        Expires · optional
        <input
          className="field"
          name="expires"
          type="datetime-local"
          defaultValue={row.expires ? localDate(+row.expires) : ""}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          name="published"
          defaultChecked={!!row.published}
        />
        Published
      </label>
      <label className="check">
        <input
          type="checkbox"
          name="dismissible"
          defaultChecked={!!(row.dismissible ?? 1)}
        />
        Dismissible
      </label>
    </Action>
  );
}
export function Triage({ row, refresh }: { row: Row; refresh: () => void }) {
  return (
    <Action
      label="Update report"
      run={async (f) => {
        if (!confirm("Record this report decision?"))
          throw Error("Decision cancelled.");
        await api("admin/triage", {
          id: row.id,
          version: row.version,
          status: f.get("status"),
          reason: f.get("reason"),
          notes: f.get("notes"),
        });
        refresh();
      }}
    >
      <label>
        Decision
        <select className="field" name="status">
          <option>Under review</option>
          <option>Resolved</option>
          <option>Rejected</option>
        </select>
      </label>
      {why}
      <label>
        Internal notes
        <textarea
          className="field"
          name="notes"
          minLength={4}
          required
          maxLength={300}
          defaultValue={row.notes ?? ""}
        />
      </label>
    </Action>
  );
}
export function GameReview({
  row,
  refresh,
}: {
  row: Row;
  refresh: () => void;
}) {
  const game = useQuery({
    queryKey: ["inspect", row.id, row.version],
    queryFn: () => api<Draft>("arena/queue/" + row.id),
    gcTime: 0,
  });
  const [reason, set] = useState("");
  if (game.error) return <Notice urgent>{game.error.message}</Notice>;
  if (!game.data) return <Loading />;
  const { doc, version, id } = game.data;
  return (
    <>
      <h3>
        {doc.title} · {doc.settings.mode}
      </h3>
      <p>{doc.description}</p>
      {doc.items.map((q, i) => (
        <Preview key={i} q={q} solution={q} />
      ))}
      <label>
        Decision reason
        <input
          className="field"
          value={reason}
          maxLength={300}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="tools">
        {["Approved", "Rejected"].map((status) => (
          <Run
            key={status}
            run={async () => {
              if (reason.trim().length < 4) throw Error("Give a reason.");
              if (!confirm("Record this game as " + status + "?")) return;
              await api("arena/decision", { id, version, reason, status });
              refresh();
            }}
          >
            {status}
          </Run>
        ))}
      </div>
    </>
  );
}
