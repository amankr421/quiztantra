import { staffGrant } from "./staff-grant.mjs";
import { createHash, randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import {
  appendFileSync,
  existsSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { generate } from "./inference.mjs";

const run = (...args) =>
  new Promise((done, fail) => {
    const child = spawn(
      process.execPath,
      ["node_modules/wrangler/bin/wrangler.js", ...args],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: "false",
          WRANGLER_LOG_PATH: resolve(".cache/wrangler.log"),
        },
      },
    );
    child.on("exit", (code) =>
      code === 0 ? done() : fail(Error("Local Wrangler failed")),
    );
    child.on("error", fail);
  });
const random = () => randomBytes(32).toString("hex");
const [task] = process.argv.slice(2);
if (task === "bootstrap" || task === "migrate-owner") {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const address = (await prompt.question("Verified owner email: "))
    .trim()
    .toLowerCase();
  prompt.close();

  await run(
    "d1",
    "execute",
    "quiztantra-db",
    "--local",
    "--command",
    staffGrant(address, task === "migrate-owner"),
  );
} else if (task === "migrate") {
  await run("d1", "migrations", "apply", "quiztantra-db", "--local");
} else if (task === "build") {
  await run("deploy", "--dry-run", "--outdir", ".cache/worker");
} else if (task === "serve") {
  if (!existsSync(".dev.vars"))
    writeFileSync(
      ".dev.vars",
      `RATE_SECRET=${random()}\nMAIL_KEY=${random()}\n`,
      { flag: "wx", mode: 0o600 },
    );
  if (!parseEnv(readFileSync(".dev.vars", "utf8")).TOTP_KEY)
    appendFileSync(".dev.vars", "\nTOTP_KEY=" + random() + "\n");
  const env = parseEnv(readFileSync(".dev.vars", "utf8"));
  if (!env.MAIL_KEY || !env.RATE_SECRET) throw Error("Missing local bindings");
  const messages = [];
  const inbox = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    res.setHeader("Referrer-Policy", "no-referrer");
    if (req.headers.host !== "127.0.0.1:8788") {
      res.writeHead(403).end();
      return;
    }
    if (req.url === "/model") {
      const key = createHash("sha256")
        .update("ai:" + env.RATE_SECRET)
        .digest("hex");
      if (
        req.method !== "GET" ||
        req.headers.origin ||
        req.headers.authorization !== "Bearer " + key
      )
        return res.writeHead(403).end();
      return res
        .writeHead(
          existsSync(
            resolve(".cache/local-ai", env.AI_MODEL || "Qwen3-4B-Q4_K_M.gguf"),
          )
            ? 204
            : 404,
        )
        .end();
    }
    if (req.url === "/generate") return generate(req, res, env);
    if (
      req.method === "POST" &&
      req.url === "/send" &&
      req.headers.authorization === "Bearer " + env.MAIL_KEY
    ) {
      try {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 8192) throw Error();
        }
        const { subject, text, to } = JSON.parse(body);
        messages.unshift({ subject, text, to, until: Date.now() + 900000 });
        messages.splice(25);
        res.writeHead(204).end();
      } catch {
        res.writeHead(400).end();
      }
      return;
    }
    if (
      req.method !== "GET" ||
      req.url !== "/" ||
      req.headers["sec-fetch-dest"] !== "document"
    ) {
      res.writeHead(404).end();
      return;
    }
    const escape = (s) =>
      s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(
      "<title>QuizTantra local mail</title><h1>Local development inbox</h1><p>Test addresses only. Refresh for new mail. Messages disappear after 15 minutes or restart.</p>" +
        messages
          .filter((m) => m.until > Date.now())
          .map(
            (m) =>
              "<h2>" +
              escape(m.subject) +
              "</h2>" +
              escape(m.to) +
              " · " +
              (m.text.startsWith("http://localhost:8787/")
                ? '<a href="' + escape(m.text) + '">Open link</a>'
                : escape(m.text)),
          )
          .join(""),
    );
  });
  setInterval(() => {
    while (messages.at(-1)?.until < Date.now()) messages.pop();
  }, 30000).unref();
  await new Promise((resolve, reject) =>
    inbox.once("error", reject).listen(8788, "127.0.0.1", resolve),
  );
  console.log(
    "Local app http://localhost:8787 | Test mailbox http://127.0.0.1:8788",
  );
  try {
    await run(
      "dev",
      "--local",
      "--ip",
      "127.0.0.1",
      "--port",
      "8787",
      "--show-interactive-dev-session=false",
      "--log-level",
      "error",
    );
  } finally {
    inbox.close();
  }
} else throw Error("Unknown command");
