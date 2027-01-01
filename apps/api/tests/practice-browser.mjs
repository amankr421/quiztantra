// Synthetic provider, temporary D1 and isolated browser profile.
import { chromium, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
import { mkdir, readFile } from "node:fs/promises";
let failed = false,
  repeated = false,
  calls = 0;
const { close, mail, sql } = await site(async (request) => {
  const { item, title } = JSON.parse(request.input);
  calls++;
  if (title === "Set 100" && item === 16 && !failed) {
    failed = true;
    return { status: 504 };
  }
  const n = title === "Set 100" && (item !== 1 || repeated) ? item + 50 : item;
  if (title === "Set 100" && item === 1) repeated = true;
  return JSON.stringify({
    title: "What is the sum of one and " + n + "?",
    options: [n + 1, n, n + 2, n + 3].map(String),
    correct: [0],
    explanation: "Adding one gives the next integer.",
  });
});
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
async function author() {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  const email = "writer@example.test",
    password = randomUUID();
  async function post(path, data) {
    const r = await p.request.post(origin + "/api/v1/auth/" + path, {
      data,
      headers: { Origin: origin, "X-QuizTantra": "web" },
    });
    expect(r.ok()).toBe(true);
  }
  await post("register", {
    email,
    password,
    confirm: password,
    name: "Synthetic author",
    accepted: true,
  });
  await post("verify", { password, token: await mail(email, "verify-email") });
  await post("login", { email, password });
  await p.goto(origin + "/ai-studio");
  return p;
}
try {
  const p = await author();
  p.on("dialog", (dialog) => dialog.accept());
  const button = (name, scope = p) =>
    scope.getByRole("button", { name, exact: true }).first();

  const click = (name) => button(name).click();
  const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
  const fit = async () =>
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  const start = async () => {
    await click("Start Practice");
    await p.waitForURL("**/practice/session/*");
    await p.getByRole("radio").first().waitFor();
  };
  for (const size of [50, 100]) {
    await p.goto(origin + "/practice");
    await p.getByText("Generate with AI").click();
    await p.getByLabel("Quiz title").fill("Set " + size);
    await p.getByLabel("Subject or topic").fill("Arithmetic");
    await p
      .getByLabel("Questions", { exact: false })
      .first()
      .selectOption(String(size));
    await p.getByLabel("Question style").selectOption("Numerical");
    await p.getByLabel(/Use the local model/).check();
    const t = Date.now();
    await click("Generate questions");
    if (size === 100) {
      await p.getByText(/Generation unavailable/).waitFor({ timeout: 120000 });
      await p.reload();
      await click("Generation history");
      await click("Reopen");
      await p.getByText(/15 \/ 100 questions/).waitFor();
      await p.getByLabel(/Use the local model/).check();
      await click("Continue generation");
    }
    await p
      .getByText(new RegExp("Review · " + size + " / " + size + " questions"))
      .waitFor({ timeout: 240000 });
    console.log(
      size +
        " synthetic questions in " +
        (Date.now() - t) +
        "ms, cumulative calls " +
        calls,
    );
    await expect(p.locator(".ai-item")).toHaveCount(0);
    await click("Start Practice");
    await p.getByLabel("Deduction per incorrect").fill("0.25");
    if (size === 50) {
      await p.getByLabel("Mode").selectOption("Mock test");
      await p.getByLabel(/Minutes/).fill("1");
      await start();
      await p.getByRole("radio").first().click();
      await expect(p.getByRole("radio").first()).toBeChecked();
      await expect(p.getByText(/Answer ·/)).toHaveCount(0);
      await click("Clear Response");
      await click("Mark for Review");
      await click("Save and Next");
      await see("Question 2 of 50");
      await p.getByRole("radio").first().click();
      await expect(p.getByRole("radio").first()).toBeChecked();
      await expect(p.getByText("Saved", { exact: true })).toBeVisible();
      await p.reload();
      await expect(p.getByRole("radio").first()).toBeChecked();
      continue;
    }
    await start();
    await see("Question 1 of 100");
    await p.setViewportSize({ width: 360, height: 800 });
    await fit();
    await p.getByRole("radio").nth(1).click();
    await p.getByText(/Incorrect · -0.25/).waitFor();
    await expect(p.getByRole("radio").first()).toBeDisabled();
    await click("Bookmark");
    await click("Pause");
    await see("Practice paused");
    await p.reload();
    await click("Resume practice");
    await click("Next");
    await see("Question 2 of 100");
    await click("Previous");
    await expect(p.getByRole("radio").first()).toBeDisabled();
    await click("Next");
    await p.getByRole("radio").first().click();
    await p.getByText(/Correct · 1 marks/).waitFor();
    await click("Submit");
    await see("Answer review");
    await see("0.75 / 100");
    await fit();
    await click("Incorrect");
    await expect(p.locator(".work-row")).toHaveCount(1);
    await click("Bookmarked");
    await expect(p.locator(".work-row")).toHaveCount(1);
    for (const [label, magic] of [
      ["Download PDF", "%PDF"],
      ["Download image", "PNG"],
    ]) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        click(label),
      ]);
      expect(
        (await readFile(await file.path())).subarray(0, 6).toString("ascii"),
      ).toContain(magic);
    }
    await click("Enable public link");
    const url = await p.getByLabel("Public result link").inputValue();
    const guest = await browser.newPage();
    await guest.goto(url);
    await guest.getByText(/accuracy/).waitFor();
    await expect(guest.getByText(/Set 100|Arithmetic|integer/)).toHaveCount(0);
    await click("Revoke link");
    await see("Link revoked.");
    await guest.goto(url);
    await guest.getByText(/invalid or revoked/).waitFor();
    await guest.goto("about:blank");
    await guest.goto(url);
    await guest.getByText(/invalid or revoked/).waitFor();
    await p.getByText("Practice incorrect").click();
    await start();
    await see("Question 1 of 1");
    await click("Submit");
    await see("Answer review");
    await p.goto(origin + "/practice");
    await p.getByText("Accuracy trend").waitFor();
    await fit();
  }
  expect(calls).toBe(152);
  await p.goto(origin + "/practice/new");
  await p.getByLabel("Question source").selectOption("Manual");
  await click("Add question");
  await p.getByLabel("Question prompt").fill("What is 3 + 2?");
  await p.getByLabel("Option 1", { exact: true }).fill("5");
  await p.getByLabel("Option 2", { exact: true }).fill("4");
  await p.getByLabel("Correct option 1").check();
  await p
    .getByRole("textbox", { name: "Explanation" })
    .fill("Three plus two gives five.");
  await click("Save edit");
  await p.getByLabel(/Instant answer reveal/).uncheck();
  await start();
  await p.getByRole("radio").first().click();
  await expect(p.getByRole("radio").first()).toBeChecked();
  await expect(p.getByText(/Three plus two/)).toHaveCount(0);
  await click("Submit");
  await see("Answer review");
  await p.getByText(/Three plus two/).waitFor();
  await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await click("Copy summary");
  await see("Summary copied.");
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "100% accuracy",
  );
  await expect
    .poll(
      async () =>
        await sql(
          "SELECT finished FROM practice WHERE json_extract(settings,'$.title')='Set 50'",
        ).first("finished"),
      { timeout: 70000, intervals: [1000, 3000] },
    )
    .toBeGreaterThan(0);
  const r = JSON.parse(
    await sql(
      "SELECT summary FROM practice WHERE json_extract(settings,'$.title')='Set 50'",
    ).first("summary"),
  );
  expect(r.elapsed).toBe(60);
  expect(r.score).toBe(1);
  await p
    .getByRole("link", { name: "Bookmark or add revision notes" })
    .first()
    .click();
  await p.getByLabel("Bookmark question", { exact: true }).check();
  await p.getByLabel("Private revision note").fill("Synthetic note");
  await click("Save bookmark and note");
  await see("Saved.");
  await p.goto(origin + "/bookmarks");
  await see("Synthetic note");
  await p.goto(origin + "/revision");
  await p
    .getByRole("combobox", { name: "Show", exact: true })
    .selectOption("Incorrect");
  await click("Review question");
  await p.getByRole("radio").first().click();
  await click("Check retry");
  await see("Correct retry");
  await click("Mark understood");
  await see("resolved");
  await p.goto(origin + "/goals");
  await p.getByLabel("Target", { exact: true }).fill("1");
  await p
    .getByRole("combobox", { name: "Metric", exact: true })
    .selectOption("Mistakes resolved");
  await click("Create goal");
  await see("1 / 1 · Complete");
  await p.goto(origin + "/dashboard");
  await expect(p.locator(".readouts strong").first()).toHaveText("0");
  await expect(p.locator(".readouts strong").nth(1)).toHaveText(/%/);
  await expect(p.locator(".weekly .studied").first()).toBeVisible();
  await expect(p.locator(".overview progress").first()).toHaveAttribute(
    "value",
    "1",
  );
  await expect(p.locator(".overview")).toContainText("Set 50");
  await p.locator(".weekly button").first().click();
  await expect(p.locator(".weekly button").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await p.locator(".weekly button").last().click();
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(
    p.getByRole("link", { name: "Dashboard", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await p.getByRole("button", { name: "Expand sidebar" }).click();
  await fit();
  if (!process.env.CI) {
    await mkdir(".cache/redesign", { recursive: true });
    await p.screenshot({
      path: ".cache/redesign/after-activity.png",
      fullPage: true,
    });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await fit();
  await p.getByRole("button", { name: "Open menu" }).click();
  await p
    .getByRole("dialog")
    .getByRole("link", { name: "Analytics", exact: true })
    .click();
  await p.waitForURL("**/analytics");
  await click("Volume");
  await fit();
  await p.goto(origin + "/progress");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    click("Download CSV"),
  ]);
  const exported = await readFile(await download.path(), "utf8");
  expect(exported).toContain("Set 50");
  expect(exported).not.toContain("Synthetic note");
  console.log(
    "Review bookmarks, private notes, retries, goals, chart controls and report privacy passed",
  );
  console.log(
    "Background expiry, pause, lock, mobile, PDF, PNG, private sharing and retry passed",
  );
} finally {
  await browser.close();
  await close();
}
