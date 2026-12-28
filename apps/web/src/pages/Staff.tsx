import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import { Action } from "@/components/Action";
import { Input, Notice } from "@/components/ui/common";
import { PasswordField, NewPasswords } from "@/components/PasswordField";
import { api, refresh, useSession, applyTheme } from "@/lib/session";
import {
  adminPasswordIssue,
  mismatch,
} from "../../../../packages/validation/password";
type Setup = { ticket: string; secret: string; email: string };
export default function Staff() {
  const [mode, set] = useState<"login" | "setup" | "replace">("login"),
    [setup, enroll] = useState<Setup>(),
    [codes, save] = useState<string[]>();
  const nav = useNavigate(),
    session = useSession();
  const login = mode === "login",
    replace = mode === "replace";
  const back = () => {
    save(undefined);
    enroll(undefined);
    set("login");
  };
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
        required={!!setup}
      />
    </label>
  );
  return (
    <div
      className="wrap page auth"
      style={{ overflowWrap: "anywhere", paddingTop: "clamp(22px,5vh,60px)" }}
    >
      <small>QuizTantra / Administration</small>
      <h1
        style={{
          fontSize: "clamp(1.9rem,6vw,2.6rem)",
          marginBlock: "8px 12px",
        }}
      >
        {codes
          ? "Save recovery codes"
          : setup
            ? "Connect authenticator"
            : login
              ? "Admin Login"
              : replace
                ? "Replace authenticator"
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
              if (problem) throw Error(problem);
              if (password !== f.get("confirm")) throw Error(mismatch);
              const r = await api<{ codes: string[] }>("staff/finish", {
                ...Object.fromEntries(f),
                ticket: setup.ticket,
              });
              save(r.codes);
              enroll(undefined);
              void refresh();
            }}
          >
            <p>
              Set the new password for your existing account. This signs you out
              on all devices.
            </p>
            <NewPasswords admin />
            {digits}
          </Action>
        </>
      ) : (
        <>
          <p>
            {login
              ? "Use your staff account. A code is required on new or untrusted browsers."
              : replace
                ? "Enter your current password and a fresh authenticator code or a single unused recovery code."
                : "Use the verified account authorized by the owner. Complete enrollment within 10 minutes."}
          </p>
          <Action
            key={mode}
            label={login ? "Admin Login" : "Continue to enrollment"}
            run={async (f) => {
              if (session.isPending)
                throw Error("Wait for the page to finish loading.");
              const email = String(f.get("email")).trim(),
                password = f.get("password");
              if (!login) {
                const r = await api<Setup>("staff/begin", {
                  email,
                  password,
                  proof: f.get("proof") || "",
                });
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
            <label>
              Email address
              <Input
                autoComplete="username"
                name="email"
                type="email"
                required
                maxLength={254}
              />
            </label>
            <PasswordField
              name="password"
              label={login ? "Password" : "Current password"}
              required
            />
            {replace && (
              <PasswordField
                name="proof"
                label="Current authenticator or recovery code"
                autoComplete="one-time-code"
                required
              />
            )}
            {login && (
              <>
                {digits}
                <label className="check">
                  <input type="checkbox" name="remember" />
                  Keep me signed in for 7 days
                </label>
                <label className="check">
                  <input type="checkbox" name="trust" />
                  Trust this browser for 7 days
                </label>
                <small>
                  Use these options only on a personal device. Leave the code
                  blank only on a trusted browser. Enter a new code for
                  sensitive changes.
                </small>
              </>
            )}
          </Action>
        </>
      )}
      <div className="auth-links">
        {login && !codes ? (
          <>
            <button onClick={() => set("setup")}>Set up administrator</button>
            <button onClick={() => set("replace")}>
              Replace authenticator
            </button>
            <Link to="/forgot-password">Forgot password?</Link>
          </>
        ) : (
          !codes && <button onClick={back}>Back to Admin Login</button>
        )}
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}
