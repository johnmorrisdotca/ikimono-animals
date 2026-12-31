import { mulberry32, seedFrom } from "@johnmorrisdotca/tane";
import * as THREE from "three";
import { water } from "../engine/index.ts";
import { butterflies, striders, swarm } from "./bugs.ts";
import { dragonflies } from "./dragonfly.ts";
import { flock } from "./flock.ts";
import type { AirKit } from "./kit.ts";
import { FLYERS, type FlyerKind } from "./list.ts";

type V3 = [number, number, number];
/**
 * What birds do.
 *
 * - `soar`: wide, slow circles.
 * - `pass`: across the view in a loose line, and back after a while.
 * - `flit`: quick turns close to the ground or water.
 * - `stand`: on the ground, a few steps now and then.
 * - `float`: on the water.
 * - `perch`: sits still where it is put.
 *
 * @example
 * ```ts
 * import { Flyers, type How } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const how: How = "pass";
 * const swans = new Flyers("swan", { n: 5, how, vee: true });
 * console.log(swans.kind.name);
 * ```
 */
export type How = "soar" | "pass" | "flit" | "stand" | "float" | "perch";
/**
 * What `Flyers` takes.
 *
 * @example
 * ```ts
 * import { type FlyerOptions } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const gulls: FlyerOptions = { n: 6, how: "soar", at: [0, 20, -40], range: [25, 4, 15], unitsPerCm: 0.02 };
 * console.log(gulls.n);
 * ```
 */
export interface FlyerOptions {
  /** How many. */
  n?: number;
  /** How long a centimetre is in your scene's units. */
  unitsPerCm?: number;
  /** The middle of where they are. */
  at?: V3;
  /** How far they range: sideways, up, in depth. */
  range?: V3;
  /** What birds do. Insects have a way of their own. */
  how?: How;
  /** Seconds between two passes. */
  every?: number;
  /** Passes in a V, like geese. */
  vee?: boolean;
  /** Where each bird perches: x, y, z and the way it faces. */
  spots?: [number, number, number, number?][];
  /** Height of the ground, for birds that stand and for the shadows under water striders. */
  ground?(x: number, z: number): number;
  /** The same seed gives the same flight. */
  seed?: string;
}
const STEP = 1 / 60;

/**
 * Birds or insects for any three.js scene. Add `group` to it and call `update` in every frame. Water striders stand at the height
 * `water.uSurfaceY`.
 *
 * @param id - One of `FLYERS`, such as `gull`.
 * @param o - How many, where, and what they do.
 * @example
 * ```ts
 * import { Flyers } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const gulls = new Flyers("gull", { n: 6, how: "soar" });
 * gulls.update(1 / 60);
 * console.log(gulls.kind.latin);
 * ```
 */
export class Flyers {
  readonly group = new THREE.Group();
  readonly kind: FlyerKind;
  private readonly kit: AirKit;
  private readonly eye = { y: 1e9 };
  private rest = 0;
  private fright = 0;
  constructor(id: string, o: FlyerOptions = {}) {
    const kind = FLYERS.find((f) => f.id === id);
    if (!kind) throw new Error(`There is no flying animal called "${id}"`);
    this.kind = kind;
    const rnd = mulberry32(seedFrom((o.seed ?? "ikimono") + id));
    const k: AirKit = { group: this.group, rnd, range: (a, b) => a + (b - a) * rnd(), ticks: [], time: { value: 0 } };
    const unit = o.unitsPerCm ?? 1 / kind.cm;
    const n = o.n ?? (id === "midges" ? 60 : 3);
    const at = o.at ?? [0, 0, 0];
    const L = kind.cm * unit;
    const range = o.range ?? [L * 5, L, L * 3];
    const ground = o.ground ?? (() => at[1]);
    this.kit = k;
    if (kind.group === "Birds")
      flock(k, { bird: id, n, how: o.how ?? "soar", at, range, every: o.every, vee: o.vee, spots: o.spots }, unit, ground);
    else if (id === "waterstrider")
      striders(k, { n, x: [at[0] - range[0], at[0] + range[0]], z: [at[2] - range[2], at[2] + range[2]] }, unit, ground, this.eye);
    else if (id === "midges") swarm(k, { n, at, range: o.range ?? [L * 40, L * 25, L * 40], size: L * 2 });
    else if (id === "dragonfly")
      dragonflies(
        k,
        Array.from(
          { length: n },
          (): V3 => [at[0] + k.range(-1, 1) * range[0], at[1] + k.range(-1, 1) * range[1], at[2] + k.range(-1, 1) * range[2]],
        ),
        L / 1.8,
      );
    else butterflies(k, { kind: id, n, at, range }, unit);
  }
  /** Moves them on by this many seconds. `eye` is the height of the camera: seen from under water, water striders hang just below the surface. */
  update(seconds: number, eye?: number) {
    if (eye !== undefined) this.eye.y = eye;
    this.rest = Math.min(this.rest + seconds, 0.25);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.fright = Math.max(0, this.fright - STEP * 0.5);
      this.kit.time.value += STEP * (1 + 1.5 * this.fright);
      for (const f of this.kit.ticks) f(this.kit.time.value, STEP);
    }
  }
  /** They hurry for a moment. */
  startle() {
    this.fright = 1;
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!(m.isMesh || (o as THREE.Points).isPoints)) return;
      m.geometry.dispose();
      for (const x of [m.material].flat()) x.dispose();
      if (m.isInstancedMesh) m.dispose();
    });
    this.group.removeFromParent();
  }
}
/**
 * Sets how far the night has come. Butterflies stay away at night.
 *
 * @param night - 0 for day, 1 for night.
 * @example
 * ```ts
 * import { setNight, water } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * setNight(1);
 * console.log(water.uNight.value);
 * ```
 */
export const setNight = (night: number) => {
  water.uNight.value = night;
};
