import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, useRetry } from "@/lib/session";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/common";
import { Preview } from "../studio/Question";
import { clock } from "../exam/Sitting";
import { normal } from "../studio/shared";
import type { Session } from "../../../../packages/validation/practice";
type Action = {
  check?: boolean;
  next?: number;
  submit?: boolean;
  bookmark?: boolean;
  marked?: boolean;
  pause?: boolean;
  resume?: boolean;
};
export function Sitting({
  v,
  show,
}: {
  v: Session;
  show: (v: Session) => void;
}) {
  const { state: s, settings: c, prompt: q, feedback: f } = v,
    k = s.current,
    item = s.items[k]!;
  const [text, set] = useState(item.value[0] ?? ""),
    [busy, wait] = useState(false),
    [error, fail] = useState<unknown>(),
    [time, tick] = useState(0);
  const lock = useRef(false),
    retry = useRetry(error),
    theme = useTheme();
  const value =
    q && !q.options.length ? (text.trim() ? [text] : []) : item.value;
  const dirty = JSON.stringify(value) !== JSON.stringify(item.value);
  const blocked = busy || !!retry.seconds;
  const last = k === s.items.length - 1;
  async function send(action: Action = {}, response = value) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    fail(null);
    try {
      const next = await api<Session>("practice/save", {
        id: s.id,
        change: {
          rev: s.rev,
          value: response,
          marked: item.marked,
          bookmark: s.bookmarks[k],
          ...action,
        },
      });
      set(next.state.items[next.state.current]!.value[0] ?? "");
      show(next);
    } catch (e) {
      fail(e);
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const actionRef = useRef(send);
  useEffect(() => {
    actionRef.current = send;
  });
  useEffect(() => {
    if (!dirty || blocked || error) return;
    const timer = setTimeout(() => void actionRef.current(), 550);
    return () => clearTimeout(timer);
  }, [dirty, text, blocked, error]);
  useEffect(() => {
    const start = Date.now();
    tick(0);
    if (s.paused) return;
    const timer = setInterval(() => tick(Date.now() - start), 250);
    return () => clearInterval(timer);
  }, [v, s.paused]);
  const remaining = s.deadline - v.now - time;
  const expired = !!c.minutes && remaining <= 0 && !s.paused;
  useEffect(() => {
    if (!expired || busy || error) return;
    let active = true;
    api<Session>("practice/" + s.id)
      .then((r) => {
        if (active) show(r);
      })
      .catch((e) => {
        if (active) fail(e);
      });
    return () => {
      active = false;
    };
  }, [expired, busy, error, s.id, show]);
  if (s.paused || !q)
    return (
      <section className="wrap page studio">
        <h1>Practice paused</h1>
        <p>
          {c.title} · Question {k + 1}
        </p>
        <div className="tools">
          <Button disabled={blocked} onClick={() => send({ resume: true })}>
            Resume practice
          </Button>
          <Link to="/practice">Practice history</Link>
        </div>
        {retry.message && <Notice urgent>{retry.message}</Notice>}
      </section>
    );
  const multi = q.type === "multiple";
  const answered = s.items.filter(
    (i, j) => (j === k ? value : i.value).length,
  ).length;
  return (
    <div className="wrap studio exam sitting practice">
      <header className="exam-bar">
        <strong>{c.mode}</strong>
        <span role="timer">
          {c.minutes ? "Time left " + clock(remaining / 1000) : "Untimed"}
        </span>
        <button onClick={theme.toggle}>
          {theme.dark ? "Light" : "Dark"} theme
        </button>
      </header>
      <div className="exam-title">
        <h1>{c.title}</h1>
        <span role="status">
          {expired
            ? "Time is up"
            : busy
              ? "Saving…"
              : error
                ? "Changes not saved"
                : dirty
                  ? "Editing…"
                  : "Saved"}
        </span>
        {c.mode === "Learning" && (
          <button disabled={blocked} onClick={() => send({ pause: true })}>
            Pause
          </button>
        )}
        <Link to="/practice">History</Link>
      </div>
      {retry.message && (
        <Notice urgent>
          {retry.message}{" "}
          <button onClick={() => location.reload()}>
            Reload saved session
          </button>
        </Notice>
      )}
      <div className="exam-layout">
        <section>
          <div className="exam-meta">
            <h2 aria-live="polite">
              Question {k + 1} of {s.items.length}
            </h2>
            <strong>
              +{c.marks} / −{c.penalty}
            </strong>
          </div>
          <Preview q={{ ...q, options: [] }} />
          <fieldset disabled={blocked || item.locked || expired}>
            <legend>
              {multi
                ? "Select all that apply"
                : q.options.length
                  ? "Select one answer"
                  : "Your answer"}
              {c.instant && !multi && !!q.options.length
                ? " · Selection locks immediately"
                : ""}
            </legend>
            {q.options.map((o, i) => {
              const n = String(i),
                picked = value.includes(n),
                right = f?.answers.some((a) => normal(a) === normal(o));
              return (
                <label
                  key={i}
                  className={
                    "response " + (right ? "right" : f && picked ? "wrong" : "")
                  }
                >
                  <input
                    type={multi ? "checkbox" : "radio"}
                    name="choice"
                    checked={picked}
                    onChange={() =>
                      send(
                        { check: c.instant && !multi },
                        multi
                          ? picked
                            ? value.filter((x) => x !== n)
                            : [...value, n]
                          : [n],
                      )
                    }
                  />
                  {o}
                  {right ? " · Correct" : f && picked ? " · Incorrect" : ""}
                </label>
              );
            })}
            {!q.options.length && (
              <input
                className="field"
                maxLength={500}
                aria-label="Your answer"
                value={text}
                onChange={(e) => set(e.target.value)}
              />
            )}
          </fieldset>
          {f && (
            <div role="status" className={f.points > 0 ? "right" : "wrong"}>
              <strong>
                {f.points > 0 ? "Correct" : "Incorrect"} · {f.points} marks
              </strong>
              <p>Answer · {f.answers.join(", ")}</p>
              <p>{f.explanation}</p>
            </div>
          )}
          <div className="tools">
            {c.instant && !item.locked && (multi || !q.options.length) && (
              <Button
                disabled={blocked || !value.length}
                onClick={() => send({ check: true })}
              >
                Check answer
              </Button>
            )}
            <button
              disabled={blocked || item.locked || !value.length}
              onClick={() => send({}, [])}
            >
              Clear Response
            </button>
            <button
              disabled={blocked}
              aria-pressed={item.marked}
              onClick={() => send({ marked: !item.marked })}
            >
              {item.marked ? "Unmark review" : "Mark for Review"}
            </button>
            <button
              disabled={blocked}
              aria-pressed={s.bookmarks[k]}
              onClick={() => send({ bookmark: !s.bookmarks[k] })}
            >
              {s.bookmarks[k] ? "Remove bookmark" : "Bookmark"}
            </button>
          </div>
          <div className="tools exam-actions">
            <Button
              variant="outline"
              disabled={blocked || k === 0 || c.forward}
              onClick={() => send({ next: k - 1 })}
            >
              Previous
            </Button>
            {!last && (
              <>
                <Button
                  disabled={blocked}
                  onClick={() => send({ next: k + 1 })}
                >
                  {c.mode === "Learning" ? "Next" : "Save and Next"}
                </Button>
                {!item.locked && (
                  <button
                    disabled={blocked}
                    onClick={() => send({ next: k + 1 }, [])}
                  >
                    Skip
                  </button>
                )}
              </>
            )}
            <Button
              variant="outline"
              disabled={blocked}
              onClick={() => {
                if (
                  confirm(
                    "Submit this session? " +
                      (s.items.length - answered) +
                      " unanswered. This is final.",
                  )
                )
                  void send({ submit: true });
              }}
            >
              Submit
            </Button>
          </div>
        </section>
        <aside>
          <h2>Question palette</h2>
          <p>
            {answered} answered · {s.items.filter((i) => i.marked).length}{" "}
            marked
          </p>
          <progress max={s.items.length} value={answered} />
          <p>R · Review　B · Bookmarked</p>
          <div className="numbers">
            {s.items.map((it, i) => (
              <button
                key={i}
                aria-current={i === k ? "step" : undefined}
                className={
                  it.value.length ? "Answered" : it.visited ? "Unanswered" : ""
                }
                disabled={blocked || i === k || c.forward}
                onClick={() => send({ next: i })}
              >
                {i + 1}
                {it.marked ? " R" : ""}
                {s.bookmarks[i] ? " B" : ""}
              </button>
            ))}
          </div>
          {c.forward && (
            <p>Forward only. You cannot return to earlier questions.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
