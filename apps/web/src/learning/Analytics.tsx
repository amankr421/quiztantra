import { useState } from "react";
import { Link } from "react-router";
import {
  overview,
  shift,
  group,
  stats,
  type RecordRow,
  type Evidence,
} from "../../../../packages/validation/learning";
import type { Model } from "./Learning";
import { Export } from "./Export";

const percent = (n: number | null) => (n === null ? "—" : n + "%");
function duration(seconds: number) {
  const n = Math.max(0, Math.round(seconds));
  return n < 60 ? n + "s" : Math.floor(n / 60) + "m " + (n % 60) + "s";
}
function numbers(s: ReturnType<typeof overview>) {
  return {
    Answered: s.answered + " / " + s.total,
    Accuracy: percent(s.accuracy),
    "Answer rate": percent(s.rate),
    Correct: s.correct,
    Incorrect: s.incorrect,
    Unanswered: s.blank,
    "Exam mean": percent(s.mean),
    "Best exam": percent(s.best),
    "Passed / failed": s.passed + " / " + s.failed,
    "Practice sessions": s.practice,
    "Marks earned": s.earned,
    "Marks lost": s.deducted,
    "Finished / started": s.done + " / " + s.started,
    Completion: percent(s.completion),
    "Study time": duration(s.elapsed),
    "Seconds / item": s.timed ? s.seconds + " (" + s.timed + " timed)" : "—",
  };
}
export function Metrics({
  s,
  full = false,
}: {
  s: ReturnType<typeof overview>;
  full?: boolean;
}) {
  return (
    <dl>
      {Object.entries(numbers(s))
        .slice(0, full ? 16 : 8)
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  );
}
export function Results({
  rows,
  date,
}: {
  rows: RecordRow[];
  date: Model["date"];
}) {
  return (
    <>
      {rows.map((r) => (
        <article className="result-line" key={r.key}>
          <small>
            {date(r.at)} · {r.kind} · {r.source}
          </small>
          <Link to={r.link}>{r.title}</Link>
          {r.summary && (
            <div>
              <strong>
                {r.summary.score} / {r.summary.total}
              </strong>
              <span>{r.summary.percentage}% score</span>
              <span>{percent(stats(r.items).accuracy)} accuracy</span>
              <span>{duration(r.summary.elapsed)}</span>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
function breakdown(
  items: Evidence[],
  field: "subject" | "level" | "topic",
  select?: (s: string) => void,
) {
  const groups = group(items, field);
  return (
    <div className="scroll">
      <table>
        <caption>By {field}</caption>
        <thead>
          <tr>
            {[
              "Group",
              "Answered",
              "Correct",
              "Wrong",
              "Blank",
              "Accuracy",
              "Avg time",
            ].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g.name}>
              <th scope="row">
                {select ? (
                  <button onClick={() => select(g.name)}>{g.name}</button>
                ) : (
                  g.name
                )}
              </th>
              <td>
                {g.answered}/{g.total}
              </td>
              <td>{g.correct}</td>
              <td>{g.incorrect}</td>
              <td>{g.blank}</td>
              <td>
                {percent(g.accuracy)}
                <div
                  className="meter"
                  style={{ width: (g.accuracy || 0) + "%" }}
                />
              </td>
              <td>{g.timed ? g.seconds + "s" : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Trend({ rows, date }: { rows: RecordRow[]; date: Model["date"] }) {
  const [pick, set] = useState(""),
    [metric, change] = useState<"accuracy" | "answered">("accuracy");
  const byDay = new Map<string, RecordRow[]>();
  for (const r of rows) {
    const day = date(r.at);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(r);
  }
  const points = Array.from(byDay, ([day, list]) => ({
    day,
    ...stats(list.flatMap((r) => r.items)),
  })).reverse();
  const max =
    metric === "accuracy" ? 100 : Math.max(1, ...points.map((p) => p.answered));
  const selected = byDay.has(pick) ? pick : points.at(-1)?.day;
  return (
    <section>
      <h2>Active days</h2>
      <div className="tools">
        {(["accuracy", "answered"] as const).map((k) => (
          <button key={k} aria-pressed={metric === k} onClick={() => change(k)}>
            {k === "accuracy" ? "Accuracy" : "Volume"}
          </button>
        ))}
      </div>
      <div className="plot">
        {points.map((v) => (
          <button
            key={v.day}
            aria-pressed={v.day === selected}
            aria-label={
              v.day + " " + metric + " " + (v[metric] ?? "unavailable")
            }
            onClick={() => set(v.day)}
          >
            <span>
              {metric === "accuracy" ? percent(v.accuracy) : v.answered}
            </span>
            <i style={{ height: (105 * (v[metric] ?? 0)) / max + "px" }} />
            {v.day.slice(5)}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <Results rows={byDay.get(selected || "") || []} date={date} />
      </div>
      <details>
        <summary>Daily values</summary>
        {points.map((p) => (
          <p key={p.day}>
            {p.day} · {p.answered} answers · {percent(p.accuracy)} accuracy
          </p>
        ))}
      </details>
    </section>
  );
}
export function Analytics({ m, path }: { m: Model; path: string }) {
  const [range, set] = useState("All"),
    [from, start] = useState(""),
    [to, end] = useState(m.today),
    [kind, source] = useState("All"),
    [subject, select] = useState("");
  const inside = (r: { kind: string; at: number }) =>
    (kind === "All" || r.kind === kind) &&
    m.date(r.at) >= from &&
    m.date(r.at) <= to;
  const rows = m.rows.filter(inside),
    items = rows.flatMap((r) => r.items),
    s = overview(rows, m.p.started.filter(inside));
  const options = group(items, "subject"),
    chosen = options.some((g) => g.name === subject)
      ? subject
      : options[0]?.name;
  const subset = items.filter((i) => i.subject === chosen);
  const report = path === "progress",
    title = (from || "Beginning") + " – " + to + " · " + kind + " · " + m.zone;
  const fields = ["subject", "topic", "level"] as const;
  const lines = [
    ["QuizTantra progress", title],
    ...Object.entries(numbers(s)),
    [
      "Group",
      "Name",
      "Answered",
      "Total",
      "Correct",
      "Incorrect",
      "Blank",
      "Accuracy",
      "Marks gained",
      "Marks lost",
      "Seconds per timed item",
    ],
    ...fields.flatMap((field) =>
      group(items, field).map((g) => [
        field,
        g.name,
        g.answered,
        g.total,
        g.correct,
        g.incorrect,
        g.blank,
        percent(g.accuracy),
        g.earned,
        g.deducted,
        g.seconds ?? "—",
      ]),
    ),
    ["Date", "Module", "Session", "Score", "Maximum", "Percentage", "Seconds"],
    ...rows.map((r) => [
      m.date(r.at),
      r.kind,
      r.title,
      r.summary!.score,
      r.summary!.total,
      r.summary!.percentage,
      r.summary!.elapsed,
    ]),
  ];
  return (
    <>
      <div className="tools">
        <label>
          Range
          <select
            value={range}
            onChange={(e) => {
              const v = e.target.value;
              set(v);
              if (v !== "Custom") {
                start(v === "All" ? "" : shift(m.today, 1 - Number(v)));
                end(m.today);
              }
            }}
          >
            {["All", "7", "30", "90", "Custom"].map((v) => (
              <option key={v} value={v}>
                {Number(v) ? "Last " + v + " days" : v}
              </option>
            ))}
          </select>
        </label>
        {range === "Custom" && (
          <>
            <label>
              From
              <input
                type="date"
                value={from}
                onChange={(e) => start(e.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={to}
                onChange={(e) => end(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          Module
          <select value={kind} onChange={(e) => source(e.target.value)}>
            {["All", "Exam", "Live", "Practice"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <p>{title}</p>
      {from > to || !to ? (
        <p role="alert">Choose a valid date range.</p>
      ) : (
        <>
          {report && <Export lines={lines} />}
          <Metrics s={s} full />
          <p>
            Accuracy uses answered questions. Answer rate includes blanks in the
            denominator. Completion uses sessions started in range, including
            pending marks. Scores use released finishes only. Exam averages
            include live exams. Item time uses recorded practice timings only.
          </p>
          {!rows.length ? (
            <p>No released results in this range.</p>
          ) : (
            <>
              {path === "analytics" && <Trend rows={rows} date={m.date} />}
              <section>
                <h2>Subject performance</h2>
                {breakdown(items, "subject", report ? undefined : select)}
                {!report && (
                  <label>
                    Inspect subject
                    <select
                      value={chosen}
                      onChange={(e) => select(e.target.value)}
                    >
                      {options.map((v) => (
                        <option key={v.name}>{v.name}</option>
                      ))}
                    </select>
                  </label>
                )}
                {breakdown(report ? items : subset, "topic")}
                {breakdown(report ? items : subset, "level")}
              </section>
              <section>
                <h2>Results</h2>
                <Results rows={rows} date={m.date} />
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
