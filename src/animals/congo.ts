import * as THREE from "three";
import { type Fish, type MoveContext, type World, registerSpecies } from "../engine/index.ts";

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
/** Places with a strong current, where the fish hold on behind the stones. */
export const strong = new WeakSet<World>();
/** In the Congo's current a fish keeps its nose upstream and slides from one eddy to the next; anywhere else it swims as usual. */
function hold(low: number, high: number, probe = 0) {
  return (f: Fish, c: MoveContext) => {
    const w = c.world;
    const d = f.data;
    const r = c.rnd;
    const dt = c.dt;
    const L = f.len;
    if (!strong.has(w)) return false;
    if (d.x === undefined) {
      d.x = d.hx = lerp(w.min.x, w.max.x, r());
      d.z = d.hz = lerp(w.min.z, w.max.z, r());
      d.h = lerp(low, high, r());
      d.go = r() * 6;
      d.sd = r() * 30;
      d.vx = d.vz = d.vy = 0;
    }
    const poked = f.react > 0 || f.scare > 0;
    d.go -= dt;
    if (poked && !d.was) {
      d.hx = clamp(d.x + (d.x > 0 ? -1 : 1) * L * (3 + r() * 2), w.min.x, w.max.x);
      d.go = 2.5;
    }
    d.was = poked ? 1 : 0;
    if (d.go < 0) {
      d.go = 4 + r() * 9;
      d.hx = clamp(d.x + (r() - 0.5) * 9, w.min.x, w.max.x);
      d.hz = clamp(d.z + (r() - 0.5) * 4, w.min.z, w.max.z);
      d.h = clamp(d.h + (r() - 0.5) * 0.4, low, high);
    }
    for (const s of c.shoals)
      for (const o of s.fish)
        if (o !== f) {
          const ex = d.x - o.p.x;
          const ey = f.p.y - o.p.y;
          const ez = d.z - o.p.z;
          const R = (L + o.len) * 0.5;
          const q = (ex * ex) / (R * R) + (ey * ey + ez * ez) / (R * R * 0.25);
          if (q < 1) {
            const k = (1 - q) * dt * L * 1.6;
            d.z += Math.sign(ez || 1) * k;
            d.hz += Math.sign(ez || 1) * k;
            d.x += Math.sign(ex || 1) * k;
          }
        }
    const m = poked ? 3.2 : 1;
    d.vx += (clamp((d.hx - d.x) * 0.5, -L * 0.55, L * 0.8 * m) - d.vx) * Math.min(1, dt * (poked ? 4 : 1));
    d.vz += (clamp((d.hz - d.z) * 0.4, -L * 0.3, L * 0.3) - d.vz) * Math.min(1, dt);
    d.x += d.vx * dt;
    d.z = clamp(d.z + d.vz * dt, w.min.z, w.max.z);
    d.look = (d.look ?? 0) - dt;
    if (d.look <= 0) {
      d.look = 0.7 + r() * 0.5;
      d.g = (w.land?.(d.x + d.vx * 0.5, d.z).p.y ?? w.floor(d.x, d.z)) + L * 0.22;
    } // looking up the ground is slow, so only now and then
    const t = c.time;
    const g = d.g;
    const y = lerp(g, Math.max(g, w.max.y - L * 0.2), d.h) + L * 0.05 * Math.sin(t * 1.3 + d.sd);
    d.y ??= y;
    d.y += clamp(y - d.y, -L * 0.7, L * 0.7) * Math.min(1, dt * 1.5);
    f.p.set(d.x + L * 0.04 * Math.sin(t * 2.1 + d.sd), d.y, d.z + L * 0.05 * Math.sin(t * 1.7 + d.sd * 2));
    f.yaw = clamp((-d.vz / L) * 1.1, -0.5, 0.5) + 0.07 * Math.sin(t * 1.1 + d.sd);
    const dig = probe * (0.5 + 0.5 * Math.sin(t * 0.6 + d.sd));
    f.pitch += (-dig - f.pitch) * Math.min(1, dt * 2);
    f.bend = 0.05 * Math.sin(t * 0.9 + d.sd);
    f.v.set(d.vx, 0, d.vz);
    f.phase += dt * (6 + Math.max(0, d.vx / L) * 7 + (poked ? 5 : 0));
    return true;
  };
}
registerSpecies({
  id: "tigerfish",
  name: "Goliath tigerfish",
  latin: "Hydrocynus goliath",
  group: "Pond and river",
  cm: 135,
  water: "fresh",
  temp: [22, 28],
  diet: "meat",
  temper: "predator",
  speed: 0.8,
  zone: [0.3, 0.85],
  shape: "side",
  school: 0.1,
  wave: 0.5,
  mood: "charge",
  move: hold(0.3, 0.85),
});
registerSpecies({
  id: "elephantnose",
  name: "Elephantnose fish",
  latin: "Gnathonemus petersii",
  group: "Pond and river",
  cm: 34,
  water: "fresh",
  temp: [22, 28],
  diet: "meat",
  temper: "calm",
  speed: 0.4,
  zone: [0.02, 0.3],
  shape: "side",
  school: 0.4,
  wave: 0.7,
  mood: "shiver",
  move: hold(0.0, 0.16, 0.5),
});
