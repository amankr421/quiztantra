import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { setup, origin } from "./harness.mjs";
export async function site() {
  const state = await setup();
  const dir = resolve("apps/web/dist");
  const paths = new Set(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => resolve(f.parentPath, f.name)),
  );
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.host !== "localhost:8793")
        return res.writeHead(403).end();
      if (req.url.startsWith("/api/")) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const response = await state.mf.dispatchFetch(origin + req.url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        });
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      } else {
        const path = resolve(dir, "." + new URL(req.url, origin).pathname);
        const file = paths.has(path) ? path : resolve(dir, "index.html");
        const type = {
          ".js": "text/javascript",
          ".css": "text/css",
          ".woff2": "font/woff2",
          ".svg": "image/svg+xml",
          ".html": "text/html",
        }[extname(file)];
        res.setHeader("Content-Type", type ?? "text/plain");
        res.end(readFileSync(file));
      }
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise((ok, fail) =>
    server.on("error", fail).listen(8793, "127.0.0.1", ok),
  );
  return {
    ...state,
    close: async () => {
      server.close();
      await state.mf.dispose();
    },
  };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await site();
