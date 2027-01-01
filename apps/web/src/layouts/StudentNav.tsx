import { NavLink } from "react-router";
import { useState } from "react";
import {
  LayoutDashboard,
  Compass,
  Dumbbell,
  Gamepad2,
  NotebookPen,
  Sparkles,
  LibraryBig,
  ChartColumn,
  Bookmark,
  BookOpenCheck,
  Goal,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  History,
  FileChartColumn,
  Radio,
  Layers,
  type LucideIcon,
} from "lucide-react";

export const sections: [string, [string, string, LucideIcon][]][] = [
  [
    "Learn",
    [
      ["Dashboard", "/dashboard", LayoutDashboard],
      ["Explore Tests", "/tests", Compass],
      ["Practice Studio", "/practice", Dumbbell],
      ["Gaming Arena", "/arena", Gamepad2],
      ["Live rooms", "/rooms", Radio],
    ],
  ],
  [
    "Create",
    [
      ["Quiz Studio", "/create", NotebookPen],
      ["AI Studio", "/ai-studio", Sparkles],
      ["Question Bank", "/bank", LibraryBig],
    ],
  ],
  [
    "My progress",
    [
      ["Analytics", "/analytics", ChartColumn],
      ["Subjects", "/analytics/subjects", Layers],
      ["Test History", "/history", History],
      ["Bookmarks", "/bookmarks", Bookmark],
      ["Mistake Notebook", "/revision", BookOpenCheck],
      ["Goals", "/goals", Goal],
      ["Reports", "/progress", FileChartColumn],
    ],
  ],
  ["Account", [["Settings", "/settings", Settings]]],
];
export function StudentNav() {
  const [small, toggle] = useState(() => {
    try {
      return localStorage.getItem("qt-rail") === "1";
    } catch {
      return false;
    }
  });
  const Icon = small ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className="rail" data-small={small}>
      <div>
        <button
          aria-label={small ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!small}
          onClick={() => {
            toggle(!small);
            try {
              localStorage.setItem("qt-rail", small ? "0" : "1");
            } catch {
              /* optional */
            }
          }}
        >
          <span>Collapse sidebar</span>
          <Icon size={19} />
        </button>
        <nav aria-label="My learning">
          {sections.map(([title, links]) => (
            <div key={title}>
              <strong>{title}</strong>
              {links.map(([name, path, I]) => (
                <NavLink
                  to={path}
                  end
                  key={path}
                  aria-label={name}
                  title={small ? name : undefined}
                >
                  <I size={18} />
                  <span>{name}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
