import { expect, test } from "vitest";
import { embedCode, readChoice, sceneCode } from "../demo/code.ts";
import { WORDS } from "../demo/words.ts";
import { IkimonoAnimal, setAssetBase } from "../src/element.ts";

const shark = { id: "greatwhite", count: 3, background: "none" as const };

test("the address gives an animal, a number and a background, and nothing it should not", () => {
  const ids = ["clownfish", "greatwhite"];
  expect(readChoice("?animal=greatwhite&count=3&background=none", ids)).toEqual(shark);
  expect(readChoice("?animal=dragon&count=99&background=lava", ids)).toEqual({ id: "clownfish" });
});
test("every tab of the embed panel names the animal and what was chosen", () => {
  for (const kind of ["html", "module", "react", "vue", "angular", "svelte", "iframe"]) {
    const code = embedCode(kind, shark, 320, "0.1.0");
    expect(code, kind).toContain("greatwhite");
    expect(code, kind).toMatch(/count=("3"|\{3\}|3)/);
    expect(code, kind).toContain("none");
  }
  expect(embedCode("html", shark, 320, "0.1.0")).toContain("ikimono-animals@0/dist/element.js");
});
test("the lines beside the picture use the class that the animal needs", () => {
  expect(sceneCode(shark, "swims")).toContain("Tank.open({ animals: { greatwhite: 3 } })");
  expect(sceneCode({ id: "gull" }, "flies")).toContain('new Flyers("gull"');
  expect(sceneCode({ id: "cat" }, "looks")).toContain('Pet.open("cat")');
});
test("the page has the same words in both languages", () => {
  expect(Object.keys(WORDS.ja)).toEqual(Object.keys(WORDS.en));
  for (const text of Object.values(WORDS.ja)) expect(text).toMatch(/\S/);
});
test("the element can be imported where there is no browser", () => {
  expect(IkimonoAnimal.observedAttributes).toContain("animal");
  expect(() => setAssetBase("/animals/")).not.toThrow();
});
