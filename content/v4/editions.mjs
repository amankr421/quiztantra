import { readFileSync } from "node:fs";
const parents = JSON.parse(
  readFileSync(new URL("predecessors.json", import.meta.url), "utf8"),
);
const replacements = [
  [
    "Sahi ka maan 1 aur galat ka 0 hai. ¬ ka matlab nahin, ∧ ka aur, ∨ ka ya, aur ⊕ ka sirf ek sahi hai.",
    "1 ka matlab true hai aur 0 ka false. ¬ = NOT, ∧ = AND, ∨ = OR. ⊕ (XOR) tabhi 1 hota hai jab dono bits alag hon.",
  ],
  [
    "Column ka kram A, B, C, D hai.",
    "Har input mein bits ka order A, B, C, D hai.",
  ],
  [
    "Chaar bit ke sabhi 16 input ek-ek baar lein.",
    "Chaar bits ke sabhi 16 combinations ko ek-ek baar check karein.",
  ],
  [
    "Pehle andar ki kriya hal karein. In input par maan 1 hai",
    "Sabse pehle andar wale brackets solve karein. In inputs par output 1 aata hai",
  ],
  [
    "Is JavaScript code ke ant mein n ka maan kya hoga?",
    "JavaScript code chalne ke baad n ki value kya hogi?",
  ],
  ["In panktiyon mein shart sahi hai", "In rows mein condition true hoti hai"],
  [
    "Table flags mein chaar INTEGER column hain. SQLite kitni panktiyan ginega?",
    "flags table mein chaar INTEGER columns hain. Is SQLite query ka count kya hoga?",
  ],
  [
    "Kitni panktiyan filter se guzrengi?",
    "Filter lagane ke baad kitni rows bachengi?",
  ],
  ["Kitne record ka varg 1 hoga?", "Kitne records ko class 1 milegi?"],
  [
    "Galat positive ginein (anumaan 1, asal maan 0).",
    "Kitne false positives hain? Yaani prediction 1 hai, lekin actual label 0 hai.",
  ],
  [
    "Kitne anumaan asal maan se milte hain?",
    "Kitni predictions actual labels se match karti hain?",
  ],
  ["Kram mein parinaam", "Rows ke order mein outputs"],
  ["Asal maan", "Actual labels"],
  ["Kis input par milega F = 1?", "Kis input par F ki value 1 hogi?"],
  ["Kis input par milega F = 0?", "Kis input par F ki value 0 hogi?"],
  [
    "Kitne is shart ko poora karte hain F = 1?",
    "Kitne inputs par F ki value 1 hogi?",
  ],
  [
    "Kitne is shart ko poora karte hain F = 0?",
    "Kitne inputs par F ki value 0 hogi?",
  ],
  ["Uttar =", "Jawab ="],
  [
    "Nobel aur arthashastra smriti puraskar",
    "Nobel Prize aur Economics ka Memorial Prize",
  ],
  [
    "ko kis kshetra ka Nobel ya smriti puraskar mila?",
    "ko kis field mein award mila tha?",
  ],
  [
    "Is Nobel puraskar ke record mein kiska naam hai",
    "Diye gaye saal aur field mein award kise mila tha",
  ],
  [
    "Inke saath kisne puraskar saajha kiya",
    "Inke saath award kisne share kiya tha",
  ],
  ["Puraskar ka varsh chunein", "Award kis saal mila tha?"],
  [
    "Chaaron puraskar entries ki tulna karein",
    "Chaaron records mein saal, field aur naam compare karein",
  ],
  [
    "Puraskar ke varsh ke hisaab se pehle se baad ka kram chunein",
    "Award milne ke saal ke hisaab se sahi order chunein, sabse purana pehle",
  ],
  ["Puraskaron ka kram", "Award ka saal aur naam"],
];
function improve(text) {
  for (const [a, b] of replacements) text = text.replaceAll(a, b);
  return text.replace(
    /Shuruat ([01]+) se kam se kam kitne bit badalne par milega F = ([01])\?/g,
    "Input $1 hai. F ko $2 banane ke liye kam se kam kitni bits badalni hongi?",
  );
}
export function revise(p) {
  if (!Object.hasOwn(parents, p.id)) return p;
  const edition = { ...p, predecessor: parents[p.id] };
  if (p.id.startsWith("wn-")) {
    edition.category = 29;
    edition.title = "Vocabulary · " + p.title;
    edition.rows = p.rows.map((r) => ({
      ...r,
      doc: {
        ...r.doc,
        category: 29,
        title: r.doc.title.replace(/” in this set on .+\?$/, "”?"),
        tags: "Vocabulary and Terminology," + r.doc.tags,
      },
    }));
  } else {
    edition.rows = p.rows.map((r) => ({
      ...r,
      doc: {
        ...r.doc,
        title: improve(r.doc.title),
        explanation: improve(r.doc.explanation),
      },
    }));
  }
  return edition;
}
