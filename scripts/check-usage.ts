// Runs the example of the README and the demo against the package as npm packs it: bundled by Vite, opened in a browser, which must draw the animals. `pnpm test:usage` builds first.
import { execFileSync } from "node:child_process";
import { cpSync, createReadStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";
import { chromium } from "@playwright/test";
import { build } from "vite";

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const pkg = JSON.parse(readFileSync(at("package.json"), "utf8")) as { name: string };
const installed = at(`.usage/node_modules/${pkg.name}`);
const port = Number(process.env.PORT ?? 8503);
rmSync(at(".usage"), { recursive: true, force: true });
mkdirSync(installed, { recursive: true });
const [packed] = JSON.parse(
  execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", at(".usage")], { cwd: at(""), encoding: "utf8" }),
) as { filename: string }[];
execFileSync("tar", ["-xzf", at(`.usage/${packed.filename}`), "-C", installed, "--strip-components=1"]);
writeFileSync(at(".usage/package.json"), '{"private":true,"type":"module"}');
cpSync(at("examples/vite"), at(".usage/vite"), { recursive: true });
await build({
  configFile: false,
  root: at(".usage/vite"),
  base: "./",
  logLevel: "error",
  build: { outDir: at(".usage/out"), assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
// the pictures go where the bundled code looks for them
cpSync(`${installed}/dist/assets`, at(".usage/out/assets"), { recursive: true });
const type: Record<string, string> = { html: "text/html", js: "text/javascript", webp: "image/webp", json: "application/json" };
const server = createServer((q, r) => {
  const f = at(`.usage/out${new URL(q.url ?? "/", "http://x").pathname.replace(/\/$/, "/index.html")}`);
  if (!existsSync(f)) {
    r.writeHead(404).end();
    return;
  }
  r.writeHead(200, { "content-type": type[f.split(".").pop() ?? ""] ?? "application/octet-stream" });
  createReadStream(f).pipe(r);
}).listen(port, "127.0.0.1");
const browser = await chromium.launch({ args: [...SOFTWARE_GL_ARGS], executablePath: process.env.CHROMIUM || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 520, height: 400 } });
  const wrong: string[] = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().endsWith("favicon.ico")) wrong.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => performance.getEntriesByType("resource").some((e) => e.name.endsWith("clownfish.webp")), null, {
    timeout: 30_000,
  });
  await page.waitForTimeout(1500);
  const shot = await page.screenshot({ path: at(".usage/vite.png") });
  if (wrong.length) throw new Error(wrong.join("\n"));
  if (shot.length < 9000) throw new Error("The page stayed empty");
  console.log("ok   the README example, bundled by Vite, draws its animals");
} finally {
  await browser.close();
  server.close();
}
