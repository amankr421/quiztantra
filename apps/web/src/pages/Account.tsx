import { NewPasswords } from "@/components/PasswordField";
import {
  passwordIssue,
  mismatch,
} from "../../../../packages/validation/password";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  applyTheme,
  refresh,
  isAdmin,
  useSession,
  type Account,
} from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input, State, Loading, Notice } from "@/components/ui/common";
import { Action, Current } from "@/components/Action";
import { lazy } from "react";
const Admin = lazy(() => import("./Operations"));
type Session = {
  id: string;
  is_current: number;
  created_at: number;
  last_seen: number;
  expires_at: number;
  remembered: number;
};
function Passkey({ user }: { user: Account }) {
  return (
    <section>
      <h2>{user.enrolled ? "Verify passkey" : "Register a passkey"}</h2>
      <p>
        Administrative actions require a verified passkey. Use a device you
        control.
      </p>
      <Action
        label={user.enrolled ? "Verify passkey" : "Register passkey"}
        run={async (f) => {
          const { startRegistration, startAuthentication } =
            await import("@simplewebauthn/browser");
          const data = await api<{
            options: Parameters<typeof startRegistration>[0]["optionsJSON"] &
              Parameters<typeof startAuthentication>[0]["optionsJSON"];
            enroll: boolean;
          }>("factor/options", { current: f.get("current") });
          const response = await (
            data.enroll ? startRegistration : startAuthentication
          )({ optionsJSON: data.options });
          await api("factor/finish", { response });
          await refresh();
          return "Passkey confirmed.";
        }}
      >
        <Current />
      </Action>
    </section>
  );
}
function Settings({ user }: { user: Account }) {
  const nav = useNavigate();
  const sessions = useQuery({
    queryKey: ["sessions", user.id],
    queryFn: () => api<Session[]>("me/sessions"),
  });
  async function leave(path: string, data: object) {
    await api(path, data);
    await refresh();
    nav("/login", { replace: true });
  }
  return (
    <>
      <h1>Account settings</h1>
      <p>
        {user.email} · Verified · {user.role}
      </p>
      <p className="account-id">Account ID · {user.id}</p>
      <section>
        <h2>Profile and preferences</h2>
        <Action
          label="Save changes"
          run={async (f) => {
            const theme = f.get("theme") as Account["theme"];
            await api("me/profile", { name: f.get("name"), theme });
            applyTheme(theme);
            await refresh();
            return "Profile saved.";
          }}
        >
          <label>
            Full name
            <Input
              name="name"
              required
              maxLength={100}
              defaultValue={user.name}
              autoComplete="name"
            />
          </label>
          <label>
            Theme on sign-in
            <select name="theme" className="field" defaultValue={user.theme}>
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
        </Action>
      </section>
      <section>
        <h2>Active sessions</h2>
        {sessions.isPending ? (
          <Loading />
        ) : sessions.error ? (
          <Notice urgent>{sessions.error.message}</Notice>
        ) : (
          sessions.data.map((s) => (
            <div className="session-row" key={s.id}>
              <div>
                <strong>
                  {s.is_current ? "This session" : "Other session"} ·{" "}
                  {s.remembered ? "Remembered" : "Standard"}
                </strong>
                <p>Started {new Date(s.created_at * 1000).toLocaleString()}</p>
                <p>
                  Last active {new Date(s.last_seen * 1000).toLocaleString()}
                </p>
              </div>
              {!s.is_current && (
                <Action
                  label="Revoke"
                  run={async () => {
                    await api("me/revoke", { id: s.id });
                    await sessions.refetch();
                  }}
                />
              )}
            </div>
          ))
        )}
        <Action
          label="Log out everywhere"
          run={() => leave("me/logout-all", {})}
        />
      </section>
      <section>
        <h2>Change password</h2>
        <p>Changing your password signs you out everywhere.</p>
        <Action
          label="Change password"
          run={async (f) => {
            const problem = passwordIssue(String(f.get("password")));
            if (problem) throw Error(problem);
            if (f.get("password") !== f.get("confirm")) throw Error(mismatch);
            await leave("me/password", Object.fromEntries(f));
          }}
        >
          <Current />
          <NewPasswords />
        </Action>
      </section>
      {!user.enrolled && <Passkey user={user} />}
      <section>
        <h2>Export my data</h2>
        <Action
          label="Download JSON"
          run={async (f) => {
            const data = await api("me/export", { current: f.get("current") });
            const a = document.createElement("a");
            a.download = "quiztantra-account.json";
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(data, null, 2)], {
                type: "application/json",
              }),
            );
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          <Current />
        </Action>
      </section>
      {!isAdmin(user) && (
        <section>
          <h2>Request account deletion</h2>
          <p>
            Your account will be disabled immediately. Final erasure requires
            operator review.
          </p>
          <Action
            label="Request deletion"
            run={(f) => leave("me/delete", Object.fromEntries(f))}
          >
            <Current />
            <label>
              Type DELETE to confirm
              <Input name="confirm" pattern="DELETE" required />
            </label>
          </Action>
        </section>
      )}
    </>
  );
}
export default function AccountPage() {
  const { data: user, isPending, error } = useSession();
  const pathname = useLocation().pathname.replace(/\/+$/, "");
  const nav = useNavigate();
  if (isPending) return <Loading />;
  if (error)
    return (
      <State label="Connection error" title="Account unavailable">
        <p>Refresh to try again.</p>
      </State>
    );
  if (!user) return <Navigate replace to="/login" />;
  if (pathname === "/admin" && !isAdmin(user))
    return (
      <State label="Restricted" title="Access denied">
        <p>This workspace is restricted to administrators.</p>
      </State>
    );
  return (
    <div
      className={
        pathname === "/admin"
          ? "wrap page workspace op-shell"
          : "wrap page workspace"
      }
    >
      <nav hidden={pathname === "/admin" && user.mfa}>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/arena">Gaming Arena</Link>
        <Link to="/practice">Practice Studio</Link>
        <Link to="/create">Quiz Studio</Link>
        <Link to="/ai-studio">AI Studio</Link>
        <Link to="/bank">Question bank</Link>
        <Link to="/settings">Settings</Link>
        {isAdmin(user) && <Link to="/admin">Admin</Link>}
        <Action
          label="Log out"
          run={async () => {
            await api("auth/logout", {});
            await refresh();
            nav("/login", { replace: true });
          }}
        />
      </nav>
      {isAdmin(user) && !user.mfa ? (
        <>
          <h1>Second factor required</h1>
          <Passkey user={user} />
        </>
      ) : pathname === "/admin" ? (
        <Admin user={user} />
      ) : pathname === "/settings" ? (
        <Settings user={user} />
      ) : (
        <>
          <h1>Welcome, {user.name}</h1>
          <p>{user.email} · Email verified</p>
          <section>
            <h2>Examinations</h2>
            <p>
              Resume an attempt or check your results in examination history.
            </p>
            <Button asChild>
              <Link to="/history">Examination history</Link>
            </Button>{" "}
            <Button asChild variant="outline">
              <Link to="/rooms">Live rooms</Link>
            </Button>{" "}
            <Button asChild variant="outline">
              <Link to="/library">Published library</Link>
            </Button>
          </section>
        </>
      )}
    </div>
  );
}
