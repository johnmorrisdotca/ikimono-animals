import * as THREE from "three";
import * as M from "./small.ts";
import { pistolshrimp } from "../crustaceans/models.ts";
import { type Fish, type MoveContext, type Shoal, type World, registerSpecies } from "../../engine/index.ts";

/** Animals that live off, on or with another: cleaner wrasses and their station, remoras, pilot fish, and gobies with their shrimp. */
type V = THREE.Vector3;
const { sin, cos, min, max, PI } = Math;
const wrap = (a: number) => Math.atan2(sin(a), cos(a));
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const frac = (n: number) => {
  const s = sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** A point on an animal, from its own lengths ahead, up and sideways. */
const on = (f: Fish, x: number, y: number, z: number, o: V) =>
  o
    .set(x, y, z)
    .applyQuaternion(f.q ? Q.copy(f.q) : Q.setFromEuler(E.set(f.roll ?? 0, f.yaw, f.pitch, "YZX")))
    .multiplyScalar(f.len)
    .add(f.p);
/** Eases an animal to a place, facing where it goes, or `yaw` once it is there. */
function go(f: Fish, to: V, dt: number, speed: number, yaw?: number, pitch = 0) {
  A.copy(to).sub(f.p);
  const d = A.length();
  const v = min(speed, d * 3.2);
  A.setLength(v || 1e-6);
  f.v.lerp(A, min(1, dt * 5));
  f.p.addScaledVector(f.v, dt);
  const moving = f.v.length() > speed * 0.22;
  const y = moving || yaw === undefined ? Math.atan2(-f.v.z, f.v.x) : yaw;
  const r = wrap(y - f.yaw);
  if (f.v.length() > 1e-3 || yaw !== undefined) f.yaw = wrap(f.yaw + r * min(1, dt * 6));
  f.bend += (THREE.MathUtils.clamp(r, -1, 1) * -0.25 - f.bend) * min(1, dt * 5);
  f.pitch += ((moving ? THREE.MathUtils.clamp(Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)), -0.8, 0.8) : pitch) - f.pitch) * min(1, dt * 5);
  f.phase += dt * (5 + min(14, (f.v.length() / f.len) * 5));
  return d;
}
const add = (
  id: string,
  name: string,
  latin: string,
  cm: number,
  model: () => Promise<import("../../engine").Model>,
  move: (f: Fish, c: MoveContext) => boolean,
  x: Partial<import("../../engine").Species>,
) =>
  registerSpecies({
    id,
    name,
    latin,
    cm,
    group: "Partners",
    water: "salt",
    temp: [18, 30],
    diet: "meat",
    temper: "calm",
    speed: 1.1,
    zone: [0.1, 0.5],
    shape: "side",
    wave: 0.5,
    most: 12,
    model,
    move,
    ...x,
  });
