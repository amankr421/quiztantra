import type { Question, Quiz } from "./studio";
import type { Trail } from "./integrity";
export type Prompt = Pick<
  Question,
  | "type"
  | "title"
  | "marks"
  | "options"
  | "math"
  | "code"
  | "image"
  | "alt"
  | "difficulty"
>;
export type Item = {
  index: number;
  order: number[];
  value: string[];
  marked: boolean;
  visited: boolean;
  left: number;
  locked: boolean;
};
export type Progress = {
  integrity?: Trail;
  id: string;
  rev: number;
  current: number;
  started: number;
  deadline: number;
  since: number;
  finished: number;
  items: Item[];
};
export type Command = {
  rev: number;
  value: string[];
  marked: boolean;
  next?: number;
  submit?: boolean;
  check?: boolean;
};
export type Summary = {
  score: number;
  total: number;
  correct: number;
  incorrect: number;
  blank: number;
  percentage: number;
  accuracy: number;
  passed: boolean;
  elapsed: number;
};
export type Solution = {
  answers: string[];
  explanation: string;
  points: number;
};
export type Rules = Pick<
  Quiz,
  "title" | "forward" | "timer" | "feedback" | "pass" | "penalty" | "integrity"
>;
export type View = {
  room?: string;
  automatic?: boolean;
  state: Progress;
  now: number;
  rules: Rules;
  prompt?: Prompt;
  checked?: Solution;
  summary?: Summary;
  review?: (Prompt & Solution)[];
  conflict?: boolean;
};
export type Entry = {
  integrity?: Trail;
  id: string;
  title: string;
  ordinal: number;
  started: number;
  finished: number | null;
  version: number;
  name: string;
  summary: Summary | null;
  released: number | null;
  release: string;
};
export type RecordsPage = {
  rows: Entry[];
  more: boolean;
  stats?: { count: number; mean: number | null; passed: number | null };
};
