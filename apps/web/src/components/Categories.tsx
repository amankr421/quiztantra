import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, ArrowLeft, Search } from "lucide-react";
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
  questions: number;
  subjects: { subject: string; topics: string[] }[];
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

export function Categories({ tests }: { tests?: Test[] }) {
  const [term, setTerm] = useState("");
  const list = filterCategories(term);
  return (
    <>
      {tests && (
        <div className="search">
          <label htmlFor="filter">
            <Search size={19} />
            Find a category
          </label>
          <Input
            type="search"
            id="filter"
            value={term}
            placeholder="Search categories"
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
      )}
      <div className="categories">
        {list.map(([name, Icon]) => (
          <Link key={name} to={url(name)}>
            <Icon aria-hidden="true" />
            <span>
              {name}
              {tests && (
                <small className="test-meta">
                  {totals(
                    tests.filter((t) => groups[name]!.includes(t.category)),
                  )}
                </small>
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
  const { data, error, refetch } = useQuery({
    queryKey: ["discovery"],
    queryFn: () => api<Test[]>("studio/discover"),
    staleTime: 0,
  });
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
  const results = all.filter(
    (t) =>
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
    set(next);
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
          <p>
            Choose a category to see test instructions, timing and marking
            rules.
          </p>
          <Categories tests={data} />
          <Link className="terms-link" to={url(vocabulary)}>
            {vocabulary} · {totals(data.filter((t) => t.category === 29))}{" "}
            <ArrowUpRight size={18} />
          </Link>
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
                <span role="status">
                  {totals(results)} · Full tests matching your filters
                </span>
                {(subject || topic || level || language) && (
                  <Link className="underline" to={url(name)}>
                    Clear filters
                  </Link>
                )}
              </div>
              {!results.length && (
                <p>
                  No tests match these filters. Try a different combination.
                </p>
              )}
              {results.slice((page - 1) * 10, page * 10).map((t) => {
                const tags = t.subjects.filter(
                  (s) => !subject || s.subject === subject,
                );
                const hints = distinct(tags.flatMap((s) => s.topics));
                return (
                  <article className="test-row" key={t.id}>
                    <div>
                      <div className="test-meta">
                        {tags.map((s) => s.subject).join(" · ")} /{" "}
                        {topic || hints.slice(0, 3).join(" · ")}
                      </div>
                      <h2>{t.title}</h2>
                      <div className="test-details">
                        {t.questions} questions · {t.minutes} min ·{" "}
                        {t.difficulty} · {languages[t.language] ?? t.language}
                      </div>
                    </div>
                    <Button asChild size="compact">
                      <Link
                        aria-label={"Open test: " + t.title}
                        to={"/share/" + t.id}
                      >
                        Open test <ArrowUpRight size={17} />
                      </Link>
                    </Button>
                  </article>
                );
              })}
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
