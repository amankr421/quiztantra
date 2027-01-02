import Canopy, { Drawer, href, useSection } from "./Canopy";
import { Overview, type SummaryData } from "./Overview";
import type { ReactNode } from "react";
import Packs from "./Packs";
import { lazy, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, client, type Account } from "@/lib/session";
import { Notice, Loading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { Users } from "./Admin";
import { Bank } from "@/studio/Bank";
import { Catalog, Taxonomy, ReviewPanel } from "@/studio/Catalog";
import { call, type Term } from "@/studio/shared";
import { Pages, Run } from "@/studio/Controls";
import { download } from "@/lib/download";
import {
  Platform,
  Triage,
  Announcement,
  GameReview,
  type Row,
} from "./AdminForms";
import "@/studio/studio.css";
import "./operations.css";
const Ranks = lazy(() =>
  import("@/arena/Arena").then((m) => ({ default: m.Ranks })),
);
const filters: Record<string, string[]> = {
  quizzes: [
    "Draft",
    "Published",
    "Archived",
    "Pending",
    "Reported",
    "private",
    "public",
    "unlisted",
  ],
  categories: ["Active", "Inactive"],
  exams: ["Completed", "Incomplete"],
  seats: ["Completed", "Incomplete"],
  live: ["lobby", "running", "paused", "closing", "closed", "cancelled"],
  games: ["lobby", "playing", "finished"],
  designs: ["Private", "Pending", "Approved", "Rejected", "Archived"],
  rewards: ["Official", "Custom", "Excluded"],
  ai: ["accepted", "failed", "invalid", "reserved"],
  practice: ["Weak", "Other"],
  moderation: ["Publication", "Custom game", "Question", "Player"],
  reports: ["Open", "Under review", "Resolved", "Rejected"],
  announcements: ["Draft", "Live", "Scheduled", "Expired"],
};
const fields: Record<string, string[]> = {
  quizzes: ["title", "access", "version", "status"],
  categories: ["name", "position", "personal", "official", "status"],
  exams: ["student", "started", "status"],
  live: ["id", "seats", "status"],
  seats: ["account", "room", "status"],
  games: ["mode", "seats", "status", "wake"],
  designs: ["title", "mode", "version", "status"],
  rewards: ["alias", "kind", "xp", "score", "status"],
  moderation: ["kind", "title", "created", "status"],
  reports: ["kind", "reason", "created", "status"],
  audit: ["action", "actor_name", "at"],
  announcements: ["title", "audience", "starts", "status"],
  ai: ["date", "outcome", "requests"],
  practice: ["topic", "learners", "correct", "total", "status"],
};
const names: Record<string, string> = {
  at: "Date and time",
  id: "Record ID",
  started: "Started",
  finished: "Finished",
  actor: "Actor",
  actor_name: "Performed by",
  xp: "XP",
  model_file: "Model availability",
  per_user: "Requests per account",
  global_daily: "Daily platform limit",
  attempts: "Attempts",
  ai_drafts: "AI drafts",
  learning: "Learning sessions",
  requests: "AI requests",
  accepted: "AI questions generated",
  failed: "AI failures",
  reserved: "AI reservations",
  completed_items: "Practice questions",
  mean_accuracy: "Mean accuracy (%)",
  pending: "Pending reviews",
  retained_questions: "AI draft questions",
  wake: "Next / last deadline",
  eligible: "Archive eligible",
};
const label = (key: string) => names[key] ?? key.replaceAll("_", " ");
function value(k: string, v: Row[string] | undefined, short = false) {
  if (v == null) return k === "actor" || k === "actor_name" ? "System" : "—";
  if (k === "action") return String(v).replaceAll("_", " ");
  if (
    typeof v === "string" &&
    ["reason", "detail", "notes", "target"].includes(k)
  )
    return v.replace(
      /(?:bearer\s+|(?:token|secret|password|otp|authorization|cookie|api[_-]?key|recovery code)\s*[:=]\s*)\S+|https?:\/\/\S+|[\w.+-]+@[\w.-]+|\b\d{6}\b|[\w-]{42,}/gi,
      "[redacted]",
    );
  if (
    typeof v === "number" &&
    [
      "at",
      "started",
      "finished",
      "wake",
      "created",
      "updated",
      "starts",
      "expires",
    ].includes(k)
  )
    return new Date(v < 1e11 ? v * 1000 : v).toLocaleString();
  if (
    short &&
    typeof v === "string" &&
    v.length > 27 &&
    /^[a-f0-9-]+$/i.test(v)
  )
    return v.slice(0, 10) + "…";
  return String(v);
}
function Details({ row }: { row: Row }) {
  return (
    <dl className="op-details">
      {Object.entries(row).map(([k, v]) => (
        <div key={k}>
          <dt>{label(k)}</dt>
          <dd>
            {["summary", "rules", "integrity"].includes(k) && v ? (
              <details>
                <summary>View {k}</summary>
                <pre>
                  {JSON.stringify(
                    JSON.parse(String(v)),
                    (key, part) =>
                      /password|secret|token|credential|otp|cookie|key|answers/i.test(
                        key,
                      )
                        ? "[redacted]"
                        : part,
                    2,
                  )}
                </pre>
              </details>
            ) : (
              value(k, v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function Metrics({ row, keys }: { row: Row; keys?: string[] }) {
  return (
    <dl className="op-metrics">
      {(keys ?? Object.keys(row)).map((k) => (
        <div key={k}>
          <dt>{label(k)}</dt>
          <dd>{row[k] ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
function Summary({ area, user }: { area: string; user: Account }) {
  const [days, set] = useState(7);
  const info = useQuery({
    queryKey: ["overview", user.id, days, area],
    queryFn: () =>
      api<SummaryData>("admin/overview?days=" + days + "&section=" + area),
    staleTime: 30000,
    enabled: area !== "provider",
  });
  const provider = useQuery({
    queryKey: ["provider"],
    enabled: area === "provider",
    queryFn: () => api<Row>("admin/provider"),
  });
  if (area === "provider" ? provider.error : info.error)
    return <Notice urgent>Could not load analytics.</Notice>;
  if (area === "provider")
    return provider.data ? (
      <>
        <h2>Generation service</h2>
        <Details row={provider.data} />
        <p>
          Configuration does not guarantee availability. Daily limits reset at
          midnight UTC.
        </p>
      </>
    ) : (
      <Loading />
    );
  if (!info.data) return <Loading />;
  const { counts } = info.data;
  if (area === "ai")
    return (
      <>
        <h2>Generation totals</h2>
        <Metrics
          row={counts}
          keys={[
            "ai_drafts",
            "retained_questions",
            "requests",
            "accepted",
            "failed",
            "reserved",
          ]}
        />
        <p>
          Each accepted generation produces one question. Invalid responses
          failed validation. Failed requests include timeouts.
        </p>
      </>
    );
  if (area === "practice")
    return (
      <>
        <Metrics
          row={counts}
          keys={[
            "practice_sessions",
            "finished_sessions",
            "incomplete",
            "learning",
            "mock_tests",
            "completed_items",
            "mean_accuracy",
          ]}
        />
        <h2>Practised topics</h2>
        <p>
          At least three learners per topic. Weak indicates fewer than half
          correct.
        </p>
      </>
    );
  return <Overview user={user} days={days} set={set} data={info.data} />;
}
function RecordActions({
  row: r,
  area,
  refresh,
}: {
  row: Row;
  area: string;
  refresh: () => void;
}) {
  const act = (name: string, path: string, data: Row) => (
    <Run
      run={async () => {
        const reason = prompt(name + " · Enter a reason (4–300 characters)");
        if (reason && confirm(name + "?")) {
          await api("admin/" + path, { ...data, reason });
          refresh();
        }
      }}
    >
      {name}
    </Run>
  );
  const queue = area === "moderation",
    report = area === "reports";
  const release =
    queue && r.kind === "Publication"
      ? r.id
      : report &&
          r.kind === "Question" &&
          ["Open", "Under review"].includes(String(r.status))
        ? r.resource
        : area === "quizzes" && r.access === "public"
          ? r.release
          : null;
  return (
    <>
      {release && <ReviewPanel id={String(release)} refresh={refresh} />}
      {area === "quizzes" && !!r.eligible && (
        <div className="tools">
          {act(
            r.status === "Archived" ? "Restore quiz" : "Archive quiz",
            "content",
            {
              kind: "quiz",
              id: r.id!,
              version: r.version!,
              action: r.status === "Archived" ? "restore" : "archive",
            },
          )}
        </div>
      )}
      {((area === "designs" && r.status === "Pending") ||
        (queue && r.kind === "Custom game")) && (
        <GameReview row={r} refresh={refresh} />
      )}
      {area === "designs" &&
        r.status === "Approved" &&
        act("Withdraw approval", "content", {
          kind: "design",
          action: "withdraw",
          id: r.id!,
          version: r.version!,
        })}
      {area === "live" &&
        ["running", "paused", "lobby"].includes(String(r.status)) &&
        act("Close exam and seal current responses", "close", {
          kind: "live",
          id: r.id!,
        })}
      {area === "games" &&
        ["lobby", "playing"].includes(String(r.status)) &&
        act("Close game without rewards", "close", { kind: "game", id: r.id! })}
      {area === "rewards" &&
        r.status !== "Excluded" &&
        act("Exclude from rankings", "exclude", {
          owner: r.owner!,
          event: r.event!,
        })}
      {queue && r.status !== "Pending" && (
        <Link to={"/admin?view=reports&q=" + r.id}>Handle report</Link>
      )}
      {report && ["Open", "Under review"].includes(String(r.status)) && (
        <Triage row={r} refresh={refresh} />
      )}

      {area === "announcements" && (
        <Announcement
          row={r}
          refresh={() => {
            refresh();
            void client.invalidateQueries({ queryKey: ["announcements"] });
          }}
        />
      )}
    </>
  );
}
function Directory({ area }: { area: string }) {
  const [url] = useSearchParams();
  const [q, search] = useState<string>(
      useLocation().state?.adminSearch || url.get("q") || "",
    ),
    [filter, choose] = useState(""),
    [page, set] = useState(1),
    [row, inspect] = useState<Row>();
  const list = useQuery({
    queryKey: ["directory", area, q, filter, page],
    gcTime: 0,
    queryFn: () =>
      api<{ rows: Row[]; more: boolean }>(
        "admin/table?" +
          new URLSearchParams({ section: area, q, filter, page: String(page) }),
      ),
  });
  const [done, success] = useState(false);
  const refresh = () => {
    success(true);
    inspect(undefined);
    void client.invalidateQueries({ queryKey: ["overview"] });
    void list.refetch();
  };
  const columns = fields[area]!,
    rows = list.data?.rows ?? [];
  return (
    <>
      {done && <p role="status">Change saved.</p>}
      {area === "announcements" && (
        <details>
          <summary>Create announcement</summary>
          <Announcement
            refresh={() => {
              refresh();
              void client.invalidateQueries({ queryKey: ["announcements"] });
            }}
          />
        </details>
      )}
      <form
        className="op-tools"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          success(false);
          search(String(f.get("q")).trim());
          choose(String(f.get("filter")));
          set(1);
          inspect(undefined);
          if (
            page === 1 &&
            q === String(f.get("q")).trim() &&
            filter === f.get("filter")
          )
            void list.refetch();
        }}
      >
        <label>
          Search
          <input
            type="search"
            className="field"
            name="q"
            defaultValue={q}
            maxLength={120}
          />
        </label>
        {area === "audit" ? (
          <label>
            Exact action
            <input className="field" name="filter" maxLength={80} />
          </label>
        ) : (
          <label>
            Filter
            <select className="field" name="filter">
              <option value="">All</option>
              {filters[area]?.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        )}
        <Button>Apply</Button>
        {area === "audit" && !!rows.length && (
          <Run
            run={async () =>
              download(
                "audit-" + page,
                rows.map((row) =>
                  Object.fromEntries(
                    Object.entries(row).map(([k, v]) => [
                      k,
                      ["detail", "reason", "target"].includes(k)
                        ? value(k, v)
                        : v,
                    ]),
                  ),
                ),
              )
            }
          >
            Export page CSV
          </Run>
        )}
      </form>
      {list.isFetching && <p role="status">Loading records…</p>}
      {list.error ? (
        <Notice urgent>{list.error.message}</Notice>
      ) : (
        !list.isPending &&
        (!rows.length ? (
          <p className="cp-empty">
            {q || filter
              ? "No matching records. Try a different search or filter."
              : "No records in this section yet."}
          </p>
        ) : (
          <div className="op-scroll cp-directory" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {columns.map((k) => (
                    <th key={k}>{label(k)}</th>
                  ))}
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} data-selected={r === row}>
                    {columns.map((k) => (
                      <td key={k} data-label={label(k)}>
                        {["status", "outcome"].includes(k) ? (
                          <span className="cp-status" data-value={r[k]}>
                            {r[k]}
                          </span>
                        ) : (
                          value(
                            k,
                            r[k] ?? (k === "title" ? r.id : undefined),
                            true,
                          )
                        )}
                      </td>
                    ))}
                    <td data-label="Details">
                      <button
                        className="cp-inspect"
                        aria-expanded={row === r}
                        onClick={() => inspect(r === row ? undefined : r)}
                      >
                        {row === r ? "Hide" : "Inspect"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
      <Pages
        page={page}
        more={!!list.data?.more}
        set={(n) => {
          set(n);
          inspect(undefined);
        }}
      />
      {row && (
        <Drawer
          close={() => inspect(undefined)}
          title={String(
            row.title || row.action || row.name || "Record details",
          ).replaceAll("_", " ")}
        >
          <Details row={row} />
          <RecordActions row={row} area={area} refresh={refresh} />
        </Drawer>
      )}
    </>
  );
}
function CatalogTools({ area }: { area: string }) {
  const terms = useQuery({
    queryKey: ["terms"],
    queryFn: () => call<Term[]>("terms"),
    staleTime: 0,
  });
  if (terms.error) return <Notice urgent>{terms.error.message}</Notice>;
  if (!terms.data) return <Loading />;
  return area === "bank" ? (
    <>
      <Bank official terms={terms.data} />
    </>
  ) : (
    <Taxonomy
      terms={terms.data}
      refresh={() => {
        void client.invalidateQueries({ queryKey: ["terms"] });
        void client.invalidateQueries({ queryKey: ["directory"] });
        void client.invalidateQueries({ queryKey: ["arc-catalog"] });
      }}
    />
  );
}
export default function Operations({
  user,
  children,
}: {
  user: Account;
  children?: ReactNode;
}) {
  const { group, area, title, requested } = useSection(user);
  const location = useLocation();
  return (
    <Canopy user={user}>
      <div className="workspace op-grid">
        <div className="studio op-main" key={location.key}>
          {area !== requested ? (
            <Notice urgent>
              That section is unavailable for your account.
            </Notice>
          ) : (
            <>
              {area !== "overview" && !children && <h1>{group.name}</h1>}
              {group.links.length > 1 && (
                <nav className="cp-tabs" aria-label="Section pages">
                  {group.links.map(([k, n]) => (
                    <Link
                      key={k}
                      aria-current={area === k ? "page" : undefined}
                      to={href(k)}
                    >
                      {n}
                    </Link>
                  ))}
                </nav>
              )}
              {children ? (
                <div className="cp-account">{children}</div>
              ) : area === "overview" ? (
                <Summary area={area} user={user} />
              ) : (
                <section className={"cp-sheet cp-" + area}>
                  {group.links.length > 1 && area !== "board" && (
                    <h2>{title}</h2>
                  )}
                  {area === "users" && <Users user={user} />}
                  {area === "settings" && <Platform />}
                  {["ai", "practice", "provider"].includes(area) && (
                    <Summary area={area} user={user} />
                  )}
                  {["categories", "bank"].includes(area) && (
                    <CatalogTools area={area} />
                  )}
                  {area === "packs" && <Packs />}
                  {area === "review" && (
                    <>
                      {user.permissions.includes("operations.read") && (
                        <CatalogTools area="categories" />
                      )}
                      <Catalog review />
                    </>
                  )}
                  {area === "board" && <Ranks />}
                  {area === "games" &&
                    user.permissions.includes("platform.manage") && (
                      <Link
                        className="underline"
                        to={href("settings") + "&panel=daily"}
                      >
                        Configure Daily Challenge
                      </Link>
                    )}
                  {fields[area] && <Directory area={area} />}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </Canopy>
  );
}
