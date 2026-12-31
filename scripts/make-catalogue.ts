// Writes src/catalogue.data.ts from the animals themselves and from data/*.json. `--check` only says whether it is up to date.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import "../src/animals/index.ts";
import { SPECIES_LIST } from "../src/engine/species.ts";
import { FLYERS } from "../src/air/list.ts";
import { PETS } from "../src/pets/list.ts";
import type { Animal, Credit, Facts } from "../src/index.ts";

const read = <T>(name: string) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")) as T;
const groups = read<Record<string, string>>("groups");
const credits = read<Record<string, Credit[]>>("credits");
/** Facts belong to a kind of animal, so they are listed by Latin name. */
const facts = read<Record<string, { ja?: { value: string; source: string } } & Facts>>("facts");
const own = read<Record<string, { value: string; source: string }>>("names");
const list: Animal[] = [...SPECIES_LIST, ...[...PETS, ...FLYERS].map((p) => ({ ...p, water: "none" as const }))].map((s) => {
  const { ja: kind, ...f } = facts[s.latin] ?? {};
  const ja = own[s.id] ?? kind;
  if (!groups[s.group]) throw new Error(`data/groups.json has no Japanese for "${s.group}"`);
  return {
    id: s.id,
    name: { en: s.name, ...(ja && { ja: ja.value }) },
    ...(ja && { nameSource: ja.source }),
    latin: s.latin,
    group: { en: s.group, ja: groups[s.group] },
    water: s.id === "gardensnail" ? ("none" as const) : s.water,
    ...("part" in s && { part: s.part }),
    facts: f,
    credits: credits[s.id] ?? [],
  };
});
const text = `// Made by scripts/make-catalogue.ts. Change data/*.json or the animal, then run \`pnpm catalogue\`.\nimport type { Animal } from './index.ts';\n\nexport const CATALOGUE: readonly Animal[] = [\n${list.map((a) => `  ${JSON.stringify(a)},`).join("\n")}\n];\n`;
const file = new URL("../src/catalogue.data.ts", import.meta.url);
if (process.argv.includes("--check")) {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) {
    console.error("src/catalogue.data.ts is out of date. Run `pnpm catalogue`.");
    process.exit(1);
  }
} else {
  writeFileSync(file, text);
  console.log(
    `${list.length} animals, ${list.filter((a) => a.name.ja).length} with a Japanese name, ${list.filter((a) => a.facts.longest).length} with a length`,
  );
}
