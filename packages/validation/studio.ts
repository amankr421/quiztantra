import { z } from "zod";
import { policy } from "./integrity";
export const kinds = [
  "single",
  "multiple",
  "boolean",
  "number",
  "short",
] as const;
export const levels = ["Easy", "Medium", "Hard"] as const;
export const normal = (v: string) =>
  v.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
const text = (length: number) =>
  z
    .string()
    .trim()
    .max(length)
    .regex(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f]*$/u);
const required = (n: number) => text(n).min(1);
const image = text(90000).refine(
  (s) =>
    !s ||
    /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]{6}XRUJQ[A-Za-z0-9+/]+={0,2}$/.test(
      s,
    ),
  "Use a compressed WebP image",
);
const common = {
  category: z.int().positive(),
  difficulty: z.enum(levels),
  image,
  alt: text(200),
};
const marks = z.number().positive().max(1000);
export const question = z
  .strictObject({
    ...common,
    type: z.enum(kinds),
    title: required(2000),
    options: z.array(required(500)).max(8),
    answers: z.array(required(500)).min(1).max(8),
    explanation: required(3000),
    marks,
    tags: text(250),
    source: text(500),
    code: z
      .string()
      .max(3000)
      .refine((v) => !v.includes(String.fromCharCode(0))),
    math: text(500),
  })
  .superRefine((q, c) => {
    const error = (message: string) => c.addIssue({ code: "custom", message });
    const opts = q.options.map(normal),
      answers = q.answers.map(normal);
    if (q.image && !q.alt) error("Describe the image");
    if (
      new Set(opts).size !== opts.length ||
      new Set(answers).size !== answers.length
    )
      error("Remove repeated options or answers");
    if (q.type === "number" || q.type === "short") {
      if (opts.length) error("Remove choice options");
      if (
        q.type === "number" &&
        (answers.length !== 1 ||
          !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(answers[0]!) ||
          !Number.isFinite(Number(answers[0])))
      )
        error("Enter one finite numerical answer");
    } else {
      if (q.type === "boolean" && opts.join("|") !== "true|false")
        error("Use True and False in that order");
      if (opts.length < 2 || !answers.every((a) => opts.includes(a)))
        error("Use at least two options and match each answer to an option");
      if (q.type === "multiple" ? answers.length < 2 : answers.length !== 1)
        error("Check the number of correct choices");
    }
  });
export type Question = z.infer<typeof question>;
export const blankQuestion = (category = 5): Question => ({
  category,
  difficulty: "Easy",
  type: "single",
  title: "",
  options: ["", ""],
  answers: [],
  explanation: "",
  marks: 1,
  tags: "",
  source: "",
  code: "",
  math: "",
  image: "",
  alt: "",
});
export const item = z.strictObject({
  id: z.uuid(),
  version: z.int().positive(),
  marks,
});
const time = z.int().nonnegative().max(4102444800);
export const quiz = z
  .strictObject({
    ...common,
    title: text(160),
    description: text(1200),
    instructions: text(2000),
    duration: z.int().min(1).max(1440),
    timer: z.int().min(0).max(86400),
    penalty: z.number().min(0).max(1000),
    pass: z.number().min(0).max(100000),
    attempts: z.int().min(1).max(100),
    integrity: policy.optional(),
    shuffle: z.boolean(),
    mix: z.boolean(),
    forward: z.boolean(),
    feedback: z.enum(["instant", "submission", "manual"]),
    opens: time,
    closes: time,
    access: z.enum(["private", "unlisted", "public"]),
    participants: text(4000),
    items: z.array(item).max(50),
  })
  .refine(
    (q) => new Set(q.items.map((i) => i.id)).size === q.items.length,
    "A question can appear only once",
  );
export type Quiz = z.infer<typeof quiz>;
export type Doc = Quiz | Question;
export const blankQuiz = (category = 5): Quiz => ({
  category,
  difficulty: "Easy",
  title: "Untitled quiz",
  description: "",
  instructions: "",
  image: "",
  alt: "",
  duration: 30,
  timer: 0,
  penalty: 0,
  pass: 0,
  attempts: 1,
  shuffle: false,
  mix: false,
  forward: false,
  feedback: "submission",
  opens: 0,
  closes: 0,
  access: "private",
  participants: "",
  items: [],
});
export const grants = (q: Quiz) =>
  q.participants.split(/[\s,]+/).filter(Boolean);
export function publishIssue(q: Quiz) {
  if (!q.title || !q.items.length)
    return "Add a title and at least one question.";
  if (q.image && !q.alt) return "Describe the cover image.";
  if (q.pass > q.items.reduce((sum, i) => sum + i.marks, 0))
    return "Passing marks exceed the total.";
  if (q.timer > q.duration * 60)
    return "The question timer exceeds the quiz duration.";
  if (q.closes && q.closes <= Math.max(q.opens, Date.now() / 1000))
    return "Choose a future closing time after opening.";
  if (
    q.access === "private" &&
    grants(q).some((v) => !z.uuid().safeParse(v).success)
  )
    return "Use participant account IDs from Settings.";
  return "";
}
export type Term = {
  id: number;
  parent: number | null;
  name: string;
  depth: number;
  description?: string;
  position?: number;
  retired: number;
};
export type Work<T = Doc> = {
  editor?: string;
  reviewer?: string;
  id: string;
  version: number;
  doc: T;
  archived: number;
  state: string | null;
  reason: string | null;
  published: number | null;
  release: string | null;
  publishedAccess: string | null;
};
export function issue(e: z.ZodError) {
  return e.issues
    .slice(0, 4)
    .map((x) => [x.path.join("."), x.message].filter(Boolean).join(" — "))
    .join(". ");
}
