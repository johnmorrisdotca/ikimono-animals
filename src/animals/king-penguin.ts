import { BODIES, registerSpecies } from '../engine/index.ts';
import { blend, ss, tone } from './shared/tones.ts';

// ---------- King penguin ----------
// Slimmer than the emperor, with a longer bill, silver back, and an orange patch behind the ear closed off by a black line.
const E = BODIES.emperor_p, SILVER = tone('#5d6b78'), INK = tone('#0b0d11'), WHITE = tone('#f2f1ec'), ORANGE = tone('#f58a10'), GOLD = tone('#f6b83a');
BODIES.king_p = { ...E, beak: { len: .098, r: .0098, color: '#1c1717', drop: -.012 }, eye: [.108, .011, .0285, .0035],
  sections: [[.06, .001, -.012, .006], [.072, .015, -.019, .017], [.1, .031, -.025, .030], [.14, .035, -.032, .035], [.19, .041, -.044, .044], [.27, .064, -.074, .071], [.38, .084, -.098, .092], [.5, .089, -.104, .099], [.62, .081, -.094, .091], [.73, .060, -.070, .071], [.82, .037, -.040, .043], [.9, .019, -.017, .027], [.96, .008, -.006, .018], [1, .002, -.001, .005]],
  paint: l => { if (l.part === 1) return blend(SILVER, WHITE, l.under * .95); if (l.part === 2) return INK;
    const edge = .02; let c = blend(WHITE, SILVER, ss(edge, edge + .10, l.v)); c = blend(c, GOLD, ss(.335, .20, l.s) * ss(.0, -.45, l.v) * .95); c = blend(c, ORANGE, ss(.255, .188, l.s) * ss(-.15, -.6, l.v) * .85);
    c = blend(c, INK, ss(.06, .0, Math.abs(l.v - edge) - .035) * ss(.17, .20, l.s) * ss(.62, .40, l.s)); c = blend(c, INK, ss(.186, .172, l.s)); // hood and flank line
    const dx = (l.s - .163) / .036, dy = (l.p.y - .003) / .0135, r = Math.hypot(dx * .94 + dy * .34, -dx * .34 + dy * .94); return blend(c, ORANGE, ss(1.12, .84, r)); } };
registerSpecies({ id: 'king_p', name: 'King penguin', latin: 'Aptenodytes patagonicus', group: 'Penguins', cm: 92, water: 'salt', temp: [0, 13], diet: 'meat', temper: 'calm', speed: .9, zone: [.3, .96], shape: 'body', school: .7, leap: .9, mood: 'dart', most: 30 });
