import * as THREE from "three";
import { BODIES, hex, registerSpecies } from "../engine/index.ts";
import { noise } from "./shared/noise.ts";

// A narwhal is close to a beluga in build: darker, mottled, and with one long tooth.
const B = BODIES.beluga;
BODIES.narwhal = {
  ...B,
  mottle: 0.16,
  beak: { len: 0.42, r: 0.0085, color: "#d9cfb4", drop: 0.03 },
  paint: (l) => {
    const n = noise(l.p.x * 46, l.p.y * 60, l.p.z * 60) * 0.6 + noise(l.p.x * 110, l.p.y * 120, l.p.z * 120 + 9) * 0.4;
    const up = l.part ? 0.75 : THREE.MathUtils.smoothstep(l.v, -0.9, 0.6);
    const a = hex("#c9ccc4");
    const b = hex("#3d4644");
    const k = THREE.MathUtils.smoothstep(n + up * 0.34, 0.5, 0.92) * 0.8;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  },
};
registerSpecies({
  id: "narwhal",
  name: "Narwhal",
  latin: "Monodon monoceros",
  group: "Whales and dolphins",
  cm: 430,
  water: "salt",
  temp: [-2, 6],
  diet: "meat",
  temper: "calm",
  speed: 0.26,
  zone: [0.05, 0.55],
  shape: "body",
  school: 0.5,
  mood: "look",
});
