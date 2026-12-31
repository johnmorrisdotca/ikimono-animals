import * as THREE from 'three';
import { type Model, texture } from '../../engine/index.ts';
import { BODY, CLAW, CLUB, col, EYE, FEELER, FLAP, flat, LEG, mesh, model, type Paint, Rig, SOFT, TEX, type V3, wob } from './rig.ts';

const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, THREE.MathUtils.clamp(k, 0, 1)), S = THREE.MathUtils.smoothstep;
const BLACK = flat('#07080a');
const tex = (n: string) => Promise.all([texture(`${TEX}${n}.webp`), texture(`${TEX}${n}_n.webp`, { srgb: false })]);
/** A jointed walking leg from hip to toe with swollen joints. */
function leg(r: Rig, hip: V3, knee: V3, wrist: V3, toe: V3, th: number, phase: number, side: number, paint: Paint, flatten = 1.5) {
  r.tube([hip, knee, wrist, toe], [[.75, .5], [1, .8], [1.05, .85], [.62, .55], [.9, .7], [.8, .65], [.55, .5], [.6, .5], [.35, .3], [.06, .06]].map(([a, b]) => [a * th * flatten, b * th] as [number, number]), { kind: LEG, phase, side, w: t => S(t, 0, 1), paint, sides: 7, steps: 18, smooth: false });
}

