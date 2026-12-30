import { local, sql, type C, type Env } from "./core";
import { digest, random } from "./security";
export function mailReady(env: Env) {
  return (
    local(env) ||
    (env.MODE === "production" &&
      /^[a-f0-9]{64}$/.test(env.QT_MAIL_KEY ?? "") &&
      /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
        env.QT_MAIL_URL ?? "",
      ))
  );
}
async function sign(key: string, data: string) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export const otpDigest = (env: Env, address: string, code: string) =>
  sign(env.RATE_SECRET, "verify-otp:" + address + ":" + code);
function otp() {
  let n: number;
  do {
    n = crypto.getRandomValues(new Uint32Array(1))[0]!;
  } while (n >= 4294000000);
  return String(n % 1000000).padStart(6, "0");
}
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
    if (!mailReady(env)) throw Error("Mail adapter unavailable");
    const timestamp = Math.floor(Date.now() / 1000),
      nonce = crypto.randomUUID(),
      payload = JSON.stringify(message);
    const signature = await sign(
      env.QT_MAIL_KEY!,
      "v1." + timestamp + "." + nonce + "." + payload,
    );
    const signal = AbortSignal.timeout(20000);
    response = await fetch(env.QT_MAIL_URL!, {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timestamp, nonce, payload, signature }),
      signal,
    });
    if ([302, 303].includes(response.status)) {
      const dest = new URL(response.headers.get("location") ?? "");
      if (dest.origin !== "https://script.googleusercontent.com")
        throw Error("Invalid mail redirect");
      response = await fetch(dest, { redirect: "manual", signal });
    }
    if (!response.ok || (await response.json<{ ok: boolean }>()).ok !== true)
      throw Error("Mail rejected");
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
    useCode = verify && !local(c.env),
    raw = useCode ? otp() : random(),
    hash = useCode ? await otpDigest(c.env, address, raw) : await digest(raw);
  const row = await sql(
    c,
    `INSERT INTO tokens(user_id,purpose,digest,expires_at)
 SELECT id,?,?,unixepoch()+? FROM users WHERE email=? AND status='active' AND (?='reset' OR verified_at IS NULL) AND (?=0 OR EXISTS(SELECT 1 FROM staff_factors f JOIN user_roles r USING(user_id) WHERE f.user_id=users.id AND r.role IN ('moderator','admin','super_admin')))
 ON CONFLICT(user_id,purpose) DO UPDATE SET digest=excluded.digest,created_at=unixepoch(),expires_at=excluded.expires_at
 WHERE tokens.created_at<=unixepoch()-60 RETURNING user_id`,
    purpose,
    hash,
    useCode ? 600 : verify ? 86400 : 900,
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
      text: useCode
        ? "Your verification code is " +
          raw +
          ". It expires in 10 minutes.\n\nEnter it with your registration password at " +
          c.env.ORIGIN +
          "/verify-email"
        : (local(c.env)
            ? ""
            : "Use this single-use link within 15 minutes to choose a new password. If you did not request this, ignore this email.\n\n") +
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
