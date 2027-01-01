import { useState, useRef, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowUpRight,
  ArrowLeft,
  BookMarked,
  Search,
  Clock3,
  Files,
  Languages,
  ArrowRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/session";
import { categories, filterCategories } from "@/config/catalog";
import { Input } from "./ui/common";
import { Button } from "./ui/button";
import "./discovery.css";

type Test = {
  id: string;
  title: string;
  category: number;
  difficulty: string;
  language: string;
  minutes: number;
  penalty?: number;
  questions: number;
  subjects: { subject: string; topics: string[] }[];
};
const summaries: Record<string, string> = {
  "Computer Science": "Systems, databases and computer networks",
  "Data Science and AI": "Data analysis, learning theory and mining",
  Programming: "Languages, code tracing and algorithms",
  "Mathematics and Statistics":
    "Equations, probability and quantitative skills",
  "Aptitude and Reasoning": "Patterns, deduction and numerical reasoning",
  "General Knowledge": "Geography, history and public institutions",
  Science: "Physics, chemistry and the natural world",
  English: "Grammar, comprehension and verbal ability",
  "Competitive Examinations": "Exam-specific papers and timed practice",
  "Placement Preparation": "Technical and aptitude rounds for interviews",
  "Vocabulary and Terminology": "Explore subject terms and meanings in context",
};
const vocabulary = "Vocabulary and Terminology";
// Stable taxonomy IDs from the curriculum migrations. Keep nested branches together.
const groups: Record<string, number[]> = {
  "Computer Science": [1, 24],
  "Data Science and AI": [3, 4],
  Programming: [2],
  "Mathematics and Statistics": [5, 6, 23, 27, 28],
  "Aptitude and Reasoning": [10, 11],
  "General Knowledge": [9, 12, 13],
  Science: [7, 25],
  English: [8, 26],
  "Competitive Examinations": [14, 15, 16, 17, 18, 19, 20, 21],
  "Placement Preparation": [22],
  [vocabulary]: [29],
};
const languages: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  roman: "Roman Hindi",
  mixed: "Mixed",
};
const count = (tests: Test[]) => tests.reduce((n, t) => n + t.questions, 0);
const totals = (tests: Test[]) =>
  tests.length +
  " " +
  (tests.length === 1 ? "test" : "tests") +
  " · " +
  count(tests).toLocaleString("en-US") +
  " questions";
const distinct = (list: string[]) =>
  [...new Set(list)].sort((a, b) => a.localeCompare(b));
const url = (name: string) => "/tests?category=" + encodeURIComponent(name);

const discovery = {
  queryKey: ["discovery"],
  queryFn: () => api<Test[]>("studio/discover"),
  staleTime: 120000,
  refetchOnWindowFocus: false,
};
const matches = (t: Test, q: string) =>
  [t.title, ...t.subjects.flatMap((s) => [s.subject, ...s.topics])].some(
    (label) => label.toLowerCase().includes(q.trim().toLowerCase()),
  );
export function Recommended({ subject }: { subject?: string }) {
  const [show, setShow] = useState(false);
  const { data, error, refetch } = useQuery({ ...discovery, enabled: show });
  const pool = data?.filter((t) => t.category !== 29);
  const matched = subject
    ? pool?.filter((t) => t.subjects.some((s) => s.subject === subject))
    : [];
  const selected = matched?.length
    ? matched
    : pool?.filter((t) => t.difficulty === "Easy");
  const picks = [...(selected?.length ? selected : (pool ?? []))].sort(
    (a, b) => a.minutes - b.minutes,
  );
  const unique = Array.from(
    new Map(
      picks
        .slice()
        .reverse()
        .map((t) => [t.subjects[0]?.subject, t]),
    ).values(),
  ).sort((a, b) => a.minutes - b.minutes);
  return (
    <section>
      <div className="cap">
        <h2>Recommended tests</h2>
        <Link to="/tests">Browse all →</Link>
      </div>
      <p>
        {subject && (!data || matched?.length)
          ? "Short tests for " + subject + "."
          : "Start with shorter tests across subjects. Easy tests come first."}
      </p>
      {!show && !data ? (
        <button onClick={() => setShow(true)}>Show tests</button>
      ) : error ? (
        <button
          onClick={() => {
            setShow(true);
            void refetch();
          }}
        >
          Retry suggestions
        </button>
      ) : !data ? (
        <p role="status">Finding tests…</p>
      ) : !picks.length ? (
        <p>No tests available yet.</p>
      ) : (
        (unique.length > 1 ? unique : picks).slice(0, 3).map((t) => (
          <article key={t.id}>
            <Link className="recommended-start" to={"/share/" + t.id}>
              {t.title}
              <span>Start Test →</span>
            </Link>
            <small>
              {t.minutes} min · {t.difficulty} ·{" "}
              {languages[t.language] ?? t.language}
            </small>
          </article>
        ))
      )}
    </section>
  );
}

