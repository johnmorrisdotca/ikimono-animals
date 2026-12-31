import * as THREE from 'three';
import { BODIES, type Body, type Fish, type MoveContext, hex, registerSpecies, water } from '../engine/index.ts';
import { noise } from './shared/noise.ts';
import { curve } from './shared/curve.ts';

type RGB = [number, number, number];
const ss = THREE.MathUtils.smoothstep, mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], fl = (p: THREE.Vector3, f: number) => noise(p.x * f, p.y * f, p.z * f);
/** The lip line arches high over the lower jaw, then drops in front of the eye. */
const lip = curve([[0, -.018], [.03, .004], [.075, .030], [.125, .038], [.165, .020], [.190, -.020], [.205, -.062]]);
const fluke = (w: number, c: number, x: number): Body['fins'][number] => ({ part: 2, pair: true, edge: [[x + .02, 0, 0], [x - .002, 0, w * .35], [x - .035, 0, w * .75], [x - .075, 0, w]], chord: [c, c * .95, c * .55, .006], thick: .10 });
const RIGHT: Body = { mode: 0, rough: .42, mottle: .10, eye: [.212, -.040, .1, .0030],
  sections: [[0, .000, -.028, .012], [.012, .018, -.050, .028], [.04, .034, -.078, .048], [.085, .046, -.100, .070], [.14, .054, -.114, .088], [.2, .064, -.122, .104], [.28, .086, -.130, .122], [.38, .104, -.132, .134], [.48, .105, -.122, .130], [.58, .092, -.100, .110], [.68, .068, -.070, .080], [.78, .045, -.042, .050], [.87, .028, -.025, .026], [.94, .016, -.014, .014], [.98, .008, -.008, .010], [1, .002, -.002, .003]],
  fins: [{ part: 1, pair: true, edge: [[.235, -.080, .088], [.215, -.115, .140], [.180, -.140, .188], [.135, -.152, .222], [.085, -.155, .236]], chord: [.085, .118, .128, .104, .035], thick: .15 }, fluke(.185, .098, -.445)],
  paint: l => { const k = hex('#161a1e'), grey = hex('#2c343a'), white = hex('#dcd8c8'), n = fl(l.p, 34) * .6 + fl(l.p, 90) * .4; let c = mix(k, grey, ss(fl(l.p, 12), .35, .75)); if (l.part) return mix(c, grey, l.under * .5);
    c = mix(c, hex('#c9cdc9'), ss(-l.v + (fl(l.p, 9) - .5) * .9, .86, .98) * ss(l.s, .34, .42) * ss(.74 - l.s, 0, .08)); // a white patch under the belly
    if (l.s < .21) { const y = lip(l.s); c = mix(c, hex('#46525a'), ss(y - l.p.y, .002, .010) * ss(l.p.y, y - .075, y - .02) * .75); c = mix(c, [.004, .005, .006], 1 - ss(Math.abs(l.p.y - y), .002, .0065)); }
    // callosities: the bonnet, a broken row along the snout, brows, chin and lower lip
    const z = Math.abs(l.p.z), top = l.v > .25 ? 1 : 0, d = (s: number, r: number, q = 0) => 1 - ss(Math.hypot(l.s - s, (z - q) * 1.1) / r, .55, 1.05); let w = top * Math.max(d(.022, .030), d(.062, .016), d(.092, .013), d(.122, .012), d(.150, .013), d(.182, .017), l.p.y > lip(.17) ? 1 - ss(Math.hypot(l.s - .196, l.p.y + .004) / .017, .5, 1.05) : 0);
    w = Math.max(w, 1 - ss(Math.hypot(l.s - .196, l.p.y + .006) / .016, .5, 1.05), 1 - ss(Math.hypot(l.s - .028, l.p.y + .052) / .017, .5, 1.05), 1 - ss(Math.hypot(l.s - .062, l.p.y + .074) / .013, .5, 1.05)); if (l.s > .05 && l.s < .17) w = Math.max(w, (1 - ss(Math.abs(l.p.y - lip(l.s) + .012), .003, .009)) * ss(fl(l.p, 48), .50, .62));
    return mix(c, white, Math.min(1, w * 1.5) * ss(n, .22, .46)); } };
BODIES.rightwhale = RIGHT;
BODIES.rightwhalecalf = { ...RIGHT, rough: .38, sections: RIGHT.sections.map(([s, t, b, h]) => [s, t * .92, b * .92, h * .90]), paint: l => mix(RIGHT.paint(l), hex('#5b666c'), .22) };
BODIES.elephantseal = { mode: 1, rough: .6, mottle: .12, eye: [.052, .022, .034, .0062], beak: { len: .052, r: .030, color: '#544840', drop: -.034 },
  sections: [[0, .012, -.022, .016], [.012, .034, -.032, .030], [.035, .046, -.036, .036], [.07, .048, -.046, .046], [.12, .056, -.066, .064], [.2, .088, -.096, .096], [.32, .110, -.112, .122], [.46, .108, -.108, .122], [.6, .086, -.084, .100], [.72, .060, -.058, .072], [.82, .038, -.036, .048], [.89, .022, -.020, .030], [.93, .010, -.010, .018], [.955, .002, -.002, .006]],
  fins: [{ part: 1, pair: true, edge: [[.245, -.068, .072], [.215, -.092, .100], [.175, -.108, .120], [.145, -.112, .126]], chord: [.060, .060, .048, .008], thick: .16 }, { part: 2, pair: true, dir: [-1, 0, .1], edge: [[-.37, .010, .012], [-.40, .032, .022], [-.44, .054, .034], [-.47, .064, .040]], chord: [.06, .07, .065, .02], thick: .1 }],
  paint: l => { let c = mix(hex('#8d7f6e'), hex('#5a4d42'), ss(l.v, -.7, .4)); const n = fl(l.p, 26); c = mix(c, hex('#7a6b5c'), ss(n, .5, .8) * .6); if (l.s > .08 && l.s < .26 && l.v < .3) c = mix(c, hex('#97796a'), ss(fl(l.p, 60), .5, .75) * .6); return l.part ? mix(c, hex('#3a2e26'), .45) : c; } };