export interface CrabLook { shell(p: THREE.Vector3, up: number): THREE.Color; claw(p: THREE.Vector3, tip: number): THREE.Color; leg: Paint; rough?: number; coat?: number; mottle?: number; fuzz?: number; legs?: number; spots?: [string, number, number, number]; bits?(r: Rig): void }
/** Carapace and claws from the Smithsonian blue crab, with walking legs of our own. */
export async function crab(o: CrabLook): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh('crab'), tex('crab')]), r = new Rig(), lift = .16, L = o.legs ?? 1;
  r.scan(g, new THREE.Matrix4().makeTranslation(0, lift, 0), (p, n) => { const k = S(p.x, .19, .23) * (Math.abs(p.z) < .6 ? 1 : 0), tip = S(.17 - Math.abs(p.z), 0, .1) * S(p.x, .25, .28); return k > .5 || Math.abs(p.z) > .24 ? o.claw(p, tip) : o.shell(p, n.y); },
    p => { const c = Math.max(S(p.x, .18, .30), S(Math.abs(p.z), .24, .36) * S(p.x, .05, .15)); return c > 0 ? [CLAW, 0, c, Math.sign(p.z)] : [BODY, 0, 0, 0]; });
  r.close(g, new THREE.Matrix4().makeTranslation(0, lift, 0), c => new THREE.Vector3(.02, lift + .02, Math.sign(c.z) * .125), p => o.shell(p, -.3).clone().multiplyScalar(.6));
  for (const s of [1, -1]) {
    [[.07, 26], [.01, 5], [-.05, -16], [-.105, -42]].forEach(([x, a], i) => { const q = a * Math.PI / 180, l = [.92, 1, 1, .86][i] * L, X = (d: number) => x + Math.sin(q) * d * l, Z = (d: number) => s * (.15 + Math.cos(q) * d * l); leg(r, [x, lift - .03, s * .13], [X(.17), lift + .10, Z(.17)], [X(.27), lift + .03, Z(.27)], [X(.37), 0, Z(.36)], .021, i * 2.4 + (s > 0 ? 0 : Math.PI), s, o.leg); });
    r.tube([[.155, lift + .035, s * .045], [.185, lift + .06, s * .052]], [[.010, .010], [.011, .011]], { kind: EYE, side: s, w: () => 1, paint: p => o.shell(p, 1), sides: 6 }).blob([.19, lift + .069, s * .053], [.015, .017, .015], { kind: EYE, side: s, w: 1, paint: BLACK });
    r.tube([[.17, lift + .02, s * .025], [.23, lift + .07, s * .05], [.27, lift + .13, s * .07]], [[.004, .004], [.002, .002], [.001, .001]], { kind: FEELER, side: s, w: t => t * .5, paint: o.leg, sides: 4 });
  }
  o.bits?.(r); return model(r, { map, normalMap, rough: o.rough ?? .4, coat: o.coat ?? .5, stride: [0, 0, .10], mottle: o.mottle ?? .3, fuzz: o.fuzz, spots: o.spots });
}
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const under = col('#e9d9bd');
export const reefcrab = () => { const a = col('#c4200f'), b = col('#7c0d0a'), c = col('#ff7a3a'), tipc = col('#1b0f0e'); return crab({ rough: .3, coat: .8, mottle: .22, shell: (p, up) => mix(mix(mix(a, b, wob(p, 26) * .8 + .2), c, S(p.x, .10, .20) * .5), under, S(-up, .1, .7)), claw: (p, t) => mix(mix(a, c, wob(p, 20) * .5 + .2), tipc, t), leg: (_p, t) => mix(mix(a, b, Math.sin(t * 28) * .5 + .3), c, S(t, .85, 1)) }); };
export const shorecrab = () => { const a = col('#5a6328'), b = col('#23290f'), c = col('#b9a865'), o = col('#b5672f'); return crab({ rough: .5, mottle: .55, spots: ['#a89e62', 120, .40, .6], shell: (p, up) => mix(mix(a, b, wob(p, 40) + .25), mix(o, under, .4), S(-up, .1, .6)), claw: (p, t) => mix(mix(a, o, .35 + wob(p, 30) * .3), c, t * .6), leg: (p, t) => mix(mix(a, b, wob(p, 60) * .8 + .2), o, S(t, .6, 1) * .7) }); };
export const sallycrab = () => { const a = col('#d8340f'), b = col('#ffb02e'), c = col('#6fc4d8'), d = col('#6a1509'); return crab({ rough: .35, coat: .7, mottle: .3, legs: 1.08, spots: ['#ffc24a', 130, .42, .75], shell: (p, up) => mix(mix(mix(a, d, wob(p, 30) * .9 + .1), b, S(p.x, .08, .2) * .5), c, S(-up, 0, .5) * .9 + (p.x > .15 ? .25 : 0)), claw: (_p, t) => mix(mix(a, col('#d9486a'), .4), under, t * .7), leg: (p, t) => mix(mix(a, d, Math.sin(t * 40 + p.x * 20) * .45 + .2), b, S(t, .9, 1) * .6) }); };
export const decoratorcrab = () => { const a = col('#7a5a3c'), b = col('#3f2c1c'); return crab({ rough: .85, coat: 0, mottle: .6, fuzz: .03, legs: 1.05, shell: p => mix(a, b, wob(p, 40) + .3), claw: (p, t) => mix(mix(a, b, wob(p, 50)), col('#d9b48a'), t * .6), leg: (_p, t) => mix(a, b, Math.sin(t * 34) * .4 + .4),
  bits(r) { const C = ['#c8452e', '#d98a2a', '#7a9a3c', '#b56a9a', '#e0cfa0', '#8a4a6a'].map(c => col(c).lerp(a, .4));
    for (let i = 0; i < 46; i++) { const c = C[i % 6], u = rnd(i), v = rnd(i + 50), onLeg = i > 32, x = onLeg ? (u - .5) * .3 : -.14 + u * .27, z = onLeg ? (v < .5 ? -1 : 1) * (.24 + rnd(i + 9) * .12) : (v - .5) * .34, y = onLeg ? .215 : .262 - 1.6 * (x * x + z * z), k = i % 3, h = .035 + rnd(i + 7) * .05;
      if (k === 0) r.blob([x, y, z], [h * .5, h * .42, h * .5], { paint: p => mix(c, b, wob(p, 160) * .8 + .15), detail: 7 });
      else for (let j = 0; j < (k === 1 ? 5 : 3); j++) { const an = j * 2.4 + i, s = k === 1 ? .5 : .28; r.tube([[x, y - .01, z], [x + Math.cos(an) * h * s * .6, y + h * .7, z + Math.sin(an) * h * s * .6], [x + Math.cos(an) * h * s * 1.5, y + h * (1.2 + rnd(j + i)), z + Math.sin(an) * h * s * 1.5]], k === 1 ? [[.004, .004], [.003, .010], [.001, .003]] : [[.007, .007], [.009, .009], [.008, .008]], { kind: FEELER, phase: j, w: t => t * .35, paint: (_, t) => mix(b, c, t + .3), sides: 4, steps: 3 }); } } } }); };

