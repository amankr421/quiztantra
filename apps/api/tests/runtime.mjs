import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
export async function runtime(entry, options = {}) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    target: "es2022",
    write: false,
    external: ["cloudflare:*", "node:*"],
  });
  return new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: result.outputFiles[0].text,
      compatibilityDate: "2026-10-01",
      compatibilityFlags: ["nodejs_compat"],
      durableObjects: {
        SOLO: { className: "Solo", useSQLite: true },
        GAMES: { className: "GameRoom", useSQLite: true },
        ROOMS: { className: "ExamRoom", useSQLite: true },
        HASHER: { className: "Hasher", useSQLite: true },
      },
      ...options,
    }),
  );
}
