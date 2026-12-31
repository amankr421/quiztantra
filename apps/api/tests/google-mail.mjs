// Synthetic production-mode fixture. No real messages or remote database.
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { Response } from "miniflare";
import { setup } from "./harness.mjs";

const props = { QT_MAIL_KEY: randomBytes(32).toString("hex") },
  messages = [];
let quota = 100;
const ctx = vm.createContext({
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props[k],
      setProperties: (v) => Object.assign(props, v),
    }),
  },
  Utilities: {
    Charset: { UTF_8: "utf8" },
    computeHmacSha256Signature: (s, k) =>
      Array.from(createHmac("sha256", k).update(s).digest()),
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
  },
  MailApp: {
    getRemainingDailyQuota: () => quota,
    sendEmail: (m) => messages.push(m),
  },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }),
  },
});
vm.runInContext(readFileSync("scripts/apps-script/quiztantra.gs", "utf8"), ctx);
const deliver = (envelope) =>
  ctx.doPost({ postData: { contents: JSON.stringify(envelope) } }).ok;
let last;
const { mf, sql } = await setup(
  "production",
  true,
  undefined,
  "200",
  async (r) => {
    if (r.url === "https://script.googleusercontent.com/result") {
      assert.equal(r.method, "GET");
      return Response.json({ ok: true });
    }
    assert.equal(r.url, "https://script.google.com/macros/s/test/exec");
    last = await r.json();
    if (!deliver(last)) return Response.json({ ok: false });
    return new Response(null, {
      status: 302,
      headers: { Location: "https://script.googleusercontent.com/result" },
    });
  },
  props.QT_MAIL_KEY,
);
const email = "study@example.test",
  password = randomUUID() + "!8",
  site = "https://quiztantra.pages.dev";
async function post(path, data) {
  const r = await mf.dispatchFetch(site + "/api/v1/auth/" + path, {
    method: "POST",
    headers: {
      Origin: site,
      "X-QuizTantra": "web",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (path === "login" && r.status === 200) {
    const cookie = r.headers.get("set-cookie");
    assert.match(cookie, /^__Host-qt=/);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /HttpOnly/i);
    assert.doesNotMatch(cookie, /Domain=/i);
  }
  await r.text();
  return r.status;
}
async function wait(n) {
  for (let i = 0; i < 120 && messages.length < n; i++)
    await new Promise((r) => setTimeout(r, 30));
  assert.equal(messages.length, n);
}
try {
  assert.equal(
    await post("register", {
      email,
      password,
      name: "Synthetic student",
      confirm: password,
      accepted: true,
    }),
    202,
  );
  await wait(1);
  assert.ok(messages[0].body.includes(site + "/verify-email"));
  const code = messages[0].body.match(/\d{6}/)[0];
  assert.equal(deliver(last), false);
  assert.equal(deliver({ ...last, nonce: randomUUID() }), false);
  assert.equal(await post("login", { email, password }), 403);
  assert.equal(
    await post("verify", { email, password: randomUUID(), code }),
    400,
  );
  await sql("UPDATE tokens SET expires_at=0,created_at=0").run();
  assert.equal(await post("verify", { email, password, code }), 400);
  assert.equal(await post("resend", { email }), 202);
  await wait(2);
  const next = messages[1].body.match(/\d{6}/)[0];
  const verify = () => post("verify", { email, password, code: next });
  assert.deepEqual(
    (await Promise.all([verify(), verify()])).sort(),
    [200, 400],
  );
  assert.equal(await verify(), 400);
  assert.equal(await post("login", { email, password }), 200);
  assert.equal(await post("reset-request", { email }), 202);
  await wait(3);
  assert.ok(messages[2].body.includes(site + "/reset-password#"));
  const token = messages[2].body.split("#")[1],
    newPassword = randomUUID() + "!3";
  const reset = () =>
    post("reset", { token, password: newPassword, confirm: newPassword });
  assert.equal(await reset(), 200);
  await wait(4);
  assert.equal(messages[3].subject, "QuizTantra security notice");
  assert.equal(await reset(), 400);
  assert.equal(await post("login", { email, password: newPassword }), 200);
  quota = 5;
  assert.equal(await post("reset-request", { email }), 202);
  for (
    let i = 0;
    i < 100 &&
    (await sql(
      "SELECT count(*) n FROM security_events WHERE event='mail_failed'",
    ).first("n")) === 0;
    i++
  )
    await new Promise((r) => setTimeout(r, 25));
  assert.equal(
    await sql(
      "SELECT count(*) n FROM security_events WHERE event='mail_failed'",
    ).first("n"),
    1,
  );
  assert.equal(await sql("SELECT count(*) n FROM tokens").first("n"), 0);
  assert.equal(messages.length, 4);
  console.log(
    "Google mail fixture passed signing, replay, redirect, OTP, expiry, concurrent use, resend, reset, notice and quota rejection",
  );
} finally {
  await mf.dispose();
}
