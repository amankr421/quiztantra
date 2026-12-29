import { bundle } from "../content/release.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const statements = bundle();
mkdirSync(".cache", { recursive: true });
const file = ".cache/official-v5.sql";
writeFileSync(file, statements.join(";\n") + ";\n");
console.log(statements.length, "validated packs. Private staging file:", file);
if (process.argv[2] === "--local") {
  for (let i = 0; i < statements.length; i += 60) {
    const file = ".cache/stage-" + i + ".sql";
    writeFileSync(file, statements.slice(i, i + 60).join(";\n") + ";\n");
    const r = spawnSync(
      process.execPath,
      [
        "node_modules/wrangler/bin/wrangler.js",
        "d1",
        "execute",
        "quiztantra-db",
        "--local",
        "--file",
        file,
      ],
      {
        stdio: "inherit",
        env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
      },
    );
    if (r.status !== 0) {
      process.exitCode = r.status ?? 1;
      break;
    }
  }
}
