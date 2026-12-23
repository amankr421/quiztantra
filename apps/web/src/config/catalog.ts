import {
  Monitor,
  BrainCircuit,
  CodeXml,
  ChartNoAxesCombined,
  Shapes,
  Globe2,
  FlaskConical,
  BookOpen,
  GraduationCap,
  BriefcaseBusiness,
} from "lucide-react";
export const categories = [
  ["Computer Science", Monitor],
  ["Data Science and AI", BrainCircuit],
  ["Programming", CodeXml],
  ["Mathematics and Statistics", ChartNoAxesCombined],
  ["Aptitude and Reasoning", Shapes],
  ["General Knowledge", Globe2],
  ["Science", FlaskConical],
  ["English", BookOpen],
  ["Competitive Examinations", GraduationCap],
  ["Placement Preparation", BriefcaseBusiness],
] as const;
export const planned = {
  "/create": [
    "Quiz Studio",
    "The editor will let you build questions, choose marks and publish a fixed version.",
  ],
  "/ai-studio": [
    "AI Studio",
    "Draft quizzes from notes or a syllabus, then review each question before publication.",
  ],
  "/arena": [
    "Gaming Arena",
    "Private battles and daily challenges are planned. No rooms are open yet.",
  ],
  "/classrooms": [
    "Classrooms",
    "Teachers will be able to assign tests and review submissions for their own classes.",
  ],
} as const;
export const mainLinks = [
  ["Explore Tests", "/tests"],
  ["Create Quiz", "/create"],
  ["AI Studio", "/ai-studio"],
  ["Gaming Arena", "/arena"],
] as const;
export const moreLinks = [
  ["Classrooms", "/classrooms"],
  ["Student dashboard", "/dashboard"],
  ["Privacy", "/privacy"],
  ["FAQ", "/#faq"],
] as const;
export function filterCategories(term: string) {
  return categories.filter(([name]) =>
    name.toLowerCase().includes(term.trim().toLowerCase()),
  );
}
