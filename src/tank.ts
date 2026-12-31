import { seedFrom } from "@johnmorrisdotca/tane";
import * as THREE from "three";
import "./animals/index.ts";
import { again, enter } from "./animals/rock-life/place.ts";
import type { Kit } from "./engine/habitat.ts";
import { makeShoal, type Shoal, type World } from "./engine/shoal.ts";
import { SPECIES } from "./engine/species.ts";
import { Field } from "./engine/steer.ts";
import { water } from "./engine/water.ts";

/**
 * What `Tank.open` takes.
 *
 * @example
 * ```ts
 * import { type TankOptions } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const reef: TankOptions = { animals: { clownfish: 6, bluetang: 3 }, size: [12, 6, 8], seed: "reef" };
 * console.log(Object.keys(reef.animals));
 * ```
 */
export interface TankOptions {
  /** Which animals and how many, such as `{ clownfish: 6, manta: 1 }`. */
  animals: Record<string, number>;
  /** Width, height and depth of the swimming space, in your scene's units. It stands on y = 0, centred on x and z. */
  size?: [number, number, number];
  /** How long a centimetre is in your scene's units. Left out, the largest animal gets about a quarter of the width. */
  unitsPerCm?: number;
  /** The same seed gives the same swimming. */
  seed?: string;
  /** Rocks, wrecks and other solid things. Animals swim around them, and those of the rocks sit on them. Place it as it stands beside `group`. */
  around?: THREE.Object3D;
  /** Height of the ground at a place. Left out, it is flat. */
  floor?(x: number, z: number): number;
  /** Where the water ends, for animals that breathe air or leap. Left out, just above the swimming space. */
  surface?: number;
}
const STEP = 1 / 60;
const DOWN = new THREE.Vector3(0, 1, 0);

/**
 * Living animals for any three.js scene. Make one with `await Tank.open(options)`, add its `group` to your scene and call `update` in
 * every frame.
 *
 * @param o - The options given to `Tank.open`.
 * @param known - The ids of the animals in it.
 * @example
 * ```ts no-run
 * import { Tank } from "@johnmorrisdotca/ikimono-animals/three";
 * import * as THREE from "three";
 *
 * const scene = new THREE.Scene();
 * const tank = await Tank.open({ animals: { clownfish: 6, manta: 1 } });
 * scene.add(tank.group);
 *
 * // in every frame, with the seconds since the last one
 * tank.update(1 / 60);
 * ```
 */
export class Tank {
  readonly group = new THREE.Group();
  readonly world: World;
  readonly shoals: Shoal[] = [];
  private time = 0;
  private rest = 0;
  private constructor(o: TankOptions, known: string[]) {
    const [w, h, d] = o.size ?? [16, 9, 10];
    const floor = o.floor ?? (() => 0);
    const longest = Math.max(1, ...known.map((id) => SPECIES[id].cm));
    this.world = {
      min: new THREE.Vector3(-w / 2, 0, -d / 2),
      max: new THREE.Vector3(w / 2, h, d / 2),
      solids: [],
      food: [],
      unitsPerCm: o.unitsPerCm ?? w / 4 / longest,
      floor,
      land(x, z) {
        const e = 0.05;
        return {
          p: new THREE.Vector3(x, floor(x, z), z),
          n: o.floor
            ? new THREE.Vector3(floor(x - e, z) - floor(x + e, z), 2 * e, floor(x, z - e) - floor(x, z + e)).normalize()
            : DOWN.clone(),
          rock: false,
        };
      },
    };
    water.uSurfaceY.value = o.surface ?? h * 1.04;
  }
  /** Loads the animals and lets them settle in. */
  static async open(o: TankOptions): Promise<Tank> {
    const asked = Object.entries(o.animals).filter(([, n]) => n > 0);
    const strange = asked.find(([id]) => !Object.hasOwn(SPECIES, id));
    if (strange) throw new Error(`There is no animal called "${strange[0]}"`);
    const t = new Tank(
      o,
      asked.map(([id]) => id),
    );
    const { world } = t;
    t.shoals.push(...(await Promise.all(asked.map(([id, n]) => makeShoal(id, n, world, seedFrom((o.seed ?? "ikimono") + id)).load()))));
    t.group.add(...t.shoals.map((s) => s.mesh));
    // animals of the rocks and the sand look for a seat once everything is in place
    const rocks = o.around ? t.map(o.around, o.floor) : [];
    const kit: Kit = { group: t.group, rocks, world };
    const mid = world.max.y * 0.5;
    enter(
      kit,
      {
        kind: "ocean",
        look: { over: true, surfaceY: water.uSurfaceY.value },
        box: { z: [world.min.z, world.max.z] },
        camera: { at: [0, mid, world.max.x * 2], look: [0, mid, 0], fov: 50 },
      },
      1e4,
    );
    for (const s of t.shoals) {
      s.unstick();
      for (const f of s.fish) again(f);
    }
    for (let i = 0; i < 240; i++) t.step();
    return t;
  }
  /** Measures how far every place is from something solid. */
  private map(around: THREE.Object3D, floor?: (x: number, z: number) => number) {
    const { min, max } = this.world;
    const edge = max.clone().sub(min).multiplyScalar(0.03);
    const f = new Field(min.clone().sub(edge), max.clone().add(edge), floor);
    const rocks: THREE.Mesh[] = [];
    const m = new THREE.Matrix4();
    around.updateMatrixWorld(true);
    around.traverse((x) => {
      const r = x as THREE.InstancedMesh;
      if (!r.isMesh) return;
      rocks.push(r);
      const places: THREE.Matrix4[] = [];
      if (r.isInstancedMesh)
        for (let i = 0; i < r.count; i++) {
          r.getMatrixAt(i, m);
          places.push(new THREE.Matrix4().multiplyMatrices(r.matrixWorld, m));
        }
      else places.push(r.matrixWorld);
      for (const _ of f.add(r.geometry, places));
    });
    for (const _ of f.finish());
    this.world.field = f;
    return rocks;
  }
  private step() {
    this.time += STEP;
    water.uTime.value = this.time;
    for (const s of this.shoals) s.update(STEP, this.shoals);
    this.world.food = this.world.food.filter((f) => !f.eaten);
  }
  /** Moves everything on by this many seconds. */
  update(seconds: number) {
    this.rest = Math.min(this.rest + seconds, 0.25);
    while (this.rest >= STEP) {
      this.step();
      this.rest -= STEP;
    }
  }
  /** Finds the animal under a ray, such as the one from a pointer, and startles it if asked. */
  touch(ray: THREE.Ray, startle = true): { id: string; index: number } | null {
    let best: { s: Shoal; i: number; d: number } | null = null;
    for (const s of this.shoals) {
      const h = s.pick(ray);
      if (h && (!best || h.d < best.d)) best = { s, ...h };
    }
    if (!best) return null;
    if (startle) best.s.poke(best.i, ray.origin);
    return { id: best.s.s.id, index: best.i };
  }
  /** Drops a bite of food into the water. */
  feed(at: THREE.Vector3) {
    this.world.food.push({ p: at.clone(), eaten: false, age: 0 });
  }
  dispose() {
    for (const s of this.shoals) s.dispose();
    this.group.removeFromParent();
  }
}
