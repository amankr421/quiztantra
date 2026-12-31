import { argon2id } from "@noble/hashes/argon2.js";
import { setup, origin } from "./harness.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const { mf, sql, mail, inbox } = await setup();
const email = "person@example.test";
const password = randomUUID();
const register = {
  name: "Test Person",
  email,
  password,
  confirm: password,
  accepted: true,
};
function client() {
  let cookie = "",
    csrf = "";
  return {
    async call(path, status = 200, body, extra = {}) {
      const start = performance.now();
      const r = await mf.dispatchFetch(origin + "/api/v1/" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-QuizTantra": "web",
          Origin: origin,
          cookie,
          "X-CSRF": csrf,
          ...extra,
        },
        body: typeof body === "string" ? body : JSON.stringify(body),
      });
      const ms = Math.round(performance.now() - start);
      const response = await r.json();
      assert.equal(
        r.status,
        status,
        path +
          " expected " +
          status +
          " actual " +
          r.status +
          " " +
          (response.error ?? ""),
      );
      assert.ok(response.requestId);
      assert.equal(r.headers.get("cache-control"), "no-store");
      assert.ok(
        !/encoded|argon2id|passwordHash|stack|token":|digest":|D1_ERROR/.test(
          JSON.stringify(response),
        ),
      );
      const next = r.headers.get("set-cookie");
      if (next) {
        assert.ok(/HttpOnly/i.test(next));
        assert.ok(/SameSite=Lax/i.test(next));
        cookie = next.split(";")[0];
      }
      if (path === "me") csrf = response.data?.csrf ?? "";
      if (
        ["auth/login", "auth/register", "auth/reset"].includes(path) &&
        status < 300
      )
        console.log(path, status, ms + " ms");
      return response.data;
    },
    get cookie() {
      return cookie;
    },
  };
}
const a = client(),
  b = client();