const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
/** One slow lap of the bay, rising to breathe on the way. */
function lap(o: THREE.Vector3, th: number, len: number, w: MoveContext['world'], out: number) {
  const Y = water.uSurfaceY.value, hx = (w.max.x - w.min.x) / 2 * .80, up = ss(Math.sin(th * 2 + .6), -.6, 1); return o.set((w.min.x + w.max.x) / 2 + Math.cos(th) * hx, THREE.MathUtils.lerp(Y - len * .30, Y - len * .092, up) - out * len * .1, w.min.z * .36 + Math.sin(th) * -w.min.z * .34 - out * len * .3); }
function steer(f: Fish, to: THREE.Vector3, dt: number) { P0.copy(f.p); f.p.lerp(to, Math.min(1, dt * 2)); f.v.lerp(P1.copy(f.p).sub(P0).divideScalar(dt), Math.min(1, dt * 1.5)); const y = Math.atan2(-f.v.z, f.v.x), d = Math.atan2(Math.sin(y - f.yaw), Math.cos(y - f.yaw)); f.yaw += d * Math.min(1, dt * 1.6); f.bend += (THREE.MathUtils.clamp(d, -.5, .5) * -.6 - f.bend) * Math.min(1, dt); f.pitch += (THREE.MathUtils.clamp(Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)), -.16, .16) - f.pitch) * Math.min(1, dt); }
function blow(f: Fish, c: MoveContext) { const Y = water.uSurfaceY.value, D = f.data, up = f.p.y > Y - f.len * .105; D.wait = (D.wait ?? 0) - c.dt; if (up && D.wait <= 0) { D.wait = 9; P0.set(f.p.x + Math.cos(f.yaw) * f.len * .31, Y, f.p.z - Math.sin(f.yaw) * f.len * .31); c.shoal.onSplash?.(P0, f.len * .10); } }
const base = { latin: 'Eubalaena australis', group: 'Whales and dolphins', water: 'salt', temp: [2, 20], diet: 'plankton', temper: 'calm', zone: [.3, .9], shape: 'body', mood: 'look' } as const;
registerSpecies({ ...base, temp: [2, 20], zone: [.3, .9], id: 'rightwhale', name: 'Southern right whale', cm: 1400, speed: .08, most: 4,
  spawn(f, c) { f.data.th = 1.95 + (c.shoal.fish.length - 1) * 2.1; lap(f.p, f.data.th, f.len, c.world, 0); },
  move(f, c) { const dt = c.dt; if (dt <= 0) return true; const hx = (c.world.max.x - c.world.min.x) * .4, k = f.react > 0 ? 1.8 : 1; f.data.th += dt * k * .95 / Math.hypot(Math.sin(f.data.th) * hx, 5); steer(f, lap(P1, f.data.th, f.len, c.world, 0).clone(), dt); f.phase += dt * 1.15 * k; blow(f, c); return true; } });
registerSpecies({ ...base, temp: [2, 20], zone: [.3, .9], id: 'rightwhalecalf', name: 'Southern right whale calf', cm: 600, speed: .12, most: 4,
  spawn(f, c) { f.data.o = c.shoal.fish.length - 1; f.data.th = 1.8 + f.data.o * 2.1; lap(f.p, f.data.th, f.len * 2, c.world, 0); },
  move(f, c) { const dt = c.dt; if (dt <= 0) return true; const mums = c.shoals.find(s => s.s.id === 'rightwhale')?.fish, m = mums?.length ? mums[f.data.o % mums.length] : null;
    if (m) { // beside the mother, now and then dropping back or slipping under her chin
      const t = c.time, cx = Math.cos(m.yaw), cz = -Math.sin(m.yaw), along = m.len * (-.14 + .14 * Math.sin(t * .11)), side = m.len * .20; const s = cx > 0 ? 1 : -1; P1.set(m.p.x + cx * along - cz * side * s, Math.min(water.uSurfaceY.value - f.len * .075, m.p.y + m.len * (-.15 + .05 * Math.sin(t * .17 + 1))), m.p.z + cz * along + cx * side * s); steer(f, P1.clone(), dt); }
    else { f.data.th += dt * .10; steer(f, lap(P1, f.data.th, f.len * 2, c.world, 0).clone(), dt); }
    f.phase += dt * (f.react > 0 ? 3.4 : 2.1); blow(f, c); return true; } });
registerSpecies({ id: 'elephantseal', name: 'Southern elephant seal', latin: 'Mirounga leonina', group: 'Seals, otters and manatees', cm: 450, water: 'salt', temp: [-2, 18], diet: 'meat', temper: 'predator', speed: .25, zone: [.1, .8], shape: 'body', mood: 'look' });
