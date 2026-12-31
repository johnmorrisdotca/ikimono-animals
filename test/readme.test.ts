import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { lintReadme, readInputs } from "../scripts/readme-lint.mjs";
import { ANIMALS } from "../src/index.ts";

test("the README's table has every group with the number of animals in it", () => {
  const rows = [...readFileSync("README.md", "utf8").matchAll(/^\| ([^|/]+) \/ ([^|]+) \| (\d+) \|/gm)].map(([, en, ja, n]) => [
    en,
    ja,
    Number(n),
  ]);
  const groups = [...new Map(ANIMALS.map((one) => [one.group.en, one.group.ja]))];
  expect(rows).toEqual(groups.map(([en, ja]) => [en, ja, ANIMALS.filter((one) => one.group.en === en).length]));
});
test("the README keeps the family's standard", () => {
  // The headings are "English / 日本語"; the standard's section names are matched on the English half.
  const inputs = readInputs(".");
  // The family's list is Kazoku UI's own, with small pictures from its site. `kazoku-family-readme --check` looks after it.
  const own = inputs.readme.replace(/<img[^>]+\/kazoku-ui\/[^>]+>|!\[[^\]]*\]\([^)]+\/kazoku-ui\/[^)]+\)/g, "");
  const readme = own.replace(/^(#{2,6} .+?) \/ [^\n]*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}][^\n]*$/gmu, "$1");
  expect(lintReadme({ ...inputs, readme })).toEqual([]);
});
test("the README is short enough to read", () => {
  expect(readFileSync("README.md", "utf8").length).toBeLessThan(45_000);
});
