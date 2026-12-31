import * as THREE from "three";
import { BODIES, type Fish, type MoveContext, type World, registerSpecies, water } from "../engine/index.ts";
import { star, urchin } from "./rock-life/shapes.ts";
import { type Sits, move as creep, spawn as settle } from "./rock-life/place.ts";
import { blend, ss, tone, wrap } from "./shared/tones.ts";
import { noise } from "./shared/noise.ts";

// ---------- Weddell seal ----------
// Rounder than a harbour seal, with a small head and short flippers; dark above, splashed with silver below.
const S = BODIES.seal;
const DARK = tone("#3b4148");
const PALE = tone("#c3c8c6");
const MID = tone("#6d747a");
BODIES.weddell = {
  ...S,
  mottle: 0.08,
  eye: [0.04, 0.013, 0.0245, 0.0062],
  sections: [
    [0, 0.002, -0.013, 0.008],
    [0.012, 0.011, -0.02, 0.018],
    [0.035, 0.026, -0.027, 0.029],
    [0.07, 0.036, -0.034, 0.037],
    [0.11, 0.04, -0.044, 0.044],
    [0.17, 0.062, -0.07, 0.07],
    [0.26, 0.096, -0.104, 0.11],
    [0.38, 0.114, -0.12, 0.13],
    [0.5, 0.108, -0.112, 0.122],
    [0.62, 0.082, -0.084, 0.094],
    [0.74, 0.05, -0.05, 0.058],
    [0.84, 0.028, -0.026, 0.032],
    [0.9, 0.013, -0.012, 0.021],
    [0.95, 0.002, -0.002, 0.006],
  ],
  fins: [
    {
      ...S.fins[0],
      edge: [
        [0.225, -0.066, 0.072],
        [0.205, -0.088, 0.092],
        [0.178, -0.104, 0.104],
        [0.158, -0.11, 0.108],
      ],
    },
    S.fins[1],
  ],
  paint: (l) => {
    const n = noise(l.p.x * 24, l.p.y * 34, l.p.z * 34);
    const m = noise(l.p.x * 60 + 5, l.p.y * 74, l.p.z * 74);
    const f = noise(l.p.x * 9 + 3, l.p.y * 12, l.p.z * 12);
    if (l.part) return blend(DARK, MID, 0.3 * m);
    let c = blend(PALE, DARK, ss(-0.62, 0.18, l.v + (f - 0.5) * 0.7));
    c = blend(c, PALE, ss(0.6, 0.72, n * 0.6 + m * 0.4) * ss(0.62, -0.15, l.v) * 0.85);
    c = blend(c, DARK, ss(0.62, 0.74, 1 - n * 0.55 - m * 0.45) * ss(0.1, -0.6, l.v) * 0.7);
    c = blend(c, PALE, ss(0.03, 0.004, l.s) * 0.35);
    const mouth = -0.01 + 0.012 * ss(0.004, 0.045, l.s);
    return l.s < 0.048 ? blend(c, [0.02, 0.02, 0.022], (1 - ss(0.0006, 0.0022, Math.abs(l.p.y - mouth))) * 0.85) : c;
  },
};

