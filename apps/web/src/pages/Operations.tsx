import Packs from "./Packs";
import { lazy, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, client, type Account } from "@/lib/session";
import { Notice, Loading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { Users } from "./Admin";
import { Bank } from "@/studio/Bank";
import { Taxonomy, ReviewPanel } from "@/studio/Catalog";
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
const groups = [
  {
    name: "Platform",
    links: {
      overview: "Overview",
      users: "Users",
      quizzes: "Quizzes",
      bank: "Question Bank",
      categories: "Categories and Topics",
    },
  },
  {
    name: "Activity",
    links: {
      exams: "Examinations",
      live: "Live Rooms",
      ai: "AI Studio",
      practice: "Practice Studio",
      games: "Gaming Arena",
    },
  },
  {
    name: "Governance",
    links: {
      moderation: "Moderation",
      reports: "Reports",
      announcements: "Announcements",
      settings: "Platform Settings",
      audit: "Audit Logs",
    },
  },
];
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
  audit: ["action", "actor", "at"],
  announcements: ["title", "audience", "starts", "status"],
  ai: ["date", "outcome", "requests"],
  practice: ["topic", "learners", "correct", "total", "status"],
};
const names: Record<string, string> = {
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
  if (v == null) return "—";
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
              <pre>{JSON.stringify(JSON.parse(String(v)), null, 2)}</pre>
            ) : (
              value(k, v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
type Data = {
  counts: Row;
  trend: { date: string; kind: string; events: number }[];
  popular: Row[];
  recent: Row[];
};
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
function Summary({ area }: { area: string }) {
  const [days, set] = useState(30);
  const info = useQuery({
    queryKey: ["overview", days],
    queryFn: () => api<Data>("admin/overview?days=" + days),
    staleTime: 0,
  });
  const provider = useQuery({
    queryKey: ["provider"],
    enabled: area === "ai",
    queryFn: () => api<Row>("admin/provider"),
  });
  if (info.error || provider.error)
    return <Notice urgent>Could not load analytics.</Notice>;
  if (!info.data) return <Loading />;
  const { counts, trend, popular, recent } = info.data;
  if (area === "ai")
    return (
      <>
        {provider.data && <Details row={provider.data} />}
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
  const names = [
    "Registrations",
    "Quizzes",
    "Exams",
    "Practice",
    "Gaming",
    "AI",
  ];
  const dates = [...new Set(trend.map((t) => t.date))];
  return (
    <>
      <div className="op-head">
        <h2>Platform totals</h2>
        <label>
          Activity window
          <select
            className="field"
            value={days}
            onChange={(e) => set(+e.target.value)}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Registrations and daily activity use this window. All other totals cover
        the full database.
      </p>
      <Metrics row={counts} />
      <h2>Daily activity · UTC</h2>
      <p>Active days only. Gaming counts player completions.</p>
      {dates.length ? (
        <div className="op-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                {names.map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dates.map((d) => (
                <tr key={d}>
                  <th>{d}</th>
                  {names.map((n) => (
                    <td key={n}>
                      {trend.find((t) => t.date === d && t.kind === n)
                        ?.events ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No activity during this window.</p>
      )}
      <div className="op-columns">
        <div>
          <h2>Popular categories and topics</h2>
          {popular.length
            ? popular.map((r, i) => (
                <p key={i}>
                  {r.name} · {r.items} items
                </p>
              ))
            : "No content yet."}
        </div>
        {!!recent.length && (
          <div>
            <h2>Recent administration</h2>
            {recent.map((r, i) => (
              <p key={i}>
                {r.action} · {value("at", r.at)}
              </p>
            ))}
          </div>
        )}
      </div>
    </>
  );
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
  const [q, search] = useState(url.get("q") || ""),
    [filter, choose] = useState(""),
    [page, set] = useState(1),
    [selected, inspect] = useState<number>();
  const list = useQuery({
    queryKey: ["directory", area, q, filter, page],
    gcTime: 0,
    queryFn: () =>
      api<{ rows: Row[]; more: boolean }>(
        "admin/table?" +
          new URLSearchParams({ section: area, q, filter, page: String(page) }),
      ),
  });
  const refresh = () => {
    inspect(undefined);
    void list.refetch();
  };
  const columns = fields[area]!,
    rows = list.data?.rows ?? [];
  const row = selected === undefined ? undefined : rows[selected];
  return (
    <>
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
          <Run run={async () => download("audit-" + page, rows)}>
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
          <p>No matching records.</p>
        ) : (
          <div className="op-scroll" tabIndex={0}>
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
                  <tr key={i} data-selected={i === selected}>
                    {columns.map((k) => (
                      <td key={k}>
                        {value(
                          k,
                          r[k] ?? (k === "title" ? r.id : undefined),
                          true,
                        )}
                      </td>
                    ))}
                    <td>
                      <button
                        className="underline"
                        aria-expanded={selected === i}
                        onClick={() => inspect(i === selected ? undefined : i)}
                      >
                        {selected === i ? "Hide" : "Inspect"}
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
        <div className="op-record" key={selected}>
          <h2>Record details</h2>
          <Details row={row} />
          <RecordActions row={row} area={area} refresh={refresh} />
        </div>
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
      <p>
        Official collection · Super Admin can review and publish a selection.
        Other administrators need an independent review. Published items are
        reusable in practice and compatible games.
      </p>
      <Packs />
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
export default function Operations({ user }: { user: Account }) {
  const [url] = useSearchParams();
  const allows = (key: string) =>
    user.permissions.includes(
      key === "settings"
        ? "platform.manage"
        : key === "audit"
          ? "audit.read"
          : ["reports", "moderation"].includes(key)
            ? "content.review"
            : "operations.read",
    );
  const navigate = useNavigate();
  const links = groups
    .flatMap((g) => Object.entries(g.links))
    .filter(([k]) => allows(k));
  const [view, title] = links.find(([k]) => url.get("view") === k) ?? links[0]!;
  const tabs: Record<string, string[]> =
    view === "games"
      ? {
          games: ["Sessions"],
          designs: ["Custom games"],
          rewards: ["Rankings and XP"],
          board: ["Leaderboards"],
        }
      : view === "live"
        ? { live: ["Rooms"], seats: ["Participant results"] }
        : {};
  const area = Object.hasOwn(tabs, url.get("tab") || "")
    ? url.get("tab")!
    : view;
  return (
    <div className="op-grid">
      <aside>
        <strong>Administration</strong>
        <div className="op-mobile">
          <select
            aria-label="Admin section"
            className="field"
            value={view}
            onChange={(e) => navigate("/admin?view=" + e.currentTarget.value)}
          >
            {links.map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
          <Link to="/dashboard">Back to QuizTantra</Link>
        </div>
        <nav aria-label="Administration">
          {groups.map((g) => {
            const items = Object.entries(g.links).filter(([k]) => allows(k));
            return items.length ? (
              <details key={g.name} open>
                <summary>{g.name}</summary>
                {items.map(([k, n]) => (
                  <Link
                    key={k}
                    aria-current={view === k ? "page" : undefined}
                    to={"/admin?view=" + k}
                  >
                    {n}
                  </Link>
                ))}
              </details>
            ) : null;
          })}
          <Link to="/settings">Account security</Link>
          <Link to="/dashboard">← Back to QuizTantra</Link>
        </nav>
      </aside>
      <div className="studio op-main" key={url.toString()}>
        <small>QuizTantra / {label(user.role)}</small>
        <h1>{title}</h1>
        {view === "users" ? (
          <Users user={user} />
        ) : view === "settings" ? (
          <Platform />
        ) : (
          <>
            {["overview", "practice", "ai"].includes(view) && (
              <Summary area={view} />
            )}
            {["categories", "bank"].includes(view) && (
              <CatalogTools area={view} />
            )}
            {view === "games" && (
              <p>
                Manage game availability and Daily Challenge in Platform
                Settings. Add reviewed content in Question Bank. Ranking
                exclusions preserve awarded XP.
              </p>
            )}
            {Object.keys(tabs).length > 0 && (
              <div className="tools">
                {Object.entries(tabs).map(([k, v]) => (
                  <Link
                    key={k}
                    aria-current={area === k ? "page" : undefined}
                    to={"/admin?view=" + view + "&tab=" + k}
                  >
                    {v}
                  </Link>
                ))}
              </div>
            )}
            {area === "board" && <Ranks />}
            {fields[area] && <Directory area={area} />}
          </>
        )}
      </div>
    </div>
  );
}
