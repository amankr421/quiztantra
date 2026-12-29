import { closing } from "./closing.mjs";
import { library } from "./v4/library.mjs";
import { revise } from "./v4/editions.mjs";
import { applied } from "./applied.mjs";
import { courses } from "./courses.mjs";
import { initial, compile } from "./index.mjs";
import { awards } from "./awards.mjs";
import { logic } from "./logic.mjs";
import { concepts } from "./concepts.mjs";

export function release(current = true) {
  const rules = logic(),
    combined = [];
  // Reserve two disjoint exercises from each subject for a cross-topic paper.
  for (const difficulty of ["Easy", "Medium", "Hard"]) {
    for (const language of ["en", "hi", "roman"]) {
      const papers = rules.filter(
        (p) => p.difficulty === difficulty && p.language === language,
      );
      const rows = papers.flatMap((p) =>
        p.rows
          .splice(-2)
          .map((r) => ({ ...r, doc: { ...r.doc, category: p.category } })),
      );
      combined.push({
        id: "cross-" + difficulty.toLowerCase() + "-" + language,
        title:
          "Placement mock · Data, code and logic · " +
          difficulty +
          " · " +
          { en: "English", hi: "हिंदी", roman: "Roman Hindi" }[language],
        language,
        difficulty,
        category: 22,
        minutes: 60,
        penalty: 0.25,
        rows,
      });
    }
  }
  const legacy = [
    ...initial(),
    ...courses(),
    ...awards(),
    ...rules,
    ...combined,
    ...concepts(),
    ...applied(),
  ];
  return current ? [...legacy.map(revise), ...library(), ...closing()] : legacy;
}
export const bundle = () => compile(release());
