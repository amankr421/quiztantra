import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdirSync, readdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
const command = process.argv[2];
const config = "wrangler.release.generated.json";
const db = "quiztantra-production";
const site = "https://quiztantra.aman06052004.workers.dev";
mkdirSync(".cache", { recursive: true });
function wr(args, { input, quiet = false } = {}) {
  const r = execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", ...args],
    {
      encoding: "utf8",
      input,
      stdio: [
        input ? "pipe" : "ignore",
        quiet ? "pipe" : "inherit",
        quiet ? "pipe" : "inherit",
      ],
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  );
  return quiet ? r : "";
}
const source = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
const id =
  process.env.QT_D1_ID ||
  JSON.parse(wr(["d1", "list", "--json"], { quiet: true })).find(
    (x) => x.name === db,
  )?.uuid;
if (!id || !/^[0-9a-f-]{36}$/.test(id) || id.startsWith("00000000-"))
  throw Error("Production D1 is required");
const release = {
  name: "quiztantra",
  main: "apps/api/src/index.ts",
  compatibility_date: source.compatibility_date,
  compatibility_flags: ["nodejs_compat"],
  workers_dev: command !== "private",
  preview_urls: false,
  assets: {
    directory: "apps/web/dist-release",
    not_found_handling: "single-page-application",
    binding: "ASSETS",
    run_worker_first: true,
  },
  durable_objects: source.durable_objects,
  migrations: source.migrations,
  d1_databases: [
    {
      binding: "DB",
      database_name: db,
      database_id: id,
      migrations_dir: "database/migrations",
    },
  ],
  ai: { binding: "AI" },
  triggers: { crons: ["*/5 * * * *"] },
  vars: {
    MODE: "production",
    ORIGIN: site,
    REDIRECT_WEB: process.env.QT_KEEP_LEGACY_SITE === "1" ? "0" : "1",
    PAGES_ORIGIN: "https://quiztantra.pages.dev",
    AI_DAILY: "10",
    AI_GLOBAL: "15",
  },
  keep_vars: true,
  observability: { enabled: false },
};
writeFileSync(config, JSON.stringify(release, null, 2));
const cfg = ["--config", config];
const secrets = () =>
  JSON.parse(wr(["secret", "list", ...cfg], { quiet: true })).map(
    (x) => x.name,
  );
switch (command) {
  case "config":
    break;
  case "migrate":
    wr(["d1", "migrations", "apply", db, "--remote", ...cfg]);
    break;
  case "bootstrap-secrets": {
    if (process.env.CI) throw Error("Manual initialization only");
    const names = secrets();
    if (names.includes("TOTP_KEY") || names.includes("RATE_SECRET"))
      throw Error("Do not rotate existing secrets");
    try {
      wr(["secret", "bulk", ...cfg], {
        quiet: true,
        input: JSON.stringify({
          TOTP_KEY: randomBytes(32).toString("hex"),
          RATE_SECRET: randomBytes(32).toString("hex"),
        }),
      });
    } catch {
      throw Error(
        "Secret setup failed. Inspect binding names before retrying.",
      );
    }
    console.log("Secret names", secrets());
    break;
  }
  case "private":
  case "deploy":
  case "dry": {
    if (command === "deploy") {
      const latest = readdirSync("database/migrations")
        .filter((name) => name.endsWith(".sql"))
        .sort()
        .at(-1);
      if (latest !== "0018_discovery.sql")
        throw Error(
          "Rehearse and apply new production schema changes before advancing the release migration marker.",
        );
      const names = secrets();
      if (!names.includes("TOTP_KEY") || !names.includes("RATE_SECRET"))
        throw Error("Required secrets absent");
    }
    if (
      !readFileSync("apps/web/dist-release/index.html", "utf8").includes(
        "qt-release",
      )
    )
      throw Error("Build production assets first");
    const dir = "apps/web/dist-release/assets";
    const js = readdirSync(dir)
      .filter((f) => f.endsWith(".js"))
      .map((f) => readFileSync(dir + "/" + f, "utf8"));
    if (
      js.some((s) =>
        /localhost:8787|127\.0\.0\.1:8788|Use the local model/.test(s),
      ) ||
      !js.some((s) => s.includes("Cloudflare Workers AI"))
    )
      throw Error("Refusing a non-production frontend.");
    wr(["deploy", ...cfg, ...(command === "dry" ? ["--dry-run"] : [])]);
    break;
  }
  default:
    throw Error(
      "Choose config, migrate, dry, private, bootstrap-secrets or deploy",
    );
}