try {
  await a.call("health");
  await a.call("auth/register", 403, register, {
    Origin: "https://example.invalid",
  });
  await a.call("auth/register", 403, register, { "X-QuizTantra": "" });
  await a.call("auth/register", 413, "x".repeat(17000));
  await a.call("auth/register", 400, "{");
  await a.call("auth/register", 400, { ...register, role: "admin" });
  await a.call("auth/register", 400, { ...register, accepted: false });
  await a.call("auth/register", 400, { ...register, password: "short" });
  for (const weak of [
    "moss7!x",
    "moss rain!",
    "moss rain7",
    "abc12345!",
    "passw0rd!",
    "qwerty@123",
    "x".repeat(127) + "9!",
  ]) {
    await a.call("auth/register", 400, {
      ...register,
      password: weak,
      confirm: weak,
    });
  }
  // Invalid bodies above must leave the registration allowance untouched.
  await Promise.all([
    a.call("auth/register", 202, register),
    b.call("auth/register", 202, {
      ...register,
      email: " PERSON@EXAMPLE.TEST ",
    }),
  ]);
  assert.equal(await sql("SELECT count(*) n FROM users").first("n"), 1);
  const repeated = { ...register, email: "repeat@example.test" };
  for (let i = 0; i < 8; i++)
    await client().call("auth/register", 202, repeated);
  await client().call("auth/register", 429, {
    ...repeated,
    email: " REPEAT@example.test ",
  });
  const verify = await mail(email, "verify-email");
  assert.ok(
    (await sql("SELECT digest FROM tokens").first("digest")) !== verify,
  );
  await a.call("auth/login", 403, { email, password });
  await a.call("auth/resend", 202, { email });
  await sql("UPDATE tokens SET expires_at=0,created_at=0").run();
  await a.call("auth/verify", 400, { token: verify, password });
  await a.call("auth/resend", 202, { email });
  inbox.splice(0, 1);
  const valid = await mail(email, "verify-email");
  await a.call("auth/verify", 400, { token: "a".repeat(64), password });
  await a.call("auth/verify", 200, { token: valid, password });
  await a.call("auth/verify", 400, { token: valid, password });
  await a.call("auth/login", 401, { email, password: "wrong" });
  // Successful sign-ins and session reads must not deplete failure budgets.
  for (let i = 0; i < 12; i++) {
    const fresh = client();
    await fresh.call("auth/login", 200, { email, password });
    await fresh.call("me");
    await fresh.call("auth/logout", 200, {});
  }
  await a.call("auth/login", 200, { email, password, remember: true });
  const me = await a.call("me");
  const other = "other@example.test";
  const short = "v " + randomUUID().slice(0, 4) + "9!";
  await b.call("auth/register", 202, {
    ...register,
    email: other,
    password: short,
    confirm: short,
  });
  await b.call("auth/verify", 200, {
    token: await mail(other, "verify-email"),
    password: short,
  });
  await b.call("auth/login", 200, { email: other, password: short });
  const second = await b.call("me");
  await a.call("me/revoke", 404, { id: (await b.call("me/sessions"))[0].id });
  assert.ok(await b.call("me"));
  await b.call("admin/permission", 403, {});
  await b.call("me/delete", 403, { current: "wrong", confirm: "DELETE" });
  await b.call("me/delete", 202, { current: short, confirm: "DELETE" });
  assert.equal(await b.call("me"), null);
  assert.ok(
    await sql(
      "SELECT requested_at FROM deletion_requests WHERE user_id=?",
      second.id,
    ).first(),
  );
  assert.equal(
    (await a.call("me/export", 200, { current: password })).email,
    email,
  );
  assert.equal(me.role, "student");
  assert.ok(me.verified);
  await a.call("admin/users", 403);
  await a.call("admin/action", 403, {});
  await a.call(
    "me/profile",
    403,
    { name: "A", theme: "light" },
    { "X-CSRF": "bad" },
  );
  await a.call("me/profile", 400, {
    name: "A",
    theme: "light",
    role: "super_admin",
  });
  const text = "O'Neil; SELECT";
  await a.call("me/profile", 200, { name: text, theme: "dark" });
  assert.equal((await a.call("me")).name, text);
  await b.call("auth/login", 200, { email, password });
  await b.call("me");
  assert.ok(a.cookie !== b.cookie);
  const sessions = await a.call("me/sessions");
  assert.equal(sessions.length, 2);
  await a.call("me/revoke", 200, {
    id: sessions.find((s) => !s.is_current).id,
  });
  assert.equal(await b.call("me"), null);
  await b.call("auth/login", 200, { email, password });
  await sql("UPDATE sessions SET expires_at=0 WHERE remembered=0").run();
  assert.equal(await b.call("me"), null);
  await b.call("auth/login", 200, { email, password });
  await a.call("me/logout-all", 200, {});
  assert.equal(await b.call("me"), null);
  await a.call("auth/login", 200, { email, password });
  await a.call("me");
  await a.call("auth/logout", 200, {});
  assert.equal(await a.call("me"), null);
  await b.call("auth/login", 200, { email, password });
  await sql("UPDATE sessions SET last_seen=unixepoch()-2000").run();
  assert.equal(await b.call("me"), null);
  await sql("DELETE FROM limits").run();
  const recovery = await a.call("auth/reset-request", 202, { email });
  assert.deepEqual(
    await b.call("auth/reset-request", 202, { email: "none@example.test" }),
    recovery,
  );
  const expired = await mail(email, "reset-password");
  const next = randomUUID() + "🌻".repeat(92);
  const reset = { token: expired, password: next, confirm: next };
  await sql("UPDATE tokens SET expires_at=0,created_at=0").run();
  await a.call("auth/reset", 400, reset);
  inbox.splice(0);
  await a.call("auth/reset-request", 202, { email });
  reset.token = await mail(email, "reset-password");
  await b.call("auth/login", 200, { email, password });
  await a.call("auth/reset", 400, { ...reset, token: "0".repeat(64) });
  await a.call("auth/reset", 400, {
    ...reset,
    password: "Password1!",
    confirm: "Password1!",
  });
  await a.call("auth/reset", 400, { ...reset, confirm: "different" });
  await a.call("auth/reset", 200, reset);
  assert.equal(await b.call("me"), null);
  await a.call("auth/reset", 400, reset);
  await a.call("auth/login", 401, { email, password });
  await a.call("auth/login", 200, { email, password: next });
  await a.call("me");
  await a.call("me/password", 400, {
    current: next,
    password: "summer2025!",
    confirm: "summer2025!",
  });
  await a.call("me/password", 400, {
    current: next,
    password,
    confirm: "different",
  });
  await a.call("me/password", 200, {
    current: next,
    password,
    confirm: password,
  });
  assert.equal(await a.call("me"), null);
  await sql("DELETE FROM limits").run();
  await sql("UPDATE users SET status='suspended'").run();
  await a.call("auth/login", 401, { email, password });
  for (let i = 0; i < 10; i++)
    await b.call("auth/login", 401, { email: "nobody@example.test", password });
  await a.call("auth/login", 429, { email: "nobody@example.test", password });
  // Advance only the short windows in this isolated fixture. Blocked retries
  // must not spend the five remaining slots of the longer window.
  await sql("UPDATE limits SET until=0 WHERE until<=unixepoch()+60").run();
  for (let i = 0; i < 5; i++)
    await b.call("auth/login", 401, { email: "NOBODY@example.test", password });
  await a.call("auth/login", 429, { email: "nobody@example.test", password });
  await sql("UPDATE limits SET until=0 WHERE until<=unixepoch()+60").run();
  await a.call("auth/login", 429, { email: "nobody@example.test", password });
  await client().call("auth/reset-request", 202, {
    email: "nobody@example.test",
  });
  await client().call("auth/resend", 202, { email: "nobody@example.test" });
  await sql("UPDATE users SET status='active' WHERE id=?", me.id).run();
  await sql(
    "INSERT INTO passkeys VALUES(?,?,?,0)",
    me.id,
    randomUUID(),
    "00",
  ).run();
  await sql(
    "INSERT INTO staff_factors(user_id,secret,last_step,recovery) VALUES(?,'fixture',0,'[]')",
    me.id,
  ).run();
  await sql(
    "INSERT INTO audit(target,action,detail) VALUES(?,'bootstrap','super_admin')",
    me.id,
  ).run();
  await assert.rejects(
    sql("UPDATE user_roles SET role='student' WHERE user_id=?", me.id).run(),
  );
  await assert.rejects(
    sql("UPDATE users SET status='suspended' WHERE id=?", me.id).run(),
  );
  assert.equal(
    await sql("SELECT role FROM user_roles WHERE user_id=?", me.id).first(
      "role",
    ),
    "super_admin",
  );
  // Isolate ordinary admin policy from the browser's real WebAuthn ceremony.
  const staffEmail = "staff@example.test";
  await b.call("auth/register", 202, { ...register, email: staffEmail });
  await b.call("auth/verify", 200, {
    token: await mail(staffEmail, "verify-email"),
    password,
  });
  const staffId = await sql(
    "SELECT id FROM users WHERE email=?",
    staffEmail,
  ).first("id");
  await sql(
    "INSERT INTO passkeys VALUES(?,?,?,0)",
    staffId,
    randomUUID(),
    "00",
  ).run();
  await sql(
    "INSERT INTO staff_factors(user_id,secret,last_step,recovery) VALUES(?,'fixture',0,'[]')",
    staffId,
  ).run();
  await sql(
    "UPDATE user_roles SET role='admin' WHERE user_id=?",
    staffId,
  ).run();
  await b.call("auth/login", 200, { email: staffEmail, password });
  await b.call("admin/users", 403);
  await sql(
    "UPDATE sessions SET strong_at=unixepoch(),mfa=1 WHERE user_id=?",
    staffId,
  ).run();
  await b.call("me");
  await b.call("admin/users");
  const action = { current: password, confirm: true, id: me.id };
  await b.call("admin/action", 403, { ...action, action: "suspend" });
  await b.call("admin/action", 403, {
    ...action,
    action: "role",
    role: "super_admin",
  });
  await b.call("admin/action", 403, {
    ...action,
    action: "role",
    role: "student",
    id: staffId,
  });
  await b.call("admin/permission", 403, {
    current: password,
    confirm: true,
    permission: "audit.read",
    enabled: false,
  });
  await sql(
    "INSERT INTO audit(actor,action,detail) VALUES(?,'restrict_admin','audit.read')",
    me.id,
  ).run();
  assert.equal(await b.call("me"), null);
  // A pre-policy password can still authenticate without rewriting its hash.
  const legacy = randomUUID().replace(/[^a-z]/g, "") + " legacy phrase here";
  const salt = randomUUID();
  const hash = Buffer.from(
    argon2id(legacy, salt, { m: 19456, t: 2, p: 1, dkLen: 32 }),
  ).toString("hex");
  const encoded = ["argon2id", "v=19", "m=19456,t=2,p=1", salt, hash].join("$");
  await sql(
    "UPDATE credentials SET encoded=? WHERE user_id=?",
    encoded,
    staffId,
  ).run();
  await b.call("auth/login", 200, { email: staffEmail, password: legacy });
  assert.ok(
    (await sql(
      "SELECT encoded FROM credentials WHERE user_id=?",
      staffId,
    ).first("encoded")) === encoded,
  );
  console.log(
    "Identity, session, recovery, permission, validation and abuse assertions passed",
  );
} finally {
  await mf.dispose();
}
const noMail = await setup("production", "offline");
try {
  const site = "https://fixture.invalid/api/v1/";
  const pages = "https://quiztantra.pages.dev";
  for (const [target, source, expected] of [
    [pages, pages, 200],
    [pages, "https://foo.quiztantra.pages.dev", 403],
    [pages, "https://fixture.invalid", 403],
    ["https://fixture.invalid", pages, 403],
  ]) {
    const response = await noMail.mf.dispatchFetch(target + "/api/v1/me", {
      headers: { Origin: source },
    });
    assert.equal(response.status, expected);
    assert.equal(response.headers.has("Access-Control-Allow-Origin"), false);
    await response.text();
  }
  for (const path of [
    "/",
    "/tests?category=English",
    "/admin/login",
    "/reset-password",
    "//example.org/unsafe",
  ]) {
    const r = await noMail.mf.dispatchFetch("https://fixture.invalid" + path, {
      redirect: "manual",
    });
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), pages + path);
    assert.equal(new URL(r.headers.get("location")).origin, pages);
    assert.equal(r.headers.get("cache-control"), "no-store");
  }
  const capabilities = await noMail.mf.dispatchFetch(site + "capabilities");
  assert.equal((await capabilities.json()).data.emailEnabled, false);
  for (const action of ["register", "resend", "reset-request"]) {
    const r = await noMail.mf.dispatchFetch(site + "auth/" + action, {
      method: "POST",
      headers: {
        Origin: "https://fixture.invalid",
        "X-QuizTantra": "web",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    assert.equal(r.status, 503);
  }
  assert.equal((await noMail.mf.dispatchFetch(site + "me")).status, 200);
  assert.equal(noMail.inbox.length, 0);
  console.log(
    "Email-disabled production denies delivery flows while serving sessions",
  );
} finally {
  await noMail.mf.dispose();
}
const prod = await setup("production");
try {
  const r = await prod.mf.dispatchFetch(origin + "/api/v1/me");
  assert.equal(r.status, 503);
  assert.equal(prod.inbox.length, 0);
  console.log("Unconfigured production denied");
} finally {
  await prod.mf.dispose();
}
// Isolated workerd on a synthetic HTTPS origin. No delivery or remote requests.
const secure = await setup("production", true);
try {
  const site = "https://fixture.invalid";
  const login = async () => {
    const response = await secure.mf.dispatchFetch(
      site + "/api/v1/auth/login",
      {
        method: "POST",
        headers: {
          Origin: site,
          "X-QuizTantra": "web",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "unknown@example.test",
          password: randomUUID(),
        }),
      },
    );
    await response.text();
    return response.status;
  };
  const outcomes = await Promise.all(Array.from({ length: 7 }, login));
  assert.deepEqual(outcomes.sort(), [401, 401, 401, 401, 401, 429, 429]);
  console.log(
    "Production-mode concurrent failure cap enforced in isolated workerd",
  );
} finally {
  await secure.mf.dispose();
}
