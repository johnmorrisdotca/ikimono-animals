import * as THREE from "three";
import { beforeAll, describe, expect, test } from "vitest";
import { ANIMALS } from "../src/index.ts";
import { FLYERS, Flyers, type How, PETS, Pet, SPECIES, setNight, Tank } from "../src/three.ts";
import { useFiles } from "./files.ts";

beforeAll(useFiles);
/** Fast animals take their turns outside the swimming space, but come back. */
const WIDE = new THREE.Vector3(14, 4, 14);
const swim = async (id: string, seconds = 5, seed = "a") => {
  const t = await Tank.open({ animals: { [id]: 3 }, seed });
  for (let i = 0; i < seconds * 30; i++) t.update(1 / 30);
  return t;
};
const places = (t: Tank) => t.shoals.flatMap((s) => s.fish.flatMap((f) => f.p.toArray()));

test("the list and the 3D animals are the same animals", () => {
  expect(ANIMALS.map((a) => a.id).sort()).toEqual([...Object.keys(SPECIES), ...PETS.map((p) => p.id), ...FLYERS.map((f) => f.id)].sort());
});

describe("every animal loads, moves and stays in its water", () => {
  test.each(Object.keys(SPECIES))("%s", async (id) => {
    const t = await swim(id);
    const b = new THREE.Box3(t.world.min.clone().sub(WIDE), t.world.max.clone().add(WIDE));
    expect(t.shoals[0].mesh.isObject3D).toBe(true);
    for (const f of t.shoals[0].fish) {
      expect(f.p.toArray().every(Number.isFinite)).toBe(true);
      expect(f.v.toArray().every(Number.isFinite)).toBe(true);
      expect(b.containsPoint(f.p)).toBe(true);
    }
    t.dispose();
  });
});

describe("every animal lives through a fright, a meal and a night under an open surface", () => {
  test.each(Object.keys(SPECIES))("%s", async (id) => {
    const t = await Tank.open({ animals: { [id]: 3 }, seed: "b", surface: 6, floor: (x) => Math.sin(x) * 0.2 });
    const [shoal] = t.shoals;
    const live = (seconds: number) => {
      for (let i = 0; i < seconds * 30; i++) t.update(1 / 30);
    };
    live(1);
    for (let i = 0; i < shoal.fish.length; i++) shoal.poke(i, new THREE.Vector3(0, 2, 8));
    live(4);
    t.feed(shoal.fish[0].p.clone().add(new THREE.Vector3(0.5, 0, 0)));
    t.world.rest = 1;
    live(12);
    for (const f of shoal.fish) expect(f.p.toArray().every(Number.isFinite)).toBe(true);
    t.dispose();
  });
});

test("the same seed swims the same way, another seed another way", async () => {
  const a = places(await swim("clownfish"));
  const b = places(await swim("clownfish"));
  const c = places(await swim("clownfish", 5, "b"));
  expect(b).toEqual(a);
  expect(c).not.toEqual(a);
});

test("a touch finds the animal and startles it, and empty water has none", async () => {
  const t = await swim("bluetang");
  const f = t.shoals[0].fish[0];
  const from = f.p.clone().add(new THREE.Vector3(0, 0, 9));
  const at = new THREE.Ray(from, f.p.clone().sub(from).normalize());
  expect(t.touch(at)?.id).toBe("bluetang");
  expect(t.shoals[0].fish.some((x) => x.mood !== "")).toBe(true);
  expect(t.touch(new THREE.Ray(new THREE.Vector3(0, 900, 0), new THREE.Vector3(0, 1, 0)))).toBeNull();
});

test("food is eaten", async () => {
  const t = await swim("goldfish");
  t.feed(t.shoals[0].fish[0].p);
  expect(t.world.food).toHaveLength(1);
  for (let i = 0; i < 900 && t.world.food.length; i++) t.update(1 / 30);
  expect(t.world.food).toHaveLength(0);
});

test("an unknown animal is refused by name", async () => {
  await expect(Tank.open({ animals: { unicorn: 1 } })).rejects.toThrow("unicorn");
  await expect(Tank.open({ animals: { constructor: 1 } })).rejects.toThrow("constructor");
});

test("animals swim around what stands in the water, and rest at night", async () => {
  const rock = new THREE.Mesh(new THREE.BoxGeometry(4, 7, 4));
  rock.position.y = 3.5;
  const t = await Tank.open({ animals: { clownfish: 8, reefcrab: 2 }, around: rock, unitsPerCm: 0.06 });
  const inside = () => t.shoals[0].fish.filter((f) => Math.abs(f.p.x) < 1.8 && Math.abs(f.p.z) < 1.8 && f.p.y < 6.8).length;
  let seen = 0;
  for (let i = 0; i < 600; i++) {
    t.update(1 / 30);
    seen += inside();
  }
  expect(seen).toBe(0);
  t.world.rest = 1;
  expect(t.shoals[0].sleepy).toBe(1);
  for (let i = 0; i < 60; i++) t.update(1 / 30);
  expect(inside()).toBe(0);
});

