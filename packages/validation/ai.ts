import { z } from "zod";
import { levels, type Question } from "./studio";
export const counts = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100] as const;
export const methods = [
  "Topic",
  "Custom prompt",
  "Notes",
  "Document",
  "Syllabus",
] as const;
export const languages = ["English", "Hindi", "Roman Hindi"] as const;
export const formats = ["single", "multiple", "boolean", "mixed"] as const;
export const styles = [
  "Conceptual",
  "Numerical",
  "Application",
  "Code Output",
  "Scenario-based",
  "Mixed",
] as const;
export const settings = z.strictObject({
  title: z.string().trim().min(1).max(160),
  subject: z.string().trim().min(1).max(100),
  topic: z.string().trim().max(100).optional(),
  unit: z.string().trim().max(100).optional(),
  subtopics: z.string().trim().max(300).optional(),
  explanationLanguage: z.enum(["Same as question", ...languages]).optional(),
  category: z.int().positive(),
  method: z.enum(methods),
  language: z.enum(languages),
  difficulty: z.enum([...levels, "Mixed"]),
  format: z.enum(formats),
  style: z.enum(styles),
  count: z.int().refine((v) => counts.some((n) => v === n)),
});
export type Settings = z.infer<typeof settings>;
export type Item = { doc: Question; bank?: string };
export type Draft = {
  id: string;
  version: number;
  settings: Settings;
  items: Item[];
  status: string;
  goal: number;
  quiz?: string | null;
  updated: number;
  busy?: boolean;
};
export type Overview = {
  rows: {
    id: string;
    title: string;
    subject: string;
    updated: number;
    status: string;
    language: string;
    difficulty: string;
    size: number;
    goal: number;
  }[];
  processing?: "local" | "cloudflare";
  enabled?: boolean;
  capacity?: boolean;
  quota: number;
  used: number;
  model: string;
  page: number;
  more: boolean;
  global?: { used: number; limit: number };
};
export const initial: Settings = {
  title: "",
  subject: "",
  category: 1,
  method: "Topic",
  language: "English",
  difficulty: "Mixed",
  format: "single",
  style: "Mixed",
  count: 5,
};
