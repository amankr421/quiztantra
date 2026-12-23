import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import { Input, Notice } from "./ui/common";
export function JoinForm() {
  const [notice, setNotice] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ code: string }>();
  return (
    <form
      className="join"
      noValidate
      onSubmit={handleSubmit(() => setNotice(true))}
    >
      <label htmlFor="code">Exam code</label>
      <div className="enter">
        <Input
          id="code"
          inputMode="numeric"
          autoComplete="off"
          placeholder="6 digits"
          aria-invalid={!!errors.code}
          aria-describedby="code-help code-error"
          {...register("code", {
            onChange: () => setNotice(false),
            validate: async (value) => {
              try {
                const { joinCode } = await import("@/lib/join");
                const result = joinCode.safeParse(value);
                return result.success || result.error.issues[0]!.message;
              } catch {
                return "Code validation could not load. Please refresh and retry.";
              }
            },
          })}
        />
        <Button type="submit">
          Join Test <ArrowRight />
        </Button>
      </div>
      <p id="code-help">
        Preview only. Try 123456 to check the format. No code is sent or saved.
      </p>
      <Notice id="code-error" urgent>
        {errors.code?.message}
      </Notice>
      <Notice>
        {notice &&
          "The format looks right. Live joining is still in development. No room was opened."}
      </Notice>
    </form>
  );
}
export function JoinPage() {
  return (
    <section className="wrap page">
      <h1>Join with code</h1>
      <p>When live exams open, enter the code from your host here.</p>
      <JoinForm />
    </section>
  );
}
