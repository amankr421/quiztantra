import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
export async function capture(page, go) {
  const routes = [
    "overview",
    "users",
    "bank",
    "quizzes",
    "categories",
    "packs",
    "exams",
    "live",
    "live&tab=seats",
    "practice",
    "games",
    "games&tab=designs",
    "games&tab=rewards",
    "games&tab=board",
    "ai",
    "provider",
    "moderation",
    "review",
    "reports",
    "announcements",
    "settings",
    "settings&panel=ai",
    "settings&panel=gaming",
    "settings&panel=daily",
    "audit",
    "security",
  ];
  for (const view of routes) {
    const name = view.replace(/&\w+=/, "-");
    console.log("Review", name);
    await page.setViewportSize({ width: 1440, height: 1020 });
    await go(view === "security" ? "/settings" : "/admin?view=" + view);
    await page.locator(".cp-content h1").first().waitFor();
    if (view === "settings&panel=ai" || view === "settings&panel=gaming")
      await page
        .getByRole("button", {
          name: view.endsWith("ai") ? "AI limits" : "Gaming",
          exact: true,
        })
        .click();
    await page.waitForLoadState("networkidle");
    await expect(
      page.locator(".cp-content [role=alert]:not(:empty)"),
    ).toHaveCount(0);
    await expect(page.locator("header.site-head")).toHaveCount(0);
    for (const theme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 1020 });
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(
            () =>
              page.evaluate(
                () => document.documentElement.scrollWidth - innerWidth,
              ),
            { message: name + " overflow " + width },
          )
          .toBeLessThanOrEqual(0);
        if (width !== 320)
          await page.screenshot({
            path: ".cache/canopy/" + name + "-" + theme + "-" + width + ".png",
            fullPage: true,
          });
      }
      if (theme === "light") {
        const r = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        await expect(
          r.violations.map((v) => v.id),
          name + " accessibility",
        ).toEqual([]);
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
}
