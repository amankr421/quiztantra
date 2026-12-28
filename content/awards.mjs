// Official API metadata only. No quotations, motivations, images or names of test users.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const file = new URL("v2/awards.tsv", import.meta.url);
if (
  process.argv[1]?.endsWith("awards.mjs") &&
  process.argv[2] === "--extract"
) {
  const data = JSON.parse(readFileSync(".cache/nobel.json", "utf8"));
  const facts = data.nobelPrizes
    .filter((p) => +p.awardYear <= 2023 && p.laureates?.length)
    .map((p) => [
      p.awardYear,
      p.category.en,
      ...p.laureates.map((t) => t.knownName?.en ?? t.orgName?.en),
    ]);
  assert(facts.length > 600 && facts.every((row) => row.every(Boolean)));
  writeFileSync(
    file,
    facts
      .map((row) => row.join("\t"))
      .join("\n")
      .replace(/ +$/gm, (s) => "\\u0020".repeat(s.length)) + "\n",
  );
}
const names = ["English", "हिंदी", "Roman Hindi"];
export function awards() {
  const events = readFileSync(file, "utf8")
    .replaceAll("\\u0020", " ")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [year, field, ...people] = line.split("\t");
      return {
        year,
        field,
        people,
        key: year + "-" + field.replaceAll(" ", "-").toLowerCase(),
      };
    });
  assert.equal(new Set(events.map((t) => t.key)).size, events.length);
  const freq = new Map();
  for (const t of events)
    for (const name of t.people) freq.set(name, (freq.get(name) ?? 0) + 1);
  const records = events
    .map((t) => ({ ...t, name: t.people.find((n) => freq.get(n) === 1) }))
    .filter((t) => t.name);
  let seed = 123456;
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [list[j], list[i]] = [list[i], list[j]];
    }
    return list;
  };
  const groups = new Map();
  const fields = [...new Set(records.map((t) => t.field))];
  const describe = (x) =>
    x.year + " · " + x.field + " — " + x.people.join(", ");
  for (const [i, a] of shuffle(records.slice()).entries()) {
    const band = i % 20 < 8 ? 0 : i % 20 < 15 ? 1 : 2;
    const langIndex = Math.floor(i / 20) % 3;
    const text = (...s) => s[langIndex];
    const language = ["en", "hi", "roman"][langIndex],
      difficulty = ["Easy", "Medium", "Hard"][band];
    const label = "history-" + language + "-" + difficulty.toLowerCase();
    const rows = groups.get(label) ?? [];
    const candidates = shuffle(
      records.filter((x) => x.year !== a.year && x.field === a.field),
    );
    const different = [
      ...new Map(candidates.map((t) => [t.year, t])).values(),
    ].slice(0, 3);
    const pool = shuffle([a, ...different]);
    const ordered = pool.toSorted((a, b) => Number(a.year) - Number(b.year));
    let title, answers, options, explanation;
    if (!band) {
      if (i % 2 === 0) {
        title = text(
          "Which field was recognised in the " +
            a.year +
            " Nobel or memorial award to " +
            a.name +
            "?",
          a.year + " में " + a.name + " को किस क्षेत्र का नोबेल या स्मृति पुरस्कार मिला?",
          a.year +
            " mein " +
            a.name +
            " ko kis kshetra ka Nobel ya smriti puraskar mila?",
        );
        options = shuffle([
          a.field,
          ...shuffle(fields.filter((x) => x !== a.field)).slice(0, 3),
        ]);
        answers = [a.field];
      } else {
        title =
          text(
            "Which of these names appears on the Nobel award record for",
            "नोबेल पुरस्कार की इस प्रविष्टि में किसका नाम है",
            "Is Nobel puraskar ke record mein kiska naam hai",
          ) +
          " — " +
          a.field +
          ", " +
          a.year +
          "?";
        options = pool.map((t) => t.name);
        answers = [a.name];
      }
      explanation =
        text("Award record", "पुरस्कार का विवरण", "Puraskar ka vivaran") +
        " · " +
        describe(a) +
        ".";
    } else if (band === 1) {
      if (a.people.length > 1) {
        const other = a.people.find((n) => n !== a.name);
        title =
          text(
            "Who shared the award with",
            "किसने इनके साथ पुरस्कार साझा किया",
            "Inke saath kisne puraskar saajha kiya",
          ) +
          " " +
          other +
          " (" +
          a.field +
          ", " +
          a.year +
          ")?";
        options = pool.map((t) => t.name);
        answers = [a.name];
      } else {
        title =
          text(
            "Identify the award year for",
            "पुरस्कार का वर्ष चुनें",
            "Puraskar ka varsh chunein",
          ) +
          " " +
          a.name +
          " · " +
          a.field +
          ".";
        answers = [a.year];
        options = pool.map((t) => t.year);
      }
      explanation =
        text(
          "Compare the four award records",
          "चारों पुरस्कार प्रविष्टियों की तुलना करें",
          "Chaaron puraskar entries ki tulna karein",
        ) +
        " · " +
        ordered.map(describe).join(". ") +
        ".";
    } else {
      title =
        text(
          "Order these award recipients from earliest to latest",
          "पुरस्कार के वर्ष के अनुसार पहले से बाद तक का क्रम चुनें",
          "Puraskar ke varsh ke hisaab se pehle se baad ka kram chunein",
        ) +
        " (" +
        a.field +
        ") · " +
        pool.map((t) => t.name).join(", ") +
        ".";
      const line = (xs) => xs.map((t) => t.name).join(" → ");
      const [w, x, y, z] = ordered;
      answers = [line(ordered)];
      options = shuffle([
        answers[0],
        line([x, w, y, z]),
        line([w, x, z, y]),
        line([w, y, x, z]),
      ]);
      explanation =
        text("Award chronology", "पुरस्कारों का कालक्रम", "Puraskaron ka kram") +
        " · " +
        ordered.map((t) => t.year + " — " + t.name).join(", ") +
        ".";
    }
    const prefix = text(
      "Nobel awards and the economics memorial prize",
      "नोबेल और अर्थशास्त्र स्मृति पुरस्कार",
      "Nobel aur arthashastra smriti puraskar",
    );
    rows.push({
      key: a.key,
      meaning: describe(a),
      source:
        "Nobel Prize Outreach · https://api.nobelprize.org/2.1/nobelPrizes?year=" +
        a.year +
        " · " +
        a.field +
        " · award metadata",
      doc: {
        title: prefix + " · " + title,
        type: "single",
        answers,
        options,
        explanation,
        tags: "history of awards," + a.field,
      },
    });
    groups.set(label, rows);
  }
  const packs = [];
  for (const [label, rows] of groups) {
    const [, language, band] = label.split("-");
    const n = Math.ceil(rows.length / 35);
    for (let i = 0; i < n; i++) {
      const subset = rows.slice(
        Math.floor((i * rows.length) / n),
        Math.floor(((i + 1) * rows.length) / n),
      );
      packs.push({
        id: label + "-" + i,
        category: 12,
        title:
          "History of international awards · " +
          {
            easy: "Fields and recipients",
            medium: "Shared honours and years",
            hard: "Chronology",
          }[band] +
          " · " +
          names[["en", "hi", "roman"].indexOf(language)] +
          " " +
          (i + 1),
        minutes: Math.ceil(subset.length * (band === "hard" ? 1.5 : 1)),
        penalty: 0,
        difficulty: band.charAt(0).toUpperCase() + band.slice(1),
        language,
        rows: subset,
      });
    }
  }
  return packs;
}
