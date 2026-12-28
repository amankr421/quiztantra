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
      <svg viewBox="0 0 32 32" width="34" aria-hidden="true">
        <path fill="currentColor" d="M2 2h28v23h-8v6l-8-6H2Z" />
        <path
          d="m9 13 5 5 9-10"
          fill="none"
          stroke="var(--page)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      QuizTantra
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
import { useSession } from "@/lib/session";
function Drawer() {
  const { data: user } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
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
            <Dialog.Title className="text-xl font-bold">
              QuizTantra
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button size="icon" variant="ghost" aria-label="Close menu">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description>
            {user
              ? "Signed in. Manage your account in Settings."
              : "Sign in or explore the public preview."}
          </Dialog.Description>
          <nav aria-label="Mobile">
            {[
              ...mainLinks,
              ...moreLinks,
              ["Join Test", "/join"] as const,
              ...(user
                ? [["Settings", "/settings"] as const]
                : [
                    ["Login", "/login"] as const,
                    ["Get Started", "/register"] as const,
                  ]),
            ].map(([title, url]) => (
              <Dialog.Close asChild key={url}>
                <Link to={url}>
                  {title}
                  <ArrowUpRight size={17} />
                </Link>
              </Dialog.Close>
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Header({ app }: { app: boolean }) {
  const { data: user } = useSession();
  const navigating = useRef(false);
  return (
    <header>
      <div className="wrap bar">
        <Brand />
        {!app && (
          <nav className="wide" aria-label="Main">
            {mainLinks.map(([label, url]) => (
              <Link key={url} to={url}>
                {label}
              </Link>
            ))}
            <Dropdown.Root>
              <Dropdown.Trigger className="flex items-center gap-1">
                More
                <ChevronDown size={15} />
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  sideOffset={8}
                  className="popover"
                  onCloseAutoFocus={(e) => {
                    if (navigating.current) e.preventDefault();
                    navigating.current = false;
                  }}
                >
                  {moreLinks.map(([label, url]) => (
                    <Dropdown.Item
                      onSelect={() => {
                        navigating.current = true;
                      }}
                      asChild
                      key={url}
                    >
                      <Link to={url}>{label}</Link>
                    </Dropdown.Item>
                  ))}
                  <Dropdown.Item asChild>
                    {user ? (
                      <Link to="/settings">Settings</Link>
                    ) : (
                      <Link to="/register">Get Started</Link>
                    )}
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          </nav>
        )}
        {app && (
          <Link className="wide" to="/practice">
            Practice
          </Link>
        )}
        <div className="flex gap-1 items-center">
          <Switch />
          <Button variant="ghost" size="compact" className="wide" asChild>
            {user ? (
              <Link to="/dashboard">Account</Link>
            ) : (
              <Link to="/login">Login</Link>
            )}
          </Button>
          <Button variant="solid" size="compact" asChild>
            <Link to="/join">Join Test</Link>
          </Button>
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
            {user ? (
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
          </div>
        </div>
        <div className="credits">
          <Link to="/admin/login">Admin Panel</Link>
          <span>© {new Date().getFullYear()} QuizTantra</span>
          <span>Developed &amp; Maintained by Aman Kumar</span>
        </div>
      </div>
    </footer>
  );
}
export function Shell({ app = false }: { app?: boolean }) {
  const { pathname, hash, key } = useLocation();
  const previousKey = useRef("default");
  useLayoutEffect(() => {
    const changed = previousKey.current !== key;
    previousKey.current = key;
    const main = document.querySelector("main");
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
      {!pathname.startsWith("/arena/") &&
        !pathname.startsWith("/exam/") &&
        !pathname.startsWith("/practice/session/") &&
        !pathname.startsWith("/room/") && <Header app={app} />}
      <main tabIndex={-1} id="content">
        {!/^\/(room|exam|arena|practice\/session)\//.test(pathname) && (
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
