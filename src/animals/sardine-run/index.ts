import * as THREE from "three";
import { BODIES, hex, registerSpecies, water } from "../../engine/index.ts";
import type { Plume } from "./ball.ts";

registerSpecies({
  id: "baitball",
  name: "Sardine bait ball",
  latin: "Sardinops sagax",
  group: "Schooling fish",
  cm: 600,
  water: "salt",
  temp: [12, 24],
  diet: "plankton",
  temper: "calm",
  speed: 0.1,
  zone: [0.3, 0.8],
  shape: "side",
  mood: "dart",
  most: 1,
});
registerSpecies({
  id: "bronzewhaler",
  name: "Bronze whaler shark",
  latin: "Carcharhinus brachyurus",
  group: "Sharks",
  cm: 250,
  water: "salt",
  temp: [12, 24],
  diet: "meat",
  temper: "predator",
  speed: 0.5,
  zone: [0.2, 0.8],
  shape: "side",
  wave: 0.62,
  mood: "look",
});

// ---------- Cape gannet ----------
const WHITE = hex("#f4f3ee");
const INK = hex("#0d0f12");
const GOLD = hex("#e2b254");
const mix = THREE.MathUtils.lerp;
const ss = THREE.MathUtils.smoothstep;
type RGB = [number, number, number];
const blend = (a: RGB, b: RGB, k: number): RGB => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
BODIES.gannet = {
  mode: 2,
  rough: 0.7,
  mottle: 0.04,
  eye: [0.135, 0.01, 0.024, 0.0055],
  beak: { len: 0.115, r: 0.0135, color: "#a9bccb" },
  sections: [
    [0.1, 0.006, -0.01, 0.008],
    [0.115, 0.02, -0.02, 0.018],
    [0.15, 0.03, -0.026, 0.026],
    [0.2, 0.028, -0.028, 0.025],
    [0.27, 0.032, -0.034, 0.03],
    [0.34, 0.05, -0.056, 0.05],
    [0.42, 0.066, -0.074, 0.068],
    [0.52, 0.068, -0.076, 0.07],
    [0.63, 0.056, -0.06, 0.058],
    [0.74, 0.036, -0.036, 0.04],
    [0.84, 0.018, -0.016, 0.026],
    [0.93, 0.008, -0.007, 0.018],
    [1, 0.001, -0.001, 0.004],
  ],
  // wings half folded and swept back, the way a gannet flies under water
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.17, 0.03, 0.045],
        [0.2, 0.055, 0.15],
        [0.16, 0.07, 0.25],
        [0.02, 0.062, 0.33],
        [-0.16, 0.045, 0.37],
        [-0.34, 0.03, 0.385],
      ],
      chord: [0.17, 0.18, 0.17, 0.135, 0.08, 0.008],
      thick: 0.07,
    },
    {
      part: 2,
      pair: true,
      edge: [
        [-0.3, -0.04, 0.02],
        [-0.36, -0.05, 0.03],
        [-0.41, -0.052, 0.038],
      ],
      chord: [0.05, 0.06, 0.03],
      thick: 0.15,
    },
  ],
  paint: (l) => {
    if (l.part === 2) return INK;
    if (l.part === 1) {
      const e = l.p.x;
      return blend(WHITE, INK, Math.max(ss(l.t, 0.52, 0.6), ss(0.02 - e, 0.06, 0.1) * ss(l.t, 0.1, 0.2)));
    }
    let c = blend(GOLD, WHITE, ss(l.s, 0.19, 0.29));
    c = blend(c, INK, Math.max(1 - ss(l.s, 0.108, 0.122), ss(l.s, 0.86, 0.89)));
    const throat = Math.abs(l.p.z) < 0.006 && l.v < 0 && l.s < 0.24 ? 0.9 : 0;
    return blend(c, INK, throat);
  },
};
export const plumes = new WeakMap<object, Plume>();
/** away: seconds until the next dive. state 0 waiting in the air, 1 diving, 2 chasing, 3 rising, 4 resting at the surface. */
registerSpecies({
  id: "gannet",
  name: "Cape gannet",
  latin: "Morus capensis",
  group: "Birds",
  cm: 90,
  water: "salt",
  temp: [10, 26],
  diet: "meat",
  temper: "predator",
  speed: 1,
  zone: [0.6, 1],
  shape: "body",
  most: 12,
  spawn(f, c) {
    f.data.away = 1 + c.rnd() * 9;
    f.data.state = 0;
    f.p.y = 60;
  },
  move(f, c) {
    const d = f.data;
    const Y = water.uSurfaceY.value;
    const r = c.rnd;
    const dt = c.dt;
    const w = c.world;
    const plume = plumes.get(w);
    f.phase += dt * 4;
    if (d.state === 0) {
      d.away -= dt;
      f.p.y = 60;
      if (d.away > 0) return true;
      d.away = 0;
      d.state = 1;
      d.dir = r() < 0.5 ? 1 : -1;
      const tx = mix(w.min.x, w.max.x, 0.28 + r() * 0.44);
      const tz = -4 + r() * 6;
      const a = 0.85 + r() * 0.5;
      const s = 13 + r() * 4;
      f.yaw = (d.dir > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.9;
      f.pitch = -a;
      f.p.set(tx - Math.cos(f.yaw) * 1.4, Y + 3.4, tz + Math.sin(f.yaw) * 1.4);
      d.s = s;
      d.deep = Y - 2.5 - r() * 5;
      d.hit = 0;
    }
    if (f.react > 0 && d.state === 4) {
      d.state = 0;
      d.away = 4 + r() * 6;
      c.shoal.onSplash?.(f.p, f.len);
      return true;
    }
    const go = (s: number) => {
      const cp = Math.cos(f.pitch);
      f.v.set(Math.cos(f.yaw) * cp, Math.sin(f.pitch), -Math.sin(f.yaw) * cp).multiplyScalar(s);
      f.p.addScaledVector(f.v, dt);
    };
    if (d.state === 1) {
      // hits the water like a dart and drags a column of air down with it
      if (f.p.y < Y) {
        if (!d.hit) {
          d.hit = 1;
          c.shoal.onSplash?.(f.p, 1.6);
          if (plume)
            for (let i = 0; i < 90; i++) plume.add(f.p.x + (r() - 0.5) * 0.5, Y - r() * 0.8, f.p.z + (r() - 0.5) * 0.5, 0.06, r, 2.4);
        }
        d.s += (1.6 - d.s) * Math.min(1, dt * 1.35);
        if (plume)
          for (let i = 0; i < 16; i++) {
            const b = f.len * (0.2 + r() * 0.4);
            const q = r();
            plume.add(
              f.p.x - Math.cos(f.yaw) * Math.cos(f.pitch) * b - f.v.x * dt * q + (r() - 0.5) * 0.34,
              f.p.y - Math.sin(f.pitch) * b - f.v.y * dt * q,
              f.p.z + Math.sin(f.yaw) * Math.cos(f.pitch) * b - f.v.z * dt * q + (r() - 0.5) * 0.22,
              0.05,
              r,
              0.7,
            );
          }
      }
      go(d.s);
      if (d.s < 3 || f.p.y < d.deep) {
        d.state = 2;
        d.t = 1.2 + r() * 2.2;
      }
    } else if (d.state === 2) {
      d.t -= dt;
      d.s += (2.6 - d.s) * dt * 2;
      f.pitch += ((r() < 0.5 ? 0.1 : -0.1) - f.pitch) * dt * 1.8;
      f.yaw += Math.sin(c.time * 1.3 + f.len * 90) * dt * 1.2;
      f.phase += dt * 5;
      go(d.s);
      if (plume && r() < 0.5) plume.add(f.p.x, f.p.y, f.p.z, 0.018, r, 0.3);
      if (d.t < 0 || f.react > 0) d.state = 3;
    } else if (d.state === 3) {
      d.s += (3 - d.s) * dt;
      f.pitch += (1.0 - f.pitch) * dt * 1.6;
      go(d.s);
      if (plume && r() < 0.5) plume.add(f.p.x, f.p.y, f.p.z, 0.02, r, 0.3);
      if (f.p.y > Y - f.len * 0.12) {
        d.state = 4;
        d.t = 3 + r() * 6;
      }
    } else {
      d.t -= dt;
      f.pitch += (0.05 - f.pitch) * dt * 3;
      f.phase -= dt * 3.4;
      f.p.y += (Y + f.len * 0.02 + Math.sin(c.time * 1.4 + f.len * 50) * 0.06 - f.p.y) * dt * 3;
      f.p.x += Math.cos(f.yaw) * dt * 0.25;
      if (d.t < 0) {
        d.state = 0;
        d.away = 3 + r() * 9;
      }
    }
    return true;
  },
});
