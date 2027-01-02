import { DeveloperCredit } from "./DeveloperCredit";
import { Orbit } from "@/components/Orbit";
import { Notices } from "@/components/Community";
import { Link, Outlet, useLocation } from "react-router";
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Moon, Sun, Menu, X, ChevronDown, ArrowUpRight } from "lucide-react";
import { mainLinks, moreLinks } from "@/config/catalog";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/common";

function Brand() {
  return (
    <Link className="brand" to="/">
      <Orbit />
    </Link>
  );
}
function Switch() {
  const { dark, toggle } = useTheme();
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={toggle}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content sideOffset={5} className="tip">
            {label}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
import { useSession, api, refresh, isAdmin, type Account } from "@/lib/session";
import { useNavigate, NavLink } from "react-router";
import { sections } from "./StudentNav";
import {
  BadgeCheck,
  LogOut,
  UserRound,
  History,
  ShieldCheck,
  Settings,
  LayoutDashboard,
} from "lucide-react";
import "./navigation.css";

function ProfileMenu({ user }: { user: Account }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(false);
  const names = user.name.trim().split(/\s+/);
  const initials = names
    .slice(0, 2)
    .map((n) => Array.from(n)[0])
    .join("")
    .toUpperCase();
  async function logout() {
    if (busy) return;
    setBusy(true);
    fail(false);
    try {
      await api("auth/logout", {});
      await refresh();
      nav("/login", { replace: true });
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dropdown.Root>
      <Dropdown.Trigger className="profile-trigger">
        <b>{initials}</b>
        <span>{names[0]}</span>
        <span className="sr-only">Account menu for {user.name}</span>
        <ChevronDown size={15} />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="end"
          sideOffset={10}
          collisionPadding={10}
          className="popover profile-list"
        >
          <Dropdown.Label>
            {user.name}
            <small>
              {user.verified ? (
                <>
                  <BadgeCheck size={16} /> Email verified
                </>
              ) : (
                "Email unverified"
              )}
            </small>
          </Dropdown.Label>
          {(
            [
              ["Dashboard", "/dashboard", LayoutDashboard],
              ["Profile", "/settings#profile", UserRound],
              ["Test History", "/history", History],
              ["Settings", "/settings", Settings],
              ["Administration", "/admin", ShieldCheck],
            ] as const
          ).map(([label, path, I]) =>
            path === "/admin" && !isAdmin(user) ? null : (
              <Dropdown.Item asChild key={path}>
                <Link to={path}>
                  <I size={17} />
                  {label}
                </Link>
              </Dropdown.Item>
            ),
          )}
          <Dropdown.Item
            disabled={busy}
            onSelect={(e) => {
              e.preventDefault();
              void logout();
            }}
          >
            <LogOut size={17} />
            {busy ? "Signing out…" : "Log Out"}
          </Dropdown.Item>
          {error && <p role="alert">Could not sign out. Try again.</p>}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
function Drawer() {
  const { data: user } = useSession();
  const links = user
    ? [
        ...sections.flatMap(([, links]) =>
          links.map(([label, url]) => [label, url] as const),
        ),
        moreLinks[1],
        ...moreLinks.slice(3),
        ["Published library", "/library"] as const,
      ]
    : [
        ...mainLinks,
        ...moreLinks,
        ...(user === null
          ? [["Log In", "/login"] as const, ["Sign Up", "/register"] as const]
          : []),
      ];
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button
          className="mobile"
          variant="ghost"
          size="icon"
          aria-label="Open menu"
        >
          <Menu />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content className="drawer">
          <div className="flex justify-between items-center">
            <Dialog.Title>
              <Orbit />
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button size="icon" variant="ghost" aria-label="Close menu">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description>
            {user?.name ?? "Browse QuizTantra"}
          </Dialog.Description>
          <nav aria-label="Mobile">
            {[["Join Test", "/join"] as const, ...links].map(([name, url]) => (
              <Dialog.Close key={url} asChild>
                <NavLink
                  to={url}
                  end={url === "/analytics" || url.startsWith("/#")}
                >
                  {name}
                  <ArrowUpRight size={16} />
                </NavLink>
              </Dialog.Close>
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Header() {
  const navigating = useRef(false);
  const { data: user, isError, refetch } = useSession();
  return (
    <header className="site-head">
      <div className="wrap bar topbar">
        <Brand />
        <nav className="wide" aria-label="Main">
          {mainLinks.map(([label, url]) => (
            <NavLink key={url} to={url}>
              {label}
            </NavLink>
          ))}
          <Dropdown.Root>
            <Dropdown.Trigger className="flex items-center gap-1">
              More
              <ChevronDown size={15} />
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content
                onCloseAutoFocus={(e) => {
                  if (navigating.current) e.preventDefault();
                  navigating.current = false;
                }}
                className="popover"
                sideOffset={8}
              >
                {[...moreLinks, ["Published library", "/library"] as const].map(
                  ([label, url]) => (
                    <Dropdown.Item
                      onSelect={() => {
                        navigating.current = true;
                      }}
                      asChild
                      key={url}
                    >
                      <Link to={url}>{label}</Link>
                    </Dropdown.Item>
                  ),
                )}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </nav>
        <div className="top-actions">
          <Switch />
          <Link className="join-link" to="/join">
            Join Test
          </Link>
          {user ? (
            <ProfileMenu user={user} />
          ) : user === null ? (
            <>
              <Link to="/login" className="login-link">
                Log In
              </Link>
              <Link className="signup-link" to="/register">
                Sign Up
              </Link>
            </>
          ) : isError ? (
            <button onClick={() => void refetch()}>Retry account</button>
          ) : (
            <span className="usr-loading" aria-label="Checking account" />
          )}
          <Drawer />
        </div>
      </div>
    </header>
  );
}
function Footer() {
  const { data: user } = useSession();
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <div>
            <Brand />
            <p>Learn. Compete. Achieve.</p>
            <p>Practice questions, mock exams and tools for quiz creators.</p>
          </div>
          <div>
            <strong>Product</strong>
            {mainLinks.map(([name, url]) => (
              <Link key={url} to={url}>
                {name}
              </Link>
            ))}
          </div>
          <div>
            <strong>Learning</strong>
            <Link to="/#sample">Sample assessment</Link>
            <Link to="/classrooms">Classrooms</Link>
            <Link to="/#faq">FAQ</Link>
            {user === undefined ? null : user ? (
              <Link to="/settings">Settings</Link>
            ) : (
              <Link to="/register">Get Started</Link>
            )}
          </div>
          <div>
            <strong>Information</strong>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <a href="https://github.com/amankr421/quiztantra/issues">
              Support on GitHub
            </a>
            <a href="https://github.com/amankr421/quiztantra">
              GitHub <ArrowUpRight size={15} />
            </a>
            <Link to="/admin/login">Admin Login</Link>
          </div>
        </div>
        <div className="credits">
          {user && isAdmin(user) && <Link to="/admin">Admin Panel</Link>}
          <span>© {new Date().getFullYear()} QuizTantra</span>
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  );
}
export function Shell({ app = false }: { app?: boolean }) {
  const { pathname, hash, key } = useLocation();
  const account = useSession().data;
  const admin =
    ["/admin", "/admin/security", "/moderation"].includes(pathname) ||
    (pathname === "/settings" && account && isAdmin(account));
  const previousPath = useRef(pathname);
  const previousKey = useRef("default");
  useLayoutEffect(() => {
    const changed = previousKey.current !== key;
    previousKey.current = key;
    const main = document.querySelector("main");
    const same = previousPath.current === pathname;
    previousPath.current = pathname;
    if (
      same &&
      pathname === "/tests" &&
      document.activeElement?.matches("input[type=search],.test-filters select")
    )
      return;
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        target.focus({ preventScroll: true });
        return;
      }
    }
    // On first load, leave the skip link first in the keyboard sequence.
    if (changed) {
      window.scrollTo(0, 0);
      main?.focus({ preventScroll: true });
    }
  }, [pathname, hash, key]);
  return (
    <>
      <button
        type="button"
        className="skip"
        onClick={() => {
          const content = document.getElementById("content");
          content?.focus({ preventScroll: true });
          content?.scrollIntoView();
        }}
      >
        Skip to content
      </button>
      {!admin &&
        !pathname.startsWith("/arena/") &&
        !pathname.startsWith("/exam/") &&
        !pathname.startsWith("/practice/session/") &&
        !pathname.startsWith("/room/") && <Header />}
      <main tabIndex={-1} id="content">
        {!admin &&
          !/^\/(room|exam|arena|practice\/session)\//.test(pathname) && (
            <Notices />
          )}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      {!app && <Footer />}
    </>
  );
}
