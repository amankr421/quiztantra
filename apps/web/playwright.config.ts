import { defineConfig } from "@playwright/test";
const baseURL = "http://localhost:8793";
export default defineConfig({
  testDir: "tests",
  workers: 2,
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        channel: process.env.CI ? undefined : "chrome",
      },
    },
    ...(process.env.CROSS_BROWSER
      ? [
          { name: "firefox", use: { browserName: "firefox" as const } },
          { name: "webkit", use: { browserName: "webkit" as const } },
        ]
      : []),
  ],
  timeout: 45000,
  use: {
    baseURL,
    reducedMotion: "reduce",
  },
  webServer: {
    command: "node apps/api/tests/site.mjs",
    cwd: "../..",
    url: baseURL,
  },
});