export async function hermitcrab(): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh('shell'), tex('shell')]), r = new Rig(), a = col('#c8401c'), b = col('#5a1608'), w = col('#f4e3cf');
  // spire back and up, mouth down and forward
  const M = new THREE.Matrix4().makeTranslation(-.10, .33, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.5, 0, 1.95, 'ZYX'))).multiply(new THREE.Matrix4().makeScale(.62, .62, .62)).multiply(new THREE.Matrix4().makeTranslation(0, -.5, 0));
  r.scan(g, M, () => col('#ffffff').multiplyScalar(1.9), () => [BODY, 0, 0, 0]);
  const P: Paint = (_, t) => mix(mix(a, b, Math.sin(t * 34) * .5 + .25), w, t > .86 ? .5 : 0);
  r.tube([[.03, .205, 0], [.13, .195, 0], [.25, .185, 0]], [[.02, .03], [.07, .08], [.085, .085], [.055, .06], [.01, .02]], { kind: SOFT, paint: P, sides: 10 });
  for (const s of [1, -1]) {
    [[.16, .30, .5], [.10, .34, .0]].forEach(([x, l, f], i) => leg(r, [x, .17, s * .06], [x + f * .22 + .05, .27, s * (.06 + l * .55)], [x + f * .3 + .08, .15, s * (.06 + l * .85)], [x + f * .5 + .12, 0, s * (.06 + l)], .027, i * 2.6 + (s > 0 ? 0 : Math.PI), s, P));
    const k = s > 0 ? 1.25 : .9; // one claw larger than the other
    r.tube([[.2, .16, s * .06], [.30, .17, s * .14], [.37, .13, s * .14], [.46, .10, s * .10]], [[.026, .024], [.034 * k, .032 * k], [.05 * k, .036 * k], [.056 * k, .034 * k], [.03 * k, .02 * k], [.006, .006]], { kind: CLAW, side: s, w: t => S(t, .1, .7) * .7, paint: P, sides: 9 });
    r.tube([[.38, .155, s * .12], [.43, .15, s * .085], [.475, .11, s * .075]], [[.022 * k, .018], [.02 * k, .016], [.004, .004]], { kind: CLAW, side: s, w: () => .7, paint: (p, t) => mix(P(p, t, 0), w, t), sides: 7 });
    r.tube([[.23, .22, s * .025], [.285, .285, s * .045]], [[.010, .010], [.011, .011]], { kind: EYE, side: s, w: () => 1, paint: flat('#e8924a'), sides: 6 }).blob([.29, .298, s * .047], [.015, .019, .015], { kind: EYE, side: s, w: 1, paint: flat('#10140f') });
    r.tube([[.24, .20, s * .035], [.36, .27, s * .13], [.52, .30, s * .26], [.66, .25, s * .36]], [[.006, .006], [.004, .004], [.0025, .0025], [.001, .001]], { kind: FEELER, side: s, w: t => t, paint: flat('#d4552a'), sides: 4, steps: 12 });
  }
  return model(r, { map, normalMap, rough: .5, coat: .35, stride: [.055, 0, 0], tuck: [-.02, .22, 0, .93], mottle: .2 });
}

