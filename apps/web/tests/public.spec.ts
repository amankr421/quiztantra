import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const failures = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const issues: string[] = [];
  failures.set(page, issues);
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text());
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.url());
  });
  page.on("requestfailed", (r) => {
    if (r.failure()?.errorText !== "net::ERR_ABORTED") issues.push(r.url());
  });
});
test.afterEach(async ({ page }) => expect(failures.get(page)).toEqual([]));
async function fit(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.evaluate(() => {
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth)
      problems.push("page overflow");
    for (const element of document.querySelectorAll<HTMLElement>(
      "h1,h2,h3,p,button,input,summary,.bar,.actions,.sheet,a:not(.skip),[role=dialog]",
    )) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || element.closest("details:not([open]) p")) continue;
      if (
        rect.left < -1 ||
        rect.right > innerWidth + 1 ||
        element.scrollWidth > element.clientWidth + 2
      )
        problems.push(element.outerHTML.slice(0, 120));
      if (element.matches("button,input,summary,nav a") && rect.height < 43)
        problems.push("short " + element.textContent);
    }
    return problems;
  });
  expect(issues).toEqual([]);
}
test("a dismissible announcement fits a narrow screen", async ({ page }) => {
  await page.route("**/community/announcements", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "synthetic",
            version: 1,
            kind: "Update",
            title: "Test notice",
            message: "Review the new practice material.",
            dismissible: 1,
            expires: null,
          },
        ],
      },
    }),
  );
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  const dismiss = page.getByRole("button", { name: "Dismiss", exact: true });
  await expect(dismiss).toBeVisible();
  await fit(page);
  await dismiss.click();
  await expect(dismiss).toHaveCount(0);
});
for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
    test(theme + " layout " + width, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize({ width, height: width < 720 ? 844 : 980 });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      for (const area of ["header.site-head", "footer"]) {
        const logo = page
          .locator(area)
          .getByRole("img", { name: "QuizTantra", exact: true });
        await expect(logo).toBeVisible();
        await expect(logo).toHaveCSS(
          "background-image",
          new RegExp("orbit-horizontal-" + theme + "\\.svg"),
        );
      }
      await fit(page);
      if (
        [390, 768, 1440].includes(width) &&
        !process.env.CI &&
        test.info().project.name === "chromium"
      ) {
        for (const fullPage of [false, true])
          await page.screenshot({
            path:
              "../../.cache/phase1/" +
              theme +
              "-" +
              width +
              (fullPage ? "-full" : "") +
              ".png",
            fullPage,
          });
      }
      if (width < 1081) {
        await page.getByLabel("Open menu").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await fit(page);
        await page.keyboard.press("Escape");
        await expect(page.getByLabel("Open menu")).toBeFocused();
        await page.getByLabel("Open menu").click();
        await page.getByRole("dialog").getByText("Join Test").click();
      } else await page.getByRole("link", { name: "Join with Code" }).click();
      await expect(page).toHaveURL(/join$/);
      await fit(page);
      await page.goto("/tests");
      await fit(page);
    });
  }
  test(theme + " accessibility", async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of ["/", "/join", "/tests", "/create", "/missing"]) {
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).waitFor();
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect
        .soft(
          result.violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]),
          ]),
          path,
        )
        .toEqual([]);
    }
  });
}
test("keyboard, theme persistence, FAQ and menu", async ({ page }) => {
  await page.goto("/");
  // A browser load event can precede React mounting the first control.
  await page.getByRole("button", { name: "Skip to content" }).waitFor();
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByLabel("Switch to dark theme").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "More" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "FAQ" }).click();
  await expect(page).toHaveURL(/#faq$/);
  const q = page.getByText("What is QuizTantra?");
  await page.getByRole("menu").waitFor({ state: "hidden" });
  // Wait for the router's focus handoff before focusing the first summary.
  await expect(page.locator("#faq")).toBeFocused();
  await q.focus();
  await expect(q).toBeFocused();
  await page.keyboard.press("Space");
  await expect(
    page.getByText(/Browse official tests, practise a subject/),
  ).toBeVisible();
});
test("code validation stays local", async ({ page }) => {
  await page.goto("/join");
  const requests: string[] = [];
  page.on("request", (req) => {
    if (req.method() !== "GET" || req.url().includes("001234"))
      requests.push(req.url());
  });
  const submit = page.getByRole("button", { name: "Join Test" });
  for (const code of ["", "12345", "x23456", "1234567"]) {
    await page.getByLabel("Exam code").fill(code);
    await submit.click();
    await expect(page.getByRole("alert")).toContainText("six digits");
    await expect(submit).toBeEnabled();
  }
  await page.getByLabel("Exam code").fill("001234");
  await page.getByLabel("Exam code").press("Enter");
  await expect(page.getByRole("status")).toContainText(
    "Sign in or enter a guest name",
  );
  expect(requests).toEqual([]);
});
test("category search, empty state, preview feedback and restart", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("main").getByText("Explore Tests").click();
  const input = page.getByRole("searchbox");
  await input.fill("zzz");
  await page.getByText("Clear search").click();
  await input.fill("reasoning");
  await page.getByText("Aptitude and Reasoning").click();
  await expect(page.getByRole("status")).toContainText("No published tests");
  await expect(
    page.getByRole("heading", { name: "Aptitude and Reasoning" }),
  ).toBeVisible();
  await page.goto("/");
  const sample = page.locator("#sample");
  await sample.getByRole("button", { name: "6", exact: true }).click();
  await expect(sample.getByRole("status")).toContainText("Try another");
  for (const answer of ["10", "6", "11"]) {
    await sample.getByRole("button", { name: answer, exact: true }).click();
    await expect(sample.getByRole("status")).toContainText("Correct.");
    await sample.getByRole("button", { name: /Next|Restart/ }).click();
  }
  await expect(sample.getByRole("heading")).toContainText("cubes");
});
test("linked routes, direct entry and 404 recovery", async ({ page }) => {
  // A full navigation can cancel the notices request that follows session lookup.
  // Wait for both responses before leaving each public page, including admin redirects.
  async function visit(url: string) {
    const requests = ["me"];
    if (
      !["/admin", "/admin/security", "/moderation"].includes(url) &&
      !/^\/(room|exam|arena|practice\/session)\//.test(url)
    )
      requests.push("community/announcements");
    const ready = requests.map(async (path) => {
      const response = await page.waitForResponse((r) =>
        r.url().endsWith("/api/v1/" + path),
      );
      await response.finished();
    });
    await Promise.all([...ready, page.goto(url)]);
  }
  await visit("/");
  const urls = await page
    .locator('a[href^="/"]')
    .evaluateAll((links) =>
      links.map((l) => l.getAttribute("href")!.split("?")[0]!),
    );
  for (const url of new Set([
    ...urls,
    "/dashboard",
    "/admin",
    "/forgot-password",
    "/admin/forgot-password",
    "/admin/enroll",
    "/admin/security",
  ])) {
    await visit(url);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await expect(page.getByText("Page not found")).toHaveCount(0);
  }
  await visit("/unavailable-path");
  await expect(page.getByText("Page not found")).toBeVisible();
  await page.getByText("Back home").click();
  await expect(page).toHaveURL("/");
});