export function Categories({ tests }: { tests?: Test[] }) {
  const [term, setTerm] = useState("");
  const filtered = filterCategories(term);
  const list = (
    tests ? [...categories, [vocabulary, BookMarked] as const] : categories
  ).filter(
    ([name]) =>
      filtered.some(([label]) => label === name) ||
      (name === vocabulary &&
        name.toLowerCase().includes(term.trim().toLowerCase())) ||
      tests?.some(
        (t) => groups[name]!.includes(t.category) && matches(t, term),
      ),
  );
  return (
    <>
      {tests && (
        <div className="find-category">
          <label htmlFor="filter">
            <Search size={19} />
            <span className="sr-only">Find a category</span>
          </label>
          <Input
            type="search"
            id="filter"
            value={term}
            placeholder="Search categories, subjects or test titles"
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
      )}
      <div className={tests ? "category-deck" : "categories"}>
        {list.map(([name, Icon]) => (
          <Link
            key={name}
            to={
              url(name) +
              (term.trim() &&
              !name.toLowerCase().includes(term.trim().toLowerCase())
                ? "&q=" + encodeURIComponent(term.trim())
                : "")
            }
          >
            {tests ? (
              <i>
                <Icon aria-hidden="true" />
              </i>
            ) : (
              <Icon aria-hidden="true" />
            )}
            <span>
              {name}
              {tests && (
                <>
                  <small className="cat-desc">{summaries[name]}</small>
                  <small className="test-meta">
                    {totals(
                      tests.filter((t) => groups[name]!.includes(t.category)),
                    )}
                  </small>
                </>
              )}
            </span>
            <ArrowUpRight className="ml-auto" size={17} />
          </Link>
        ))}
      </div>
      {!list.length && (
        <div role="status" className="notice">
          No matching categories.{" "}
          <Button variant="outline" size="compact" onClick={() => setTerm("")}>
            Clear search
          </Button>
        </div>
      )}
    </>
  );
}

