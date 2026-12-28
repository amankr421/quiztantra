import { createServer, request } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { setup, origin } from "./harness.mjs";
export async function site(ai) {
  const state = await setup("local", false, ai);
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
        const headers = Object.fromEntries(response.headers);
        const cookies = response.headers.getSetCookie();
        if (cookies.length) headers["set-cookie"] = cookies;
        res.writeHead(response.status, headers);
        res.end(Buffer.from(await response.arrayBuffer()));
      } else {
        const path = resolve(dir, "." + new URL(req.url, origin).pathname);
        const file = paths.has(path) ? path : resolve(dir, "index.html");
        const type = {
          ".js": "text/javascript",
          ".mjs": "text/javascript",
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
  const worker = await state.mf.ready;
  server.on("upgrade", (req, socket, head) => {
    if (
      req.headers.host !== "localhost:8793" ||
      !/^\/api\/v1\/(rooms|arena)\//.test(req.url)
    )
      return socket.destroy();
    const upstream = request({
      hostname: worker.hostname,
      port: worker.port,
      path: req.url,
      headers: req.headers,
    });
    upstream.on("error", () => socket.destroy());
    upstream.on("response", () => socket.destroy());
    upstream.on("upgrade", (res, peer, buffer) => {
      socket.on("error", () => peer.destroy());
      peer.on("error", () => socket.destroy());
      socket.write(
        "HTTP/1.1 101 Switching Protocols\r\n" +
          Object.entries(res.headers)
            .map(([k, v]) => k + ": " + v)
            .join("\r\n") +
          "\r\n\r\n",
      );
      if (buffer.length) socket.write(buffer);
      if (head.length) peer.write(head);
      peer.pipe(socket).pipe(peer);
    });
    upstream.end();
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
