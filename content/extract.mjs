// Source acquisition and license in docs/CONTENT.md and content/v2/LICENSE.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { vocabulary } from "./vocabulary.mjs";
const raw = readFileSync(".cache/wn/dict/data.noun");
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  "489f145e0f68877c0be5bd0eb4117adaaac52f38f6204eb8d85dbe2158b614cc",
);
const terms = new Map();
for (const line of raw.toString().split("\n")) {
  if (!/^\d/.test(line)) continue;
  const [data, gloss] = line.split(" | ");
  const [id, file, , num, ...rest] = data.split(" ");
  const names = Array.from({ length: parseInt(num, 16) }, (_, i) =>
    rest[i * 2].replaceAll("_", " "),
  );
  terms.set(id, {
    id,
    file,
    names,
    term: names[0],
    clue: gloss.split(";")[0].trim(),
    up: [...data.matchAll(/ (@i?) (\d+) n /g)].map((m) => m[2]),
  });
}
function ancestors(t, seen = new Set()) {
  for (const id of t.up) {
    if (seen.has(id)) continue;
    seen.add(id);
    ancestors(terms.get(id), seen);
  }
  return [...seen].map((x) => terms.get(x).term);
}
// Related study topics, not claims that an item appeared on an examination.
const groups = [
  [4, "AI terminology", "artificial intelligence|machine learning|robotics"],
  [
    6,
    "Statistical concepts",
    "statistics|probability|statistical distribution",
  ],
  [23, "Algebra vocabulary", "algebra|algebraic expression|equation"],
  [
    2,
    "Programming concepts",
    "program|software|programming language|computer code|programming",
  ],
  [
    1,
    "Computing",
    "computer science|computer|computer network|computer memory|computer hardware|computer peripheral",
  ],
  [
    3,
    "Information management",
    "database|data|statistic|information system|data processing|classification",
  ],
  [26, "Grammar and syntax", "grammar|syntax|part of speech|word class"],
  [11, "Concepts and reasoning", "reasoning|thinking|inference|argument|logic"],
  [
    5,
    "Mathematical ideas",
    "mathematics|geometric figure|geometric shape|number",
  ],
  [
    10,
    "Measurements and units",
    "unit of measurement|system of measurement|measure",
  ],
  [
    14,
    "Civics and public institutions",
    "government|politics|law|public administration",
  ],
  [
    15,
    "Finance and commerce",
    "economics|commerce|financial institution|money|assets|financial obligation|income|cost|fund|financial gain|payment",
  ],
  [
    16,
    "Transport and machinery",
    "railway|vehicle|transportation system|conveyance|machine",
  ],
  [
    18,
    "Engineering and instruments",
    "engineering|electrical device|instrument|mechanical device|tool",
  ],
  [
    19,
    "Teaching and learning",
    "education|teaching|learning|school|educational institution",
  ],
  [
    20,
    "Language studies",
    "linguistics|language unit|writing style|literary study|literary composition|literature",
  ],
  [
    22,
    "Work and organisations",
    "business|occupation|worker|profession|workplace|commercial enterprise|organization",
  ],
  [
    12,
    "Historical periods and events",
    "history|historic period|historical event|battle|revolution|empire",
  ],
  [
    25,
    "Physics",
    "physics|physical phenomenon|physical quantity|mechanics|energy",
  ],
  [
    13,
    "Physical geography",
    "body of water|geological formation|geography|earth science|land|weather",
  ],
  [13, "Places and regions", "geographical area|geographic point"],
  [
    17,
    "People and environment",
    "environment|ecology|natural phenomenon|natural resource|social science|natural object",
  ],
  [
    21,
    "Humanities and scholarship",
    "scientist|scholar|academic degree|humanistic discipline|subject area|social scientist",
  ],
  [
    7,
    "Chemistry and matter",
    "chemistry|chemical element|chemical process|chemical|substance",
  ],
  [
    7,
    "Living systems",
    "animal|plant|plant part|tree|flower|bird|fish|organic process",
  ],
  [7, "Human anatomy", "body part"],
  [9, "Games and sport", "sport|game|sports equipment"],
  [9, "Music and the arts", "music|art|musical instrument|artist"],
  [
    9,
    "Architecture and design",
    "architecture|building|construction|architectural ornament|design",
  ],
  [9, "Food and agriculture", "food|cooking|agriculture|farm|crop"],
  [9, "Objects and structures", "artifact|food|device|structure"],
  [8, "Words and communication", "communication|writing|word|symbol|language"],

  [8, "Actions and activities", "activity|action|act"],
  [8, "Qualities and relationships", "attribute|relation|property"],
].map(([cat, label, base]) => ({
  cat,
  label,
  roots: new Set(base.split("|")),
  rows: [],
}));
const taken = new Set(vocabulary().flatMap((p) => p.rows.map((r) => r.key)));
const forbidden =
  /vagina|abusive|lesbian|erection|stabbed|sexually|abscess|cocaine|methamphetamine|snuff|violat|militia|knif|rifle|pistol|attack|artillery|reckless|gun\b|bomb|combat|grenade|alcoholic|beverage|wine|beer|beer|whisky|whiskey|sperm|penile|marijuana|bustard|rectum|urinary|phallus|uterus|vulva|urethra|pelvic|assault|genitals|anal\b|boxing|anatomical|rectal|rectum|drug|penis|vaginal|damn|casino|gambler|malicious|malevolent|narcotic|poisonous|carcinogen|breast|surgery|absinthe|bastard|homicide|insult|foolish|prank|sexual|genital|slur|vulgar|obscene|offensive|derogatory|disparaging|dated term|obsolete|informal term|pejorative|racist|ethnic group|porn|drug|narcotic|breast|prostitut|torture|venereal|weapon|munition|explosive|suicid|abortion|cannabis|alcohol|slang|gambl|retard|primitive people|aborigin|negro|homosex|vagina|penis|testicle|anus\b|semen|intercourse|urine|feces|excrement|sperm|terroris|munition|pathogen|disease|infection|virus|toxic|medical|medication|medicine|poison|killing|prescription|lymph|treatment|surgery|violent|violence|murder|soldier|army|military|racism|criminal|racial|slave|slavery|theological|religious|illegal|racial|rape\b|vagina|vulva|idiot|insult|slang|nude|naked|god\b|usually offensive|racial|communist|currently|today|modern-day|now |formerly|recently|most populous|largest|smallest|first to|capital of|currency|population|abuse|pornographic|psychiatr|sexuality|homoph|witchcraft|childbirth|reproductive|stupid|foolish|idiotic|stereotyp|crazy|outdated|archaic|derisive|fetus|mentally|insane|primitive|abnormal|bastard|cruel|prejudice|caste|sacred|deity|transgender|sex\b|buttock|underwear|urina|venom|soviet|religion|ethnic|stimulant|cock\b|fetish|masturbat|intoxicat|colonial|disabled|deformit|blindness|mutilat|bleeding|malignant|dysfunction|parasite|bacteri|germ\b|plague|doping|genetic engineering|perversion|orgasm|condom|nazi|hiv\b|aids\b|fascist|erotic|terror|savage|slave|profan|nigger|oriental|asshole|bitch|shit\b|tobacco|liquor|opium|jargon|nonsens|birth control|warfare|crude|hypothetical|informal|colloquial/i;