export function Library() {
  const [params, set] = useSearchParams();
  const name = params.get("category") || "";
  const ids = Object.hasOwn(groups, name) ? groups[name] : undefined;
  const { data, error, refetch } = useQuery(discovery);
  const query = params.get("q") || "";
  const searchBox = useRef<HTMLInputElement>(null);
  // Keep typing synchronous while the router transitions to the filtered URL.
  useEffect(() => {
    const field = searchBox.current;
    if (field && field !== document.activeElement) field.value = query;
  }, [query, name]);
  const all = data?.filter((t) => ids?.includes(t.category)) ?? [];
  const subject = params.get("subject") || "",
    topic = params.get("topic") || "",
    language = params.get("language") || "",
    level = params.get("difficulty") || "";
  const subjects = distinct(
    all.flatMap((t) => t.subjects.map((s) => s.subject)),
  );
  const topics = distinct(
    all.flatMap((t) =>
      t.subjects
        .filter((s) => !subject || subject === s.subject)
        .flatMap((s) => s.topics),
    ),
  );
  const matchedTopics = topics.filter((t) =>
    t.toLowerCase().includes(query.toLowerCase().trim()),
  );
  const results = all.filter(
    (t) =>
      matches(t, query) &&
      (!level || t.difficulty === level) &&
      (!language || language === t.language) &&
      t.subjects.some(
        (s) =>
          (!subject || s.subject === subject) &&
          (!topic || s.topics.includes(topic)),
      ),
  );
  const pages = Math.ceil(results.length / 10);
  const page = Math.max(
    1,
    Math.min(pages, Math.floor(Number(params.get("page")) || 1)),
  );
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (key === "subject") next.delete("topic");
    if (value) next.set(key, value);
    else next.delete(key);
    set(next, { replace: key === "q", preventScrollReset: key === "q" });
  }
  function picker(label: string, items: string[], empty: string) {
    const key = label.toLowerCase();
    return (
      <label>
        {label}
        <select
          className="field"
          value={params.get(key) || ""}
          onChange={(e) => change(key, e.target.value)}
        >
          <option value="">{empty}</option>
          {items.map((item) => (
            <option value={item} key={item}>
              {key === "language" ? (languages[item] ?? item) : item}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="wrap page discover">
      <div className="discovery-nav">
        {ids ? (
          <Link to="/tests">
            <ArrowLeft size={16} /> Explore Tests
          </Link>
        ) : (
          <span>Official collection</span>
        )}
        <Link to="/library">
          Published library <ArrowUpRight size={16} />
        </Link>
      </div>
      <h1>{ids ? name : "Explore Tests"}</h1>
      {error ? (
        <div role="alert">
          Could not load published tests.{" "}
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      ) : !data ? (
        <p role="status">Loading published tests…</p>
      ) : !ids ? (
        <>
          <p>{totals(data)} across the official collection</p>
          <Categories tests={data} />
        </>
      ) : (
        <>
          <div className="test-summary">
            <strong>{totals(all)}</strong>
            <label>
              Change category
              <select
                value={name}
                onChange={(e) => set({ category: e.target.value })}
              >
                {[...categories.map(([n]) => n), vocabulary].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          {!all.length ? (
            <p role="status">
              No published tests are currently available in this category.
            </p>
          ) : (
            <>
              <div className="find-category">
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search tests"
                  ref={searchBox}
                  defaultValue={query}
                  placeholder={
                    name === vocabulary
                      ? "Search subcategories or test titles"
                      : "Search tests, subjects and topics"
                  }
                  onChange={(e) => change("q", e.target.value)}
                />
              </div>
              {name === vocabulary && matchedTopics.length > 0 && (
                <details className="lexicon" open={!!query && !topic}>
                  <summary>
                    Browse subcategories · {matchedTopics.length}
                  </summary>
                  <div>
                    {matchedTopics.map((t) => (
                      <button
                        aria-pressed={t === topic}
                        key={t}
                        onClick={() => {
                          const next = new URLSearchParams(params);
                          next.delete("q");
                          next.delete("page");
                          if (t === topic) next.delete("topic");
                          else next.set("topic", t);
                          set(next);
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </details>
              )}
              <div className="test-filters">
                {picker("Subject", subjects, "All subjects")}
                {picker("Topic", topics, "All topics")}
                {picker(
                  "Difficulty",
                  ["Easy", "Medium", "Hard"].filter((d) =>
                    all.some((t) => t.difficulty === d),
                  ),
                  "All levels",
                )}
                {picker(
                  "Language",
                  distinct(all.map((t) => t.language)),
                  "All languages",
                )}
              </div>
              <div className="test-summary">
                <span role={results.length ? "status" : undefined}>
                  {totals(results)} · Full tests matching your filters
                </span>
                {(query || subject || topic || level || language) && (
                  <Link className="underline" to={url(name)}>
                    Clear filters
                  </Link>
                )}
              </div>
              {!results.length && (
                <p role="status" className="empty-match">
                  No tests match these filters. Try a different combination.
                </p>
              )}
              <div className="test-deck">
                {results.slice((page - 1) * 10, page * 10).map((t) => {
                  const tags = t.subjects.filter(
                    (s) => !subject || s.subject === subject,
                  );
                  const hints = distinct(tags.flatMap((s) => s.topics));
                  return (
                    <article className="test-row" key={t.id}>
                      <div>
                        <div className="test-tags">
                          <strong data-level={t.difficulty}>
                            {t.difficulty}
                          </strong>
                          <span>
                            <Languages size={15} />
                            {languages[t.language] ?? t.language}
                          </span>
                        </div>
                        <h2>{t.title}</h2>
                        <p className="test-meta">
                          {tags.map((s) => s.subject).join(" · ")} /{" "}
                          {topic || hints.slice(0, 3).join(" · ")}
                        </p>
                      </div>
                      <div className="test-details">
                        <span>
                          <Files size={16} />
                          {t.questions} questions
                        </span>
                        <span>
                          <Clock3 size={16} />
                          {t.minutes} min
                        </span>
                        {t.penalty != null && (
                          <span>
                            {t.penalty
                              ? "−" + t.penalty + " / incorrect"
                              : "No negative marks"}
                          </span>
                        )}
                      </div>
                      <Button asChild size="compact">
                        <Link
                          aria-label={"Start Test: " + t.title}
                          to={"/share/" + t.id}
                        >
                          Start Test <ArrowRight size={17} />
                        </Link>
                      </Button>
                    </article>
                  );
                })}
              </div>{" "}
              {pages > 1 && (
                <div className="test-summary">
                  <Button
                    variant="outline"
                    size="compact"
                    disabled={page === 1}
                    onClick={() => change("page", String(page - 1))}
                  >
                    Previous
                  </Button>{" "}
                  {page} / {pages}{" "}
                  <Button
                    variant="outline"
                    size="compact"
                    disabled={page === pages}
                    onClick={() => change("page", String(page + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
