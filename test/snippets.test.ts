import { expect, test } from "vitest";
import { snippet } from "../demo/snippets.ts";

test("a pet gets the code for a pet", () => {
  const s = snippet("module", "cat", 480, "en");
  expect(s).toContain("await Pet.open('cat')");
  expect(s).not.toMatch(/Tank|tank\.(update|group)/);
});
test("a bird gets the code for a bird", () => {
  const s = snippet("module", "gull", 480, "en");
  expect(s).toContain("new Flyers('gull')");
  expect(s).not.toMatch(/Tank|tank\.(update|group)/);
});
test("every tab has code for the chosen animal", () => {
  for (const kind of ["module", "react", "vue", "svelte", "angular", "iframe"])
    expect(snippet(kind, "manta", 480, "ja"), kind).toContain("manta");
  expect(snippet("iframe", "manta", 480, "ja")).toMatch(/embed\.html\?animal=manta&lang=ja" width="480" height="360"/);
});
