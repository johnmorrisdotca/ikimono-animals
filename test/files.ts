// Lets the animals load their pictures and meshes in Node: a picture becomes an empty texture, but only if its file is really there.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { vi } from "vitest";
import { setAssetBase } from "../src/three.ts";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
const HOST = "http://files.test/";
const file = (url: string) => {
  const path = `${ROOT}assets${new URL(url).pathname}`;
  if (!url.startsWith(HOST) || !existsSync(path)) throw new Error(`No such file: ${url}`);
  return path;
};
export const pictured = (id: string) => existsSync(`${ROOT}assets/fish/${id}.webp`);
export function useFiles() {
  setAssetBase(HOST);
  vi.stubGlobal("fetch", async (url: string) => new Response(readFileSync(file(String(url)))));
  vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockImplementation(async (url) => {
    file(url);
    return new THREE.Texture();
  });
}
