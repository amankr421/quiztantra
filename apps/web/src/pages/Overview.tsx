import { useState } from "react";
import { Link } from "react-router";
import {
  Users,
  Library,
  FileCheck2,
  GraduationCap,
  ArrowUpRight,
  Plus,
  ListChecks,
  FileText,
  Clock3,
} from "lucide-react";
import type { Account } from "@/lib/session";
import { href } from "./Canopy";
import type { Row } from "./AdminForms";
const kinds = ["Registrations", "Quizzes", "Exams", "Practice", "Gaming", "AI"];
const stats = ["users", "live_tests", "live_questions", "completed_exams"];
const titles = [
  "Total users",
  "Published tests",
  "Live questions",
  "Completed exams",
];
const icons = [Users, FileCheck2, Library, GraduationCap];
const format = (n: Row[string] | undefined) =>
  typeof n === "number" ? n.toLocaleString() : (n ?? "—");
export type SummaryData = {
  counts: Row;
  trend: { date: string; kind: string; events: number }[];
  recent: Row[];
  popular: Row[];
};
export function Overview({
  data,
  user,
  days,
  set,
}: {
  data: SummaryData;
  user: Account;
  days: number;
  set: (n: number) => void;
}) {
  const { counts, trend, recent, popular } = data;
  const [kind, choose] = useState("");
  const points = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - i - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
    const rows = trend.filter((row) => row.date === date);
    return {
      date,
      values: kinds.map((k) => rows.find((r) => r.kind === k)?.events ?? 0),
      n: rows.reduce(
        (s, r) => (!kind || r.kind === kind ? s + r.events : s),
        0,
      ),
    };
  });
  const max = Math.max(1, ...points.map((p) => p.n));
  const published = Number(counts.published_packs),
    eligible = published + Number(counts.awaiting);
  const pct = eligible ? Math.round((published / eligible) * 100) : 0;
  return (
    <>
      <div className="cp-title">
        <div>
          <h1>Welcome back, {user.name.split(" ")[0]}</h1>
          <p>Platform totals and activity over the last {days} days.</p>
        </div>
        <label>
          Activity window
          <select
            className="field"
            value={days}
            onChange={(e) => set(Number(e.target.value))}
          >
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <h2 className="sr-only">Platform totals</h2>
      <div className="cp-stats">
        {icons.map((Icon, i) => (
          <section key={i}>
            <div>
              <i>
                <Icon size={19} />
              </i>
              {titles[i]}
            </div>
            <strong>{format(counts[stats[i]!])}</strong>
          </section>
        ))}
      </div>
      <div className="cp-panels">
        <section>
          <h2>
            Platform activity
            <select
              aria-label="Activity type"
              value={kind}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All events</option>
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </h2>
          <p>
            <strong>
              {points.reduce((a, p) => a + p.n, 0).toLocaleString()}
            </strong>{" "}
            events · {points[0]!.date.slice(5)} – {points.at(-1)!.date.slice(5)}{" "}
            UTC
          </p>
          <div className="cp-plot" aria-hidden="true">
            {points.map(({ date, n }, i) => (
              <div key={date} title={date + " · " + n}>
                <i style={{ height: (n / max) * 88 + "%" }}>
                  {days === 7 && <b>{n}</b>}
                </i>
                {(days === 7 || i % Math.ceil(days / 4) === 0) && (
                  <span>
                    {days === 7
                      ? new Date(date).toLocaleDateString("en", {
                          weekday: "short",
                          timeZone: "UTC",
                        })
                      : date.slice(5)}
                  </span>
                )}
              </div>
            ))}
          </div>
          <details>
            <summary>Daily breakdown</summary>
            <p>
              UTC dates. Exams count starts and games count player completions.
            </p>
            <div className="op-scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    {kinds.map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {points.reverse().map((p) => (
                    <tr key={p.date}>
                      <th>{p.date}</th>
                      {p.values.map((n, i) => (
                        <td key={i}>{n}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
        <section>
          <h2>
            Content publication
            <Link aria-label="View publication" to={href("packs")}>
              <ArrowUpRight size={19} />
            </Link>
          </h2>
          <div className="cp-pub">
            <div>
              <svg viewBox="0 0 110 110" aria-hidden="true">
                <circle
                  cx="55"
                  cy="55"
                  r="48"
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="9"
                />
                <circle
                  cx="55"
                  cy="55"
                  r="48"
                  fill="none"
                  stroke="var(--forest)"
                  strokeWidth="9"
                  pathLength="100"
                  strokeDasharray={pct + " 100"}
                  transform="rotate(-90 55 55)"
                />
              </svg>
              <strong>{eligible ? pct + "%" : "—"}</strong>
            </div>
            <div>
              <b>{published}</b> / {eligible}
              <br />
              Eligible packs live
            </div>
          </div>
          <div className="cp-pair">
            Awaiting publication<b>{counts.awaiting}</b>
          </div>
          <div className="cp-pair">
            Editorial holds<mark>{counts.editorial_holds}</mark>
          </div>
        </section>
        <section>
          <h2>Recent activity</h2>
          {recent.length ? (
            recent.slice(0, 4).map((r, i) => (
              <div className="cp-pair" key={i}>
                <Clock3 size={16} />
                <span>{String(r.action).replaceAll("_", " ")}</span>
                <small>{new Date(Number(r.at) * 1000).toLocaleString()}</small>
              </div>
            ))
          ) : (
            <p>
              {user.permissions.includes("audit.read")
                ? "No events recorded yet."
                : "Audit access is restricted."}
            </p>
          )}
        </section>
        <section>
          <h2>Quick actions</h2>
          <div className="cp-quick">
            <Link to={href("bank") + "&new=1"}>
              <Plus size={18} />
              Add question
            </Link>
            <Link to={href("packs")}>
              <FileText size={18} />
              Review packs
            </Link>
            {user.permissions.includes("users.read") && (
              <Link to={href("users")}>
                <Users size={18} />
                Manage users
              </Link>
            )}
            {user.permissions.includes("content.review") && (
              <Link to={href("moderation")}>
                <ListChecks size={18} />
                Review content
              </Link>
            )}
          </div>
        </section>
      </div>
      <details className="cp-more">
        <summary>Additional metrics and popular topics</summary>
        <p>
          Registrations use the selected date range. Other figures show current
          or cumulative totals.
        </p>
        <dl className="op-metrics">
          {Object.entries(counts)
            .filter(
              ([k]) =>
                ![
                  ...stats,
                  "published_packs",
                  "editorial_holds",
                  "awaiting",
                ].includes(k),
            )
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k.replaceAll("_", " ")}</dt>
                <dd>{format(v)}</dd>
              </div>
            ))}
        </dl>
        <h2>Popular categories and topics</h2>
        {popular.length ? (
          popular.map((p, i) => (
            <p key={i}>
              {p.name} · {p.items} items
            </p>
          ))
        ) : (
          <p>No content yet.</p>
        )}
      </details>
    </>
  );
}
