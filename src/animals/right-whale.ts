import * as THREE from "three";
import { BODIES, type Body, type Fish, type MoveContext, hex, registerSpecies, water } from "../engine/index.ts";
import { noise } from "./shared/noise.ts";
import { curve } from "./shared/curve.ts";

type RGB = [number, number, number];
const ss = THREE.MathUtils.smoothstep;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const fl = (p: THREE.Vector3, f: number) => noise(p.x * f, p.y * f, p.z * f);
/** The lip line arches high over the lower jaw, then drops in front of the eye. */
const lip = curve([
  [0, -0.018],
  [0.03, 0.004],
  [0.075, 0.03],
  [0.125, 0.038],
  [0.165, 0.02],
  [0.19, -0.02],
  [0.205, -0.062],
]);
const fluke = (w: number, c: number, x: number): Body["fins"][number] => ({
  part: 2,
  pair: true,
  edge: [
    [x + 0.02, 0, 0],
    [x - 0.002, 0, w * 0.35],
    [x - 0.035, 0, w * 0.75],
    [x - 0.075, 0, w],
  ],
  chord: [c, c * 0.95, c * 0.55, 0.006],
  thick: 0.1,
});
const RIGHT: Body = {
  mode: 0,
  rough: 0.42,
  mottle: 0.1,
  eye: [0.212, -0.04, 0.1, 0.003],
  sections: [
    [0, 0.0, -0.028, 0.012],
    [0.012, 0.018, -0.05, 0.028],
    [0.04, 0.034, -0.078, 0.048],
    [0.085, 0.046, -0.1, 0.07],
    [0.14, 0.054, -0.114, 0.088],
    [0.2, 0.064, -0.122, 0.104],
    [0.28, 0.086, -0.13, 0.122],
    [0.38, 0.104, -0.132, 0.134],
    [0.48, 0.105, -0.122, 0.13],
    [0.58, 0.092, -0.1, 0.11],
    [0.68, 0.068, -0.07, 0.08],
    [0.78, 0.045, -0.042, 0.05],
    [0.87, 0.028, -0.025, 0.026],
    [0.94, 0.016, -0.014, 0.014],
    [0.98, 0.008, -0.008, 0.01],
    [1, 0.002, -0.002, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.235, -0.08, 0.088],
        [0.215, -0.115, 0.14],
        [0.18, -0.14, 0.188],
        [0.135, -0.152, 0.222],
        [0.085, -0.155, 0.236],
      ],
      chord: [0.085, 0.118, 0.128, 0.104, 0.035],
      thick: 0.15,
    },
    fluke(0.185, 0.098, -0.445),
  ],
  paint: (l) => {
    const k = hex("#161a1e");
    const grey = hex("#2c343a");
    const white = hex("#dcd8c8");
    const n = fl(l.p, 34) * 0.6 + fl(l.p, 90) * 0.4;
    let c = mix(k, grey, ss(fl(l.p, 12), 0.35, 0.75));
    if (l.part) return mix(c, grey, l.under * 0.5);
    c = mix(c, hex("#c9cdc9"), ss(-l.v + (fl(l.p, 9) - 0.5) * 0.9, 0.86, 0.98) * ss(l.s, 0.34, 0.42) * ss(0.74 - l.s, 0, 0.08)); // a white patch under the belly
    if (l.s < 0.21) {
      const y = lip(l.s);
      c = mix(c, hex("#46525a"), ss(y - l.p.y, 0.002, 0.01) * ss(l.p.y, y - 0.075, y - 0.02) * 0.75);
      c = mix(c, [0.004, 0.005, 0.006], 1 - ss(Math.abs(l.p.y - y), 0.002, 0.0065));
    }
    // callosities: the bonnet, a broken row along the snout, brows, chin and lower lip
    const z = Math.abs(l.p.z);
    const top = l.v > 0.25 ? 1 : 0;
    const d = (s: number, r: number, q = 0) => 1 - ss(Math.hypot(l.s - s, (z - q) * 1.1) / r, 0.55, 1.05);
    let w =
      top *
      Math.max(
        d(0.022, 0.03),
        d(0.062, 0.016),
        d(0.092, 0.013),
        d(0.122, 0.012),
        d(0.15, 0.013),
        d(0.182, 0.017),
        l.p.y > lip(0.17) ? 1 - ss(Math.hypot(l.s - 0.196, l.p.y + 0.004) / 0.017, 0.5, 1.05) : 0,
      );
    w = Math.max(
      w,
      1 - ss(Math.hypot(l.s - 0.196, l.p.y + 0.006) / 0.016, 0.5, 1.05),
      1 - ss(Math.hypot(l.s - 0.028, l.p.y + 0.052) / 0.017, 0.5, 1.05),
      1 - ss(Math.hypot(l.s - 0.062, l.p.y + 0.074) / 0.013, 0.5, 1.05),
    );
    if (l.s > 0.05 && l.s < 0.17) w = Math.max(w, (1 - ss(Math.abs(l.p.y - lip(l.s) + 0.012), 0.003, 0.009)) * ss(fl(l.p, 48), 0.5, 0.62));
    return mix(c, white, Math.min(1, w * 1.5) * ss(n, 0.22, 0.46));
  },
};
BODIES.rightwhale = RIGHT;
BODIES.rightwhalecalf = {
  ...RIGHT,
  rough: 0.38,
  sections: RIGHT.sections.map(([s, t, b, h]) => [s, t * 0.92, b * 0.92, h * 0.9]),
  paint: (l) => mix(RIGHT.paint(l), hex("#5b666c"), 0.22),
};
BODIES.elephantseal = {
  mode: 1,
  rough: 0.6,
  mottle: 0.12,
  eye: [0.052, 0.022, 0.034, 0.0062],
  beak: { len: 0.052, r: 0.03, color: "#544840", drop: -0.034 },
  sections: [
    [0, 0.012, -0.022, 0.016],
    [0.012, 0.034, -0.032, 0.03],
    [0.035, 0.046, -0.036, 0.036],
    [0.07, 0.048, -0.046, 0.046],
    [0.12, 0.056, -0.066, 0.064],
    [0.2, 0.088, -0.096, 0.096],
    [0.32, 0.11, -0.112, 0.122],
    [0.46, 0.108, -0.108, 0.122],
    [0.6, 0.086, -0.084, 0.1],
    [0.72, 0.06, -0.058, 0.072],
    [0.82, 0.038, -0.036, 0.048],
    [0.89, 0.022, -0.02, 0.03],
    [0.93, 0.01, -0.01, 0.018],
    [0.955, 0.002, -0.002, 0.006],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.245, -0.068, 0.072],
        [0.215, -0.092, 0.1],
        [0.175, -0.108, 0.12],
        [0.145, -0.112, 0.126],
      ],
      chord: [0.06, 0.06, 0.048, 0.008],
      thick: 0.16,
    },
    {
      part: 2,
      pair: true,
      dir: [-1, 0, 0.1],
      edge: [
        [-0.37, 0.01, 0.012],
        [-0.4, 0.032, 0.022],
        [-0.44, 0.054, 0.034],
        [-0.47, 0.064, 0.04],
      ],
      chord: [0.06, 0.07, 0.065, 0.02],
      thick: 0.1,
    },
  ],
  paint: (l) => {
    let c = mix(hex("#8d7f6e"), hex("#5a4d42"), ss(l.v, -0.7, 0.4));
    const n = fl(l.p, 26);
    c = mix(c, hex("#7a6b5c"), ss(n, 0.5, 0.8) * 0.6);
    if (l.s > 0.08 && l.s < 0.26 && l.v < 0.3) c = mix(c, hex("#97796a"), ss(fl(l.p, 60), 0.5, 0.75) * 0.6);
    return l.part ? mix(c, hex("#3a2e26"), 0.45) : c;
  },
};

