import { bundle } from "../../../content/release.mjs";
import { compile } from "../../../content/index.mjs";
import { staffGrant } from "../../../scripts/staff-grant.mjs";
import { TOTP } from "otpauth";
import { author, moderate } from "./studio-browser.mjs";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const { mail, sql, close } = await site();
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
const context = await browser.newContext();
const page = await context.newPage();
const issues = [];
page.on("response", (response) => {
  if (response.status() !== 401) return;
  const group = new URL(response.url()).pathname.match(
    /^\/api\/(?:v1\/)?(admin|auth|learning|staff|studio|community|official|account|practice|arena|ai|sessions|exams|games|live|me)\b/,
  );
  console.warn("401", response.request().method(), group?.[1] ?? "other");
});
page.on("pageerror", () => issues.push("script"));
page.on("console", (m) => {
  if (
    m.type() === "error" &&
    !(m.text().includes("403") && m.location().url.includes("/staff/"))
  )
    issues.push(
      "console " +
        (m.text().match(/status of (\d+)/)?.[1] ?? "error") +
        " " +
        (m.location().url.split("?")[0].includes("official/")
          ? "official"
          : "other"),
    );
});
page.setDefaultTimeout(12000);
const email = "staff@example.test",
  newPass = "Az!3" + randomUUID();
let password = randomUUID();
const go = (path) => page.goto(origin + path);
const fill = (label, value) =>
  page.getByLabel(label, { exact: true }).fill(value);
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const heading = (name) =>
  page.getByRole("heading", { name, exact: true }).first().waitFor();
