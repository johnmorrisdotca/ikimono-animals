import * as THREE from "three";
import { type Fish, type MoveContext, type World, registerSpecies, water } from "../engine/index.ts";

// ---------- Sockeye salmon on their way upstream ----------
/** Places where the salmon leap up a fall. */
export const rivers = new WeakSet<World>();
const G = 12;
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
/** Holds its place against the current, works its way up in short spurts, drops back when tired, and now and then leaps. */
function upstream(f: Fish, c: MoveContext) {
  const w = c.world;
  const d = f.data;
  const r = c.rnd;
  const dt = c.dt;
  const Y = water.uSurfaceY.value;
  const L = f.len;
  if (!rivers.has(w)) return false;
  if (d.hx === undefined) {
    d.back = c.shoal.fish.indexOf(f) % 3 === 2 ? 1 : 0;
    d.x = d.hx = lerp(w.min.x, w.max.x, r());
    d.z = d.back ? lerp(-7.4, -5.6, r()) : lerp(0.2, w.max.z, Math.sqrt(r()));
    d.h = r();
    d.sp = 0;
    d.go = r() * 8;
    d.air = 3 + r() * 16;
    d.sd = r() * 20;
    d.yw = d.back ? 0.55 : 0.04 + r() * 0.14;
  }
  if (d.fly) {
    f.v.y -= G * dt;
    f.p.addScaledVector(f.v, dt);
    f.pitch = Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z));
    f.phase += dt * 19;
    f.roll = (f.roll ?? 0) + dt * 0.5 * Math.sin(d.sd);
    if (f.p.y < Y - L * 0.1 && f.v.y < 0) {
      d.fly = 0;
      f.roll = 0;
      d.x = d.hx = f.p.x;
      d.hx -= 1 + r() * 2;
      d.z = d.back ? clamp(f.p.z + 0.8, -7.4, -5.6) : f.p.z;
      d.y = f.p.y;
      d.vy = -3;
      d.air = (d.back ? 7 : 12) + r() * 18;
      c.shoal.onSplash?.(f.p, L * 0.55);
    }
    return true;
  }
  const poked = f.react > 0 || f.scare > 0;
  d.go -= dt;
  d.air -= dt;
  if (poked && !d.was) {
    d.hx = d.x + (d.x > w.max.x - 4 ? -7 : 4 + r() * 3);
    d.go = 2;
    if (f.react > 0 && r() < 0.5) d.air = 0;
  }
  d.was = poked ? 1 : 0;
  if (d.go < 0) {
    d.go = 2.5 + r() * 6;
    d.hx = d.x > w.max.x - 2 || r() < 0.28 ? d.x - 2 - r() * 6 : d.x + 1 + r() * 3.5;
    d.hx = clamp(d.hx, w.min.x, w.max.x);
    d.h = clamp(d.h + (r() - 0.5) * 0.6, 0, 1);
  }
  const want = clamp((d.hx - d.x) * 0.9, -1.3, poked ? 7 : 2.2);
  d.sp += (want - d.sp) * Math.min(1, dt * (poked ? 5 : 1.6));
  d.x += d.sp * dt;
  const t = c.time;
  const z = d.z + 0.22 * Math.sin(t * 0.5 + d.sd);
  const lo = w.floor(d.x, z) + L * 0.2;
  const hi = Y - L * 0.24;
  const up = d.air < 0 && d.x < w.max.x - 3 ? 1 : 0;
  const y = up ? Y + 0.3 : lerp(lo, hi, d.h) + 0.09 * Math.sin(t * 0.9 + d.sd * 2);
  d.y ??= y;
  d.vy = (d.vy ?? 0) + (clamp((y - d.y) * 1.2, -1.6, up ? 4.5 : 1) - (d.vy ?? 0)) * Math.min(1, dt * 4);
  d.y += d.vy * dt;
  if (up) d.sp += dt * 3;
  // keep a body's width from the others
  for (const s of c.shoals)
    if (s.s.move === upstream)
      for (const o of s.fish)
        if (o !== f && !o.data.fly) {
          const ex = d.x - o.p.x;
          const ey = d.y - o.p.y;
          const ez = d.z - o.p.z;
          const q = (ex * ex) / (L * L * 0.8) + (ey * ey + ez * ez) / (L * L * 0.12);
          if (q < 1) {
            const k = (1 - q) * dt * 1.1;
            d.y += Math.sign(ey || 1) * k;
            d.z += Math.sign(ez || 1) * k;
            d.x += Math.sign(ex) * k * 0.5;
          }
        }
  d.z = d.back ? clamp(d.z, -7.6, -5.4) : clamp(d.z, -0.4, w.max.z);
  if (!up) d.y = clamp(d.y, lo - L * 0.05, hi + 0.1);
  f.p.set(d.x, d.y, z);
  f.yaw = d.yw + 0.06 * Math.sin(t * 0.7 + d.sd);
  f.pitch += (clamp(d.vy / 5, -0.5, 0.75) - f.pitch) * Math.min(1, dt * 5);
  f.bend = 0.05 * Math.sin(t * 0.8 + d.sd);
  f.v.set(d.sp, d.vy, 0);
  f.phase += dt * (6.5 + Math.max(0, d.sp) * 3.2);
  if (up && d.y > Y - L * 0.22) {
    d.fly = 1;
    const h = d.back ? 2.6 + r() * 1.6 : 1.5 + r() * 2;
    const vy = Math.sqrt(2 * G * h);
    f.v.set(Math.cos(d.yw) * vy * 0.42, vy, -Math.sin(d.yw) * vy * 0.3);
    c.shoal.onSplash?.(f.p, L * 0.4);
  }
  return true;
}
const salmon = {
  latin: "Oncorhynchus nerka",
  group: "Pond and river",
  water: "fresh",
  temp: [4, 18],
  diet: "plankton",
  temper: "calm",
  speed: 0.8,
  zone: [0.2, 0.9],
  shape: "side",
  school: 0.5,
  wave: 0.55,
  leap: 0.6,
  mood: "dart",
  move: upstream,
} as const;
registerSpecies({ ...salmon, temp: [4, 18], zone: [0.2, 0.9], id: "sockeye", name: "Sockeye salmon", cm: 66 });
registerSpecies({ ...salmon, temp: [4, 18], zone: [0.2, 0.9], id: "sockeye_f", name: "Sockeye salmon (female)", cm: 58 });
