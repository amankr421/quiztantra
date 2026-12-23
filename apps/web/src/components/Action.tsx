import { useRetry } from "@/lib/session";
import { useState, type ReactNode } from "react";
import { Button } from "./ui/button";
import { PasswordField } from "./PasswordField";
import { Notice } from "./ui/common";
export function Action({
  label,
  run,
  children,
}: {
  label: string;
  run: (data: FormData) => Promise<string | void>;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false),
    [problem, setError] = useState<unknown>(),
    [message, setMessage] = useState("");
  const { seconds, message: error } = useRetry(problem);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy || seconds) return;
        setBusy(true);
        setError("");
        setMessage("");
        try {
          const result = await run(new FormData(form));
          setMessage(result || "Done.");
          form.reset();
          form
            .querySelectorAll<HTMLInputElement>("input[type=password]")
            .forEach((field) => (field.value = ""));
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <Notice urgent>{error}</Notice>
      <Notice>{message}</Notice>
      <Button disabled={busy || seconds > 0}>
        {busy ? "Please wait…" : label}
      </Button>
    </form>
  );
}
export function Current() {
  return <PasswordField label="Current password" name="current" required />;
}
