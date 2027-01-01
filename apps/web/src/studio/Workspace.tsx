import { NavLink } from "react-router";
import {
  LayoutDashboard,
  LibraryBig,
  Files,
  Sparkles,
  BookOpen,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import "./studio.css";
import "./maker.css";
export function StudioLinks({ review = false }: { review?: boolean }) {
  return (
    <nav className="maker-links" aria-label="Studio tools">
      {(
        [
          ["Dashboard", "/dashboard", LayoutDashboard],
          ["My quizzes", "/create", Files],
          ["Question bank", "/bank", LibraryBig],
          ["AI Studio", "/ai-studio", Sparkles],
          ["Published library", "/library", BookOpen],
          ["Moderation", "/moderation", ShieldCheck],
        ] as const
      ).map(([label, href, I]) =>
        !review && href === "/moderation" ? null : (
          <NavLink to={href} key={href}>
            <I size={16} />
            {label}
          </NavLink>
        ),
      )}
    </nav>
  );
}
export function StudioHeading({
  title,
  hint,
  icon: Icon,
  children,
}: {
  title: string;
  hint: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="maker-title">
      <div>
        <h1>
          <Icon />
          {title}
        </h1>
        <p>{hint}</p>
      </div>
      <div className="maker-actions">{children}</div>
    </div>
  );
}
