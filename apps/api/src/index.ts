import { mailReady } from "./mail";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { Failure, limit, local, lookup, ok, refuse, type App } from "./core";
import exams from "./exams";
import arena from "./arena";
export { GameRoom } from "./game";
import live from "./live";
export { ExamRoom } from "./room";
export { Solo } from "./solo";
import studio from "./studio";
import ai from "./ai";
import practice from "./practice";
import auth from "./auth";
import account from "./account";
import admin from "./admin";
import staffAuth from "./staff-auth";
import official from "./official";
import learning from "./learning";
import factor from "./factor";
export { Hasher } from "./security";
import { policy } from "./policy";
import community from "./community";
const app = new Hono<App>();
const publicSite = "https://quiztantra.pages.dev";
app.use("*", async (c, next) => {
  // Only redirect document requests on this Worker's legacy host. Existing
  // sessions can still finish API calls and load chunks without a redirect.
  if (
    c.env.MODE === "production" &&
    c.env.REDIRECT_WEB === "1" &&
    c.env.PAGES_ORIGIN === publicSite &&
    new URL(c.req.url).origin === c.env.ORIGIN &&
    !c.req.path.startsWith("/api/") &&
    c.req.path !== "/api" &&
    (c.req.method === "GET" || c.req.method === "HEAD") &&
    !c.req.header("Upgrade")
  ) {
    if (
      (c.req.path.startsWith("/assets/") ||
        /\.(js|mjs|css|woff2|svg|txt|ico)$/.test(c.req.path)) &&
      c.env.ASSETS
    )
      return c.env.ASSETS.fetch(c.req.raw);
    const url = new URL(c.req.url);
    return new Response(null, {
      status: 302,
      headers: {
        Location: publicSite + url.pathname + url.search,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }
  await next();
});
app.use("*", async (c, next) => {
  const id = crypto.randomUUID();
  c.set("requestId", id);
  c.header("X-Request-ID", id);
  c.header("Cache-Control", "no-store");
  c.header(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  await next();
});
app.onError((err, c) => {
  const known = err instanceof Failure;
  if (!known) console.error("Request failed", c.get("requestId"));
  return c.json(
    {
      error: known ? err.message : "Service temporarily unavailable.",
      requestId: c.get("requestId"),
    },
    known ? err.status : 500,
  );
});
app.notFound((c) =>
  c.json({ error: "Not found.", requestId: c.get("requestId") }, 404),
);
app.get("/api/v1/health", (c) => ok(c, { status: "ok" }));
const cap = (maxSize: number) =>
  bodyLimit({ maxSize, onError: () => refuse(413, "Request too large.") });
const standard = cap(16384),
  content = cap(256 * 1024);
app.use("*", (c, next) =>
  [
    "/api/v1/arena/design",
    "/api/v1/studio/save",
    "/api/v1/studio/import",
    "/api/v1/ai/generate",
    "/api/v1/ai/edit",
  ].includes(c.req.path)
    ? content(c, next)
    : c.req.path === "/api/v1/practice/start"
      ? cap(1600000)(c, next)
      : standard(c, next),
);
app.use("*", async (c, next) => {
  // A Pages service binding preserves the original URL. Never trust forwarded
  // headers or mutate shared bindings when handling simultaneous origins.
  const pages = c.env.PAGES_ORIGIN;
  if (
    c.env.MODE === "production" &&
    pages === publicSite &&
    new URL(c.req.url).origin === pages
  ) {
    c.env = Object.create(c.env, { ORIGIN: { value: pages } });
  }
  const origin = c.env.ORIGIN;
  if (
    !local(c.env) &&
    (c.env.MODE !== "production" ||
      !origin?.startsWith("https://") ||
      !c.env.RATE_SECRET ||
      !c.env.TOTP_KEY)
  )
    refuse(503, "Service is not configured.");
  if (
    new URL(c.req.url).origin !== origin ||
    (c.req.header("Origin") && c.req.header("Origin") !== origin)
  )
    refuse(403, "Origin denied.");
  const write = c.req.method === "POST";
  if (write) {
    if (
      c.req.header("Origin") !== origin ||
      c.req.header("X-QuizTantra") !== "web"
    )
      refuse(403, "Request denied.");
    if (c.req.header("Content-Type")?.split(";")[0] !== "application/json")
      refuse(415, "JSON required.");
  }
  const emailEnabled = mailReady(c.env);
  if (c.req.path === "/api/v1/capabilities" && c.req.method === "GET")
    return ok(c, { emailEnabled });
  if (
    !emailEnabled &&
    [
      "/api/v1/auth/register",
      "/api/v1/auth/resend",
      "/api/v1/auth/reset-request",
    ].includes(c.req.path.replace(/\/$/, ""))
  )
    refuse(
      503,
      "Registration and email recovery are temporarily unavailable. Existing verified accounts can still sign in.",
    );
  const user = await lookup(c);
  c.set("user", user);
  if (write && user && c.req.header("X-CSRF") !== user.csrf)
    refuse(403, "Refresh the page and try again.");
  if (write && user && /^\/api\/v1\/(me|admin|factor)\//.test(c.req.path))
    await limit(c, "account-" + c.req.path.split("/")[3], user.id, 100);
  if (write) {
    const key = (
      {
        "/api/v1/auth/register": "registration",
        "/api/v1/rooms/create": "live",
        "/api/v1/arena/create": "gaming",
        "/api/v1/arena/launch": "gaming",
        "/api/v1/arena/daily": "gaming",
        "/api/v1/ai/generate": "ai",
        "/api/v1/ai/new": "ai",
      } as Record<string, "registration" | "live" | "gaming" | "ai">
    )[c.req.path];
    if (key && !(await policy(c))[key])
      refuse(403, "New requests for this feature are paused. Try later.");
  }
  await next();
});
app.route("/api/v1/community", community);
app.route("/api/v1/arena", arena);
app.route("/api/v1/exams", exams);
app.route("/api/v1/rooms", live);
app.route("/api/v1/studio", studio);
app.route("/api/v1/ai", ai);
app.route("/api/v1/practice", practice);
app.route("/api/v1/auth", auth);
app.route("/api/v1/me", account);
app.route("/api/v1/staff", staffAuth);
app.route("/api/v1/official", official);
app.route("/api/v1/learning", learning);
app.route("/api/v1/admin", admin);
app.route("/api/v1/factor", factor);
// Bounded cleanup. Schedule only after resource approval. Expiry checks never rely on it.
export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: import("./core").Env) {
    const due = await env.DB.prepare(
      "SELECT id FROM live_rooms WHERE phase IN ('lobby','paused','running','closing') AND wake<=? LIMIT 8",
    )
      .bind(Date.now())
      .all<{ id: string }>();
    for (const r of due.results) await env.ROOMS.getByName(r.id).reconcile();
    await env.DB.batch([
      env.DB.prepare(
        "DELETE FROM limits WHERE bucket IN (SELECT bucket FROM limits WHERE until<unixepoch() LIMIT 100)",
      ),
      env.DB.prepare(
        "DELETE FROM tokens WHERE digest IN (SELECT digest FROM tokens WHERE expires_at<unixepoch() LIMIT 100)",
      ),
      env.DB.prepare(
        "DELETE FROM sessions WHERE id IN (SELECT id FROM sessions WHERE expires_at<unixepoch() LIMIT 100)",
      ),
    ]);
  },
};
