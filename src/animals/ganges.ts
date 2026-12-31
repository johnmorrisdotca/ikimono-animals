import * as THREE from "three";
import { BODIES, fluke, hex, registerSpecies } from "../engine/index.ts";

// ---------- The Ganges river dolphin: nearly blind, long-beaked, and fond of swimming on its side ----------
const ss = THREE.MathUtils.smoothstep;
type RGB = ReturnType<typeof hex>;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
BODIES.susu = {
  mode: 0,
  rough: 0.42,
  mottle: 0.14,
  eye: [0.222, 0.0, 0.046, 0.0016],
  sections: [
    [0, 0.003, -0.012, 0.0075],
    [0.012, 0.008, -0.017, 0.0125],
    [0.05, 0.007, -0.017, 0.011],
    [0.1, 0.008, -0.019, 0.011],
    [0.145, 0.012, -0.024, 0.0145],
    [0.172, 0.022, -0.031, 0.024],
    [0.192, 0.044, -0.04, 0.038],
    [0.215, 0.058, -0.048, 0.05],
    [0.25, 0.064, -0.06, 0.06],
    [0.29, 0.064, -0.074, 0.068],
    [0.36, 0.084, -0.096, 0.094],
    [0.46, 0.098, -0.106, 0.106],
    [0.57, 0.09, -0.09, 0.092],
    [0.68, 0.064, -0.062, 0.062],
    [0.79, 0.04, -0.038, 0.032],
    [0.88, 0.024, -0.022, 0.016],
    [0.95, 0.012, -0.012, 0.01],
    [1, 0.002, -0.002, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.17, -0.052, 0.058],
        [0.15, -0.078, 0.095],
        [0.118, -0.102, 0.132],
        [0.085, -0.114, 0.15],
      ],
      chord: [0.06, 0.092, 0.112, 0.07],
      thick: 0.1,
    },
    {
      part: 3,
      edge: [
        [-0.02, 0.07, 0],
        [-0.075, 0.092, 0],
        [-0.125, 0.104, 0],
        [-0.15, 0.106, 0],
      ],
      chord: [0.14, 0.085, 0.035, 0.005],
      thick: 0.1,
    },
    fluke(0.145, 0.082),
  ],
  paint: (l) => {
    const back = hex("#6b655e");
    const low = hex("#b09a8e");
    if (l.part) return mix(back, low, l.under * 0.4 + l.t * 0.15);
    let c = mix(low, back, ss(l.v, -0.8, 0.25));
    if (l.s < 0.17) {
      c = mix(c, hex("#a58f84"), 0.45);
      const m = Math.abs(l.p.y + 0.0045 + l.s * 0.015);
      const tooth = l.s < 0.085 ? 0.5 + 0.5 * Math.cos(l.s * 900) : 0;
      c = mix(c, tooth > 0.5 ? hex("#e6dcc6") : hex("#2a211d"), (1 - ss(m, 0.001, 0.0036)) * 0.95);
    }
    return c;
  },
};
registerSpecies({
  id: "susu",
  name: "Ganges river dolphin",
  latin: "Platanista gangetica",
  group: "Whales and dolphins",
  cm: 230,
  water: "fresh",
  temp: [8, 33],
  diet: "meat",
  temper: "predator",
  speed: 0.42,
  zone: [0.12, 0.7],
  shape: "body",
  school: 0.25,
  leap: 0.15,
  mood: "roll",
  move: (f, c) => {
    const d = f.data;
    d.sd ??= c.rnd() * 60;
    const on = ss(Math.sin(c.time * 0.13 + d.sd), 0.1, 0.5);
    d.r = (d.r ?? 0) + ((f.react > 0 ? 0 : on) - (d.r ?? 0)) * Math.min(1, c.dt);
    f.roll = d.r * 1.25;
    return false;
  },
});
registerSpecies({
  id: "rohu",
  name: "Rohu",
  latin: "Labeo rohita",
  group: "Pond and river",
  cm: 62,
  water: "fresh",
  temp: [14, 33],
  diet: "plants",
  temper: "calm",
  speed: 0.55,
  zone: [0.1, 0.6],
  shape: "side",
  school: 0.55,
  wave: 0.55,
  mood: "dart",
});
registerSpecies({
  id: "catla",
  name: "Catla",
  latin: "Labeo catla",
  group: "Pond and river",
  cm: 80,
  water: "fresh",
  temp: [14, 33],
  diet: "plankton",
  temper: "calm",
  speed: 0.45,
  zone: [0.3, 0.85],
  shape: "side",
  school: 0.4,
  wave: 0.5,
  mood: "shiver",
});
