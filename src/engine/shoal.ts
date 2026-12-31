import * as THREE from "three";
import { texture } from "./assets.ts";
import { acc, type Food, tmp, type World, wrap } from "./fish.ts";
import { plan, side } from "./flat-meshes.ts";
import { Group } from "./group.ts";
import { lane } from "./lane.ts";
import { SPECIES } from "./species.ts";
import { ease, free, steer } from "./steer.ts";
import { water } from "./water.ts";
export { suppleness } from "./materials.ts";
export type { World, Food, Fish, Mood } from "./fish.ts";
export { Group } from "./group.ts";

/**
 * Starts fetching an animal's files early, while the scenery is still being built.
 *
 * @param id - Such as `queen`.
 * @example
 * ```ts no-run
 * import { warm } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * warm("queen");
 * ```
 */
export function warm(id: string) {
  const s = SPECIES[id];
  if (!s || s.shape === "body" || s.model || MAKERS[id]) return;
  for (const p of [texture(`fish/${id}.webp`), s.shape === "side" ? side(id) : plan(id)] as Promise<unknown>[])
    p.catch(() => {
      /* asked again when the animal is made */
    });
}
/**
 * The animals of one kind in one tank, swimming. They share one draw call.
 *
 * @param id - One of `SPECIES`.
 * @param count - How many.
 * @param world - The water they live in.
 * @param seed - The same number gives the same swimming.
 * @param cap - The most there can ever be, for a tank whose number changes.
 * @example
 * ```ts no-run
 * import { Shoal, type World } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * declare const world: World;
 * const tangs = await new Shoal("bluetang", 5, world, 1).load();
 * tangs.update(1 / 60, [tangs]);
 * ```
 */
