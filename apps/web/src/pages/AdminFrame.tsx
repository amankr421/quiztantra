import { useState, type ReactNode } from "react";
import { Smartphone } from "lucide-react";
import { Orbit } from "@/components/Orbit";
import { Input } from "@/components/ui/common";
import "./admin-portal.css";

export function AdminFrame({
  children,
}: {
  children: ReactNode;
  staff?: boolean;
}) {
  return (
    <div className="portal-page">
      <div className="portal-frame">
        <div className="portal-art">
          <Orbit />
          <svg viewBox="0 0 340 310" aria-hidden="true">
            <g fill="none" stroke="#5f9b81">
              {[97, 118, 138].map((r) => (
                <circle
                  key={r}
                  cx="170"
                  cy="155"
                  r={r}
                  strokeDasharray={r === 118 ? "2 6" : undefined}
                />
              ))}
              <path d="M6 155h328M170 1v308" strokeDasharray="3 6" />
              <ellipse
                cx="170"
                cy="155"
                rx="172"
                ry="50"
                transform="rotate(-32 170 155)"
              />
            </g>
            <g fill="#c6f572">
              <circle cx="70" cy="60" r="5" />
              <circle cx="303" cy="115" r="4" />
              <path d="m265 220 4 13 13 4-13 4-4 13-4-13-13-4 13-4Z" />
            </g>
            <g stroke="#062e24" strokeWidth="3" strokeLinejoin="round">
              <path
                fill="#062e24"
                d="M93 89l86-33 86 33v64q0 72-86 120-86-48-86-120Z"
              />
              <path
                fill="#f7f6dd"
                d="M84 79l86-33 86 33v64q0 72-86 120-86-48-86-120Z"
              />
              <path
                fill="#8bcca4"
                d="M96 88l74-29 74 29v55q0 63-74 106-74-43-74-106Z"
              />
              <path
                fill="#56a67e"
                stroke="none"
                d="M170 61l72 28v54q0 62-72 104Z"
              />
              <path
                fill="#fffef2"
                d="M136 140v-22a34 34 0 0 1 68 0v22h-14v-22a20 20 0 0 0-40 0v22Z"
              />
              <rect
                x="124"
                y="135"
                width="100"
                height="70"
                rx="12"
                fill="#093d2c"
              />
              <rect
                x="120"
                y="130"
                width="100"
                height="70"
                rx="12"
                fill="#c2f663"
              />
              <path
                d="M150 163l14 14 26-27"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </svg>
          <div>
            <strong>Keep your codes private</strong>
            <p>
              Never share your password or authenticator codes, even with
              QuizTantra staff.
            </p>
          </div>
        </div>
        <section className="auth">{children}</section>
      </div>
    </div>
  );
}

export function LoginCode() {
  const [invalid, setInvalid] = useState(false);
  return (
    <div className="portal-code">
      <label htmlFor="portal-code">
        <Smartphone size={17} aria-hidden="true" />
        Authenticator code
      </label>
      <Input
        id="portal-code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        pattern="[0-9]{6}"
        placeholder="______"
        aria-invalid={invalid}
        aria-describedby="portal-hint"
        onInvalid={() => setInvalid(true)}
        onBlur={(e) => setInvalid(!e.currentTarget.validity.valid)}
        onInput={(e) => setInvalid(invalid && !e.currentTarget.validity.valid)}
      />
      <small id="portal-hint" aria-live="polite">
        {invalid
          ? "Enter exactly six digits from Google Authenticator."
          : "Use six digits from Google Authenticator. Leave blank only on a trusted browser."}
      </small>
    </div>
  );
}
