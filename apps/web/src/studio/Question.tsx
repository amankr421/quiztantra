import { useState } from "react";
import katex from "katex";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/common";
import { Field, Select, Taxon, Picture, Run } from "./Controls";
import {
  type Question,
  type Target,
  type Term,
  kinds,
  levels,
  issue,
  question,
  save,
} from "./shared";
type Prompt = Pick<
  Question,
  "title" | "type" | "math" | "code" | "options" | "marks" | "image" | "alt"
>;
export function Preview({ q, solution }: { q: Prompt; solution?: Question }) {
  return (
    <article className="prompt">
      <small>
        {q.type} · {q.marks} {q.marks === 1 ? "mark" : "marks"}
      </small>
      <h3>{q.title}</h3>
      {q.math && (
        <div
          className="formula"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(q.math, {
              output: "mathml",
              trust: false,
              strict: "error",
              throwOnError: false,
              maxExpand: 100,
              maxSize: 10,
            }),
          }}
        />
      )}
      {q.code && <pre>{q.code}</pre>}
      {q.image && <img src={q.image} alt={q.alt} />}
      <ol>
        {q.options.map((o, i) => (
          <li key={i} data-correct={solution?.answers.includes(o) || undefined}>
            {o}
          </li>
        ))}
      </ol>
      {solution && (
        <div className="solution">
          <strong>Answer · {solution.answers.join(", ")}</strong>
          <p>{solution.explanation}</p>
          {solution.source && <p>Source · {solution.source}</p>}
          {solution.tags && <p>Tags · {solution.tags}</p>}
        </div>
      )}
    </article>
  );
}
export type Saved = Target & { doc: Question };
export function QuestionForm({
  official = false,
  draft,
  initial,
  target,
  terms,
  done,
  cancel,
}: {
  official?: boolean;
  initial: Question;
  target?: Target;
  terms: Term[];
  cancel: () => void;
} & (
  | { draft: (q: Question) => Promise<void>; done?: never }
  | { draft?: never; done: (q: Saved) => void }
)) {
  const [q, change] = useState(initial);
  const patch = (part: Partial<Question>) =>
    change((old) => ({ ...old, ...part }));
  const choice = ["single", "multiple", "boolean"].includes(q.type);
  const parsed = question.safeParse(q);
  return (
    <section className="sheet-edit">
      <div className="tools">
        <h2>
          {draft
            ? "Edit draft question"
            : target
              ? "Edit question"
              : "New question"}
        </h2>
        <button onClick={cancel}>Cancel</button>
      </div>
      <div className="fields">
        <Select
          label="Question type"
          value={q.type}
          options={draft ? kinds.slice(0, 3) : kinds}
          set={(t) =>
            patch({
              type: t as Question["type"],
              answers: [],
              options:
                t === "boolean"
                  ? ["True", "False"]
                  : ["number", "short"].includes(t)
                    ? []
                    : ["", ""],
            })
          }
        />
        <Select
          label="Difficulty"
          value={q.difficulty}
          options={levels}
          set={(v) => patch({ difficulty: v as Question["difficulty"] })}
        />
        <Taxon
          terms={terms}
          value={q.category}
          set={(category) => patch({ category })}
        />
        <label>
          Marks
          <input
            className="field"
            type="number"
            step="any"
            value={q.marks || ""}
            onChange={(e) => patch({ marks: Number(e.target.value) })}
          />
        </label>
      </div>
      <Field
        label="Question prompt"
        limit={2000}
        area
        value={q.title}
        set={(title) => patch({ title })}
      />
      {choice ? (
        <fieldset>
          <legend>
            {q.type === "multiple"
              ? "Select at least two correct choices"
              : "Select the correct choice"}
          </legend>
          {q.options.map((o, i) => (
            <div key={i} className="choice">
              <input
                type={q.type === "multiple" ? "checkbox" : "radio"}
                name="key-choice"
                aria-label={"Correct option " + (i + 1)}
                disabled={!o.trim()}
                checked={!!o && q.answers.includes(o)}
                onChange={(e) =>
                  patch({
                    answers:
                      q.type !== "multiple"
                        ? [o]
                        : e.target.checked
                          ? [...q.answers, o]
                          : q.answers.filter((x) => x !== o),
                  })
                }
              />
              <input
                className="field"
                aria-label={"Option " + (i + 1)}
                placeholder={"Option " + (i + 1)}
                readOnly={q.type === "boolean"}
                value={o}
                maxLength={500}
                onChange={(e) => {
                  const v = e.target.value;
                  patch({
                    options: q.options.map((x, j) => (i === j ? v : x)),
                    answers: q.answers
                      .map((x) => (x === o ? v : x))
                      .filter(Boolean),
                  });
                }}
              />
              {q.options.length > 2 && (
                <button
                  aria-label={"Remove option " + (i + 1)}
                  onClick={() =>
                    patch({
                      options: q.options.filter((_, j) => i !== j),
                      answers: q.answers.filter((x) => x !== o),
                    })
                  }
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          {q.type !== "boolean" && q.options.length < 8 && (
            <button onClick={() => patch({ options: [...q.options, ""] })}>
              + Add option
            </button>
          )}
        </fieldset>
      ) : (
        <Field
          label={
            q.type === "number"
              ? "Numerical answer"
              : "Accepted answers · one per line"
          }
          area={q.type === "short"}
          value={q.answers.join("\n")}
          set={(v) => patch({ answers: v.split("\n") })}
        />
      )}
      <Field
        label="Explanation"
        area
        value={q.explanation}
        set={(explanation) => patch({ explanation })}
      />
      <div className="fields">
        <Field
          label="Tags"
          limit={250}
          value={q.tags}
          set={(tags) => patch({ tags })}
        />
        <Field
          label="Reference source"
          limit={500}
          value={q.source}
          set={(source) => patch({ source })}
        />
      </div>
      <details open={!!(initial.math || initial.code || initial.image)}>
        <summary>Math, code or image</summary>
        <Field
          label="LaTeX expression"
          limit={500}
          value={q.math}
          set={(math) => patch({ math })}
        />
        <Field
          label="Code snippet"
          area
          value={q.code}
          set={(code) => patch({ code })}
        />
        {!draft && (
          <Picture
            image={q.image}
            alt={q.alt}
            set={(image, alt) => patch({ image, alt })}
          />
        )}
      </details>
      <details>
        <summary>Preview question</summary>
        <Preview q={q} solution={q} />
      </details>
      {q.title && !parsed.success && (
        <Notice urgent>{issue(parsed.error)}</Notice>
      )}
      <div className="tools">
        <Run
          primary
          run={async () => {
            if (!parsed.success) throw Error(issue(parsed.error));
            if (q.math)
              katex.renderToString(q.math, {
                trust: false,
                maxExpand: 100,
                maxSize: 10,
                strict: "error",
              });
            if (draft) return draft(parsed.data);
            done({
              ...(await save(parsed.data, target, official)),
              doc: parsed.data,
            });
          }}
        >
          {draft ? "Save edit" : "Save question"}
        </Run>
        <Button size="compact" variant="outline" onClick={cancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}
