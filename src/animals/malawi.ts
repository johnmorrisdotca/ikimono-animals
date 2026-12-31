import type * as THREE from "three";
import { type Fish, type MoveContext, type Species, registerSpecies } from "../engine/index.ts";

// ---------- Mbuna: the rock fish of Lake Malawi ----------
/** Every fish has its own beat over the rocks, so the kinds mingle all over the slope. */
function roam(f: Fish, c: MoveContext) {
  const d = f.data;
  const w = c.world;
  const r = c.rnd;
  d.n = (d.n ?? 0) - c.dt;
  if (d.n > 0) return;
  d.n = 5 + r() * 9;
  f.next = d.n + 1;
  if (d.hx === undefined) {
    d.hx = w.min.x + (w.max.x - w.min.x) * r();
    d.hz = w.min.z + (w.max.z - w.min.z) * r();
    if (!d.set) {
      d.set = 1;
      f.p.x = d.hx;
      f.p.z = d.hz;
    }
  }
  const x = Math.max(w.min.x, Math.min(w.max.x, d.hx + (r() - 0.5) * 6));
  const z = Math.max(w.min.z, Math.min(w.max.z, d.hz + (r() - 0.5) * 4));
  f.target.set(x, (w.land?.(x, z).p.y ?? w.floor(x, z)) + f.len * (0.5 + 5 * r() * r()), z);
}
/** Now and then a rock fish tips head down over a boulder and rasps at the algae. */
function graze(f: Fish, c: MoveContext) {
  const d = f.data;
  const dt = c.dt;
  const w = c.world;
  roam(f, c);
  d.g ??= 3 + c.rnd() * 14;
  if (f.react > 0 || f.scare > 0) {
    d.on = 0;
    d.g = Math.max(d.g, 3);
    return false;
  }
  d.g -= dt;
  if (!d.on) {
    if (d.g > 0) return false; // is there rock close below?
    let best: THREE.Sphere | undefined;
    let bd = f.len * 3.2;
    for (const s of w.solids) {
      const q = s.center.distanceTo(f.p) - s.radius;
      if (q < bd && q > 0 && f.p.y > s.center.y) {
        bd = q;
        best = s;
      }
    }
    if (!best) {
      d.g = 2 + c.rnd() * 4;
      return false;
    }
    d.on = 1;
    d.t = 2.5 + c.rnd() * 4;
    const n = f.p.clone().sub(best.center).normalize();
    d.x = best.center.x + n.x * (best.radius + f.len * 0.42);
    d.y = best.center.y + n.y * (best.radius + f.len * 0.42);
    d.z = best.center.z + n.z * (best.radius + f.len * 0.42);
  }
  d.t -= dt;
  if (d.t < 0) {
    d.on = 0;
    d.g = 6 + c.rnd() * 18;
    return false;
  }
  const k = Math.min(1, dt * 1.6);
  const peck = Math.max(0, Math.sin(c.time * 5 + f.len * 90)) ** 3;
  f.v.set((d.x - f.p.x) * 1.6, (d.y - f.p.y) * 1.6, (d.z - f.p.z) * 1.6).clampLength(0, f.len * 2);
  f.p.addScaledVector(f.v, dt);
  f.pitch += (-0.75 - 0.22 * peck - f.pitch) * k * 2;
  f.phase += dt * (4 + peck * 6);
  return true;
}
const mbuna = (id: string, name: string, latin: string, cm: number, x: Partial<Species> = {}) =>
  registerSpecies({
    id,
    name,
    latin,
    group: "African lakes",
    cm,
    water: "fresh",
    temp: [23, 28],
    diet: "plants",
    temper: "nippy",
    speed: 0.75,
    zone: [0.02, 0.72],
    shape: "side",
    school: 0,
    wave: 0.5,
    mood: "dart",
    move: graze,
    ...x,
  });
mbuna("mbunazebra", "Zebra mbuna", "Maylandia zebra", 13, { temper: "fighter", mood: "charge" });
mbuna("mbunacobalt", "Cobalt zebra mbuna", "Maylandia callainos", 12);
mbuna("mbunagold", "Red zebra mbuna (gold form)", "Maylandia estherae", 12, { mood: "flare" });
mbuna("mbunaorange", "Red zebra mbuna (blotched form)", "Maylandia estherae", 11, { mood: "shiver" });
mbuna("yellowlab", "Electric yellow cichlid", "Labidochromis caeruleus", 9, { temper: "calm", diet: "both", mood: "look" });
mbuna("venustus", "Giraffe cichlid", "Nimbochromis venustus", 24, {
  temper: "predator",
  diet: "meat",
  speed: 0.6,
  zone: [0.1, 0.6],
  school: 0,
  mood: "roll",
  move: undefined,
});
