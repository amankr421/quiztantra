// Secondary subject membership for already authored assessments. A question
// keeps its primary taxonomy and can only contribute once per draw.
const stats = ["summary-hi", "summaries", "spaces", "applied-stats"];
const grammar = ["grammar-easy", "grammar-medium", "grammar-hard"];
const linear = [
  "linear-en1",
  "linear-en2",
  "linear-en3",
  "linear-hi1",
  "linear-hi2",
  "applied-linear",
];
const teaching = ["applied-math", "applied-reason", "applied-verbal"];
export const subjectPacks = new Map<string, string[]>([
  [
    "Computer Science Fundamentals",
    ["systems-easy", "systems-medium", "systems-hard", "applied-gate"],
  ],
  ["Operating Systems", ["systems-medium"]],
  ["Computer Networks", ["systems-easy"]],
  ["Data Science", stats],
  ["Statistics", ["applied-ds"]],
  ["Logical Reasoning", ["applied-ssc"]],
  ["English and Verbal Ability", ["applied-grammar", ...grammar]],
  [
    "General Knowledge",
    [
      "applied-civic",
      "applied-history",
      "applied-geo",
      "applied-core-geo",
      "applied-core-history",
    ],
  ],
  [
    "General Science",
    ["applied-truth", "applied-physics", "applied-core-physics"],
  ],
  ["Grammar", grammar],
  ["Algebra", ["applied-eq", ...linear]],
  ["Equations", linear],
  ["Linear equations", linear],
  [
    "Banking",
    ["applied-apt", "applied-reason", "applied-verbal", "applied-cuet"],
  ],
  [
    "Railway",
    ["applied-apt", "applied-reason", "applied-science", "applied-gk"],
  ],
  [
    "SSC",
    ["aptitude-easy", "aptitude-medium", "aptitude-hard", "applied-verbal"],
  ],
  [
    "GATE",
    ["applied-dsa", "applied-os", "applied-net", "applied-c", "applied-sql"],
  ],
  ["UPSC", ["applied-geo", "applied-history", "applied-gk", "applied-reason"]],
  ["CTET", ["applied-stet", ...teaching]],
  ["STET", ["applied-ctet", ...teaching]],
  ["CUET", ["applied-apt", "applied-verbal", "applied-reason", "applied-gk"]],
]);
export const coreSubjects = [
  "Computer Science Fundamentals",
  "C programming",
  "C++ and OOP",
  "Java",
  "Python",
  "Data Structures and Algorithms",
  "DBMS and SQL",
  "Operating Systems",
  "Computer Networks",
  "Web Development",
  "Data Science",
  "AI and ML theory",
  "Data Mining and Warehousing",
  "Cloud Computing",
  "Cyber Security",
  "IoT and Embedded Systems",
  "Quantitative Aptitude",
  "Logical Reasoning",
  "Mathematics",
  "English and Verbal Ability",
  "General Knowledge",
  "General Science",
];
export const assessedSubjects = [
  ...coreSubjects,
  "Statistics",
  "Grammar",
  "Algebra",
  "Equations",
  "Linear equations",
  "Physics",
  "Geography",
  "History",
  "Placement preparation",
  "Banking",
  "Railway",
  "SSC",
  "GATE",
  "UPSC",
  "CTET",
  "STET",
  "CUET",
];