const stations = new WeakMap<World, V>();
export function station(c: { world: World; shoals: Shoal[] }) {
  const w = c.world;
  let s = stations.get(w);
  if (s) return s;
  const cx = (w.min.x + w.max.x) / 2;
  const hw = (w.max.x - w.min.x) / 2;
  let best = -1e9;
  s = new THREE.Vector3(cx, w.floor(cx, 0) + 1, 0);
  const at = (x: number, z: number, more: number) => {
    const l = w.land?.(x, z, 0);
    if (!l) return;
    const room = w.max.y - l.p.y;
    const score =
      more + (l.rock ? 1.2 : 0) + min(l.p.y - w.floor(x, z), 2.4) * 0.8 + min(0, room - 3.4) * 2 - (Math.abs(x - cx) / hw) * 0.9 + z * 0.05;
    if (score > best) {
      best = score;
      s!.copy(l.p);
    }
  };
  const shrimp = c.shoals.find((q) => q.s.id === "cleanershrimp");
  shrimp?.fish.forEach((f) => at(f.p.x, f.p.z, 1));
  for (let i = 0; i < 60; i++)
    at(cx + hw * 0.7 * (frac(i) * 2 - 1), THREE.MathUtils.lerp(max(w.min.z, -4), w.max.z - 1.2, frac(i + 90)), 0);
  stations.set(w, s);
  return s;
}
const flat = (s: Shoal) => s.s.shape === "plan" || /turtle|manta|ray/.test(s.s.id);
export function guest(me: Shoal, shoals: Shoal[]) {
  const d = me.fish[0]?.data;
  if (!d?.sp) return null;
  const s = shoals[d.sp - 1];
  const f = s?.fish[d.who];
  return f && f.dying === undefined ? { s, f } : null;
}
add(
  "cleanerwrasse",
  "Cleaner wrasse",
  "Labroides dimidiatus",
  10,
  M.cleanerwrasse,
  (f, c) => {
    const i = c.shoal.fish.indexOf(f);
    const g = guest(c.shoal, c.shoals);
    const p = station(c);
    const d = f.data;
    const t = c.time + f.len * 37 + i * 2.1;
    const held = g && c.shoal.fish[0].data.on;
    if (f.react > 0) return false;
    if (held) {
      const wide = flat(g.s);
      const k = Math.floor(t / 1.5);
      const s = (i % 2 ? 1 : -1) * (frac(k * 3 + i) < 0.75 ? 1 : -1);
      const x = -0.28 + 0.7 * frac(k + i * 17);
      const h = frac(k * 7 + i * 5); // a new place on the fish every second and a half
      if (wide) on(g.f, x * 0.7, 0.07 + 0.02 * sin(t * 5), s * 0.28 * h, B);
      else on(g.f, x, (h - 0.5) * 0.26, s * (0.085 + (f.len / g.f.len) * 0.16), B);
      B.y += sin(t * 9) * f.len * 0.05;
      go(f, B, c.dt, max(g.f.len * 0.5, f.len * 5), g.f.yaw + (h < 0.5 ? 0.5 : -0.4) * s, wide ? -0.5 : (h - 0.5) * 0.8);
      return true;
    }
    const r = 0.55 + f.len * 1.2;
    B.set(
      p.x + sin(t * 0.5 + i * 2.2) * r,
      p.y + f.len * 1.3 + 0.35 + sin(t * 2.6) * f.len * 0.9 + 0.25 * frac(i),
      p.z + cos(t * 0.37 + i * 1.7) * r * 0.7,
    );
    if (B.y > c.world.max.y) B.y = c.world.max.y;
    d.x = 0;
    go(f, B, c.dt, f.len * 3.2, undefined);
    return true;
  },
  {
    cm: 10,
    mood: "dart",
    spawn(f, c) {
      const w = c.world;
      f.len *= max(1, min(1.7, 0.042 / w.unitsPerCm));
    },
  },
);