describe("every pet looks about, watches what it is given and is startled", () => {
  test.each(PETS.map((p) => p.id))("%s", async (id) => {
    const p = await Pet.open(id, { paws: true });
    const at = new THREE.Vector3();
    const turns: number[] = [];
    const width = new THREE.Box3().setFromObject(p.group).getSize(at).x;
    expect(width).toBeGreaterThan(0.8);
    expect(width).toBeLessThan(2.5);
    const turn = () => {
      let y = 0;
      p.group.traverse((o) => {
        if (Math.abs(o.rotation.y) > Math.abs(y) && Math.abs(o.rotation.y) < 0.6) y = o.rotation.y;
      });
      return y;
    };
    for (const x of [-3, 3]) {
      for (let i = 0; i < 120; i++) p.update(1 / 30, new THREE.Vector3(x, 0, 3));
      turns.push(turn());
    }
    expect(turns[1]).toBeGreaterThan(turns[0]);
    p.startle();
    for (let i = 0; i < 90; i++) p.update(1 / 30);
    p.group.traverse((o) => {
      expect(o.position.toArray().every(Number.isFinite)).toBe(true);
    });
    p.dispose();
    expect(p.group.parent).toBeNull();
  });
  test("an unknown pet is refused by name", async () => {
    await expect(Pet.open("dragon")).rejects.toThrow("dragon");
  });
});

describe("birds and insects", () => {
  const at = (f: Flyers) => {
    const m = new THREE.Matrix4();
    const out: number[] = [];
    f.group.traverse((o) => {
      const x = o as THREE.InstancedMesh;
      if (x.isInstancedMesh)
        for (let i = 0; i < x.count; i++) {
          x.getMatrixAt(i, m);
          out.push(...m.elements);
        }
      else out.push(...o.position.toArray());
    });
    return out;
  };
  test.each(FLYERS.map((f) => f.id))("%s moves, and the same seed moves the same way", (id) => {
    const [a, b, c] = ["a", "a", "b"].map((seed) => new Flyers(id, { seed, n: 4 }));
    const from = at(a);
    for (const f of [a, b, c]) for (let i = 0; i < 90; i++) f.update(1 / 30, -5);
    expect(at(a).every(Number.isFinite)).toBe(true);
    expect(at(b)).toEqual(at(a));
    if (id !== "midges") {
      expect(at(a)).not.toEqual(from);
      expect(at(c)).not.toEqual(at(a));
    }
    a.startle();
    a.update(0.1);
    a.dispose();
    expect(a.group.parent).toBeNull();
  });
  test.each(["soar", "pass", "flit", "stand", "float", "perch"] as How[])("a bird can %s", (how) => {
    const f = new Flyers("gull", { n: 5, how, vee: true, spots: how === "perch" ? [[1, 2, 3, 0]] : undefined, ground: () => 2 });
    for (let i = 0; i < 200; i++) f.update(1 / 10);
    const p = at(f);
    expect(p.every(Number.isFinite)).toBe(true);
    if (how === "stand") expect(p[3 + 13]).toBeCloseTo(2);
    if (how === "perch") expect(p.slice(15, 18)).toEqual([1, 2, 3]);
  });
  test("butterflies stay away at night", () => {
    const f = new Flyers("morpho");
    setNight(1);
    for (let i = 0; i < 300; i++) f.update(1 / 10);
    expect(f.group.children[0].visible).toBe(false);
    setNight(0);
  });
  test("an unknown bird is refused by name", () => {
    expect(() => new Flyers("phoenix")).toThrow("phoenix");
  });
});

test("only the animals named here are drawn at more than one and a half times the longest on record", () => {
  const big = ANIMALS.filter((a) => a.facts.longest && SPECIES[a.id] && SPECIES[a.id].cm > a.facts.longest.value * 1.5).map((a) => a.id);
  expect(big.sort()).toEqual([...WHOLE, ...LARGE].sort());
});
/** The figure on record leaves out part of what is drawn: legs, a tail, arms, or that it is a whole shoal. */
const WHOLE = ["shorecrab", "sallycrab", "decoratorcrab", "peppermintshrimp", "motoro", "baitball"];
/** Drawn too large. This list may only get shorter. */
const LARGE = ["combjelly", "goldenjelly", "mbunagold", "turbansnail", "eelpout"];
