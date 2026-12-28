// Only synthetic data and disposable bindings. Never print enrollment material.
import { staffGrant } from "../../../scripts/staff-grant.mjs";
import { setup, origin } from "./harness.mjs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { TOTP } from "otpauth";
const { mf, sql, mail } = await setup();
function browser() {
  const jar = new Map();
  let csrf = "";
  return async (path, input, status = 200) => {
    const res = await mf.dispatchFetch(origin + "/api/v1/" + path, {
      method: input ? "POST" : "GET",
      body: JSON.stringify(input),
      headers: {
        Origin: origin,
        "X-QuizTantra": "web",
        "Content-Type": "application/json",
        "X-CSRF": csrf,
        Cookie: Array.from(jar.values()).join("; "),
      },
    });
    const json = await res.json();
    assert.equal(
      res.status,
      status,
      path + " " + res.status + " " + (json.error ?? ""),
    );
    for (const v of res.headers.getSetCookie()) {
      assert.ok(/HttpOnly/i.test(v));
      jar.set(v.split("=")[0], v.split(";")[0]);
    }
    if (path === "me") csrf = json.data?.csrf ?? "";
    return json.data;
  };
}
const email = "synthetic-owner@example.test",
  pass = randomUUID(),
  password = "Az!3" + randomUUID();
const setupAccount = { email, password: pass };
const a = browser(),
  b = browser();
async function previous(secret) {
  // Leave room to send the adjacent-step code before the next boundary.
  const remaining = 30000 - (Date.now() % 30000);
  if (remaining < 2000)
    await new Promise((resolve) => setTimeout(resolve, remaining + 50));
  return gen(secret, -1);
}
const gen = (s, offset = 0) =>
  new TOTP({ secret: s }).generate({ timestamp: Date.now() + offset * 30000 });
try {
  await a(
    "auth/register",
    { ...setupAccount, name: "Synthetic owner", confirm: pass, accepted: true },
    202,
  );
  await a("auth/verify", {
    token: await mail(email, "verify-email"),
    password: pass,
  });
  await a("staff/begin", setupAccount, 403);
  const grant = staffGrant(email);
  await sql(grant).run();
  const { ticket, secret } = await a("staff/begin", setupAccount);
  const confirm = {
    ticket,
    password,
    confirm: password,
    code: await previous(secret),
  };
  await a("staff/finish", { ...confirm, password: pass, confirm: pass }, 400);
  await a("staff/finish", { ...confirm, code: gen(secret, -4) }, 403);
  assert.equal(
    await sql("SELECT role FROM user_roles").first("role"),
    "student",
  );
  const { codes } = await a("staff/finish", {
    ...confirm,
    code: await previous(secret),
  });
  assert.equal(codes.length, 8);
  await a("staff/finish", confirm, 403);
  assert.equal((await sql(grant).run()).meta.changes, 0);
  assert.equal((await sql(staffGrant(email, true)).run()).meta.changes, 0);
  const stored = await sql("SELECT secret,recovery FROM staff_factors").first();
  assert(
    !stored.secret.includes(secret) && !stored.recovery.includes(codes[0]),
  );
  const sign = {
    email,
    password,
    code: gen(secret),
    trust: true,
    remember: true,
  };
  await b("auth/login", { email, password });
  await b("me");
  await b("admin/overview", undefined, 403);
  await b("factor/options", { current: password }, 403);
  const statuses = await Promise.allSettled([
    a("staff/login", sign),
    a("staff/login", sign),
  ]);
  assert.equal(statuses.filter((s) => s.status === "fulfilled").length, 1);
  await a("me");
  await a("admin/overview");
  await a("staff/login", sign, 403);
  assert.equal(
    await sql("SELECT expires_at-created_at n FROM sessions WHERE mfa=1").first(
      "n",
    ),
    604800,
  );
  await a("auth/logout", {});
  const trusted = { ...sign, code: "", trust: false, remember: false };
  await b("staff/login", trusted, 403);
  await a("staff/login", trusted);
  await a("me");
  const cfg = await a("admin/settings");
  await a(
    "admin/settings",
    { ...cfg, current: password, reason: "Synthetic check" },
    403,
  );
  const [device] = await a("staff/browsers");
  await a("staff/forget", { id: device.id });
  await a("auth/logout", {});
  await a("staff/login", trusted, 403);
  const recovery = { email, password, proof: codes[0] };
  const second = await b("staff/begin", recovery);
  await b("staff/begin", recovery, 403);
  await b("staff/finish", {
    ...confirm,
    ticket: second.ticket,
    code: await previous(second.secret),
  });
  assert.equal(await sql("SELECT count(*) n FROM sessions").first("n"), 0);
  await a("staff/begin", { ...recovery, proof: codes[1] }, 403);
  await a("staff/login", { ...sign, code: gen(second.secret) });
  await a("me");
  await a(
    "me/password",
    { current: password, password: pass, confirm: pass },
    400,
  );
  await a("me/logout-all", {});
  await a("staff/login", trusted, 403);
  // Recreate an older passkey-only Super Admin in this disposable binding.
  await sql(
    "INSERT INTO passkeys SELECT id,?,?,0 FROM users WHERE email=?",
    randomUUID(),
    randomUUID(),
    email,
  ).run();
  await sql("DELETE FROM staff_factors").run();
  await sql("UPDATE users SET epoch=epoch+1").run();
  assert.equal((await sql(staffGrant(email, true)).run()).meta.changes, 1);
  const legacy = await b("staff/begin", { email, password });
  await b("staff/finish", {
    ...confirm,
    ticket: legacy.ticket,
    code: await previous(legacy.secret),
  });
  await b("staff/login", { ...sign, code: gen(legacy.secret) });
  await b("me");
  await b("admin/overview");
  assert.equal((await sql(staffGrant(email, true)).run()).meta.changes, 0);
  const invitee = "synthetic-moderator@example.test";
  const other = browser();
  await other(
    "auth/register",
    {
      ...setupAccount,
      email: invitee,
      name: "Synthetic moderator",
      confirm: pass,
      accepted: true,
    },
    202,
  );
  await other("auth/verify", {
    token: await mail(invitee, "verify-email"),
    password: pass,
  });
  const target = await sql("SELECT id FROM users WHERE email=?", invitee).first(
    "id",
  );
  await b("admin/action", {
    id: target,
    current: password,
    role: "moderator",
    action: "role",
    confirm: true,
  });
  assert.equal(
    await sql("SELECT role FROM user_roles WHERE user_id=?", target).first(
      "role",
    ),
    "student",
  );
  const invite = await other("staff/begin", { email: invitee, password: pass });
  await other("staff/finish", {
    ...confirm,
    ticket: invite.ticket,
    code: await previous(invite.secret),
  });
  await other("staff/login", {
    ...sign,
    email: invitee,
    code: gen(invite.secret),
  });
  await other("me");
  await other("admin/table?section=moderation");
  await other("admin/users", undefined, 403);
  console.log(
    "Owner enrollment, encrypted secret, replay, drift, recovery, staff isolation, persistence, trust, fresh checks and revocation passed",
  );
} finally {
  await mf.dispose();
}
