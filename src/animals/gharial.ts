import { type Fish, MAKERS, type Shoal, registerSpecies } from "../engine/index.ts";
import { type Look, type Skin, ss } from "./shared/sculpt.ts";

// ---------- Gharial: the alligator's sculpture with a gharial's long, thin, needle-toothed snout ----------
interface Base extends Shoal {
  skin(): Skin;
  look(): Look;
  st(f: Fish, init: () => Record<string, number>): Record<string, number>;
}
const Alligator = MAKERS.alligator as unknown as new (...a: never[]) => Base;
const N = 33;
const JAW = 34;
const HINGE = Math.round(0.15 * N) / N; // spine bones, the jaw's own bone, and where it hangs
class Gharial extends Alligator {
  override skin() {
    const S = super.skin();
    const k = S as unknown as { P: number[]; O: number[]; B: number[]; C: number[] };
    for (let i = 0; i < k.P.length / 3; i++) {
      const a = k.B[i * 4];
      const w = k.B[i * 4 + 2];
      const jaw = a === JAW;
      const on = jaw ? k.O[i * 3] + HINGE : a > N ? 1 : (a + (k.B[i * 4 + 1] > N ? 0 : w)) / N + k.O[i * 3];
      if (on < 0.16) {
        const slim = 1 - 0.7 * ss(0.145, 0.092, on);
        const fwd = Math.max(0, 0.118 - on) * 0.85;
        const tip = Math.exp(-(((on - 0.004) / 0.011) ** 2));
        const y0 = k.O[i * 3 + 1];
        const up = jaw ? 0 : Math.max(0, y0) * 1.1 * tip; // widens again at the tip, with the male's round knob on top
        const z = k.O[i * 3 + 2] * (slim + 0.22 * tip);
        const y = y0 * (1 - 0.34 * ss(0.13, 0.08, on)) + up;
        k.P[i * 3] += fwd;
        k.P[i * 3 + 1] += y - y0;
        k.P[i * 3 + 2] += (z - k.O[i * 3 + 2]) * Math.sign(k.P[i * 3 + 2] * k.O[i * 3 + 2] || 1);
        k.O[i * 3] -= fwd;
        k.O[i * 3 + 1] = y;
        k.O[i * 3 + 2] = z;
      }
      const c = i * 3;
      k.C[c] = Math.min(1, k.C[c] * 1.75 + 0.015);
      k.C[c + 1] = Math.min(1, k.C[c + 1] * 1.62 + 0.014);
      k.C[c + 2] = Math.min(1, k.C[c + 2] * 1.85 + 0.008);
    }
    return S;
  }
  /** Shy of people: it closes its mouth and slips under. */
  override poke(i: number) {
    const f = this.fish[i];
    const s = this.st(f, () => ({}));
    f.react = 2;
    f.mood = "tuck";
    s.rest = -1;
    s.dive = 1;
    s.sink = Math.max(s.sink ?? 0, 0.15);
    s.sp = f.len * 0.3;
    s.tx = f.p.x + Math.cos(f.yaw) * f.len * 2;
    s.tz = f.p.z;
    return f;
  }
}
MAKERS.gharial = Gharial as unknown as typeof Shoal;
registerSpecies({
  id: "gharial",
  name: "Gharial",
  latin: "Gavialis gangeticus",
  shape: "body",
  group: "Pond and river",
  cm: 360,
  water: "fresh",
  temp: [18, 34],
  diet: "meat",
  temper: "predator",
  speed: 0.1,
  zone: [0.6, 1],
});
