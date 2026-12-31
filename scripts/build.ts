// Makes dist: the compiled code, the pictures and meshes, and the list of animals as JSON.
import { execFileSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
rmSync(at("dist"), { recursive: true, force: true });
execFileSync(process.execPath, [at("node_modules/typescript/bin/tsc"), "-p", at("tsconfig.json")], { stdio: "inherit" });
cpSync(at("assets"), at("dist/assets"), { recursive: true });
const { ANIMALS } = await import("../src/index.ts");
writeFileSync(at("dist/animals.json"), JSON.stringify(ANIMALS));
