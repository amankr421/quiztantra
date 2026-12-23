import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: "quiztantra-integrated-dev",
      apply: "serve",
      // Redirect browser navigations from an old standalone Vite server.
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (
            req.method !== "GET" ||
            !req.headers.accept?.includes("text/html")
          )
            return next();
          const path = req.url?.split("?")[0] ?? "/";
          res.writeHead(302, {
            Location:
              "http://localhost:8787" +
              (/^\/[a-z0-9/-]*$/i.test(path) ? path : "/"),
            "Cache-Control": "no-store",
          });
          res.end();
        });
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
});
