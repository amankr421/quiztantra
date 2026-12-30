import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, isAdmin, useSession, useRetry } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { Field, Taxon } from "../studio/Controls";
import { call, levels, type Term } from "../studio/shared";
import { Preview, QuestionForm } from "../studio/Question";
import {
  initial,
  methods,
  languages,
  styles,
  counts,
  formats,
  settings,
  type Settings,
  type Draft,
  type Overview,
} from "../../../../packages/validation/ai";
import "../studio/studio.css";
import "./ai.css";

const hosted = import.meta.env.VITE_RELEASE === "production";
export default function AIStudio() {
  const user = useSession();
  if (user.isPending) return <Loading />;
  if (!user.data)
    return (
      <section className="wrap page studio">
        <h1>AI Studio</h1>
        <p>
          Create a reviewable quiz from a topic, notes or a document.{" "}
          {hosted
            ? "Generation uses Cloudflare Workers AI with your consent."
            : "Generation runs locally."}
        </p>
        <Link to="/login">Sign in to generate a quiz</Link>
      </section>
    );
  if (isAdmin(user.data) && !user.data.mfa)
    return <Navigate replace to="/dashboard" />;
  return <Workspace key={user.data.id} uid={user.data.id} />;
}
const key = (d: Draft) => ({ id: d.id, version: d.version });
const names: Record<string, string> = {
  Medium: "Moderate",
  single: "Single correct",
  multiple: "Multiple correct",
  boolean: "True / false",
  mixed: "Mixed",
};
function Workspace({ uid }: { uid: string }) {
  const navigate = useNavigate();
  const preset = useLocation().state?.preset;
  const [blind, hide] = useState(!!preset);
  const [config, set] = useState<Settings>({ ...initial, ...preset }),
    [draft, show] = useState<Draft>(),
    [history, viewHistory] = useState(false),
    [page, go] = useState(0);
  const [source, text] = useState(""),
    [instructions, instruct] = useState(""),
    [consent, accept] = useState(false);
  const [task, status] = useState(""),
    [problem, warn] = useState<unknown>(),
    [editing, edit] = useState<number>(),
    [selected, select] = useState<number[]>([]),
    [reviewed, check] = useState(false);
  const lock = useRef(false),
    stop = useRef(false),
    retry = useRetry(problem);
  const terms = useQuery({
    queryKey: ["terms"],
    queryFn: () => call<Term[]>("terms"),
  });
  const summary = useQuery({
    queryKey: ["ai", uid, page],
    queryFn: () => api<Overview>("ai?page=" + page),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const info = summary.data;
  const busy = !!task,
    locked = busy || editing !== undefined;
  const patch = (v: Partial<Settings>) => set((old) => ({ ...old, ...v }));
  function reset() {
    show(undefined);
    edit(undefined);
    select([]);
    check(false);
    warn(null);
    accept(false);
    text("");
    instruct("");
    set(initial);
  }
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  useEffect(() => {
    if (editing === undefined && !busy && !source && !instructions) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const leave = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("a") &&
        !confirm(
          "Leave this page? Saved questions stay in history. Unsaved edits and source text will be cleared.",
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", guard);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", guard);
      document.removeEventListener("click", leave, true);
    };
  }, [editing, busy, source, instructions]);
  async function run(label: string, fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    stop.current = false;
    status(label);
    warn(null);
    try {
      await fn();
    } catch (e) {
      warn(e);
    } finally {
      lock.current = false;
      status("");
      void summary.refetch();
    }
  }
  function open(d: Draft) {
    show(d);
    set(d.settings);
    viewHistory(false);
    select([]);
    check(false);
    edit(undefined);
  }
  async function generate(mode: "fill" | "add" | "replace", index?: number) {
    if (
      !consent ||
      !settings.safeParse(config).success ||
      (config.method !== "Topic" && !source.trim())
    )
      throw Error(
        "Enter a title, subject and any required material. Confirm processing.",
      );
    if (
      index !== undefined &&
      !confirm(
        "Replace this question and its edits? Previously saved bank copies stay unchanged.",
      )
    )
      return;
    let d: Draft =
      draft ??
      (await api("ai/new", { id: crypto.randomUUID(), settings: config }));
    show(d);
    check(false);
    let failures = 0;
    let remainingInBatch = 5 - (d.items.length % 5);
    do {
      status(
        "Generating question " +
          ((index ?? d.items.length) + 1) +
          " · " +
          d.items.length +
          " saved · Batch " +
          (Math.floor((index ?? d.items.length) / 5) + 1) +
          " of " +
          Math.ceil(Math.max(d.goal, d.items.length + 1) / 5) +
          (failures ? " · Retrying invalid output once" : ""),
      );
      const result: { draft: Draft; error: string; outcome: string } =
        await api("ai/generate", {
          ...key(d),
          replace: index,
          add: mode === "add",
          source: config.method === "Topic" ? "" : source,
          instructions,
          consent,
          processing: hosted ? "cloudflare" : "local",
        });
      d = result.draft;
      show(d);
      if (result.error) {
        if (result.outcome === "invalid" && !failures++ && !stop.current)
          continue;
        throw Error(result.error);
      }
      failures = 0;
      if (index !== undefined) select((old) => old.filter((i) => i !== index));
      if (mode !== "fill" || d.items.length >= d.goal) break;
      if (!--remainingInBatch && !stop.current) {
        status("Generating next batch · " + d.items.length + " saved");
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        remainingInBatch = 5;
      }
    } while (!stop.current);
  }
  const choose = (i: number) => {
    select((old) =>
      old.includes(i)
        ? old.filter((n) => n !== i)
        : [...old, i].sort((a, b) => a - b),
    );
    check(false);
  };
  function option<K extends keyof Settings>(
    label: string,
    field: K,
    values: readonly (string | number)[],
  ) {
    return (
      <label>
        {label}
        <select
          className="field"
          value={config[field] ?? "Same as question"}
          onChange={(e) => {
            const value = e.target.value;
            if (field === "method") {
              if (
                source &&
                !confirm("Clear this source and switch generation methods?")
              )
                return;
              text("");
            }
            patch({ [field]: field === "count" ? Number(value) : value });
          }}
        >
          {values.map((v) => (
            <option key={v} value={v}>
              {names[v] ?? v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const canGenerate = !locked && !retry.seconds && consent && !draft?.busy;
  const save = (quiz: boolean) =>
    run("Saving reviewed questions", async () => {
      const d = await api<Draft>("ai/save", {
        ...key(draft!),
        selected,
        quiz,
        reviewed,
      });
      show(d);
      select([]);
      check(false);
    });
  if ((!terms.data && terms.error) || (!info && summary.error))
    return (
      <div className="wrap page">
        <Notice urgent>{(terms.error ?? summary.error)?.message}</Notice>
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    );
  if (!terms.data || !info) return <Loading />;
  return (
    <div className="wrap page studio ai">
      <nav className="tools">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/bank">Question bank</Link>
        <Link to="/create">My quizzes</Link>
      </nav>
      <div className="tools">
        <h1>AI Studio</h1>
        <Button
          variant="outline"
          disabled={locked}
          onClick={() => {
            if (
              (source || instructions) &&
              !confirm(
                "Clear the current source and instructions? Saved drafts stay in history.",
              )
            )
              return;
            reset();
            viewHistory(false);
          }}
        >
          New draft
        </Button>
        <Button
          variant="outline"
          disabled={locked}
          onClick={() => {
            viewHistory(!history);
            warn(null);
            if (!history) void summary.refetch();
          }}
        >
          {history ? "Back to draft" : "History"}
        </Button>
      </div>
      <small>
        {hosted ? "Workers AI" : "Local model"} · {info.model} · {info.used} /{" "}
        {info.quota} requests today · Resets at 00:00 UTC
      </small>
      {summary.error && (
        <Notice urgent>
          History refresh failed. Check your connection and reopen History to
          retry.
        </Notice>
      )}
      {info.global && (
        <p>
          Administrator · All accounts · {info.global.used} /{" "}
          {info.global.limit} requests today
        </p>
      )}
      {history ? (
        <section>
          <h2>Generation history</h2>
          {!info.rows.length && (
            <p className="empty">No drafts on this page.</p>
          )}
          {info.rows.map((r) => (
            <article className="work-row" key={r.id}>
              <small>
                {new Date(r.updated * 1000).toLocaleString()} · {r.status}
              </small>
              <h3>{r.title}</h3>
              <p>
                {r.subject} · {r.size} / {r.goal} questions ·{" "}
                {names[r.difficulty] ?? r.difficulty} · {r.language}
              </p>
              <div className="tools">
                <button
                  disabled={busy}
                  onClick={() =>
                    run("Opening draft", async () => {
                      if (
                        (instructions || source) &&
                        draft?.id !== r.id &&
                        !confirm(
                          "Open this draft and clear the current source text?",
                        )
                      )
                        return;
                      const d = await api<Draft>("ai/" + r.id);
                      if (draft?.id !== r.id) reset();
                      open(d);
                    })
                  }
                >
                  Reopen
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    run("Deleting draft", async () => {
                      if (
                        !confirm(
                          "Delete this generation history? Question Bank and Studio copies will stay.",
                        )
                      )
                        return;
                      const d = await api<Draft>("ai/" + r.id);
                      await api("ai/delete", key(d));
                      if (draft?.id === r.id) reset();
                    })
                  }
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
          <div className="tools">
            <button disabled={!page || busy} onClick={() => go(page - 1)}>
              Previous
            </button>
            Page {page + 1}
            <button disabled={!info.more || busy} onClick={() => go(page + 1)}>
              Next
            </button>
          </div>
        </section>
      ) : (
        <>
          {!draft ? (
            <fieldset disabled={busy}>
              <legend>Build a quiz</legend>
              <div className="fields">
                <Field
                  label="Quiz title"
                  value={config.title}
                  limit={160}
                  set={(title) => patch({ title })}
                />
                <Field
                  label="Subject or topic"
                  limit={100}
                  value={config.subject}
                  set={(subject) => patch({ subject })}
                />
                <Taxon
                  terms={terms.data}
                  value={config.category}
                  set={(category) => patch({ category })}
                />
                {option("Generate from", "method", methods)}
                {option("Questions", "count", counts)}
                {option("Difficulty", "difficulty", [...levels, "Mixed"])}
                {option("Language", "language", languages)}
                {option("Explanation language", "explanationLanguage", [
                  "Same as question",
                  ...languages,
                ])}
                <Field
                  label="Topic"
                  limit={100}
                  value={config.topic ?? ""}
                  set={(topic) => patch({ topic })}
                />
                <Field
                  label="Unit"
                  limit={100}
                  value={config.unit ?? ""}
                  set={(unit) => patch({ unit })}
                />
                <Field
                  label="Subtopics"
                  placeholder="Separate with commas to rotate between subtopics"
                  limit={300}
                  value={config.subtopics ?? ""}
                  set={(subtopics) => patch({ subtopics })}
                />
                {option("Question format", "format", formats)}
                {option("Question style", "style", styles)}
              </div>
            </fieldset>
          ) : (
            <>
              <h2>{draft.settings.title}</h2>
              <p>
                {config.subject} · {config.language} · {draft.status} ·{" "}
                {draft.items.length} / {draft.goal} questions
              </p>
              {draft.busy && (
                <Button
                  onClick={() =>
                    run("Checking", async () =>
                      open(await api("ai/" + draft.id)),
                    )
                  }
                >
                  Check progress
                </Button>
              )}
            </>
          )}
          <fieldset disabled={locked}>
            {config.method === "Document" && (
              <label>
                PDF, DOCX or TXT · 5 MB maximum
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (
                      file &&
                      (!source ||
                        confirm(
                          "Replace the current material with this document?",
                        ))
                    )
                      void run("Reading document in your browser", async () => {
                        const { extract } = await import("./documents");
                        text(await extract(file));
                      });
                  }}
                />
              </label>
            )}
            {config.method !== "Topic" && (
              <>
                <Field
                  area
                  label={
                    config.method === "Document"
                      ? "Extracted text"
                      : config.method
                  }
                  limit={24000}
                  value={source}
                  set={text}
                />
                <small>
                  {source.length} / 24,000 characters · Remove personal details.
                  Re-enter this source after reopening.
                </small>
              </>
            )}
            <Field
              area
              label="Additional instructions (optional)"
              value={instructions}
              set={instruct}
              limit={600}
            />
            <label className="tick">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => accept(e.target.checked)}
              />
              {hosted
                ? "I agree to send my topic, instructions, relevant text excerpts and recent question titles in this draft to Cloudflare Workers AI. I have permission to use this material and have removed personal data."
                : "Use the local model. No external processing."}
            </label>
            <p>
              History stores quiz settings and draft questions. Original files,
              source text and extra instructions are not saved. Generated
              questions may quote your material.
            </p>
          </fieldset>
          <div className="tools">
            {(!draft || draft.items.length < draft.goal) && (
              <Button
                disabled={!canGenerate}
                onClick={() => run("Starting draft", () => generate("fill"))}
              >
                {draft ? "Continue generation" : "Generate questions"}
              </Button>
            )}
            {draft && draft.items.length < 100 && (
              <Button
                variant="outline"
                disabled={!canGenerate}
                onClick={() => run("Adding question", () => generate("add"))}
              >
                Add one question
              </Button>
            )}
            {task.startsWith("Generating") && (
              <button
                onClick={() => {
                  stop.current = true;
                  status("Stopping after this question");
                }}
              >
                Stop after this question
              </button>
            )}
          </div>
          <small>
            One request per question. Invalid responses retry once. Each call
            counts toward your daily limit. AI generation can take a minute or
            more per item.
          </small>
        </>
      )}
      <div role="status">
        {task}
        {task.startsWith("Generating") && draft && (
          <progress
            aria-label="Generation progress"
            value={draft.items.length}
            max={draft.goal}
          />
        )}
      </div>
      {retry.message && <Notice urgent>{retry.message}</Notice>}
      {!history && draft && draft.items.length > 0 && (
        <section>
          <div className="tools">
            <h2>{blind ? "Ready for practice" : "Review questions"}</h2>
            <button disabled={locked} onClick={() => hide(!blind)}>
              {blind
                ? "Show questions and answers"
                : "Hide questions and answers"}
            </button>
          </div>
          <p>
            AI can make mistakes. Verify the facts, answer choices and
            explanations before saving.
          </p>
          {!blind &&
            draft.items.map(({ doc, bank }, i) => (
              <article key={i} className="ai-item">
                {editing === i ? (
                  <QuestionForm
                    initial={doc}
                    terms={terms.data!}
                    cancel={() => {
                      if (confirm("Discard this unsaved edit?"))
                        edit(undefined);
                    }}
                    draft={async (doc) => {
                      const d = await api<Draft>("ai/edit", {
                        ...key(draft),
                        index: i,
                        doc,
                      });
                      show(d);
                      edit(undefined);
                      select((old) => old.filter((n) => n !== i));
                      check(false);
                    }}
                  />
                ) : (
                  <>
                    <label className="tick">
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={selected.includes(i)}
                        onChange={() => choose(i)}
                      />
                      Select question {i + 1} ·{" "}
                      {names[doc.difficulty] ?? doc.difficulty}
                      {bank ? " · In bank" : ""}
                    </label>
                    <Preview q={doc} solution={doc} />
                    <div className="tools">
                      <button disabled={locked} onClick={() => edit(i)}>
                        Edit
                      </button>
                      <button
                        disabled={!canGenerate}
                        onClick={() =>
                          run("Replacing question", () =>
                            generate("replace", i),
                          )
                        }
                      >
                        Regenerate
                      </button>
                      <button
                        disabled={locked}
                        onClick={() =>
                          run("Removing question", async () => {
                            if (confirm("Remove this draft question?")) {
                              show(
                                await api("ai/edit", {
                                  ...key(draft),
                                  index: i,
                                }),
                              );
                              select([]);
                              check(false);
                            }
                          })
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          <div className="ai-save">
            <div className="tools">
              <Button
                disabled={locked}
                onClick={() =>
                  navigate("/practice/new", {
                    state: {
                      config: {
                        title: config.title,
                        subject: config.subject,
                        topic: config.topic ?? "",
                        unit: config.unit ?? "",
                        subtopics: config.subtopics ?? "",
                      },
                      source: {
                        kind: "AI",
                        ...key(draft),
                        selected: selected.length
                          ? selected
                          : draft.items.map((_, i) => i),
                      },
                    },
                  })
                }
              >
                Start Practice
              </Button>
              {!blind && (
                <Button
                  variant="outline"
                  disabled={locked || !reviewed || !selected.length}
                  onClick={() =>
                    navigate("/arena/creator", {
                      state: {
                        source: { kind: "AI", ...key(draft), selected },
                      },
                    })
                  }
                >
                  Play as game
                </Button>
              )}
              <span>
                {selected.length || draft.items.length} questions · Private
                session
              </span>
            </div>
            <small>
              Practice uses selected items or the entire draft. No publication
              required. Hosted quizzes support up to 50 questions.
            </small>
            <label className="tick">
              <input
                type="checkbox"
                disabled={locked || !selected.length}
                checked={reviewed}
                onChange={(e) => check(e.target.checked)}
              />
              I reviewed the {selected.length} selected questions and answers
            </label>
            <div className="tools">
              <Button
                variant="outline"
                disabled={!reviewed || locked}
                onClick={() => save(false)}
              >
                Save to Question Bank
              </Button>
              <Button
                disabled={!reviewed || locked || selected.length > 50}
                onClick={() => save(true)}
              >
                Create private quiz
              </Button>
            </div>
            <p>
              Creating a quiz also saves the selected questions to your bank.
              Set timing, negative marking, integrity and publication in Quiz
              Studio.
            </p>
            {draft.quiz && (
              <Link to={"/create/" + draft.quiz}>Open saved quiz</Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
