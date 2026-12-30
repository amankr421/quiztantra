// Run interactively on the owner's trusted workstation only. No public setup endpoint.
import { execFileSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { randomBytes, randomUUID } from "node:crypto";
import { argon2id } from "@noble/hashes/argon2.js";
import { adminPasswordIssue } from "../packages/validation/password.ts";
import { z } from "zod";
function fail(message) {
  console.error(message);
  process.exit(1);
}
if (!process.stdin.isTTY || process.env.CI)
  fail("Use a private interactive terminal.");
const wr = (...args) =>
  execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", ...args],
    {
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  );
async function main() {
  const accounts = wr("whoami").match(/[0-9a-f]{32}/g);
  if (accounts?.length !== 1) fail("Use the authorized Cloudflare account.");
  const auth = JSON.parse(wr("auth", "token", "--json"));
  const cf = auth.token || auth.oauth_token || auth.api_token;
  const base = "https://api.cloudflare.com/client/v4/accounts/" + accounts[0];
  async function cloud(path, data) {
    const res = await fetch(base + path, {
      method: data ? "POST" : "GET",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + cf,
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    const v = await res.json();
    if (!res.ok || !v.success)
      fail("Cloudflare refused the operation. No privilege granted.");
    return v.result;
  }
  const db = (await cloud("/d1/database?name=quiztantra-production")).find(
    (d) => d.name === "quiztantra-production",
  );
  if (!db || (await cloud("/workers/subdomain")).subdomain !== "aman06052004")
    fail("Unexpected account.");
  async function query(sql, ...params) {
    const [r] = await cloud("/d1/database/" + db.uuid + "/query", {
      sql,
      params,
    });
    if (!r.success) fail("D1 operation failed");
    return r.results;
  }
  if (
    (await query("SELECT 1 FROM user_roles WHERE role='super_admin' LIMIT 1"))
      .length
  )
    fail("Owner already enrolled. Setup closed.");
  const prompt = createInterface({
    input: process.stdin,
    output: new Writable({
      write(chunk, enc, next) {
        next();
      },
    }),
    terminal: true,
    historySize: 0,
  });
  prompt.on("SIGINT", () => process.exit(1));
  async function ask(label) {
    process.stdout.write(label + " (hidden) ");
    const v = await prompt.question("");
    console.log();
    return v;
  }
  const token = (await ask("GitHub token with read-only email access")).trim();
  async function identity(path) {
    const res = await fetch("https://api.github.com/user" + path, {
      redirect: "error",
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok)
      fail("GitHub verification failed. Check email read permission.");
    return res.json();
  }
  if ((await identity("")).login.toLowerCase() !== "amankr421")
    fail("Wrong GitHub account.");
  const email = (await identity("/emails"))
    .find((x) => x.primary && x.verified)
    ?.email?.toLowerCase();
  if (!z.email().safeParse(email).success)
    fail("A verified primary GitHub email is required.");
  const confirmed = (await ask("Confirm your verified primary GitHub email"))
    .trim()
    .toLowerCase();
  if (confirmed !== email) fail("Email mismatch.");
  console.log(
    "This creates only a verified student account and a temporary owner invitation. Read /terms and /privacy before continuing.",
  );
  if ((await ask("Type AGREE to accept the terms")) !== "AGREE")
    fail("Cancelled.");
  const password = await ask(
    "Production password, 12+ characters, digit and special character",
  );
  const issue = adminPasswordIssue(password);
  if (issue) fail(issue);
  if ((await ask("Repeat password")) !== password) fail("Passwords differ.");
  prompt.close();
  const salt = randomBytes(32).toString("hex");
  const hashed =
    "argon2id$v=19$m=19456,t=2,p=1$" +
    salt +
    "$" +
    Buffer.from(
      argon2id(password, salt, { m: 19456, t: 2, p: 1, dkLen: 32 }),
    ).toString("hex");
  const id = randomUUID();
  await query(
    "INSERT INTO users(id,email,verified_at,accepted_at,notice_version) SELECT ?,?,unixepoch(),unixepoch(),'github-owner-v1' WHERE NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin') ON CONFLICT(email) DO NOTHING",
    id,
    email,
  );
  const [owner] = await query(
    "SELECT id FROM users WHERE email=? AND verified_at IS NOT NULL AND status='active' AND notice_version='github-owner-v1'",
    email,
  );
  if (!owner) fail("An existing identity cannot be changed by this command.");
  await query(
    "INSERT OR IGNORE INTO profiles(user_id,name) VALUES(?,'QuizTantra')",
    owner.id,
  );
  await query(
    "INSERT OR IGNORE INTO credentials(user_id,encoded) VALUES(?,?)",
    owner.id,
    hashed,
  );
  const grant = await query(
    "INSERT OR REPLACE INTO staff_invites SELECT id,'super_admin',NULL,unixepoch()+900,epoch FROM users WHERE id=? AND status='active' AND verified_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin') AND NOT EXISTS(SELECT 1 FROM staff_factors WHERE user_id=users.id) RETURNING expires",
    owner.id,
  );
  if (!grant.length) fail("Setup is closed.");
  await query(
    "INSERT INTO audit(actor,target,action) VALUES(NULL,?,'verified_github_owner_invitation')",
    owner.id,
  );
  if (id !== owner.id)
    console.log(
      "Existing initial password preserved. Only the invitation was refreshed.",
    );
  console.log(
    "Revoke the GitHub token. Within 15 minutes sign in at /login, then visit /admin/enroll in the same browser. Complete Google Authenticator verification and store recovery codes privately.",
  );
}
main().catch(() =>
  fail(
    "Owner setup could not finish. Check your local Wrangler login and connection.",
  ),
);
