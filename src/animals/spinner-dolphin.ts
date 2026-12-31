import { BODIES, type Fish, type MoveContext, fluke, registerSpecies } from '../engine/index.ts';
import { blend, ss, tone, wrap } from './shared/tones.ts';

// ---------- Spinner dolphin ----------
// Slender, with a long thin beak, a tall upright fin and three clean bands: dark cape, grey side, white belly.
const CAPE = tone('#2c343d'), SIDE = tone('#76838f'), BELLY = tone('#eceae6'), LINE = tone('#2a3038');
BODIES.spinner = { ...BODIES.dolphin, mottle: .03, eye: [.148, .004, .040, .0040],
  sections: [[0, -.012, -.017, .005], [.012, -.006, -.023, .010], [.05, -.003, -.026, .0135], [.085, .002, -.029, .018], [.108, .022, -.034, .029], [.145, .038, -.043, .042], [.21, .052, -.056, .055], [.3, .063, -.068, .066], [.4, .066, -.071, .068], [.52, .060, -.063, .059], [.64, .049, -.049, .043], [.76, .036, -.034, .026], [.86, .024, -.022, .013], [.93, .015, -.013, .009], [.98, .008, -.008, .007], [1, .002, -.002, .003]],
  fins: [{ part: 1, pair: true, edge: [[.250, -.036, .046], [.205, -.070, .076], [.150, -.098, .100], [.095, -.112, .112]], chord: [.066, .060, .040, .005], thick: .13 }, { part: 3, edge: [[.050, .058, 0], [.020, .098, 0], [-.012, .136, 0], [-.035, .158, 0]], chord: [.105, .080, .052, .006], thick: .12 }, fluke(.118, .062)],
  paint: l => { if (l.part === 3) return blend(CAPE, SIDE, .15); if (l.part) return blend(CAPE, SIDE, l.under * .35); const cape = .34 - .42 * Math.exp(-(((l.s - .42) / .20) ** 2)) + .25 * ss(.62, .85, l.s), low = -.44 + .18 * ss(.55, .85, l.s) - .10 * ss(.22, .1, l.s);
    let c = blend(BELLY, SIDE, ss(low - .06, low + .06, l.v)); c = blend(c, CAPE, ss(cape - .07, cape + .07, l.v)); c = blend(c, LINE, ss(.0055, .002, Math.abs(l.p.y - (.002 + (l.s - .148) * -.42))) * ss(.145, .155, l.s) * ss(.255, .235, l.s) * .8); // from the eye to the flipper
    c = blend(c, LINE, ss(.0045, .0015, Math.abs(l.p.y - .004)) * ss(.09, .10, l.s) * ss(.15, .14, l.s) * .7); const beak = ss(.120, .070, l.s); c = blend(c, blend(blend(BELLY, SIDE, ss(-.5, -.3, l.v)), CAPE, ss(-.05, .4, l.v)), beak); c = blend(c, LINE, (1 - ss(.0, .0025, Math.abs(l.p.y + .0145 + (.1 - l.s) * .02))) * beak * .9); return l.s < .010 ? LINE : c; } };
/** Out of the water it turns round its own length, up to seven times in one leap; no other dolphin does it so well. */
function spin(f: Fish, c: MoveContext) {
  const d = f.data; if (f.flying) { if (!d.out) { d.out = 1; d.w = (c.rnd() < .5 ? -1 : 1) * (16 + c.rnd() * 12); } f.roll = (f.roll ?? 0) + d.w * c.dt; return false; }
  if (d.out) { d.out = 0; f.roll = wrap(f.roll ?? 0); } if (f.roll) f.roll *= Math.exp(-2.4 * c.dt); return false;
}
registerSpecies({ id: 'spinner', name: 'Spinner dolphin', latin: 'Stenella longirostris', group: 'Whales and dolphins', cm: 190, water: 'salt', temp: [22, 31], diet: 'meat', temper: 'calm', speed: .72, zone: [.35, .97], shape: 'body', school: .75, leap: 2.6, mood: 'look', most: 20, move: spin });
