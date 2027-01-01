import { useSearchParams } from "react-router";
import {
  Plus,
  ListOrdered,
  CircleCheck,
  Clock3,
  SlidersHorizontal,
  Eye,
  Share2,
} from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import { IntegritySettings } from "./IntegritySettings";
import { useRetry, RateLimited } from "@/lib/session";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Notice, Loading } from "@/components/ui/common";
import { Field, Select, Taxon, Picture, Run } from "./Controls";
import { QuestionForm, Preview, type Saved } from "./Question";
import { Bank, Publish } from "./Bank";
import {
  save,
  quiz,
  issue,
  levels,
  call,
  publishIssue,
  type Quiz,
  type Question,
  type Work,
  type Term,
} from "./shared";
type Draft = Work<Quiz> & { questions: Question[] };
export function Editor({ id, terms }: { id: string; terms: Term[] }) {
  const query = useQuery({
    queryKey: ["quiz", id],
    queryFn: () => call<Draft>("works/" + id),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  if (query.isPending) return <Loading />;
  if (query.error || query.data.archived || !("items" in query.data.doc))
    return (
      <Notice urgent>Quiz unavailable. Check your library or archive.</Notice>
    );
  return (
    <Compose
      initial={query.data}
      terms={terms}
      refresh={() => query.refetch()}
    />
  );
}
function dateValue(t: number) {
  return t
    ? new Date(t * 1000 - new Date(t * 1000).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
}
function Compose({
  initial,
  terms,
  refresh,
}: {
  initial: Draft;
  terms: Term[];
  refresh: () => unknown;
}) {
  const [doc, set] = useState(initial.doc),
    [questions, replace] = useState(initial.questions),
    [saved, record] = useState({ version: initial.version, doc: initial.doc });
  const [params] = useSearchParams();
  const [pane, show] = useState(
      params.get("view") === "preview"
        ? "Preview"
        : params.get("view") === "share"
          ? "Share"
          : "Build",
    ),
    [editing, edit] = useState(-1),
    [warning, warn] = useState(""),
    [failure, fail] = useState<unknown>(),
    [busy, working] = useState(false);
  const lock = useRef(false);
  const { seconds, message: error } = useRetry(failure);
  const dirty =
    doc !== saved.doc && JSON.stringify(doc) !== JSON.stringify(saved.doc);
  const update = (v: Partial<Quiz>) => {
    set((q) => ({ ...q, ...v }));
    if (!seconds) fail(undefined);
    warn("");
  };
  const persist = useCallback(
    async function persist() {
      if (lock.current || !dirty || seconds) return;
      const parsed = quiz.safeParse(doc);
      if (!parsed.success) {
        fail(Error(issue(parsed.error)));
        return;
      }
      lock.current = true;
      working(true);
      try {
        if (JSON.stringify(parsed.data) === JSON.stringify(saved.doc)) {
          set(parsed.data);
          fail(undefined);
          return;
        }
        const row = await save(parsed.data, {
          id: initial.id,
          version: saved.version,
        });
        record({ version: row.version, doc });
        fail("");
      } catch (e) {
        fail(e);
      } finally {
        lock.current = false;
        working(false);
      }
    },
    [dirty, doc, saved, seconds, initial.id],
  );
  useEffect(() => {
    if (!dirty) return;
    const quit = (e: BeforeUnloadEvent) => e.preventDefault();
    const leave = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("a") &&
        !confirm("Leave without saving the latest changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", quit);
    document.addEventListener("click", leave, true);
    const t =
      !busy && !seconds && (!error || failure instanceof RateLimited)
        ? setTimeout(() => void persist(), 1500)
        : undefined;
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeunload", quit);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty, busy, error, failure, persist, seconds]);
  const items = doc.items;
  const add = (rows: Saved[]) => {
    if (
      rows.length + items.length > 50 ||
      rows.some((r) => items.some((i) => i.id === r.id))
    ) {
      warn(
        "Choose up to 50 distinct questions. Any new questions are saved in your bank.",
      );
      return;
    }
    update({
      items: [
        ...items,
        ...rows.map((r) => ({
          id: r.id,
          version: r.version,
          marks: r.doc.marks,
        })),
      ],
    });
    replace([...questions, ...rows.map((r) => r.doc)]);
    show("Build");
  };
  function move(i: number, n: number) {
    const order = items.map((_, index) => index);
    order.splice(i, 1);
    if (n >= 0) order.splice(n, 0, i);
    update({ items: order.map((j) => items[j]!) });
    replace(order.map((j) => questions[j]!));
  }
  const problem = publishIssue(doc);
  return (
    <>
      <div className="tools savebar">
        {busy || dirty ? <Clock3 size={18} /> : <CircleCheck size={18} />}
        <strong>
          {items.length} questions ·{" "}
          {Number(items.reduce((s, x) => s + x.marks, 0).toFixed(4))} marks
        </strong>
        <span aria-live="polite">
          {busy
            ? "Saving…"
            : dirty
              ? "Unsaved changes"
              : "Saved · v" + saved.version}
        </span>
        <Run disabled={busy || !dirty || seconds > 0} run={persist}>
          Save now
        </Run>
      </div>
      {error && <Notice urgent>{error}</Notice>}
      <Field
        label="Quiz title"
        value={doc.title}
        limit={160}
        set={(title) => update({ title })}
      />
      <div className="tools tabs">
        {(
          [
            ["Build", ListOrdered],
            ["Add questions", Plus],
            ["Settings", SlidersHorizontal],
            ["Preview", Eye],
            ["Share", Share2],
          ] as const
        ).map(([p, I]) => (
          <button
            key={p}
            aria-pressed={pane === p}
            onClick={() => {
              show(p);
              edit(-1);
              warn("");
            }}
          >
            <I size={16} />
            {p}
          </button>
        ))}
      </div>
      {warning && <Notice urgent>{warning}</Notice>}
      {pane === "Add questions" && <Bank terms={terms} add={add} />}
      {pane === "Build" && (
        <>
          {!items.length && (
            <section className="blank-shelf">
              <ListOrdered />
              <h2>Add your first question</h2>
              <p>
                Write a question, import a file or choose from your question
                bank.
              </p>
              <Button size="compact" onClick={() => show("Add questions")}>
                <Plus />
                Add a question
              </Button>
            </section>
          )}
          {items.length > 0 && (
            <>
              <div className="builder-grid">
                <aside>
                  <strong>Questions · {items.length}</strong>
                  {questions.map((q, i) => (
                    <button
                      key={items[i]!.id}
                      onClick={() => {
                        const el = document.getElementById("item-" + i);
                        el?.focus({ preventScroll: true });
                        el?.scrollIntoView({ block: "center" });
                      }}
                    >
                      <b>{i + 1}</b>
                      <span>{q.title}</span>
                    </button>
                  ))}
                </aside>
                <div>
                  {items.map((item, i) => {
                    const q = questions[i]!;
                    return (
                      <article
                        id={"item-" + i}
                        tabIndex={-1}
                        key={item.id}
                        className="work-row"
                      >
                        <small>
                          Question {i + 1} · {q.type} · v{item.version}
                        </small>
                        {editing === i ? (
                          <QuestionForm
                            terms={terms}
                            initial={q}
                            target={{ id: item.id, version: item.version }}
                            cancel={() => edit(-1)}
                            done={(r) => {
                              replace(
                                questions.map((v, j) => (j === i ? r.doc : v)),
                              );
                              update({
                                items: items.map((x, j) =>
                                  j === i
                                    ? {
                                        ...x,
                                        version: r.version,
                                        marks: r.doc.marks,
                                      }
                                    : x,
                                ),
                              });
                              edit(-1);
                            }}
                          />
                        ) : (
                          <>
                            <h3>{q.title}</h3>
                            <div className="tools">
                              <label>
                                Marks
                                <input
                                  type="number"
                                  className="field points"
                                  step="any"
                                  value={item.marks || ""}
                                  onChange={(e) =>
                                    update({
                                      items: items.map((x, j) =>
                                        j === i
                                          ? {
                                              ...x,
                                              marks: Number(e.target.value),
                                            }
                                          : x,
                                      ),
                                    })
                                  }
                                />
                              </label>
                              <button
                                disabled={!i}
                                onClick={() => move(i, i - 1)}
                              >
                                Move up
                              </button>
                              <button
                                disabled={i === items.length - 1}
                                onClick={() => move(i, i + 1)}
                              >
                                Move down
                              </button>
                              <button onClick={() => edit(i)}>
                                Edit bank question
                              </button>
                              <button onClick={() => move(i, -1)}>
                                Remove
                              </button>
                            </div>
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>{" "}
              <Button size="compact" onClick={() => show("Add questions")}>
                <Plus />
                Add a question
              </Button>
            </>
          )}
        </>
      )}
      {pane === "Settings" && (
        <div className="quiz-config">
          <section>
            <h2>Quiz details</h2>
            <Field
              area
              label="Description"
              value={doc.description}
              limit={1200}
              set={(description) => update({ description })}
            />
            <Field
              area
              label="Instructions"
              value={doc.instructions}
              limit={2000}
              set={(instructions) => update({ instructions })}
            />
            <div className="fields">
              <Taxon
                terms={terms}
                value={doc.category}
                set={(category) => update({ category })}
              />
              <Select
                label="Difficulty"
                options={levels}
                value={doc.difficulty}
                set={(difficulty) =>
                  update({ difficulty: difficulty as Quiz["difficulty"] })
                }
              />
            </div>
            <Picture
              image={doc.image}
              alt={doc.alt}
              set={(image, alt) => update({ image, alt })}
            />
          </section>
          <section>
            <h2>Timing and marking</h2>
            <p>
              Each correct answer earns its assigned marks. Use zero to turn off
              the question timer or penalty.
            </p>
            <div className="fields">
              {(
                [
                  ["duration", "Total minutes"],
                  ["timer", "Seconds per question"],
                  ["penalty", "Penalty per wrong answer"],
                  ["pass", "Passing marks"],
                  ["attempts", "Maximum attempts"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    className="field"
                    type="number"
                    step="any"
                    value={doc[key]}
                    onChange={(e) => update({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
              <Select
                label="Answer and result release"
                options={["instant", "submission", "manual"]}
                value={doc.feedback}
                set={(feedback) =>
                  update({ feedback: feedback as Quiz["feedback"] })
                }
              />
              {(["opens", "closes"] as const).map((key) => (
                <label key={key}>
                  {key === "opens" ? "Available from" : "Available until"} ·{" "}
                  {Intl.DateTimeFormat().resolvedOptions().timeZone}
                  <input
                    className="field"
                    type="datetime-local"
                    value={dateValue(doc[key])}
                    onChange={(e) =>
                      update({
                        [key]: e.target.value
                          ? Date.parse(e.target.value) / 1000
                          : 0,
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <p>
              Leave the start blank to open immediately and the end blank for no
              scheduled closing. Unlisted links still expire after 30 days.
            </p>
            {(
              [
                ["shuffle", "Shuffle questions"],
                ["mix", "Shuffle answer options"],
                ["forward", "Forward-only navigation"],
              ] as const
            ).map(([key, label]) => (
              <label className="tick" key={key}>
                <input
                  type="checkbox"
                  checked={doc[key]}
                  onChange={(e) => update({ [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </section>
          <section>
            <IntegritySettings
              p={doc.integrity}
              set={(integrity) => update({ integrity })}
            />
            <p>
              Instant mode lets participants lock responses individually. Both
              instant and submission modes show results immediately after the
              test. Manual holds results until you release them in Participant
              results. Publish to apply changes. Replacing a release ends access
              to its active tests.
            </p>
          </section>
        </div>
      )}
      {pane === "Preview" && (
        <>
          <h2>{doc.title}</h2>
          {doc.image && <img src={doc.image} alt={doc.alt} />}
          {!items.length && (
            <p className="empty">Add questions to preview your quiz.</p>
          )}
          <p>{doc.description}</p>
          <p>{doc.instructions}</p>
          {questions.map((q, i) => (
            <Preview key={items[i]!.id} q={{ ...q, marks: items[i]!.marks }} />
          ))}
        </>
      )}
      {pane === "Share" && (
        <>
          <h2>Publish a snapshot</h2>
          <Select
            label="Visibility"
            options={["private", "unlisted", "public"]}
            value={doc.access}
            set={(access) => update({ access: access as Quiz["access"] })}
          />
          {doc.access === "private" ? (
            <Field
              area
              label="Participant account IDs · one per line, from Settings. Leave empty for your use only."
              value={doc.participants}
              limit={4000}
              set={(participants) => update({ participants })}
            />
          ) : (
            <p>
              {doc.access === "public"
                ? "Public releases require approval from another moderator."
                : "Anyone with the link can open the preview for 30 days from publication or scheduled opening, subject to your closing date. Save the link when you publish."}
            </p>
          )}
          <p>
            Draft changes do not change an existing release. Republish to
            replace it or unpublish to revoke access.
          </p>
          {problem && <Notice urgent>{problem}</Notice>}
          <div className="tools">
            <Publish
              disabled={dirty || busy || !!problem}
              w={{ ...initial, doc, version: saved.version }}
              refresh={refresh}
            />
          </div>
        </>
      )}
    </>
  );
}
