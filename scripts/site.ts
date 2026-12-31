// Builds the demo for GitHub Pages into ./site: the page inside the family's header, tabs and footer, the embed page, and the guides.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildDocsSite } from "@johnmorrisdotca/kazoku-ui/docs-site";
import { buildFamilyParts, copyFamilyCss } from "@johnmorrisdotca/kazoku-ui/family-style";
import {
  FAMILY_SCRIPT,
  familyFooter,
  familyHead,
  familyHeader,
  familyMore,
  familyTabPages,
  familyUnreviewed,
  withFamilyTabs,
} from "@johnmorrisdotca/kazoku-ui/family-template";
import { pageCreditsHtml } from "@johnmorrisdotca/kazoku-ui/page-frame";
import { build } from "esbuild";
import { publishThumbnails, thumbnailHead } from "./family-thumbnail.mjs";
import { MOST } from "../demo/code.ts";
import { CREDITS, REPO, TEXTS, WORDS } from "../demo/words.ts";
import { ANIMALS } from "../dist/index.js";

const ID = "ikimono-animals";
const root = resolve(import.meta.dirname, "..");
const at = (...parts: string[]): string => join(root, ...parts);
const read = (path: string): string => readFileSync(at(path), "utf8");
const pkg = JSON.parse(read("package.json"));
const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

rmSync(at("site"), { recursive: true, force: true });
mkdirSync(at("site"), { recursive: true });
for (const file of ["demo.css", "embed.css", "favicon.svg"]) cpSync(at("demo", file), at("site", file));
cpSync(at("assets"), at("site/assets"), { recursive: true });
publishThumbnails(root, at("site"));

const cards = ANIMALS.map(
  (one) =>
    `<button type="button" data-value="${one.id}" aria-pressed="false"><span class="thumb"><img src="assets/fish/${one.id}.webp" alt="" loading="lazy" decoding="async" /></span><span class="card-name">${escaped(one.name.en)}</span></button>`,
).join("");
const more = familyMore({ id: ID });

const head = familyHead({ id: ID, title: `${TEXTS.en.name}: ${TEXTS.en.what}`, description: TEXTS.en.description });
const page = withFamilyTabs(
  read("demo/index.html").replace("<!--tab:use-->", () => `<!--tab:more-->\n${more}\n<!--tab:use-->`),
  {
    id: ID,
    own: [{ id: "sources", en: WORDS.en.sourcesTab, ja: WORDS.ja.sourcesTab }],
    docs: "docs/index.html",
    paths: true,
  },
)
  .replace("<!--family:head-->", () => `${head}\n    ${thumbnailHead(pkg)}`)
  .replace("<!--family:header-->", () =>
    familyHeader({ id: ID, links: [{ href: "docs/", say: "guides", group: "resources" }], current: "index.html" }),
  )
  .replace("<!--frame:credits-->", () => pageCreditsHtml(CREDITS, { href: `${REPO}/blob/main/NOTICE.md` }))
  .replace("<!--family:unreviewed-->", () => familyUnreviewed({ id: ID }))
  .replace("<!--family:footer-->", () => familyFooter({ id: ID, credits: CREDITS.en, creditsJa: CREDITS.ja }))
  .replace("<!--family:script-->", () => `<script>${FAMILY_SCRIPT}</script>`)
  .replace("{{CARDS}}", () => cards)
  .replace("{{MOST}}", String(MOST))
  .replaceAll("{{REPO}}", REPO);
writeFileSync(at("site/index.html"), page);
const publish = (path: string, html: string): void => {
  mkdirSync(at("site", path), { recursive: true });
  writeFileSync(at("site", path, "index.html"), html);
};
for (const { path, html } of familyTabPages(page)) publish(path, html);
for (const one of ANIMALS) {
  const own = page
    .replace('<base href="./" />', '<base href="../" />')
    .replace("<title>", () => `<title>${escaped(one.name.en)} · `)
    .replace(/<meta property="og:title" content="/, (start) => `${start}${escaped(one.name.en)} · `);
  publish(one.id, own);
}
writeFileSync(
  at("site/embed.html"),
  read("demo/embed.html").replace("<!--frame:credits-->", () => pageCreditsHtml(CREDITS, { embed: true, href: REPO })),
);

await build({
  entryPoints: [at("demo/demo.ts"), at("demo/embed.ts")],
  bundle: true,
  splitting: true,
  format: "esm",
  minify: true,
  outdir: at("site"),
  define: { __VERSION__: JSON.stringify(pkg.version) },
  logLevel: "silent",
});
await buildFamilyParts(at("site"), root);
copyFamilyCss(at("site"));
await buildDocsSite({ root, out: at("site"), log: () => undefined });
console.log("site built");
