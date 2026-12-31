// What the animals of the pond share: legs with six bones, a slow walk along the ground, and one way to register them.
import * as THREE from "three";
import { type Fish, MAKERS, registerSpecies, type Shoal, type Species } from "../../engine/index.ts";
import { type Bones, clamp, Frame, ground, lerp, type RGB, Sculpted, type Skin } from "../shared/sculpt.ts";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const X = V();
export const Y1 = V();
export const A = V();
export const B = V();
export const UP = V(0, 1, 0);
export const F = new Frame();
export const TAU = Math.PI * 2;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const eye = (iris: string, pupil: string) =>
  `{ float r = length(vU); vec3 e = ${iris}*(.7+.5*n3(vec3(atan(vU.y,vU.x)*5.,r*9.,1.))); e = mix(e, vec3(.003), ${pupil}); diffuseColor.rgb = mix(e, vColor.rgb*.4, smoothstep(.84,.94,r)); h = 0.; }`;
export type S = Record<string, number>;
export const LB = 6;
// bones in a leg
/** Six bones from hip to foot, bent at the knee, the last one carrying the toes. */
export function leg(
  bones: Bones,
  i0: number,
  hip: THREE.Vector3,
  knee: THREE.Vector3,
  foot: THREE.Vector3,
  toe: THREE.Vector3,
  up: THREE.Vector3,
  s: number,
) {
  for (let k = 0; k < LB; k++) {
    const t = k / (LB - 2);
    if (k === LB - 1) LP[k].copy(foot).addScaledVector(toe, s * 0.02);
    else if (t <= 0.5) LP[k].copy(hip).lerp(knee, t * 2);
    else LP[k].copy(knee).lerp(foot, t * 2 - 1);
  }
  LP[2].lerp(X.copy(LP[1]).add(LP[3]).multiplyScalar(0.5), 0.22);
  bones.chain(i0, LP, up, s);
}
const LP = Array.from({ length: LB }, () => V());
/** Shared by everything that walks on the bottom: picks places, follows the ground, rests. */
export abstract class Walker extends Sculpted {
  protected override readonly moves = true;
  protected abstract readonly gait: { pace: number; clear: number; rest: [number, number]; turn: number };
  protected spotOn(f: Fish, s: S, far = 5) {
    const w = this.world;
    const G = ground(w);
    let best = -1e9;
    for (let i = 0; i < 14; i++) {
      const a = this.r() * TAU;
      const d = f.len * (1 + this.r() * far);
      const x = clamp(f.p.x + Math.cos(a) * d * 1.4, w.min.x + f.len, w.max.x - f.len);
      const z = clamp(f.p.z + Math.sin(a) * d * 0.7, lerp(w.min.z, w.max.z, 0.35), w.max.z - f.len * 0.3);
      const n = G.normal(x, z, f.len * 0.4);
      const v =
        -this.fish.reduce(
          (c, o) =>
            c + (o !== f && this.peek(o).tx !== undefined ? Math.max(0, 1 - Math.hypot(o.p.x - x, o.p.z - z) / f.len / 1.6) * 3 : 0),
          0,
        ) +
        n.y * 4 +
        this.r() +
        ((z - w.min.z) / (w.max.z - w.min.z)) * 0.8 -
        (Math.abs(x) / w.max.x) * 0.5;
      if (v > best) {
        best = v;
        s.tx = x;
        s.tz = z;
      }
    }
  }
  protected first(f: Fish): S {
    const s: S = { sd: this.r(), rest: this.r() * 6, step: this.r() * 9, sp: 0, turn: 0, lift: 0, swim: 0, slope: 0, roll: 0 };
    f.p.set(
      lerp(this.world.min.x, this.world.max.x, 0.22 + this.r() * 0.56),
      0,
      lerp(this.world.min.z, this.world.max.z, 0.55 + this.r() * 0.4),
    );
    this.spotOn(f, s, 2);
    f.p.x = s.tx;
    f.p.z = s.tz;
    f.p.y = ground(this.world).y(f.p.x, f.p.z) + f.len * this.gait.clear;
    f.yaw = this.r() < 0.5 ? 0.3 + this.r() * 0.5 : 2.6 + this.r() * 0.5;
    this.spotOn(f, s);
    return s;
  }
  /** Lets a species take over, for swimming or jumping. True when it did. */
  protected special(_f: Fish, _s: S, _dt: number): boolean {
    return false;
  }
  protected override walk(dt: number) {
    const G = ground(this.world);
    const g = this.gait;
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => this.first(f));
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      f.scare = Math.max(0, f.scare - dt);
      if (!this.special(f, s, dt)) {
        const dx = s.tx - f.p.x;
        const dz = s.tz - f.p.z;
        const d = Math.hypot(dx, dz);
        const dy = wrap(Math.atan2(-dz, dx) - f.yaw);
        let food: THREE.Vector3 | null = null;
        if (this.world.food.length)
          for (const q of this.world.food)
            if (!q.eaten && q.p.distanceTo(f.p) < f.len * 6) {
              food = q.p;
              if (q.p.distanceTo(f.p) < f.len * 0.6) q.eaten = true;
            }
        if (food) {
          s.tx = food.x;
          s.tz = food.z;
          s.rest = 0;
        }
        if (d < f.len * 0.4 && s.rest <= 0) {
          s.rest = g.rest[0] + this.r() * (g.rest[1] - g.rest[0]);
          this.spotOn(f, s);
        }
        s.rest -= dt;
        const go = s.rest > 0 || f.react > 0 ? 0 : 1;
        const want = go * g.pace * f.len * clamp(1.15 - Math.abs(dy), 0.15, 1);
        s.sp += (want - s.sp) * Math.min(1, dt * 3);
        s.turn += (go * clamp(dy, -1, 1) * g.turn - s.turn) * Math.min(1, dt * 2);
        f.yaw = wrap(f.yaw + s.turn * dt);
        f.p.x += Math.cos(f.yaw) * s.sp * dt;
        f.p.z -= Math.sin(f.yaw) * s.sp * dt;
        s.step += (s.sp / f.len + Math.abs(s.turn) * 0.25) * dt;
        const y = G.y(f.p.x, f.p.z) + f.len * g.clear;
        f.p.y += (y - f.p.y) * Math.min(1, dt * 6);
        f.v.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(s.sp);
      }
      for (const o of this.fish)
        if (o !== f && this.peek(o).tx !== undefined) {
          const ex = f.p.x - o.p.x;
          const ez = f.p.z - o.p.z;
          const D = Math.hypot(ex, ez) + 1e-4;
          const R = f.len * 0.95;
          if (D < R && Math.abs(f.p.y - o.p.y) < f.len) {
            const k = ((1 - D / R) * f.len * 0.8 * dt) / D;
            f.p.x += ex * k;
            f.p.z += ez * k;
          }
        }
      const L = f.len * 0.3;
      const c = Math.cos(f.yaw);
      const q = -Math.sin(f.yaw);
      const on = 1 - (s.swim ?? 0);
      const sl = Math.atan2(G.y(f.p.x + c * L, f.p.z + q * L) - G.y(f.p.x - c * L, f.p.z - q * L), 2 * L);
      const ro = Math.atan2(G.y(f.p.x - q * L * 0.5, f.p.z + c * L * 0.5) - G.y(f.p.x + q * L * 0.5, f.p.z - c * L * 0.5), L);
      s.slope += (clamp(sl, -0.8, 0.8) * on - s.slope) * Math.min(1, dt * 4);
      s.roll += (clamp(-ro, -0.6, 0.6) * on - s.roll) * Math.min(1, dt * 4);
      f.p.x = clamp(f.p.x, this.world.min.x, this.world.max.x);
      f.p.z = clamp(f.p.z, this.world.min.z, this.world.max.z);
      this.place(i, f, 0);
    });
  }
  /** Where a foot is in its step, -1 behind to 1 ahead, and how high it is lifted. */
  protected foot(s: S, phase: number, strides: number): [number, number] {
    const p = (((s.step * strides + phase) % 1) + 1) % 1;
    return p < 0.68 ? [1 - (p / 0.68) * 2, 0] : [-1 + ((p - 0.68) / 0.32) * 2, Math.sin(((p - 0.68) / 0.32) * Math.PI)];
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f, i) => {
      if (f.p.distanceTo(p) < r * 0.7 && !f.react) this.poke(i, X.copy(p));
    });
  }
}
export const reg = (
  id: string,
  C: unknown,
  name: string,
  latin: string,
  cm: number,
  temp: [number, number],
  diet: Species["diet"],
  temper: Species["temper"],
  speed: number,
  zone: [number, number],
  group = "Pond and river",
) => {
  MAKERS[id] = C as typeof Shoal;
  registerSpecies({ id, name, latin, shape: "body", group, cm, water: "fresh", temp, diet, temper, speed, zone });
};
/** A leg's skin with fingers on the last bone. */
export function limb(
  S0: Skin,
  i0: number,
  r: (t: number) => number,
  c: (t: number, a: number) => RGB,
  part: number,
  toes: { n: number; len: number; r: number; fan: number; web?: number; claw?: RGB },
  side: number,
) {
  S0.grid(26, 12, part, (u, v) => {
    const a = v * TAU;
    const q = r(u) * Math.sqrt(Math.min(1, u * 12 + 0.02));
    return { b: i0 + u * (LB - 1), o: [0, Math.sin(a) * q, Math.cos(a) * q], c: c(u, a), u, v };
  });
  for (let k = 0; k < toes.n; k++) {
    const e = toes.n > 1 ? k / (toes.n - 1) - 0.5 : 0;
    const a = e * toes.fan;
    const len = toes.len * (1 - Math.abs(e) * 0.5);
    S0.grid(9, 8, part, (u, v) => {
      const q = v * TAU;
      const w = toes.r * (1 - u * 0.62) * (u > 0.97 ? 0.2 : 1) * (1 + 0.25 * Math.sin(u * 9));
      return {
        b: i0 + LB - 1,
        o: [
          Math.cos(a) * len * u - 0.004,
          -r(1) * 0.3 + Math.sin(q) * w - u * u * len * 0.15,
          Math.sin(a) * len * u * side + Math.cos(q) * w,
        ],
        c: toes.claw && u > 0.72 ? toes.claw : c(1, q),
        u,
        v,
      };
    });
    if (toes.web && k < toes.n - 1) {
      const a2 = ((k + 1) / (toes.n - 1) - 0.5) * toes.fan;
      S0.grid(5, 6, 7, (u, v) => {
        const m = lerp(a, a2, v);
        const l = len * u * toes.web! * (1 - Math.sin(v * Math.PI) * 0.28);
        return { b: i0 + LB - 1, o: [Math.cos(m) * l, -r(1) * 0.3 - u * u * len * 0.13, Math.sin(m) * l * side], c: c(1, 1), u, v };
      });
    }
  }
}
