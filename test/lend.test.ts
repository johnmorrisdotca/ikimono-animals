import * as THREE from "three";
import { expect, test } from "vitest";
import "../src/three.ts";
import { json, lendFiles, lendWater, meshBytes, patch, scanGeometry, texture, warm, water, waterGlsl } from "../src/engine/index.ts";

// This file changes what all animals use, so it stands alone.
test("a scene can lend the animals its own water and loaders", async () => {
  const own = patch(new THREE.MeshStandardMaterial(), { key: "before" });
  expect(own.customProgramCacheKey()).toBe("before");
  expect(waterGlsl()).toContain("applyWater");
  const asked: string[] = [];
  const patched: string[] = [];
  lendWater({
    glsl: "my water",
    patch: (m, o) => {
      patched.push(o.key);
      return m;
    },
  });
  const mat = new THREE.MeshStandardMaterial();
  expect(patch(mat, { key: "mine" })).toBe(mat);
  expect(patched).toEqual(["mine"]);
  expect(waterGlsl()).toBe("my water");
  expect(water.uTime.value).toBe(0);
  const t = new THREE.Texture();
  const g = new THREE.BufferGeometry();
  const b = new ArrayBuffer(1);
  lendFiles({
    texture: async (p) => {
      asked.push(p);
      return t;
    },
    json: async <T>(p: string) => {
      asked.push(p);
      return {} as T;
    },
    meshBytes: async (p) => {
      asked.push(p);
      return b;
    },
    scanGeometry: async (p) => {
      asked.push(p);
      return g;
    },
  });
  expect(await texture("a.webp")).toBe(t);
  expect(await json("a.json")).toEqual({});
  expect(await meshBytes("m")).toBe(b);
  expect(await scanGeometry("s")).toBe(g);
  expect(asked).toEqual(["a.webp", "a.json", "m", "s"]);
  warm("queen");
  warm("orca");
  warm("nobody");
  await Promise.resolve();
  expect(asked).toContain("fish/queen.webp");
  expect(asked.some((p) => p.includes("orca"))).toBe(false);
});
