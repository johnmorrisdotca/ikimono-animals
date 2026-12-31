// Packs the package the way it is published, installs it into an empty project and uses it there. `pnpm build` comes first.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ANIMALS } from "../src/index.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), "ikimono-"));
const project = join(scratch, "project");
const shell = process.platform === "win32";
const run = (command: string, args: string[], cwd: string) =>
  execFileSync(command, args, { cwd, encoding: "utf8", shell: shell && command === "npm", stdio: ["ignore", "pipe", "inherit"] });
const need = (ok: unknown, say: string) => {
  if (!ok) throw new Error(say);
};
try {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    name: string;
    files: string[];
    exports: Record<string, string | Record<string, string>>;
    devDependencies: Record<string, string>;
  };
  const [packed] = JSON.parse(run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", scratch], root)) as {
    filename: string;
    size: number;
    files: { path: string }[];
  }[];
  const inside = new Set(packed.files.map((f) => f.path));
  const strays = [...inside].filter(
    (f) =>
      !/^(dist\/|LICENSES\/|(README|NOTICE|CREDITS|CHANGELOG)\.md$|LICENSE$|package\.json$)/.test(f) ||
      /\.(?:test|map)\.|(?<!\.d)\.ts$/.test(f),
  );
  need(!strays.length, `The package holds what should not ship: ${strays.slice(0, 9).join(", ")}`);
  for (const e of Object.values(pkg.exports).flatMap((x) => (typeof x === "string" ? [x] : Object.values(x))))
    if (!e.includes("*")) need(inside.has(e.slice(2)), `package.json points at ${e}, which is not in the package`);
  for (const f of pkg.files)
    need(
      [...inside].some((x) => x === f || x.startsWith(`${f}/`)),
      `package.json's files names ${f}, which is not in the package`,
    );
  for (const a of ANIMALS) need(inside.has(`dist/assets/fish/${a.id}.webp`), `There is no picture of ${a.id}`);
  mkdirSync(project);
  writeFileSync(join(project, "package.json"), '{"name":"scratch","private":true,"type":"module"}');
  run(
    "npm",
    ["install", "--no-audit", "--no-fund", "--silent", join(scratch, packed.filename), `three@${pkg.devDependencies.three}`],
    project,
  );
  writeFileSync(
    join(project, "use.js"),
    `import { animal, ANIMALS } from ${JSON.stringify(pkg.name)};
import { FLYERS, Flyers, PETS, Pet, SPECIES, Tank, assetUrl } from ${JSON.stringify(`${pkg.name}/three`)};
import list from ${JSON.stringify(`${pkg.name}/animals.json`)} with { type: 'json' };
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const want = ${ANIMALS.length};
if (ANIMALS.length !== want || list.length !== want || Object.keys(SPECIES).length + PETS.length + FLYERS.length !== want) throw new Error('the list of animals');
if (animal('greatwhite').latin !== 'Carcharodon carcharias' || typeof Tank.open !== 'function' || typeof Pet.open !== 'function' || typeof Flyers !== 'function') throw new Error('the entries');
if (!existsSync(fileURLToPath(assetUrl('fish/clownfish.webp')))) throw new Error('the pictures are not beside the code');
`,
  );
  run(process.execPath, ["use.js"], project);
  console.log(`ok   ${packed.filename}: ${packed.files.length} files, ${(packed.size / 1048576).toFixed(1)} MB, installs and works`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