export class Shoal extends Group {
  update(dt: number, others: Shoal[]) {
    const w = this.world;
    const s = this.s;
    const sch = s.school ?? 0;
    const r = this.r;
    const cur = water.uCurrent.value;
    const doze = this.sleepy;
    this.step = dt;
    this.leaderT -= dt;
    if (this.leaderT < 0) this.newLeader();
    const F = this.fish;
    const skip = Math.max(1, Math.ceil(F.length / 160));
    this.beat++; // a huge school checks a different part of itself each step
    const own = s.move && this.context(dt, others);
    for (let i = 0; i < F.length; i++) {
      const f = F[i];
      f.next -= dt;
      f.burst -= dt;
      f.scare = Math.max(0, f.scare - dt);
      if (f.react > 0 && (f.react -= dt) <= 0) {
        f.mood = "";
        f.next = 0;
      }
      if (f.dying !== undefined) {
        // no more swimming: roll over and drift
        f.dying += dt;
        const up = s.cm < 150 && s.shape === "side";
        const k = Math.min(1, f.dying / 3);
        f.v.multiplyScalar(1 - Math.min(1, dt * 0.9));
        f.p.addScaledVector(f.v, dt);
        f.p.y = THREE.MathUtils.clamp(
          f.p.y + (up ? 1 : -1) * dt * 0.32 * k,
          w.floor(f.p.x, f.p.z) + f.len * 0.15,
          water.uSurfaceY.value - f.len * 0.12,
        );
        f.p.x += Math.sin(water.uTime.value * 0.7 + f.phase) * dt * 0.05;
        f.pitch *= 1 - Math.min(1, dt);
        f.bend *= 1 - Math.min(1, dt);
        f.roll = Math.PI * 0.94 * THREE.MathUtils.smootherstep(k, 0, 1);
        f.mood = "";
        this.place(i, f, 0, 0);
        continue;
      }
      if (own && s.move!(f, own)) {
        this.place(i, f, 0, 0);
        continue;
      }
      if (f.next < 0 || f.p.distanceToSquared(f.target) < f.len * f.len * 1.2) {
        this.spot(f.target, f.len);
        if (sch) {
          tmp.set(r() - 0.5, (r() - 0.5) * 0.5, r() - 0.5).multiplyScalar(f.len * (3 + F.length * 0.1));
          f.target.copy(this.leader).add(tmp);
        }
        // Long, mostly sideways journeys look natural through the glass.
        if (f.len > 2) f.target.z = Math.min(f.target.z, w.max.z - f.len * 0.7);
        if (!sch && r() < 0.75) f.target.z = THREE.MathUtils.clamp(f.p.z + (r() - 0.5) * (w.max.z - w.min.z) * 0.5, w.min.z, w.max.z);
        if (w.field) free(w.field, f.target, f.len);
        f.next = 5 + r() * 14;
        if (s.id !== "whaleshark" && r() < 0.22) f.next = 1.5 + r() * 2;
      }
      if (s.leap || s.floats) {
        const Y = water.uSurfaceY.value;
        f.air -= dt;
        if (f.flying) {
          f.v.y -= 9.8 * w.unitsPerCm * 100 * 0.32 * dt;
          f.p.addScaledVector(f.v, dt);
          f.pitch = Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z));
          if (f.p.y < Y - f.len * 0.1 && f.v.y < 0) {
            f.flying = false;
            f.air = (5 + r() * 16) / s.leap!;
            f.burst = 6;
            this.onSplash?.(f.p, f.len);
            f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 6, f.p.y - f.len * 2, f.p.z);
            f.next = 2.5;
          }
          this.place(i, f, 0, 0);
          continue;
        }
        if (s.leap && f.air < 0 && f.p.y > Y - f.len * 5 && !this.clear(w.solids, f, Y)) f.air = 2 + r() * 3;
        if (s.leap && f.air < 0 && f.p.y > Y - f.len * 5) {
          // run up at the surface, then clear it
          f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 3, Y + f.len * 2, f.p.z);
          f.next = 1;
          f.scare = Math.max(f.scare, 0.1);
          if (f.p.y > Y - f.len * 0.35) {
            f.flying = true;
            const g = 9.8 * w.unitsPerCm * 100 * 0.32;
            const up = Math.sqrt(2 * g * f.len * (0.55 + r() * 0.5));
            f.v.set(Math.cos(f.yaw) * up * 1.1, up, -Math.sin(f.yaw) * up * 0.35);
            this.onSplash?.(f.p, f.len * 0.6);
          }
        }
        if (s.floats) {
          if (f.air < 0) {
            f.air = f.float ? 7 + r() * 8 : 25 + r() * 40;
            f.float = f.float ? 0 : 1;
            f.next = 0;
          }
          if (f.float) {
            f.target.set(f.p.x + Math.cos(f.yaw) * f.len, Y - f.len * 0.02, f.p.z);
            f.next = 1;
            f.burst = 2;
          }
        }
      }
      let sp = f.cruise;
      if (f.float && f.p.y > water.uSurfaceY.value - f.len * 0.4) sp *= 0.12;
      if (f.burst < 0) f.burst = 25 + r() * 60;
      if (f.burst < 0.8 && f.len < 6 && doze < 0.5) sp *= 1.7;
      sp *= 1 - 0.6 * doze * (0.75 + 0.25 * Math.sin((f.phase0 ??= f.phase * 7))); // a short dash now and then, about once a minute
      const calm = f.scare > 0 ? 0 : (f.still ?? 0);
      if (f.still) {
        f.still = Math.max(0, f.still - dt * 0.7);
        sp *= 1 - 0.97 * calm;
      }
      if (f.scare > 0) sp *= 3.2;
      if (f.mood === "tuck") sp *= 0.25;
      else if (f.mood === "flare" || f.mood === "puff") sp *= 0.1;
      else if (f.mood === "look") sp *= 1.7;
      else if (f.mood === "charge") sp *= 2.8;
      else if (f.mood === "shiver") sp *= 1.6;
      acc.copy(f.target).sub(f.p);
      let food: Food | null = null;
      let best = 60 * Math.max(1, f.len);
      if (w.food.length && f.len < 8 && s.temper !== "predator")
        for (const k of w.food) {
          if (k.eaten) continue;
          const d = k.p.distanceToSquared(f.p);
          if (d < best) {
            best = d;
            food = k;
          }
        }
      if (food) {
        acc.copy(food.p).sub(f.p);
        sp *= 2;
        tmp
          .set(Math.cos(f.yaw), 0, -Math.sin(f.yaw))
          .multiplyScalar(f.len * 0.45)
          .add(f.p);
        if (tmp.distanceTo(food.p) < Math.max(0.16, f.len * 0.2)) {
          food.eaten = true;
          f.burst = 0.6;
        }
      }
      acc.normalize().multiplyScalar(sp);
      if (sch && F.length > 1 && !food) {
        // follow a few neighbours rather than everyone
        let ax = 0;
        let ay = 0;
        let az = 0;
        let c = 0;
        for (let q = 1; q <= 6; q++) {
          const o = F[(i + q * 7) % F.length];
          if (o === f) continue;
          const d = o.p.distanceTo(f.p);
          if (d > f.len * 6) continue;
          ax += o.v.x;
          ay += o.v.y;
          az += o.v.z;
          c++;
        }
        if (c) {
          acc.x += (ax / c) * sch * 0.6;
          acc.y += (ay / c) * sch * 0.6;
          acc.z += (az / c) * sch * 0.6;
          acc.setLength(sp);
        } // neighbours give the direction, not extra speed
      }
      const sepR = f.len * (sch ? 0.75 : 1.1);
      for (let q = F.length > 160 ? (i + this.beat) % skip : 0; q < F.length; q += skip)
        if (q !== i) {
          tmp.copy(f.p).sub(F[q].p);
          const d = tmp.lengthSq();
          if (d < sepR * sepR && d > 1e-6) acc.addScaledVector(tmp, ((sp * 1.1) / Math.sqrt(d)) * (1 - Math.sqrt(d) / sepR));
        }
      for (const O of others)
        if (O !== this && O.s.cm > s.cm * 0.6 && O.fish.length < 12)
          for (const g of O.fish) {
            tmp.copy(f.p).sub(g.p);
            const R = g.len * 0.42 + f.len * 0.6;
            const d = tmp.length();
            if (d < R) acc.addScaledVector(tmp, (sp * 2.2 * (1 - d / R)) / (d + 0.01));
          }
      for (const o of w.solids) {
        if (w.field?.known.has(o)) continue;
        tmp.copy(f.p).sub(o.center);
        const R = o.radius + f.len * 0.45;
        const d = tmp.length();
        if (d < R) acc.addScaledVector(tmp, (sp * 3 * (1 - d / R)) / (d + 0.01) + (sp * 0.3) / (d + 0.01));
      }
      const e = f.len * 0.5 + 0.2;
      const [lo, hi] = lane(w, f.len);
      const push = (v: number, a: number, b: number) => (v < a + e ? (a + e - v) / e : v > b - e ? (b - e - v) / e : 0);
      acc.x += push(f.p.x, lo, hi) * sp * 1.6;
      acc.z += push(f.p.z, w.min.z, w.max.z) * sp * 1.6;
      acc.y += push(f.p.y, Math.max(w.min.y, w.floor(f.p.x, f.p.z)), (s.leap && f.air < 0) || f.float ? 1e3 : w.max.y) * sp * 1.6;
      // Turn like a body in water: limited rate, slight banking, bend into the turn.
      const big = Math.min(1, 1.1 / f.len);
      if (w.field)
        sp *= steer(w.field, f, acc, sp, 0.35 + 1.9 * big, (i + this.beat) % 8 === 0, Math.max(w.min.y, w.floor(f.p.x, f.p.z)), w.max.y);
      const want = Math.atan2(-acc.z, acc.x);
      const dy = wrap(want - f.yaw);
      const side = Math.abs(dy) > 2.6 && Math.abs(f.turn ?? 0) > 0.05 ? Math.sign(f.turn!) * Math.abs(dy) : dy; // a turn right round keeps to the side it began on
      const rate = (f.turn =
        (f.turn ?? 0) +
        (THREE.MathUtils.clamp(side * 1.7, -1, 1) * (0.35 + 1.9 * big) * (f.scare > 0 ? 2.5 : 1 - calm) - (f.turn ?? 0)) *
          Math.min(1, dt * (f.scare > 0 ? 14 : 7))); // nothing with a body starts or stops turning at once
      f.yaw = wrap(f.yaw + rate * dt);
      f.bend += (THREE.MathUtils.clamp(rate, -1.6, 1.6) * -0.34 - f.bend) * Math.min(1, dt * 4);
      const hz = Math.hypot(acc.x, acc.z);
      const wp = THREE.MathUtils.clamp(Math.atan2(acc.y, hz + sp * 0.35), -0.5, 0.5);
      f.pitch += (wp - f.pitch) * Math.min(1, dt * 1.6);
      const have = f.v.length();
      const slow = 1 - 0.35 * Math.min(1, Math.abs(dy));
      const nv = have + (Math.min(acc.length(), sp * 1.1) * slow - have) * Math.min(1, dt * 1.8);
      f.v
        .set(Math.cos(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.sin(f.yaw) * Math.cos(f.pitch))
        .multiplyScalar(Math.max(nv, f.cruise * 0.35 * (1 - 0.97 * calm)));
      if (w.field) ease(w.field, f, sp, dt);
      f.p.addScaledVector(f.v, dt);
      f.p.x += Math.sin(water.uTime.value * 0.35 + f.phase) * dt * 0.03 * cur;
      f.p.y = THREE.MathUtils.clamp(
        f.p.y,
        w.floor(f.p.x, f.p.z) + f.len * 0.12,
        s.leap || s.floats
          ? water.uSurfaceY.value + f.len * 0.02
          : Math.min(w.max.y, water.uSurfaceY.value - f.len * (0.1 + 0.5 * Math.abs(Math.sin(f.pitch)))),
      );
      const beat = (f.v.length() / f.len) * 5.2 + 1.6 * Math.min(1.6, 1 / Math.sqrt(f.len));
      f.phase += beat * dt;
      if (s.group === "Penguins" && f.v.length() > f.cruise * 0.8 && r() < dt * 14)
        this.onTrail?.(tmp.copy(f.p).addScaledVector(f.v, (-f.len * 0.3) / f.v.length()), f.len);
      if (s.floats)
        f.roll =
          (f.roll ?? 0) + ((f.float && f.p.y > water.uSurfaceY.value - f.len * 0.5 ? Math.PI : 0) - (f.roll ?? 0)) * Math.min(1, dt * 1.4);
      f.lean = (f.lean ?? 0) + (rate - (f.lean ?? 0)) * Math.min(1, dt * 4);
      this.place(i, f, f.lean, 0);
    }
    if (this.mesh) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.swim.needsUpdate = true;
      if (this.flex) this.flex.needsUpdate = true;
    }
  }
}
/**
 * Animals that need more than `model()` and `move()` bring their own class here, by id.
 *
 * @example
 * ```ts
 * import { MAKERS, Shoal } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * MAKERS.slowtang = class extends Shoal {
 *   update(seconds: number, others: Shoal[]) {
 *     super.update(seconds / 2, others);
 *   }
 * };
 * console.log("slowtang" in MAKERS);
 * ```
 */
export const MAKERS: Record<string, typeof Shoal> = {};
/**
 * Makes the animals of one kind, with the class in `MAKERS` if there is one.
 *
 * @param id - One of `SPECIES`.
 * @param n - How many.
 * @param world - The water they live in.
 * @param seed - The same number gives the same swimming.
 * @returns The animals. Call `load()` on them before they are drawn.
 * @example
 * ```ts no-run
 * import { makeShoal, type World } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * declare const world: World;
 * const octopus = await makeShoal("octopus", 1, world, 1).load();
 * console.log(octopus.fish.length);
 * ```
 */
export const makeShoal = (id: string, n: number, world: World, seed: number) => new (MAKERS[id] ?? Shoal)(id, n, world, seed);
