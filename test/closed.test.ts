import * as THREE from "three";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Tank } from "../src/three.ts";
import { useFiles } from "./files.ts";

beforeAll(useFiles);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useFiles();
});
const shape = async (id: string) => {
  const t = await Tank.open({ animals: { [id]: 1 } });
  return t.shoals[0].mesh.geometry;
};
/** How often a line from the side meets the shape. None means that you can look straight through it. */
const hits = (g: THREE.BufferGeometry, x: number, y: number) => {
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  return new THREE.Raycaster(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1)).intersectObject(m).length;
};

test("a crab is closed at the sides, where its legs join", async () => {
  const g = await shape("reefcrab");
  for (const x of [-0.04, 0, 0.04, 0.08]) for (const y of [0.14, 0.17, 0.2, 0.23]) expect(hits(g, x, y), `at ${x} ${y}`).toBeGreaterThan(0);
});

test("the two shells of a turtle meet in a rim along the outline of its picture", async () => {
  // a round picture: solid inside a circle, clear outside
  const getImageData = (_x: number, _y: number, w: number, h: number) => ({
    data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => {
      const k = i >> 2;
      return Math.hypot((k % w) / w - 0.5, Math.floor(k / w) / h - 0.5) < 0.3 ? 255 : 0;
    }),
  });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({ drawImage: () => undefined, getImageData }) }) });
  const g = await shape("turtle");
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const rim = p.count - 56 * 56 * 2;
  expect(rim).toBeGreaterThan(400);
  for (let i = 56 * 56 * 2; i < p.count; i += 4) {
    expect(p.getY(i)).toBeGreaterThan(p.getY(i + 3));
    expect(p.getX(i)).toBe(p.getX(i + 3));
    expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0);
  }
});

test("every fish has a skin with a direction everywhere, so that no spot turns black", async () => {
  for (const id of ["greyreef", "queen", "neon"]) {
    const n = (await shape(id)).getAttribute("normal");
    for (let i = 0; i < n.count; i++) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeGreaterThan(0.5);
  }
});
