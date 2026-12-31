import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { say } from "../demo/words.ts";
import { ANIMALS, animal, search } from "../src/index.ts";
import { pictured, ROOT } from "./files.ts";

test("ids are plain and used once", () => {
  expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(ANIMALS.length);
  for (const a of ANIMALS) expect(a.id).toMatch(/^[a-z0-9_]+$/);
});
test("every animal has an English name, a Latin name and a group in both languages", () => {
  for (const a of ANIMALS) {
    expect(a.name.en, a.id).toMatch(/\S/);
    expect(a.latin, a.id).toMatch(/^[A-Z][a-z]+/);
    expect(a.group.en).toMatch(/\S/);
    expect(a.group.ja, a.group.en).toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
  }
});
test("a Japanese name is Japanese and names its page", () => {
  for (const a of ANIMALS)
    if (a.name.ja) {
      expect(a.name.ja, a.id).toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
      expect(a.nameSource, a.id).toMatch(/^https:\/\//);
    }
});
test("every fact names the page it came from", () => {
  for (const a of ANIMALS)
    for (const [k, f] of Object.entries(a.facts)) {
      expect(f.source, `${a.id} ${k}`).toMatch(/^https:\/\//);
      if (k === "longest") expect(f.value).toBeGreaterThan(0);
      if (Array.isArray(f.value)) {
        expect(f.value).toHaveLength(2);
        expect(f.value[0], `${a.id} ${k}`).toBeLessThanOrEqual(f.value[1] as number);
      }
    }
});
test("every credit has an open licence and a page", () => {
  for (const a of ANIMALS)
    for (const c of a.credits) {
      expect(["CC0-1.0", "CC-BY-4.0"]).toContain(c.licence);
      expect(c.url).toMatch(/^https:\/\//);
      if (c.licence === "CC-BY-4.0") expect(c.by, a.id).toMatch(/\S/);
    }
});
test("every animal has a picture for a list", () => {
  expect(ANIMALS.filter((a) => !pictured(a.id)).map((a) => a.id)).toEqual([]);
});
test("search reads English, Japanese, Latin and hiragana", () => {
  expect(search("clown").map((a) => a.id)).toContain("clownfish");
  expect(search("carcharodon")[0].id).toBe("greatwhite");
  expect(search("べた").map((a) => a.id)).toContain("bettared");
  expect(search("錦鯉").length).toBeGreaterThan(0);
  expect(search("")).toHaveLength(ANIMALS.length);
  expect(search("no such thing")).toEqual([]);
});
test("one animal by its id", () => {
  expect(animal("manta")?.latin).toMatch(/^Mobula/);
  expect(animal("toString")).toBeUndefined();
});
test("the demo has its words in both languages", () => {
  expect(say("ja", "count", { n: 3 })).toBe("3種類");
  expect(say("en", "count", { n: 3 })).toBe("3 animals");
});
test("the core needs neither three.js nor a browser", () => {
  const seen = execFileSync(
    process.execPath,
    ["--input-type=module", "-e", `const m = await import(${JSON.stringify(`file://${ROOT}src/index.ts`)}); console.log(m.ANIMALS.length)`],
    { encoding: "utf8" },
  );
  expect(Number(seen)).toBe(ANIMALS.length);
  for (const f of ["index.ts", "catalogue.data.ts"]) expect(readFileSync(`${ROOT}src/${f}`, "utf8")).not.toMatch(/from ['"]three/);
});
test("nothing private is in the text files", () => {
  const texts = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      ["node_modules", "dist", "site", ".git", "assets", "coverage", "pnpm-lock.yaml", "test-results", "playwright-report"].includes(e.name)
        ? []
        : e.isDirectory()
          ? texts(`${dir}/${e.name}`)
          : [`${dir}/${e.name}`],
    );
  const bad = texts(ROOT.replace(/\/$/, ""))
    .filter((f) => /\.(ts|mjs|json|md|ya?ml|html|css|svg|txt)$/.test(f))
    .filter((f) =>
      /\/(?:home|Users)\/[a-z]+\/|[\w.]+@(?:gmail|icloud|outlook)\.|\b(?:sk|ghp|npm)_[A-Za-z0-9]{20,}/.test(readFileSync(f, "utf8")),
    );
  expect(bad).toEqual([]);
});

test("no picture carries a hidden record of the program that saved it", () => {
  const pictures = readdirSync(`${ROOT}assets`, { recursive: true, encoding: "utf8" }).filter((f) => /\.(webp|jpe?g|png)$/.test(f));
  expect(pictures.length).toBeGreaterThan(150);
  expect(pictures.filter((f) => /C2PA|xmpmeta|Exif\0/.test(readFileSync(`${ROOT}assets/${f}`, "latin1")))).toEqual([]);
});
