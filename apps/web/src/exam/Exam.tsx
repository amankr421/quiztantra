import { useState } from "react";
import { useParams, Link, Navigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, useSession } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Preview } from "../studio/Question";
import { Run } from "../studio/Controls";
import type { View, RecordsPage } from "../../../../packages/validation/exam";
import { duration } from "@/lib/duration";
import { Sitting } from "./Sitting";
import { Report } from "./Report";
import "../studio/studio.css";
import "./exam.css";

function Records({ work, uid }: { work?: string; uid: string }) {
  const [page, set] = useState(0);
  const query = useQuery({
    queryKey: ["attempts", uid, work, page],
    queryFn: () =>
      api<RecordsPage>(
        "exams/history?page=" +
          page +
          (work ? "&work=" + encodeURIComponent(work) : ""),
      ),
    staleTime: 0,
    gcTime: 0,
  });
  const d = query.data;
  return (
    <div className="wrap page studio exam paper-records">
      <nav className="tools">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/library">Published library</Link>
        <Link to="/create">My quizzes</Link>
      </nav>
      <h1>{work ? "Participant results" : "Examination history"}</h1>
      {query.error ? (
        <Notice urgent>{query.error.message}</Notice>
      ) : !d ? (
        <Loading />
      ) : (
        <>
          {d.stats && (
            <p>
              {d.stats.count} submitted · {d.stats.passed ?? 0} passed · Average{" "}
              {d.stats.mean === null ? "—" : d.stats.mean + "%"}
            </p>
          )}
          {!d.rows.length && <p className="empty">No attempts yet.</p>}
          {d.rows.map((r) => (
            <article className="work-row" key={r.id}>
              <small>
                {new Date(r.started).toLocaleString()} · v{r.version} · Attempt{" "}
                {r.ordinal}
              </small>
              <h2>
                {work ? r.name + " · " : ""}
                {r.title}
              </h2>
              {r.summary ? (
                <p>
                  {r.summary.score} / {r.summary.total} · {r.summary.percentage}
                  % · {r.summary.passed ? "Passed" : "Below pass mark"} ·{" "}
                  {r.summary.correct} correct · {r.summary.incorrect} incorrect
                  · {r.summary.blank} unanswered · {duration(r.summary.elapsed)}
                </p>
              ) : (
                <p>{r.finished ? "Awaiting release" : "In progress"}</p>
              )}
              {r.integrity && (
                <details>
                  <summary>Integrity · {r.integrity.count} violations</summary>
                  <Report log={r.integrity} id={r.id} owner={!!work} />
                </details>
              )}
              {!work ? (
                <Link to={"/exam/" + r.id}>
                  {r.finished ? "View result" : "Resume test"}
                </Link>
              ) : r.finished && !r.released ? (
                <Run
                  run={async () => {
                    if (
                      confirm(
                        "Release this result and explanations to the participant?",
                      )
                    ) {
                      await api("exams/release", { attempt: r.id });
                      await query.refetch();
                    }
                  }}
                >
                  Release result
                </Run>
              ) : r.released ? (
                <small>Released</small>
              ) : null}
            </article>
          ))}
          <div className="tools">
            <button disabled={!page} onClick={() => set(page - 1)}>
              Previous
            </button>
            Page {page + 1}
            <button disabled={!d.more} onClick={() => set(page + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
export function Receipt({ view: v }: { view: View }) {
  const s = v.summary;
  const [filter, setFilter] = useState("All");
  const review = v.review?.map((q, i) => {
    const value = v.state.items[i]!.value;
    const state = !value.some((x) => x.trim())
      ? "Unanswered"
      : q.points > 0
        ? "Correct"
        : "Incorrect";
    return { q, value, state, i };
  });
  const visible = review?.filter(
    (row) => filter === "All" || row.state === filter,
  );
  const deduction = review?.reduce((a, { q }) => a + Math.min(q.points, 0), 0);
  return (
    <section className="wrap page studio exam paper-results">
      <nav className="tools">
        <Link to="/history">Examination history</Link>
        <Link to="/dashboard">Dashboard</Link>
      </nav>
      <small>Submitted · {new Date(v.state.finished).toLocaleString()}</small>
      <h1>{v.rules.title}</h1>
      {v.automatic && <p>Automatically submitted at the integrity limit.</p>}
      {v.state.integrity && (
        <Report log={v.state.integrity} id={v.state.id} room={v.room} />
      )}
      {!s ? (
        <>
          <h2>Submission received</h2>
          <p>Your creator will release your result and explanations.</p>
          <button onClick={() => location.reload()}>Check for results</button>
        </>
      ) : (
        <>
          <div className="result-top">
            <div>
              <span>Test score</span>
              <strong>
                {s.score} / {s.total}
              </strong>
              <p>
                {s.passed ? "Passed" : "Below pass mark"} · Pass at{" "}
                {v.rules.pass}
              </p>
            </div>
            <dl>
              {[
                [s.percentage + "%", "Score"],
                [s.accuracy + "%", "Accuracy"],
                [duration(s.elapsed), "Time taken"],
                [s.correct, "Correct"],
                [s.incorrect, "Incorrect"],
                [s.blank, "Unanswered"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt>{l}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
          </div>
          {v.rules.penalty > 0 && deduction !== undefined && (
            <p className="deduction">
              Negative marking · −{v.rules.penalty} per incorrect response ·{" "}
              {Number(deduction.toFixed(4))} marks applied
            </p>
          )}
          <div className="result-links">
            <Link to="/analytics/subjects">Subject performance</Link>
            <Link to="/revision">Mistake notebook</Link>
            <Link to="/dashboard">Practice suggestions</Link>
          </div>
          {review && (
            <>
              <h2>Answer review</h2>
              <div
                className="review-tabs"
                role="group"
                aria-label="Filter responses"
              >
                {["All", "Correct", "Incorrect", "Unanswered"].map((label) => (
                  <button
                    key={label}
                    aria-pressed={label === filter}
                    onClick={() => setFilter(label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <nav
                className="review-index"
                aria-label="Jump to a reviewed question"
              >
                {visible?.map(({ i, state }) => (
                  <button
                    key={i}
                    data-outcome={state}
                    aria-label={"Review question " + (i + 1) + ", " + state}
                    onClick={() => {
                      const el = document.getElementById(
                        "review-" + i,
                      ) as HTMLDetailsElement;
                      el.open = true;
                      el.querySelector("summary")?.focus({
                        preventScroll: true,
                      });
                      el.scrollIntoView({ block: "start" });
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </nav>
              {!visible?.length && <p>No {filter.toLowerCase()} responses.</p>}
              {visible?.map(({ q, i, value, state }) => (
                <details
                  key={i}
                  id={"review-" + i}
                  className="review-item"
                  data-outcome={state}
                >
                  <summary>
                    Question {i + 1} · {state} · {q.points}{" "}
                    {Math.abs(q.points) === 1 ? "mark" : "marks"}
                  </summary>
                  <Preview q={q} />
                  <div className="answer-pair">
                    <div>
                      Your response
                      <strong>
                        {value
                          .map((x) => q.options[Number(x)] ?? x)
                          .join(", ") || "Unanswered"}
                      </strong>
                    </div>
                    <div>
                      Accepted answer<strong>{q.answers.join(", ")}</strong>
                    </div>
                  </div>
                  {q.explanation && (
                    <p className="why">
                      <strong>Explanation</strong>
                      {q.explanation}
                    </p>
                  )}
                  <Link
                    to={
                      "/bookmarks?ref=" +
                      (v.room ? "l:" + v.room : "e:" + v.state.id) +
                      ":" +
                      i
                    }
                  >
                    Bookmark or add revision notes
                  </Link>
                </details>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
function Attempt({ id, uid }: { id: string; uid: string }) {
  const q = useQuery({
    queryKey: ["exam", uid, id],
    queryFn: () => api<View>("exams/attempt/" + id),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnReconnect: false,
  });
  if (q.error)
    return (
      <section className="wrap page studio">
        <h1>Cannot open this attempt</h1>
        <Notice urgent>{q.error.message}</Notice>
        <button onClick={() => void q.refetch()}>Retry</button> ·{" "}
        <Link to="/history">History</Link>
      </section>
    );
  if (!q.data) return <Loading />;
  return q.data.state.finished ? (
    <Receipt view={q.data} />
  ) : (
    <Sitting initial={q.data} uid={uid} />
  );
}
export default function Exam() {
  const { id, work } = useParams(),
    session = useSession();
  if (session.isPending) return <Loading />;
  if (!session.data) return <Navigate to="/login" replace />;
  const uid = session.data.id;
  return id ? (
    <Attempt key={id + uid} id={id} uid={uid} />
  ) : (
    <Records key={work ?? uid} uid={uid} work={work} />
  );
}
