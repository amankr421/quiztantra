import { chromium } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
import { examBrowser } from "./exam-browser.mjs";
import { liveBrowser } from "./live-browser.mjs";
import { integrityBrowser } from "./integrity-browser.mjs";
const { close, mail } = await site();
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
async function session(name) {
  const p = await (await browser.newContext()).newPage();
  p.setDefaultTimeout(10000);
  const email = name.toLowerCase() + "@example.test",
    password = randomUUID();
  async function post(path, data) {
    const r = await p.request.post(origin + "/api/v1/auth/" + path, {
      data,
      headers: { Origin: origin, "X-QuizTantra": "web" },
    });
    if (!r.ok()) throw Error("Test registration failed " + r.status());
  }
  await post("register", {
    email,
    password,
    name,
    confirm: password,
    accepted: true,
  });
  await post("verify", { password, token: await mail(email, "verify-email") });
  await post("login", { email, password });
  await p.goto(origin + "/dashboard");
  await p.getByText(/Welcome,/).waitFor();
  return p;
}
try {
  if (process.argv.includes("--integrity"))
    await integrityBrowser(
      await session("Author"),
      await session("Participant"),
      await session("Other"),
      origin,
    );
  else if (process.argv.includes("--live"))
    await liveBrowser(
      await session("Author"),
      await session("Participant"),
      await session("Other"),
      await (await browser.newContext()).newPage(),
      origin,
    );
  else
    await examBrowser(
      await session("Author"),
      await session("Participant"),
      origin,
      await session("Other"),
    );
} finally {
  await browser.close();
  await close();
}
