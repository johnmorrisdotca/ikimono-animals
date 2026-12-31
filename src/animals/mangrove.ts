import * as THREE from "three";
import { type Fish, type MoveContext, type World, patch, registerSpecies, water } from "../engine/index.ts";
import { crab } from "./crustaceans/models.ts";
import { type Gait, move as crawl, spawn as settle } from "./crustaceans/crawl.ts";

const Y = new THREE.Vector3(0, 1, 0);
const N = new THREE.Vector3();
const Q = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp;
/** The mud that a habitat offers its land-going animals: a height above the water that they like, and how far they roam. */
export interface Bank {
  x: [number, number];
  z: [number, number];
}
export const banks = new WeakMap<World, Bank>();
const slope = (w: World, x: number, z: number, o: THREE.Vector3) => {
  const e = 0.3;
  return o.set(w.floor(x - e, z) - w.floor(x + e, z), 2 * e, w.floor(x, z - e) - w.floor(x, z + e)).normalize();
};

// ---------- Mudskippers ----------
const dry = (w: World, x: number, z: number) => {
  const y = w.floor(x, z) - water.uSurfaceY.value;
  return y > -0.1 && y < 1.5;
};
const free = (c: MoveContext, me: Fish, x: number, z: number) => {
  for (const o of c.shoal.fish) if (o !== me && Math.hypot(o.p.x - x, o.p.z - z) < me.len * 0.9) return false;
  return true;
};
function place(f: Fish, w: World, k: number, lift: number) {
  slope(w, f.p.x, f.p.z, N).lerp(Y, 0.25).normalize();
  Q.setFromUnitVectors(Y, N).multiply(Q2.setFromAxisAngle(Y, f.yaw)).multiply(Q2.setFromAxisAngle(Q3, lift));
  f.q!.slerp(Q, k);
}
const Q3 = new THREE.Vector3(0, 0, 1);
registerSpecies({
  id: "mudskipper",
  name: "Boddart's mudskipper",
  latin: "Boleophthalmus boddarti",
  group: "Pond and river",
  cm: 20,
  water: "brackish",
  temp: [22, 34],
  diet: "plants",
  temper: "nippy",
  speed: 0.8,
  zone: [0.9, 1],
  shape: "side",
  wave: 0.35,
  mood: "dart",
  most: 14,
  spawn(f, c) {
    const w = c.world;
    const b = banks.get(w) ?? { x: [w.min.x, w.max.x], z: [w.min.z, w.max.z] };
    const r = c.rnd;
    const d = f.data;
    let x = 0;
    let z = 0;
    for (let i = 0; i < 60; i++) {
      x = b.x[0] + (b.x[1] - b.x[0]) * r();
      z = b.z[0] + (b.z[1] - b.z[0]) * Math.sqrt(r());
      if (dry(w, x, z) && free(c, f, x, z)) break;
    }
    f.p.set(x, w.floor(x, z) + f.len * 0.07, z);
    f.yaw = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.9;
    f.q = new THREE.Quaternion();
    f.v.set(0, 0, 0);
    d.wait = r() * 6;
    d.hop = 0;
    d.left = 0;
    place(f, w, 1, 0.06);
  },
  move(f, c) {
    const d = f.data;
    const w = c.world;
    const b = banks.get(w);
    const dt = c.dt;
    const L = f.len;
    const r = c.rnd;
    if (!f.q) return false;
    if (dt <= 0) return true;
    const fright = f.react > 0 || f.scare > 0;
    if (fright && !d.was) {
      d.left = 3 + Math.floor(r() * 3);
      d.wait = 0;
      d.dir = f.yaw + (r() - 0.5) * 1.2;
    }
    d.was = fright ? 1 : 0;
    if (d.hop > 0) {
      // in the air: the tail throws it forward in a low arc
      d.hop = Math.max(0, d.hop - dt * (fright ? 3.6 : 2.7));
      const k = 1 - d.hop;
      const x = d.x0 + (d.x1 - d.x0) * k;
      const z = d.z0 + (d.z1 - d.z0) * k;
      const up = Math.sin(k * Math.PI) * L * 0.42;
      f.p.set(x, w.floor(x, z) + L * 0.07 + up, z);
      f.phase += dt * 16;
      f.v.set((d.x1 - d.x0) * 1.5, 0, (d.z1 - d.z0) * 1.5);
      f.bend = 0.5 * Math.sin(k * 6.28) * d.side;
      place(f, w, Math.min(1, dt * 14), 0.42 * Math.cos(k * Math.PI));
      if (d.hop === 0 && w.floor(x, z) < water.uSurfaceY.value + 0.06) c.shoal.onSplash?.(f.p, L * 0.25);
      return true;
    }
    f.v.set(0, 0, 0);
    f.bend *= 1 - Math.min(1, dt * 4);
    d.wait -= dt;
    const turn = Math.atan2(Math.sin((d.dir ?? f.yaw) - f.yaw), Math.cos((d.dir ?? f.yaw) - f.yaw));
    f.yaw += turn * Math.min(1, dt * 5);
    f.p.y = w.floor(f.p.x, f.p.z) + L * (0.07 + 0.008 * Math.sin(c.time * 2.1 + f.len * 90));
    place(f, w, Math.min(1, dt * 6), 0.05 + 0.07 * Math.max(0, Math.sin(c.time * 0.4 + f.len * 50)));
    if (d.wait > 0) return true;
    if (d.left <= 0) {
      d.left = 1 + Math.floor(r() * 4);
      d.wait = 1.5 + r() * 7;
      d.dir = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 1.3;
      return true;
    }
    if (Math.abs(turn) > 0.35) return true;
    const far = L * (1.0 + r() * (fright ? 1.6 : 0.8));
    const x = f.p.x + Math.cos(f.yaw) * far;
    const z = f.p.z - Math.sin(f.yaw) * far;
    if (!dry(w, x, z) || (b && (x < b.x[0] || x > b.x[1] || z < b.z[0] || z > b.z[1])) || !free(c, f, x, z)) {
      d.dir = f.yaw + 1.4 + r() * 2.4;
      d.wait = 0.15 + r() * 0.3;
      return true;
    }
    d.left--;
    d.x0 = f.p.x;
    d.z0 = f.p.z;
    d.x1 = x;
    d.z1 = z;
    d.hop = 1;
    d.side = r() < 0.5 ? -1 : 1;
    d.wait = fright ? 0.02 : 0.12 + r() * 0.7;
    return true;
  },
});

