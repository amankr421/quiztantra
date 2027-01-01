import { StudyFrame } from "./StudyFrame";
import { PasswordField, NewPasswords } from "@/components/PasswordField";
import {
  adminPasswordIssue,
  passwordIssue,
  mismatch,
} from "../../../../packages/validation/password";
import { lazy, useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Notice } from "@/components/ui/common";
import {
  api,
  RateLimited,
  applyTheme,
  forgetSecret,
  linkSecret,
  refresh,
  useSession,
  useRetry,
} from "@/lib/session";
const Staff = lazy(() => import("./Staff"));
const pages = {
  "/admin/forgot-password": [
    "Administrator recovery",
    "reset-request",
    "Request reset link",
  ],
  "/register": ["Create your account", "register", "Create account"],
  "/login": ["Welcome back", "login", "Sign in"],
  "/forgot-password": [
    "Forgot your password?",
    "reset-request",
    "Request reset link",
  ],
  "/reset-password": ["Choose a new password", "reset", "Reset password"],
  "/verify-email": ["Verify your email", "verify", "Verify email"],
  "/resend": ["Request verification", "resend", "Resend verification"],
} as const;
type Fields = {
  code?: string;
  name: string;
  email: string;
  password: string;
  confirm: string;
  accepted: boolean;
  remember: boolean;
};
function ResendHint({ sentAt }: { sentAt: number }) {
  const [now, tick] = useState(Date.now);
  const left = Math.min(60, Math.ceil((sentAt + 60000 - now) / 1000));
  useEffect(() => {
    if (left <= 0) return;
    const timer = window.setTimeout(() => tick(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [left, now]);
  return left > 0 ? (
    <span className="retry-hint" role="timer">
      Wait {left}s before requesting another code
    </span>
  ) : null;
}
export default function Auth() {
  const { pathname, state } = useLocation();
  const [title, action, label] =
    pages[pathname.replace(/\/+$/, "") as keyof typeof pages];
  const [secret] = useState(linkSecret);
  useEffect(() => {
    forgetSecret();
  }, []);
  const login = action === "login",
    signup = action === "register",
    verify = action === "verify",
    reset = action === "reset",
    newPass = signup || reset;
  const [admin, setAdmin] = useState(false),
    [recover, setRecover] = useState(false);
  const staffRequest = pathname.startsWith("/admin/");
  useEffect(() => {
    if (reset && secret)
      void api<{ admin: boolean }>("auth/reset-policy", { token: secret })
        .then((r) => setAdmin(r.admin))
        .catch(() => {});
  }, [reset, secret]);
  const byCode = verify && !secret;
  const missing = reset && !secret;
  const {
    register,
    handleSubmit,
    watch,
    reset: clear,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    defaultValues:
      byCode && typeof state?.address === "string"
        ? { email: state.address }
        : {},
  });
  const [problem, setError] = useState<unknown>(),
    [success, setSuccess] = useState("");
  const pending = useRef(false);
  const [limitedEmail, setLimitedEmail] = useState("");
  const email = watch("email")?.trim().toLowerCase();
  const { seconds, message: error } = useRetry(
    problem instanceof RateLimited &&
      problem.emailOnly &&
      email !== limitedEmail
      ? null
      : problem,
  );
  const hosted = import.meta.env.VITE_RELEASE === "production";
  const [emailEnabled, enable] = useState(!hosted);
  useEffect(() => {
    if (hosted)
      void api<{ emailEnabled: boolean }>("capabilities")
        .then((d) => enable(d.emailEnabled))
        .catch(() => enable(false));
  }, [hosted]);
  const showInbox =
    import.meta.env.VITE_RELEASE !== "production" &&
    window.location.origin === "http://localhost:8787" &&
    (login ||
      (!!success &&
        (signup || action === "resend" || action === "reset-request")));
  const nav = useNavigate();
  const session = useSession();
  const submit = handleSubmit(async (values) => {
    if (pending.current || seconds || session.isPending) return;
    pending.current = true;
    setError("");
    setSuccess("");
    try {
      await api("auth/" + action, {
        ...values,
        ...(staffRequest ? { staffOnly: true } : {}),
        ...((verify && !byCode) || reset ? { token: secret } : {}),
      });
      if (login) {
        const u = await refresh();
        if (!u)
          throw Error("Sign-in could not be confirmed. Check your cookies.");
        applyTheme(u.theme);
        const release = state?.publicTest;
        nav(
          typeof release === "string" && /^[a-f0-9-]{36}$/i.test(release)
            ? "/share/" + release
            : "/dashboard",
          { replace: true },
        );
        return;
      }
      if (hosted && (signup || action === "resend")) {
        nav("/verify-email", {
          replace: true,
          state: { address: values.email, sentAt: Date.now() },
        });
        return;
      }
      clear();
      setSuccess(
        verify
          ? "Email verified. You can now sign in."
          : reset
            ? "Password updated. Sign in again. If you have not verified your email, request a new verification message."
            : action === "reset-request"
              ? "If this address is registered, check your email for a reset link."
              : "If eligible, check your email for a verification link. Allow a minute before resending.",
      );
    } catch (e) {
      setLimitedEmail(values.email?.trim().toLowerCase() ?? "");
      setError(e);
    } finally {
      pending.current = false;
    }
  });
  if (recover && admin && secret)
    return <Staff mode="recover" token={secret} />;
  return (
    <StudyFrame staff={staffRequest || admin}>
      <h1>{admin ? "Reset administrator password" : title}</h1>
      {staffRequest && (
        <p>
          Use your verified staff email. Reset your password with a fresh
          authenticator code. If you lost your phone, open the email link and
          use your current password and an unused recovery code.
        </p>
      )}
      {admin && !success && (
        <button className="underline" onClick={() => setRecover(true)}>
          Lost access to your authenticator?
        </button>
      )}
      {verify && (
        <p>
          {byCode
            ? "Enter the six-digit code sent to your email and your registration password. Codes expire in 10 minutes. Check spam and allow a minute before resending."
            : "Use the password you chose during registration to confirm this address."}
        </p>
      )}
      {!emailEnabled &&
      (signup || action === "resend" || action === "reset-request") ? (
        <Notice>
          Registration and email recovery are temporarily unavailable. Existing
          verified accounts can still sign in.
        </Notice>
      ) : missing ? (
        <Notice urgent>Open a fresh link from your email.</Notice>
      ) : success ? (
        <Notice>{success}</Notice>
      ) : (
        <form onSubmit={submit} noValidate>
          {signup && (
            <label>
              Full name
              <Input
                placeholder="Your full name"
                autoComplete="name"
                maxLength={100}
                {...register("name", {
                  validate: (v) => !!v.trim() || "Enter your full name.",
                })}
              />
            </label>
          )}
          {!reset && (!verify || byCode) && (
            <label>
              Email address
              <Input
                type="email"
                placeholder="you@example.com"
                autoComplete="username"
                {...register("email", {
                  validate: (v) =>
                    z.email().safeParse(v.trim()).success ||
                    "Enter a valid email address.",
                })}
              />
            </label>
          )}
          {byCode && (
            <label>
              Verification code
              <Input
                inputMode="numeric"
                placeholder="6 digits"
                autoComplete="one-time-code"
                maxLength={6}
                {...register("code", {
                  validate: (v) =>
                    /^[0-9]{6}$/.test(v ?? "") || "Enter the six-digit code.",
                })}
              />
            </label>
          )}
          {(login || verify) && (
            <PasswordField
              label="Password"
              placeholder="Enter your password"
              {...register("password", { required: "Enter a password." })}
            />
          )}
          {newPass && (
            <NewPasswords
              admin={admin}
              signup={signup}
              password={register("password", {
                validate: (v) =>
                  (admin ? adminPasswordIssue : passwordIssue)(v) || true,
                deps: "confirm",
              })}
              confirm={register("confirm", {
                validate: (v) => v === watch("password") || mismatch,
              })}
            />
          )}
          {admin && (
            <label>
              Authenticator code
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9]{6}"
                {...register("code", {
                  required: "Enter an authenticator code.",
                })}
              />
            </label>
          )}
          {login && (
            <label className="check">
              <input type="checkbox" {...register("remember")} />
              Remember me on this device
            </label>
          )}
          {signup && (
            <label className="check">
              <input
                type="checkbox"
                {...register("accepted", {
                  required: "Review and accept the notices.",
                })}
              />
              <span>
                I accept the <Link to="/terms">terms</Link> and{" "}
                <Link to="/privacy">privacy notice</Link>.
              </span>
            </label>
          )}
          <Notice urgent>{Object.values(errors)[0]?.message || error}</Notice>
          <Button
            disabled={isSubmitting || session.isPending || seconds > 0}
            aria-label={seconds > 0 ? label : undefined}
          >
            {isSubmitting
              ? "Please wait…"
              : seconds > 0
                ? "Retry in " + seconds + "s"
                : label}
          </Button>
        </form>
      )}
      {import.meta.env.VITE_RELEASE !== "production" && showInbox && (
        <p>
          Local emails go to the{" "}
          <a
            href="http://127.0.0.1:8788/"
            target="_blank"
            rel="noopener noreferrer"
          >
            development inbox
          </a>
          . Refresh it and open the newest link for your address. Messages
          disappear after 15 minutes or a server restart.
        </p>
      )}
      {byCode && !success && Number.isFinite(state?.sentAt) && (
        <ResendHint sentAt={state.sentAt} />
      )}
      <div className="auth-links">
        {admin || staffRequest ? (
          <Link to="/admin/login">Back to Admin Login</Link>
        ) : (
          !login && <Link to="/login">Sign in</Link>
        )}
        {login && <Link to="/register">Create account</Link>}
        {!admin && action !== "reset-request" && (
          <Link to="/forgot-password">Forgot password?</Link>
        )}
        {hosted && login && (
          <Link to="/verify-email">Enter verification code</Link>
        )}
        {!admin && !staffRequest && action !== "resend" && (
          <Link to="/resend">Resend verification</Link>
        )}
      </div>
    </StudyFrame>
  );
}
