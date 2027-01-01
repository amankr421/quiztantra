import * as Menu from "@radix-ui/react-dropdown-menu";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Archive,
  CircleAlert,
  ArchiveRestore,
  ArrowRight,
  ChartColumn,
  Copy,
  Ellipsis,
  Eye,
  FilePenLine,
  Files,
  Gamepad2,
  Globe2,
  LibraryBig,
  Plus,
  Radio,
  Share2,
  Sparkles,
  Trash2,
  Search,
  PencilLine,
} from "lucide-react";
import { StudioHeading } from "./Workspace";
import { Run, Taxon, Select, Pages, termName } from "./Controls";
import {
  call,
  save,
  levels,
  action,
  blankQuiz,
  type Quiz,
  type Work,
  type Term,
} from "./shared";
import { Notice } from "@/components/ui/common";
import { useRetry } from "@/lib/session";

type Row = Work<Quiz> & { updated: number };
const initial = {
  category: 0,
  difficulty: "All levels",
  sort: "Recently updated",
  status: "All quizzes",
  page: 1,
};
export function QuizManager({ uid, terms }: { uid: string; terms: Term[] }) {
  const nav = useNavigate();
  const [filters, set] = useState(initial),
    [input, search] = useState(""),
    [q, commit] = useState("");
  const { status, page, category, difficulty, sort } = filters;
  const archived = status === "Archived";
  const update = (v: Partial<typeof initial>) =>
    set((old) => ({ ...old, page: 1, ...v }));
  useEffect(() => {
    const timer = setTimeout(() => commit(input), 250);
    return () => clearTimeout(timer);
  }, [input]);
  const base = "works?kind=quiz&manage=1";
  const summary = useQuery({
    queryKey: ["quiz-totals", uid],
    queryFn: () =>
      call<{ total: number; published: number; drafts: number }>(
        base + "&summary=1",
      ),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const args = new URLSearchParams({
    q,
    category: category ? String(category) : "",
    difficulty: difficulty === initial.difficulty ? "" : difficulty,
    sort:
      sort === initial.sort
        ? "recent"
        : sort === "Oldest first"
          ? "old"
          : "title",
    page: String(page),
    archived: archived ? "1" : "0",
    status,
  });
  const list = useQuery({
    queryKey: ["quiz-list", uid, args.toString()],
    queryFn: () => call<{ rows: Row[]; more: boolean }>(base + "&" + args),
    staleTime: 0,
    enabled: q === input,
    refetchOnWindowFocus: false,
  });
  const mutation = useMutation({
    mutationFn: async ({ row, op }: { row: Row; op: string }) => {
      if (op === "duplicate") {
        const result = await save({
          ...row.doc,
          title: ("Copy of " + row.doc.title).slice(0, 160),
          access: "private",
          participants: "",
        });
        nav("/create/" + result.id);
        return;
      }
      await action(row, op);
      void summary.refetch();
      if (page > 1 && list.data?.rows.length === 1) update({ page: page - 1 });
      else await list.refetch();
    },
  });
  const retry = useRetry(mutation.error);
  const create = async () =>
    nav(
      "/create/" +
        (
          await save(
            blankQuiz(category || terms.find((t) => !t.retired)?.id || 1),
          )
        ).id,
    );
  const hasFilters = input || category || difficulty !== initial.difficulty;
  const counts = summary.data;
  return (
    <>
      <StudioHeading
        icon={LibraryBig}
        title="Quiz Studio"
        hint="Build assessments, manage releases and review results."
      >
        <Link to="/ai-studio">
          <Sparkles />
          Create with AI
        </Link>
        <Run primary run={create}>
          <Plus />
          Create new quiz
        </Run>
      </StudioHeading>
      <div className="quiz-stats">
        {(
          [
            ["All quizzes", counts?.total, Files],
            ["Published", counts?.published, Globe2],
            ["Drafts", counts?.drafts, FilePenLine],
          ] as const
        ).map(([name, n, I]) => (
          <button
            key={name}
            aria-pressed={status === name}
            onClick={() => update({ status: name })}
          >
            <I />
            <span>{name}</span>
            <strong>{n ?? "—"}</strong>
          </button>
        ))}
      </div>
      {summary.error && (
        <Notice urgent>
          Quiz totals unavailable.{" "}
          <button onClick={() => void summary.refetch()}>Retry totals</button>
        </Notice>
      )}
      <div className="quiz-shelf">
        <div className="shelf-title">
          <h2>{status}</h2>
          <button
            onClick={() =>
              update({ status: archived ? "All quizzes" : "Archived" })
            }
          >
            <Archive size={16} />
            {archived ? "Back to active" : "View archive"}
          </button>
        </div>
        <div className="shelf-filters">
          <label>
            Search quizzes
            <div>
              <Search size={17} />
              <input
                className="field"
                type="search"
                placeholder="Search by title"
                maxLength={120}
                value={input}
                onChange={(e) => {
                  search(e.target.value);
                  update({});
                }}
              />
            </div>
          </label>
          <Taxon
            terms={terms}
            all
            value={category}
            set={(category) => update({ category })}
          />
          <Select
            label="Difficulty"
            value={difficulty}
            options={["All levels", ...levels]}
            set={(difficulty) => update({ difficulty })}
          />
          <Select
            label="Status"
            value={status}
            options={[
              "All quizzes",
              "Published",
              "Drafts",
              "In review",
              "Archived",
            ]}
            set={(status) => update({ status })}
          />
          <Select
            label="Sort by"
            value={sort}
            options={["Recently updated", "Oldest first", "Title A–Z"]}
            set={(sort) => update({ sort })}
          />
        </div>
        {retry.message && <Notice urgent>{retry.message}</Notice>}
        {list.isPending ? (
          <div className="blank-shelf" role="status">
            <LibraryBig />
            <h3>{q !== input ? "Filtering quizzes…" : "Loading quizzes…"}</h3>
          </div>
        ) : list.error ? (
          <div role="alert" className="blank-shelf">
            <CircleAlert />
            <h3>Couldn’t load your quizzes</h3>
            <p>{list.error.message}</p>
            <button
              disabled={list.isFetching}
              onClick={() => void list.refetch()}
            >
              Retry
            </button>
          </div>
        ) : !list.data.rows.length ? (
          <div className="blank-shelf">
            <Files />
            <h3>
              {hasFilters
                ? "No matches"
                : archived
                  ? "Your archive is empty"
                  : status === "All quizzes"
                    ? "Create your first quiz"
                    : status === "Drafts"
                      ? "No drafts yet"
                      : status === "In review"
                        ? "No quizzes in review"
                        : "No published quizzes yet"}
            </h3>
            <p>
              {hasFilters
                ? "Try another title or clear the filters."
                : archived
                  ? "Archived quizzes stay here until you restore or delete them."
                  : status === "All quizzes"
                    ? "Start from scratch or turn your notes into a draft in AI Studio."
                    : "Choose another status to see your other quizzes."}
            </p>
            {hasFilters ? (
              <button
                onClick={() => {
                  search("");
                  set({ ...initial, status });
                }}
              >
                Clear filters
              </button>
            ) : status === "All quizzes" ? (
              <Run primary run={create}>
                Start a blank quiz <ArrowRight />
              </Run>
            ) : (
              <button onClick={() => update({ status: "All quizzes" })}>
                Show all quizzes
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="q-line q-caption" aria-hidden="true">
              <span>Quiz & category</span>
              <span>Questions</span>
              <span>Difficulty</span>
              <span>Status</span>
              <span>Last updated</span>
              <span>Actions</span>
            </div>
            {list.data.rows.map((w) => {
              const path = "/create/" + w.id,
                state = archived
                  ? "Archived"
                  : w.state === "live"
                    ? "Published"
                    : w.state === "pending"
                      ? "In review"
                      : w.state === "returned"
                        ? "Returned"
                        : "Draft";
              const perform = (op: string) => {
                if (
                  op === "delete" &&
                  !confirm(
                    "Delete “" +
                      w.doc.title +
                      "” permanently? This cannot be undone.",
                  )
                )
                  return;
                if (
                  op === "archive" &&
                  !confirm("Archive “" + w.doc.title + "” and stop sharing it?")
                )
                  return;
                mutation.mutate({ row: w, op });
              };
              return (
                <article className="q-line" key={w.id}>
                  <div>
                    <h3>{w.doc.title}</h3>
                    <small>{termName(terms, w.doc.category)}</small>
                  </div>
                  <span>
                    {w.doc.items.length}
                    <em> questions</em>
                  </span>
                  <span>{w.doc.difficulty}</span>
                  <div>
                    <b className="q-state" data-state={state}>
                      {state}
                    </b>
                    {w.state === "live" && w.version !== w.published && (
                      <small>Newer draft</small>
                    )}
                  </div>
                  <time dateTime={new Date(w.updated * 1000).toISOString()}>
                    {new Date(w.updated * 1000).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                  <div className="q-actions">
                    {archived ? (
                      <button
                        disabled={mutation.isPending}
                        onClick={() => perform("restore")}
                      >
                        <ArchiveRestore /> Restore
                      </button>
                    ) : (
                      <>
                        <Link to={path}>
                          <PencilLine /> Edit quiz
                        </Link>
                        <Link
                          title="Preview"
                          aria-label={"Preview " + w.doc.title}
                          to={path + "?view=preview"}
                        >
                          <Eye />
                        </Link>
                      </>
                    )}
                    <Menu.Root>
                      <Menu.Trigger
                        disabled={mutation.isPending || !!retry.seconds}
                        aria-label={"Actions for " + w.doc.title}
                      >
                        <Ellipsis />
                      </Menu.Trigger>
                      <Menu.Portal>
                        <Menu.Content
                          align="end"
                          collisionPadding={10}
                          sideOffset={5}
                          className="popover maker-menu"
                        >
                          {!archived && (
                            <>
                              <Menu.Item asChild>
                                <Link
                                  to="/arena/creator"
                                  state={{ source: { kind: "Quiz", id: w.id } }}
                                >
                                  <Gamepad2 />
                                  Play as game
                                </Link>
                              </Menu.Item>
                              <Menu.Item onSelect={() => perform("duplicate")}>
                                <Copy />
                                Duplicate
                              </Menu.Item>
                              <Menu.Item asChild>
                                <Link to={path + "?view=share"}>
                                  <Share2 />
                                  Manage publication
                                </Link>
                              </Menu.Item>
                            </>
                          )}
                          <Menu.Item asChild>
                            <Link to={"/results/" + w.id}>
                              <ChartColumn />
                              Participant results
                            </Link>
                          </Menu.Item>
                          {!archived && w.state === "live" && w.release && (
                            <Menu.Item asChild>
                              <Link
                                to={
                                  "/rooms/new/" +
                                  w.release +
                                  "?access=" +
                                  w.publishedAccess
                                }
                              >
                                <Radio />
                                Host live exam
                              </Link>
                            </Menu.Item>
                          )}
                          {!archived && (
                            <Menu.Item onSelect={() => perform("archive")}>
                              <Archive />
                              Archive
                            </Menu.Item>
                          )}
                          <Menu.Item
                            className="danger"
                            onSelect={() => perform("delete")}
                          >
                            <Trash2 />
                            Delete
                          </Menu.Item>
                        </Menu.Content>
                      </Menu.Portal>
                    </Menu.Root>
                  </div>
                </article>
              );
            })}
            <div className="pager">
              <Pages
                page={page}
                more={list.data.more}
                set={(page) => update({ page })}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
