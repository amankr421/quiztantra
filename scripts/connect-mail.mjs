// Owner workstation only. No command-line credentials or secret files.
import { createHmac, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { readFileSync } from "node:fs";
async function main() {
  if (process.env.CI || !process.stdin.isTTY) throw Error();
  const config = "wrangler.release.generated.json";
  const cfg = JSON.parse(readFileSync(config, "utf8"));
  if (
    cfg.name !== "quiztantra" ||
    cfg.vars.ORIGIN !== "https://quiztantra.aman06052004.workers.dev" ||
    cfg.vars.MODE !== "production"
  )
    throw Error();
  const wr = (args, input) =>
    execFileSync(
      process.execPath,
      ["node_modules/wrangler/bin/wrangler.js", ...args],
      {
        input,
        stdio: ["pipe", "pipe", "ignore"],
        encoding: "utf8",
        env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
      },
    );
  const account = wr(["whoami"]).match(/[0-9a-f]{32}/g);
  if (account?.length !== 1) throw Error();
  const auth = JSON.parse(wr(["auth", "token", "--json"]));
  const check = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" +
      account[0] +
      "/workers/subdomain",
    {
      redirect: "error",
      headers: {
        Authorization:
          "Bearer " + (auth.token || auth.oauth_token || auth.api_token),
      },
    },
  );
  if ((await check.json()).result?.subdomain !== "aman06052004") throw Error();
  const prompt = createInterface({
    input: process.stdin,
    output: new Writable({
      write(_s, _e, next) {
        next();
      },
    }),
    terminal: true,
    historySize: 0,
  });
  prompt.on("SIGINT", () => process.exit(1));
  async function ask(label) {
    process.stdout.write(label + " (hidden) ");
    const answer = (await prompt.question("")).trim();
    console.log();
    return answer;
  }
  const url = await ask("Apps Script web app /exec URL");
  const key = await ask("QT_MAIL_KEY from private Script properties");
  prompt.close();
  if (
    !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
      url,
    ) ||
    !/^[a-f0-9]{64}$/.test(key)
  )
    throw Error();
  const timestamp = Math.floor(Date.now() / 1000),
    nonce = randomUUID(),
    payload = "check-mail";
  const signature = createHmac("sha256", key)
    .update("v1." + timestamp + "." + nonce + "." + payload)
    .digest("hex");
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timestamp, nonce, payload, signature }),
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  });
  if (![302, 303].includes(r.status)) throw Error();
  const dest = new URL(r.headers.get("location"));
  if (dest.origin !== "https://script.googleusercontent.com") throw Error();
  const reply = await fetch(dest, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!reply.ok || (await reply.json()).ok !== true) throw Error();
  console.log("Signed quota check passed. Connecting the two mail secrets.");
  wr(
    ["secret", "bulk", "--config", config],
    JSON.stringify({ QT_MAIL_KEY: key, QT_MAIL_URL: url }),
  );
  console.log("QuizTantra mail secrets saved.");
}
main().catch(() => {
  console.error(
    "Connection failed. Check Wrangler login, the web app access, current deployment, mail quota and key.",
  );
  process.exit(1);
});