export interface Hole {
  x: number;
  z: number;
  r: number;
  busy: Fish | null;
}
export const holes = new WeakMap<World, Hole>();
/** Every few minutes a Weddell seal must breathe: it swims to the hole in the ice, hangs upright in it, then drops away again. */
function breathe(f: Fish, c: MoveContext) {
  const h = holes.get(c.world);
  const d = f.data;
  const Y = water.uSurfaceY.value;
  const dt = c.dt;
  if (!h) return false;
  if (d.air === undefined) d.air = 3 + c.shoal.fish.indexOf(f) * 16 + c.rnd() * 5;
  d.air -= dt;
  if (!d.up) {
    if (d.air < 0 && !h.busy) {
      h.busy = f;
      d.up = 1;
      d.t = 0;
    } else return false;
  }
  if (h.busy !== f) {
    d.up = 0;
    return false;
  }
  const ease = (to: number, k: number) => 1 - Math.exp(-k * dt * to);
  const top = Y - f.len * 0.47;
  if (d.up === 1) {
    d.t += dt;
    const dx = h.x - f.p.x;
    const dz = h.z - f.p.z;
    const far = Math.hypot(dx, dz);
    const near = ss(f.len * 1.5, f.len * 0.25, far);
    const y = THREE.MathUtils.lerp(Y - f.len * 1.35, top, near);
    const sp = f.len * (0.1 + 0.26 * ss(0, f.len * 1.2, far)); // glide in below, then tip upright
    if (far > f.len * 0.3) f.yaw = wrap(f.yaw + THREE.MathUtils.clamp(wrap(Math.atan2(-dz, dx) - f.yaw), -1, 1) * dt * 1.4);
    f.bend += (0 - f.bend) * ease(1, 2);
    f.pitch += (THREE.MathUtils.lerp(THREE.MathUtils.clamp(((y - f.p.y) / f.len) * 0.8, -0.5, 0.7), 1.38, near) - f.pitch) * ease(1, 1.3);
    const go = Math.min(1, (sp / Math.max(far, 0.01)) * dt);
    f.p.x += dx * go;
    f.p.z += dz * go;
    f.p.y += THREE.MathUtils.clamp(y - f.p.y, -1, 1) * dt * f.len * 0.28;
    f.v.set(dx, 0, dz).normalize().multiplyScalar(sp);
    f.phase += dt * 3.2;
    if ((far < f.len * 0.08 && Math.abs(f.p.y - top) < f.len * 0.08) || d.t > 40) {
      d.up = 2;
      d.t = 9 + c.rnd() * 7;
    }
    return true;
  }
  if (d.up === 2) {
    d.t -= dt;
    f.pitch += (1.4 + 0.05 * Math.sin(c.time * 0.8) - f.pitch) * ease(1, 1);
    f.yaw += Math.sin(c.time * 0.31) * dt * 0.1;
    f.p.x += (h.x - f.p.x) * ease(1, 1);
    f.p.z += (h.z - f.p.z) * ease(1, 1);
    f.p.y += (top + f.len * 0.022 * Math.sin(c.time * 1.5) - f.p.y) * ease(1, 2);
    f.v.set(0, 0, 0);
    f.phase += dt * 1.1;
    if (d.t < 0 || f.react > 0) {
      d.up = 3;
      d.t = 0;
      f.react = 0;
      f.mood = "";
    }
    return true;
  }
  d.t += dt;
  f.pitch += (-0.75 - f.pitch) * ease(1, 0.9);
  f.p.y -= dt * f.len * 0.3 * Math.min(1, d.t);
  f.p.x += Math.cos(f.yaw) * Math.max(0, Math.cos(f.pitch) - 0.3) * dt * f.len * 0.3;
  f.p.z -= Math.sin(f.yaw) * Math.max(0, Math.cos(f.pitch) - 0.3) * dt * f.len * 0.3;
  f.phase += dt * 3;
  if (d.t > 3.6) {
    d.up = 0;
    d.air = 45 + c.rnd() * 40;
    h.busy = null;
    f.next = 0;
    f.v.set(Math.cos(f.yaw), -0.4, -Math.sin(f.yaw)).multiplyScalar(f.cruise);
  }
  return true;
}
registerSpecies({
  id: "weddell",
  name: "Weddell seal",
  latin: "Leptonychotes weddellii",
  group: "Seals, otters and manatees",
  cm: 290,
  water: "salt",
  temp: [-2, 4],
  diet: "meat",
  temper: "calm",
  speed: 0.22,
  zone: [0.12, 0.82],
  shape: "body",
  wave: 0.5,
  mood: "roll",
  most: 8,
  move: breathe,
});

// ---------- Life on the bottom ----------
/** Sea stars and urchins that sit on the ground here, as in rock-life. */
export const sitters = new Set<string>();
const FLAT: Sits = { up: 0, flat: true, creep: 0.006 };
const SPINY: Sits = { up: 0.2, creep: 0.004, stride: 30 };
const bottom = (id: string, sits: Sits) => {
  sitters.add(id);
  return { spawn: (f: Fish, c: MoveContext) => settle(f, c, sits), move: (f: Fish, c: MoveContext) => creep(f, c, sits) };
};
registerSpecies({
  id: "antarcticstar",
  name: "Antarctic sea star",
  latin: "Odontaster validus",
  group: "On the rocks and sand",
  cm: 14,
  water: "salt",
  temp: [-2, 4],
  diet: "both",
  temper: "calm",
  speed: 0.006,
  zone: [0, 0],
  shape: "side",
  mood: "tuck",
  most: 40,
  model: () => star("antarcticstar", { arms: 5, wide: 0.5, taper: 0.62, high: 0.085, dome: 0.03, flex: 0.8, look: "bat" }),
  ...bottom("antarcticstar", FLAT),
});
registerSpecies({
  id: "antarcticurchin",
  name: "Antarctic sea urchin",
  latin: "Sterechinus neumayeri",
  group: "On the rocks and sand",
  cm: 9,
  water: "salt",
  temp: [-2, 4],
  diet: "both",
  temper: "calm",
  speed: 0.004,
  zone: [0, 0],
  shape: "side",
  mood: "tuck",
  most: 30,
  model: () =>
    urchin("antarcticurchin", { spines: 260, len: 0.22, test: 0.3, thick: 0.012, body: "#3a1a26", base: "#5a2434", tip: "#b87a86" }),
  ...bottom("antarcticurchin", SPINY),
});
