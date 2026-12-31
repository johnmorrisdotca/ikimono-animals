// Writes CREDITS.md from data/credits.json. `--check` only says whether it is up to date.
import { readFileSync, writeFileSync } from "node:fs";
import { ANIMALS } from "../src/index.ts";

const LICENCE = {
  "CC-BY-4.0": "[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)",
  "CC0-1.0": "[CC0](https://creativecommons.org/publicdomain/zero/1.0/)",
};
const rows = ANIMALS.flatMap((a) =>
  a.credits.map(
    (c) =>
      `- ${a.name.en} (*${a.latin}*): ${c.by ?? "maker not named"}, ${LICENCE[c.licence]}, [source](${c.url})${c.note ? `. ${c.note[0].toUpperCase()}${c.note.slice(1)}` : ""}`,
  ),
);
const drawn = ANIMALS.filter((a) => !a.credits.length).map((a) => a.name.en);
const text = `# Credits

Thank you to everyone who shares pictures and scans freely.

Each photograph below was cut out, colour corrected and given depth. Each scan was made lighter and recoloured. A note says where one animal stands in for another.

${rows.join("\n")}

## Made by this package

These animals are shaped and coloured by the package's own code: ${drawn.join(", ")}.
`;
const file = new URL("../CREDITS.md", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== text) {
    console.error("CREDITS.md is out of date. Run `pnpm catalogue`.");
    process.exit(1);
  }
} else writeFileSync(file, text);
