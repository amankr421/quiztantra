import { StudentNav } from "../layouts/StudentNav";
import { NewPasswords } from "@/components/PasswordField";
import {
  adminPasswordIssue,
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

import { Input, State, Loading, Notice } from "@/components/ui/common";
import { Action, Current } from "@/components/Action";
import { lazy, useEffect } from "react";
const Learning = lazy(() => import("../learning/Learning"));
const Admin = lazy(() => import("./Operations"));
type Session = {
  id: string;
  is_current: number;
  created_at: number;
  last_seen: number;
  expires_at: number;
  remembered: number;
};
function BrowserSecurity() {
  const browsers = useQuery({
    queryKey: ["trusted"],
    queryFn: () =>
      api<{ id: string; created: number; expires: number; current: number }[]>(
        "staff/browsers",
      ),
    gcTime: 0,
  });
  return (
    <section>
      <h2>Administrator security</h2>
      <p>
        Use a fresh code at{" "}
        <Link className="underline" to="/admin/login">
          Admin Login
        </Link>{" "}
        before sensitive changes.
      </p>
      <p>
        <Link className="underline" to="/admin/security">
          Replace authenticator
        </Link>{" "}
        with your current password and a fresh code.
      </p>
      <h3>Trusted browsers</h3>
      {browsers.error ? (
        <Notice urgent>{browsers.error.message}</Notice>
      ) : !browsers.data ? (
        <Loading />
      ) : !browsers.data.length ? (
        "No browsers trusted."
      ) : (
        browsers.data.map((b) => (
          <div key={b.id} className="session-row">
            {b.current ? "This browser" : "Other browser"} · Trusted{" "}
            {new Date(b.created * 1000).toLocaleString()} · Expires{" "}
            {new Date(b.expires * 1000).toLocaleString()}
            <Action
              label="Forget browser"
              run={async () => {
                await api("staff/forget", { id: b.id });
                await browsers.refetch();
              }}
            />
          </div>
        ))
      )}
    </section>
  );
}
function Passkey({ user }: { user: Account }) {
  return (
    <section>
      <h2>{user.enrolled ? "Verify passkey" : "Register a passkey"}</h2>
      <p>
        Passkey registration is optional for this account. Use a device you
        control. Staff sign in separately with an authenticator.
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
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#profile") document.getElementById("profile")?.focus();
  }, [hash]);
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
      {isAdmin(user) && <BrowserSecurity />}
      <section>
        <h2 id="profile" tabIndex={-1}>
          Profile and preferences
        </h2>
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
            const problem = (
              isAdmin(user) ? adminPasswordIssue : passwordIssue
            )(String(f.get("password")));
            if (problem) throw Error(problem);
            if (f.get("password") !== f.get("confirm")) throw Error(mismatch);
            await leave("me/password", Object.fromEntries(f));
          }}
        >
          <Current />
          <NewPasswords admin={isAdmin(user)} />
        </Action>
      </section>
      {!isAdmin(user) && !user.enrolled && <Passkey user={user} />}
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
        <section className="delete-request">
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
  if (isPending) return <Loading />;
  if (error)
    return (
      <State label="Connection error" title="Account unavailable">
        <p>Refresh to try again.</p>
      </State>
    );
  if (!user)
    return (
      <Navigate
        replace
        to={pathname === "/admin" ? "/admin/login" : "/login"}
      />
    );
  if (pathname === "/admin" && !isAdmin(user))
    return (
      <State label="Restricted" title="Access denied">
        <p>This workspace is restricted to administrators.</p>
      </State>
    );
  if (isAdmin(user) && !user.mfa) return <Navigate replace to="/admin/login" />;
  if (pathname === "/admin" || (pathname === "/settings" && isAdmin(user)))
    return (
      <Admin user={user}>
        {pathname === "/settings" ? <Settings user={user} /> : null}
      </Admin>
    );
  return (
    <div className="desk">
      <StudentNav />
      <div
        className={
          pathname === "/dashboard"
            ? "desk-body"
            : "desk-body workspace preferences"
        }
      >
        {pathname === "/settings" ? (
          <Settings user={user} />
        ) : (
          <Learning key={user.id} uid={user.id} />
        )}
      </div>
    </div>
  );
}