const P0 = new THREE.Vector3();
const P1 = new THREE.Vector3();
/** One slow lap of the bay, rising to breathe on the way. */
function lap(o: THREE.Vector3, th: number, len: number, w: MoveContext["world"], out: number) {
  const Y = water.uSurfaceY.value;
  const hx = ((w.max.x - w.min.x) / 2) * 0.8;
  const up = ss(Math.sin(th * 2 + 0.6), -0.6, 1);
  return o.set(
    (w.min.x + w.max.x) / 2 + Math.cos(th) * hx,
    THREE.MathUtils.lerp(Y - len * 0.3, Y - len * 0.092, up) - out * len * 0.1,
    w.min.z * 0.36 + Math.sin(th) * -w.min.z * 0.34 - out * len * 0.3,
  );
}
function steer(f: Fish, to: THREE.Vector3, dt: number) {
  P0.copy(f.p);
  f.p.lerp(to, Math.min(1, dt * 2));
  f.v.lerp(P1.copy(f.p).sub(P0).divideScalar(dt), Math.min(1, dt * 1.5));
  const y = Math.atan2(-f.v.z, f.v.x);
  const d = Math.atan2(Math.sin(y - f.yaw), Math.cos(y - f.yaw));
  f.yaw += d * Math.min(1, dt * 1.6);
  f.bend += (THREE.MathUtils.clamp(d, -0.5, 0.5) * -0.6 - f.bend) * Math.min(1, dt);
  f.pitch += (THREE.MathUtils.clamp(Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)), -0.16, 0.16) - f.pitch) * Math.min(1, dt);
}
function blow(f: Fish, c: MoveContext) {
  const Y = water.uSurfaceY.value;
  const D = f.data;
  const up = f.p.y > Y - f.len * 0.105;
  D.wait = (D.wait ?? 0) - c.dt;
  if (up && D.wait <= 0) {
    D.wait = 9;
    P0.set(f.p.x + Math.cos(f.yaw) * f.len * 0.31, Y, f.p.z - Math.sin(f.yaw) * f.len * 0.31);
    c.shoal.onSplash?.(P0, f.len * 0.1);
  }
}
const base = {
  latin: "Eubalaena australis",
  group: "Whales and dolphins",
  water: "salt",
  temp: [2, 20],
  diet: "plankton",
  temper: "calm",
  zone: [0.3, 0.9],
  shape: "body",
  mood: "look",
} as const;
registerSpecies({
  ...base,
  temp: [2, 20],
  zone: [0.3, 0.9],
  id: "rightwhale",
  name: "Southern right whale",
  cm: 1400,
  speed: 0.08,
  most: 4,
  spawn(f, c) {
    f.data.th = 1.95 + (c.shoal.fish.length - 1) * 2.1;
    lap(f.p, f.data.th, f.len, c.world, 0);
  },
  move(f, c) {
    const dt = c.dt;
    if (dt <= 0) return true;
    const hx = (c.world.max.x - c.world.min.x) * 0.4;
    const k = f.react > 0 ? 1.8 : 1;
    f.data.th += (dt * k * 0.95) / Math.hypot(Math.sin(f.data.th) * hx, 5);
    steer(f, lap(P1, f.data.th, f.len, c.world, 0).clone(), dt);
    f.phase += dt * 1.15 * k;
    blow(f, c);
    return true;
  },
});
registerSpecies({
  ...base,
  temp: [2, 20],
  zone: [0.3, 0.9],
  id: "rightwhalecalf",
  name: "Southern right whale calf",
  cm: 600,
  speed: 0.12,
  most: 4,
  spawn(f, c) {
    f.data.o = c.shoal.fish.length - 1;
    f.data.th = 1.8 + f.data.o * 2.1;
    lap(f.p, f.data.th, f.len * 2, c.world, 0);
  },
  move(f, c) {
    const dt = c.dt;
    if (dt <= 0) return true;
    const mums = c.shoals.find((s) => s.s.id === "rightwhale")?.fish;
    const m = mums?.length ? mums[f.data.o % mums.length] : null;
    if (m) {
      // beside the mother, now and then dropping back or slipping under her chin
      const t = c.time;
      const cx = Math.cos(m.yaw);
      const cz = -Math.sin(m.yaw);
      const along = m.len * (-0.14 + 0.14 * Math.sin(t * 0.11));
      const side = m.len * 0.2;
      const s = cx > 0 ? 1 : -1;
      P1.set(
        m.p.x + cx * along - cz * side * s,
        Math.min(water.uSurfaceY.value - f.len * 0.075, m.p.y + m.len * (-0.15 + 0.05 * Math.sin(t * 0.17 + 1))),
        m.p.z + cz * along + cx * side * s,
      );
      steer(f, P1.clone(), dt);
    } else {
      f.data.th += dt * 0.1;
      steer(f, lap(P1, f.data.th, f.len * 2, c.world, 0).clone(), dt);
    }
    f.phase += dt * (f.react > 0 ? 3.4 : 2.1);
    blow(f, c);
    return true;
  },
});
registerSpecies({
  id: "elephantseal",
  name: "Southern elephant seal",
  latin: "Mirounga leonina",
  group: "Seals, otters and manatees",
  cm: 450,
  water: "salt",
  temp: [-2, 18],
  diet: "meat",
  temper: "predator",
  speed: 0.25,
  zone: [0.1, 0.8],
  shape: "body",
  mood: "look",
});
