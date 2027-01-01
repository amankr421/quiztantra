import { quizFixture } from "./exam-browser.mjs";
import { expect } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";

export async function liveBrowser(h, p, other, guest, origin) {
  const directory = origin.endsWith(":8787")
    ? ".cache/phase5-local"
    : ".cache/phase5";
  const password = crypto.randomUUID();
  const f = await quizFixture(h, p, origin);
  const issues = [];
  let frames = 0;
  for (const page of [h, p, other, guest]) {
    page.setDefaultTimeout(14000);
    page.on("pageerror", (e) => issues.push(e.name));
    page.on("websocket", (ws) => ws.on("framereceived", () => frames++));
  }
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  const click = (page, name) => button(page, name).click();
  const confirm = async (page, name, response) => {
    page.once("dialog", (d) => d.accept(response));
    await click(page, name);
  };
  const see = (page, text) =>
    page.getByText(text, { exact: true }).first().waitFor();
  const shot = async (page, name, width = 1440, theme = "light") => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow",
    );
    mkdirSync(directory, { recursive: true });
    await page.screenshot({
      path: directory + "/" + name + ".png",
      fullPage: true,
      mask: [page.locator(".invite strong,.invite svg")],
      maskColor: "#74756e",
    });
  };
  const setup = async (pace) => {
    await h.goto(origin + "/create");
    await h
      .getByRole("button", { name: /Actions for Data structures/ })
      .first()
      .click();
    await h.getByRole("menuitem", { name: "Host live exam" }).click();
    await h.getByLabel("Pacing").selectOption(pace);
    await h.getByLabel(/Allow late entry/).check();
    if (pace === "participant") {
      await h.getByLabel(/Allow guest practice/).check();
      await h.getByLabel(/Optional room password/).fill(password);
    }
    await click(h, "Open lobby");
    await see(h, "Connected");
    return h.locator(".invite strong").innerText();
  };
  const join = async (page, value, via = false) => {
    await page.goto(origin + "/join" + (via ? "#" + value : ""));
    await page.getByLabel("Exam code").waitFor();
    if (via) {
      assert.ok(!page.url().includes("#"));
      assert.equal(await page.getByLabel("Exam code").inputValue(), value);
    } else await page.getByLabel("Exam code").fill(value);
    if (page === guest) {
      await page.getByLabel(/Guest name/).fill("Guest learner");
      await page.locator(".join summary").click();
      await page.getByLabel("Room password", { exact: true }).fill(password);
    }
    await click(page, "Join Test");
  };
  const code = await setup("host");
  await h.context().grantPermissions(["clipboard-write"], { origin });
  await h.bringToFront();
  await h.waitForFunction(() => document.hasFocus());
  await click(h, "Copy invitation");
  await see(h, "Copied");
  assert.ok(await h.locator(".invite svg").count());
  console.log("Host lobby connected");
  await join(other, code);
  await see(other, /Room unavailable/);
  await click(h, "Lock room");
  await see(h, "Unlock room");
  await join(p, code);
  await see(p, /Admission is closed/);
  await click(h, "Unlock room");
  await see(h, "Lock room");
  await click(p, "Join Test");
  await see(p, "Waiting for the host");
  await see(h, /1 connected/);
  await shot(h, "lobby");
  await shot(p, "waiting", 390, "dark");
  await confirm(h, "Start exam");
  await see(p, "Question 1 of 5");
  await p.getByRole("radio", { name: "Stack", exact: true }).check();
  await see(p, "Saved");
  await see(h, /1\/5 answered/);
  await h.getByLabel("Announcement").fill("Read all five questions carefully.");
  await click(h, "Send announcement");
  await see(p, /Host announcement/);
  await shot(h, "monitor");
  await shot(p, "participant", 390, "dark");
  const axe = await new AxeBuilder({ page: h })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    axe.violations.map((v) => v.id),
    [],
  );
  const client = await p.context().newCDPSession(p);
  await client.send("Page.setWebLifecycleState", { state: "frozen" });
  await confirm(h, "Pause exam");
  await client.send("Page.setWebLifecycleState", { state: "active" });
  await client.detach();
  await see(p, "Exam paused");
  await p.reload();
  await see(p, "Exam paused");
  await click(h, "Resume exam");
  await see(p, "Question 1 of 5");
  await expect(
    p.getByRole("radio", { name: "Stack", exact: true }),
  ).toBeChecked();
  await p.context().setOffline(true);
  await confirm(h, "Next question");
  await see(h, /Question 2 of 5/);
  await p.context().setOffline(false);
  await see(p, "Question 2 of 5");
  await p.reload();
  await see(p, "Question 2 of 5");
  await p.getByRole("checkbox", { name: "Push", exact: true }).check();
  await p.getByRole("checkbox", { name: "Pop", exact: true }).check();
  await p.getByRole("button", { name: "Submit Test", exact: true }).click();
  await p.getByRole("button", { name: "Confirm submission" }).click();
  await see(p, "Submission received");
  await see(h, /1 submitted/);
  await confirm(h, "End exam");
  await see(h, "Download CSV");
  await see(p, "Answer review");
  await see(p, "2 / 5");
  const [file] = await Promise.all([
    h.waitForEvent("download"),
    click(h, "Download CSV"),
  ]);
  const text = readFileSync(await file.path(), "utf8");
  assert.ok(text.includes("Score") && text.includes('"2","5"'));
  await shot(h, "report");
  await h.goto(origin + "/rooms");
  await h.getByRole("link", { name: "View report" }).first().click();
  await see(h, "Download CSV");
  console.log(
    "Private lobby, lock, announcements, pause, recovery, host advance, receipt and CSV passed",
  );
  const target = await f.post("save", {
    target: f.quiz,
    doc: { ...f.doc, access: "unlisted", participants: "", feedback: "manual" },
  });
  await f.post("action", { ...target, action: "publish" });
  const next = await setup("participant");
  await join(guest, next, true);
  await see(guest, "Waiting for the host");
  await see(h, /1 connected/);
  await confirm(h, "Start exam");
  await see(guest, "Question 1 of 5");
  await guest.getByRole("radio", { name: "Stack", exact: true }).check();
  await click(guest, "Save and Next");
  await see(guest, "Question 2 of 5");
  await guest.reload();
  await see(guest, "Question 2 of 5");
  await shot(h, "host-mobile", 390, "dark");
  await h.getByLabel("Sort by").selectOption("progress");
  await click(h, "Guest learner");
  await see(h, /1 answered · 4 unanswered/);
  await shot(h, "details", 390, "dark");
  await click(h, "Close details");
  await confirm(h, "End exam");
  await see(h, "Release results");
  await see(guest, "Submission received");
  assert.equal(await guest.getByText("Answer review").count(), 0);
  await confirm(h, "Release results");
  await see(guest, "Answer review");
  await see(guest, "1 / 5");
  assert.ok(frames > 5);
  assert.deepEqual(issues, []);
  console.log(
    "Password, guest invitation, participant pace, held result and authorized release passed. Socket frames",
    frames,
  );
}