test("navigation waits for guest session confirmation", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/api/v1/me", async (r) => {
    await pending;
    await r.continue();
  });
  await page.goto("/tests");
  const header = page.locator("header").first();
  await expect(header.locator(".usr-loading")).toBeVisible();
  await expect(header.getByText("Log In")).toHaveCount(0);
  release();
  await expect(header.getByText("Log In")).toHaveAttribute("href", "/login");
  await expect(header.getByText("Sign Up")).toHaveAttribute(
    "href",
    "/register",
  );
});

test("typing quickly filters official tests and clearing restores the category", async ({
  page,
}) => {
  await page.route("**/studio/discover", (r) =>
    r.fulfill({
      json: {
        data: [
          {
            id: "synthetic",
            title: "Synthetic browser fixture",
            category: 2,
            minutes: 10,
            difficulty: "Easy",
            language: "en",
            questions: 1,
            subjects: [{ subject: "Programming", topics: ["Algorithms"] }],
          },
        ],
      },
    }),
  );
  await page.goto("/tests?category=Programming");
  const search = page.getByRole("searchbox");
  await search.pressSequentially("unmatched");
  await expect(search).toHaveValue("unmatched");
  await expect(page.getByText(/No tests match/)).toBeVisible();
  await page.getByText("Clear filters").click();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("link", { name: /Start Test:/ })).toBeVisible();
});

test("public footer and admin sign-in controls", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  for (const [name, url] of [
    ["GitHub", "https://github.com/amankr421"],
    ["LinkedIn", "https://www.linkedin.com/in/aman-kumar-216bbb255/"],
    ["Instagram", "https://www.instagram.com/mr_aman421/"],
  ] as const) {
    const link = footer.getByRole("link", {
      name: new RegExp("Aman Kumar on " + name),
    });
    await expect(link).toHaveAttribute("href", url);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  await expect(
    footer.getByRole("link", { name: "Email Aman Kumar" }),
  ).toHaveAttribute("href", "mailto:aman06052004@gmail.com");
  await footer.getByRole("link", { name: "Admin Login" }).click();
  await expect(
    page.getByRole("heading", { name: "Admin Portal" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show password" }).click();
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveAttribute("minlength", "12");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
  const code = page.getByLabel("Authenticator code");
  await code.fill("123");
  await code.press("Tab");
  await expect(code).toHaveAttribute("aria-invalid", "true");
  await code.fill("");
  await expect(code).toHaveAttribute("aria-invalid", "false");
});
