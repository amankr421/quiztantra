import { useSession } from "@/lib/session";
import {
  ArrowRight,
  BookOpenCheck,
  Flame,
  Target,
  Trophy,
  Gamepad2,
  Compass,
  ChartColumn,
  CalendarDays,
  Timer,
  ArrowUpRight,
} from "lucide-react";
import { Recommended } from "../components/Categories";
import "./desk.css";
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/session";
import {
  cardsFor,
  dayKey,
  shift,
  streak,
  overview,
  recommendation,
  type Profile,
  type RecordRow,
  type Card,
  type Review,
} from "../../../../packages/validation/learning";
import { subjects } from "../practice/subjects";
import { Goals, GoalList, Calendar } from "./Goals";
import { Notebook } from "./Notebook";
import { Analytics, Metrics, Results } from "./Analytics";
import "./learning.css";
export type Model = {
  uid: string;
  p: Profile;
  rows: RecordRow[];
  cards: Card[];
  today: string;
  zone: string;
  date: (n: number) => string;
  days: string[];
  busy: boolean;
  save: (data: object, card?: boolean) => Promise<Review | null | undefined>;
};
async function read() {
  const p = await api<Profile>("learning");
  const entries = new Map<string, RecordRow>();
  if (p.started.some((s) => s.finished)) {
    for (let page = 0; ; page++) {
      const data = await api<{ rows: RecordRow[]; more: boolean }>(
        "learning/history?page=" + page,
      );
      for (const r of data.rows) entries.set(r.key, r);
      if (!data.more) break;
    }
  }
  return { p, rows: Array.from(entries.values()) };
}
const nav = [
  ["dashboard", "Overview"],
  ["analytics", "Analytics"],
  ["analytics/subjects", "Subjects"],
  ["revision", "Mistake notebook"],
  ["bookmarks", "Bookmarks"],
  ["goals", "Goals"],
  ["progress", "Reports"],
];
export default function Learning({ uid }: { uid: string }) {
  const client = useQueryClient();
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const path = useLocation().pathname.slice(1);
  const q = useQuery({
    queryKey: ["learning", uid],
    queryFn: read,
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchOnMount: "always",
  });
  const [notice, say] = useState("");
  const edit = useMutation({
    mutationFn: ({ data, card }: { data: object; card: boolean }) =>
      api<Review | null>(card ? "learning/card" : "learning/edit", data),
  });
  async function save(data: object, card = false) {
    say("");
    try {
      const result = await edit.mutateAsync({ data, card });
      try {
        const fresh = await api<Profile>("learning");
        client.setQueryData<Awaited<ReturnType<typeof read>>>(
          ["learning", uid],
          (old) => (old ? { ...old, p: fresh } : undefined),
        );
        say("Saved.");
      } catch {
        say("Saved. Reload to see your changes.");
      }
      return result;
    } catch {
      return undefined;
    }
  }
  if (q.isPending) return <p role="status">Reading your study history…</p>;
  if (!q.data)
    return (
      <p role="alert">
        Study history unavailable.{" "}
        <button onClick={() => q.refetch()}>Reload</button>
      </p>
    );
  const { p, rows } = q.data;
  const zone =
    p.preferences?.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const date = dayKey(zone),
    today = date(now),
    cards = cardsFor(rows, p);
  const days = [
    ...rows.map((r) => date(r.at)),
    ...p.games.map((g) => date(g.at)),
    ...p.events.filter((e) => e.hit !== 2).map((e) => date(e.at)),
  ];
  const m = {
    uid,
    p,
    rows,
    cards,
    zone,
    date,
    today,
    days,
    save,
    busy: edit.isPending || q.isFetching,
  };
  return (
    <div className="learn">
      {path !== "dashboard" && (
        <h1>{nav.find(([url]) => url === path)?.[1]}</h1>
      )}
      <div aria-live="polite">{notice}</div>
      {(edit.error || q.error) && (
        <p role="alert">
          {(edit.error || q.error)?.message}{" "}
          <button onClick={() => q.refetch()}>Refresh</button>
        </p>
      )}
      {!!p.pending && (
        <p>
          {p.pending} submitted result(s) awaiting release. Marks and questions
          stay private until release.
        </p>
      )}
      {path === "dashboard" ? (
        <Dashboard m={m} />
      ) : path === "goals" ? (
        <Goals m={m} />
      ) : path === "bookmarks" || path === "revision" ? (
        <Notebook m={m} bookmarks={path === "bookmarks"} />
      ) : (
        <Analytics m={m} path={path} />
      )}
    </div>
  );
}
function Dashboard({ m }: { m: Model }) {
  const { p, rows, cards, today, days } = m;
  const due = cards.filter(
    (i) => i.available && i.status === "open" && i.due && i.due <= Date.now(),
  ).length;
  const suggest = recommendation(
    cards.filter((i) => i.available && subjects.some((s) => s === i.subject)),
  );
  const rewards = useQuery({
    queryKey: ["learning-rewards", m.uid, p.games.length, rows[0]?.key],
    gcTime: 0,
    enabled: p.hasActivity,
    queryFn: () => api<{ xp: number; badges: string[] }>("arena/profile"),
  });
  const run = streak(days, today);
  const user = useSession().data;
  const stats = overview(rows, p.started);
  const tests = p.started.filter(
    (s) => s.kind !== "Practice" && s.finished,
  ).length;
  const xp = p.games.reduce((n, g) => n + g.xp, 0);
  const weekStart = shift(today, -6);
  const week = days.filter((d) => d >= weekStart && d <= today).length;
  const metrics = [
    ["Completed tests", tests, BookOpenCheck],
    ["Accuracy", stats.accuracy === null ? "—" : stats.accuracy + "%", Target],
    [
      "Study streak",
      run.current + (run.current === 1 ? " day" : " days"),
      Flame,
    ],
    ["Game XP", xp.toLocaleString(), Gamepad2],
  ] as const;
  return (
    <div className="overview">
      <div className="greeting">
        <span>
          <CalendarDays size={15} />
          {new Date(today).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })}
        </span>
        <h1>Welcome, {user?.name.trim().split(/\s+/)[0]}</h1>
        <div>
          <Link to="/practice/new">
            Start practice <ArrowRight size={16} />
          </Link>
          <Link to="/tests">
            <Compass size={16} /> Explore tests
          </Link>
        </div>
      </div>
      {!!p.active.length && (
        <section>
          <h2>Continue studying</h2>
          {p.active.map((a) => (
            <p key={a.link}>
              <Link to={a.link}>
                {a.deadline && a.deadline <= Date.now()
                  ? "Check result"
                  : "Resume"}{" "}
                · {a.title || "Session"}
              </Link>
            </p>
          ))}
        </section>
      )}
      <div className="readouts">
        {metrics.map(([label, value, I]) => (
          <div key={label}>
            <i>
              <I size={21} />
            </i>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="panels">
        <div>
          <section className="activity">
            <div className="cap">
              <h2>
                <ChartColumn />
                Weekly activity
              </h2>
              <Link to="/analytics">
                Analytics <ArrowUpRight size={15} />
              </Link>
            </div>
            <p>
              {week
                ? week +
                  (week === 1 ? " learning activity" : " learning activities") +
                  " in the last 7 days"
                : "Finish a test, practice session or game to start your chart."}
            </p>
            <Calendar m={m} compact />
            <details>
              <summary>Your learning so far</summary>
              <p>Longest streak · {run.longest} days</p>
              {rows.length ? (
                <Metrics s={stats} />
              ) : (
                <p>No released results yet.</p>
              )}
            </details>
          </section>
          <section>
            <div className="cap">
              <h2>Recent results</h2>
              <Link to="/history">
                Test History <ArrowRight size={15} />
              </Link>
            </div>
            {rows.length ? (
              <Results rows={rows.slice(0, 5)} date={m.date} />
            ) : (
              <p>
                Your scores and answer reviews will appear here after your first
                result is released.
              </p>
            )}
            <Link to="/analytics">All results and trends →</Link>
          </section>
          <Recommended
            subject={
              p.preferences?.personalized !== 0 ? suggest?.name : undefined
            }
          />
        </div>
        <div>
          <section className="daily-task">
            <Trophy />
            <h2>Daily Challenge</h2>
            <p>Take today’s timed round in Gaming Arena.</p>
            <Link to="/arena#daily">
              View challenge <ArrowRight size={16} />
            </Link>
          </section>
          <section>
            <div className="cap">
              <h2>
                <Target />
                Study goals
              </h2>
              <Link to="/goals">Manage</Link>
            </div>
            <GoalList m={m} />
            <Link to="/goals">
              {p.goals.length ? "View calendar" : "Set a goal"} →
            </Link>
          </section>
          <section className="review-panel">
            <Link to="/revision">
              <Timer size={17} />
              {due} due for revision
              <ArrowRight size={16} />
            </Link>
          </section>
          {p.preferences?.personalized !== 0 && (
            <section>
              <h2>Adaptive practice</h2>
              {suggest ? (
                <>
                  <p>
                    <strong>{suggest.name}</strong> · {suggest.correct} of{" "}
                    {suggest.answered} answered correctly ({suggest.accuracy}%).
                    This is your lowest accuracy among matched subjects with at
                    least five answers.
                  </p>
                  <Link
                    className="btn primary suggested"
                    to="/practice/new"
                    state={{
                      kind: "Official",
                      subjectFilter: suggest.name,
                      level: suggest.level,
                      config: {
                        subject: suggest.name,
                        title: suggest.name.slice(0, 52) + " review",
                      },
                    }}
                  >
                    Practice {suggest.level || "mixed"} questions
                  </Link>
                </>
              ) : (
                <p>
                  Answer at least five questions in a supported official subject
                  to get a suggestion.
                </p>
              )}
              <details>
                <summary>How suggestions work</summary>
                <p>
                  Below 50% starts easy, 50–75% mixes levels, above 75% starts
                  hard. Change any filter before starting or{" "}
                  <Link to="/goals">turn suggestions off</Link>.
                </p>
              </details>
            </section>
          )}
          <section>
            <h2>Gaming and rewards</h2>
            <p>
              {p.games.length} recorded games ·{" "}
              {p.games.reduce((a, b) => a + b.xp, 0)} game XP
            </p>
            {rewards.data && (
              <>
                <p>Combined practice and gaming XP · {rewards.data.xp}</p>
                <div className="achievements">
                  {rewards.data.badges.length ? (
                    rewards.data.badges.map((b) => (
                      <span key={b}>
                        <Trophy size={15} />
                        {b}
                      </span>
                    ))
                  ) : (
                    <small>Earn badges by playing in the arena.</small>
                  )}
                </div>
              </>
            )}
            <Link to="/arena">Gaming Arena →</Link>
          </section>
          <section className="other-links">
            <Link to="/rooms">Live rooms</Link>
            <Link to="/library">Published library</Link>
            <Link to="/history">Examination history</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
