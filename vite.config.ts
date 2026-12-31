// The page for checking the shape of an animal from six sides, for work on the package: `pnpm angles`. The published demo is built by scripts/site.ts.
import { createReadStream, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const assets = fileURLToPath(new URL("assets", import.meta.url));
const TYPE: Record<string, string> = { webp: "image/webp", json: "application/json" };
/** Serves the pictures and meshes beside the page. */
const pictures: Plugin = {
  name: "pictures",
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const found = /\/assets\/((?:fish|packs)\/[\w./-]+)$/.exec(new URL(request.url ?? "/", "http://x").pathname);
      const file = found && !found[1].includes("..") ? `${assets}/${found[1]}` : "";
      if (!file || !existsSync(file)) {
        next();
        return;
      }
      response.setHeader("content-type", TYPE[file.split(".").pop() ?? ""] ?? "application/octet-stream");
      createReadStream(file).pipe(response);
    });
  },
};
export default defineConfig({
  root: "tools",
  publicDir: false,
  plugins: [pictures],
  server: { host: "127.0.0.1", port: Number(process.env.PORT ?? 9654), strictPort: true, open: false },
});
