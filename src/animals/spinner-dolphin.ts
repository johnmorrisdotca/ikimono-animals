import { BODIES, type Fish, type MoveContext, fluke, registerSpecies } from "../engine/index.ts";
import { blend, ss, tone, wrap } from "./shared/tones.ts";

// ---------- Spinner dolphin ----------
// Slender, with a long thin beak, a tall upright fin and three clean bands: dark cape, grey side, white belly.
const CAPE = tone("#2c343d");
const SIDE = tone("#76838f");
const BELLY = tone("#eceae6");
const LINE = tone("#2a3038");
BODIES.spinner = {
  ...BODIES.dolphin,
  mottle: 0.03,
  eye: [0.148, 0.004, 0.04, 0.004],
  sections: [
    [0, -0.012, -0.017, 0.005],
    [0.012, -0.006, -0.023, 0.01],
    [0.05, -0.003, -0.026, 0.0135],
    [0.085, 0.002, -0.029, 0.018],
    [0.108, 0.022, -0.034, 0.029],
    [0.145, 0.038, -0.043, 0.042],
    [0.21, 0.052, -0.056, 0.055],
    [0.3, 0.063, -0.068, 0.066],
    [0.4, 0.066, -0.071, 0.068],
    [0.52, 0.06, -0.063, 0.059],
    [0.64, 0.049, -0.049, 0.043],
    [0.76, 0.036, -0.034, 0.026],
    [0.86, 0.024, -0.022, 0.013],
    [0.93, 0.015, -0.013, 0.009],
    [0.98, 0.008, -0.008, 0.007],
    [1, 0.002, -0.002, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.25, -0.036, 0.046],
        [0.205, -0.07, 0.076],
        [0.15, -0.098, 0.1],
        [0.095, -0.112, 0.112],
      ],
      chord: [0.066, 0.06, 0.04, 0.005],
      thick: 0.13,
    },
    {
      part: 3,
      edge: [
        [0.05, 0.058, 0],
        [0.02, 0.098, 0],
        [-0.012, 0.136, 0],
        [-0.035, 0.158, 0],
      ],
      chord: [0.105, 0.08, 0.052, 0.006],
      thick: 0.12,
    },
    fluke(0.118, 0.062),
  ],
  paint: (l) => {
    if (l.part === 3) return blend(CAPE, SIDE, 0.15);
    if (l.part) return blend(CAPE, SIDE, l.under * 0.35);
    const cape = 0.34 - 0.42 * Math.exp(-(((l.s - 0.42) / 0.2) ** 2)) + 0.25 * ss(0.62, 0.85, l.s);
    const low = -0.44 + 0.18 * ss(0.55, 0.85, l.s) - 0.1 * ss(0.22, 0.1, l.s);
    let c = blend(BELLY, SIDE, ss(low - 0.06, low + 0.06, l.v));
    c = blend(c, CAPE, ss(cape - 0.07, cape + 0.07, l.v));
    c = blend(
      c,
      LINE,
      ss(0.0055, 0.002, Math.abs(l.p.y - (0.002 + (l.s - 0.148) * -0.42))) * ss(0.145, 0.155, l.s) * ss(0.255, 0.235, l.s) * 0.8,
    ); // from the eye to the flipper
    c = blend(c, LINE, ss(0.0045, 0.0015, Math.abs(l.p.y - 0.004)) * ss(0.09, 0.1, l.s) * ss(0.15, 0.14, l.s) * 0.7);
    const beak = ss(0.12, 0.07, l.s);
    c = blend(c, blend(blend(BELLY, SIDE, ss(-0.5, -0.3, l.v)), CAPE, ss(-0.05, 0.4, l.v)), beak);
    c = blend(c, LINE, (1 - ss(0.0, 0.0025, Math.abs(l.p.y + 0.0145 + (0.1 - l.s) * 0.02))) * beak * 0.9);
    return l.s < 0.01 ? LINE : c;
  },
};
/** Out of the water it turns round its own length, up to seven times in one leap; no other dolphin does it so well. */
function spin(f: Fish, c: MoveContext) {
  const d = f.data;
  if (f.flying) {
    if (!d.out) {
      d.out = 1;
      d.w = (c.rnd() < 0.5 ? -1 : 1) * (16 + c.rnd() * 12);
    }
    f.roll = (f.roll ?? 0) + d.w * c.dt;
    return false;
  }
  if (d.out) {
    d.out = 0;
    f.roll = wrap(f.roll ?? 0);
  }
  if (f.roll) f.roll *= Math.exp(-2.4 * c.dt);
  return false;
}
registerSpecies({
  id: "spinner",
  name: "Spinner dolphin",
  latin: "Stenella longirostris",
  group: "Whales and dolphins",
  cm: 190,
  water: "salt",
  temp: [22, 31],
  diet: "meat",
  temper: "calm",
  speed: 0.72,
  zone: [0.35, 0.97],
  shape: "body",
  school: 0.75,
  leap: 2.6,
  mood: "look",
  most: 20,
  move: spin,
});