/* Remoras hold on under sharks, whale sharks, mantas and turtles; pilot fish swim just ahead of the largest. */
const HOSTS: [id: string, each: number][] = [
  ["whaleshark", 4],
  ["manta", 2],
  ["humpback", 2],
  ["hammerhead", 1],
  ["greyreef", 1],
  ["nurseshark", 1],
  ["zebrashark", 1],
  ["bronzewhaler", 1],
  ["turtle", 1],
  ["sandtiger", 1],
  ["blacktip", 1],
  ["eagleray", 1],
  ["stingray", 1],
];
const PILOT = ["whaleshark", "manta", "hammerhead", "bronzewhaler", "greyreef"];
const under = new WeakMap<THREE.BufferGeometry, Map<number, number>>();
const feel = new THREE.Raycaster();
const solid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
/** How far below its middle an animal's skin is, felt from underneath so that fins at the side do not count. */
function belly(g: THREE.BufferGeometry, x: number) {
  let t = under.get(g);
  if (!t) under.set(g, (t = new Map()));
  let y = t.get(x);
  if (y === undefined) {
    solid.geometry = g;
    feel.set(A.set(x, -1, 0.001), B.set(0, 1, 0));
    y = feel.intersectObject(solid, false)[0]?.point.y ?? -0.05;
    t.set(x, y);
  }
  return y;
}
add(
  "remora",
  "Remora",
  "Echeneis naucrates",
  45,
  M.remora,
  (f, c) => {
    let n = c.shoal.fish.indexOf(f);
    for (let lap = 0; lap < 2; lap++)
      for (const [id, each] of HOSTS) {
        const s = c.shoals.find((q) => q.s.id === id);
        if (!s?.mesh) continue;
        const seats = s.fish.length * each;
        if (n >= seats) {
          n -= seats;
          continue;
        }
        const h = s.fish[n % s.fish.length];
        const k = Math.floor(n / s.fish.length);
        if (!h || h.dying !== undefined) return false;
        const x = [0.1, -0.08, 0.2, -0.18][k % 4];
        const side = [0.0, 0.028, -0.03, 0.02][k % 4];
        f.len = min(f.len, h.len * 0.32);
        const thick = (f.len / h.len) * 0.066;
        on(h, x, belly(s.mesh.geometry, x) * 0.97 - thick, side, B);
        f.p.copy(B);
        (f.q ??= new THREE.Quaternion()).setFromEuler(E.set(h.roll ?? 0, h.yaw, h.pitch, "YZX"));
        f.yaw = h.yaw;
        f.pitch = h.pitch;
        f.v.copy(h.v).multiplyScalar(f.len / h.len);
        f.phase += c.dt * 4;
        f.bend = h.bend * 0.5;
        return true;
      }
    f.q = undefined;
    return false;
  },
  { most: 16, zone: [0.2, 0.8] },
);
add(
  "pilotfish",
  "Pilot fish",
  "Naucrates ductor",
  32,
  M.pilotfish,
  (f, c) => {
    const s = PILOT.map((id) => c.shoals.find((q) => q.s.id === id)).find((q) => q?.fish.length);
    const h = s?.fish[0];
    if (!h || h.dying !== undefined || f.react > 0) return false;
    const i = c.shoal.fish.indexOf(f);
    const t = c.time * 0.7 + i * 2.4;
    on(
      h,
      0.56 + 0.1 * frac(i) + 0.03 * sin(t),
      (frac(i + 7) - 0.62) * 0.24 + 0.015 * sin(t * 1.7),
      (frac(i + 13) - 0.5) * 0.3 + 0.02 * cos(t * 1.3),
      B,
    );
    f.v.copy(h.v);
    f.p.addScaledVector(h.v, c.dt).lerp(B, min(1, c.dt * 2.2));
    if (f.p.distanceTo(B) > h.len) f.p.lerp(B, min(1, c.dt * 2));
    f.yaw = wrap(f.yaw + wrap(h.yaw + 0.12 * sin(t) - f.yaw) * min(1, c.dt * 3));
    f.pitch += (h.pitch - f.pitch) * min(1, c.dt * 3);
    f.phase += c.dt * 9;
    f.bend = h.bend;
    return true;
  },
  { most: 14, zone: [0.3, 0.8] },
);

/* A nearly blind shrimp keeps the burrow open, the goby keeps watch at the door, and one feeler always touches its tail. */
interface Burrow {
  p: V;
  yaw: number;
}
const burrows = new WeakMap<World, Burrow[]>();
export function burrow(w: World, i: number) {
  let L = burrows.get(w);
  if (!L) burrows.set(w, (L = []));
  for (let k = L.length; k <= i; k++) {
    const cx = (w.min.x + w.max.x) / 2;
    const hw = (w.max.x - w.min.x) / 2;
    let p = new THREE.Vector3(cx, w.floor(cx, w.max.z - 1), w.max.z - 1);
    for (let j = 0; j < 40; j++) {
      const x = cx + hw * 0.8 * (frac(k * 50 + j + 17) * 2 - 1);
      const z = w.max.z - 0.5 - 3.2 * frac(k * 50 + j + 900);
      const l = w.land?.(x, z, 0);
      if (l?.rock || L.some((o) => Math.hypot(o.p.x - x, o.p.z - z) < 2.5)) continue;
      p = new THREE.Vector3(x, w.floor(x, z), z);
      break;
    }
    L.push({ p, yaw: (frac(k + 40) - 0.5) * 1.1 + (frac(k + 3) < 0.5 ? 0 : PI) });
  }
  return L[i];
}
const alarm = (b: Burrow, c: MoveContext) =>
  c.shoals.some((s) => s.s.cm > 60 && s.fish.some((q) => q.len < 60 && q.p.distanceTo(b.p) < 1.0 + q.len * 0.45));
