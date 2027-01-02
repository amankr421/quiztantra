import Canopy from "./Canopy";
import { AdminFrame, LoginCode } from "./AdminFrame";
import { StudyFrame } from "./StudyFrame";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import { Action } from "@/components/Action";
import { Input, Notice } from "@/components/ui/common";
import { PasswordField, NewPasswords } from "@/components/PasswordField";
import { api, refresh, useSession, applyTheme, isAdmin } from "@/lib/session";
import {
  adminPasswordIssue,
  mismatch,
} from "../../../../packages/validation/password";
type Setup = { ticket: string; secret: string; email: string };
export default function Staff({
  mode = "login",
  token,
}: {
  mode?: "login" | "enroll" | "rotate" | "recover";
  token?: string;
}) {
  const [setup, enroll] = useState<Setup>(),
    [codes, save] = useState<string[]>();
  const nav = useNavigate(),
    session = useSession();
  const login = mode === "login",
    replace = mode === "rotate",
    recover = mode === "recover";
  const invite = useQuery({
    queryKey: ["staff-invite", session.data?.id],
    enabled: mode === "enroll" && !!session.data && !codes,
    gcTime: 0,
    queryFn: () => api<{ eligible: boolean }>("staff/eligibility"),
  });
  if (mode === "enroll" && !codes) {
    if (session.isPending || invite.isFetching)
      return <p>Checking authorization…</p>;
    if (!session.data || !invite.data?.eligible)
      return <Navigate replace to="/admin/login" />;
  }
  if (replace && !codes) {
    if (session.isPending) return <p>Checking session…</p>;
    if (!session.data?.mfa || !isAdmin(session.data))
      return <Navigate replace to="/admin/login" />;
  }
  const back = () => nav("/admin/login", { replace: true });
  const digits = (
    <label>
      Authenticator code
      <Input
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        pattern="[0-9]{6}"
        placeholder="6 digits"
        required={!!setup || replace}
      />
    </label>
  );
  const Frame = login ? AdminFrame : StudyFrame;
  const form = (
    <Frame staff>
      <h1>
        {codes
          ? "Save recovery codes"
          : setup
            ? "Connect authenticator"
            : login
              ? "Admin Portal"
              : replace
                ? "Replace authenticator"
                : recover
                  ? "Recover authenticator"
                  : "Set up administrator"}
      </h1>
      {codes ? (
        <>
          <Notice>
            Enrollment complete. Store these single-use codes in your password
            manager now. They will only appear once.
          </Notice>
          <pre className="my-5 text-sm" style={{ whiteSpace: "pre-wrap" }}>
            {codes.join("\n")}
          </pre>
          <button className="btn primary" onClick={back}>
            Saved codes · Continue to login
          </button>
          <p className="mt-4">
            Wait for the next authenticator code before signing in.
          </p>
        </>
      ) : setup ? (
        <>
          <p>
            Scan in Google Authenticator or another TOTP app. You can also enter
            the setup key manually using time-based codes.
          </p>
          <div className="my-4">
            <QRCodeSVG
              title="Authenticator enrollment"
              size={194}
              marginSize={4}
              value={
                "otpauth://totp/QuizTantra:" +
                encodeURIComponent(setup.email) +
                "?secret=" +
                setup.secret +
                "&issuer=QuizTantra&algorithm=SHA1&digits=6&period=30"
              }
            />
          </div>
          <p>Manual setup key</p>
          <code className="select-all">{setup.secret}</code>
          <Action
            key="finish"
            label="Verify and activate"
            run={async (f) => {
              const password = String(f.get("password")),
                problem = adminPasswordIssue(password);
              if (mode === "enroll" && problem) throw Error(problem);
              if (mode === "enroll" && password !== f.get("confirm"))
                throw Error(mismatch);
              const r = await api<{ codes: string[] }>("staff/finish", {
                ...Object.fromEntries(f),
                ticket: setup.ticket,
                purpose: mode,
              });
              save(r.codes);
              enroll(undefined);
              void refresh();
            }}
          >
            {mode === "enroll" ? (
              <>
                <p>
                  Set a new password for this account. This signs you out on all
                  devices.
                </p>
                <NewPasswords admin />
              </>
            ) : (
              <p>
                Activation signs you out everywhere and replaces all recovery
                codes. Your password stays the same.
              </p>
            )}
            {digits}
          </Action>
        </>
      ) : (
        <>
          <p>
            {login
              ? "Authorized administrators only"
              : replace
                ? "Confirm your password and enter a new code from your current authenticator."
                : recover
                  ? "Enter your administrator email, current password and one unused recovery code."
                  : "Use the verified account authorized by the owner. Complete enrollment within 10 minutes."}
          </p>
          <Action
            key={mode}
            label={login ? "Admin Login" : "Continue to enrollment"}
            run={async (f) => {
              if (session.isPending)
                throw Error("Wait for the page to finish loading.");
              const email = replace
                  ? session.data!.email
                  : String(f.get("email")).trim(),
                password = f.get("password");
              if (!login) {
                const r = replace
                  ? await api<Setup>("staff/rotate", {
                      password,
                      code: f.get("code"),
                    })
                  : recover
                    ? await api<Setup>("staff/recover", {
                        email,
                        password,
                        proof: f.get("proof"),
                        token,
                      })
                    : await api<Setup>("staff/begin", { email, password });
                enroll({ ...r, email });
                return;
              }
              await api("staff/login", {
                email,
                password,
                code: f.get("code"),
                remember: f.has("remember"),
                trust: f.has("trust"),
              });
              const u = await refresh();
              if (!u?.mfa)
                throw Error(
                  "Sign-in could not be confirmed. Check your browser cookies.",
                );
              applyTheme(u.theme);
              nav("/admin", { replace: true });
            }}
          >
            {!replace && (
              <label>
                Email address
                <Input
                  placeholder={login ? "name@example.com" : undefined}
                  autoComplete="username"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                />
              </label>
            )}
            <PasswordField
              name="password"
              placeholder={login ? "At least 12 characters" : undefined}
              minLength={login || replace || recover ? 12 : undefined}
              label={login ? "Password" : "Current password"}
              required
            />
            {replace && digits}
            {recover && (
              <PasswordField
                name="proof"
                label="Unused recovery code"
                autoComplete="one-time-code"
                required
              />
            )}
            {login && (
              <>
                <LoginCode />
                <div className="portal-options">
                  <label className="check">
                    <input type="checkbox" name="remember" />
                    Keep me signed in for 7 days
                  </label>
                  <label className="check">
                    <input type="checkbox" name="trust" />
                    Trust this browser for 7 days
                  </label>
                </div>
                <small>
                  Use these options only on a personal device. Sensitive changes
                  require a fresh code.
                </small>
              </>
            )}
          </Action>
        </>
      )}
      <div className="auth-links">
        {login && !codes ? (
          <Link to="/admin/forgot-password">Forgot password?</Link>
        ) : (
          !codes && <button onClick={back}>Back to Admin Login</button>
        )}
        <Link to="/">{login ? "Back to QuizTantra" : "Back to Home"}</Link>
      </div>
    </Frame>
  );
  return replace && session.data?.mfa && isAdmin(session.data) ? (
    <Canopy user={session.data}>{form}</Canopy>
  ) : (
    form
  );
}
