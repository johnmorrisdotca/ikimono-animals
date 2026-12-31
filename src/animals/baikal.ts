import * as THREE from "three";
import { BODIES, hex, registerSpecies } from "../engine/index.ts";
import { noise } from "./shared/noise.ts";

// ---------- The Baikal seal: the only seal that lives in fresh water alone ----------
const S = BODIES.seal;
const ss = THREE.MathUtils.smoothstep;
type RGB = ReturnType<typeof hex>;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// small and very round, with a short muzzle and huge dark eyes for hunting in deep water
BODIES.nerpa = {
  ...S,
  rough: 0.34,
  mottle: 0.05,
  eye: [0.046, 0.015, 0.03, 0.0098],
  sections: [
    [0, -0.002, -0.018, 0.009],
    [0.01, 0.01, -0.026, 0.022],
    [0.032, 0.032, -0.034, 0.036],
    [0.07, 0.049, -0.043, 0.05],
    [0.115, 0.052, -0.053, 0.056],
    [0.18, 0.072, -0.08, 0.08],
    [0.28, 0.102, -0.11, 0.114],
    [0.4, 0.112, -0.118, 0.124],
    [0.53, 0.096, -0.1, 0.108],
    [0.66, 0.066, -0.068, 0.076],
    [0.78, 0.039, -0.039, 0.045],
    [0.87, 0.022, -0.02, 0.026],
    [0.92, 0.01, -0.01, 0.018],
    [0.95, 0.002, -0.002, 0.006],
  ],
  paint: (l) => {
    const back = hex("#454c4a");
    const belly = hex("#a3a497");
    let c = mix(belly, back, ss(l.v, -0.75, 0.25));
    const n = noise(l.p.x * 60, l.p.y * 60, l.p.z * 60);
    c = mix(c, hex("#8d938c"), ss(n, 0.5, 0.85) * 0.3);
    if (l.part) return mix(c, hex("#2f3433"), 0.65);
    const ey = Math.hypot((l.s - 0.046) / 0.02, (l.p.y - 0.015) / 0.017);
    if (l.s < 0.08) c = mix(c, hex("#262b2b"), (1 - ss(ey, 0.7, 1.25)) * 0.6);
    if (l.s < 0.013) c = mix(c, hex("#1a1c1c"), 0.85);
    return c;
  },
};
registerSpecies({
  id: "nerpa",
  name: "Baikal seal",
  latin: "Pusa sibirica",
  group: "Seals, otters and manatees",
  cm: 135,
  water: "fresh",
  temp: [0, 16],
  diet: "meat",
  temper: "predator",
  speed: 0.5,
  zone: [0.1, 0.92],
  shape: "body",
  school: 0.15,
  mood: "look",
});
registerSpecies({
  id: "omul",
  name: "Baikal omul",
  latin: "Coregonus migratorius",
  group: "Pond and river",
  cm: 38,
  water: "fresh",
  temp: [0, 15],
  diet: "plankton",
  temper: "calm",
  speed: 0.75,
  zone: [0.2, 0.8],
  shape: "side",
  school: 0.85,
  wave: 0.6,
  mood: "dart",
});
