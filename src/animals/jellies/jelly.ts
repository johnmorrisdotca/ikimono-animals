import * as THREE from "three";
import {
  type Fish,
  MAKERS,
  type MoveContext,
  PIXELS,
  registerSpecies,
  Shoal,
  type Species,
  water,
  type World,
} from "../../engine/index.ts";
import { type Build, FRAG, lamps, NODES, shape, VERT } from "./bell.ts";
export { lamps, type Kind, type Build } from "./bell.ts";

export const BUILDS: Record<string, Build> = {};
interface Rope {
  p: Float32Array;
  up: THREE.Vector3;
  want: THREE.Vector3;
  spin: number;
  ready: boolean;
  flash: number;
  idle: number;
}
const ropes = new WeakMap<Fish, Rope>();
const Q = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);
const M = new THREE.Matrix4();
const S = new THREE.Vector3();
const t1 = new THREE.Vector3();
const t2 = new THREE.Vector3();
const ropeOf = (f: Fish) => {
  let r = ropes.get(f);
  if (!r) {
    r = {
      p: new Float32Array(NODES * 3),
      up: new THREE.Vector3(Math.sin(f.phase * 7) * 0.35, 1, Math.cos(f.phase * 5) * 0.2).normalize(),
      want: new THREE.Vector3(),
      spin: f.phase,
      ready: false,
      flash: 0,
      idle: f.phase * 4,
    };
    ropes.set(f, r);
  }
  return r;
};
const beat = (ph: number) => {
  const a = 0.5 + 0.5 * Math.sin(ph + 0.75 * Math.cos(ph));
  return a * a;
};
/** Lets the rope follow the bell: it sinks a little, drifts with the water and never stretches. */
function drag(r: Rope, f: Fish, b: Build, dt: number, t: number) {
  const P = r.p;
  const seg = (b.reach * f.len) / (NODES - 1);
  const low = b.kind === 5 ? 0.08 : b.kind === 6 ? 0 : b.high * 0.3;
  const cur = water.uCurrent.value;
  P[0] = f.p.x - r.up.x * low * f.len;
  P[1] = f.p.y - r.up.y * low * f.len;
  P[2] = f.p.z - r.up.z * low * f.len;
  if (!r.ready) {
    for (let i = 1; i < NODES; i++) {
      P[i * 3] = P[0] - r.up.x * seg * i;
      P[i * 3 + 1] = P[1] - r.up.y * seg * i;
      P[i * 3 + 2] = P[2] - r.up.z * seg * i;
    }
    r.ready = true;
  }
  for (let i = 1; i < NODES; i++) {
    const k = i * 3;
    const j = k - 3;
    P[k] += Math.sin(t * 0.31 + i * 0.33 + f.data.seed) * dt * 0.05 * cur * f.len;
    P[k + 1] -= dt * 0.055 * f.len;
    P[k + 2] += Math.cos(t * 0.27 + i * 0.29 + f.data.seed) * dt * 0.035 * cur * f.len;
    if (i < 4) {
      const s = Math.min(1, dt * (5 - i));
      P[k] += (P[j] - r.up.x * seg - P[k]) * s;
      P[k + 1] += (P[j + 1] - r.up.y * seg - P[k + 1]) * s;
      P[k + 2] += (P[j + 2] - r.up.z * seg - P[k + 2]) * s;
    }
    const x = P[k] - P[j];
    const y = P[k + 1] - P[j + 1];
    const z = P[k + 2] - P[j + 2];
    const d = Math.max(1e-5, Math.hypot(x, y, z));
    const q = seg / d;
    P[k] = P[j] + x * q;
    P[k + 1] = P[j + 1] + y * q;
    P[k + 2] = P[j + 2] + z * q;
  }
}
function swim(b: Build) {
  return (f: Fish, c: MoveContext) => {
    const r = ropeOf(f);
    const w = c.world;
    const dt = c.dt;
    const len = f.len;
    const t = c.time;
    f.data.seed ??= f.phase * 9;
    const hurry = f.react > 0 ? 2.3 : f.scare > 0 ? 1.8 : 1;
    r.flash = Math.max(0, r.flash - dt * 0.45);
    if (f.react > 0 && f.data.was !== 1) {
      r.flash = 1;
      f.data.was = 1;
    }
    if (f.react <= 0) f.data.was = 0;
    if (b.kind === 3 && (r.idle -= dt) < 0) {
      r.idle = 14 + c.rnd() * 16;
      r.flash = 0.8;
    }
    if (b.kind === 5) {
      // blown along by the wind on its sail
      const Ys = water.uSurfaceY.value;
      const dir = (f.data.dir ??= 1);
      const near = f.react > 0 ? 0.06 * Math.sin(f.react * 5) : 0;
      f.p.x += dir * dt * len * 0.045;
      f.p.z += Math.sin(t * 0.1 + f.data.seed) * dt * 0.03;
      if (f.p.x > w.max.x + len) {
        f.p.x = w.min.x - len;
        r.ready = false;
      }
      const wave = 0.07 * Math.sin(f.p.x * 0.9 + f.p.z * 0.5 + t * 1.1) + 0.045 * Math.sin(f.p.x * 2.1 - f.p.z * 0.8 - t * 1.6);
      f.p.y = Ys + len * 0.035 + wave * 0.8;
      f.phase += dt;
      r.up.set(Math.sin(t * 0.9 + f.data.seed) * 0.07, 1, Math.cos(t * 0.7 + f.data.seed) * 0.1 + near).normalize();
      r.spin = 0.25 * Math.sin(f.data.seed * 3) + 0.15 * Math.sin(t * 0.13 + f.data.seed);
      drag(r, f, b, dt, t);
      return true;
    }
    if ((f.next < 0 && f.react <= 0) || f.p.distanceToSquared(f.target) < len * len) {
      const nw = (w.max.x - w.min.x) * (w.narrow ?? 1) * 0.5;
      const z = c.shoal.s.zone;
      const h = w.max.y - w.min.y;
      const lane = THREE.MathUtils.clamp((f.data.home ??= c.rnd() * 2 - 1) + (c.rnd() * 2 - 1) * 0.22, -1, 1);
      f.target.set(
        (w.min.x + w.max.x) / 2 + lane * nw,
        w.min.y + h * (z[0] + (z[1] - z[0]) * c.rnd()),
        w.min.z + (w.max.z - w.min.z) * c.rnd(),
      );
      f.next = 12 + c.rnd() * 22;
    }
    t1.copy(f.target).sub(f.p);
    const deep = t1.y;
    t1.normalize();
    if (b.kind === 6) t1.y = t1.y * 0.8 + 0.15;
    else t1.y = Math.max(0.42, t1.y + 0.75); // bells point up or sideways, seldom down
    for (const s of c.shoals)
      for (const o of s.fish)
        if (o !== f && Math.abs(o.p.x - f.p.x) < len * 2) {
          t2.copy(f.p).sub(o.p);
          const d = t2.length();
          const R = (o.len + len) * 0.62;
          if (d < R && d > 1e-4) {
            t1.addScaledVector(t2, (1.2 * (1 - d / R)) / d);
            f.v.addScaledVector(t2, (dt * len * 0.25 * (1 - d / R)) / d);
          }
        }
    r.want.lerp(t1.normalize(), Math.min(1, dt * 0.8));
    r.up.lerp(r.want, Math.min(1, dt * 0.35 * hurry)).normalize();
    r.spin += dt * 0.05 * Math.sin(f.data.seed);
    const a = beat(f.phase - 0.8);
    const rest = b.kind === 6 || deep > -len ? 1 : 0.55;
    f.phase += ((dt * Math.PI * 2) / b.beat) * hurry * rest * (0.9 + 0.2 * Math.sin(f.data.seed));
    const push = Math.max(0, beat(f.phase - 0.8) - a) / Math.max(dt, 1e-4);
    if (b.kind === 6) f.v.addScaledVector(r.up, dt * len * 0.22 * hurry);
    else {
      f.v.addScaledVector(r.up, push * dt * len * 0.55 * (0.6 + b.squeeze));
      f.v.y -= dt * len * (deep < 0 ? 0.13 : 0.055);
    }
    f.v.multiplyScalar(Math.exp(-dt * (b.kind === 6 ? 1.1 : 0.95)));
    f.p.addScaledVector(f.v, dt);
    f.p.x += Math.sin(t * 0.12 + f.p.y * 0.3) * dt * 0.04 * water.uCurrent.value;
    const e = len * 0.6;
    const hold = (v: number, lo: number, hi: number, k: "x" | "y" | "z") => {
      if (v < lo + e) f.v[k] += dt * (lo + e - v) * 0.5;
      else if (v > hi - e) f.v[k] -= dt * (v - hi + e) * 0.5;
    };
    hold(f.p.x, w.min.x, w.max.x, "x");
    hold(f.p.z, w.min.z, w.max.z, "z");
    hold(f.p.y, Math.max(w.min.y, w.floor(f.p.x, f.p.z)), Math.min(w.max.y, water.uSurfaceY.value), "y");
    for (const o of w.solids) {
      t2.copy(f.p).sub(o.center);
      const d = t2.length();
      const R = o.radius + len * 0.6;
      if (d < R) f.v.addScaledVector(t2, (dt * 0.8 * (1 - d / R)) / (d + 0.01));
    }
    drag(r, f, b, dt, t);
    return true;
  };
}
/** Spreads them over the whole water at the start, each at its own depth. */
const scatter = (b: Build) => (f: Fish, c: MoveContext) => {
  const w = c.world;
  const i = c.shoal.fish.indexOf(f);
  const u = ((i < 0 ? c.rnd() : i) * 0.618034 + c.rnd() * 0.12 + 0.31) % 1;
  const z = c.shoal.s.zone;
  f.data.home = (u - 0.5) * 1.9;
  f.p.x = w.min.x + (w.max.x - w.min.x) * (0.5 + (u - 0.5) * 0.92 * (w.narrow ?? 1));
  if (b.kind !== 5) f.p.y = w.min.y + (w.max.y - w.min.y) * (z[0] + (z[1] - z[0]) * c.rnd());
  f.p.z = w.min.z + (w.max.z - w.min.z) * c.rnd();
  f.target.copy(f.p);
  f.v.set(0, 0, 0);
};
export class Jellies extends Shoal {
  private tex!: THREE.DataTexture;
  private solid!: THREE.InstancedMesh;
  private order: Fish[] = [];
  constructor(id: string, count: number, world: World, seed: number, cap?: number) {
    super(id, count, world, seed, cap);
  }
  protected override async build() {
    const b = BUILDS[this.s.id];
    this.tex = new THREE.DataTexture(new Float32Array(NODES * this.cap * 4), NODES, this.cap, THREE.RGBAFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
    const col = (h: string) => ({ value: new THREE.Color(h) });
    const uniforms = {
      ...water,
      ...lamps,
      uPx: PIXELS,
      tRope: { value: this.tex },
      uKind: { value: b.kind },
      uHigh: { value: b.high },
      uRound: { value: b.round },
      uSqueeze: { value: b.squeeze },
      uReach: { value: b.reach },
      uBody: { value: b.body },
      uSkin: col(b.skin),
      uMark: col(b.mark),
      uLimb: col(b.limb),
      uArm: col(b.arm),
    };
    const m = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG(),
      transparent: true,
      forceSinglePass: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    return { geo: shape(b), m };
  }
  override async load() {
    await super.load();
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.mesh.renderOrder = 3;
    // After the see-through picture, mark where the bells are, so lens blur and sunbeams treat them as bodies.
    const g = this.mesh.geometry;
    const d = new THREE.BufferGeometry();
    for (const k of ["position", "aJ", "aK", "aSwim", "aTint"]) d.setAttribute(k, g.getAttribute(k));
    const all = g.getIndex()!;
    const [ra, rs] = BUILDS[this.s.id].rings ?? [64, 16];
    const n = ra * rs * 6;
    d.setIndex(new THREE.BufferAttribute(all.array.slice(all.count - n), 1));
    this.solid = new THREE.InstancedMesh(
      d,
      new THREE.ShaderMaterial({
        uniforms: (this.mesh.material as THREE.ShaderMaterial).uniforms,
        vertexShader: VERT,
        fragmentShader: "void main(){ gl_FragColor = vec4(1.); }",
        colorWrite: false,
        transparent: true,
        side: THREE.DoubleSide,
      }),
      this.cap,
    );
    this.solid.instanceMatrix = this.mesh.instanceMatrix;
    this.solid.frustumCulled = false;
    this.solid.renderOrder = 9;
    this.mesh.add(this.solid);
    this.lay();
    return this;
  }
  override update(dt: number, others: Shoal[]) {
    super.update(dt, others);
    if (this.solid) this.lay();
  }
  protected override place() {
    /* laid out together in lay() */
  }
  /** Writes the animals from back to front, because see-through things must be painted in that order. */
  private lay() {
    const F = this.order;
    F.length = 0;
    for (const f of this.fish) F.push(f);
    F.sort((a, b) => a.p.z - b.p.z);
    const T = this.tex.image.data as Float32Array;
    F.forEach((f, i) => {
      const r = ropeOf(f);
      f.data.seed ??= f.phase * 9;
      if (!r.ready) drag(r, f, BUILDS[this.s.id], 0, 0);
      Q.setFromUnitVectors(Y, r.up);
      Q.multiply(Q2.setFromAxisAngle(Y, r.spin));
      if (f.dying !== undefined) S.setScalar(f.len * Math.max(0.6, 1 - f.dying * 0.04));
      else S.setScalar(f.len);
      this.mesh.setMatrixAt(i, M.compose(f.p, Q, S));
      this.swim.setXYZW(i, f.phase, i, r.flash, 0);
      for (let k = 0; k < NODES; k++) for (let q = 0; q < 3; q++) T[(i * NODES + k) * 4 + q] = r.p[k * 3 + q];
    });
    this.mesh.instanceMatrix.needsUpdate = this.swim.needsUpdate = this.tex.needsUpdate = true;
    this.mesh.count = this.solid.count = F.length;
  }
  override pick(ray: THREE.Ray) {
    let best: { i: number; d: number } | null = null;
    this.fish.forEach((f, i) => {
      const d = t1.copy(f.p).sub(ray.origin).dot(ray.direction);
      if (d > 0 && ray.at(d, t2).distanceTo(f.p) < f.len * 0.55 && (!best || d < best.d)) best = { i, d };
    });
    return best as { i: number; d: number } | null;
  }
  override dispose() {
    super.dispose();
    this.tex?.dispose();
    this.solid?.geometry.dispose();
    (this.solid?.material as THREE.Material | undefined)?.dispose();
  }
}
export function jelly(s: Omit<Species, "shape" | "group" | "water" | "diet" | "temper" | "speed"> & Partial<Species>, b: Build) {
  BUILDS[s.id] = b;
  MAKERS[s.id] = Jellies as unknown as typeof Shoal;
  registerSpecies({
    shape: "body",
    group: "Jellyfish",
    water: "salt",
    diet: "plankton",
    temper: "calm",
    speed: 0.1,
    mood: "shiver",
    most: 40,
    move: swim(b),
    spawn: scatter(b),
    ...s,
  });
}
