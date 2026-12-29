import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/session";
import { Preview } from "../studio/Question";
import {
  group,
  type Card,
  type Review,
} from "../../../../packages/validation/learning";
import type { Model } from "./Learning";

function Collections({ m }: { m: Model }) {
  const [name, set] = useState(""),
    [id, select] = useState<string>();
  return (
    <>
      <h2>Saved tests and questions</h2>
      {m.p.saved.map((r) => (
        <p key={r.id}>
          <Link to={"/share/" + r.id}>{r.title}</Link>
        </p>
      ))}
      <Link to="/library">Manage saved tests in the library</Link>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            (await m.save({ action: "collection", name, id })) !== undefined
          ) {
            set("");
            select(undefined);
          }
        }}
      >
        <label>
          Collection name
          <input
            required
            maxLength={80}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button disabled={m.busy}>
          {id ? "Rename collection" : "Create collection"}
        </button>
        {id && (
          <button
            type="button"
            onClick={() => {
              set("");
              select(undefined);
            }}
          >
            Cancel
          </button>
        )}
      </form>
      {m.p.collections.map((c) => (
        <div className="tools" key={c.id}>
          {c.name}
          <button
            onClick={() => {
              select(c.id);
              set(c.name);
            }}
          >
            Rename
          </button>
          <button
            disabled={m.busy}
            onClick={() =>
              confirm("Delete collection and keep bookmarks?") &&
              m.save({ action: "delete", id: c.id })
            }
          >
            Delete collection
          </button>
        </div>
      ))}
    </>
  );
}
function Detail({
  m,
  c,
  next,
  remaining,
}: {
  m: Model;
  c: Card;
  next: () => void;
  remaining: number;
}) {
  const [review, set] = useState<Review>(),
    [reveal, show] = useState(false);
  const ref = c.ref,
    version = c.version;
  const q = useQuery({
    queryKey: ["learning-card", m.uid, ref, reveal],
    queryFn: () =>
      api<Review>("learning/card", { action: "review", ref, reveal }),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });
  const data = review || q.data;
  if (!data) return <p>{q.error?.message || "Loading review…"}</p>;
  const prompt = data.prompt;
  return (
    <section id="review">
      <button onClick={next}>
        {remaining ? "Next question (" + remaining + " left)" : "Back to list"}
      </button>
      <p>
        {c.subject} · {c.topic} · {c.level} · {c.outcome} · {c.marks} marks
      </p>
      <Link to={c.link}>
        {c.session} · {m.date(c.at)}
      </Link>
      <Preview q={{ ...prompt, options: [] }} />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const value = new FormData(e.currentTarget).getAll("response");
          const answer = await m.save(
            { action: "retry", ref, version, value },
            true,
          );
          if (answer) set(answer);
        }}
      >
        {prompt.options.length ? (
          prompt.options.map((o, i) => (
            <label key={i} className="check">
              <input
                type={prompt.type === "multiple" ? "checkbox" : "radio"}
                name="response"
                value={i}
              />
              {o}
            </label>
          ))
        ) : (
          <label>
            Your answer
            <input name="response" maxLength={500} required />
          </label>
        )}
        <button disabled={m.busy || !!review}>Check retry</button>
      </form>
      {!data.answers && (
        <button onClick={() => show(true)}>Reveal original review</button>
      )}
      {data.answers && (
        <div role="status">
          {review && (
            <strong>{review.hit ? "Correct retry" : "Incorrect retry"}</strong>
          )}
          <p>Original response · {data.previous.join(", ") || "Unanswered"}</p>
          <p>Answer · {data.answers.join(", ")}</p>
          <p>{data.explanation}</p>
        </div>
      )}
      <p>
        {c.status === "open"
          ? c.due
            ? "Next revision · " + m.date(c.due)
            : "Unscheduled"
          : c.status}
      </p>
      <div className="tools">
        {(["resolved", "open", "later", "removed"] as const).map(
          (action, i) => (
            <button
              key={action}
              disabled={m.busy}
              onClick={() => m.save({ action, ref, version }, true)}
            >
              {
                [
                  "Mark understood",
                  "Reopen now",
                  "Postpone one day",
                  "Remove from revision",
                ][i]
              }
            </button>
          ),
        )}
      </div>
      <form
        key={c.collection ?? "none"}
        onSubmit={async (e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          await m.save(
            {
              action: "save",
              ref,
              version,
              note: d.get("note"),
              saved: d.has("saved") || (!c.saved && !!d.get("collection")),
              collection: d.get("collection") || null,
            },
            true,
          );
        }}
      >
        <label className="check">
          <input
            type="checkbox"
            name="saved"
            key={c.saved}
            defaultChecked={!!c.saved}
          />
          Bookmark question
        </label>
        <label>
          Personal collection
          <select name="collection" defaultValue={c.collection || ""}>
            <option value="">Unfiled</option>
            {m.p.collections.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Private revision note
          <textarea
            rows={4}
            name="note"
            maxLength={2000}
            defaultValue={c.note}
          />
        </label>
        <button disabled={m.busy}>Save bookmark and note</button>
      </form>
      <h3>Revision history</h3>
      {m.p.events
        .filter((e) => e.ref === ref)
        .map((e, i) => (
          <p key={i}>
            {m.date(e.at)} · {["Incorrect", "Correct", "Understood"][e.hit]}
          </p>
        ))}
      {remaining > 0 && <button onClick={next}>Continue batch</button>}
    </section>
  );
}
export function Notebook({ m, bookmarks }: { m: Model; bookmarks: boolean }) {
  const [params, update] = useSearchParams();
  const [mode, set] = useState(bookmarks ? "Saved" : "Open"),
    [subject, filter] = useState(""),
    [query, find] = useState(""),
    [collection, choose] = useState(""),
    [queue, batch] = useState<string[]>([]),
    [count, more] = useState(25);
  const ref = params.get("ref"),
    selected = m.cards.find((i) => i.ref === ref && i.available);
  const list = m.cards
    .filter(
      (c) =>
        c.available &&
        (!subject || subject === c.subject) &&
        (!collection || c.collection === collection) &&
        [c.title, c.note, c.topic, c.session]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .filter((c) => {
      if (mode === "All questions") return true;
      if (mode === "Saved") return c.saved || c.note;
      if (mode === "Resolved" || mode === "Removed")
        return c.status === mode.toLowerCase();
      if (c.status !== "open" || !c.due) return false;
      if (mode === "Due") return c.due <= Date.now();
      return mode === "Open" || mode === c.outcome;
    })
    .sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
  function open(refs: string[]) {
    batch(refs.slice(1));
    update(refs.length ? { ref: refs[0]! } : {});
  }
  if (selected)
    return (
      <Detail
        key={selected.ref}
        m={m}
        c={selected}
        remaining={queue.length}
        next={() => open(queue)}
      />
    );
  return (
    <>
      {ref && <p role="alert">This question is unavailable.</p>}
      {bookmarks ? (
        <Collections m={m} />
      ) : (
        <p>
          Missed and blank questions start with a one-day interval. Correct
          retries advance to 3, 7, 14 and 30 days. An error resets the interval.
          Retry early or mark understood without changing your score.
        </p>
      )}
      <section>
        <h2>Question list</h2>
        <div className="tools">
          <label>
            Show
            <select value={mode} onChange={(e) => set(e.target.value)}>
              {[
                "Open",
                "Due",
                "Incorrect",
                "Unanswered",
                "Resolved",
                "Removed",
                "Saved",
                "All questions",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <select value={subject} onChange={(e) => filter(e.target.value)}>
              <option value="">All subjects</option>
              {group(m.cards, "subject").map((v) => (
                <option key={v.name}>{v.name}</option>
              ))}
            </select>
          </label>
          <label>
            Collection
            <select value={collection} onChange={(e) => choose(e.target.value)}>
              <option value="">All collections</option>
              {m.p.collections.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Search notes or questions
            <input value={query} onChange={(e) => find(e.target.value)} />
          </label>
        </div>
        <p>{list.length} matching questions</p>
        {!!list.length && (
          <button onClick={() => open(list.slice(0, 10).map((i) => i.ref))}>
            Practice first {Math.min(10, list.length)}
          </button>
        )}
        {list.slice(0, count).map((c) => (
          <article key={c.ref}>
            <small>
              {c.subject} · {c.topic} · {c.outcome} ·{" "}
              {c.due ? m.date(c.due) : c.status}
            </small>
            <p>{c.title}</p>
            {c.note && <p>{c.note}</p>}
            <button onClick={() => open([c.ref])}>Review question</button>
          </article>
        ))}
        {count < list.length && (
          <button onClick={() => more(count + 25)}>Show more</button>
        )}
      </section>
    </>
  );
}
