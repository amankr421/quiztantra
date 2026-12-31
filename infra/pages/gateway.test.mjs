import { test } from "node:test";
import assert from "node:assert/strict";
import {
  convertV4MiniflareOptions,
  Miniflare,
  Response,
  WebSocketPair,
} from "miniflare";
import { readFileSync } from "node:fs";
test("Production Pages serves same-origin requests and passes upgrades through unchanged", async () => {
  const site = "https://quiztantra.pages.dev";
  let calls = 0;
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      compatibilityDate: "2026-10-01",
      script: readFileSync("infra/pages/gateway.mjs", "utf8"),
      serviceBindings: {
        API: async (r) => {
          calls++;
          assert.equal(r.headers.get("origin"), site);
          assert.equal(r.url, site + "/api/v1/test?x=1");
          if (r.headers.get("upgrade") === "websocket") {
            const [client, server] = Object.values(new WebSocketPair());
            server.accept();
            server.addEventListener("message", (e) => server.send(e.data));
            return new Response(null, { status: 101, webSocket: client });
          }
          assert.equal(r.headers.get("cookie"), "test=fixture");
          assert.equal(r.headers.get("x-csrf"), "fixture");
          assert.equal(await r.text(), "{}");
          return new Response("ok", {
            headers: {
              "set-cookie":
                "__Host-test=fixture; Path=/; Secure; HttpOnly; SameSite=Lax",
            },
          });
        },
      },
    }),
  );
  try {
    const url = site + "/api/v1/test?x=1";
    for (const target of [
      site + "/account",
      "https://branch.quiztantra.pages.dev/api/v1/test",
    ])
      assert.equal((await mf.dispatchFetch(target)).status, 404);
    assert.equal(calls, 0);
    const r = await mf.dispatchFetch(url, {
      method: "POST",
      headers: { origin: site, cookie: "test=fixture", "x-csrf": "fixture" },
      body: "{}",
    });
    assert.equal(await r.text(), "ok");
    assert.match(r.headers.get("set-cookie"), /Secure; HttpOnly/);
    const ws = await mf.dispatchFetch(url, {
      headers: { Origin: site, Upgrade: "websocket" },
    });
    assert.equal(ws.status, 101);
    const socket = ws.webSocket;
    socket.accept();
    const echo = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("No reply")), 3000);
      socket.addEventListener("message", (e) => {
        clearTimeout(timer);
        resolve(e.data);
      });
    });
    socket.send("test");
    assert.equal(await echo, "test");
    socket.close();
  } finally {
    await mf.dispose();
  }
});