// ---------- Crabs that live above and below the tide line ----------
const GAIT: Gait = { sideways: true, walk: 0.8, run: 3, stride: 0.1, rest: [1.2, 7], fright: "run", waves: true };
const first = settle(GAIT);
const walk = crawl(GAIT);
const beaches = new WeakMap<World, World>();
/** The same world, with its bounds moved to the bank. */
function ashore(w: World): World {
  let o = beaches.get(w);
  if (o) return o;
  const b = banks.get(w);
  if (!b) return w;
  o = Object.create(w) as World;
  o.min = new THREE.Vector3(b.x[0], 0, b.z[0]);
  o.max = new THREE.Vector3(b.x[1], water.uSurfaceY.value + 3, b.z[1]);
  beaches.set(w, o);
  return o;
}
const mix = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1));
const ss = THREE.MathUtils.smoothstep;
registerSpecies({
  id: "mangrovecrab",
  name: "Red-clawed mangrove crab",
  latin: "Perisesarma bidens",
  group: "Crabs, shrimp and lobsters",
  cm: 11,
  water: "brackish",
  temp: [20, 33],
  diet: "plants",
  temper: "nippy",
  speed: GAIT.walk,
  zone: [0, 0],
  shape: "side",
  wave: 0.571,
  mood: "flare",
  most: 16,
  model: () =>
    crab({
      rough: 0.45,
      mottle: 0.45,
      spots: ["#3f6a6a", 90, 0.45, 0.6],
      shell: (p, up) => mix(up > 0 ? "#2a2a26" : "#8a7a60", "#4c5a4c", Math.sin(p.x * 60 + p.z * 40) * 0.3 + 0.3),
      claw: (_p, t) => mix("#b8371c", "#e2894a", t * 0.7),
      leg: (_p, t) => mix("#4a3a2c", "#7a4a34", ss(t, 0.4, 1)),
    }),
  spawn(f, c) {
    const w = c.world;
    const k = c as { world: World };
    k.world = ashore(w);
    first(f, c);
    k.world = w;
  },
  move(f, c) {
    const w = c.world;
    const k = c as { world: World };
    k.world = ashore(w);
    const y = walk(f, c);
    k.world = w;
    return y;
  },
});

