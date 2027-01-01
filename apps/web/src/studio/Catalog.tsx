import { ContentLanguage } from "@/components/ContentLanguage";
import { linkSecret, forgetSecret } from "@/lib/session";
import { Disclosure, useConsent } from "@/components/Integrity";
import { useEffect, useState } from "react";
import { api, client } from "@/lib/session";
import type { View } from "../../../../packages/validation/exam";
import { Link, useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useSession, useRetry, RateLimited } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Action } from "@/components/Action";
import { call, type Question, type Quiz, type Term } from "./shared";
import { Preview } from "./Question";
import { Field, Pages, Select, Run, Taxon, termName } from "./Controls";
type PublicQuiz = Partial<
  Pick<
    Quiz,
    | "description"
    | "instructions"
    | "duration"
    | "attempts"
    | "integrity"
    | "timer"
    | "penalty"
    | "pass"
    | "forward"
    | "feedback"
    | "closes"
    | "image"
    | "alt"
  >
> & {
  latest?: { id: string; ordinal: number; finished: number | null };
  title: string;
  questions: Parameters<typeof Preview>[0]["q"][];
};
export function Shared() {
  const consent = useConsent();
  const { id } = useParams(),
    user = useSession();
  const navigate = useNavigate();
  const [token] = useState(linkSecret);
  useEffect(() => {
    forgetSecret();
    // Reopening the full link on its scrubbed URL is a same-document
    // navigation. Consume the new fragment via the normal startup path.
    const reopen = () => {
      if (/^#[a-f0-9]{64}$/.test(window.location.hash))
        window.location.reload();
    };
    window.addEventListener("hashchange", reopen);
    return () => window.removeEventListener("hashchange", reopen);
  }, []);
  const result = useQuery({
    queryKey: ["shared", id, user.data?.id],
    queryFn: () => call<PublicQuiz>("open", { release: id, token }),
    enabled: !user.isPending,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: (query) => query.state.status === "success",
  });
  const { seconds, message } = useRetry(result.error);
  const d = result.data;
  return (
    <div className="wrap page studio instruction-page">
      <Link to="/tests" className="back-tests">
        ← Explore Tests
      </Link>
      <h1>{d?.title || "Shared preview"}</h1>
      {result.isPending ? (
        <Loading />
      ) : result.error || !d ? (
        <>
          <Notice urgent>
            {result.error instanceof RateLimited
              ? message
              : "This release is unavailable. Check the link, schedule and account access."}
          </Notice>
          {result.error instanceof RateLimited && (
            <button
              disabled={seconds > 0}
              onClick={() => void result.refetch()}
            >
              Retry preview
            </button>
          )}
          {!user.data && (
            <Link to="/login">Sign in and reopen your invitation</Link>
          )}
        </>
      ) : (
        <>
          {d.image && <img alt={d.alt} src={d.image} />}
          <p>{d.description}</p>
          {d.duration && (
            <section className="prompt">
              <h2>Test instructions</h2>
              <p style={{ whiteSpace: "pre-wrap" }}>{d.instructions}</p>
              <div className="exam-facts">
                {[
                  [d.questions.length, "Questions"],
                  [d.duration, "Minutes"],
                  [d.attempts, "Attempts allowed"],
                  [d.pass, "Pass mark"],
                ].map(([n, label]) => (
                  <div key={label}>
                    <strong>{n}</strong>
                    {label}
                  </div>
                ))}
              </div>
              <p>
                {Number(
                  d.questions.reduce((n, q) => n + q.marks, 0).toFixed(8),
                )}{" "}
                marks · Pass at {d.pass} · {d.penalty ? "−" + d.penalty : "0"}{" "}
                per incorrect answer · 0 for blanks
              </p>
              <p>
                {d.forward
                  ? "Forward only. You cannot return after leaving a question."
                  : "Revisit unlocked questions before submitting."}{" "}
                {d.timer
                  ? d.timer + " seconds per question. Expired questions lock."
                  : ""}
              </p>
              <p>
                Time continues if you disconnect. Saved answers submit
                automatically when time runs out.{" "}
                {d.closes
                  ? "Closes " + new Date(d.closes * 1000).toLocaleString() + "."
                  : ""}
              </p>
              <p>
                {d.feedback === "manual"
                  ? "Results require creator release."
                  : d.feedback === "instant"
                    ? "Lock a response as you go. Answers appear after submission."
                    : "Results appear after submission."}
              </p>
              {d.integrity?.enabled && (
                <Disclosure
                  p={d.integrity}
                  checked={consent.checked}
                  onChange={consent.set}
                />
              )}
              <div className="tools">
                {!user.data ? (
                  <Link
                    to="/login"
                    state={token ? undefined : { publicTest: id }}
                  >
                    {token
                      ? "Sign in and reopen this link to start"
                      : "Sign in to start"}
                  </Link>
                ) : d.latest && !d.latest.finished ? (
                  <Link className="btn primary" to={"/exam/" + d.latest.id}>
                    Resume test
                  </Link>
                ) : (d.latest?.ordinal ?? 0) >= d.attempts! ? (
                  <strong>Attempt limit reached</strong>
                ) : (
                  <Run
                    primary
                    disabled={d.integrity?.enabled && !consent.checked}
                    run={async () => {
                      await consent.accept(d.integrity);
                      const v = await api<View>("exams/start", {
                        accepted: d.integrity?.enabled ? id : undefined,
                        release: id,
                        token,
                        ordinal: (d.latest?.ordinal ?? 0) + 1,
                      });
                      client.setQueryData(
                        ["exam", user.data!.id, v.state.id],
                        v,
                      );
                      navigate("/exam/" + v.state.id);
                    }}
                  >
                    Start Test
                  </Run>
                )}
                {d.latest?.finished ? (
                  <Link to={"/exam/" + d.latest.id}>View last attempt</Link>
                ) : null}
                {user.data && <Link to="/history">Examination history</Link>}
              </div>
            </section>
          )}
          {d.questions.slice(0, 1).map((q, i) => (
            <div key={i}>
              {!d.duration && <Preview q={q} />}
              {user.data ? (
                <details>
                  <summary>Report a question</summary>
                  <Action
                    label="Send report"
                    run={async (f) => {
                      await call("report", {
                        release: id,
                        token,
                        item: Number(f.get("item") ?? 0),
                        reason: f.get("topic") + " · " + f.get("reason"),
                      });
                      return "Report submitted.";
                    }}
                  >
                    {d.duration && (
                      <label>
                        Published question number
                        <select name="item" className="field">
                          {d.questions.map((_, j) => (
                            <option key={j} value={j}>
                              {j + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label>
                      Concern
                      <select name="topic" className="field">
                        <option>Incorrect answer</option>
                        <option>Inappropriate content</option>
                        <option>Copyright</option>
                        <option>Other</option>
                      </select>
                    </label>
                    <label>
                      What needs correcting?
                      <textarea
                        className="field"
                        required
                        name="reason"
                        minLength={4}
                        maxLength={460}
                      />
                    </label>
                  </Action>
                </details>
              ) : (
                !d.duration && (
                  <Link to="/login">Sign in to report a question</Link>
                )
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
type Listing = {
  minutes?: number;
  questions?: number;
  penalty?: number;
  language?: string;
  id: string;
  kind: string;
  title: string;
  difficulty: string;
  state: string;
  reported: number;
  saved: number;
  official: number;
  version: number;
};
type Review = {
  owner: string;
  state: string;
  reports: { item: number; reason: string; id: string }[];
  questions: (Question | null)[];
  quiz: Quiz | null;
};
export function ReviewPanel({
  id,
  refresh,
}: {
  id: string;
  refresh: () => void;
}) {
  const r = useQuery({
    queryKey: ["review", id],
    queryFn: () => call<Review>("review/" + id),
    gcTime: 0,
    staleTime: 0,
  });
  const [reason, set] = useState("");
  const [official, designate] = useState(false);
  const u = useSession();
  if (r.isPending) return <Loading />;
  if (!r.data || r.error) return <Notice urgent>Review unavailable.</Notice>;
  const d = r.data;
  return (
    <div className="sheet-edit">
      {d.quiz && (
        <>
          <p>{d.quiz.description}</p>
          <p>{d.quiz.instructions}</p>
          {d.quiz.image && <img src={d.quiz.image} alt={d.quiz.alt} />}
        </>
      )}
      {d.reports.map((p) => (
        <p key={p.id}>
          Question {p.item + 1} · {p.reason}
        </p>
      ))}
      {d.questions.map((q, i) => q && <Preview key={i} q={q} solution={q} />)}
      {u.data?.id === d.owner ? (
        <p>Another moderator must review your content.</p>
      ) : (
        <>
          <Field
            area
            label="Decision reason or correction instructions"
            value={reason}
            limit={500}
            set={set}
          />
          {d.state === "pending" && (
            <label className="tick">
              <input
                type="checkbox"
                checked={official}
                onChange={(e) => designate(e.target.checked)}
              />
              Official publication · I verified distribution rights, sources and
              solutions.
            </label>
          )}
          <div className="tools">
            {[
              ...(d.state === "pending" ? ["approve"] : []),
              ...(["pending", "live"].includes(d.state) ? ["return"] : []),
              ...(d.reports.length ? ["dismiss"] : []),
            ].map((decision) => (
              <Run
                key={decision}
                run={async () => {
                  if (reason.trim().length < 4)
                    throw Error("Provide a reason.");
                  if (!confirm("Confirm this moderation decision?")) return;
                  await call("review", {
                    release: id,
                    decision,
                    official: decision === "approve" && official,
                    reason,
                    confirm: true,
                  });
                  refresh();
                }}
              >
                {decision === "return"
                  ? "Return for correction"
                  : decision === "approve"
                    ? "Approve publication"
                    : "Dismiss reports"}
              </Run>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function Catalog({ review = false }: { review?: boolean }) {
  const user = useSession().data;
  const terms = useQuery({
    queryKey: ["terms"],
    queryFn: () => call<Term[]>("terms"),
  });
  const [category, choose] = useState(0),
    [language, setLanguage] = useState(""),
    [level, rate] = useState("All levels"),
    [collection, browse] = useState("All publications");
  const [q, search] = useState(""),
    [kind, filter] = useState("All formats"),
    [state, status] = useState("All states"),
    [page, set] = useState(1),
    [selected, view] = useState("");
  const [term, settle] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => settle(q), 300);
    return () => clearTimeout(timer);
  }, [q]);
  const args = new URLSearchParams({
    collection,
    category: String(category),
    language,
    level: level === "All levels" ? "" : level,
    q: term,
    kind: kind.startsWith("All") ? "" : kind,
    state: state.startsWith("All") ? "" : state,
    page: String(page),
    review: review ? "1" : "0",
  });
  const result = useQuery({
    queryKey: ["catalog", user?.id, args.toString()],
    enabled: user !== undefined && term === q,
    queryFn: () => call<{ rows: Listing[]; more: boolean }>("catalog?" + args),
    staleTime: 0,
  });
  return (
    <>
      <div className="filters">
        <Field
          label="Search publications"
          value={q}
          set={(v) => {
            search(v);
            set(1);
          }}
        />
        <Select
          label="Content"
          options={["All formats", "question", "quiz"]}
          value={kind}
          set={(v) => {
            filter(v);
            set(1);
          }}
        />
        <Taxon
          all
          terms={terms.data ?? []}
          value={category}
          set={(v) => {
            choose(v);
            set(1);
          }}
        />
        {!review && collection !== "Community" && (
          <ContentLanguage
            value={language}
            set={(v) => {
              setLanguage(v);
              set(1);
            }}
          />
        )}
        <Select
          label="Difficulty"
          value={level}
          options={["All levels", "Easy", "Medium", "Hard"]}
          set={(v) => {
            rate(v);
            set(1);
          }}
        />
        {!review && (
          <Select
            label="Collection"
            value={collection}
            options={[
              "All publications",
              "Official",
              "Community",
              ...(user ? ["Saved"] : []),
            ]}
            set={(v) => {
              browse(v);
              if (v === "Community") setLanguage("");
              set(1);
            }}
          />
        )}
        {review && (
          <Select
            label="Review status"
            options={[
              "All states",
              "pending",
              "live",
              "reported",
              "returned",
              "withdrawn",
            ]}
            value={state}
            set={(v) => {
              status(v);
              set(1);
            }}
          />
        )}
      </div>
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <Notice urgent>{result.error.message}</Notice>
      ) : (
        <>
          {!result.data.rows.length && (
            <p className="empty">No matching publications.</p>
          )}
          {result.data.rows.map((r) => (
            <article key={r.id} className="work-row">
              <small>
                {r.official === 1 ? "Official · " : ""}
                {r.kind} · {r.difficulty}{" "}
                {review &&
                  " · v" +
                    r.version +
                    " · " +
                    r.state +
                    " · " +
                    r.reported +
                    " open reports"}
              </small>
              <h3>{r.title}</h3>
              {!review && r.kind === "quiz" && r.minutes && (
                <p className="publication-info">
                  {r.questions} questions · {r.minutes} min{" "}
                  {r.language &&
                    " · " +
                      ({ en: "English", hi: "Hindi", roman: "Roman Hindi" }[
                        r.language
                      ] ?? r.language)}
                  {r.penalty != null &&
                    " · " +
                      (r.penalty
                        ? "−" + r.penalty + " / incorrect"
                        : "No negative marks")}
                </p>
              )}
              {review ? (
                <>
                  <button onClick={() => view(selected === r.id ? "" : r.id)}>
                    {selected === r.id ? "Close review" : "Review content"}
                  </button>
                  {selected === r.id && (
                    <ReviewPanel
                      id={r.id}
                      refresh={() => {
                        view("");
                        void result.refetch();
                      }}
                    />
                  )}
                </>
              ) : (
                <div className="tools">
                  <Link to={"/share/" + r.id}>
                    {r.kind === "quiz" ? "Start Test" : "Open preview"}
                  </Link>
                  {user && (
                    <Run
                      run={async () => {
                        await call("bookmark", {
                          release: r.id,
                          saved: !r.saved,
                        });
                        await result.refetch();
                      }}
                    >
                      {r.saved ? "Remove from saved" : "Save to library"}
                    </Run>
                  )}
                </div>
              )}
            </article>
          ))}
          <Pages page={page} more={result.data.more} set={set} />
        </>
      )}
    </>
  );
}
export function Taxonomy({
  terms,
  refresh,
}: {
  terms: Term[];
  refresh: () => unknown;
}) {
  const [id, choose] = useState(0),
    [description, describe] = useState(""),
    [position, sort] = useState(0),
    [name, rename] = useState(""),
    [parent, set] = useState(0),
    [message, say] = useState("");
  const term = terms.find((t) => t.id === id);
  const change = async (retired: boolean) => {
    if (!name.trim()) throw Error("Enter a name.");
    if (!confirm("Confirm taxonomy change?")) return;
    await call("term", {
      description,
      position,
      id: id || undefined,
      name,
      parent: parent || null,
      retired,
      confirm: true,
    });
    choose(0);
    describe("");
    sort(0);
    rename("");
    set(0);
    say("Taxonomy updated.");
    refresh();
  };
  return (
    <details>
      <summary>Manage categories, subjects, topics and subtopics</summary>
      <label>
        Choose entry
        <select
          className="field"
          value={id}
          onChange={(e) => {
            const key = Number(e.target.value),
              t = terms.find((t) => t.id === key);
            choose(key);
            describe(t?.description ?? "");
            sort(t?.position ?? 0);
            set(t?.parent || 0);
            rename(t?.name ?? "");
            say("");
          }}
        >
          <option value={0}>Create new</option>
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {termName(terms, t.id)}
              {t.retired ? " (retired)" : ""}
            </option>
          ))}
        </select>
      </label>
      {!term && (
        <Taxon
          terms={terms.filter((t) => t.depth < 3)}
          label="Parent · All categories creates a root category"
          value={parent}
          all
          set={set}
        />
      )}
      <Field
        label="Description"
        value={description}
        set={describe}
        limit={300}
      />
      <label>
        Display order
        <input
          className="field"
          type="number"
          min="0"
          max="9999"
          value={position}
          onChange={(e) => sort(+e.target.value)}
        />
      </label>
      <Field label="Entry name" value={name} limit={80} set={rename} />
      <div className="tools">
        <Run primary run={() => change(false)}>
          {!term ? "Create entry" : term.retired ? "Reactivate" : "Save name"}
        </Run>
        {!!term && !term.retired && (
          <Run run={() => change(true)}>Retire entry</Run>
        )}
      </div>
      {message && <Notice>{message}</Notice>}
    </details>
  );
}
