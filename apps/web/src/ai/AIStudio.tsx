import {
  Sparkles,
  History,
  Plus,
  FileText,
  Languages,
  SlidersHorizontal,
  ChevronDown,
  ListChecks,
  NotebookPen,
  BookOpenCheck,
} from "lucide-react";
import { StudioHeading, StudioLinks } from "../studio/Workspace";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, isAdmin, useSession, useRetry } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { Field, Taxon, termName } from "../studio/Controls";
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

const productionBuild = import.meta.env.VITE_RELEASE === "production";
export default function AIStudio() {
  const user = useSession();
  if (user.isPending) return <Loading />;
  if (!user.data)
    return (
      <section className="wrap page studio">
        <h1>AI Studio</h1>
        <p>
          Create a reviewable quiz from a topic, notes or a document.{" "}
          {productionBuild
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
  const hosted = productionBuild || info?.processing === "cloudflare";
  const [progress, setProgress] = useState<{ done: number; total: number }>();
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
      setProgress(undefined);
      if (
        label !== "Reading document in your browser" &&
        label !== "Opening draft"
      )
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
    const total = mode === "fill" ? d.goal : 1;
    setProgress({ done: mode === "fill" ? d.items.length : 0, total });
    let remainingInBatch = 5 - (d.items.length % 5);
    do {
      status(
        mode !== "fill"
          ? (mode === "add"
              ? "Generating one more question"
              : "Generating a replacement for question " + (index! + 1)) +
              (failures ? " · Retrying invalid output once" : "")
          : "Generating question " +
              (d.items.length + 1) +
              " · Batch " +
              (Math.floor(d.items.length / 5) + 1) +
              " of " +
              Math.ceil(d.goal / 5) +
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
      setProgress({ done: mode === "fill" ? d.items.length : 1, total });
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
  const quota = info ? Math.max(0, info.quota - info.used) : 0;
  const available =
    info?.enabled !== false && info?.capacity !== false && quota > 0;
  const estimate = draft
    ? Math.max(1, draft.goal - draft.items.length)
    : config.count;
  const canGenerate =
    available &&
    !summary.isFetching &&
    !summary.error &&
    !locked &&
    !retry.seconds &&
    consent &&
    !draft?.busy;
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
    <div className="maker-page">
      <div className="wrap studio maker ai">
        <StudioLinks />
        <StudioHeading
          icon={Sparkles}
          title="AI Studio"
          hint="Turn a topic or your own material into a private quiz."
        >
          {" "}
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
            <Plus />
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
            <History />
            {history ? "Back to draft" : "Generation history"}
          </Button>
        </StudioHeading>
        <div className="engine">
          <span data-ready={available && !summary.error}>
            <i />
            {summary.error
              ? "Status unavailable"
              : info.enabled === false
                ? "Generation paused"
                : info.capacity === false
                  ? "Shared daily capacity reached"
                  : !quota
                    ? "Daily limit reached"
                    : hosted
                      ? "Workers AI enabled"
                      : "Local generation enabled"}
          </span>
          <span>
            {summary.error
              ? "Usage unavailable"
              : busy || summary.isFetching
                ? "Updating usage…"
                : quota + " of " + info.quota + " personal requests left"}
          </span>
          <details>
            <summary>Model & privacy</summary>
            <p>
              {info.model} ·{" "}
              {hosted ? "Cloudflare Workers AI" : "Local processing"} · Resets
              at 00:00 UTC. Shared daily capacity also applies. The provider is
              checked when generation starts.
            </p>
            <p>
              History stores settings and generated questions, which may quote
              your material. Files, source text and extra instructions are not
              saved.
            </p>
          </details>
        </div>
        {summary.error && (
          <Notice urgent>
            Couldn’t refresh usage and history.{" "}
            <button
              disabled={summary.isFetching}
              onClick={() => void summary.refetch()}
            >
              Retry
            </button>
          </Notice>
        )}
        {info.global && (
          <p>
            Administrator · All accounts · {info.global.used} /{" "}
            {info.global.limit} requests today
          </p>
        )}
        {history && retry.message && <Notice urgent>{retry.message}</Notice>}
        {history ? (
          <section className="ai-history">
            <h2>Generation history</h2>
            {!info.rows.length && (
              <p className="empty">No drafts on this page.</p>
            )}
            {info.rows.map((r) => (
              <article className="work-row" key={r.id}>
                <div>
                  <small>
                    {new Date(r.updated * 1000).toLocaleString()} · {r.status}
                  </small>
                  <h3>{r.title}</h3>
                  <p>
                    {r.subject} · {r.size} / {r.goal} questions ·{" "}
                    {names[r.difficulty] ?? r.difficulty} · {r.language}
                  </p>
                </div>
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
              <button
                disabled={!info.more || busy}
                onClick={() => go(page + 1)}
              >
                Next
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="ai-columns" data-review={!!draft?.items.length}>
              <div className="configure">
                {!draft ? (
                  <fieldset disabled={busy}>
                    <legend>
                      <NotebookPen />
                      Quiz basics
                    </legend>
                    <div className="fields">
                      {" "}
                      <Field
                        label="Quiz title"
                        placeholder="e.g. Data structures revision"
                        value={config.title}
                        limit={160}
                        set={(title) => patch({ title })}
                      />
                      <Field
                        label="Subject or topic"
                        placeholder="e.g. Stacks and queues"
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
                    </div>
                    <small>
                      {config.method === "Topic"
                        ? "Use a specific subject to keep the questions focused."
                        : config.method === "Document"
                          ? "Text is extracted in this browser. Check it before generating."
                          : config.method === "Custom prompt"
                            ? "Describe the concepts and skills you want to test."
                            : "Paste the passages or units you want to cover."}
                    </small>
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
                            void run(
                              "Reading document in your browser",
                              async () => {
                                const { extract } = await import("./documents");
                                text(await extract(file));
                              },
                            );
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
                        placeholder={
                          config.method === "Syllabus"
                            ? "e.g. Unit 2 — Stacks, queues and their applications"
                            : config.method === "Document"
                              ? "Review extracted text here or paste a passage."
                              : config.method === "Custom prompt"
                                ? "e.g. Ask students to trace a sequence of push and pop operations."
                                : "Paste your notes here, for example a worked stack exercise."
                        }
                        limit={24000}
                        value={source}
                        set={text}
                      />
                      <small>
                        {source.length} / 24,000 characters · Remove personal
                        details. Re-enter this source after reopening.
                      </small>
                    </>
                  )}
                </fieldset>
                {!draft && (
                  <>
                    <fieldset disabled={busy}>
                      <legend>
                        <ListChecks />
                        Question settings
                      </legend>
                      <div className="fields">
                        {option("Questions", "count", counts)}
                        {option("Difficulty", "difficulty", [
                          ...levels,
                          "Mixed",
                        ])}
                        {option("Question format", "format", formats)}
                        {option("Question style", "style", styles)}
                      </div>
                    </fieldset>
                    <fieldset disabled={busy}>
                      <legend>
                        <Languages />
                        Languages
                      </legend>
                      <div className="fields">
                        {" "}
                        {option("Language", "language", languages)}
                        {option("Explanation language", "explanationLanguage", [
                          "Same as question",
                          ...languages,
                        ])}
                      </div>
                    </fieldset>
                  </>
                )}
                <details className="advanced">
                  <summary>
                    <SlidersHorizontal />
                    Advanced settings <ChevronDown />
                  </summary>
                  <fieldset disabled={locked}>
                    {!draft && (
                      <div className="fields">
                        {" "}
                        <Field
                          label="Topic"
                          placeholder="e.g. Stack operations"
                          limit={100}
                          value={config.topic ?? ""}
                          set={(topic) => patch({ topic })}
                        />
                        <Field
                          label="Unit"
                          placeholder="e.g. Unit 2 · Linear structures"
                          limit={100}
                          value={config.unit ?? ""}
                          set={(unit) => patch({ unit })}
                        />
                        <Field
                          label="Subtopics"
                          placeholder="e.g. Push, pop, overflow"
                          limit={300}
                          value={config.subtopics ?? ""}
                          set={(subtopics) => patch({ subtopics })}
                        />
                      </div>
                    )}{" "}
                    <Field
                      area
                      label="Additional instructions (optional)"
                      placeholder="e.g. Use short code examples and explain each step."
                      value={instructions}
                      set={instruct}
                      limit={600}
                    />
                  </fieldset>
                </details>
                <fieldset disabled={locked} className="permission">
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
                  <small>
                    Settings and questions stay in history. Check the model and
                    privacy details above.
                  </small>
                </fieldset>
                <div className="tools">
                  {(!draft || draft.items.length < draft.goal) && (
                    <Button
                      disabled={!canGenerate}
                      onClick={() =>
                        run("Starting draft", () => generate("fill"))
                      }
                    >
                      <Sparkles />
                      {draft ? "Continue generation" : "Generate questions"}
                    </Button>
                  )}
                  {draft && draft.items.length < 100 && (
                    <Button
                      variant="outline"
                      disabled={!canGenerate}
                      onClick={() =>
                        run("Adding question", () => generate("add"))
                      }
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
                  {draft && draft.items.length >= draft.goal
                    ? "Adding or replacing one item"
                    : estimate +
                      (estimate === 1 ? " question" : " questions")}{" "}
                  · {estimate} request{estimate === 1 ? "" : "s"} before
                  retries. Invalid output retries once and uses another request.
                  Allow a minute or more per item.
                </small>
                {estimate > quota && available && (
                  <Notice>
                    There may only be enough quota for a partial draft. Continue
                    after the daily reset.
                  </Notice>
                )}
              </div>
              <div className="ai-output">
                <div role="status">
                  {task}
                  {progress && (
                    <>
                      <small>
                        {progress.done} of {progress.total} completed ·{" "}
                        {progress.total - progress.done} remaining
                      </small>
                      <progress
                        aria-label="Generation progress"
                        value={progress.done}
                        max={progress.total}
                      />
                    </>
                  )}
                </div>
                {retry.message && <Notice urgent>{retry.message}</Notice>}
                {!draft?.items.length && (
                  <section className="ai-plan">
                    <div className="plan-head">
                      <FileText />
                      <h2>{busy ? "Generation progress" : "Quiz preview"}</h2>
                    </div>
                    <div className="plan-sheet">
                      <small>{config.subject || "Subject not set"}</small>
                      <h3>{config.title || "Untitled quiz"}</h3>
                      <div className="plan-facts">
                        <span>{config.count} questions</span>
                        <span>
                          {names[config.difficulty] ?? config.difficulty}
                        </span>
                        <span>{config.language}</span>
                      </div>
                      <dl>
                        {[
                          ["Category", termName(terms.data, config.category)],
                          ["Source", config.method],
                          ...[
                            ["Topic", config.topic],
                            ["Unit", config.unit],
                            ["Subtopics", config.subtopics],
                          ].filter(([, v]) => v?.trim()),
                          ["Format", names[config.format] ?? config.format],
                          ["Style", config.style],
                          [
                            "Explanations",
                            config.explanationLanguage &&
                            config.explanationLanguage !== "Same as question"
                              ? config.explanationLanguage
                              : config.language,
                          ],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <p>
                      <BookOpenCheck />{" "}
                      {blind
                        ? "Answers will stay hidden for self-practice."
                        : "Review each generated answer here before saving it to your bank."}
                    </p>
                  </section>
                )}
                {draft && draft.items.length > 0 && (
                  <section className="ai-review">
                    <div className="tools">
                      <h2>
                        {blind ? "Ready for practice" : "Review questions"}
                      </h2>
                      <button disabled={locked} onClick={() => hide(!blind)}>
                        {blind
                          ? "Show questions and answers"
                          : "Hide questions and answers"}
                      </button>
                    </div>
                    <p>
                      <strong>
                        {draft.items.length} saved · {selected.length} selected
                      </strong>
                      <br /> Verify the facts, answer choices and explanations
                      before saving.
                    </p>
                    {!blind &&
                      draft.items.map(({ doc, bank }, i) => (
                        <article
                          key={i}
                          className="ai-item"
                          data-selected={selected.includes(i) || undefined}
                        >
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
                                <button
                                  disabled={locked}
                                  onClick={() => edit(i)}
                                >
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
                                      if (
                                        confirm("Remove this draft question?")
                                      ) {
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
                                  source: {
                                    kind: "AI",
                                    ...key(draft),
                                    selected,
                                  },
                                },
                              })
                            }
                          >
                            Play as game
                          </Button>
                        )}
                        <span>
                          {selected.length || draft.items.length} questions ·
                          Private session
                        </span>
                      </div>
                      <small>
                        Practice uses selected items or the entire draft. No
                        publication required. Hosted quizzes support up to 50
                        questions.
                      </small>
                      <label className="tick">
                        <input
                          type="checkbox"
                          disabled={locked || !selected.length}
                          checked={reviewed}
                          onChange={(e) => check(e.target.checked)}
                        />
                        I reviewed the {selected.length} selected questions and
                        answers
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
                        Creating a quiz also saves the selected questions to
                        your bank. Set timing, negative marking, integrity and
                        publication in Quiz Studio.
                      </p>
                      {draft.quiz && (
                        <Link to={"/create/" + draft.quiz}>
                          Open saved quiz
                        </Link>
                      )}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </>
        )}{" "}
      </div>
    </div>
  );
}