const facts = new Set(),
  index = new Map();
let close = 0;
for (const t of [...terms.values()].sort(
  (a, b) => a.term.length - b.term.length || a.id.localeCompare(b.id),
)) {
  const term = t.term.toLowerCase();
  if (
    !/^[a-zA-Z][a-zA-Z -]{2,26}$/.test(t.term) ||
    t.clue.length < 29 ||
    t.clue.length > 143 ||
    taken.has(term) ||
    /[;"\x60]|\b\d{4}\b/.test(t.clue) ||
    t.names.some((w) => t.clue.toLowerCase().includes(w.toLowerCase())) ||
    forbidden.test(t.names.join(" ") + " " + t.clue)
  )
    continue;
  if (
    /\b(kill|gun|cartridge|ammunition|war|killed|political party|president|death|aiming|bullet|battle|suicide|murder|bomb|knife|firearm|weapons|sword|alcoholic|brew|wine|drink|cocktail|blood|corpses|theft|wound|explosion|cocaine|addiction|genitals|gunpowder|beer|rum|gunfire|poison|ass|pubic|venom|urine|intercourse|queen|king|tobacco|sexual|royal|race|racial|vulgar|breeding|maternal|mother|infant|menstruation|penile|shoot|organs|anus|assault|insane|fecal|sex|sexual|opium|injection|doping|sniper|gang|cemetery|casualty|explosives|evil|punishment|enslaved|nasty|racially|slang|violence|bastard|killing|killing|enemy|damaged|psychotic|murderer|prostitute|ransom|euphemism|parasitic|severe|dead|corpse|corpses|painful|cigarette|sickness|addictive|tumor|chemotherapy|anxiety|dietary|wounded|penile|puberty|cervix|vaginal|hostile|alcoholism|mortality|accident|corpse|threat|addiction|injured|injuries|epidemic|cholera|crucified|scrotum|viagra|disabled|credulous|specifically|unpleasant|suicidal|illegal|slang|fool|uneducated|alimentary|homicide)\b/i.test(
      t.term + " " + t.clue,
    )
  )
    continue;
  const path = ancestors(t);
  if (
    t.file === "18" ||
    t.file === "26" ||
    t.file === "28" ||
    (t.file === "08" && t.clue.includes("symptom")) ||
    /goddess|biblical|bible|supernatural|deity|illness|symptom|cancer|injury|offense|offence|crime|assault|racial|holy|bathroom|undergarment|gangster|gang |addict|inject|fraud|cruelty|abusive|tribe|divine|legendary|disorder|heroin|mytholog|evil|defect|therap|fighting|tissue|disability|pregnan/i.test(
      t.clue + " " + path.join(" "),
    )
  )
    continue;
  if (forbidden.test(path.join(" "))) continue;
  const g = groups.find(
    (g) =>
      path.some((w) => g.roots.has(w)) &&
      (![13, 7, 25].includes(g.cat) || t.file !== "18"),
  );
  if (!g || g.rows.length >= 600) continue;
  const key = t.clue
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim();
  const w = key.split(/\s+/);
  const triples = new Set(
    w.slice(2).map((_, i) => w.slice(i, i + 3).join(" ")),
  );
  const hits = new Map();
  for (const s of triples)
    for (const other of index.get(s) ?? [])
      hits.set(other, (hits.get(other) ?? 0) + 1);
  if (
    facts.has(key) ||
    [...hits].some(([o, n]) => n >= 2 && n / (triples.size + o.size - n) > 0.48)
  ) {
    close++;
    continue;
  }
  for (const s of triples) {
    const list = index.get(s) ?? [];
    list.push(triples);
    index.set(s, list);
  }
  facts.add(key);
  for (const w of t.names) taken.add(w.toLowerCase());
  g.rows.push([t.id, t.term, t.clue]);
}
console.log("Filtered exact or similar clues", close);
console.log(
  groups.map((g) => g.label + " " + g.rows.length).join(", "),
  groups.reduce((n, g) => n + g.rows.length, 0),
);
const lines = groups.flatMap((g) =>
  g.rows.map((row) => [g.cat, g.label, ...row].join("\t")),
);
writeFileSync("content/v2/concepts.tsv", lines.join("\n") + "\n");
