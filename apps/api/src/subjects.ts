import {
  blankQuestion,
  levels,
  question,
  type Question,
} from "../../../packages/validation/studio";
import {
  coding,
  truth,
  memory,
  word,
  survival,
  type Settings,
} from "../../../packages/validation/arcade";
import { deck } from "./arena-bank";
import { refuse } from "./core";
import { words } from "./word-packs";
const glossary: Record<string, string> = {
  "Programming|Languages":
    "Loop:Repeats a block of instructions;Variable:Named storage for a value;Function:Callable unit of code;String:Sequence of characters;Compiler:Translates source into target code;Recursion:Solving a problem through smaller calls to itself;Exception:Signal interrupting normal control flow;Closure:Function retaining its lexical environment",
  "Computer Science|Structures":
    "Stack:Last in, first out;Queue:First in, first out;Tree:Connected graph with no cycles;Graph:Vertices and edges;Heap:Priority structure with a parent ordering rule;Trie:Prefix search tree;Cache:Fast store for frequently accessed data;Deque:Queue supporting insertion at either end",
  "Data Science|Statistics":
    "Mean:Sum divided by count;Median:Middle value or midpoint of the middle pair in ordered data;Mode:Most frequent value;Range:Maximum minus minimum;Variance:Mean squared deviation from the population mean;Quartile:Cut point dividing ordered data into fourths;Residual:Observed minus predicted value;Correlation:Measure of association between variables",
  "Science|Concepts":
    "Photon:Quantum of light;Electron:Negatively charged atomic particle;Proton:Positive particle in a nucleus;Neutron:Neutral nucleon;Gravity:Attraction between masses;Refraction:Light changing direction as its speed changes across media;Osmosis:Net water movement through a selectively permeable membrane;Catalyst:Speeds a reaction without being consumed overall",
  "Geography|Capitals":
    "Japan:Tokyo;France:Paris;Canada:Ottawa;Egypt:Cairo;Nepal:Kathmandu;Kenya:Nairobi;Brazil:Brasília;Portugal:Lisbon",
  "English|Vocabulary":
    "Brief:Short in duration;Vivid:Strikingly clear or bright;Scarce:In short supply;Candid:Frank and honest;Fragile:Easily broken;Diligent:Showing steady and careful effort;Elusive:Difficult to catch or define;Resilient:Able to recover from setbacks",
  "History|Milestones":
    "Magna Carta:1215;Fall of Constantinople to the Ottomans:1453;Start of the French Revolution:1789;First powered flight by the Wright brothers:1903;Start of World War I:1914;Founding of the United Nations:1945;Indian independence:1947;First crewed lunar landing:1969",
  "General Knowledge|Currencies":
    "India:Rupee;Japan:Yen;Mexico:Peso;Thailand:Baht;Bangladesh:Taka;Poland:Złoty;Hungary:Forint;Türkiye:Lira",
  "Mathematics|Formulas":
    "Square area (side a):a²;Rectangle perimeter:2(l + w);Circle area:πr²;Circle circumference:2πr;Cube volume:a³;Triangle area:bh / 2;Sphere surface area:4πr²;Sphere volume:4πr³ / 3",
  ...words,
};
const maths = [
  "Add and subtract",
  "Multiply and divide",
  "Fractions",
  "Decimals",
  "Percentages",
  "Ratios",
  "Algebra",
  "Number systems",
  "Mental maths",
  "Averages",
  "Profit and loss",
];
const languages = [
  "Python",
  "C",
  "C++",
  "Java",
  "JavaScript",
  "SQL",
  "HTML & CSS",
];
const extra = ["Patterns", "Rates"];
export const catalog = [
  ...Object.entries(glossary).map(([key, rows]) => {
    const [category, topic] = key.split("|") as [string, string];
    return { category, topic, size: rows.split(";").length, type: "Pairs" };
  }),
  ...maths.map((topic) => ({
    category: "Mathematics",
    topic,
    size: 60,
    type: "Math",
  })),
  ...languages.map((topic) => ({
    category: "Programming",
    topic,
    size: 6,
    type: "Code",
  })),
  ...["Arithmetic", "Equations", "Binary", "Arrays", ...extra].map(
    (topic, i) => ({
      category: [
        "Mathematics",
        "Mathematics",
        "Computing",
        "Computing",
        "Logical Reasoning",
        "Aptitude",
      ][i]!,
      topic,
      size: 60,
      type: "Quiz",
    }),
  ),
];
export function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0]! % (i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
function single(
  title: string,
  answer: string,
  wrong: string[],
  explanation: string,
  code = "",
) {
  return {
    ...blankQuestion(),
    title,
    options: shuffle([answer, ...wrong]),
    answers: [answer],
    explanation,
    code,
  };
}
function compute(topic: string, n: number) {
  const b = (n % 7) + 2;
  const forms: [string, number, string][] = [
    [
      n + " + " + b + " − 3",
      n + b - 3,
      "Add the first two numbers, then subtract three.",
    ],
    [
      n * b + " ÷ " + b + " × 2",
      n * 2,
      "Divide first, then double the quotient.",
    ],
    ["Find 3/4 of " + 4 * n, 3 * n, "Divide by four and multiply by three."],
    [(n / 10).toFixed(1) + " + 0.7", (n + 7) / 10, "Add seven tenths."],
    ["15% of " + 20 * n, 3 * n, "Multiply by 15 and divide by 100."],
    [
      "2 : 5 = " + 2 * n + " : x. Find x.",
      5 * n,
      "Scale both parts by the same factor.",
    ],
    [
      "Find x if " + b + "x − 1 = " + (b * n - 1),
      n,
      "Add one, then divide by " + b + ".",
    ],
    [
      "Convert hexadecimal " + n.toString(16).toUpperCase() + " to decimal.",
      n,
      "Use powers of sixteen from the right.",
    ],
    [
      "Calculate " + n + " × 99",
      99 * n,
      "Multiply by 100 and subtract the original value.",
    ],
    [
      "Find the mean of " + n + ", " + (n + b) + " and " + (n + 2 * b) + ".",
      n + b,
      "Add the three values and divide by three. Equally spaced values have their middle value as the mean.",
    ],
    [
      "A trader buys for ₹" +
        10 * n +
        " and sells for ₹" +
        (10 * n + (n % 2 === 0 ? 1 : -1) * b) +
        ". Find " +
        (n % 2 === 0 ? "profit" : "loss") +
        " in rupees.",
      b,
      "Take the positive difference between selling price and cost.",
    ],
    [
      "Continue the arithmetic sequence " +
        n +
        ", " +
        (n + b) +
        ", " +
        (n + 2 * b) +
        ", …",
      n + 3 * b,
      "The common difference is " + b + ".",
    ],
    [
      "A cyclist covers " +
        n * b +
        " km in " +
        b +
        " hours. Average speed in km/h?",
      n,
      "Divide distance by elapsed time.",
    ],
  ];
  const [title, a, why] = forms[[...maths, ...extra].indexOf(topic)]!;
  return single(
    title,
    String(a),
    shuffle([-2, -1, 1, 2, 3])
      .slice(0, 3)
      .map((v) => String(+(a + v).toFixed(2))),
    why + " Result = " + a,
  );
}
function codeSet(lang: string) {
  type Lesson = [string, string, string, string, string, string];
  const bank: Record<string, Lesson[]> = {
    Python: [
      [
        "What is printed?",
        "print('planet'[1:4])",
        "lan",
        "lane",
        "pla",
        "Slices include index 1 and exclude index 4.",
      ],
      [
        "Which token is missing after the condition?",
        "if ready\n    print('go')",
        ":",
        ";",
        "then",
        "Python compound statement headers end in a colon.",
      ],
      [
        "Fill the blank to iterate over 0, 1 and 2.",
        "for i in ___(3): print(i)",
        "range",
        "list",
        "enumerate",
        "range stops before its upper bound.",
      ],
      [
        "Choose a one-item tuple.",
        "x = ___",
        "(8,)",
        "(8)",
        "[8]",
        "The comma creates a tuple. Brackets create a list.",
      ],
      [
        "Which type does this create?",
        "seen = {1, 2, 2}",
        "set",
        "dict",
        "tuple",
        "Distinct values inside braces without keys form a set.",
      ],
      [
        "What stops this from printing the new length?",
        "xs = [1]\nprint(len(xs.append(2)))",
        "append returns None",
        "Lists are immutable",
        "len counts from zero",
        "Append first, then call len on xs.",
      ],
    ],
    C: [
      [
        "What value is printed?",
        'printf("%d", 9 / 4);',
        "2",
        "2.25",
        "3",
        "Integer division discards the fractional part.",
      ],
      [
        "Why is this an invalid array read?",
        "int a[3] = {5,6,7};\nint y = a[3];",
        "Last valid index is 2",
        "Initializer is too long",
        "Array requires a pointer cast",
        "Reading beyond the array has undefined behavior.",
      ],
      [
        "Complete the address expression for scanf.",
        'int n; scanf("%d", ___n);',
        "&",
        "*",
        "!",
        "The conversion needs a pointer to the target integer.",
      ],
      [
        "Which declaration creates a pointer to an int?",
        "/* Choose the declaration */",
        "int *p;",
        "int p;",
        "int p[2];",
        "The star is part of the pointer declarator.",
      ],
      [
        "What does sizeof return here in bytes?",
        'char s[] = "cat"; sizeof s;',
        "4",
        "3",
        "8",
        "The array holds three characters and a trailing null.",
      ],
      [
        "Which condition tests equality instead of assigning?",
        "if (n = 3) { n++; }",
        "n == 3",
        "n = 3",
        "n != 3",
        "Double equals tests equality.",
      ],
    ],
    "C++": [
      [
        "What is written to the stream?",
        "int x=3; std::cout << ++x;",
        "4",
        "3",
        "5",
        "Prefix increment changes x before its value is read.",
      ],
      [
        "Which expression correctly accesses this pointer member?",
        "struct P { int x; }; P p{7}; P* q=&p;",
        "q->x",
        "q.x",
        "q::x",
        "Use arrow for a pointer to an object.",
      ],
      [
        "Fill in the standard dynamic array container.",
        "std::___<int> a{1,2}; a.push_back(3);",
        "vector",
        "array",
        "pair",
        "Vector grows dynamically and supports push_back.",
      ],
      [
        "Choose a reference bound to n.",
        "int n=4;",
        "int& r = n;",
        "int r = n;",
        "int* r = n;",
        "A reference aliases the original object.",
      ],
      [
        "Which header declares std::sort?",
        "std::sort(a.begin(), a.end());",
        "<algorithm>",
        "<fstream>",
        "<cmath>",
        "Sorting algorithms are declared in the algorithm header.",
      ],
      [
        "Why does this assignment fail?",
        "const int limit=3; limit=5;",
        "limit is const",
        "5 overflows",
        "Missing namespace",
        "A const integer cannot be reassigned.",
      ],
    ],
    Java: [
      [
        "What does this print?",
        'System.out.print("A" + 1 + 2);',
        "A12",
        "A3",
        "3A",
        "String concatenation proceeds left to right.",
      ],
      [
        "Which exception occurs?",
        "int[] a = new int[2]; int n = a[2];",
        "ArrayIndexOutOfBoundsException",
        "NullPointerException",
        "ArithmeticException",
        "The two elements have indices 0 and 1.",
      ],
      [
        "Fill in the modifier for a class-level field.",
        "private ___ int count;",
        "static",
        "abstract",
        "void",
        "Static fields belong to the class.",
      ],
      [
        "Which literal has type long?",
        "long n = ___;",
        "42L",
        "42.0",
        "42f",
        "The L suffix denotes a long literal.",
      ],
      [
        "What does this evaluate to?",
        '"hello".length()',
        "5",
        "4",
        "6",
        "Each ASCII letter occupies one UTF-16 code unit.",
      ],
      [
        "How should non-null String contents be compared?",
        "boolean same = a == b;",
        "a.equals(b)",
        "a = b",
        "a.compareTo(b) == 1",
        "The equality operator compares references here.",
      ],
    ],
    JavaScript: [
      [
        "What is logged?",
        "console.log([2,4,6].map(x => x/2)[1])",
        "2",
        "1",
        "4",
        "The mapped values are 1, 2, 3. Index 1 is second.",
      ],
      [
        "Why does this throw?",
        "const n = 2; n += 1;",
        "Reassignment of const",
        "Missing semicolon",
        "Unknown operator",
        "Use let for a binding that changes.",
      ],
      [
        "Complete the array test.",
        "Array.___([1])",
        "isArray",
        "has",
        "typeof",
        "Array.isArray checks whether a value is an array.",
      ],
      [
        "Which token tests strict equality?",
        '3 ___ "3"',
        "===",
        "=",
        "==",
        "Strict comparison does not coerce different types.",
      ],
      [
        "What is the type of the returned value?",
        "async function f(){ return 5 }\nf()",
        "Promise",
        "Number",
        "Array",
        "An async function returns a promise.",
      ],
      [
        "What is needed to produce 6 instead of undefined?",
        "const twice = x => { x * 2 }; twice(3)",
        "Add return before x",
        "Use var",
        "Pass a string",
        "A block body requires an explicit return.",
      ],
    ],
    SQL: [
      [
        "What number is returned?",
        "SELECT COUNT(*) FROM (SELECT 1 AS n UNION ALL SELECT 1) AS t;",
        "2",
        "1",
        "0",
        "UNION ALL keeps both rows.",
      ],
      [
        "Why are missing values missed?",
        "SELECT * FROM t WHERE a = NULL;",
        "Use IS NULL",
        "Use == NULL",
        "Add LIMIT 1",
        "Ordinary equality with NULL yields unknown.",
      ],
      [
        "Fill in the grouping clause.",
        "SELECT city, COUNT(*) FROM t ___ city;",
        "GROUP BY",
        "ORDER",
        "JOIN",
        "GROUP BY forms one group per city.",
      ],
      [
        "Which keyword removes duplicate rows?",
        "SELECT ___ city FROM t;",
        "DISTINCT",
        "ALL",
        "EACH",
        "DISTINCT keeps only distinct result rows.",
      ],
      [
        "Which join preserves unmatched left rows?",
        "SELECT * FROM a ___ b ON a.id=b.id;",
        "LEFT JOIN",
        "INNER JOIN",
        "CROSS JOIN",
        "A left join pads missing right columns with NULL.",
      ],
      [
        "Which clause filters aggregate groups?",
        "SELECT team, SUM(n) FROM t GROUP BY team ___ SUM(n)>5;",
        "HAVING",
        "WHERE",
        "ON",
        "HAVING applies after grouping.",
      ],
    ],
    "HTML & CSS": [
      [
        "What text is displayed?",
        "<p>3 + 4</p>",
        "3 + 4",
        "7",
        "34",
        "Paragraph content is literal.",
      ],
      [
        "Repair the declaration.",
        "p { color = red; }",
        "Use a colon",
        "Remove braces",
        "Quote red",
        "A colon separates the property and value.",
      ],
      [
        "Supply replacement text for an image.",
        '<img src="cat.webp" ___="Cat">',
        "alt",
        "href",
        "rel",
        "The alt attribute supplies a text alternative.",
      ],
      [
        "Select all elements of class note.",
        '<p class="note">Read</p>',
        ".note",
        "#note",
        "note",
        "The dot prefix targets a class.",
      ],
      [
        "Which box area does padding occupy?",
        "p { padding: 8px; }",
        "Between content and border",
        "Outside the margin",
        "Inside the text glyphs",
        "Padding separates content from the border.",
      ],
      [
        "Which closing tag repairs this fragment?",
        "<em>Read</i>",
        "</em>",
        "</p>",
        "</strong>",
        "Closing tags match their opening element.",
      ],
    ],
  };
  return bank[lang]!.map(([title, code, answer, b, c, why]) =>
    single(title, answer, [b, c], why, code),
  );
}
export async function library(s: Settings) {
  const { topic, mode, difficulty, count } = s;
  const entry = catalog.find(
    (e) => e.topic === topic && e.category === s.category,
  );
  if (!entry || count > entry.size)
    return refuse(400, "Choose fewer questions or a larger topic.");
  const special = mode === memory || mode === word;
  if (
    (special && entry.type !== "Pairs") ||
    (mode === coding && entry.type !== "Code") ||
    (mode === "Math Rush" && entry.type !== "Math") ||
    (mode === truth && entry.type === "Code")
  )
    return refuse(400, "Choose a compatible topic.");
  let qs: Question[] = [];
  if (entry.type === "Pairs") {
    const pairs = glossary[s.category + "|" + topic]!.split(";").map(
      (x) => x.split(":") as [string, string],
    );
    qs = pairs.map(([term, value]) => {
      const why = term + " — " + value;
      if (special)
        return {
          ...blankQuestion(),
          title: mode === memory ? term : value,
          type: "short" as const,
          answers: [mode === memory ? value : term],
          explanation: why,
          options: [],
        };
      return single(
        "Which entry matches “" + term + "”?",
        value,
        shuffle(pairs.map((x) => x[1]).filter((x) => x !== value)).slice(
          0,
          difficulty === "Easy" ? 2 : 3,
        ),
        why,
      );
    });
  } else if (entry.type === "Code") qs = codeSet(topic);
  else if (["Arithmetic", "Equations", "Arrays", "Binary"].includes(topic)) {
    for (const d of mode === survival ? levels : [difficulty])
      qs.push(
        ...(await deck(
          { ...s, difficulty: d, count: mode === survival ? 20 : 60 },
          crypto.randomUUID(),
        )),
      );
  } else
    qs = Array.from({ length: 60 }, (_, i) =>
      compute(
        topic,
        i +
          10 +
          [0, 70, 200][
            mode === survival ? Math.floor(i / 20) : levels.indexOf(difficulty)
          ]!,
      ),
    );
  if (mode === word)
    shuffle(qs).sort((a, b) => a.answers[0]!.length - b.answers[0]!.length);
  else if (mode !== survival) shuffle(qs);
  const verdicts =
    mode === truth
      ? shuffle(Array.from({ length: count }, (_, i) => i % 2 === 0))
      : [];
  return qs.slice(0, count).map((q, i) => {
    if (mode === truth) {
      const yes = verdicts[i];
      q = {
        ...q,
        type: "boolean",
        title:
          (entry.type === "Pairs"
            ? q.title.slice(q.title.indexOf("“"), -1) + " matches "
            : q.title + " · Proposed answer: ") +
          (yes ? q.answers[0] : q.options.find((x) => x !== q.answers[0])),
        options: ["True", "False"],
        answers: [yes ? "True" : "False"],
      };
    }
    return question.parse({
      ...q,
      difficulty:
        mode === survival ? levels[Math.floor((3 * i) / count)] : difficulty,
      tags: topic,
      source: "Arena 8.1",
    });
  });
}
