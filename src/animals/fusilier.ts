import * as THREE from "three";
import { MAKERS, Shoal, registerSpecies, type Fish } from "../engine/index.ts";

registerSpecies({
  id: "fusilier",
  name: "Yellow-tailed fusilier",
  latin: "Caesio teres",
  group: "Schooling fish",
  cm: 31,
  water: "salt",
  temp: [23, 29],
  diet: "plankton",
  temper: "calm",
  speed: 1.05,
  zone: [0.3, 0.85],
  shape: "side",
  school: 1.5,
  wave: 0.5,
  mood: "dart",
});

const P = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const T = new THREE.Vector3();
const N = new THREE.Vector3();
const U = new THREE.Vector3();
const W = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * A school that streams: hundreds of fish follow one slow, bending way through the tank, side by side and all facing
 * along it. Each keeps its own place in the stream, drifts about in it, and makes room for anything large.
 */
export class Stream extends Shoal {
  private go = 0;
  private t = 0;
  /** The way at u, one round from 0 to 1. It sways slowly, so no two rounds are alike. */
  private way(u: number, o: THREE.Vector3) {
    const w = this.world;
    const a = u * Math.PI * 2;
    const t = this.t;
    const x0 = (w.min.x + w.max.x) / 2;
    const X = Math.min(8, (w.max.x - w.min.x) * 0.36);
    const d = w.max.z - w.min.z;
    const z1 = w.max.z - Math.min(1.9, d * 0.16);
    const Z = Math.min(5.2, d * 0.3);
    const h = w.max.y - w.min.y;
    const y0 = w.min.y + h * 0.5;
    return o.set(
      x0 + X * Math.cos(a) + 1.4 * Math.sin(a * 2 + t * 0.031),
      y0 + h * (0.13 * Math.sin(a + 0.9 + 0.5 * Math.sin(t * 0.023)) + 0.055 * Math.sin(a * 3 + t * 0.05)),
      z1 - Z + Z * Math.sin(a) + 0.5 * Math.cos(a * 2 - t * 0.027),
    );
  }
  private seat(f: Fish) {
    const r = this.r;
    const d = f.data;
    let a = 0;
    let b = 0;
    let c = 0;
    do {
      a = r() * 2 - 1;
      b = r() * 2 - 1;
      c = r() * 2 - 1;
    } while (a * a + b * b + c * c > 1);
    d.s = (a + (r() - 0.5) * 0.5) * 0.5 + 0.5;
    d.b = b * (0.75 + r() * 0.5);
    d.c = c * (0.75 + r() * 0.5);
    d.k = r() * 6.28;
    d.q = 0.7 + r() * 0.6;
    d.x = d.y = d.z = 0;
    f.len = this.s.cm * this.world.unitsPerCm * (0.84 + r() * 0.3);
  }
  override update(dt: number, others: Shoal[]) {
    if (!this.mesh) return;
    const w = this.world;
    const F = this.fish;
    const t = (this.t += dt);
    const n = F.length;
    if (!n) {
      this.mesh.count = 0;
      return;
    }
    let L = 0;
    for (let i = 0; i <= 24; i++) {
      this.way(i / 24, P);
      if (i) L += P.distanceTo(A);
      A.copy(P);
    }
    const unit = this.s.cm * w.unitsPerCm;
    const wide = Math.min(w.max.y - w.min.y, w.max.z - w.min.z) * 0.5;
    const room = n * (unit * 1.02) ** 3;
    const ext = Math.min(0.8, Math.max(0.06, (Math.cbrt(room * 5) / L) * 1.25));
    const R = Math.min(wide * 0.62, Math.sqrt(room / (ext * L * 2.1)));
    const cruise = this.s.speed * unit * 0.8;
    this.go += (cruise * dt) / L;
    const big: { p: THREE.Vector3; r: number }[] = [];
    for (const o of others)
      if (o !== this && o.s.cm > 110)
        for (const g of o.fish) big.push({ p: g.p, r: g.len * (o.s.shape === "plan" ? 0.5 : 0.34) + unit * 0.9 });
    for (let i = 0; i < n; i++) {
      const f = F[i];
      const d = f.data;
      if (d.s === undefined) this.seat(f);
      f.scare = Math.max(0, f.scare - dt * 0.6);
      if (f.react > 0 && (f.react -= dt) <= 0) f.mood = "";
      if (f.dying !== undefined) {
        super.update(0, []);
        f.dying += dt;
        f.p.y += dt * 0.2;
        f.roll = Math.min(2.9, f.dying);
        this.place(i, f, 0, 0);
        continue;
      }
      // where it belongs: its place along the stream, and across it, with a slow wander of its own
      const u = this.go - (d.s - 0.5) * ext + Math.sin(t * 0.11 * d.q + d.k) * 0.006;
      const thin = Math.sqrt(Math.max(0.12, 1 - (Math.abs(d.s - 0.5) * 1.75) ** 2));
      this.way(u, P);
      this.way(u + 0.012, T)
        .sub(P)
        .normalize();
      N.crossVectors(T, UP).normalize();
      U.crossVectors(N, T);
      const b = d.b + 0.16 * Math.sin(t * 0.19 * d.q + d.k * 3);
      const c = d.c + 0.16 * Math.sin(t * 0.23 * d.q + d.k * 5);
      const fold = 0.3 * Math.sin(u * 25 + t * 0.2);
      P.addScaledVector(U, R * thin * (b + fold * c) * 1.15).addScaledVector(N, R * thin * c * 0.9);
      // room for large animals, and flight from a tap; the push fades when they have passed
      W.set(0, 0, 0);
      for (const o of big) {
        A.copy(P).sub(o.p);
        const l = A.length();
        if (l < o.r * 1.5) W.addScaledVector(A, ((o.r * 1.5 - l) / (l + 0.05)) * 0.9);
      }
      if (f.scare > 0)
        W.add(
          A.copy(f.target)
            .sub(P)
            .clampLength(0, unit * 5)
            .multiplyScalar(f.scare),
        );
      const k = Math.min(1, dt * (f.scare > 0 ? 3.2 : 1.1));
      d.x += (W.x - d.x) * k;
      d.y += (W.y - d.y) * k;
      d.z += (W.z - d.z) * k;
      P.x += d.x;
      P.y += d.y;
      P.z += d.z;
      P.z = Math.min(P.z, w.max.z + 0.4);
      P.y = Math.min(w.max.y, Math.max(P.y, w.floor(P.x, P.z) + unit));
      for (const o of w.solids) {
        A.copy(P).sub(o.center);
        const l = A.length();
        const q = o.radius + unit;
        if (l < q) P.addScaledVector(A, (q - l) / (l + 0.01));
      }
      if (dt <= 0 || d.on === undefined) {
        d.on = 1;
        f.p.copy(P);
        f.v.copy(T).multiplyScalar(cruise);
        f.yaw = Math.atan2(-T.z, T.x);
        f.pitch = Math.asin(T.y) * 0.8;
      } else {
        B.copy(P).sub(f.p);
        f.p.addScaledVector(B, Math.min(1, dt * 6));
        B.divideScalar(Math.max(dt, 0.001)).multiplyScalar(Math.min(1, dt * 6));
        f.v.lerp(B, Math.min(1, dt * 3));
        const to = Math.atan2(-f.v.z, f.v.x) + 0.07 * Math.sin(t * 0.7 * d.q + d.k);
        const turn = wrap(to - f.yaw) * Math.min(1, dt * 4);
        f.yaw = wrap(f.yaw + turn);
        f.pitch += (Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)) * 0.85 - f.pitch) * Math.min(1, dt * 3);
        f.bend += (THREE.MathUtils.clamp(turn / dt, -1.6, 1.6) * -0.3 - f.bend) * Math.min(1, dt * 4);
        f.lean = (f.lean ?? 0) + (turn / dt - (f.lean ?? 0)) * Math.min(1, dt * 3);
      }
      f.phase += dt * ((f.v.length() / f.len) * 5.2 + 2) * (0.9 + d.q * 0.12);
      this.place(i, f, (f.lean ?? 0) * 2.2, 0.1 * Math.sin(t * 0.5 * d.q + d.k * 2));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.swim.needsUpdate = true;
  }
  override save() {
    return Object.assign(super.save(), { stream: [this.go, this.t] });
  }
  override restore(d: ReturnType<Stream["save"]>) {
    super.restore(d);
    [this.go, this.t] = d.stream;
  }
}
MAKERS.fusilier = Stream;
