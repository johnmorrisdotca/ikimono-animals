import { createReadStream, cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const assets = fileURLToPath(new URL("assets", import.meta.url));
const TYPE: Record<string, string> = { webp: "image/webp", json: "application/json" };
/** Serves the pictures and meshes beside the page, and copies them there in a build. */
const pictures: Plugin = {
  name: "pictures",
  configureServer(s) {
    s.middlewares.use((q, r, next) => {
      const m = /\/assets\/((?:fish|packs)\/[\w./-]+)$/.exec(new URL(q.url ?? "/", "http://x").pathname);
      const f = m && !m[1].includes("..") ? `${assets}/${m[1]}` : "";
      if (!f || !existsSync(f)) {
        next();
        return;
      }
      r.setHeader("content-type", TYPE[f.split(".").pop() ?? ""] ?? "application/octet-stream");
      createReadStream(f).pipe(r);
    });
  },
  closeBundle() {
    cpSync(assets, fileURLToPath(new URL("site/assets", import.meta.url)), { recursive: true });
  },
};
// The tests take 8501 and the demo 8500, from this package's own block of ports, 8500 to 8524.
export default defineConfig({
  root: "demo",
  base: "./",
  publicDir: false,
  plugins: [pictures],
  server: { host: "127.0.0.1", port: Number(process.env.PORT ?? 8500), strictPort: true },
  build: {
    outDir: "../site",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: Object.fromEntries(["index", "embed"].map((p) => [p, fileURLToPath(new URL(`demo/${p}.html`, import.meta.url))])),
    },
  },
});
