import { Response } from "miniflare";
import { runtime } from "./runtime.mjs";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
export const origin = "http://localhost:8793";
export async function setup(
  mode = "local",
  httpsFixture = false,
  ai,
  daily = "200",
  outboundService,
  mailKey = randomUUID().replaceAll("-", "").repeat(2),
) {
  const inbox = [];
  const mf = await runtime("apps/api/src/index.ts", {
    ...(outboundService ? { outboundService } : {}),
    d1Databases: ["DB"],
    bindings: {
      MODE: mode,
      ...(httpsFixture
        ? { PAGES_ORIGIN: "https://quiztantra.pages.dev", REDIRECT_WEB: "1" }
        : {}),
      ORIGIN: httpsFixture ? "https://fixture.invalid" : origin,
      ...(httpsFixture === true
        ? {
            QT_MAIL_KEY: mailKey,
            QT_MAIL_URL: "https://script.google.com/macros/s/test/exec",
          }
        : {}),
      TOTP_KEY: randomUUID() + randomUUID(),
      RATE_SECRET: randomUUID(),
      AI_DAILY: daily,
      MAIL_KEY: randomUUID(),
    },
    serviceBindings: {
      ...(ai
        ? {
            LOCAL_AI: async (r) => {
              const result = await ai(await r.json());
              return new Response(typeof result === "string" ? result : null, {
                status: result.status ?? 200,
                headers: { "Content-Type": "application/json" },
              });
            },
          }
        : {}),
      LOCAL_MAIL: async (r) => {
        inbox.push(JSON.parse(await r.text()));
        return new Response("ok");
      },
    },
  });
  await mf.ready;
  const db = await mf.getD1Database("DB");
  for (const file of [
    "0001_identity.sql",
    "0002_admin_grants.sql",
    "0003_studio.sql",
    "0004_library.sql",
    "0005_exams.sql",
    "0006_live.sql",
    "0007_integrity.sql",
    "0008_ai.sql",
    "0009_practice.sql",
    "0010_arena.sql",
    "0011_arcade.sql",
    "0012_operations.sql",
    "0013_staff_auth.sql",
    "0014_content.sql",
    "0015_languages.sql",
    "0016_curriculum.sql",
    "0017_learning.sql",
    "0018_discovery.sql",
  ]) {
    const migration = readFileSync("database/migrations/" + file, "utf8");
    const statements = migration
      .trim()
      .split(
        /;[\r\n]*(?=CREATE |DROP TABLE |DROP TRIGGER |UPDATE users |ALTER TABLE |INSERT INTO |$)/,
      )
      .filter(Boolean);
    await db.batch(statements.map((s) => db.prepare(s)));
  }
  const sql = (s, ...args) => db.prepare(s).bind(...args);
  async function mail(address, path) {
    for (let i = 0; i < 100; i++) {
      const m = inbox.findLast(
        (m) => m.to === address && m.text.includes(path + "#"),
      );
      if (m) return m.text.split("#")[1];
      await new Promise((r) => setTimeout(r, 30));
    }
    throw Error("No test email received");
  }
  return { mf, sql, mail, inbox };
}
