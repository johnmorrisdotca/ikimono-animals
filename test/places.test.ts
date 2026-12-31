// Some animals live another way where a scene gives them a river, a strong current, a mud bank or a hole in the ice.
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { holes } from "../src/animals/antarctic.ts";
import { strong } from "../src/animals/congo.ts";
import { banks } from "../src/animals/mangrove.ts";
import { rivers } from "../src/animals/salmon.ts";
import { Tank, water } from "../src/three.ts";
import { useFiles } from "./files.ts";

beforeAll(useFiles);
const live = (tank: Tank, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds * 30; i++) {
    tank.update(1 / 30);
    each?.();
  }
};

test("salmon in a river leap out of the water and fall back in", async () => {
  const tank = await Tank.open({ animals: { sockeye: 6 }, size: [14, 4, 6], unitsPerCm: 0.02 });
  rivers.add(tank.world);
  let highest = Number.NEGATIVE_INFINITY;
  live(tank, 45, () => {
    highest = Math.max(highest, ...tank.shoals[0].fish.map((f) => f.p.y));
  });
  expect(highest).toBeGreaterThan(water.uSurfaceY.value);
  expect(tank.shoals[0].fish.some((f) => f.p.y < water.uSurfaceY.value)).toBe(true);
});
test("fish in a strong current keep their place and their nose upstream", async () => {
  const tank = await Tank.open({ animals: { tigerfish: 4, elephantnose: 4 }, size: [14, 5, 6], unitsPerCm: 0.02 });
  strong.add(tank.world);
  live(tank, 20);
  tank.shoals[0].poke(0, new THREE.Vector3(0, 2, 8));
  live(tank, 10);
  const { min, max } = tank.world;
  for (const f of tank.shoals.flatMap((shoal) => shoal.fish)) {
    expect(f.p.x).toBeGreaterThan(min.x - 1);
    expect(f.p.x).toBeLessThan(max.x + 1);
    expect(Math.cos(f.yaw)).toBeGreaterThan(0.5);
  }
});
test("a Weddell seal comes up at its hole in the ice to breathe", async () => {
  const tank = await Tank.open({ animals: { weddell: 1 }, size: [20, 8, 10], unitsPerCm: 0.012 });
  holes.set(tank.world, { x: 0, z: 0, r: 1.2, busy: null });
  let upright = false;
  live(tank, 90, () => {
    const [seal] = tank.shoals[0].fish;
    // it hangs in the hole with its nose at the surface
    upright ||= Math.hypot(seal.p.x, seal.p.z) < 1.2 && seal.p.y + seal.len / 2 > water.uSurfaceY.value;
  });
  expect(upright).toBe(true);
});
test("mudskippers and crabs stay on their bank", async () => {
  const tank = await Tank.open({
    animals: { mudskipper: 4, mangrovecrab: 4 },
    size: [12, 5, 8],
    unitsPerCm: 0.05,
    surface: 1,
    floor: () => 1.4,
  });
  banks.set(tank.world, { x: [-3, 3], z: [-2, 2] });
  live(tank, 30);
  tank.shoals[0].poke(0, new THREE.Vector3(0, 3, 6));
  live(tank, 10);
  for (const f of tank.shoals.flatMap((shoal) => shoal.fish)) expect(f.p.y).toBeGreaterThan(1.2);
});
