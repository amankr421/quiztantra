import {
  assessedSubjects,
  subjectPacks,
} from "../packages/validation/subjectPacks.ts";

// Only individually specified questions count. Exclude WordNet, vocabulary,
// computing recall, award records, generated exercises and game variations.
// A subject may reuse a related paper. Inside a subject each ID counts once.
export function subjectCoverage(db) {
  const rows = db
    .prepare(
      `SELECT p.id pack,json_extract(j.value,'$.id') id,
json_extract(j.value,'$.doc.tags') tags,json_extract(j.value,'$.doc.difficulty') level
FROM content_packs p JOIN json_each(p.payload) j
WHERE p.published_work IS NULL AND p.id!='applied-memory' AND (
p.id LIKE 'applied-%' OR p.id LIKE 'course-%' OR p.id LIKE 'grammar-%'
OR p.id LIKE 'aptitude-%' OR p.id LIKE 'systems-%' OR p.id LIKE 'linear-%'
OR p.id IN ('summary-hi','summaries','spaces','decisions','invariants','select','terms'))`,
    )
    .all();
  return assessedSubjects.map((subject) => {
    const packs = subjectPacks.get(subject) ?? [];
    const seen = new Set();
    const count = {
      subject,
      total: 0,
      Easy: 0,
      Medium: 0,
      Hard: 0,
      direct: 0,
      shared: 0,
      newDirect: 0,
    };
    for (const { tags, pack, id, level } of rows) {
      const direct = tags.split(",")[0].toLowerCase() === subject.toLowerCase();
      if (seen.has(id) || (!direct && !packs.includes(pack))) continue;
      seen.add(id);
      count.total++;
      count[level]++;
      if (direct) {
        count.direct++;
        if (pack.startsWith("applied-core-")) count.newDirect++;
      } else count.shared++;
    }
    return count;
  });
}
