// Every example in examples/, run against the package as npm packs it from this checkout. Each one is built or opened in a browser, which must show the living
// animal. Pages are served from memory, so no port is opened and nothing is asked of the network. `pnpm test:usage`, or `node scripts/check-usage.ts vue` for one.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { acquireBrowserLock, SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";
import { chromium, type Page } from "@playwright/test";
import { build as esbuild } from "esbuild";
import { loadConfigFromFile, type PluginOption, build as viteBuild } from "vite";

const root = resolve(import.meta.dirname, "..");
const usage = join(root, ".usage");
const examples = join(usage, "examples");
const NAME = "@johnmorrisdotca/ikimono-animals";
const installed = join(usage, "node_modules", NAME);
const only = process.argv.slice(2);
const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
};
const must = (ok: unknown, say: string): void => {
  if (!ok) throw new Error(say);
};

// The package, packed from this checkout and unpacked beside a copy of the examples.
rmSync(usage, { recursive: true, force: true });
mkdirSync(installed, { recursive: true });
const [packed] = JSON.parse(
  execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", usage], { cwd: root, encoding: "utf8" }),
) as { filename: string }[];
execFileSync("tar", ["-xzf", join(usage, packed.filename), "-C", installed, "--strip-components=1"]);
writeFileSync(join(usage, "package.json"), '{"private":true,"type":"module"}');
cpSync(join(root, "examples"), examples, { recursive: true });

await acquireBrowserLock();
const browser = await chromium.launch({ args: [...SOFTWARE_GL_ARGS], executablePath: process.env.CHROMIUM });

