// Isolated synthetic registrations. No personal Chrome profile or persistent D1.
import { chromium, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
import { liveBrowser } from "./live-browser.mjs";
const { mail, sql, close } = await site();
const normal = await chromium.launchPersistentContext("", {
  channel: process.env.CI ? undefined : "chrome",
});
const browser = normal.browser();
const fill = (p, label, value) =>
  p.getByLabel(label, { exact: true }).fill(value);
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const seen = (p, text) => p.getByText(text).first().waitFor();
const requests = [];
async function register(ctx, n) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  const email = "learner" + n + "@example.test",
    password = randomUUID();
  p.on("request", (r) => {
    if (r.url().includes("/api/v1/auth/"))
      requests.push(new URL(r.url()).pathname.split("/").pop());
  });
  await p.goto(origin + "/register");
  await fill(p, "Full name", "Synthetic learner " + n);
  await fill(p, "Email address", email);
  await fill(p, "Password", password);
  await fill(p, "Confirm password", password);
  await p.getByRole("checkbox").check();
  await expect(
    p.getByRole("button", { name: "Create account", exact: true }),
  ).toBeEnabled();
  await p.locator("form").evaluate((form) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await seen(p, /If eligible/);
  await p.goto(origin + "/verify-email#" + (await mail(email, "verify-email")));
  await fill(p, "Password", password);
  await click(p, "Verify email");
  await seen(p, /Email verified\./);
  await p.goto(origin + "/login");
  await fill(p, "Email address", email);
  await fill(p, "Password", password);
  await click(p, "Sign in");
  await p.waitForURL("**/dashboard");
  return p;
}
try {
  const privateContext = await browser.newContext();
  const [host, student] = await Promise.all([
    register(normal, 1),
    register(privateContext, 2),
  ]);
  console.log("Simultaneous regular and incognito Chrome registration passed");
  const other = await register(await browser.newContext(), 3);
  for (let n = 4; n <= 12; n++) {
    const ctx = await browser.newContext();
    await register(ctx, n);
    await ctx.close();
  }
  await liveBrowser(
    host,
    student,
    other,
    await (await browser.newContext()).newPage(),
    origin,
  );
  await register(await browser.newContext(), 13);
  for (const action of ["register", "verify", "login"])
    assert.equal(requests.filter((a) => a === action).length, 13, action);
  assert.equal(
    await sql(
      "SELECT count(*) AS n FROM users WHERE verified_at IS NOT NULL",
    ).first("n"),
    13,
  );
  console.log(
    "13 verified accounts including one after live exams, exactly 13 POSTs per action",
  );
  const p = await (await browser.newContext()).newPage();
  await p.goto(origin + "/forgot-password");
  const email = "learner13@example.test",
    password = randomUUID();
  await fill(p, "Email address", email);
  await click(p, "Request reset link");
  await seen(p, /If this address/);
  await p.goto(
    origin + "/reset-password#" + (await mail(email, "reset-password")),
  );
  await fill(p, "New password", password);
  await fill(p, "Confirm password", password);
  await click(p, "Reset password");
  await seen(p, /Password updated/);
  await p.goto(origin + "/login");
  await fill(p, "Email address", email);
  await fill(p, "Password", password);
  await click(p, "Sign in");
  await p.waitForURL("**/dashboard");
  console.log("Shared-network password recovery and fresh login passed");
  const q = await (await browser.newContext()).newPage();
  const address = "shared-test@example.test";
  for (let i = 0; i < 4; i++) {
    const res = await q.request.post(origin + "/api/v1/auth/reset-request", {
      headers: { Origin: origin, "X-QuizTantra": "web" },
      data: { email: address },
    });
    assert.equal(res.status(), 202);
  }
  await q.goto(origin + "/forgot-password");
  await fill(q, "Email address", address);
  await sql(
    "UPDATE limits SET until=unixepoch()+5 WHERE hits=4 AND until>unixepoch()+900",
  ).run();
  let posts = 0;
  q.on("request", (r) => {
    if (r.url().endsWith("/auth/reset-request")) posts++;
  });
  const pending = q.waitForResponse((r) =>
    r.url().endsWith("/auth/reset-request"),
  );
  await click(q, "Request reset link");
  const response = await pending;
  assert.equal(response.status(), 429);
  const wait = Number(response.headers()["retry-after"]);
  assert.ok(wait > 0 && wait <= 5);
  const button = q.getByRole("button", { name: "Request reset link" });
  await expect(button).toBeDisabled();
  await expect(q.getByText(/Retry in [1-5]s/)).toBeVisible();
  await fill(q, "Email address", "different@example.test");
  await expect(button).toBeEnabled();
  await fill(q, "Email address", address);
  await expect(button).toBeDisabled();
  await expect(button).toBeEnabled({ timeout: 7000 });
  assert.equal(posts, 1);
  console.log(
    "Retry-After countdown, email isolation and no automatic resubmission passed",
  );
} finally {
  await normal.close();
  await close();
}
