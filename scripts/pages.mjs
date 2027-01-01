// Prepare Pages in an isolated directory so the gateway never becomes a public Worker asset.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
const src = "apps/web/dist-release";
if (!readFileSync(src + "/index.html", "utf8").includes("qt-release"))
  throw Error("Expected a production build");
if (!["prepare", "deploy"].includes(process.argv[2]))
  throw Error("Choose prepare or deploy");
const config = JSON.parse(readFileSync("infra/pages/wrangler.jsonc", "utf8"));
if (
  config.name !== "quiztantra" ||
  config.services?.[0]?.service !== "quiztantra"
)
  throw Error("Unexpected Pages destination");
mkdirSync(".cache", { recursive: true });
const cwd = mkdtempSync(".cache/pages-");
const dist = cwd + "/dist";
for (const file of readdirSync(src, { recursive: true, withFileTypes: true })) {
  if (file.isDirectory()) continue;
  if (
    !file.isFile() ||
    !/^(?:_headers|orbit-touch\.png|[\w.-]+\.(?:html|m?js|css|svg|woff2|txt))$/.test(
      file.name,
    ) ||
    file.name === "_worker.js"
  )
    throw Error("Unexpected release asset " + file.name);
  if (
    /\.(m?js|html)$/.test(file.name) &&
    /localhost:8787|127\.0\.0\.1:8788|aman06052004/i.test(
      // The approved footer address shares the legacy Worker subdomain.
      // Exclude only the complete quoted mail link, never a hostname.
      readFileSync(resolve(file.parentPath, file.name), "utf8").replace(
        /(["'`])mailto:aman06052004@gmail\.com\1/g,
        '""',
      ),
    )
  )
    throw Error("Unexpected hostname in public files");
}
cpSync(src, dist, { recursive: true });
copyFileSync("infra/pages/wrangler.jsonc", cwd + "/wrangler.jsonc");
copyFileSync("infra/pages/gateway.mjs", dist + "/_worker.js");
writeFileSync(
  dist + "/_routes.json",
  JSON.stringify({ version: 1, include: ["/api/*"], exclude: [] }),
);
console.log("Prepared production Pages bundle", cwd);
if (process.argv[2] === "deploy")
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/wrangler/bin/wrangler.js"),
      "pages",
      "deploy",
      "--project-name",
      "quiztantra",
      "--branch",
      "main",
    ],
    {
      cwd,
      stdio: "inherit",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  );