/** Answers every address of a page: `find` gives the file, and anything else is an error of the example. */
async function shown(url: string, find: (address: URL) => string | undefined, check: (page: Page) => Promise<unknown>): Promise<void> {
  const context = await browser.newContext({ viewport: { width: 640, height: 480 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.route("**/*", (route) => {
    const address = new URL(route.request().url());
    const file = find(address);
    if (file && existsSync(file))
      return route.fulfill({
        body: readFileSync(file),
        contentType: TYPES[extname(file)],
        headers: { "access-control-allow-origin": "*" },
      });
    if (!address.pathname.endsWith("favicon.ico")) errors.push(`no file for ${address}`);
    return route.fulfill({ status: 404, body: "" });
  });
  await page.addInitScript(complain);
  try {
    await page.goto(url);
    await check(page).catch((error: Error) => errors.push(error.message));
  } finally {
    await context.close();
  }
  must(!errors.length, errors.join("\n"));
}
/** Tells the console why an animal is not there, so that the check can say it. */
const complain = (): void =>
  addEventListener("ikimono-error", (event) => console.error((event as CustomEvent<{ message: string }>).detail.message), true);
const living = (page: Page): Promise<unknown> => page.locator('ikimono-animal[data-view="3d"]').waitFor({ timeout: 60_000 });
const APP = "https://app.test";
/** A built example, with a copy of the package's pictures in its public folder. */
const app = (out: string, check = living): Promise<void> =>
  shown(
    `${APP}/`,
    ({ pathname }) =>
      pathname.startsWith("/animals/")
        ? join(installed, "dist/assets", pathname.slice(9))
        : join(out, pathname === "/" ? "index.html" : pathname),
    check,
  );
async function withVite(name: string, plugins: PluginOption[] = [], check = living): Promise<void> {
  const out = join(usage, "out", name);
  await viteBuild({
    configFile: false,
    root: join(examples, name),
    plugins,
    logLevel: "error",
    build: { outDir: out, emptyOutDir: true, target: "esnext", chunkSizeWarningLimit: 2000 },
  });
  await app(out, check);
}

const ways: Record<string, () => Promise<void> | void> = {
  node() {
    const said = execFileSync(process.execPath, [join(examples, "node/index.mjs")], { encoding: "utf8" });
    must(said.includes("Great white shark") && said.includes("penguin"), `the example said ${said}`);
  },
  typescript() {
    const config = {
      compilerOptions: {
        target: "es2023",
        module: "nodenext",
        lib: ["es2023", "dom", "dom.iterable"],
        strict: true,
        noEmit: true,
        types: [],
        skipLibCheck: false,
      },
      files: ["main.ts"],
    };
    writeFileSync(join(examples, "typescript/tsconfig.json"), JSON.stringify(config));
    execFileSync(process.execPath, [join(root, "node_modules/typescript/bin/tsc"), "-p", join(examples, "typescript")], {
      stdio: "inherit",
    });
  },
  async "cdn-jsdelivr.html"() {
    const cdn = (pathname: string): string | undefined => {
      const [, name, path] = /^\/npm\/((?:@[^/]+\/)?[^/@]+)@[^/]+\/(.+)$/.exec(pathname) ?? [];
      if (name === NAME) return join(installed, path);
      if (name === "three") return join(root, "node_modules/three", path);
      return name === "@johnmorrisdotca/tane" ? join(root, "node_modules", name, path) : undefined;
    };
    await shown(
      "https://page.test/",
      ({ hostname, pathname }) => (hostname === "page.test" ? join(examples, "cdn-jsdelivr.html") : cdn(pathname)),
      living,
    );
  },
  async "iframe.html"() {
    const site = "/ikimono-animals/";
    const file = ({ hostname, pathname }: URL): string =>
      hostname === "page.test" ? join(examples, "iframe.html") : join(root, "site", pathname.slice(site.length));
    await shown("https://page.test/", file, (page) =>
      page.frameLocator("iframe").locator('ikimono-animal[data-view="3d"]').waitFor({ timeout: 60_000 }),
    );
  },
  three: () =>
    withVite("three", [], async (page) => {
      // the middle of the picture is no longer one colour once something swims there
      await page.waitForFunction(
        () => {
          const canvas = document.querySelector("canvas")!;
          const copy = Object.assign(document.createElement("canvas"), { width: 60, height: 45 }).getContext("2d")!;
          copy.drawImage(canvas, 0, 0, 60, 45);
          const { data } = copy.getImageData(0, 0, 60, 45);
          return new Set(Array.from({ length: 2700 }, (_, i) => data[i * 4])).size > 12;
        },
        undefined,
        { timeout: 60_000, polling: "raf" },
      );
    }),
  vite: () => withVite("vite"),
  react: () => withVite("react"),
  svelte: async () => withVite("svelte", [(await import("@sveltejs/vite-plugin-svelte")).svelte()]),
  async vue() {
    const folder = join(examples, "vue");
    const loaded = await loadConfigFromFile({ command: "build", mode: "production" }, join(folder, "vite.config.ts"), folder);
    await withVite("vue", loaded?.config.plugins);
  },
  async webpack() {
    const { default: webpack } = await import("webpack");
    const folder = join(examples, "webpack");
    const out = join(usage, "out/webpack");
    const { default: config } = await import(join(folder, "webpack.config.mjs"));
    await new Promise<void>((done, fail) => {
      webpack({ ...config, context: folder, output: { ...config.output, path: out } }, (error, stats) => {
        if (error || stats?.hasErrors()) fail(error ?? new Error(stats?.toString({ colors: false, errors: true })));
        else done();
      });
    });
    writeFileSync(join(out, "index.html"), '<!doctype html><html lang="en"><body><script src="main.js"></script></body></html>');
    await app(out);
  },
  async angular() {
    const folder = join(examples, "angular");
    const out = join(usage, "out/angular");
    const tsconfig = join(folder, "tsconfig.json");
    writeFileSync(
      tsconfig,
      JSON.stringify({
        compilerOptions: { target: "ES2022", module: "esnext", experimentalDecorators: true, useDefineForClassFields: false },
      }),
    );
    await esbuild({
      entryPoints: [join(folder, "main.ts")],
      outdir: out,
      bundle: true,
      splitting: true,
      format: "esm",
      tsconfig,
      logLevel: "error",
      minify: true,
    });
    cpSync(join(folder, "index.html"), join(out, "index.html"));
    await app(out);
  },
};

const failures: string[] = [];
for (const name of readdirSync(join(root, "examples")))
  if (!(name in ways)) failures.push(`examples/${name} is not run by scripts/check-usage.ts`);
for (const [name, run] of Object.entries(ways)) {
  if (only.length && !only.includes(name)) continue;
  const started = Date.now();
  try {
    await run();
    console.log(`ok   ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    console.log(`FAIL ${name}`);
  }
}
await browser.close();
if (failures.length) {
  console.error(`\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("usage ok");
