import { quizFixture } from "./exam-browser.mjs";
import { expect } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function integrityBrowser(h, p, b, origin) {
  const dir = origin.endsWith("8787")
    ? ".cache/integrity-local"
    : ".cache/integrity";
  mkdirSync(dir, { recursive: true });
  const see = (page, re) =>
    page.getByText(re).first().waitFor({ timeout: 18000 });
  const click = (page, name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const confirm = async (page, name) => {
    page.once("dialog", (d) => d.accept());
    await click(page, name);
  };
  const shot = async (page, name) => {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow",
    );
    await page.screenshot({
      path: dir + "/" + name + ".png",
      fullPage: true,
      mask: [page.locator(".invite strong,.invite svg")],
    });
  };
  const me = async (page) =>
    (await (await page.request.get(origin + "/api/v1/me")).json()).data;
  const post = async (page, path, data) =>
    page.request.post(origin + "/api/v1/" + path, {
      data,
      headers: {
        "X-QuizTantra": "web",
        "X-CSRF": (await me(page)).csrf,
        Origin: origin,
      },
    });
  const f = await quizFixture(h, p, origin);
  const policy = {
    enabled: true,
    fullscreen: true,
    exit: true,
    focus: true,
    tab: true,
    clipboard: "restrict",
    auto: true,
    max: 2,
  };
  const doc = {
    ...f.doc,
    integrity: policy,
    participants: [(await me(p)).id, (await me(b)).id].join("\n"),
  };
  let target = await f.post("save", { target: f.quiz, doc });
  const publish = async () =>
    (await f.post("action", { ...target, action: "publish" })).release;
  const release = await publish();
  await h.goto(origin + "/create/" + target.id);
  await click(h, "Settings");
  await see(h, /Examination integrity/);
  await shot(h, "settings");
  assert.equal(
    (await post(p, "exams/start", { release, ordinal: 1 })).status(),
    403,
  );
  await p.goto(origin + "/share/" + release);
  await p.getByLabel(/I understand/).check();
  await click(p, "Start Test");
  await p.getByRole("radio", { name: "Stack", exact: true }).check();
  await see(p, /^Saved$/);
  const attempt = p.url().split("/").pop();
  assert.equal(
    (await b.request.get(origin + "/api/v1/exams/attempt/" + attempt)).status(),
    404,
  );
  await p.evaluate(() => document.exitFullscreen());
  await see(p, /Warning 1/);
  await p.reload();
  await see(p, /Warning 1/);
  await p.context().setOffline(true);
  await see(p, /Offline\./);
  await p.context().setOffline(false);
  await see(p, /Connection interrupted/);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ colorScheme: "dark" });
  const blocked = await p
    .locator(".sitting")
    .evaluate(
      (el) =>
        !el.dispatchEvent(
          new Event("paste", { bubbles: true, cancelable: true }),
        ),
    );
  assert.ok(blocked);
  await see(p, /Limit reached/);
  await shot(p, "warning");
  await see(p, /Integrity report/);
  await see(p, /1 \/ 5/);
  await see(p, /Automatic submission reason · Integrity limit/);
  await shot(p, "report");
  await click(p, "Request review");
  await see(p, /Review requested/);
  assert.equal((await post(b, "exams/review", { id: attempt })).status(), 404);
  await h.goto(origin + "/results/" + target.id);
  await h.locator("summary").filter({ hasText: "Integrity" }).first().click();
  await click(h, "Check review status");
  await click(h, "Dismiss observations");
  await see(h, /Dismissed/);
  console.log(
    "Strict acknowledgement, fullscreen exit, reload, offline recovery, clipboard, grace, score, access and appeal passed",
  );
  doc.integrity = {
    ...policy,
    fullscreen: false,
    auto: false,
    max: 1,
    clipboard: "monitor",
  };
  target = await f.post("save", { target, doc });
  await publish();
  await h.goto(origin + "/create");
  await h
    .getByRole("button", { name: /Actions for Data structures/ })
    .first()
    .click();
  await h.getByRole("menuitem", { name: "Host live exam" }).click();
  await click(h, "Open lobby");
  await see(h, /^Connected$/);
  const code = await h.locator(".invite strong").innerText();
  for (const page of [p, b]) {
    await page.goto(origin + "/join");
    await page.getByLabel("Exam code").fill(code);
    await click(page, "Join Test");
    await page.getByLabel(/I understand/).check();
    await click(page, "Join Test");
    await see(page, /Waiting for the host/);
  }
  await see(h, /2 connected/);
  await confirm(h, "Start exam");
  await see(p, /Monitoring on/);
  await see(b, /Monitoring on/);
  await p.bringToFront();
  // Playwright otherwise forces document.hasFocus() even in background tabs.
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  const [tab] = await Promise.all([
    p.waitForEvent("popup"),
    p.evaluate(() => {
      window.open("about:blank", "_blank");
    }),
  ]);
  await p.bringToFront();
  await p.waitForFunction(() => !document.hidden);
  await p.waitForTimeout(900);
  await tab.bringToFront();
  await p.waitForTimeout(3800);
  console.log(
    "Native hidden state while alternate tab open",
    await p.evaluate(() => document.hidden),
  );
  await tab.close();
  await p.bringToFront();
  await cdp.detach();
  await p.waitForTimeout(1600);
  if (!(await p.getByText(/Page hidden/).count())) {
    console.log(
      "No native warning received. Dispatching visibility transition in browser.",
    );
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
  }
  await see(h, /Page hidden/);
  await p.bringToFront();
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p
    .locator(".sitting")
    .evaluate((el) => el.dispatchEvent(new Event("copy", { bubbles: true })));
  await see(h, /Copy action/);
  await see(p, /2 violations/);
  await shot(h, "host");
  await h
    .getByRole("button", { name: (await me(p)).name, exact: true })
    .first()
    .click();
  await see(h, /Event timeline/);
  await shot(h, "timeline");
  await click(h, "Close details");
  await confirm(h, "End exam");
  await see(h, /Download CSV/);
  const [file] = await Promise.all([
    h.waitForEvent("download"),
    click(h, "Download CSV"),
  ]);
  const csv = readFileSync(await file.path(), "utf8");
  assert.ok(csv.includes("Clipboard actions") && csv.includes('"On","2","1"'));
  console.log(
    "Two live participants, standard warning-only, visibility, host updates, timeline and CSV passed",
  );
}
