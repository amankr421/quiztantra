import { local, sql, type C, type Env } from "./core";
import { digest, random } from "./security";
type Message = { to: string; subject: string; text: string };
export async function deliver(env: Env, message: Message) {
  let response: Response;
  if (local(env)) {
    if (!env.MAIL_KEY) throw Error("Mail adapter unavailable");
    const request = new Request(
      env.LOCAL_MAIL
        ? "https://mail.internal/send"
        : "http://127.0.0.1:8788/send",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.MAIL_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(message),
        redirect: "manual",
      },
    );
    response = env.LOCAL_MAIL
      ? await env.LOCAL_MAIL.fetch(request)
      : await fetch(request);
  } else {
    if (env.MODE !== "production" || !env.BREVO_KEY || !env.FROM_EMAIL)
      throw Error("Mail adapter unavailable");
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      redirect: "manual",
      headers: { "api-key": env.BREVO_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { email: env.FROM_EMAIL },
        to: [{ email: message.to }],
        subject: message.subject,
        textContent: message.text,
      }),
    });
  }
  if (!response.ok) throw Error("Mail delivery failed");
}
export async function sendLink(
  c: C,
  address: string,
  purpose: "verify" | "reset",
  staffOnly = false,
) {
  const verify = purpose === "verify",
    raw = random(),
    hash = await digest(raw);
  const row = await sql(
    c,
    `INSERT INTO tokens(user_id,purpose,digest,expires_at)
 SELECT id,?,?,unixepoch()+? FROM users WHERE email=? AND status='active' AND (?='reset' OR verified_at IS NULL) AND (?=0 OR EXISTS(SELECT 1 FROM staff_factors f JOIN user_roles r USING(user_id) WHERE f.user_id=users.id AND r.role IN ('moderator','admin','super_admin')))
 ON CONFLICT(user_id,purpose) DO UPDATE SET digest=excluded.digest,created_at=unixepoch(),expires_at=excluded.expires_at
 WHERE tokens.created_at<=unixepoch()-60 RETURNING user_id`,
    purpose,
    hash,
    verify ? 86400 : 900,
    address,
    purpose,
    +staffOnly,
  ).first<{ user_id: string }>();
  if (!row) return;
  try {
    await deliver(c.env, {
      to: address,
      subject: verify
        ? "Verify your QuizTantra email"
        : "Reset your QuizTantra password",
      text:
        c.env.ORIGIN +
        (verify ? "/verify-email" : "/reset-password") +
        "#" +
        raw,
    });
  } catch {
    await c.env.DB.batch([
      sql(c, "DELETE FROM tokens WHERE digest=?", hash),
      sql(
        c,
        "INSERT INTO security_events(user_id,event) VALUES(?,'mail_failed')",
        row.user_id,
      ),
    ]);
  }
}
export function notify(c: C, to: string) {
  c.executionCtx.waitUntil(
    deliver(c.env, {
      to,
      subject: "QuizTantra security notice",
      text: "Your password changed. All sessions have been closed.",
    }).catch(() => console.error("Password notice unavailable")),
  );
}
