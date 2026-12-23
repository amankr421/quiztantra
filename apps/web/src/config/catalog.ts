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
  "/login": [
    "Log in",
    "Account access will open when secure sign-in is available.",
  ],
  "/register": [
    "Get started",
    "Registration is in development. You can try the public samples without an account.",
  ],
  "/forgot-password": [
    "Reset password",
    "Password recovery will open alongside sign-in.",
  ],
  "/dashboard": [
    "Student dashboard",
    "Your attempt history and revision topics will appear here once learning records are available.",
  ],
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
  "/admin": [
    "Administration",
    "This public preview has no administrative access.",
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
