import { Hono } from "hono";
import { z } from "zod";
import { type App, sql, body, refuse, ok, limit } from "./core";
import { owner } from "./studio";
const app = new Hono<App>();
app.get("/announcements", async (c) =>
  ok(
    c,
    (
      await sql(
        c,
        "SELECT id,version,title,message,kind,dismissible,expires FROM notices WHERE published=1 AND starts<=unixepoch() AND (expires IS NULL OR expires>unixepoch()) AND audience IN ('Everyone',?) ORDER BY starts DESC LIMIT 10",
        c.get("user") ? "Members" : "Visitors",
      ).all()
    ).results,
  ),
);
app.post("/report", async (c) => {
  const uid = owner(c);
  await limit(c, "player-report", uid, 12, 600);
  const x = await body(
    c,
    z.strictObject({
      alias: z.string().trim().min(1).max(40),
      reason: z.string().trim().min(4).max(500),
    }),
  );
  const r = await sql(
    c,
    "INSERT OR IGNORE INTO flags(id,actor,kind,resource,reason) SELECT ?,?,'Player',owner,? FROM players WHERE alias=? AND owner<>?",
    crypto.randomUUID(),
    uid,
    x.reason,
    x.alias,
    uid,
  ).run();
  if (!r.meta.changes) refuse(409, "Player unavailable or already reported.");
  return ok(c);
});
export default app;
