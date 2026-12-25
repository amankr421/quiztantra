import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { Preview } from "../studio/Question";
import type { View } from "../../../../packages/validation/exam";
import { useAttempt, type Channel } from "./useAttempt";
import { Receipt } from "./Exam";
import { Monitor } from "./Monitor";
export function clock(seconds: number) {
  const n = Math.max(0, Math.ceil(seconds));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((k) => String(k).padStart(2, "0"))
    .join(":");
}
export function Sitting({
  initial,
  uid,
  channel,
}: {
  initial: View;
  uid: string;
  channel?: Channel;
}) {
  const {
    view,
    onDue,
    draft,
    update,
    act,
    now,
    due,
    blocked,
    stopped,
    status,
    problem,
  } = useAttempt(initial, uid, channel);
  const { dark, toggle } = useTheme();
  if (view.state.finished) return <Receipt view={view} />;
  const { state: s, rules: r } = view,
    q = view.prompt!,
    k = s.current,
    item = s.items[k]!;
  const rows = s.items.map((i, j) => (j === k ? { ...i, ...draft } : i));
  const answered = rows.filter((i) => i.value.some((x) => x.trim())).length;
  const marked = rows.filter((i) => i.marked).length;
  const last = k === rows.length - 1;
  const next = rows.findIndex((i, j) => j > k && !i.locked);
  const multi = q.type === "multiple";
  const submit = () => {
    if (
      confirm(
        "Submit test? " +
          answered +
          " answered, " +
          (rows.length - answered) +
          " unanswered and " +
          marked +
          " marked for review. This is final.",
      )
    )
      act({ submit: true });
  };
  return (
    <div className="wrap studio exam sitting">
      <header className="exam-bar">
        <div>
          <strong>QuizTantra</strong>
          <span>
            {channel?.hostPaced
              ? " / Host paced"
              : channel
                ? " / Live exam"
                : " / Examination"}
          </span>
        </div>
        <div className="exam-clock">
          <small>Time left </small>
          <strong role="timer">{clock((s.deadline - now) / 1000)}</strong>
        </div>
        <button onClick={toggle}>{dark ? "Light" : "Dark"} theme</button>
      </header>
      <div className="exam-title">
        <h1>{r.title}</h1>
        <span role="status" className={problem ? "exam-error" : ""}>
          {status}
        </span>
      </div>
      {s.integrity && <Monitor view={view} now={now} onDue={onDue} />}
      <div className="exam-layout">
        <section aria-label="Current question">
          <div className="exam-meta">
            <h2>
              Question {k + 1} of {rows.length}
            </h2>
            <strong>
              +{q.marks} / −{r.penalty}
            </strong>
          </div>
          {!!r.timer && <p>Question time left · {clock((due - now) / 1000)}</p>}
          <Preview q={{ ...q, options: [] }} />
          <fieldset disabled={blocked || item.locked}>
            <legend>
              {multi
                ? "Select all that apply"
                : q.options.length
                  ? "Select one answer"
                  : q.type === "number"
                    ? "Enter a number"
                    : "Short answer"}
            </legend>
            {q.options.map((o, j) => {
              const n = String(j),
                selected = draft.value.includes(n);
              return (
                <label className="response" key={j}>
                  <input
                    type={multi ? "checkbox" : "radio"}
                    name="answer"
                    checked={selected}
                    onChange={() =>
                      update({
                        value: multi
                          ? selected
                            ? draft.value.filter((x) => x !== n)
                            : [...draft.value, n]
                          : [n],
                      })
                    }
                  />
                  <b aria-hidden="true">{String.fromCharCode(65 + j)}</b>
                  <span>{o}</span>
                </label>
              );
            })}
            {!q.options.length && (
              <input
                aria-label="Your answer"
                className="field"
                maxLength={500}
                autoComplete="off"
                value={draft.value[0] ?? ""}
                onChange={(e) =>
                  update({ value: e.target.value ? [e.target.value] : [] })
                }
              />
            )}
          </fieldset>
          {view.checked && (
            <div className="solution">
              <strong>
                {view.checked.points > 0 ? "Correct" : "Incorrect"} ·{" "}
                {view.checked.answers.join(", ")}
              </strong>
              <p>{view.checked.explanation}</p>
            </div>
          )}
          <div className="tools">
            <button
              disabled={blocked || item.locked || !draft.value.length}
              onClick={() => update({ value: [] })}
            >
              Clear Response
            </button>
            <button
              disabled={blocked || item.locked}
              aria-pressed={draft.marked}
              onClick={() => update({ marked: !draft.marked })}
            >
              {draft.marked ? "Unmark review" : "Mark for Review"}
            </button>
            {r.feedback === "instant" && !item.locked && (
              <button
                disabled={blocked || !draft.value[0]?.trim()}
                onClick={() => {
                  if (confirm("Lock this response and show the explanation?"))
                    act({ check: true });
                }}
              >
                Check answer
              </button>
            )}
          </div>
          {channel?.hostPaced ? (
            <p>
              Answers save automatically. The host controls the next question.
            </p>
          ) : (
            <div className="tools exam-actions">
              <Button
                variant="outline"
                disabled={
                  blocked || r.forward || k === 0 || s.items[k - 1]?.locked
                }
                onClick={() => act({ next: k - 1 })}
              >
                Previous
              </Button>
              <Button
                variant="ghost"
                disabled={blocked || last || next < 0}
                onClick={() => act({ next })}
              >
                Next
              </Button>
              {!last && next >= 0 ? (
                <Button disabled={blocked} onClick={() => act({ next })}>
                  Save and Next
                </Button>
              ) : (
                <Button disabled={blocked} onClick={submit}>
                  Submit Test
                </Button>
              )}
            </div>
          )}
        </section>
        <aside>
          <h2>Question palette</h2>
          <p>
            {answered} of {rows.length} answered · {marked} marked
          </p>
          <progress
            value={answered}
            max={rows.length}
            aria-label="Questions answered"
          />
          <div className="numbers">
            {rows.map((i, j) => {
              const state = i.value.some((x) => x.trim())
                ? "Answered"
                : i.visited
                  ? "Unanswered"
                  : "Not visited";
              return (
                <button
                  key={j}
                  className={
                    state.split(" ")[0] + " " + (i.marked ? "flag" : "")
                  }
                  aria-current={k === j ? "step" : undefined}
                  aria-label={
                    "Question " +
                    (j + 1) +
                    ", " +
                    state +
                    (i.marked ? ", marked for review" : "") +
                    (i.locked ? ", locked" : "")
                  }
                  disabled={
                    channel?.hostPaced ||
                    blocked ||
                    i.locked ||
                    k === j ||
                    (r.forward && j !== k + 1)
                  }
                  onClick={() => act({ next: j })}
                >
                  {j + 1}
                  {i.marked ? "*" : ""}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span>Answered</span>
            <span>Unanswered</span>
            <span>Not visited</span>
            <span>* Marked for review</span>
          </div>
          {r.forward && <p>Forward only. Previous questions lock.</p>}
          {(channel?.hostPaced || (!last && next >= 0)) && (
            <Button variant="solid" disabled={blocked} onClick={submit}>
              Submit Test
            </Button>
          )}
          <p>
            {stopped || (!blocked && status === "Saved") ? (
              <Link to={channel ? "/rooms" : "/history"}>
                {channel ? "Exit to live rooms" : "Exit to history"}
              </Link>
            ) : (
              "Save before leaving"
            )}
          </p>
          <small>The timer continues if you leave.</small>
        </aside>
      </div>
    </div>
  );
}
