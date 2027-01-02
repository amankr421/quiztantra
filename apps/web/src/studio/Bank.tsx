import { ContentLanguage } from "@/components/ContentLanguage";
import { useState, lazy, Suspense } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { api, useSession } from "@/lib/session";
import { useQuery } from "@tanstack/react-query";
import { Notice, Loading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import {
  kinds,
  levels,
  blankQuestion,
  call,
  save,
  action,
  link,
  type Work,
  type Question,
  type Doc,
  type Term,
  type Target,
} from "./shared";
import { Run, Field, Select, Taxon, Pages, termName } from "./Controls";
import { QuestionForm, Preview, type Saved } from "./Question";
const Import = lazy(() =>
  import("./Import").then((m) => ({ default: m.Import })),
);
export function History({ id }: { id: string }) {
  const [version, set] = useState(0);
  const versions = useQuery({
    queryKey: ["history", id],
    queryFn: () =>
      call<{ versions: { version: number; created: number }[] }>("works/" + id),
    staleTime: 0,
  });
  const row = useQuery({
    queryKey: ["revision", id, version],
    enabled: !!version,
    queryFn: () => call<Question>("works/" + id + "/" + version),
  });
  return (
    <div className="sheet-edit">
      <h3>Version history</h3>
      {(versions.error || row.error) && (
        <Notice urgent>Unable to load history.</Notice>
      )}
      <div className="tools">
        {versions.data?.versions.map((v) => (
          <button key={v.version} onClick={() => set(v.version)}>
            v{v.version} · {new Date(v.created * 1000).toLocaleDateString()}
          </button>
        ))}
      </div>
      {row.data && <Preview q={row.data} solution={row.data} />}
    </div>
  );
}
export function Publish({
  w,
  refresh,
  disabled = false,
}: {
  w: Work;
  refresh: () => unknown;
  disabled?: boolean;
}) {
  const [issued, set] = useState<{ id: string; url: string }>();
  const [copied, copy] = useState("");
  const quiz = "items" in w.doc;
  const live = w.state === "live" || w.state === "pending";
  // A draft can have a different audience from the version still live.
  const url =
    w.release && w.state === "live"
      ? w.publishedAccess === "unlisted"
        ? issued?.id === w.release
          ? issued.url
          : ""
        : link(w.release)
      : "";
  return (
    <>
      {quiz && <Link to={"/results/" + w.id}>Participant results</Link>}
      {quiz && w.state === "live" && w.release && (
        <Link to={"/rooms/new/" + w.release + "?access=" + w.publishedAccess}>
          Host live exam
        </Link>
      )}
      {live && (
        <small>
          {w.state} · v{w.published} · {w.publishedAccess}
          {w.version !== w.published && " · draft v" + w.version}
        </small>
      )}
      {w.state === "returned" && (
        <Notice urgent>Changes requested · {w.reason}</Notice>
      )}
      {!w.archived && (
        <Run
          disabled={disabled}
          run={async () => {
            if (
              !confirm(
                (live
                  ? "Replace the previous release and revoke its links? "
                  : "") +
                  (quiz && "items" in w.doc && w.doc.access !== "public"
                    ? "Publish this version?"
                    : "Submit this version for public review?"),
              )
            )
              return;
            const r = await action(w, "publish");
            set(
              r.token
                ? { id: r.release, url: link(r.release, r.token) }
                : undefined,
            );
            copy("");
            await refresh();
          }}
        >
          {!quiz ? "Submit for review" : live ? "Republish" : "Publish"}
        </Run>
      )}
      {live && (
        <Run
          run={async () => {
            if (confirm("Withdraw this release and revoke access?")) {
              await action(w, "withdraw");
              set(undefined);
              await refresh();
            }
          }}
        >
          Unpublish
        </Run>
      )}
      {w.state === "live" && !url && (
        <p>Use your saved unlisted link or republish to issue a new one.</p>
      )}
      {url && (
        <>
          <label className="share">
            Share link for v{w.published}
            {w.publishedAccess === "unlisted" ? " · Save this link now." : ""}
            <input
              className="field"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <Run
            run={async () => {
              try {
                await navigator.clipboard.writeText(url);
                copy(url);
              } catch {
                throw Error("Select the link above and copy it manually.");
              }
            }}
          >
            Copy Link
          </Run>
          <Button asChild size="compact" variant="outline">
            <a href={url} target="_blank" rel="noopener noreferrer">
              {quiz ? "Open Published Quiz" : "Open Published Question"}
            </a>
          </Button>
          {copied === url && <span role="status">Link copied.</span>}
        </>
      )}
    </>
  );
}
const PreviewDrawer = lazy(() =>
  import("../pages/Canopy").then((m) => ({ default: m.Drawer })),
);
export function Bank({
  terms,
  official = false,

  add,
}: {
  terms: Term[];
  official?: boolean;

  add?: (rows: Saved[]) => void;
}) {
  const nav = useNavigate();
  const loc = useLocation();
  const [preview, inspect] = useState("");
  const session = useSession();
  const [mode, open] = useState<"list" | "import" | "form">(
      official && new URLSearchParams(loc.search).get("new") === "1"
        ? "form"
        : "list",
    ),
    [initial, edit] = useState(blankQuestion()),
    [target, choose] = useState<Target>(),
    [history, view] = useState(""),
    [notice, say] = useState("");
  const [selection, select] = useState<string[]>([]);
  const [published, showRelease] = useState("");
  const [language, setLanguage] = useState("");
  const [filters, filter] = useState({
    q: official ? String(loc.state?.adminSearch ?? "") : "",
    difficulty: "All levels",
    type: "All types",
    sort: "recent",
    category: 0,
    archived: false,
    page: 1,
  });
  const update = (f: Partial<typeof filters>) => {
    select([]);
    filter({ ...filters, page: 1, ...f });
  };
  const { q, difficulty, type, sort, category, archived, page } = filters;
  const args = new URLSearchParams({
    q,
    bank: official ? "official" : "personal",
    language: official ? language : "",
    kind: "question",
    difficulty: levels.includes(difficulty as Question["difficulty"])
      ? difficulty
      : "",
    type: kinds.some((k) => k === type) ? type : "",
    sort,
    category: category ? String(category) : "",
    archived: archived ? "1" : "0",
    page: String(page),
  });
  const list = useQuery({
    queryKey: ["works", session.data?.id, args.toString()],
    queryFn: () => call<{ rows: Work[]; more: boolean }>("works?" + args),
    staleTime: 0,
    enabled: mode === "list",
  });
  const close = () => {
    open("list");
    choose(undefined);
  };
  const finish = (rows: Saved[]) => {
    close();
    update({
      q: "",
      archived: false,
      category: 0,
      difficulty: "All levels",
      type: "All types",
      sort: "recent",
    });
    say(
      rows.length +
        (official ? " saved to the official bank." : " saved to your bank."),
    );
    void list.refetch();
    add?.(rows);
  };
  function start(doc: Question, t?: Target) {
    inspect("");
    edit(doc);
    choose(t);
    open("form");
    say("");
  }
  if (mode === "form")
    return (
      <QuestionForm
        official={official}
        terms={terms}
        initial={initial}
        target={target}
        done={(r) => finish([r])}
        cancel={close}
      />
    );
  if (mode === "import")
    return (
      <Suspense fallback={<Loading />}>
        <Import
          official={official}
          terms={terms}
          done={finish}
          cancel={close}
        />
      </Suspense>
    );
  const rows = list.data?.rows ?? [];
  const picked = rows.filter((w) => selection.includes(w.id));
  const superUser = session.data?.role === "super_admin";
  const review = async (
    items: Work[],
    action: "approve" | "publish" | "withdraw",
  ) => {
    const title =
      action === "publish"
        ? prompt("Title for this public official test")?.trim()
        : undefined;
    if (action === "publish" && !title) return;
    const reason = prompt(
      "Review reason or source verification (4–300 characters)",
    );
    if (
      !reason ||
      !confirm(
        "I checked accuracy, rights and solutions. Confirm " +
          action +
          " for " +
          items.length +
          " question(s)?",
      )
    )
      return;
    const result = await api<{ release: string | null }>("official/review", {
      items: items.map(({ id, version }) => ({ id, version })),
      reason,
      action,
      title,
      confirm: true,
    });
    select([]);
    inspect("");
    showRelease(result.release ?? "");
    say(
      action === "approve"
        ? "Review recorded."
        : action === "publish"
          ? "Official test published."
          : "Selection withdrawn.",
    );
    await list.refetch();
  };

  const renderRow = (w: Work) => {
    const d = w.doc;
    const copy = async (doc: Doc) => {
      if ("items" in doc) {
        const saved = await save({
          ...doc,
          title: ("Copy of " + doc.title).slice(0, 160),
          access: "private",
          participants: "",
        });
        nav("/create/" + saved.id);
      } else
        start({
          ...doc,
          title: ("Copy of " + doc.title).slice(0, 2000),
        });
    };

    const controls = (
      <div className="tools">
        {add && "answers" in d ? (
          <Button
            size="compact"
            onClick={() => add([{ id: w.id, version: w.version, doc: d }])}
          >
            Add to quiz
          </Button>
        ) : (
          <>
            {!official && !archived && (
              <Link
                to="/arena/creator"
                state={{
                  source:
                    "items" in d
                      ? { kind: "Quiz", id: w.id }
                      : { kind: "Bank", ids: [w.id] },
                }}
              >
                Play as game
              </Link>
            )}
            {!archived &&
              ("items" in d ? (
                <Button size="compact" asChild>
                  <Link to={"/create/" + w.id}>Edit quiz</Link>
                </Button>
              ) : (
                <button
                  onClick={() => start(d, { id: w.id, version: w.version })}
                >
                  Edit
                </button>
              ))}
            {!archived && <Run run={() => copy(d)}>Duplicate</Run>}
            {!official && "answers" in d && (
              <button onClick={() => view(history === w.id ? "" : w.id)}>
                History
              </button>
            )}
            {official ? (
              <>
                {w.published
                  ? "Published"
                  : w.reviewer
                    ? "Reviewed"
                    : "Pending quality review"}
                {!archived &&
                  !w.reviewer &&
                  (superUser || session.data?.id !== w.editor) && (
                    <Run run={() => review([w], "approve")}>
                      Approve quality
                    </Run>
                  )}
                {!archived && w.reviewer && superUser && (
                  <Run
                    run={() =>
                      review([w], w.published ? "withdraw" : "publish")
                    }
                  >
                    {w.published ? "Withdraw" : "Publish test"}
                  </Run>
                )}
              </>
            ) : (
              <Publish w={w} refresh={() => list.refetch()} />
            )}
            <Run
              run={async () => {
                if (
                  archived ||
                  confirm("Archive this item and stop sharing it?")
                ) {
                  if (official) {
                    const reason = prompt("Reason for bank change");
                    if (!reason) return;
                    await api("admin/content", {
                      id: w.id,
                      version: w.version,
                      kind: "official",
                      action: archived ? "restore" : "archive",
                      reason,
                    });
                  } else await action(w, archived ? "restore" : "archive");
                  inspect("");
                  await list.refetch();
                }
              }}
            >
              {archived ? "Restore" : "Archive"}
            </Run>
            {!official && (
              <Run
                run={async () => {
                  if (
                    confirm(
                      "Delete from your library? Existing quiz snapshots keep their question versions.",
                    )
                  ) {
                    await action(w, "delete");
                    inspect("");
                    await list.refetch();
                  }
                }}
              >
                Delete
              </Run>
            )}
          </>
        )}
      </div>
    );
    if (official && "answers" in d) {
      const status = archived
        ? "Archived"
        : w.published
          ? "Published"
          : w.reviewer
            ? "Reviewed"
            : "Pending";
      return (
        <tr key={w.id}>
          {!archived && (
            <td data-label="Select">
              <input
                type="checkbox"
                aria-label={"Select question " + d.title.slice(0, 75)}
                checked={selection.includes(w.id)}
                onChange={(e) =>
                  select(
                    e.target.checked
                      ? [...selection, w.id]
                      : selection.filter((id) => id !== w.id),
                  )
                }
              />
            </td>
          )}
          <td data-label="Question">
            <div>
              <h3>{d.title}</h3>
              <small>
                {termName(terms, d.category)} · {d.type} · {d.marks}{" "}
                {d.marks === 1 ? "mark" : "marks"} · v{w.version}
              </small>
            </div>
          </td>
          <td data-label="Level">{d.difficulty}</td>
          <td data-label="Status">
            <span className="cp-status" data-value={status}>
              {status}
            </span>
          </td>
          <td data-label="Actions">
            <button className="cp-inspect" onClick={() => inspect(w.id)}>
              Preview
            </button>
            {preview === w.id && (
              <Suspense fallback={<Loading />}>
                <PreviewDrawer
                  title="Question preview"
                  close={() => inspect("")}
                >
                  <Preview q={d} solution={d} />
                  {controls}
                </PreviewDrawer>
              </Suspense>
            )}
          </td>
        </tr>
      );
    }
    return (
      <article className="work-row" key={w.id}>
        {" "}
        <small>
          {termName(terms, d.category)} · {d.difficulty} ·{" "}
          {"items" in d
            ? d.items.length + " questions"
            : d.type +
              " · " +
              d.marks +
              (d.marks === 1 ? " mark" : " marks")}{" "}
          · v{w.version}
        </small>
        <h3>{d.title || "Untitled quiz"}</h3>
        {"answers" in d && (
          <details>
            <summary>Preview answer</summary>
            <Preview q={d} solution={d} />
          </details>
        )}
        {controls}
        {history === w.id && <History id={w.id} />}
      </article>
    );
  };
  const first = category || terms.find((t) => !t.retired)?.id || 1;
  return (
    <>
      <div className={official ? "tools cp-bank-top" : "tools"}>
        <Button size="compact" onClick={() => start(blankQuestion(first))}>
          New question
        </Button>
        <Button variant="outline" size="compact" onClick={() => open("import")}>
          Import questions
        </Button>
        {!add && (
          <button
            aria-pressed={archived}
            onClick={() => update({ archived: !archived })}
          >
            {archived ? "Back to active" : "View archive"}
          </button>
        )}
      </div>
      {official && !archived && rows.length > 0 && (
        <div className="tools">
          <button
            onClick={() =>
              select(picked.length === rows.length ? [] : rows.map((r) => r.id))
            }
          >
            {picked.length === rows.length ? "Clear selection" : "Select page"}
          </button>
          <span>{picked.length} selected</span>
          {!!picked.length && (
            <>
              <Run
                disabled={
                  !picked.length ||
                  picked.some(
                    (w) =>
                      !!w.reviewer ||
                      (!superUser && w.editor === session.data?.id),
                  )
                }
                run={() => review(picked, "approve")}
              >
                Approve selected
              </Run>
              {superUser && (
                <Run
                  primary
                  disabled={
                    !picked.length ||
                    picked.some((w) => !w.reviewer || !!w.published)
                  }
                  run={() => review(picked, "publish")}
                >
                  Publish selected
                </Run>
              )}
            </>
          )}
        </div>
      )}
      {official && published && (
        <Link className="underline" to={"/share/" + published}>
          Open official test
        </Link>
      )}
      {official && list.data?.rows.length ? (
        <Run
          run={async () => {
            const { download } = await import("../lib/download");
            const { columns } = await import("./imports");
            download(
              "questions",
              list.data.rows.map((w) =>
                Object.fromEntries(
                  columns.map((k) => {
                    const value = (w.doc as Question)[k as keyof Question];
                    return [k, Array.isArray(value) ? value.join("|") : value];
                  }),
                ),
              ),
            );
          }}
        >
          Export page CSV
        </Run>
      ) : null}
      {notice && <Notice>{notice}</Notice>}
      <div className="filters">
        <Field
          label="Search prompts or tags"
          limit={120}
          value={q}
          set={(q) => update({ q })}
        />
        <Taxon
          terms={terms}
          all
          value={category}
          set={(category) => update({ category })}
        />
        {official && (
          <ContentLanguage
            value={language}
            set={(v) => {
              setLanguage(v);
              update({});
            }}
          />
        )}
        <Select
          label="Level"
          value={difficulty}
          options={["All levels", ...levels]}
          set={(difficulty) => update({ difficulty })}
        />
        {
          <Select
            label="Format"
            value={type}
            options={["All types", ...kinds]}
            set={(type) => update({ type })}
          />
        }
        <Select
          label="Sort"
          value={sort}
          options={["recent", "old", "title"]}
          set={(sort) => update({ sort })}
        />
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.error ? (
        <Notice urgent>{list.error.message}</Notice>
      ) : (
        <>
          {!list.data.rows.length && (
            <p className="empty">
              {archived
                ? "No archived items."
                : q ||
                    category ||
                    type !== "All types" ||
                    difficulty !== "All levels"
                  ? "No matches. Try different filters."
                  : "Write a question or preview a file to build your bank."}
            </p>
          )}
          {official
            ? !!rows.length && (
                <div className="op-scroll cp-directory cp-questions">
                  <table>
                    <thead>
                      <tr>
                        {!archived && <th>Select</th>}
                        <th>Question</th>
                        <th>Level</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>{list.data.rows.map(renderRow)}</tbody>
                  </table>
                </div>
              )
            : list.data.rows.map(renderRow)}
          <Pages
            page={page}
            more={list.data.more}
            set={(n) => update({ page: n })}
          />
        </>
      )}
    </>
  );
}
