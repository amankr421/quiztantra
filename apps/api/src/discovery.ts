import type { Rules } from "../../../packages/validation/arena";
import type { Question } from "../../../packages/validation/studio";
import { sql, type C } from "./core";

export const live =
  "r.state='live' AND w.archived=0 AND w.deleted=0 AND u.status='active'";
export const windowSQL =
  " AND coalesce(json_extract(v.doc,'$.opens'),0)<=unixepoch() AND (coalesce(json_extract(v.doc,'$.closes'),0)=0 OR json_extract(v.doc,'$.closes')>unixepoch()) AND (r.access!='unlisted' OR unixepoch()<max(r.created,coalesce(json_extract(v.doc,'$.opens'),0))+2592000)";

// Rotate a common UTC set across compatible published arithmetic items.
// Other configured topics and small pools retain the existing seeded deck.
export async function dailyQuestions(c: C, r: Rules, day: string) {
  if (r.category !== "Mathematics" || r.topic !== "Arithmetic") return;
  const { results } = await sql(
    c,
    `WITH pool AS (
 SELECT DISTINCT b.id,b.doc FROM releases r JOIN works w ON w.id=r.work JOIN users u ON u.id=w.owner
 JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN official_tests ot ON ot.work=w.id
 JOIN official_bank b ON b.id=ot.source
 WHERE r.official=1 AND r.access='public' AND ${live + windowSQL}
 AND b.published=1 AND b.archived=0 AND b.reviewer IS NOT NULL AND b.content_language='en'
 AND json_extract(b.doc,'$.category')=5 AND json_extract(b.doc,'$.type')='single'
 AND json_extract(b.doc,'$.image')='' AND json_extract(b.doc,'$.difficulty')=?
 AND instr(','||json_extract(b.doc,'$.tags')||',',',math,')>0),
 numbered AS (SELECT doc,row_number() OVER (ORDER BY id) n,count(*) OVER () total FROM pool)
 SELECT doc FROM numbered ORDER BY (n+?)%total LIMIT ?`,
    r.difficulty,
    Math.floor(Date.parse(day) / 86400000) * r.count,
    r.count,
  ).all<{ doc: string }>();
  if (results.length === r.count)
    return results.map((row) => JSON.parse(row.doc) as Question);
}

// Use the same public release predicate as /catalog. Never return question
// documents, question IDs, private tags or a per-question ordering.
export async function discover(c: C) {
  const { results } = await sql(
    c,
    `SELECT r.id, t.id category, t.name,
 json_extract(v.doc,'$.title') title,json_extract(v.doc,'$.difficulty') difficulty,
 json_extract(v.doc,'$.duration') minutes,json_array_length(v.doc,'$.items') questions,
 CASE WHEN count(distinct b.content_language)=1 THEN min(b.content_language) ELSE 'mixed' END language,
 json_group_array(DISTINCT CASE WHEN p.id IS NOT NULL THEN json_extract(b.doc,'$.tags') END) labels
 FROM releases r JOIN works w ON w.id=r.work JOIN users u ON u.id=w.owner
 JOIN revisions v ON v.work=r.work AND v.version=r.version
 LEFT JOIN content_packs p ON p.published_work=w.id JOIN taxonomy t ON t.id=json_extract(v.doc,'$.category')
 JOIN official_tests ot ON ot.work=w.id JOIN official_bank b ON b.id=ot.source
 WHERE r.official=1 AND w.kind='quiz' AND r.access='public' AND ${live + windowSQL}
 GROUP BY r.id HAVING min(b.published=1 AND b.archived=0 AND b.reviewer IS NOT NULL)=1
 AND count(*)=json_array_length(v.doc,'$.items') ORDER BY title COLLATE NOCASE,r.id`,
  ).all<{
    id: string;
    category: number;
    name: string;
    title: string;
    difficulty: string;
    minutes: number;
    questions: number;
    language: string;
    labels: string;
  }>();
  return results.map(({ labels, name, ...test }) => {
    const topics = new Map<string, Set<string>>();
    for (const tags of JSON.parse(labels) as (string | null)[]) {
      const [first, ...rest] = (tags || "").split(",").map((x) => x.trim());
      const subject = subjectFor(test.category, first || name, name);
      const group = topics.get(subject) ?? new Set<string>();
      const usable = rest.filter(
        (x) =>
          x &&
          !x.includes(":") &&
          !["math", "terminology", "logic"].includes(x),
      );
      for (const x of usable) group.add(x);
      topics.set(subject, group);
    }
    const parts = test.title.split(" · ");
    const fallback =
      parts.find(
        (p, i) =>
          i > 0 &&
          ![
            "Easy",
            "Medium",
            "Hard",
            "English",
            "Hindi",
            "Roman Hindi",
          ].includes(p) &&
          !/^\d+$/.test(p),
      ) || parts[0]!;
    return {
      ...test,
      subjects: Array.from(topics, ([subject, values]) => ({
        subject,
        topics: values.size ? [...values].sort() : [fallback],
      })),
    };
  });
}

const aliases = new Map(
  Object.entries({
    SQL: "DBMS and SQL",
    JS: "JavaScript",
    javascript: "JavaScript",
    Data: "Data Science",
    AI: "AI and ML theory",
    Logic: "Logical Reasoning",
    Gates: "GATE",
    Equation: "Equations",
    statistics: "Statistics",
    algorithms: "Data Structures and Algorithms",
    "Computer science": "Computer Science Fundamentals",
    "history of awards": "History",
    "SSC aptitude": "SSC",
    "English grammar": "Grammar",
    "Grammar toolkit": "Grammar",
    "Placement preparation": "Placement Preparation",
  }),
);
export function subjectFor(category: number, label: string, name: string) {
  if (category === 8 && label !== "English and Verbal Ability")
    return "English vocabulary";
  if (category === 22) return name;
  if (category === 24 && label === "Scan") return name;
  if (category === 28) return name;
  return aliases.get(label) ?? label;
}
