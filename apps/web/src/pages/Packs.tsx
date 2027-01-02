import { ContentLanguage } from "@/components/ContentLanguage";
import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  client,
  useSession,
  RequestFailure,
  type Account,
} from "@/lib/session";
import { Run } from "@/studio/Controls";
import type { Question } from "@/studio/shared";
type Pack = {
  hold?: string;
  name: string;
  category: number;
  revision: string;
  id: string;
  title: string;
  difficulty: string;
  language: string;
  n: number;
  minutes: number;
  penalty: number;
};
type Publication = {
  packs: Pack[];
  owner: string;
  reason: string;
  done: number;
  n: number;
};
type Report = {
  staged: {
    origin: string;
    category: number;
    difficulty: string;
    language: string;
    n: number;
  }[];
  tests: number;
  counts: {
    id: number;
    name: string;
    total: number;
    approved: number;
    published: number | null;
    language: string;
    level: string;
    format: string;
  }[];
  queue: Pack[];
  live: Pick<Pack, "title" | "id" | "revision" | "category" | "name">[];
};
export default function Packs() {
  const user = useSession();
  const [paused, pause] = useState<Publication>();
  const [review, setReview] = useState<{
    selection: string;
    reason: string;
    confirmed: boolean;
  }>();
  const [verified, setVerified] = useState("");
  const [selected, select] = useState<Pack>(),
    [release, show] = useState("");
  const [page, setPage] = useState(1);
  const [livePage, setLivePage] = useState(1),
    [liveQuery, searchLive] = useState("");
  const [family, setFamily] = useState("");
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [language, setLanguage] = useState("");
  const [category, filter] = useState(""),
    [checked, choose] = useState<string[]>([]),
    [status, say] = useState(""),
    [busy, lock] = useState(false);
  const report = useQuery({
    queryKey: ["official-coverage"],
    queryFn: () => api<Report>("official/packs/coverage"),
    gcTime: 0,
  });
  const preview = useQuery({
    queryKey: ["pack", selected?.id, selected?.revision, user.data?.id],
    enabled: !!selected && user.data?.role === "super_admin",
    gcTime: 0,
    retry: false,
    queryFn: () =>
      api<{ revision: string; rows: { id: string; doc: Question }[] }>(
        "official/packs/preview?id=" + encodeURIComponent(selected!.id),
      ),
  });
  const data = report.data;
  if (!data)
    return (
      <p role={report.error ? "alert" : "status"}>
        {report.error?.message ?? "Checking coverage…"}
      </p>
    );
  const scope = data.queue.filter(
    (p) =>
      (!family ||
        (family === "applied"
          ? p.id.startsWith("applied-") &&
            p.id !== "applied-memory" &&
            !p.id.startsWith("applied-core-")
          : p.id.startsWith(family))) &&
      (!category || String(p.category) === category) &&
      (!language || p.language === language),
  );
  const live = data.live.filter(
    (p) =>
      (!category || String(p.category) === category) &&
      p.title.toLowerCase().includes(liveQuery.trim().toLowerCase()),
  );
  const lastLive = Math.max(1, Math.ceil(live.length / 10)),
    currentLive = Math.min(livePage, lastLive);
  const pages = Math.max(1, Math.ceil(scope.length / 25));
  const current = Math.min(page, pages);
  const visible = scope.slice((current - 1) * 25, current * 25);
  const eligible = scope.filter((p) => !p.hold);
  const selectedPacks = eligible.filter((p) => checked.includes(p.revision));
  const selection = selectedPacks.map((p) => p.revision).join("/");
  const validate = async (p: Pack) => {
    const check = await api<{
      revision: string;
      rows: { id: string }[];
      fresh: boolean;
    }>("official/packs/validate?id=" + encodeURIComponent(p.id));
    if (check.revision !== p.revision || check.rows.length !== p.n)
      throw Error("Pack changed. Review again.");
    return check;
  };
  async function preflight() {
    setReview(undefined);
    setVerified("");
    lock(true);
    const invalid: string[] = [];
    let passed = 0;
    try {
      for (const p of selectedPacks) {
        say(
          "Checking " +
            (selectedPacks.indexOf(p) + 1) +
            " of " +
            selectedPacks.length +
            " · " +
            p.title,
        );
        try {
          await validate(p);
          passed += p.n;
          setFailures((previous) => ({ ...previous, [p.id]: "" }));
        } catch (e) {
          setFailures((previous) => ({
            ...previous,
            [p.id]: (e as Error).message,
          }));
          invalid.push(p.title + " — " + (e as Error).message);
        }
      }
      if (!invalid.length) setVerified(selection);
      say(
        passed +
          " questions passed automated checks. " +
          invalid.length +
          " packs rejected. " +
          invalid.join(" · "),
      );
    } finally {
      lock(false);
    }
  }
  async function bulk() {
    if (
      busy ||
      paused ||
      !selectedPacks.length ||
      !user.data ||
      verified !== selection
    )
      return;
    const n = selectedPacks.reduce((s, p) => s + p.n, 0);
    if (!review?.confirmed || review.selection !== selection) return;
    const reason = review.reason.trim();
    if (reason.length < 4 || reason.length > 300) return;
    setReview(undefined);
    await publish({
      packs: selectedPacks,
      reason,
      n,
      owner: user.data.id,
      done: 0,
    });
  }
  async function publish(run: Publication) {
    lock(true);
    select(undefined);
    let { done } = run;
    const { packs, owner, n, reason } = run;
    try {
      if (paused) {
        const session = (await user.refetch({ throwOnError: true })).data;
        if (
          !session?.mfa ||
          session.id !== owner ||
          session.role !== "super_admin"
        )
          throw Error("Original reviewer required. Start a new review.");
      }
      pause(undefined);
      for (const p of packs.slice(done)) {
        if (done && packs.length > 30)
          await new Promise((resolve) => setTimeout(resolve, 1100));
        say(
          "Validating " +
            p.title +
            " · " +
            done +
            " of " +
            packs.length +
            " published",
        );
        const check = await validate(p);
        if (!check.fresh) {
          pause({ ...run, done });
          say(done + " of " + packs.length + " published. Fresh MFA required.");
          return;
        }
        if (client.getQueryData<Account>(["session"])?.id !== owner)
          throw Error("Reviewer changed. Start a new review.");
        const result = await api<{ release: string }>("official/review", {
          action: "publish",
          pack: { id: p.id, revision: p.revision },
          title: p.title,
          reason,
          confirm: true,
          items: check.rows.map(({ id }) => ({ id, version: 1 })),
        });
        show(result.release);
        done++;
        choose((old) => old.filter((id) => id !== p.revision));
      }
      say(done + " tests published. " + n + " questions approved.");
    } catch (e) {
      if (
        e instanceof RequestFailure &&
        e.status === 403 &&
        e.message.includes("fresh authenticator code")
      )
        pause({ ...run, done });
      say(
        done +
          " tests published. Stopped at " +
          packs[done]?.title +
          ". " +
          (e as Error).message,
      );
    } finally {
      lock(false);
      await client.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== "pack",
      });
    }
  }
  const total = data.counts.reduce((n, t) => n + t.total, 0);
  const published = data.counts.reduce((n, t) => n + (t.published ?? 0), 0);
  return (
    <details open className="pack-review">
      <summary>
        Official coverage · {published} published · {data.tests} live tests
      </summary>
      <p>
        {total} active questions · {total - published} unpublished ·{" "}
        {data.queue.length} staged packs ·{" "}
        {data.queue.filter((p) => p.hold).length} on editorial hold ·{" "}
        {data.queue.reduce((s, p) => s + p.n, 0)} pending questions
      </p>
      <details>
        <summary>Topic, language, difficulty and format</summary>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                {[
                  "Topic",
                  "Language",
                  "Level",
                  "Format",
                  "Active",
                  "Pending review",
                  "Published",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.counts.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td>{r.total ? r.language : "—"}</td>
                  <td>{r.level}</td>
                  <td>{r.format}</td>
                  <td>{r.total}</td>
                  <td>{r.total - r.approved}</td>
                  <td>{r.published ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>Coverage gaps by topic</summary>
        {Array.from(new Set(data.counts.map((t) => t.id))).map((id) => {
          const rows = data.counts.filter((t) => t.id === id);
          const waiting = data.staged.filter((p) => p.category === id);
          const rejected = data.queue.filter(
            (p) => p.category === id && failures[p.id],
          );
          const live = rows.reduce((n, t) => n + (t.published ?? 0), 0);
          const absent = [
            ...["Easy", "Medium", "Hard"].filter(
              (level) => !rows.some((t) => t.published && t.level === level),
            ),
            ...["en", "hi", "roman"].filter(
              (lang) => !rows.some((t) => t.published && t.language === lang),
            ),
          ];
          return (
            <p key={id}>
              <strong>{rows[0]?.name}</strong> · {live} published{" "}
              {live < 100 ? "(below 100)" : ""} ·{" "}
              {waiting.reduce((n, p) => n + p.n, 0)} staged.{" "}
              {[
                "Authored",
                "Adapted",
                "Variations",
                "Terminology",
                "Award facts",
              ].map((origin) => (
                <span key={origin}>
                  {origin}{" "}
                  {waiting
                    .filter((p) => p.origin === origin)
                    .reduce((s, p) => s + p.n, 0)}{" "}
                  ·{" "}
                </span>
              ))}{" "}
              {rejected.length > 0 && (
                <strong>
                  Failed checks this session:{" "}
                  {rejected
                    .map((p) => p.title + " — " + failures[p.id])
                    .join(" · ")}
                </strong>
              )}
              {waiting.length > 0 && (
                <small>
                  {waiting
                    .map(
                      (t) =>
                        t.origin +
                        " " +
                        t.language +
                        " " +
                        t.difficulty +
                        " " +
                        t.n,
                    )
                    .join(" · ")}
                  .{" "}
                </small>
              )}
              {absent.length
                ? "Missing from publication: " + absent.join(", ")
                : ""}
            </p>
          );
        })}
      </details>
      {user.data?.role === "super_admin" && (
        <details>
          <summary>Bulk review and withdrawal</summary>
          <p>
            {data.queue.filter((p) => !p.hold).length} eligible tests ·{" "}
            {data.queue.reduce((sum, p) => sum + (p.hold ? 0 : p.n), 0)}{" "}
            eligible questions · {data.queue.filter((p) => p.hold).length} held
            tests excluded
          </p>
          <p>
            Leave filters clear to review all eligible tests. Validate the
            selection before approval. Keep this tab open for long runs.
            Publication pauses when a fresh authenticator code is needed.
          </p>
          {paused && (
            <div>
              <p>
                Sign in again with the same administrator account and a new
                authenticator code. Return to this tab to continue the confirmed
                selection.
              </p>
              <a
                className="underline"
                href="/admin/login"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Admin Login in a new tab
              </a>{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => void publish(paused)}
              >
                Resume confirmed publication
              </button>{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  pause(undefined);
                  setVerified("");
                  say("Publication stopped. Completed tests remain live.");
                }}
              >
                Cancel remaining publication
              </button>
            </div>
          )}
          <fieldset disabled={busy || !!paused} style={{ minWidth: 0 }}>
            <ContentLanguage
              value={language}
              set={(v) => {
                setLanguage(v);
                choose([]);
                setPage(1);
                say("");
                select(undefined);
              }}
            />
            <label>
              Review collection
              <select
                style={{ maxWidth: "100%" }}
                value={family}
                onChange={(event) => {
                  setFamily(event.target.value);
                  choose([]);
                  setPage(1);
                  say("");
                  select(undefined);
                }}
              >
                <option value="">All packs</option>
                <option value="applied">Applied papers and drills</option>
                <option value="applied-memory">Computing recall</option>
                <option value="applied-core-">Core subject assessments</option>
                <option value="course-">Curriculum · edition 4</option>
                <option value="course-quant-">Worked word problems</option>
                <option value="course-native-">C, C++ and Java traces</option>
                <option value="course-sql-">SQLite query lab</option>
                <option value="course-js-">JavaScript interview</option>
                <option value="course-trace-">Python walkthroughs</option>
                <option value="course-prep-">Interview cases</option>
                <option value="course-algorithm-">
                  Algorithm walkthroughs
                </option>
                <option value="cross-">Mixed rule tests</option>
                <option value="wn-">Vocabulary and Terminology</option>
                <option value="history-">Awards</option>
                <option value="rules-">Rule exercises</option>
              </select>
            </label>
            <label>
              Review category
              <select
                style={{ maxWidth: "100%" }}
                value={category}
                onChange={(e) => {
                  filter(e.target.value);
                  choose([]);
                  setPage(1);
                  say("");
                  select(undefined);
                }}
              >
                <option value="">All categories</option>
                {Array.from(
                  new Map(
                    [...data.queue, ...data.live].map((t) => [
                      t.category,
                      t.name,
                    ]),
                  ),
                ).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Review answers and rights before approval. Automatic checks cover
              structure, versions, topics and duplicates. Publication stops on
              the first error. Completed tests remain published.
            </p>
            <button
              type="button"
              onClick={() =>
                choose([
                  ...new Set([
                    ...checked,
                    ...visible.filter((p) => !p.hold).map((p) => p.revision),
                  ]),
                ])
              }
            >
              Select visible packs
            </button>{" "}
            <button
              type="button"
              disabled={!eligible.length}
              onClick={() => choose(eligible.map((p) => p.revision))}
            >
              Select all matching eligible packs
            </button>{" "}
            <button type="button" onClick={() => choose([])}>
              Clear packs
            </button>
            <p aria-live="polite">
              {eligible.length} eligible · {scope.length - eligible.length} on
              hold · {selectedPacks.length} selected ·{" "}
              {selectedPacks.reduce((sum, p) => sum + p.n, 0)} questions
            </p>
            <button
              type="button"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              Previous packs
            </button>{" "}
            Page {current} of {pages}{" "}
            <button
              type="button"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              Next packs
            </button>
            <div key={current} style={{ maxHeight: 320, overflow: "auto" }}>
              {visible.map((p) => (
                <div key={p.id}>
                  <label>
                    <input
                      type="checkbox"
                      disabled={!!p.hold}
                      checked={checked.includes(p.revision)}
                      onChange={(e) =>
                        choose(
                          e.target.checked
                            ? [...checked, p.revision]
                            : checked.filter((id) => id !== p.revision),
                        )
                      }
                    />
                    {p.title} · {p.language} · {p.n}{" "}
                    {p.hold && <strong>On hold · {p.hold}</strong>}
                  </label>{" "}
                  <button type="button" onClick={() => select(p)}>
                    Preview
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={!selectedPacks.length}
              onClick={() => void preflight()}
            >
              Validate selected
            </button>{" "}
            <button
              type="button"
              disabled={!selectedPacks.length || selection !== verified}
              onClick={() =>
                setReview({ selection, reason: "", confirmed: false })
              }
            >
              Approve and publish selected ({selectedPacks.length})
            </button>
            {review &&
              review.selection === selection &&
              verified === selection && (
                <fieldset>
                  <legend>Confirm public release</legend>
                  <p>
                    {selectedPacks.length} tests ·{" "}
                    {selectedPacks.reduce((sum, p) => sum + p.n, 0)} questions.
                    Each test commits separately.
                  </p>
                  <label>
                    Review reason and source checks (4–300 characters)
                    <textarea
                      maxLength={300}
                      value={review.reason}
                      onChange={(e) =>
                        setReview({ ...review, reason: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={review.confirmed}
                      onChange={(e) =>
                        setReview({ ...review, confirmed: e.target.checked })
                      }
                    />{" "}
                    I have reviewed all selected tests, answers and distribution
                    rights.
                  </label>
                  <button
                    type="button"
                    disabled={
                      !review.confirmed || review.reason.trim().length < 4
                    }
                    onClick={() => void bulk()}
                  >
                    Confirm and publish tests
                  </button>{" "}
                  <button type="button" onClick={() => setReview(undefined)}>
                    Cancel approval
                  </button>
                </fieldset>
              )}
            <p role="status">{status}</p>
            <h3>Published packs · {live.length}</h3>
            <label>
              Find a published pack
              <input
                className="field"
                type="search"
                value={liveQuery}
                onChange={(e) => {
                  searchLive(e.target.value);
                  setLivePage(1);
                }}
              />
            </label>
            {lastLive > 1 && (
              <div className="tools">
                <button
                  disabled={currentLive === 1}
                  onClick={() => setLivePage(currentLive - 1)}
                >
                  Previous published
                </button>
                Page {currentLive} of {lastLive}
                <button
                  disabled={currentLive >= lastLive}
                  onClick={() => setLivePage(currentLive + 1)}
                >
                  Next published
                </button>
              </div>
            )}
            {live.slice((currentLive - 1) * 10, currentLive * 10).map((p) => (
              <p key={p.id}>
                {p.title}{" "}
                <Run
                  run={async () => {
                    const reason = prompt(
                      "Reason for withdrawing this pack (4–300 characters)",
                    )?.trim();
                    if (
                      !reason ||
                      !confirm(
                        "Withdraw " +
                          p.title +
                          " and linked public tests? Existing attempts remain.",
                      )
                    )
                      return;
                    await api("official/packs/withdraw", {
                      id: p.id,
                      revision: p.revision,
                      confirm: true,
                      reason,
                    });
                    show("");
                    say("Withdrawn: " + p.title);
                    await client.invalidateQueries({
                      predicate: (query) => query.queryKey[0] !== "pack",
                    });
                  }}
                >
                  Withdraw pack
                </Run>
              </p>
            ))}
          </fieldset>
        </details>
      )}
      {release && <Link to={"/share/" + release}>Open published test</Link>}
      {user.data?.role === "super_admin" && !busy && data.queue.length > 0 && (
        <>
          <label>
            Staged test
            <select
              style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
              value={selected?.id ?? ""}
              onChange={(e) =>
                select(data.queue.find((t) => t.id === e.target.value))
              }
            >
              <option value="">Select for review</option>
              {scope.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {p.n}
                </option>
              ))}
            </select>
          </label>
          {preview.error && <p role="alert">{preview.error.message}</p>}
          {selected && preview.data && (
            <>
              <p>
                {selected.language} · {selected.difficulty} · {selected.minutes}{" "}
                min · +1 / −{selected.penalty} · Review after submission
              </p>
              <ol>
                {preview.data.rows.map(({ id, doc: q }) => (
                  <li key={id} className="my-4">
                    <strong>{q.title}</strong>
                    {q.code && (
                      <pre style={{ whiteSpace: "pre-wrap" }}>{q.code}</pre>
                    )}
                    <p>{q.options.join(" · ")}</p>
                    <p>Answer · {q.answers.join(", ")}</p>
                    <p>{q.explanation}</p>
                    <small>
                      {q.difficulty} · {q.tags} · {q.source}
                    </small>
                  </li>
                ))}
              </ol>
              {selected.hold ? (
                <p>Editorial hold · {selected.hold}</p>
              ) : (
                <Run
                  primary
                  run={async () => {
                    const reason = prompt(
                      "Review reason and source checks (4–300 characters)",
                    );
                    if (
                      !reason ||
                      !confirm(
                        "I verified every answer, explanation and right to publish. Approve these " +
                          selected.n +
                          " questions and publish this test?",
                      )
                    )
                      return;
                    const { rows, revision } = preview.data!;
                    const result = await api<{ release: string }>(
                      "official/review",
                      {
                        action: "publish",
                        pack: { id: selected.id, revision },
                        title: selected.title,
                        items: rows.map((r) => ({ id: r.id, version: 1 })),
                        reason,
                        confirm: true,
                      },
                    );
                    select(undefined);
                    show(result.release);
                    await client.invalidateQueries({
                      predicate: (query) => query.queryKey[0] !== "pack",
                    });
                  }}
                >
                  Approve and publish test
                </Run>
              )}
            </>
          )}
        </>
      )}
    </details>
  );
}
