import { z } from "zod";
import { levels, question, normal, type Question } from "./studio";
export const modes = [
  "Quiz Battle",
  "Rapid Fire",
  "Survival",
  "Math Rush",
  "Memory Match",
  "True or False",
  "Word Scramble",
  "Code Challenge",
] as const;
export type Mode = (typeof modes)[number];
export const avatars = [
  "Rocket",
  "Leaf",
  "Crown",
  "Fish",
  "Cat",
  "Bird",
] as const;
export const memory = "Memory Match",
  word = "Word Scramble",
  rapid = "Rapid Fire",
  survival = "Survival",
  truth = "True or False",
  coding = "Code Challenge";
export const totalClock = (mode: Mode) => mode === memory || mode === rapid;
export const soloOnly = (mode: Mode) =>
  mode === memory || mode === word || mode === coding;
export const settings = z
  .strictObject({
    mode: z.enum(modes),
    category: z.string().trim().min(1).max(60),
    topic: z.string().trim().min(1).max(70),
    difficulty: z.enum(levels),
    count: z.int().min(1).max(60),
    seconds: z.int().min(5).max(600),
    capacity: z.int().min(1).max(25),
    public: z.boolean(),
    lives: z.int().min(1).max(10),
    positive: z.number().min(0.01).max(100).multipleOf(0.01),
    negative: z.number().min(0).max(100).multipleOf(0.01),
    shuffle: z.boolean(),
    mix: z.boolean(),
    instant: z.boolean(),
  })
  .refine(
    (s) =>
      (!soloOnly(s.mode) || s.capacity === 1) &&
      (!s.public || s.capacity > 1) &&
      (s.mode !== memory || (s.count >= 2 && s.count <= 8)),
  );
export type Settings = z.infer<typeof settings>;
export const blueprint = z.strictObject({
  title: z.string().trim().min(1).max(90),
  description: z.string().max(500),
  settings,
  items: z.array(question).min(1).max(60),
});
export type Blueprint = z.infer<typeof blueprint>;
export type Spec = Settings & {
  custom: boolean;
  title: string;
  description: string;
  draft?: string;
};
export type Draft = {
  id: string;
  version: number;
  status: string;
  doc: Blueprint;
};
export type Catalog = {
  sources: {
    kind: string;
    id: string;
    title: string;
    version: number;
    size: number;
  }[];
  drafts: (Omit<Draft, "doc"> & { title: string })[];
  topics: {
    language?: string;
    Easy?: number;
    Medium?: number;
    Hard?: number;
    category: string;
    topic: string;
    size: number;
    type: string;
  }[];
};
export type RecordRow = {
  mode: Mode;
  custom: number;
  best: number;
  plays: number;
  wins: number;
};
export function compatibility(mode: Mode, items: Question[]) {
  if (
    new Set(items.map((q) => normal(q.title) + "/" + q.code)).size !==
    items.length
  )
    return "Remove duplicate prompts.";
  if (
    mode === memory &&
    new Set(items.flatMap((q) => [q.title, ...q.answers].map(normal))).size !==
      2 * items.length
  )
    return "Use distinct terms and definitions.";
  for (const [i, q] of items.entries()) {
    const prefix = "Item " + (i + 1) + " · ";
    if (q.image)
      return (
        prefix +
        "Use plain text or code. Embedded images require Practice Studio."
      );
    if (mode === memory || mode === word) {
      if (q.type !== "short") return prefix + "Use short text pairs or words.";
      if (
        mode === word &&
        (!/^[a-z]{3,30}$/i.test(q.answers[0]!) ||
          new Set(normal(q.answers[0]!)).size < 2 ||
          q.answers.some(
            (a) =>
              normal(a).split("").sort().join("") !==
              normal(q.answers[0]!).split("").sort().join(""),
          ))
      )
        return (
          prefix +
          "Use 3–30 letters and alternatives made from the same letters."
        );
    } else if (
      mode === truth
        ? q.type !== "boolean"
        : mode === coding
          ? q.type !== "single" || !q.code
          : q.type !== "single" && q.type !== "boolean"
    )
      return (
        prefix + "Choose compatible single-answer content for " + mode + "."
      );
  }
  return "";
}
