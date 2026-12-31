import { type Fish, MAKERS, type Shoal, registerSpecies } from '../engine/index.ts';
import { type Look, type Skin, ss } from './shared/sculpt.ts';

// ---------- Gharial: the alligator's sculpture with a gharial's long, thin, needle-toothed snout ----------
interface Base extends Shoal { skin(): Skin; look(): Look; st(f: Fish, init: () => Record<string, number>): Record<string, number> }
const Alligator = MAKERS.alligator as unknown as new (...a: never[]) => Base;
const N = 33, JAW = 34, HINGE = Math.round(.150 * N) / N; // spine bones, the jaw's own bone, and where it hangs
class Gharial extends Alligator {
  override skin() {
    const S = super.skin(), k = S as unknown as { P: number[]; O: number[]; B: number[]; C: number[] };
    for (let i = 0; i < k.P.length / 3; i++) { const a = k.B[i * 4], w = k.B[i * 4 + 2], jaw = a === JAW, on = jaw ? k.O[i * 3] + HINGE : a > N ? 1 : (a + (k.B[i * 4 + 1] > N ? 0 : w)) / N + k.O[i * 3];
      if (on < .16) { const slim = 1 - .70 * ss(.145, .092, on), fwd = Math.max(0, .118 - on) * .85, tip = Math.exp(-(((on - .004) / .011) ** 2)), y0 = k.O[i * 3 + 1], up = jaw ? 0 : Math.max(0, y0) * 1.1 * tip; // widens again at the tip, with the male's round knob on top
        const z = k.O[i * 3 + 2] * (slim + .22 * tip), y = y0 * (1 - .34 * ss(.13, .08, on)) + up; k.P[i * 3] += fwd; k.P[i * 3 + 1] += y - y0; k.P[i * 3 + 2] += (z - k.O[i * 3 + 2]) * Math.sign(k.P[i * 3 + 2] * k.O[i * 3 + 2] || 1); k.O[i * 3] -= fwd; k.O[i * 3 + 1] = y; k.O[i * 3 + 2] = z; }
      const c = i * 3; k.C[c] = Math.min(1, k.C[c] * 1.75 + .015); k.C[c + 1] = Math.min(1, k.C[c + 1] * 1.62 + .014); k.C[c + 2] = Math.min(1, k.C[c + 2] * 1.85 + .008); }
    return S;
  }
  /** Shy of people: it closes its mouth and slips under. */
  override poke(i: number) { const f = this.fish[i], s = this.st(f, () => ({})); f.react = 2; f.mood = 'tuck'; s.rest = -1; s.dive = 1; s.sink = Math.max(s.sink ?? 0, .15); s.sp = f.len * .3; s.tx = f.p.x + Math.cos(f.yaw) * f.len * 2; s.tz = f.p.z; return f; }
}
MAKERS.gharial = Gharial as unknown as typeof Shoal;
registerSpecies({ id: 'gharial', name: 'Gharial', latin: 'Gavialis gangeticus', shape: 'body', group: 'Pond and river', cm: 360, water: 'fresh', temp: [18, 34], diet: 'meat', temper: 'predator', speed: .1, zone: [.6, 1] });
