import {
  Sparkles,
  LibraryBig,
  Files,
  PenLine,
  Plus,
  ArrowUpRight,
  Target,
  History as Recent,
  Timer,
  ListChecks,
  SlidersHorizontal,
} from "lucide-react";
import { StudioHeading } from "../studio/Workspace";
import { duration } from "@/lib/duration";
import {
  studyGroups,
  studyTopics,
} from "../../../../packages/validation/curriculum";
import { subjects } from "./subjects";
import { ContentLanguage } from "@/components/ContentLanguage";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { api, isAdmin, linkSecret, useSession } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { Field, Run, Select, termName } from "../studio/Controls";
import { QuestionForm } from "../studio/Question";
import {
  blankQuestion,
  call,
  type Question,
  type Quiz,
  type Term,
} from "../studio/shared";
import {
  defaults,
  summaryText,
  type Config,
  type History,
  type Session,
  type Source,
  type Shared,
} from "../../../../packages/validation/practice";
import { Sitting } from "./Sitting";
import { Results } from "./Results";
import "../studio/studio.css";
import "../exam/exam.css";
import "./practice.css";
export default function Practice() {
  const user = useSession(),
    { pathname, key } = useLocation(),
    { id } = useParams();
  if (user.isPending) return <Loading />;
  if (pathname === "/practice/shared") return <SharedScore />;
  if (!user.data)
    return (
      <section className="wrap page studio practice-invite">
        <h1>Practice Studio</h1>
        <p>
          Work at your pace with instant feedback or take a private mock test.
        </p>
        <Button asChild>
          <Link to="/login">Sign in to practise</Link>
        </Button>
      </section>
    );
  if (isAdmin(user.data) && !user.data.mfa)
    return <Navigate to="/dashboard" replace />;
  const k = user.data.id + key;
  return id ? (
    <Attempt key={k} id={id} />
  ) : (
    <div className="maker-page">
      <section key={k} className="wrap studio practice maker practice-desk">
        <nav aria-label="Practice tools" className="tools practice-nav">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/practice">Practice history</Link>
          <Link to="/ai-studio">AI Studio</Link>
        </nav>
        {pathname === "/practice/new" ? (
          <Setup />
        ) : (
          <Dashboard uid={user.data.id} />
        )}
      </section>
    </div>
  );
}
function SharedScore() {
  useEffect(() => {
    // Opening a second fragment on this page can be a same-document navigation.
    const check = () => {
      if (location.hash) location.reload();
    };
    window.addEventListener("hashchange", check);
    check();
    return () => window.removeEventListener("hashchange", check);
  }, []);
  const result = useQuery({
    queryKey: ["public-score", location.href.split("#")[0]],
    queryFn: () => api<Shared>("practice/public", { token: linkSecret() }),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
  return (
    <section className="wrap page studio">
      <h1>Shared practice result</h1>
      <p>
        {result.error
          ? "This link is invalid or revoked."
          : result.data
            ? summaryText(result.data)
            : "Checking link…"}
      </p>
    </section>
  );
}
function Attempt({ id }: { id: string }) {
  const [v, show] = useState<Session>();
  const q = useQuery({
    queryKey: ["practice-session", id, useLocation().key],
    queryFn: () => api<Session>("practice/" + id),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const data = v ?? q.data;
  if (!data)
    return q.error ? (
      <section className="wrap page studio">
        <h1>Practice unavailable</h1>
        <Link to="/practice">Practice history</Link>
      </section>
    ) : (
      <Loading />
    );
  return data.summary ? <Results v={data} /> : <Sitting v={data} show={show} />;
}
function Dashboard({ uid }: { uid: string }) {
  const [page, set] = useState(0);
  const q = useQuery({
    queryKey: ["practice", uid, page],
    queryFn: () => api<History>("practice?page=" + page),
    gcTime: 0,
    staleTime: 0,
  });
  const h = q.data;
  if (!h)
    return q.error ? (
      <Notice urgent>
        {q.error.message}{" "}
        <button onClick={() => void q.refetch()}>Retry</button>
      </Notice>
    ) : (
      <Loading />
    );
  const trend = h.rows.filter((r) => r.summary).reverse();
  return (
    <>
      <StudioHeading
        icon={Target}
        title="Practice Studio"
        hint="Learn with feedback or take a private mock test."
      >
        <Button asChild>
          <Link to="/practice/new">
            <Plus />
            New session
          </Link>
        </Button>
      </StudioHeading>
      <div className="metrics">
        {[
          [h.total, "Questions practised"],
          [h.total ? h.accuracy + "%" : "—", "Average accuracy"],
          [h.bookmarks, "Bookmarks in results"],
        ].map(([n, l]) => (
          <div key={l}>
            <strong>{n}</strong>
            {l}
          </div>
        ))}
      </div>
      <h2>Choose a starting point</h2>
      <div className="practice-sources">
        {(
          [
            [
              "Generate with AI",
              "Turn a topic, notes or a document into questions.",
              Sparkles,
              "AI",
            ],
            [
              "From question bank",
              "Pick questions from your saved collection.",
              LibraryBig,
              "Bank",
            ],
            [
              "My quizzes",
              "Practise with an existing quiz, including drafts.",
              Files,
              "Quiz",
            ],
            [
              "Write questions",
              "Build a session one question at a time.",
              PenLine,
              "Manual",
            ],
          ] as const
        ).map(([label, hint, Icon, kind]) => (
          <Link
            key={kind}
            aria-label={label}
            to={kind === "AI" ? "/ai-studio" : "/practice/new"}
            state={kind === "AI" ? { preset: {} } : { kind }}
          >
            <Icon />
            <strong>{label}</strong>
            <span>{hint}</span>
            <ArrowUpRight />
          </Link>
        ))}
      </div>
      {trend.length === 1 && (
        <div className="single-session">
          <Target size={19} />
          <strong>{trend[0]!.summary!.accuracy}% accuracy</strong>
          <span>
            {trend[0]!.settings.title} · {duration(trend[0]!.summary!.elapsed)}
          </span>
          <Link to={"/practice/session/" + trend[0]!.id}>Review session</Link>
        </div>
      )}
      {trend.length > 1 && (
        <>
          <h2>Accuracy trend</h2>
          <small>Completed sessions on this page · oldest first</small>
          <div className="accuracy-plot">
            <div aria-hidden="true">
              <span>100%</span>
              <span>50%</span>
              <span>0%</span>
            </div>
            <div>
              {trend.map((r, i) => (
                <Link
                  key={r.id}
                  title={r.settings.title}
                  to={"/practice/session/" + r.id}
                  aria-label={
                    "Session " +
                    (i + 1) +
                    ", " +
                    r.settings.title +
                    ", " +
                    r.summary!.accuracy +
                    "% accuracy"
                  }
                >
                  <i
                    style={{ height: Math.max(2, r.summary!.accuracy) + "px" }}
                  >
                    <b>{r.summary!.accuracy}%</b>
                  </i>
                  <span>{r.settings.title}</span>
                  <small>
                    {new Date(r.updated).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </small>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
      {!!h.weak.length && (
        <>
          <h2>Weak topics</h2>
          <div className="tools">
            {h.weak.map((t) => (
              <Link
                key={t.name}
                to="/ai-studio"
                state={{
                  preset: {
                    title: "Review · " + t.name.slice(0, 100),
                    subject: t.name.slice(0, 100),
                    topic: t.name.slice(0, 100),
                  },
                }}
              >
                {t.name} · {t.correct}/{t.total}
              </Link>
            ))}
          </div>
        </>
      )}
      <div className="session-log">
        <h2>
          <Recent size={20} />
          Session history
        </h2>
        {!h.rows.length && (
          <div className="blank-shelf">
            <Recent />
            <h3>No sessions yet</h3>
            <p>Start a session to see saved progress and reports here.</p>
            <Link to="/practice/new">Start practising</Link>
          </div>
        )}
        {h.rows.map((r) => (
          <article key={r.id} className="session-entry">
            <div>
              <small>
                {new Date(r.updated).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                · {r.settings.mode} · {r.size}{" "}
                {r.size === 1 ? "question" : "questions"}
              </small>
              <h3>{r.settings.title}</h3>
            </div>
            {r.summary ? (
              <p>
                {r.summary.score} / {r.summary.total} marks ·{" "}
                {r.summary.accuracy}% accuracy{" "}
                <span>
                  <Timer size={15} />
                  {duration(r.summary.elapsed)}
                </span>
              </p>
            ) : (
              <p>{r.paused ? "Paused" : "In progress"}</p>
            )}
            <div className="tools">
              <Link to={"/practice/session/" + r.id}>
                {r.summary ? "View result" : "Resume"}
              </Link>
              {!!r.summary?.bookmarks && (
                <Link
                  to={"/practice/session/" + r.id}
                  state={{ filter: "Bookmarked" }}
                >
                  Bookmarked questions ({r.summary.bookmarks})
                </Link>
              )}
            </div>
          </article>
        ))}
        <div className="tools">
          <button disabled={!page} onClick={() => set(page - 1)}>
            Previous
          </button>
          Page {page + 1}
          <button disabled={!h.more} onClick={() => set(page + 1)}>
            Next
          </button>
        </div>
      </div>
    </>
  );
}
function Setup() {
  const nav = useNavigate(),
    route = useLocation().state;
  const [cfg, set] = useState<Config>({ ...defaults, ...route?.config });
  const [kind, choose] = useState<string>(
    route?.source?.kind ?? route?.kind ?? "AI",
  );
  const [bank, pick] = useState<string[]>([]),
    [quiz, select] = useState(""),
    [manual, add] = useState<Question[]>([]),
    [editor, edit] = useState<number>();
  const [page, go] = useState(1),
    [search, find] = useState("");
  const [id] = useState(() => crypto.randomUUID());
  const patch = (v: Partial<Config>) => set((old) => ({ ...old, ...v }));
  const terms = useQuery({
    queryKey: ["terms"],
    queryFn: () => call<Term[]>("terms"),
  });
  const [category, filterCategory] = useState("0"),
    [level, filterLevel] = useState<string>(route?.level ?? ""),
    [language, setLanguage] = useState(""),
    [topicFilter, setTopicFilter] = useState(""),
    [subjectFilter, setSubjectFilter] = useState<string>(
      route?.subjectFilter ?? "",
    ),
    [draw, setDraw] = useState("10");
  const filters =
    "&category=" +
    category +
    "&level=" +
    level +
    "&language=" +
    language +
    "&subject=" +
    encodeURIComponent(subjectFilter) +
    "&topic=" +
    encodeURIComponent(topicFilter);
  const resetSelection = () => {
    pick([]);
    go(1);
  };
  const works = useQuery({
    queryKey: [
      "practice-material",
      kind,
      page,
      search,
      filters,
      useLocation().key,
    ],
    enabled: kind === "Quiz" || kind === "Bank" || kind === "Official",
    gcTime: 0,
    queryFn: () =>
      kind === "Official"
        ? api<{ rows: { id: string; doc: Question }[]; more: boolean }>(
            "official?page=" +
              page +
              "&q=" +
              encodeURIComponent(search) +
              filters,
          )
        : call<{ rows: { id: string; doc: Question | Quiz }[]; more: boolean }>(
            "works?kind=" +
              (kind === "Quiz" ? "quiz" : "question") +
              "&page=" +
              page +
              "&q=" +
              encodeURIComponent(search),
          ),
  });
  const source: Source =
    kind === "Bank" || kind === "Official"
      ? { kind, ids: bank }
      : kind === "Quiz"
        ? { kind, id: quiz }
        : kind === "Manual"
          ? { kind, items: manual }
          : route?.source;
  const changeSource = (value: string) => {
    pick([]);
    choose(value);
    go(1);
    find("");
  };
  const number = (
    name: string,
    key: "marks" | "penalty" | "pass" | "minutes",
  ) => (
    <label>
      {name}
      <input
        className="field"
        type="number"
        min={key === "marks" ? 0.001 : 0}
        step={key === "minutes" ? 1 : "any"}
        value={cfg[key] ?? ""}
        onChange={(e) =>
          patch({
            [key]:
              key === "pass" && !e.target.value ? null : Number(e.target.value),
          })
        }
      />
    </label>
  );
  const tick = (
    key: "instant" | "forward" | "shuffle" | "mix",
    name: string,
  ) => (
    <label className="tick">
      <input
        type="checkbox"
        checked={cfg[key]}
        onChange={() => patch({ [key]: !cfg[key] })}
      />
      {name}
    </label>
  );
  return (
    <>
      <StudioHeading
        icon={ListChecks}
        title="New practice session"
        hint="Choose your questions, then set the rules for this session."
      >
        <Link to="/practice">View history</Link>
      </StudioHeading>
      <div className="practice-layout">
        <section className="practice-panel">
          <h2>
            <LibraryBig size={20} />
            Questions
          </h2>
          {!route?.source && (
            <Select
              label="Question source"
              options={["AI", "Bank", "Official", "Quiz", "Manual"]}
              value={kind}
              set={changeSource}
            />
          )}
          {kind === "AI" && !source ? (
            <>
              <p>
                Generate from a topic, notes, syllabus, PDF, DOCX or TXT.
                Answers stay hidden until you choose to review.
              </p>
              <Button asChild>
                <Link to="/ai-studio" state={{ preset: {} }}>
                  Generate questions
                </Link>
              </Button>
            </>
          ) : (
            <>
              {source.kind === "AI" && (
                <p>
                  {source.selected.length}{" "}
                  {source.selected.length === 1 ? "question" : "questions"} from
                  your private AI draft.
                </p>
              )}
              {source.kind === "Retry" && (
                <p>
                  {source.filter === "All"
                    ? "Retry the complete session."
                    : "Practice only " +
                      source.filter.toLowerCase() +
                      " questions. Set a new passing threshold if needed."}
                </p>
              )}
              {(kind === "Official" || kind === "Bank" || kind === "Quiz") && (
                <>
                  <Field
                    label={
                      kind === "Official"
                        ? "Search official questions"
                        : "Search my active content"
                    }
                    value={search}
                    set={(s) => {
                      find(s);
                      go(1);
                    }}
                  />
                  {kind === "Official" && (
                    <div className="tools practice-filters">
                      <label style={{ minWidth: 0, maxWidth: "100%" }}>
                        Category or topic
                        <select
                          aria-label="Category or topic"
                          style={{ minWidth: 0, width: "100%" }}
                          value={category}
                          onChange={(e) => {
                            filterCategory(e.target.value);
                            resetSelection();
                          }}
                        >
                          <option value="0">All categories</option>
                          {terms.data
                            ?.filter((t) => !t.retired)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {termName(terms.data, t.id)}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label style={{ minWidth: 0 }}>
                        Study subject
                        <select
                          style={{ maxWidth: "100%" }}
                          value={subjectFilter}
                          onChange={(e) => {
                            if (
                              route?.subjectFilter &&
                              cfg.title ===
                                subjectFilter.slice(0, 52) + " review"
                            )
                              patch({
                                subject: e.target.value,
                                title: e.target.value
                                  ? e.target.value.slice(0, 52) + " review"
                                  : "Personal practice",
                              });
                            setSubjectFilter(e.target.value);
                            setTopicFilter("");
                            resetSelection();
                          }}
                        >
                          <option value="">All subjects</option>
                          {[...studyGroups.keys(), ...subjects].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      {studyTopics.has(subjectFilter) && (
                        <label style={{ minWidth: 0 }}>
                          Study topic
                          <select
                            style={{ maxWidth: "100%" }}
                            value={topicFilter}
                            onChange={(e) => {
                              setTopicFilter(e.target.value);
                              resetSelection();
                            }}
                          >
                            <option value="">All topics</option>
                            {studyTopics.get(subjectFilter)?.map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </label>
                      )}
                      {studyGroups.has(subjectFilter) && (
                        <small>
                          {studyGroups.get(subjectFilter)?.join(" · ")}
                        </small>
                      )}
                      <label>
                        Difficulty
                        <select
                          aria-label="Difficulty"
                          value={level}
                          onChange={(e) => {
                            filterLevel(e.target.value);
                            resetSelection();
                          }}
                        >
                          <option value="">Mixed</option>
                          {["Easy", "Medium", "Hard"].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <ContentLanguage
                        value={language}
                        set={(v) => {
                          setLanguage(v);
                          resetSelection();
                        }}
                      />
                      <label>
                        Questions
                        <select
                          value={draw}
                          onChange={(e) => setDraw(e.target.value)}
                        >
                          {[10, 20, 30, 50, 100].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <Run
                        run={async () => {
                          const r = await api<{ ids: string[] }>(
                            "official?draw=" +
                              draw +
                              filters +
                              "&q=" +
                              encodeURIComponent(search),
                          );
                          pick(r.ids);
                        }}
                      >
                        Choose a fresh set
                      </Run>
                      <small>
                        Replaces your selection. Unseen questions come first.
                      </small>
                    </div>
                  )}
                  {works.isPending && <p role="status">Loading questions…</p>}
                  {works.error && (
                    <Notice urgent>
                      {works.error.message}{" "}
                      <button onClick={() => void works.refetch()}>
                        Retry
                      </button>
                    </Notice>
                  )}
                  {works.data?.rows.map((r) => (
                    <label className="tick" key={r.id}>
                      <input
                        type={kind === "Quiz" ? "radio" : "checkbox"}
                        checked={
                          kind === "Quiz" ? quiz === r.id : bank.includes(r.id)
                        }
                        disabled={
                          "items" in r.doc
                            ? !r.doc.items.length
                            : bank.length >= 100 && !bank.includes(r.id)
                        }
                        onChange={() => {
                          if (kind === "Quiz") {
                            select(r.id);
                            patch({ title: r.doc.title });
                          } else
                            pick(
                              bank.includes(r.id)
                                ? bank.filter((i) => i !== r.id)
                                : [...bank, r.id],
                            );
                        }}
                      />
                      {r.doc.title || "Untitled"} ·{" "}
                      {"items" in r.doc
                        ? r.doc.items.length + " questions"
                        : r.doc.difficulty}
                    </label>
                  ))}
                  {!works.data?.rows.length && !works.isPending && (
                    <p>
                      No matching content.{" "}
                      <Link to="/create">Open Quiz Studio</Link>
                    </p>
                  )}
                  <div className="tools">
                    <button disabled={page === 1} onClick={() => go(page - 1)}>
                      Previous
                    </button>
                    Page {page}
                    <button
                      disabled={!works.data?.more}
                      onClick={() => go(page + 1)}
                    >
                      Next
                    </button>
                    {(kind === "Bank" || kind === "Official") && (
                      <>
                        <strong>{bank.length} / 100 selected</strong>
                        <button
                          disabled={
                            !works.data?.rows.length || bank.length >= 100
                          }
                          onClick={() =>
                            pick(
                              [
                                ...new Set([
                                  ...bank,
                                  ...(works.data?.rows.map((r) => r.id) ?? []),
                                ]),
                              ].slice(0, 100),
                            )
                          }
                        >
                          Select page
                        </button>
                        <button
                          disabled={!bank.length}
                          onClick={() => pick([])}
                        >
                          Clear selection
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
              {kind === "Manual" && (
                <>
                  {manual.map((q, i) => (
                    <div className="tools" key={i}>
                      {q.title}
                      <button
                        disabled={editor !== undefined}
                        onClick={() => edit(i)}
                      >
                        Edit
                      </button>
                      <button
                        disabled={editor !== undefined}
                        onClick={() => add(manual.filter((_, k) => i !== k))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {editor !== undefined && terms.data ? (
                    <QuestionForm
                      terms={terms.data}
                      initial={manual[editor] ?? blankQuestion(1)}
                      cancel={() => edit(undefined)}
                      draft={async (q) => {
                        const next = [...manual];
                        next[editor] = q;
                        add(next);
                        edit(undefined);
                      }}
                    />
                  ) : (
                    <button
                      disabled={!terms.data || manual.length >= 100}
                      onClick={() => edit(manual.length)}
                    >
                      Add question
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </section>
        {!source && (
          <aside className="practice-panel alternatives">
            <h2>
              <ListChecks size={20} />
              Use existing questions
            </h2>
            <p>
              Choose a source to set up learning practice or a timed mock test.
            </p>
            {(
              [
                ["Official", "Official questions", LibraryBig],
                ["Bank", "My question bank", Files],
                ["Quiz", "My quizzes", ListChecks],
                ["Manual", "Write questions", PenLine],
              ] as const
            ).map(([id, title, Icon]) => (
              <button key={id} onClick={() => changeSource(id)}>
                <Icon />
                {title}
                <ArrowUpRight />
              </button>
            ))}
          </aside>
        )}
        {source && (
          <section className="practice-panel">
            <h2>
              <SlidersHorizontal size={20} />
              Session settings
            </h2>
            <p className="mode-note">
              {cfg.mode === "Learning"
                ? "Learning · Check answers as you go or wait until the end."
                : "Mock test · Answers stay hidden until submission. Timers keep running."}
            </p>
            <div className="fields">
              <Field
                label="Session title"
                value={cfg.title}
                limit={160}
                set={(title) => patch({ title })}
              />
              <Select
                label="Mode"
                value={cfg.mode}
                options={["Learning", "Mock test"]}
                set={(mode) =>
                  patch({
                    mode: mode as Config["mode"],
                    instant: mode === "Learning",
                  })
                }
              />
              {(["subject", "topic", "unit", "subtopics"] as const).map((k) => (
                <Field
                  key={k}
                  label={k[0]!.toUpperCase() + k.slice(1)}
                  value={cfg[k]}
                  limit={k === "subtopics" ? 300 : 100}
                  set={(s) => patch({ [k]: s })}
                />
              ))}
              {number("Marks per correct answer", "marks")}
              {number("Deduction per incorrect answer", "penalty")}
              {number("Passing marks (optional)", "pass")}
              {number("Minutes (0 for unlimited)", "minutes")}
            </div>
            <small>
              Session marking overrides individual question marks. Skipped
              questions earn zero.
            </small>
            {cfg.mode === "Learning" ? (
              tick(
                "instant",
                "Instant answer reveal · locks each checked response",
              )
            ) : (
              <p>
                Mock tests reveal answers after submission. Timers continue when
                you leave.
              </p>
            )}
            {tick("shuffle", "Shuffle questions")}
            {tick("mix", "Shuffle options")}
            {tick("forward", "Forward only")}
            <Run
              primary
              disabled={
                editor !== undefined ||
                !cfg.title.trim() ||
                ((kind === "Bank" || kind === "Official") &&
                  (!bank.length || bank.length > 100)) ||
                (kind === "Quiz" && !quiz) ||
                (kind === "Manual" && !manual.length)
              }
              run={async () => {
                if (
                  cfg.marks <= 0 ||
                  cfg.penalty < 0 ||
                  cfg.minutes < 0 ||
                  cfg.minutes > 1440 ||
                  !Number.isInteger(cfg.minutes)
                )
                  throw Error(
                    "Use positive marks, a non-negative deduction and 0–1440 whole minutes.",
                  );
                await api("practice/start", { id, settings: cfg, source });
                nav("/practice/session/" + id, { replace: true });
              }}
            >
              Start Practice
            </Run>
          </section>
        )}{" "}
      </div>
    </>
  );
}