async function check(screen) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        console.log(
          screen,
          width,
          await page.evaluate(() =>
            [...document.querySelectorAll("main *")]
              .filter((el) => el.getBoundingClientRect().right > innerWidth)
              .slice(0, 6)
              .map((el) => el.tagName + "." + el.className),
          ),
        );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        screen + " overflow " + width,
      );
      if ([390, 768, 1440].includes(width) && !process.env.CI)
        await page.screenshot({
          path: ".cache/phase3/" + screen + "-" + theme + "-" + width + ".png",
          fullPage: true,
        });
    }
    // CI skips screenshots. Measure settled theme colors, even on fast runners.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(
        document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition)
          .map((transition) => transition.finished),
      );
    });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const violation of result.violations)
      console.error(
        screen,
        theme,
        violation.id,
        violation.nodes.length,
        violation.nodes[0].target,
      );
    assert.deepEqual(
      result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      [],
    );
  }
  console.log(screen, "layout and axe checks passed");
}
async function register(address, pw, first) {
  await go("/register");
  await heading("Create your account");
  if (first) {
    await check("register");
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 860 });
      const field = page.getByLabel("Password", { exact: true });
      await field.fill("Password1!");
      await page.getByText(/Choose a less common/).waitFor();
      await field.fill("moss rain!");
      await page.getByText(/Add a digit/).waitFor();
      await field.fill("moss rain7");
      await page.getByText(/Add a special/).waitFor();
      await field.fill("moss 7!x");
      await page.getByText(/Password meets/).waitFor();
      await fill("Confirm password", "wrong");
      await page.getByText("Passwords do not match.").waitFor();
      await click("Show password");
      await expect(field).toHaveAttribute("type", "text");
      await page
        .getByRole("button", { name: "Hide password", exact: true })
        .press("Space");
      await expect(field).toHaveAttribute("type", "password");
      await fill("Confirm password", "moss 7!x");
      await expect(page.getByText("Passwords do not match.")).toHaveCount(0);
    }
  }
  await fill("Full name", first ? "Example Operator" : "Example Student");
  await fill("Email address", address);
  await fill("Password", pw);
  await fill("Confirm password", pw);
  await page.getByRole("checkbox").check();
  await click("Create account");
  await page.getByText(/If eligible/).waitFor();
  const code = await mail(address, "verify-email");
  await go("/verify-email#" + code);
  await heading("Verify your email");
  assert.equal(page.url().includes("#"), false);
  await fill("Password", pw);
  await click("Verify email");
  await page.getByText(/Email verified\./).waitFor();
}
async function login() {
  await go("/login");
  await fill("Email address", email);
  await fill("Password", password);
  await page.getByRole("checkbox").check();
  await click("Sign in");
  await page.waitForURL("**/dashboard");
}
try {
  mkdirSync(".cache/phase3", { recursive: true });
  const learner = randomUUID();
  await register("learner@example.test", learner, false);
  await author({
    page,
    go,
    fill,
    click,
    heading,
    check,
    email: "learner@example.test",
    password: learner,
  });
  await register(email, password, true);
  await login();

  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByText("Email verified", { exact: true }).waitFor();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
  await heading("Account settings");
  await check("settings");
  await fill("Full name", "Example Staff");
  await click("Save changes");
  await page.getByText("Profile saved.").waitFor();
  const change = page.locator("form").filter({ hasText: "Change password" });
  await page.setViewportSize({ width: 390, height: 844 });
  await change.getByLabel("Current password", { exact: true }).fill(password);
  password = " " + randomUUID() + " ";
  await fill("New password", password);
  await fill("Confirm password", password);
  await click("Change password");
  await heading("Welcome back");
  await login();
  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByText("Email verified", { exact: true }).waitFor();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
  await heading("Account settings");
  await sql(staffGrant(email)).run();
  await go("/");
  await expect(
    page.getByRole("link", { name: "Admin Panel", exact: true }),
  ).toHaveCount(0);
  await page
    .locator("footer")
    .getByRole("link", { name: "Admin Login" })
    .click();
  await heading("Admin Portal");
  await check("admin-login");
  await page.setViewportSize({ width: 390, height: 844 });
  let secret;
  const otp = (offset = 0) =>
    new TOTP({ secret }).generate({ timestamp: Date.now() + offset * 30000 });
  async function enroll(recovery, rotate = false) {
    if (rotate) {
      await go("/settings");
      await page.getByRole("link", { name: "Replace authenticator" }).click();
      await heading("Replace authenticator");
      await fill("Authenticator code", otp(1));
    } else {
      if (!recovery) await go("/admin/enroll");
      await fill("Email address", email);
    }
    await fill("Current password", password);
    if (recovery) await fill("Unused recovery code", recovery);
    await click("Continue to enrollment");
    await heading("Connect authenticator");
    await page
      .locator("svg title")
      .filter({ hasText: "Authenticator enrollment" })
      .waitFor({ state: "attached" });
    secret = await page.locator("code").innerText();
    if (!rotate && !recovery) {
      await fill("New password", "weak");
      await page
        .getByText(/Use at least 12/)
        .first()
        .waitFor();
      password = "Az!9" + randomUUID();
      await fill("New password", password);
      await fill("Confirm password", password);
    }
    await fill("Authenticator code", otp(-5));
    await click("Verify and activate");
    await page.getByText(/Invalid or expired authenticator/).waitFor();
    const remaining = 30000 - (Date.now() % 30000);
    if (remaining < 2000) await page.waitForTimeout(remaining + 50);
    await fill("Authenticator code", otp(-1));
    await click("Verify and activate");
    await heading("Save recovery codes");
    const codes = (await page.locator("pre").innerText()).split("\n");
    assert.equal(codes.length, 8);
    await click("Saved codes · Continue to login");
    return codes[0];
  }
  const publicLogin = async () => {
    await heading("Admin Portal");
    await expect(
      page.getByText(/Set up administrator|Replace authenticator/),
    ).toHaveCount(0);
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
      "minlength",
      "12",
    );
  };
  await publicLogin();
  await enroll();
  await login();
  await heading("Admin Portal");
  assert.equal(
    (await context.request.get(origin + "/api/v1/admin/users")).status(),
    403,
  );
  async function credentials() {
    await fill("Email address", email);
    await fill("Password", password);
  }
  await credentials();
  await page.getByLabel("Keep me signed in for 7 days").check();
  await page.getByLabel("Trust this browser for 7 days").check();
  const used = otp();
  await fill("Authenticator code", used);
  await click("Admin Login");
  await heading("Platform totals");
  assert.ok(
    (await context.cookies()).filter(
      (c) => c.httpOnly && c.expires > Date.now() / 1000 + 604700,
    ).length >= 2,
  );
  await go("/admin/login");
  await credentials();
  await fill("Authenticator code", used);
  await click("Admin Login");
  await page.getByText(/already been used/).waitFor();
  await go("/admin");
  await heading("Platform totals");
  await check("operations");
  await expect(page.locator("header.site-head")).toHaveCount(0);
  await page.getByLabel("Activity window").selectOption("30");
  await page.getByText(/last 30 days/).waitFor();
  await click("Notifications");
  await page.getByRole("link", { name: /Open reports/ }).waitFor();
  await page.keyboard.press("Escape");
  await click("Search admin");
  await page.getByLabel("Find a page or record").fill("Example Student");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Users", exact: true })
    .click();
  await page.getByRole("button", { name: /Example Student/ }).waitFor();
  await go("/admin/enroll");
  await publicLogin();
  const recovery = await enroll(undefined, true);
  await publicLogin();
  await credentials();
  await fill("Authenticator code", otp());
  await page.getByLabel("Trust this browser for 7 days").check();
  await click("Admin Login");
  await heading("Platform totals");
  assert.equal(
    await sql(
      "SELECT count(*) n FROM audit WHERE action='authenticator_replaced'",
    ).first("n"),
    1,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Open admin navigation");
  await click("Learning & gaming");
  await page.getByRole("link", { name: "Gaming Arena", exact: true }).click();
  await heading("Gaming Arena");
  await page.getByRole("link", { name: "Leaderboards", exact: true }).click();
  await heading("Leaderboards");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "Users", exact: true }).click();
  await page.getByText(/2 accounts/).waitFor();
  await page.getByRole("button", { name: /Example Student/ }).click();
  await check("admin");
  for (const [action, expected] of [
    ["role:teacher", "teacher"],
    ["suspend", "suspended"],
    ["restore", "active"],
    ["revoke", "active"],
  ]) {
    await page.getByLabel("Account action").selectOption(action);
    if (action === "suspend")
      await fill("Suspension reason", "Synthetic review");
    await page
      .locator("form")
      .filter({ hasText: "Account action" })
      .getByLabel("Current password", { exact: true })
      .fill(password);
    await page.getByRole("checkbox").check();
    await click("Confirm action");
    await expect(page.getByRole("dialog")).toContainText(expected);
    await expect(
      page.getByRole("button", { name: "Confirm action" }),
    ).toBeEnabled();
  }
  assert.equal(
    await sql(
      "SELECT count(*) n FROM audit WHERE action IN ('role','suspend','restore','revoke')",
    ).first("n"),
    4,
  );
  await click("Close panel");
  await page.getByText("Role permissions", { exact: true }).click();
  const grant = page.locator("form").filter({ hasText: "Admin permission" });
  await grant.getByRole("combobox").selectOption("audit.read");
  await grant.getByLabel("Current password", { exact: true }).fill(password);
  await grant.getByRole("checkbox").check();
  await click("Change admin permission");
  await expect(grant.getByRole("status")).toHaveText("Done.");
  assert.equal(
    await sql(
      "SELECT count(*) n FROM role_permissions WHERE role='admin' AND permission='audit.read'",
    ).first("n"),
    0,
  );
  await go("/admin?view=bank");
  await click("Import questions");
  await page
    .getByLabel("Or paste MCQs")
    .fill(
      "What is twice four?\nA. 6\nB. 8\nC. 10\nAnswer: B\nExplanation: Add four to itself.",
    );
  await click("Preview import");
  await click("Confirm import");
  await heading("What is twice four?");
  await Promise.all([page.waitForEvent("download"), click("Export page CSV")]);
  await check("official");
  await go("/admin?view=announcements");
  await page.getByText("Create announcement", { exact: true }).click();
  await fill("Title", "Synthetic notice");
  await fill("Message", "Temporary maintenance window");
  await page.getByLabel("Published", { exact: true }).check();
  page.once("dialog", (d) => d.accept());
  await click("Save announcement");
  await page.locator("td").filter({ hasText: "Synthetic notice" }).waitFor();
  await go("/dashboard");
  await page.getByText(/Temporary maintenance window/).waitFor();
  await click("Dismiss");
  // Simulate the next reauthentication window in this disposable database.
  await sql("UPDATE limits SET until=unixepoch()-1 WHERE hits=8").run();
  await go("/admin?view=settings");
  await click("Gaming");
  await heading("Enabled games");
  await click("General");
  await page.getByRole("switch", { name: "Account registration" }).uncheck();
  await fill("Reason", "Synthetic registration pause");
  await fill("Current password", password);
  page.once("dialog", (d) => d.accept());
  await click("Save settings");
  await heading("Feature availability · v1");
  await expect(
    page.getByRole("switch", { name: "Account registration" }),
  ).not.toBeChecked();
  await go("/admin?view=audit");
  await page
    .locator("td")
    .filter({ hasText: /^settings$/ })
    .first()
    .waitFor();
  await Promise.all([page.waitForEvent("download"), click("Export page CSV")]);
  await go("/admin?view=moderation");
  await page.locator("td").filter({ hasText: "Number sense" }).waitFor();
  await page
    .locator("tr")
    .filter({ hasText: "Number sense" })
    .getByRole("button", { name: "Inspect" })
    .click();
  await page.getByLabel("Decision reason or correction instructions").waitFor();
  await check("queue");
  console.log(
    "Official import and CSV, notices, settings, audit and unified queue passed",
  );
  await moderate({ page, click, heading, fill, check, go });
  await go("/admin?view=bank");
  async function review(name, title) {
    const answers = [
      ...(title ? [title] : []),
      "Verified synthetic questions",
      "",
    ];
    const handler = async (d) => {
      const v = answers.shift();
      if (!answers.length) page.off("dialog", handler);
      await d.accept(v);
    };
    page.on("dialog", handler);
    await click(name);
    await page
      .getByText(title ? "Official test published." : "Review recorded.", {
        exact: true,
      })
      .first()
      .waitFor();
  }
  await click("Preview");
  await review("Approve quality");
  await click("Preview");
  await review("Publish test", "Official arithmetic");
  await page.getByRole("link", { name: "Open official test" }).click();
  await heading("Official arithmetic");
  await go("/admin?view=bank");
  await click("Import questions");
  await page
    .getByLabel("Or paste MCQs")
    .fill(
      [5, 6]
        .map(
          (n) =>
            "What is twice " +
            n +
            "?\nA. 6\nB. " +
            2 * n +
            "\nC. 15\nAnswer: B\nExplanation: Add the number to itself.",
        )
        .join("\n\n"),
    );
  await click("Preview import");
  await click("Confirm import");
  const boxes = page
    .locator(".cp-questions tbody tr")
    .filter({ hasText: /What is twice [56]/ })
    .getByRole("checkbox");
  async function selectBoth() {
    for (const i of [0, 1]) await boxes.nth(i).check();
  }
  await selectBoth();
  await review("Approve selected");
  await selectBoth();
  await review("Publish selected", "Double the number");
  await go("/practice/new");
  await page.getByLabel("Question source").selectOption("Official");
  await page.getByLabel(/What is twice four/).check();
  await click("Start Practice");
  await page.waitForURL("**/practice/session/*");
  await page.getByRole("radio").first().waitFor();
  console.log(
    "Single and bulk official review, publication and practice passed",
  );
  assert.equal(
    await sql(
      "SELECT count(*) n FROM audit WHERE action IN ('official_approve','official_publish')",
    ).first("n"),
    4,
  );
  const expanded = process.env.QT_CONTENT_BROWSER === "1";
  for (const s of expanded ? bundle() : compile()) await sql(s).run();
  await go("/admin?view=packs");
  await page.getByText(/Official coverage ·/).waitFor();
  if (expanded) {
    await page.getByText("Bulk review and withdrawal").click();
    await click("Select all matching eligible packs");
    await expect(
      page.getByRole("button", { name: "Approve and publish selected (607)" }),
    ).toBeDisabled();
    await click("Validate selected");
    await page
      .getByText(/16454 questions passed automated checks. 0 packs rejected/)
      .waitFor({ timeout: 180000 });
    await expect(
      page.getByRole("button", { name: "Approve and publish selected (607)" }),
    ).toBeEnabled();
    console.log(
      "All 607 eligible papers validated in the authenticated review queue",
    );
    await click("Clear packs");
    await page.getByText("Bulk review and withdrawal").click();
    await page
      .getByLabel("Staged test")
      .selectOption("wn-programming-concepts-easy-1");
    await page.getByText(/Editorial hold · Entertainment/).waitFor();
    await expect(
      page.getByRole("button", {
        name: "Approve and publish test",
        exact: true,
      }),
    ).toHaveCount(0);
    await page.getByLabel("Staged test").selectOption("applied-python");
    await page.getByText("What does this Python slice print?").waitFor();
  }
  await page.getByLabel("Staged test").selectOption("linear-hi1");
  await page
    .getByText(/एक दर्जन केले/)
    .first()
    .waitFor();
  await check("pack-review");
  const approve = async (d) => {
    await d.accept(
      d.type() === "prompt" ? "Synthetic workflow verification" : "",
    );
  };
  page.on("dialog", approve);
  async function confirmBulk(count) {
    await click("Approve and publish selected (" + count + ")");
    const submit = page.getByRole("button", {
      name: "Confirm and publish tests",
    });
    await expect(submit).toBeDisabled();
    await page
      .getByLabel(/Review reason and source checks/)
      .fill("Synthetic workflow verification");
    await expect(submit).toBeDisabled();
    await page.getByLabel(/I have reviewed all selected tests/).check();
    await submit.click();
  }
  await click("Approve and publish test");
  const publishedLink = page.getByRole("link", { name: "Open published test" });
  await publishedLink.waitFor();
  const explore = await context.newPage();
  await explore.goto(origin + "/tests");
  await explore
    .getByRole("link", { name: /^Mathematics and Statistics / })
    .click();
  await explore
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("hi");
  await explore
    .getByRole("combobox", { name: "Subject", exact: true })
    .selectOption("Linear equations");
  const test = explore.getByRole("link", { name: /^Start Test:/ });
  await expect(test).toHaveCount(1);
  await expect(test).toHaveAttribute(
    "href",
    await publishedLink.getAttribute("href"),
  );
  await test.click();
  await explore.getByRole("heading", { name: "Test instructions" }).waitFor();
  await explore.close();
  console.log(
    "Published linear equations paper discovered by language and subject",
  );
  await page.getByText("Bulk review and withdrawal").click();
  if (expanded) {
    await page.getByLabel("Review collection").selectOption("applied-core-");
    await click("Select all matching eligible packs");
    await page
      .getByText(/11 eligible · 0 on hold · 11 selected · 403 questions/)
      .waitFor();
    await click("Validate selected");
    await page
      .getByText(/403 questions passed automated checks. 0 packs rejected/)
      .waitFor();
    // Age only the synthetic fixture. Resume through the real password and TOTP form.
    await sql(
      "UPDATE sessions SET strong_at=unixepoch()-601 WHERE mfa=1",
    ).run();
    await confirmBulk(11);
    await page.getByText(/Fresh MFA required/).waitFor();
    const [reauthPage] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: "Open Admin Login in a new tab" }).click(),
    ]);
    await reauthPage.getByLabel("Email address", { exact: true }).fill(email);
    await reauthPage.getByLabel("Password", { exact: true }).fill(password);
    await reauthPage.getByLabel("Authenticator code").fill(otp());
    await reauthPage
      .getByRole("button", { name: "Admin Login", exact: true })
      .click();
    await reauthPage
      .getByRole("heading", { name: "Platform totals" })
      .waitFor({ timeout: 12000 });
    await reauthPage.close();
    await click("Resume confirmed publication");
    await page
      .getByText(/11 tests published. 403 questions approved/)
      .waitFor({ timeout: 45000 });
    // One previously staged subject paper plus the new assessment make a full set.
    await page.getByLabel("Review collection").selectOption("applied");
    await page.getByLabel("Review category").selectOption("25");
    await click("Select all matching eligible packs");
    await click("Validate selected");
    await confirmBulk(1);
    await page.getByText(/1 tests published. 10 questions approved/).waitFor();
    await page.getByLabel("Review category").selectOption("");
    await page.getByLabel("Review collection").selectOption("wn-");
    await click("Select all matching eligible packs");
    await page.getByText(/320 eligible · 8 on hold · 320 selected/).waitFor();
    await click("Next packs");
    await expect(
      page.locator(".pack-review input[type=checkbox]:enabled:not(:checked)"),
    ).toHaveCount(0);
    await click("Clear packs");
    await page.getByLabel("Review collection").selectOption("");
  }
  if (expanded) {
    await page
      .locator(".pack-review")
      .getByLabel("Language", { exact: true })
      .selectOption("roman");
  }
  await page.getByLabel("Review category").selectOption(expanded ? "4" : "6");
  await click("Select visible packs");
  await click("Validate selected");
  await page
    .getByText(/30 questions passed automated checks. 0 packs rejected/)
    .waitFor();
  if (expanded) await check("bulk-review");
  await confirmBulk(3);
  await page.getByText(/3 tests published. 30 questions approved/).waitFor();
  if (expanded) {
    const chooser = await page.context().newPage();
    await chooser.goto(origin + "/practice/new");
    await chooser.getByLabel("Question source").selectOption("Official");
    await chooser.getByLabel("Study subject").selectOption("Physics");
    await chooser
      .getByRole("combobox", { name: "Questions", exact: true })
      .selectOption("50");
    await chooser.getByRole("button", { name: "Choose a fresh set" }).click();
    await chooser.getByText("50 / 100 selected").waitFor();
    await chooser.getByLabel("Study subject").selectOption("Python");
    await chooser.getByLabel("Study topic").selectOption("Function tracing");
    await chooser.getByLabel("Study subject").selectOption("BCA revision");
    await expect(chooser.getByLabel("Study topic")).toHaveCount(0);
    await chooser.getByLabel("Study subject").selectOption("");
    await chooser
      .getByRole("combobox", { name: "Questions", exact: true })
      .selectOption("100");
    await chooser
      .getByRole("combobox", { name: "Questions", exact: true })
      .selectOption("10");
    await chooser
      .getByLabel("Category or topic", { exact: true })
      .selectOption("4");
    await chooser.getByLabel("Language", { exact: true }).selectOption("roman");
    await chooser.getByRole("button", { name: "Choose a fresh set" }).click();
    await chooser.getByText("10 / 100 selected").waitFor();
    await chooser.setViewportSize({ width: 390, height: 844 });
    await chooser.screenshot({
      path: ".cache/phase3/practice-roman.png",
      fullPage: true,
    });
    await chooser.close();
  }
  await page.getByRole("button", { name: "Withdraw pack" }).first().click();
  await page
    .getByText(/Withdrawn:/)
    .first()
    .waitFor();
  page.off("dialog", approve);
  if (process.env.QT_CANOPY === "1" && !process.env.CI)
    await (await import("./canopy.mjs")).capture(page, go);
  await go("/practice/new");
  await page.getByLabel("Question source").selectOption("Official");
  await page
    .getByLabel("Category or topic", { exact: true })
    .selectOption("28");
  await page.getByLabel("Difficulty", { exact: true }).selectOption("Easy");
  await page.getByLabel("Language", { exact: true }).selectOption("hi");
  await click("Choose a fresh set");
  await page.getByText("10 / 100 selected").waitFor();
  await check("official-practice");
  await click("Start Practice");
  await page.waitForURL("**/practice/session/*");
  await go("/dashboard");
  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByRole("menuitem", { name: "Log Out" }).click();
  await heading("Welcome back");
  await go("/admin/login");
  await credentials();
  await click("Admin Login");
  await heading("Platform totals");
  await go("/settings");
  await click("Forget browser");
  await page.getByText("No browsers trusted.").waitFor();
  await click("Log out everywhere");
  await heading("Welcome back");
  await go("/admin/login");
  await credentials();
  await click("Admin Login");
  await page.getByText(/This browser is not trusted/).waitFor();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await heading("Administrator recovery");
  await fill("Email address", email);
  await click("Request reset link");
  await page.getByText(/If this address/).waitFor();
  await go("/reset-password#" + (await mail(email, "reset-password")));
  await click("Lost access to your authenticator?");
  await enroll(recovery);
  await publicLogin();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await heading("Administrator recovery");
  await fill("Email address", email);
  await click("Request reset link");
  await page.getByText(/If this address/).waitFor();
  await go("/reset-password#" + (await mail(email, "reset-password")));
  await page.setViewportSize({ width: 390, height: 844 });
  await fill("Authenticator code", otp());
  await fill("New password", "welcome@123");
  await page
    .getByText(/Use at least 12/)
    .first()
    .waitFor();
  await fill("New password", newPass);
  await fill("Confirm password", newPass);
  await click("Reset password");
  await page.getByText(/Password updated/).waitFor();
  if (issues.length) console.error(issues);
  assert.deepEqual(issues, []);
  console.log(
    "Browser registration, verification, login, edit, MFA, admin actions, logout and recovery passed",
  );
} catch (e) {
  console.error(
    "Browser test failed at",
    new URL(page.url()).pathname,
    await page.getByRole("alert").allTextContents(),
    e.name,
    e.stack
      ?.split("\n")
      .filter(
        (line) =>
          line.includes("browser.mjs:") || line.includes("studio-browser.mjs:"),
      )
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
  await close();
}
