import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function author({
  page,
  go,
  fill,
  click,
  heading,
  check,
  email,
  password,
}) {
  const accept = () => page.once("dialog", (d) => d.accept());
  const saved = async () => page.getByText(/^Saved · v/).waitFor();
  await go("/login");
  await fill("Email address", email);
  await fill("Password", password);
  await click("Sign in");
  await page.waitForURL("**/dashboard");
  await go("/admin");
  await heading("Access denied");
  await go("/dashboard");
  await page.getByRole("link", { name: "Question Bank", exact: true }).click();
  await heading("Question bank");
  await click("New question");
  await page.getByLabel("Category or topic").selectOption("5");
  await page
    .getByRole("textbox", { name: "Question prompt" })
    .fill("Which number is prime?");
  await fill("Option 1", "11");
  await fill("Option 2", "12");
  await page.getByLabel("Correct option 1").check();
  await fill("Explanation", "11 has only two divisors, 1 and 11.");
  await click("Save question");
  await page.getByText("1 saved to your bank.").waitFor();
  await click("Edit");
  await page
    .getByRole("textbox", { name: "Question prompt" })
    .fill("Which of these numbers is prime?");
  await click("Save question");
  await page
    .getByRole("heading", {
      name: "Which of these numbers is prime?",
      exact: true,
    })
    .waitFor();
  await click("Duplicate");
  await page.getByText("Math, code or image", { exact: true }).click();
  await fill("Code snippet", "  print(11)");
  await page.locator("input[type=file]").setInputFiles({
    name: "fixture.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await fill("Image description", "Synthetic image fixture");
  await click("Save question");
  const copy = page.locator(".work-row").filter({ hasText: "Copy of" });
  await copy.waitFor();
  await copy.getByText("Preview answer").click();
  await expect(copy.getByAltText("Synthetic image fixture")).toBeVisible();
  await expect(copy.locator("pre")).toHaveText("  print(11)");
  accept();
  await copy.getByRole("button", { name: "Delete" }).click();
  await expect(copy).toHaveCount(0);
  await click("Import questions");
  for (const ext of ["xlsx", "csv", "json"]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      click(ext.toUpperCase() + " template"),
    ]);
    await page.locator("input[type=file]").setInputFiles({
      name: "questions." + ext,
      mimeType: "application/octet-stream",
      buffer: await readFile(await download.path()),
    });
    await page.getByLabel("Category or topic").selectOption("5");
    await click("Preview import");
    await page
      .getByRole("heading", {
        name: "Which value equals 3 squared?",
        exact: true,
      })
      .waitFor();
    if (ext === "json") await click("Confirm import");
    else await click("Revise input");
  }
  await page
    .locator(".work-row")
    .filter({ hasText: "Which value equals 3 squared?" })
    .waitFor();
  await click("Import questions");
  await page
    .locator("textarea")
    .fill(
      "What is half of 18?\nA. 9\nB. 8\nAnswer: A\nExplanation: Two groups of nine make eighteen.",
    );
  await page.getByLabel("Category or topic").selectOption("5");
  await click("Preview import");
  await click("Confirm import");
  await page
    .getByRole("heading", { name: "What is half of 18?", exact: true })
    .waitFor();
  await check("bank");
  await page.setViewportSize({ width: 390, height: 844 });
  await fill("Search prompts or tags", "prime");
  await expect(page.locator(".work-row")).toHaveCount(1);
  await click("History");
  await page.getByRole("button", { name: /v1 ·/ }).click();
  await page.getByRole("heading", { name: "Which number is prime?" }).waitFor();
  await page.getByRole("link", { name: "My quizzes" }).click();
  await expect(page.locator(".quiz-stats strong")).toHaveText(["0", "0", "0"]);
  await click("View archive");
  await page.getByText("Your archive is empty").waitFor();
  await click("Back to active");
  await click("Create new quiz");
  await heading("Quiz editor");
  await fill("Quiz title", "Number sense");
  await click("Add a question");
  await page.getByRole("button", { name: "Add to quiz" }).first().click();
  await click("Add questions");
  await page.getByRole("button", { name: "Add to quiz" }).nth(1).click();
  await page.getByRole("button", { name: "Move up" }).nth(1).click();
  await saved();
  await page.reload();
  await heading("Quiz editor");
  await expect(page.getByLabel("Quiz title")).toHaveValue("Number sense");
  await expect(page.locator(".work-row")).toHaveCount(2);
  await check("editor");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Settings");
  await page.getByLabel("Category or topic").selectOption("5");
  await fill("Total minutes", "25");
  await saved();
  await check("quiz-settings");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Share");
  accept();
  await click("Publish");
  const privateLink = await page.locator(".share input").inputValue();
  await expect(
    page.getByRole("link", { name: "Open Published Quiz" }),
  ).toHaveAttribute("href", privateLink);
  await check("private-share");
  await page.setViewportSize({ width: 390, height: 844 });
  const guest = await page.context().browser().newPage();
  try {
    const requests = [];
    guest.on("request", (req) => {
      const path = new URL(req.url()).pathname;
      if (path.endsWith("/studio/open") || path.endsWith("/me"))
        requests.push(path);
    });
    await guest.goto(privateLink);
    await guest.getByText(/This release is unavailable/).waitFor();
    await guest.waitForTimeout(600);
    assert.deepEqual(requests, ["/api/v1/me", "/api/v1/studio/open"]);
    await guest.route("**/api/v1/studio/open", (route) =>
      route.fulfill({
        status: 429,
        headers: { "Retry-After": "2" },
        json: { error: "Too many requests." },
      }),
    );
    await guest.reload();
    const retry = guest.getByRole("button", { name: "Retry preview" });
    await expect(retry).toBeDisabled();
    await expect(guest.getByText(/Retry in \d+s/)).toBeVisible();
    await expect(retry).toBeEnabled();
    assert.equal(requests.length, 4);
  } finally {
    await guest.close();
  }
  accept();
  await click("Unpublish");
  await expect(page.locator(".share input")).toHaveCount(0);
  await page.getByLabel("Visibility").selectOption("unlisted");
  await saved();
  accept();
  await click("Publish");
  const box = page.locator(".share input");
  await box.waitFor();
  const url = await box.inputValue();
  const other = await page.context().browser().newPage();
  try {
    await other.goto(url);
    await other
      .getByRole("heading", { name: "Number sense" })
      .waitFor({ timeout: 8000 });
    assert.equal(await other.locator(".solution").count(), 0);
    assert.ok(!other.url().includes("#"));
  } finally {
    await other.close();
  }
  accept();
  await click("Unpublish");
  await expect(box).toHaveCount(0);
  await page.getByLabel("Visibility").selectOption("public");
  await saved();
  accept();
  await click("Publish");
  await page.getByText(/pending · v/).waitFor();
  await go("/dashboard");
  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByRole("menuitem", { name: "Log Out" }).click();
  await heading("Welcome back");
  console.log(
    "Ordinary author CRUD, templates, pasted import, reordering, autosave and unlisted sharing passed",
  );
}
export async function moderate({ page, click, heading, fill, check, go }) {
  await go("/moderation");
  await heading("Content review");
  await page
    .getByText("Manage categories, subjects, topics and subtopics")
    .click();
  await fill("Entry name", "Applied mathematics");
  page.once("dialog", (d) => d.accept());
  await click("Create entry");
  await page.getByText("Taxonomy updated.").waitFor();
  await page
    .getByText("Manage categories, subjects, topics and subtopics")
    .click();
  await page.getByLabel("Review status").selectOption("pending");
  await click("Review content");
  await fill(
    "Decision reason or correction instructions",
    "Checked prompts and solutions.",
  );
  await check("moderation");
  page.once("dialog", (d) => d.accept());
  await click("Approve publication");
  await page.getByText("No matching publications.").waitFor();
  await go("/library");
  await page.getByText("Number sense").waitFor();
  await click("Save to library");
  await page.getByRole("button", { name: "Remove from saved" }).waitFor();
  await page.getByLabel("Collection").selectOption("Saved");
  await page.getByText("Number sense").waitFor();
  await page.getByRole("link", { name: "Start Test" }).click();
  await heading("Number sense");
  await page.getByText("Report a question").click();
  await page
    .getByRole("textbox", { name: "What needs correcting?" })
    .fill("Please clarify this question.");
  await click("Send report");
  await page.getByText("Report submitted.").waitFor();
  await go("/moderation");
  await page.getByLabel("Review status").selectOption("reported");
  await click("Review content");
  await page.getByText(/Please clarify/).waitFor();
  await fill(
    "Decision reason or correction instructions",
    "Please clarify the question.",
  );
  page.once("dialog", (d) => d.accept());
  await click("Return for correction");
  await page.getByText("No matching publications.").waitFor();
  await go("/admin");
  await heading("Platform totals");
  await page.getByRole("link", { name: /Visit website/ }).click();
  console.log(
    "Moderator approval, public preview, reporting and return for correction passed",
  );
}
