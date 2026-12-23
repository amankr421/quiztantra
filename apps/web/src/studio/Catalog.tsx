import { linkSecret, forgetSecret } from "@/lib/session";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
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
    "description" | "instructions" | "duration" | "attempts" | "image" | "alt"
  >
> & { title: string; questions: Parameters<typeof Preview>[0]["q"][] };
export function Shared() {
  const { id } = useParams(),
    user = useSession();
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
    staleTime: 30000,
    refetchOnWindowFocus: (query) => query.state.status === "success",
  });
  const { seconds, message } = useRetry(result.error);
  const d = result.data;
  return (
    <div className="wrap page studio">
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
            <p>
              {d.duration} minutes · {d.attempts} attempts · Preview only
            </p>
          )}
          <p>{d.instructions}</p>
          {d.questions.map((q, i) => (
            <div key={i}>
              <Preview q={q} />
              {user.data ? (
                <details>
                  <summary>Report question {i + 1}</summary>
                  <Action
                    label="Send report"
                    run={async (f) => {
                      await call("report", {
                        release: id,
                        token,
                        item: i,
                        reason: f.get("reason"),
                      });
                      return "Report submitted.";
                    }}
                  >
                    <label>
                      What needs correcting?
                      <textarea
                        className="field"
                        required
                        name="reason"
                        minLength={4}
                        maxLength={500}
                      />
                    </label>
                  </Action>
                </details>
              ) : (
                <Link to="/login">Sign in to report a question</Link>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
type Listing = {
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
function ReviewPanel({ id, refresh }: { id: string; refresh: () => void }) {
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
    [level, rate] = useState("All levels"),
    [collection, browse] = useState("All publications");
  const [q, search] = useState(""),
    [kind, filter] = useState("All formats"),
    [state, status] = useState("All states"),
    [page, set] = useState(1),
    [selected, view] = useState("");
  const args = new URLSearchParams({
    collection,
    category: String(category),
    level: level === "All levels" ? "" : level,
    q,
    kind: kind.startsWith("All") ? "" : kind,
    state: state.startsWith("All") ? "" : state,
    page: String(page),
    review: review ? "1" : "0",
  });
  const result = useQuery({
    queryKey: ["catalog", user?.id, args.toString()],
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
                  <Link to={"/share/" + r.id}>Open preview</Link>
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
    [name, rename] = useState(""),
    [parent, set] = useState(0),
    [message, say] = useState("");
  const term = terms.find((t) => t.id === id);
  const change = async (retired: boolean) => {
    if (!name.trim()) throw Error("Enter a name.");
    if (!confirm("Confirm taxonomy change?")) return;
    await call("term", {
      id: id || undefined,
      name,
      parent: parent || null,
      retired,
      confirm: true,
    });
    choose(0);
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
