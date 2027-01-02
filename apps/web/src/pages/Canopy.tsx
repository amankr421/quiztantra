import { useState, useEffect, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import * as Tooltip from "@radix-ui/react-tooltip";
import {
  LayoutDashboard,
  Users,
  Library,
  GraduationCap,
  Gamepad2,
  Sparkles,
  Flag,
  Settings,
  ShieldCheck,
  PanelLeft,
  Moon,
  Sun,
  ChevronDown,
  ArrowUpRight,
  LogOut,
  X,
  Search,
  Bell,
  ChevronRight,
  Menu,
} from "lucide-react";
import { api, refresh, type Account } from "@/lib/session";
import { useTheme } from "@/hooks/useTheme";
import { Notices } from "@/components/Community";
import "./canopy.css";

type Group = {
  name: string;
  icon: typeof Users;
  items: Record<string, string>;
};
const groups: Group[] = [
  { name: "Overview", icon: LayoutDashboard, items: { overview: "Overview" } },
  { name: "Users", icon: Users, items: { users: "Users" } },
  {
    name: "Content management",
    icon: Library,
    items: {
      bank: "Question Bank",
      packs: "Publication",
      quizzes: "Quizzes",
      categories: "Categories and topics",
    },
  },
  {
    name: "Examinations",
    icon: GraduationCap,
    items: {
      exams: "Attempts and results",
      live: "Live rooms",
      seats: "Participant results",
    },
  },
  {
    name: "Learning & gaming",
    icon: Gamepad2,
    items: {
      practice: "Practice Studio",
      games: "Gaming Arena",
      designs: "Custom games",
      rewards: "Rankings and XP",
      board: "Leaderboards",
    },
  },
  {
    name: "AI Studio",
    icon: Sparkles,
    items: { ai: "Usage", provider: "Provider and limits" },
  },
  {
    name: "Reports & moderation",
    icon: Flag,
    items: {
      moderation: "Moderation",
      review: "Content review",
      reports: "Reports",
      announcements: "Announcements",
    },
  },
  {
    name: "Platform settings",
    icon: Settings,
    items: { settings: "Platform settings" },
  },
  {
    name: "Security & audit logs",
    icon: ShieldCheck,
    items: { security: "Account security", audit: "Audit logs" },
  },
];
export const href = (key: string) =>
  key === "security"
    ? "/settings"
    : "/admin?view=" +
      (["designs", "board", "rewards"].includes(key)
        ? "games&tab=" + key
        : key === "seats"
          ? "live&tab=seats"
          : key);
export function useSection(user: Account) {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search),
    view = params.get("view") || "overview",
    tab = params.get("tab") || "";
  const requested =
    pathname !== "/admin"
      ? "security"
      : (view === "live" && tab === "seats") ||
          (view === "games" && ["designs", "rewards", "board"].includes(tab))
        ? tab
        : view;
  const permission = (k: string) =>
    k === "settings"
      ? "platform.manage"
      : k === "audit"
        ? "audit.read"
        : k === "users"
          ? "users.read"
          : ["reports", "moderation", "review"].includes(k)
            ? "content.review"
            : "operations.read";
  const sections = groups
    .map((g) => ({
      ...g,
      links: Object.entries(g.items).filter(
        ([k]) => k === "security" || user.permissions.includes(permission(k)),
      ),
    }))
    .filter((g) => g.links.length);
  const group =
    sections.find((g) => g.links.some(([k]) => k === requested)) ??
    sections[0]!;
  const [area, title] =
    group.links.find(([k]) => k === requested) ?? group.links[0]!;
  return {
    sections,
    group,
    area,
    title,
    requested: !params.has("view") && pathname === "/admin" ? area : requested,
  };
}
export function Drawer({
  title,
  close,
  children,
  kind = "",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  kind?: string;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="cp-shade" />
        <Dialog.Content
          aria-describedby={undefined}
          className={"canopy cp-drawer workspace studio op-grid " + kind}
        >
          <div className="cp-drawer-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label="Close panel">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Alerts({ user }: { user: Account }) {
  const allowed =
    user.permissions.includes("content.review") &&
    user.permissions.includes("operations.read");
  const info = useQuery({
    queryKey: ["overview", user.id, "alerts"],
    queryFn: () =>
      api<{ counts: Record<string, number> }>("admin/overview?section=alerts"),
    enabled: allowed,
    staleTime: 30000,
  });
  return (
    <>
      {allowed ? (
        <div className="cp-alerts">
          {info.error ? (
            <p role="alert">Could not load pending items.</p>
          ) : info.data ? (
            <>
              <Link to={href("reports")}>
                Open reports <b>{info.data.counts.open_reports ?? 0}</b>
              </Link>
              <Link to={href("moderation")}>
                Pending reviews <b>{info.data.counts.pending ?? 0}</b>
              </Link>
            </>
          ) : (
            <p role="status">Loading counts…</p>
          )}
        </div>
      ) : (
        user.permissions.includes("content.review") && (
          <Link to={href("moderation")}>Open moderation queue</Link>
        )
      )}
      <h3>Platform announcements</h3>
      <Notices panel />
    </>
  );
}
export default function Canopy({
  user,
  children,
}: {
  user: Account;
  children: ReactNode;
}) {
  const { sections, area, group, title } = useSection(user);
  const { key } = useLocation(),
    navigate = useNavigate(),
    { dark, toggle } = useTheme();
  const [compact, collapse] = useState(false),
    [expanded, expand] = useState(group.name),
    [panel, open] = useState(""),
    [q, query] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    open("");
    expand(group.name);
    query("");
  }, [key, group.name]);
  const role = user.role.replaceAll("_", " ");
  async function logout() {
    if (busy) return;
    wait(true);
    fail(false);
    try {
      await api("auth/logout", {});
      await refresh();
      navigate("/admin/login", { replace: true });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const rail = (small: boolean) => (
    <div className="cp-rail">
      <Link className="cp-logo" to="/admin" aria-label="QuizTantra Admin">
        <img alt="" src="/orbit-symbol-dark.svg" />
        {!small && (
          <span>
            QuizTantra <em>Admin</em>
          </span>
        )}
      </Link>
      <nav aria-label="Administration">
        {sections.map(({ name, icon: Icon, links }, i) => {
          const active = group.name === name,
            has = links.length > 1,
            show = expanded === name && !small;
          const main = (
            <>
              <Icon size={18} />
              {!small && name}
            </>
          );
          return (
            <div key={name}>
              {!small &&
                (i === 0 ||
                  name === "Content management" ||
                  name === "Reports & moderation") && (
                  <small>
                    {!i
                      ? "Workspace"
                      : name === "Content management"
                        ? "Platform"
                        : "Management"}
                  </small>
                )}
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  {has && !small ? (
                    <button
                      className={active ? "current" : ""}
                      aria-expanded={show}
                      onClick={() => expand(show ? "" : name)}
                    >
                      {main}
                      <ChevronDown size={15} />
                    </button>
                  ) : (
                    <Link
                      aria-label={name}
                      aria-current={active ? "page" : undefined}
                      className={active ? "current" : ""}
                      to={href(links[0]![0])}
                    >
                      {main}
                    </Link>
                  )}
                </Tooltip.Trigger>
                {small && (
                  <Tooltip.Portal>
                    <Tooltip.Content
                      className="cp-tip"
                      side="right"
                      sideOffset={8}
                    >
                      {name}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                )}
              </Tooltip.Root>
              {has && show && (
                <div className="cp-children">
                  {links.map(([k, n]) => (
                    <Link
                      key={k}
                      aria-current={area === k ? "page" : undefined}
                      to={href(k)}
                    >
                      {n}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="cp-bottom">
        <Link to="/" title="Visit website" aria-label="Visit website">
          <ArrowUpRight size={18} />
          {!small && "Visit website"}
        </Link>
        <button
          title="Sign out"
          aria-label="Sign out"
          disabled={busy}
          onClick={logout}
        >
          <LogOut size={18} />
          {!small && "Sign out"}
        </button>
      </div>
    </div>
  );
  const links = sections.flatMap((s) => s.links);
  return (
    <Tooltip.Provider delayDuration={200}>
      <div className="canopy cp-frame" data-compact={compact}>
        <aside>{rail(compact)}</aside>
        <div className="cp-body">
          <header className="cp-head">
            <button
              className="cp-desktop"
              aria-label="Toggle sidebar"
              aria-expanded={!compact}
              onClick={() => collapse(!compact)}
            >
              <PanelLeft size={20} />
            </button>
            <button
              className="cp-mobile"
              aria-label="Open admin navigation"
              onClick={() => open("Navigation")}
            >
              <Menu size={21} />
            </button>
            <div className="cp-crumb">
              <span>Administration</span>
              <ChevronRight size={15} />
              <b>{title}</b>
            </div>
            <button
              className="cp-search"
              aria-label="Search admin"
              onClick={() => open("Search admin")}
            >
              <Search size={18} />
              <span>Search admin</span>
            </button>
            <button
              aria-label="Notifications"
              onClick={() => open("Notifications")}
            >
              <Bell size={19} />
            </button>
            <button
              aria-label={
                dark ? "Switch to light theme" : "Switch to dark theme"
              }
              onClick={toggle}
            >
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Dropdown.Root>
              <Dropdown.Trigger className="cp-profile">
                <b aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</b>
                <span>
                  {user.name}
                  <small>{role}</small>
                </span>
                <span className="sr-only">Admin profile</span>
                <ChevronDown size={16} />
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  align="end"
                  className="cp-menu"
                  sideOffset={10}
                >
                  <Dropdown.Label>
                    {user.name} · {role}
                  </Dropdown.Label>
                  <Dropdown.Item asChild>
                    <Link to="/settings">
                      <ShieldCheck size={17} />
                      Account Security
                    </Link>
                  </Dropdown.Item>
                  <Dropdown.Item asChild>
                    <Link to="/">
                      <ArrowUpRight size={17} />
                      Visit Website
                    </Link>
                  </Dropdown.Item>
                  <Dropdown.Item disabled={busy} onSelect={logout}>
                    <LogOut size={17} />
                    Sign Out
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          </header>
          {error && (
            <p role="alert">
              Sign out failed. Check your connection and retry.
            </p>
          )}
          <div className="cp-content">{children}</div>
        </div>
        {panel && (
          <Drawer
            title={panel}
            close={() => open("")}
            kind={panel === "Navigation" ? "cp-nav-panel" : ""}
          >
            {panel === "Navigation" ? (
              rail(false)
            ) : panel === "Notifications" ? (
              <Alerts user={user} />
            ) : (
              <>
                <label>
                  Find a page or record
                  <input
                    autoComplete="off"
                    type="search"
                    className="field"
                    maxLength={100}
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                </label>
                <div className="cp-results">
                  {links
                    .filter(([, name]) =>
                      name.toLowerCase().includes(q.trim().toLowerCase()),
                    )
                    .map(([k, name]) => (
                      <Link key={k} to={href(k)}>
                        {name}
                        <ChevronRight size={16} />
                      </Link>
                    ))}
                  {q.trim() && (
                    <>
                      <h3>Search records in</h3>
                      {links
                        .filter(
                          ([k]) =>
                            ![
                              "overview",
                              "settings",
                              "security",
                              "packs",
                              "provider",
                              "board",
                              "review",
                            ].includes(k),
                        )
                        .map(([k, name]) => (
                          <Link
                            key={k}
                            state={{ adminSearch: q.trim() }}
                            to={href(k)}
                          >
                            {name}
                            <Search size={16} />
                          </Link>
                        ))}
                    </>
                  )}
                </div>
              </>
            )}
          </Drawer>
        )}
      </div>
    </Tooltip.Provider>
  );
}
