import { BODIES, registerSpecies } from "../engine/index.ts";
import { blend, ss, tone } from "./shared/tones.ts";

// ---------- King penguin ----------
// Slimmer than the emperor, with a longer bill, silver back, and an orange patch behind the ear closed off by a black line.
const E = BODIES.emperor_p;
const SILVER = tone("#5d6b78");
const INK = tone("#0b0d11");
const WHITE = tone("#f2f1ec");
const ORANGE = tone("#f58a10");
const GOLD = tone("#f6b83a");
BODIES.king_p = {
  ...E,
  beak: { len: 0.098, r: 0.0098, color: "#1c1717", drop: -0.012 },
  eye: [0.108, 0.011, 0.0285, 0.0035],
  sections: [
    [0.06, 0.001, -0.012, 0.006],
    [0.072, 0.015, -0.019, 0.017],
    [0.1, 0.031, -0.025, 0.03],
    [0.14, 0.035, -0.032, 0.035],
    [0.19, 0.041, -0.044, 0.044],
    [0.27, 0.064, -0.074, 0.071],
    [0.38, 0.084, -0.098, 0.092],
    [0.5, 0.089, -0.104, 0.099],
    [0.62, 0.081, -0.094, 0.091],
    [0.73, 0.06, -0.07, 0.071],
    [0.82, 0.037, -0.04, 0.043],
    [0.9, 0.019, -0.017, 0.027],
    [0.96, 0.008, -0.006, 0.018],
    [1, 0.002, -0.001, 0.005],
  ],
  paint: (l) => {
    if (l.part === 1) return blend(SILVER, WHITE, l.under * 0.95);
    if (l.part === 2) return INK;
    const edge = 0.02;
    let c = blend(WHITE, SILVER, ss(edge, edge + 0.1, l.v));
    c = blend(c, GOLD, ss(0.335, 0.2, l.s) * ss(0.0, -0.45, l.v) * 0.95);
    c = blend(c, ORANGE, ss(0.255, 0.188, l.s) * ss(-0.15, -0.6, l.v) * 0.85);
    c = blend(c, INK, ss(0.06, 0.0, Math.abs(l.v - edge) - 0.035) * ss(0.17, 0.2, l.s) * ss(0.62, 0.4, l.s));
    c = blend(c, INK, ss(0.186, 0.172, l.s)); // hood and flank line
    const dx = (l.s - 0.163) / 0.036;
    const dy = (l.p.y - 0.003) / 0.0135;
    const r = Math.hypot(dx * 0.94 + dy * 0.34, -dx * 0.34 + dy * 0.94);
    return blend(c, ORANGE, ss(1.12, 0.84, r));
  },
};
registerSpecies({
  id: "king_p",
  name: "King penguin",
  latin: "Aptenodytes patagonicus",
  group: "Penguins",
  cm: 92,
  water: "salt",
  temp: [0, 13],
  diet: "meat",
  temper: "calm",
  speed: 0.9,
  zone: [0.3, 0.96],
  shape: "body",
  school: 0.7,
  leap: 0.9,
  mood: "dart",
  most: 30,
});