/** Shrimps of the cleaner family share a body plan: humped, thin legged, with very long feelers. */
function shrimp(o: { body: Paint; tail: Paint; feeler: Paint; leg: Paint; clear: number; longFeelers: number; sides?: number }) {
  const r = new Rig();
  r.tube([[.36, .245, 0], [.24, .235, 0], [.08, .245, 0], [-.08, .275, 0], [-.20, .26, 0], [-.30, .19, 0], [-.36, .125, 0]], [[.004, .003], [.032, .026], [.062, .048], [.072, .056], [.074, .056], [.070, .052], [.064, .046], [.056, .040], [.046, .034], [.034, .026], [.018, .018]], { paint: o.body, sides: o.sides ?? 14, steps: 54, ridges: 9, ridge: .09 });
  r.tube([[.27, .265, 0], [.36, .285, 0], [.43, .30, 0]], [[.012, .006], [.008, .004], [.001, .001]], { paint: o.body, sides: 5 }); // the beak
  for (const [dz, l] of [[0, 1], [.5, .95], [-.5, .95], [.95, .85], [-.95, .85]]) r.tube([[-.345, .13, dz * .012], [-.41, .09, dz * .05], [-.47, .055, dz * .095]], [[.008, .012], [.007, .032], [.005, .036 * l], [.002, .012]], { kind: FLAP, w: t => t * .2, paint: o.tail, sides: 8 });
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const x = -.03 - i * .05, y = .205 - Math.max(0, i - 2) * .022; r.tube([[x, y, s * .02], [x - .012, y - .035, s * .026], [x - .03, y - .065, s * .024]], [[.006, .012], [.005, .017], [.002, .006]], { kind: FLAP, phase: i, w: t => t, paint: o.tail, sides: 6 }); }
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) { const x = .17 - i * .045, f = .5 - i * .27, th = i < 2 ? .010 : .008; r.tube([[x, .195, s * .025], [x + f * .09, .165 + (i < 2 ? .02 : .03), s * .10], [x + f * .17, .09, s * .135], [x + f * .24, 0, s * .155]], [[th, th], [th * .9, th * .9], [th * .75, th * .75], [th * .6, th * .6], [th * .2, th * .2]], { kind: LEG, phase: i * 1.7 + (s > 0 ? 0 : Math.PI), side: s, w: t => t, paint: o.leg, sides: 5, steps: 14 }); }
    r.tube([[.245, .26, s * .015], [.29, .275, s * .042]], [[.008, .008], [.010, .010]], { kind: EYE, side: s, w: () => 1, paint: o.body, sides: 6 }).blob([.296, .278, s * .047], [.017, .017, .017], { kind: EYE, side: s, w: 1, paint: BLACK });
    r.tube([[.27, .235, s * .02], [.34, .235, s * .04], [.40, .23, s * .05]], [[.004, .010], [.004, .018], [.001, .008]], { paint: o.tail, sides: 6 });
    // two pairs forked at the front, one very long pair sweeping round
    [[.55, .24, .10], [.50, .02, .26], [.95, .16, .52]].forEach(([x, y, z], i) => { const L = o.longFeelers; r.tube([[.31, .245, s * .022], [.31 + x * .3 * L, .25 + y * .75, s * (.03 + z * .35)], [.31 + x * .65 * L, .25 + y, s * (.03 + z * .75)], [.31 + x * L * (i === 2 ? .85 : 1), .25 + y * .55, s * (.03 + z * 1.2)]], [[.0062, .0062], [.0052, .0052], [.0042, .0042], [.002, .002]], { kind: FEELER, phase: i * 1.3, side: s, w: t => t, paint: o.feeler, sides: 4, steps: 20 }); });
  }
  return model(r, { rough: .3, coat: .7, stride: [.045, 0, 0], flex: 2.2, mottle: .12, clear: o.clear });
}
export const cleanershrimp = async () => { const red = col('#d3120e'), white = col('#fff8ee'), tan = col('#e8b070'), pale = col('#f4dcb0'); return shrimp({ clear: .22, longFeelers: 1, body: (_p, _t, a) => { const d = Math.min(a, 1 - a); return d < .045 ? white : d < .19 ? red : mix(tan, pale, S(d, .2, .42)); }, tail: (p, t) => mix(red, white, S(Math.abs(Math.sin(p.z * 60 + t * 5)), .75, .9)), feeler: flat('#ffffff'), leg: (_, t) => mix(col('#e9a45e'), white, t) }); };
/** Digs and keeps the burrow that it shares with a goby: cream bands on brown, stout. */
export const pistolshrimp = async () => { const brown = col('#8a4f2a'), cream = col('#f3dfae'), rust = col('#c46a2c'); return shrimp({ clear: .1, longFeelers: .55, body: (_p, t, a) => mix(mix(brown, rust, S(Math.sin(a * 9 + t * 7), 0, 1)), cream, S(Math.abs(Math.sin(t * 13 + .4)), .72, .82)), tail: (p, t) => mix(rust, cream, S(Math.sin(p.z * 70 + t * 5), .4, .7)), feeler: flat('#e0562a'), leg: (_, t) => mix(cream, rust, Math.sin(t * 16) * .5 + .5) }); };
export const peppermintshrimp = async () => { const red = col('#c01a1c'), pale = col('#f3cdb8'); return shrimp({ clear: .28, longFeelers: .8, sides: 26, body: (_p, t, a) => { const s = Math.cos(a * Math.PI * 2 * 6) > .35 || Math.sin(t * 56) > .96; return s ? red : pale; }, tail: (p, _t) => mix(pale, red, Math.sin(p.z * 160) * .5 + .3), feeler: flat('#c9383a'), leg: (_, t) => mix(red, pale, Math.sin(t * 22) * .5 + .5) }); };

