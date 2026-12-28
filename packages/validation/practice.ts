import { z } from "zod";
import type { Progress, Summary, Prompt, Solution } from "./exam";
import { question } from "./studio";
const short = z.string().trim().max(100);
export const config = z.strictObject({
  title: z.string().trim().min(1).max(160),
  subject: short,
  topic: short,
  unit: short,
  subtopics: z.string().trim().max(300),
  mode: z.enum(["Learning", "Mock test"]),
  marks: z.number().min(0.001).max(1000),
  penalty: z.number().min(0).max(1000),
  pass: z.number().min(0).max(100000).nullable(),
  minutes: z.int().min(0).max(1440),
  forward: z.boolean(),
  instant: z.boolean(),
  shuffle: z.boolean(),
  mix: z.boolean(),
});
export type Config = z.infer<typeof config>;
export const defaults: Config = {
  title: "Personal practice",
  subject: "",
  topic: "",
  unit: "",
  subtopics: "",
  mode: "Learning",
  marks: 1,
  penalty: 0,
  pass: null,
  minutes: 0,
  forward: false,
  instant: true,
  shuffle: false,
  mix: false,
};
export const filters = [
  "All",
  "Correct",
  "Incorrect",
  "Skipped",
  "Bookmarked",
] as const;
const id = z.uuid();
export const source = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("AI"),
    id,
    version: z.int().positive(),
    selected: z.array(z.int().min(0).max(99)).min(1).max(100),
  }),
  z.strictObject({
    kind: z.literal("Official"),
    ids: z.array(id).min(1).max(100),
  }),
  z.strictObject({ kind: z.literal("Bank"), ids: z.array(id).min(1).max(100) }),
  z.strictObject({ kind: z.literal("Quiz"), id }),
  z.strictObject({
    kind: z.literal("Manual"),
    items: z.array(question).min(1).max(100),
  }),
  z.strictObject({ kind: z.literal("Retry"), id, filter: z.enum(filters) }),
]);
export type Source = z.infer<typeof source>;
export type State = Progress & {
  spent: number[];
  bookmarks: boolean[];
  paused: number;
  revealed: boolean[];
};
export type Answer = Prompt & Solution & { topic: string };
export type Group = { name: string; correct: number; total: number };
export type Result = Summary & {
  earned: number;
  deducted: number;
  topics: Group[];
  levels: Group[];
  bookmarks: number;
};
export type Session = {
  state: State;
  settings: Config;
  now: number;
  prompt?: Prompt;
  feedback?: Solution;
  review?: Answer[];
  summary?: Result;
  shared: boolean;
};
export type History = {
  rows: {
    id: string;
    settings: Config;
    updated: number;
    paused: number;
    size: number;
    summary: Result | null;
  }[];
  total: number;
  accuracy: number;
  more: boolean;
  weak: Group[];
  bookmarks: number;
};
export type Shared = Pick<
  Summary,
  | "total"
  | "score"
  | "accuracy"
  | "percentage"
  | "correct"
  | "incorrect"
  | "blank"
  | "elapsed"
>;
export function outcome(points: number, attempted: boolean) {
  return attempted ? (points > 0 ? "Correct" : "Incorrect") : "Skipped";
}
export function summaryText(s: Shared) {
  return (
    "QuizTantra · " +
    s.score +
    " / " +
    s.total +
    " marks (" +
    s.percentage +
    "%) · " +
    s.accuracy +
    "% accuracy · " +
    s.correct +
    " correct · " +
    s.incorrect +
    " incorrect · " +
    s.blank +
    " skipped · " +
    s.elapsed +
    "s"
  );
}
