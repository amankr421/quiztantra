import { modes, type RecordRow, type Spec } from "./arcade";
import { z } from "zod";
import { levels } from "./studio";
import type { Prompt } from "./exam";
export const topics = {
  Mathematics: ["Arithmetic", "Equations"],
  Computing: ["Binary", "Arrays"],
} as const;
export const counts = [5, 10, 15, 20, 30];
export const clocks = [5, 10, 15, 20, 30, 45, 60];
export const config = z
  .strictObject({
    category: z.enum(["Mathematics", "Computing"]),
    topic: z.string(),
    difficulty: z.enum(levels),
    count: z.int().refine((n) => counts.includes(n)),
    seconds: z.int().refine((n) => clocks.includes(n)),
    capacity: z.int().min(2).max(25),
    public: z.boolean(),
  })
  .refine((v) => topics[v.category].some((t) => t === v.topic));
export type Rules = Omit<z.infer<typeof config>, "category"> & {
  category: string;
  spec?: Spec;
};
export const pass = z.string().max(80);
export const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^(?:[A-F0-9]{12,32}|[A-HJ-NP-Z2-9]{8})$/);
export const move = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("flip"),
    card: z.int().min(0).max(15),
    turn: z.int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("guess"),
    text: z.string().trim().min(1).max(32),
    round: z.int(),
  }),
  z.strictObject({ action: z.literal("hint"), round: z.int() }),
  z.strictObject({ action: z.literal("join"), password: pass }),
  z.strictObject({ action: z.literal("ready"), ready: z.boolean() }),
  z.strictObject({ action: z.enum(["start", "leave"]) }),
  z.strictObject({ action: z.literal("remove"), alias: z.string().max(32) }),
  z.strictObject({
    action: z.literal("answer"),
    round: z.int().nonnegative(),
    choice: z.int().min(0).max(7),
  }),
]);
export type Move = z.infer<typeof move>;
export const daily = {
  category: "Mathematics",
  topic: "Arithmetic",
  difficulty: "Medium",
  count: 5,
  seconds: 20,
  capacity: 1,
  public: false,
} satisfies Rules;
export const rewards = {
  correct: 5,
  practice: 10,
  battle: 25,
  win: 25,
  daily: 100,
  level: 250,
};
export const subjects = [
  "Mathematics",
  "Computing",
  "Computer Science",
  "Programming",
  "Data Science",
  "Science",
  "General Knowledge",
  "English",
  "Logical Reasoning",
  "History",
  "Geography",
  "Aptitude",
] as const;
export const boards = [
  "Daily",
  "Weekly",
  "Monthly",
  "All time",
  ...subjects,
  "Daily Challenge",
  "Battles",
  ...modes,
  ...modes.map((m) => "Custom " + m),
] as const;
export type Board = {
  rows: { alias: string; position: number; points: number }[];
  mine: number | null;
  more: boolean;
};
export type Listing = {
  code: string;
  config: Rules;
  locked: number;
  seats: number;
  phase: string;
};
export type Game = {
  invite?: string;
  feedback?: string;
  cards?: { visible?: string; matched: boolean }[];
  turn?: number;
  hint?: string;
  code: string;
  config: Rules;
  ranked: boolean;
  locked: boolean;
  phase: "lobby" | "playing" | "finished" | "closed";
  host: boolean;
  me: string;
  now: number;
  until: number;
  round: number;
  start: number;
  choice?: number;
  prompt?: Prompt;
  players: {
    alias: string;
    ready: boolean;
    answered: boolean;
    score: number;
    avatar?: string;
    streak: number;
    best: number;
    lives: number;
    hints: number;
    moves: number;
    hits: number;
    attempts: number;
    elapsed: number;
    outcome: string;
    xp: number;
  }[];
  review?: {
    code?: string;
    title: string;
    answer: string;
    chosen?: string;
    why: string;
  }[];
};
export const achievements = [
  "First practice",
  "First battle",
  "First win",
  "10 wins",
  "100 questions",
  "500 questions",
  "Perfect score",
  "3 day streak",
  "7 day streak",
  "30 day streak",
  ...modes.map((m) => m + " · First point"),
];
export type Profile = {
  daily: Rules;
  alias: string;
  avatar: string;
  previousBest?: number | null;
  unlocked?: string[];
  records: RecordRow[];
  xp: number;
  wins: number;
  losses: number;
  draws: number;
  accuracy: number;
  streak: number;
  longest: number;
  days: number;
  questions: number;
  badges: string[];
  active: Listing[];
  open: Listing[];
  today: string;
  played: boolean;
  history: {
    event: string;
    kind: string;
    category: string;
    day: string;
    hits: number;
    total: number;
    outcome: string;
    xp: number;
  }[];
  more: boolean;
};
