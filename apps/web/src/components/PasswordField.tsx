import { useId, useState, useEffect, useRef, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./ui/common";
import {
  adminPasswordIssue,
  passwordIssue,
  mismatch,
} from "../../../../packages/validation/password";

type Props = ComponentProps<"input">;
export function PasswordField({ label, ...props }: Props & { label: string }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [shown, show] = useState(false);
  useEffect(() => {
    const form = root.current?.closest("form");
    const conceal = () => show(false);
    form?.addEventListener("reset", conceal);
    return () => form?.removeEventListener("reset", conceal);
  }, []);
  const Icon = shown ? EyeOff : Eye;
  const toggle = (shown ? "Hide " : "Show ") + label.toLowerCase();
  return (
    <div className="password-field" ref={root}>
      <label htmlFor={id}>{label}</label>
      <div>
        <Input
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          {...props}
          id={id}
          type={shown ? "text" : "password"}
        />
        <button
          type="button"
          aria-controls={id}
          aria-label={toggle}
          title={toggle}
          onClick={() => show((v) => !v)}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function NewPasswords({
  password,
  confirm,
  admin = false,
  signup = false,
}: {
  password?: Props;
  confirm?: Props;
  admin?: boolean;
  signup?: boolean;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [repeat, setRepeat] = useState("");
  const issue = value && (admin ? adminPasswordIssue : passwordIssue)(value);
  const differs = !!repeat && repeat !== value;
  return (
    <>
      <PasswordField
        label={signup ? "Password" : "New password"}
        name="password"
        required
        autoComplete="new-password"
        {...password}
        onChange={(e) => {
          setValue(e.target.value);
          password?.onChange?.(e);
        }}
        aria-describedby={id + "-rules " + id + "-feedback"}
        aria-invalid={!!issue}
      />
      <div className="password-guide">
        <div id={id + "-rules"}>
          {admin
            ? "Use 12–128 characters with uppercase, lowercase, a digit and a special character."
            : "Use 8–128 characters with a digit (0–9) and a special character like ! or #. Spaces are welcome."}
        </div>
        <div
          id={id + "-feedback"}
          aria-live="polite"
          className={issue ? "invalid" : "valid"}
        >
          {issue || (value && "Password meets the requirements.")}
        </div>
      </div>
      <PasswordField
        label="Confirm password"
        name="confirm"
        required
        autoComplete="new-password"
        {...confirm}
        onChange={(e) => {
          setRepeat(e.target.value);
          confirm?.onChange?.(e);
        }}
        aria-describedby={id + "-match"}
        aria-invalid={differs}
      />
      <div
        id={id + "-match"}
        className="password-guide invalid"
        aria-live="polite"
      >
        {differs ? mismatch : ""}
      </div>
    </>
  );
}
