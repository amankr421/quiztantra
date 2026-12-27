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
page.on("pageerror", () => issues.push("script"));
page.on("console", (m) => {
  if (m.type() === "error") issues.push("console");
});
page.setDefaultTimeout(12000);
const email = "staff@example.test",
  newPass = randomUUID();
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
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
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
  await page.getByText("Email verified", { exact: false }).waitFor();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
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
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await heading("Account settings");
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  const form = page.locator("form").filter({ hasText: "Register passkey" });
  await form.getByLabel("Current password", { exact: true }).fill(password);
  await click("Register passkey");
  await expect(
    page.getByRole("heading", { name: "Register a passkey" }),
  ).toHaveCount(0);
  const target = await sql("SELECT id FROM users WHERE email=?", email).first(
    "id",
  );
  await sql(
    "INSERT INTO audit(target,action,detail) VALUES(?,'bootstrap','super_admin')",
    target,
  ).run();
  assert.equal(
    await sql("SELECT count(*) n FROM sessions WHERE user_id=?", target).first(
      "n",
    ),
    0,
  );
  await login();
  await heading("Second factor required");
  const denied = await context.request.get(origin + "/api/v1/admin/users");
  assert.equal(denied.status(), 403);
  await fill("Current password", password);
  await click("Verify passkey");
  await page.getByText("Email verified", { exact: false }).waitFor();
  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await heading("Platform totals");
  await check("operations");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Admin section").selectOption("games");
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
    await expect(
      page.getByRole("button", { name: /Example Student/ }),
    ).toContainText(expected);
    await expect(
      page.getByRole("button", { name: "Confirm action" }),
    ).toBeEnabled();
  }
  assert.equal(await sql("SELECT count(*) n FROM audit").first("n"), 5);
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
  await heading("Enabled games");
  await page.getByLabel("Account registration").uncheck();
  await fill("Reason", "Synthetic registration pause");
  await fill("Current password", password);
  page.once("dialog", (d) => d.accept());
  await click("Save settings");
  await heading("Feature availability · v1");
  await expect(page.getByLabel("Account registration")).not.toBeChecked();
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
  await click("Log out");
  await heading("Welcome back");
  await go("/forgot-password");
  await fill("Email address", email);
  await click("Request reset link");
  await page.getByText(/If this address/).waitFor();
  await go("/reset-password#" + (await mail(email, "reset-password")));
  await page.setViewportSize({ width: 390, height: 844 });
  await fill("New password", "welcome@123");
  await page.getByText(/Choose a less common/).waitFor();
  await fill("New password", newPass);
  await fill("Confirm password", newPass);
  await click("Reset password");
  await page.getByText(/Password updated/).waitFor();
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