export async function mantisshrimp(): Promise<Model> {
  const r = new Rig(), g = col('#1f7a3a'), dk = col('#0d3a24'), or = col('#e8541c'), bl = col('#1a5fd0'), cy = col('#22c4c0'), wh = col('#f2ead2'), rd = col('#c81e1a'), ol = col('#6d8a2a');
  const body: Paint = (p, t, a) => { const d = Math.min(a, 1 - a), seg = (t * 13) % 1; let c = mix(mix(g, ol, wob(p, 22) * .5 + .4), dk, S(seg, .78, .95) * .85); if (seg < .12) c = mix(c, cy, .5); c = mix(c, or, S(d, .30, .42) * .8);
    if (t < .24 && d > .10 && d < .36) { const u = Math.sin(p.x * 120) * Math.sin(a * 70); c = u > .35 ? wh : u > .1 ? col('#3a1608') : c; } return c; };
  r.tube([[.33, .20, 0], [.20, .185, 0], [.04, .125, 0], [-.14, .10, 0], [-.30, .095, 0], [-.41, .085, 0]], [[.012, .02], [.040, .052], [.050, .066], [.052, .070], [.048, .062], [.050, .068], [.052, .076], [.053, .080], [.053, .082], [.050, .080], [.042, .072], [.024, .055]], { paint: body, sides: 18, steps: 78, ridges: 13, ridge: .12 });
  r.tube([[-.40, .085, 0], [-.45, .078, 0], [-.50, .062, 0]], [[.034, .058], [.030, .060], [.014, .045], [.004, .02]], { paint: (p, t) => mix(g, rd, Math.abs(Math.sin(p.z * 90)) * .6 + t * .3), sides: 12 });
  for (const s of [1, -1]) {
    for (const [o, l] of [[.4, 1], [.9, .85]]) r.tube([[-.40, .07, s * .05], [-.45, .06, s * (.07 + o * .035)], [-.52, .045, s * (.075 + o * .075)]], [[.012, .015], [.008, .032 * l], [.006, .036 * l], [.002, .012]], { kind: FLAP, w: t => t * .2, paint: (_p, t) => t > .75 ? bl : t > .5 ? rd : mix(or, g, t), sides: 8 });
    for (let i = 0; i < 5; i++) { const x = -.10 - i * .062; r.tube([[x, .07, s * .05], [x - .01, .035, s * .066], [x - .025, .008, s * .06]], [[.009, .016], [.006, .026], [.002, .010]], { kind: FLAP, phase: i, w: t => t, paint: (_, t) => mix(or, rd, t), sides: 6 }); }
    for (let i = 0; i < 3; i++) { const x = .06 - i * .05; leg(r, [x, .10, s * .045], [x + .02, .10, s * .12], [x + .03, .05, s * .145], [x + .035, 0, s * .15], .0085, i * 2.1 + (s > 0 ? 0 : Math.PI), s, (_, t) => mix(ol, bl, S(t, .4, .8)), 1.1); }
    // folded clubs, held ready under the head
    r.tube([[.18, .15, s * .05], [.27, .10, s * .085], [.36, .135, s * .075]], [[.018, .015], [.030, .021], [.034, .022], [.024, .018]], { kind: CLUB, side: s, w: t => t * .6, paint: (_p, t) => mix(or, ol, Math.sin(t * 9) * .4 + .3), sides: 10 }).tube([[.36, .14, s * .075], [.30, .165, s * .083], [.245, .155, s * .086]], [[.018, .015], [.027, .021], [.024, .019], [.008, .007]], { kind: CLUB, side: s, w: t => 1 - t * .3, paint: (_, t) => mix(rd, or, t), sides: 9 });
    r.tube([[.32, .205, s * .015], [.365, .232, s * .04]], [[.010, .010], [.012, .012]], { kind: EYE, side: s, w: () => 1, paint: flat('#3a9ad0'), sides: 7 }).blob([.378, .25, s * .046], [.021, .031, .023], { kind: EYE, side: s, w: 1, turn: [s * .35, 0, .25], detail: 14, paint: (_, _a, v) => Math.abs(v - .5) < .055 ? col('#191022') : mix(col('#8a5fc0'), col('#4fc0b0'), Math.abs(v - .5) * 2) });
    r.tube([[.29, .18, s * .04], [.36, .185, s * .10], [.43, .19, s * .15]], [[.008, .010], [.006, .034], [.006, .036], [.002, .008]], { kind: FEELER, side: s, w: t => t * .35, paint: (p, t) => t > .78 ? rd : t > .4 ? mix(cy, bl, Math.abs(Math.sin(p.z * 160))) : ol, sides: 8 });
    for (const [x, y, z] of [[.26, .10, .05], [.24, .02, .12], [.30, .06, .20]]) r.tube([[.33, .195, s * .02], [.33 + x * .5, .20 + y, s * (.02 + z * .5)], [.33 + x, .20 + y * .6, s * (.02 + z)]], [[.005, .005], [.004, .004], [.0012, .0012]], { kind: FEELER, phase: z * 20, side: s, w: t => t, paint: flat('#d8602a'), sides: 4, steps: 10 });
  }
  return model(r, { rough: .28, coat: .9, stride: [.05, 0, 0], mottle: .5, clear: .08, spots: ['#0b2a1a', 90, .34, .55] });
}

