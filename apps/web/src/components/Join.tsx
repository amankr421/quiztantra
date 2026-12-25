import { useState } from "react";
import { Disclosure, useConsent } from "./Integrity";
import type { Policy } from "../../../../packages/validation/integrity";
import { Link, useNavigate } from "react-router";
import { api, linkSecret, useSession, useRetry } from "@/lib/session";
import { device } from "../live/device";
import { useForm } from "react-hook-form";
import { ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import { Input, Notice } from "./ui/common";
export function JoinForm() {
  const [challenge, setChallenge] = useState<{
    rules: Policy;
    challenge: string;
  }>();
  const consent = useConsent();
  const [notice, setNotice] = useState<unknown>();
  const session = useSession(),
    nav = useNavigate(),
    retry = useRetry(notice);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ code: string; name: string; password: string }>({
    defaultValues: {
      code: /^\d{6}$/.test(linkSecret()) ? linkSecret() : "",
      name: "",
      password: "",
    },
  });
  return (
    <form
      className="join"
      noValidate
      onSubmit={handleSubmit(async ({ code, name, password }) => {
        if (!session.data && !name.trim()) {
          setNotice(
            Error("Sign in or enter a guest name if the host allows guests."),
          );
          return;
        }
        try {
          await consent.accept(challenge?.rules);
          const r = await api<
            { id: string } | { rules: Policy; challenge: string }
          >("rooms/join", {
            accepted: challenge?.challenge,
            code: code.trim(),
            name: session.data ? "" : name,
            password,
            device,
          });
          if ("rules" in r) {
            setChallenge(r);
            consent.set(false);
            setNotice(undefined);
            return;
          }
          nav("/room/" + r.id);
        } catch (e) {
          setNotice(e);
        }
      })}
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
            onChange: () => {
              setChallenge(undefined);
              consent.set(false);
              if (!retry.seconds) setNotice(false);
            },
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
        <Button
          type="submit"
          disabled={
            session.isPending ||
            isSubmitting ||
            !!retry.seconds ||
            (!!challenge && !consent.checked)
          }
        >
          Join Test <ArrowRight />
        </Button>
      </div>
      <p id="code-help">
        Enter the six digits from your host. Your name, progress and score are
        visible to the host.
      </p>
      {!session.data && (
        <>
          <Link
            className="inline-flex min-h-11 items-center underline"
            to="/login"
          >
            Sign in for account access
          </Link>
          <label>
            Guest name (if allowed)
            <Input maxLength={70} {...register("name")} />
          </label>
        </>
      )}
      <details>
        <summary>Room password (if required)</summary>
        <label>
          Room password
          <Input type="password" autoComplete="off" {...register("password")} />
        </label>
      </details>
      {challenge && (
        <Disclosure
          p={challenge.rules}
          checked={consent.checked}
          onChange={consent.set}
        />
      )}
      <Notice id="code-error" urgent>
        {errors.code?.message}
      </Notice>
      <Notice>{retry.message}</Notice>
    </form>
  );
}
export function JoinPage() {
  return (
    <section className="wrap page">
      <h1>Join with code</h1>
      <p>Join the waiting lobby or return to a live exam.</p>
      <JoinForm />
    </section>
  );
}
