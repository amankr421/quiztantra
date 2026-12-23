import { useState, type ReactNode } from "react";
import { Button } from "./ui/button";
import { Input, Notice } from "./ui/common";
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
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy) return;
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
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <Notice urgent>{error}</Notice>
      <Notice>{message}</Notice>
      <Button disabled={busy}>{busy ? "Please wait…" : label}</Button>
    </form>
  );
}
export function Current() {
  return (
    <label>
      Current password
      <Input
        name="current"
        type="password"
        required
        autoComplete="current-password"
        maxLength={128}
      />
    </label>
  );
}
