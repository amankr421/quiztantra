import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4181";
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
    command: "npm run preview -- --host 127.0.0.1 --port 4181 --strictPort",
    url: baseURL,
  },
});