export async function spinylobster(): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh('lobster'), tex('lobster')]), r = new Rig(), a = col('#b0593a'), b = col('#4a2f4c'), w = col('#fff2d0');
  const P = (p: THREE.Vector3) => mix(mix(a, b, wob(p, 14) * .7 + .4), w, 0).multiplyScalar(1.7);
  r.scan(g, new THREE.Matrix4(), P, p => { const z = Math.abs(p.z), foot = S(z, .10, .34) * (p.x < .30 ? 1 : S(z, .04, .12)); return p.x > -.25 && z > .10 ? [LEG, p.x * 17 + (p.z > 0 ? 0 : Math.PI), Math.max(foot, S(.10 - p.y, 0, .1) * .8), Math.sign(p.z)] : [BODY, 0, 0, 0]; });
  for (const s of [1, -1]) {
    r.tube([[.17, .24, s * .13], [.36, .33, s * .20], [.62, .47, s * .34], [.95, .60, s * .52], [1.25, .62, s * .68]], [[.017, .017], [.013, .013], [.010, .010], [.007, .007], [.002, .002]], { kind: FEELER, side: s, w: t => t * 1.1, paint: (_p, t) => mix(col('#7a3a26'), w, Math.sin(t * 60) > .75 ? .6 : 0), sides: 7, steps: 40 });
    r.tube([[.24, .25, s * .03], [.34, .31, s * .05], [.46, .34, s * .10]], [[.007, .007], [.005, .005], [.0015, .0015]], { kind: FEELER, side: s, phase: 2, w: t => t * .5, paint: flat('#6a3a30'), sides: 5, steps: 10 });
  }
  return model(r, { map, normalMap, rough: .5, coat: .35, stride: [.05, 0, 0], mottle: .25, spots: ['#f6e6bf', 80, .34, .8] });
}