const bigger = (f: Fish, w: World) => {
  f.len *= max(1, min(1.8, 0.06 / w.unitsPerCm));
};
add(
  "shrimpgoby",
  "Shrimp goby",
  "Amblyeleotris guttata",
  9,
  M.shrimpgoby,
  (f, c) => {
    const b = burrow(c.world, c.shoal.fish.indexOf(f));
    const d = f.data;
    const hide = f.react > 0 || f.scare > 0 || alarm(b, c);
    d.in = hide ? 1 : max(0, (d.in ?? 0) - c.dt * 0.16);
    const k = THREE.MathUtils.smoothstep(d.in, 0, 0.55);
    const away = (0.55 - 1.5 * k) * f.len;
    d.k = (d.k ?? 0) + (k - (d.k ?? 0)) * min(1, c.dt * 9);
    if (f.react > 0) f.mood = "";
    f.p.set(b.p.x + cos(b.yaw) * away, 0, b.p.z - sin(b.yaw) * away);
    f.p.y = c.world.floor(f.p.x, f.p.z) + f.len * (0.075 - 0.42 * d.k);
    f.yaw = b.yaw + 0.16 * sin(c.time * 0.31 + f.len * 90) * (1 - d.k);
    f.pitch = 0.2 - 0.5 * d.k;
    f.phase += c.dt * 3;
    f.v.set(0, 0, 0);
    f.bend = 0.1 * sin(c.time * 0.23 + f.len * 50);
    return true;
  },
  { most: 5, zone: [0, 0], spawn: (f, c) => bigger(f, c.world) },
);
add(
  "pistolshrimp",
  "Tiger pistol shrimp",
  "Alpheus bellulus",
  5,
  pistolshrimp,
  (f, c) => {
    const i = c.shoal.fish.indexOf(f);
    const b = burrow(c.world, i);
    const d = f.data;
    const hide = f.react > 0 || f.scare > 0 || alarm(b, c);
    const T = 13 + frac(i) * 5;
    const u = ((c.time + i * 5) % T) / T;
    d.in = hide ? 1 : max(0, (d.in ?? 0) - c.dt * 0.13);
    if (f.react > 0) f.mood = "";
    // out with a load of sand, a pause, and backwards into the dark
    const out = u < 0.32 ? THREE.MathUtils.smoothstep(u, 0, 0.32) : u < 0.5 ? 1 : 1 - THREE.MathUtils.smoothstep(u, 0.5, 0.72);
    const want = out * (1 - THREE.MathUtils.smoothstep(d.in, 0, 0.5));
    d.o = (d.o ?? 0) + THREE.MathUtils.clamp(want - (d.o ?? 0), -c.dt * 1.6, c.dt * 0.5);
    const l = f.len;
    const away = (-0.9 + 2.1 * d.o) * l;
    const side = 0.34 * l + 0.2 * l * d.o;
    const y = b.yaw - 0.25;
    f.p.set(b.p.x + cos(y) * away + sin(y) * side, 0, b.p.z - sin(y) * away + cos(y) * side);
    f.p.y = c.world.floor(f.p.x, f.p.z) - 0.3 * l * (1 - THREE.MathUtils.smoothstep(d.o, 0, 0.5));
    f.yaw = y;
    f.pitch = 0.12 * (1 - d.o);
    f.phase += c.dt * (Math.abs(want - d.o) > 0.01 || u < 0.32 || (u > 0.5 && u < 0.72) ? 12 : 1.5);
    f.v.set(0, 0, 0);
    return true;
  },
  { most: 5, zone: [0, 0], wave: 0.571, group: "Crabs, shrimp and lobsters", spawn: (f, c) => bigger(f, c.world) },
);