// ---------- Archerfish ----------
const G = 9;
const DROPS = 46;
/** One thin jet of water, shot from the mouth of an archerfish at a leaf. Only one fish shoots at a time. */
export class Jet {
  readonly mesh: THREE.InstancedMesh;
  private t = 9;
  private life = 0;
  private readonly p = new THREE.Vector3();
  private readonly v = new THREE.Vector3();
  private readonly M = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly d = new THREE.Vector3();
  private readonly o = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  readonly tips: THREE.Vector3[];
  readonly mouth = new THREE.Vector3();
  busy = 0;
  constructor(tips: THREE.Vector3[]) {
    this.tips = tips;
    this.mesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      patch(
        new THREE.MeshPhysicalMaterial({
          color: "#f4fbff",
          roughness: 0.08,
          envMapIntensity: 1.6,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        }),
        { key: "spit", emissive: "totalEmissiveRadiance += vec3(.22,.24,.23);" },
      ),
      DROPS,
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 6;
  }
  /** The speed that carries water from a to b under gravity in `T` seconds. */
  fire(a: THREE.Vector3, b: THREE.Vector3) {
    const T = (this.life = 0.3 + a.distanceTo(b) * 0.035);
    this.p.copy(a);
    this.v.copy(b).sub(a).divideScalar(T);
    this.v.y += (G * T) / 2;
    this.t = 0;
    this.mesh.visible = true;
  }
  tick(dt: number) {
    this.busy = Math.max(0, this.busy - dt);
    if (!this.mesh.visible) return;
    this.t += dt * 0.55;
    if (this.t > this.life + 1.1) {
      this.mesh.visible = false;
      return;
    }
    for (let i = 0; i < DROPS; i++) {
      let u = this.t - (i / DROPS) * 0.42;
      const j = Math.sin(i * 12.9) * 0.5;
      const k = Math.sin(i * 78.2) * 0.5;
      let r = 0.02 + 0.016 * Math.abs(j);
      let long = 3.6;
      if (u < 0) r = 0;
      if (u <= this.life) {
        this.o.copy(this.p).addScaledVector(this.v, u);
        this.o.y -= (G * u * u) / 2;
        this.d.copy(this.v);
        this.d.y -= G * u;
        this.o.x += j * u * 0.22;
        this.o.y += k * u * 0.18;
      } else {
        const e = u - this.life;
        u = this.life;
        this.o.copy(this.p).addScaledVector(this.v, u);
        this.o.y -= (G * u * u) / 2 + G * 0.55 * e * e - k * e * 2.2;
        this.o.x += j * e * 2.6;
        this.o.z += k * e * 1.6;
        this.d.set(j, -1, k);
        long = 1.6;
        r *= 0.85;
        if (this.o.y < water.uSurfaceY.value) r = 0;
      }
      this.q.setFromUnitVectors(Y, this.d.normalize());
      this.mesh.setMatrixAt(i, this.M.compose(this.o, this.q, this.s.set(r, r * long, r)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export const jets = new WeakMap<World, Jet>();
registerSpecies({
  id: "archerfish",
  name: "Banded archerfish",
  latin: "Toxotes jaculatrix",
  group: "Pond and river",
  cm: 20,
  water: "brackish",
  temp: [23, 31],
  diet: "meat",
  temper: "calm",
  speed: 0.5,
  zone: [0.3, 0.82],
  shape: "side",
  wave: 0.35,
  school: 0.3,
  mood: "dart",
  most: 12,
  /** Now and then one stops under a leaf, tilts up and shoots. */
  move(f, c) {
    const J = jets.get(c.world);
    const d = f.data;
    const dt = c.dt;
    const S = water.uSurfaceY.value;
    if (!J || dt <= 0) return false;
    d.shot ??= 4 + c.rnd() * 30;
    f.p.y = Math.min(f.p.y, S - f.len * 0.24);
    if (c.world.floor(f.target.x, f.target.z) > S - f.len) f.target.x *= 0.7;
    if (c.world.floor(f.p.x, f.p.z) > S - f.len) {
      f.target.set(-Math.sign(f.p.x) * 2, S - f.len * 1.6, f.p.z + 1);
      f.next = 4;
      f.p.x -= Math.sign(f.p.x) * dt * f.len * 0.8;
    } // no fish on the bank
    d.shot -= dt;
    if (f.react > 0 || f.scare > 0) {
      d.aim = 0;
      return false;
    }
    if (!d.aim) {
      if (d.shot > 0 || J.busy > 0) return false;
      let best = -1;
      let near = 1e9;
      J.tips.forEach((t, i) => {
        const q = Math.abs(Math.abs(t.x - f.p.x) - 2.6) + Math.abs(t.z - f.p.z) * 0.5 + Math.max(0, t.y - S - 4) * 0.6;
        if (q < near) {
          near = q;
          best = i;
        }
      });
      if (best < 0 || near > 5) {
        d.shot = 5;
        return false;
      }
      d.aim = 1;
      d.tip = best;
      d.k = 0;
      J.busy = 7;
    }
    const T = J.tips[d.tip];
    const side = Math.sign(T.x - f.p.x) || 1;
    d.k += dt;
    const want = side > 0 ? Math.atan2(-(T.z - f.p.z) * 0.5, 2.6) : Math.PI - Math.atan2(-(T.z - f.p.z) * 0.5, 2.6);
    const y = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
    f.yaw += y * Math.min(1, dt * 3);
    const lift = S - f.len * 0.3;
    f.v.multiplyScalar(1 - Math.min(1, dt * 3));
    f.p.addScaledVector(f.v, dt);
    f.p.y += clamp((lift - f.p.y) * 2, -1.2, 1.2) * dt;
    f.pitch += ((d.k > 1 ? 0.72 : 0.15) - f.pitch) * Math.min(1, dt * 3);
    f.phase += dt * 5;
    f.bend *= 1 - Math.min(1, dt * 3);
    if (d.aim === 1 && d.k > 2.4 && Math.abs(lift - f.p.y) < f.len * 0.3) {
      d.aim = 2;
      d.k = 1.4;
      J.mouth.set(
        f.p.x + Math.cos(f.yaw) * Math.cos(f.pitch) * f.len * 0.48,
        f.p.y + Math.sin(f.pitch) * f.len * 0.48,
        f.p.z - Math.sin(f.yaw) * Math.cos(f.pitch) * f.len * 0.48,
      );
      J.fire(J.mouth, T);
    } else if ((d.aim === 2 && d.k > 2.6) || d.k > 6) {
      d.aim = 0;
      d.shot = 20 + c.rnd() * 34;
      f.next = 0;
      J.busy = 9 + c.rnd() * 14;
    }
    return true;
  },
});
