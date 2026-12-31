import * as THREE from 'three';
import { type Fish, MAKERS, type Shoal, registerSpecies, water } from '../engine/index.ts';
import { LB, Walker, eye, leg, limb } from './freshwater.ts';
import { Bones, Frame, type Look, Skin, type V3, clamp, curve, ground, lerp, mixc, rgb, ss } from './shared/sculpt.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y1 = V(), A = V(), B = V(), UP = V(0, 1, 0), F = new Frame(), TAU = Math.PI * 2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type S = Record<string, number>;
/** Bones from nose to tail tip, and where the hips are. */ const N = 32;
const H = curve([[0, .012], [.008, .022], [.03, .031], [.06, .038], [.085, .037], [.11, .032], [.15, .040], [.22, .052], [.32, .050], [.40, .037], [.47, .029], [.60, .025], [.80, .020], [.94, .012], [1, .002]]);
const W = curve([[0, .012], [.008, .022], [.03, .029], [.06, .036], [.085, .038], [.11, .034], [.15, .046], [.22, .064], [.32, .062], [.40, .042], [.46, .026], [.55, .015], [.75, .008], [1, .0012]]);

/** Marine iguana: grazes the green algae on the rocks, then swims up for air with its flat tail, legs held to its sides. */
class Iguana extends Walker {
  protected readonly nb = N + 4 * LB; protected readonly gait = { pace: .12, clear: .066, rest: [9, 26] as [number, number], turn: .6 }; private pts = Array.from({ length: N }, () => V());
  private legs(k: number): { hip: V3; side: number; fore: boolean } { const side = k % 2 ? 1 : -1, fore = k < 2; return { hip: [fore ? .5 - .165 : .5 - .385, -.012, side * (fore ? .030 : .024)], side, fore }; }
  protected override spotOn(f: Fish, s: S, far = 5) { // rocks with a top to stand on, near the glass, away from the others
    const w = this.world, G = ground(w); let best = -1e9; for (let i = 0; i < 26; i++) { const x = clamp(f.p.x + (this.r() - .5) * f.len * far * 1.6, w.min.x + f.len, w.max.x - f.len), z = lerp(w.min.z, w.max.z, .25 + this.r() * .7), n = G.normal(x, z, f.len * .3), up = G.y(x, z) - w.floor(x, z); let v = n.y * 5 + Math.min(2.4, up * 1.3) + this.r() * 2 + (z - w.min.z) / (w.max.z - w.min.z) * 2 - Math.abs(x) / w.max.x; for (const o of this.fish) if (o !== f && this.peek(o).tx !== undefined) v -= Math.max(0, 1 - Math.hypot(o.p.x - x, o.p.z - z) / f.len / 1.3) * 5; if (v > best) { best = v; s.tx = x; s.tz = z; } } }
  protected skin() {
    const R = new Bones(this.nb), p: THREE.Vector3[] = []; for (let i = 0; i < N; i++) p.push(V(.5 - i / (N - 1), 0, 0)); R.chain(0, p, UP);
    for (let k = 0; k < 4; k++) { const { hip, side, fore } = this.legs(k); leg(R, N + k * LB, V(...hip), V(hip[0] + (fore ? -.02 : .02), -.012, side * .080), V(hip[0], -.06, side * .105), V(.7, 0, side * .7).normalize(), UP, 1); }
    const S = new Skin(R), dk = rgb('#1d1c1b'), md = rgb('#45403a'), rust = rgb('#96432c'), sage = rgb('#6f7a5c'), pale = rgb('#a59a84');
    S.tube({ b0: 0, b1: N - 1, rings: 120, sides: 30, part: 0, r: (t, a) => { const s = Math.sin(a), jaw = ss(.10, .08, t) * Math.exp(-(((s + .38) / .10) ** 2)) * .0022, lap = ss(.10, .13, t) * ss(.24, .16, t) * (s < 0 ? .10 : 0); return [H(t) * (s < 0 ? .78 + lap : 1) - jaw, W(t) - jaw]; },
      c: (t, a) => { const s = Math.sin(a), flank = Math.exp(-(((s - .15) / .45) ** 2)) * ss(.12, .20, t) * ss(.46, .36, t); let c = mixc(mixc(pale, md, ss(-.85, -.35, s)), dk, ss(-.1, .7, s)); c = mixc(c, rust, flank * .75); c = mixc(c, sage, ss(.5, .95, s) * ss(.12, .16, t) * ss(.5, .3, t) * .6); return mixc(c, dk, ss(.10, .08, t) * ss(.05, .02, Math.abs(s + .38)) * .9 + ss(.42, .55, t) * .55); } });
    // cone-shaped scales on the forehead, heavy lids, nostrils
    for (let i = 0; i < 34; i++) { const t = .012 + (i % 7) / 7 * .085 + (i % 3) * .003, a = Math.PI / 2 + ((i * .618) % 1 - .5) * 2.3, r = .0062 - Math.abs(a - Math.PI / 2) * .0015, y = Math.sin(a) * H(t), z = Math.cos(a) * W(t); S.grid(3, 6, 1, (u, v) => { const q = v * TAU, w = r * (1 - u * .8); return { b: t * (N - 1), o: [Math.cos(q) * w, y * (.93 + u * .24), z * .95 + Math.sin(q) * w], c: mixc(md, pale, u * .55), u, v }; }); }
    for (const z of [1, -1]) { S.ball({ b: .058 * (N - 1), at: [0, .014, z * .0335], r: [.0078, .0072, .0062], part: 4, c: dk, axis: [-.15, .1, z], seg: 10 }); S.ball({ b: .058 * (N - 1), at: [.002, .0212, z * .0305], r: [.0125, .0050, .0085], part: 0, c: md, seg: 8 }); S.ball({ b: .008 * (N - 1), at: [0, .012, z * .0125], r: [.0035, .003, .002], part: 1, c: [.005, .005, .005], seg: 6 }); }
    // the comb: long soft spines at the neck, short ones down the tail
    for (let i = 0; i < 58; i++) { const u = i / 57, t = lerp(.092, .93, u), len = lerp(.052, .012, ss(0, .42, u)) * (.85 + .3 * ((i * .618) % 1)) * ss(-.03, .03, u) * (1 - .5 * ss(.8, 1, u)); S.grid(4, 6, 2, (e, v) => { const q = v * TAU, w = .0046 * (1 - e * .85) * (u > .3 ? 1.15 : 1); return { b: t * (N - 1), o: [Math.cos(q) * w * 1.5 + e * e * len * .75, H(t) * .92 + e * len, Math.sin(q) * w * .55], c: mixc(md, pale, .15 + e * .6), u: e, v: i }; }); }
    for (let k = 0; k < 4; k++) { const { side, fore } = this.legs(k); limb(S, N + k * LB, curve(fore ? [[0, .015], [.3, .0165], [.6, .0135], [.85, .0115], [1, .0115]] : [[0, .018], [.3, .0205], [.6, .0145], [.85, .012], [1, .0125]]), (_u, a) => mixc(md, dk, ss(-.3, .5, Math.sin(a))), 0, { n: 5, len: fore ? .042 : .056, r: .0046, fan: 1.5, claw: rgb('#0b0a09') }, side); }
    return S;
  }
  protected look(): Look { return { rough: .72, coat: .08, bump: .0011, back: .10,
    move: 'if(part > 1.5 && part < 2.5) o.z += aU.x*aU.x*.006*sin(uTime*2.1 + aU.y*.4 + vS.z*9.);',
    color: `{ vec3 q = vR; float f = n3(q*220.); if(part < 3.5){ float c1 = cell(q*vec3(105.,130.,130.)); float fw = clamp(length(fwidth(q))*150., 0., 1.); h = mix((1.-c1), .5, fw)*.8 + f*.15; vec3 c = vColor.rgb*1.45*(.62 + .75*mix(1.-c1, .5, fw) + .15*f); float salt = smoothstep(.55,.78,n3(q*24.+vS.z*7.)*.7+f*.3)*step(.34,q.x); c = mix(c, vec3(.62,.60,.55), salt*.55); float blot = smoothstep(.50,.72,n3(q*17.+vS.z*11.)); c = mix(c, c*.45, blot*.7); c = mix(c, vec3(.10,.17,.05), smoothstep(.60,.80,n3(q*30.+3.))*smoothstep(0.,.03,q.y)*.55); diffuseColor.rgb = c; } else ${eye('vec3(.30,.20,.10)', 'smoothstep(.62,.50,r)')} }`,
    finish: 'if(part > 3.5) roughnessFactor = .06;' }; }
  protected override special(f: Fish, s: S, dt: number) {
    const G = ground(this.world), L = f.len, gy = G.y(f.p.x, f.p.z) + L * .066, Y = water.uSurfaceY.value; if (s.up === undefined) { s.up = 6 + this.r() * 40; s.mode = 0; } s.up -= dt; s.eat = (s.eat ?? 0) + ((s.rest > 1 && !f.react ? 1 : 0) - (s.eat ?? 0)) * Math.min(1, dt * 1.5);
    if (s.up < 0 && !s.mode) { s.mode = 1; s.up = 45 + this.r() * 60; const a = f.p.x > 0 ? -1 : 1; s.hx = clamp(f.p.x + a * L * (2 + this.r() * 2), this.world.min.x + L, this.world.max.x - L); s.air = 0; }
    if (!s.mode) return false; // 1 up for air, 2 back down to another rock
    const tx = s.mode === 1 ? s.hx : s.tx, tz = s.mode === 1 ? f.p.z * .6 : s.tz, ty = s.mode === 1 ? Y - L * .045 : G.y(s.tx, s.tz) + L * .066, dx = tx - f.p.x, dz = tz - f.p.z, d = Math.hypot(dx, dz), dy = wrap(Math.atan2(-dz, dx) - f.yaw), fast = f.react > 0 ? 1.9 : 1;
    s.swim += (1 - s.swim) * Math.min(1, dt * 2.5); s.turn += (clamp(dy, -1, 1) * 1.1 - s.turn) * Math.min(1, dt * 2.5); f.yaw = wrap(f.yaw + s.turn * dt * fast); s.sp += (L * .42 * fast * clamp(1.2 - Math.abs(dy) * .5, .3, 1) * (s.mode === 2 ? clamp(d / L, .25, 1) : 1) - s.sp) * dt * 1.8;
    const climb = clamp((ty - f.p.y) / Math.max(L * .8, d), -.75, .75), up = climb * s.sp * 1.15; f.p.x += Math.cos(f.yaw) * s.sp * dt; f.p.z -= Math.sin(f.yaw) * s.sp * dt; f.p.y = Math.min(Y - L * .03, Math.max(f.p.y + up * dt, G.y(f.p.x, f.p.z) + L * .11)); s.nose = (s.nose ?? 0) + (Math.atan2(up, s.sp + .01) - (s.nose ?? 0)) * Math.min(1, dt * 2); f.v.set(Math.cos(f.yaw) * s.sp, up, -Math.sin(f.yaw) * s.sp);
    if (s.mode === 1 && f.p.y > Y - L * .10) { s.air += dt; if (s.air > 4 && !f.react) { s.mode = 2; this.spotOn(f, s, 7); } } if (s.mode === 2 && d < L * .30 && f.p.y - gy < L * .16) { s.mode = 0; s.rest = 8 + this.r() * 14; }
    return true;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({})), L = f.len, t = this.t, w = s.swim = s.mode ? s.swim ?? 0 : Math.max(0, (s.swim ?? 0) - this.dt * .8); s.ph = (s.ph ?? 0) + this.dt * (1 + s.sp / L * 13); if (!s.mode) s.nose = (s.nose ?? 0) * (1 - Math.min(1, this.dt * 3)); F.at(f, s.roll, (s.slope ?? 0) * (1 - w) + (s.nose ?? 0)); const st = Math.sin((s.step ?? 0) * 3.6 * TAU), mv = clamp(s.sp / L / .1, 0, 1) * (1 - w), eat = (s.eat ?? 0) * (1 - w), bite = eat * (.5 + .5 * Math.sin(t * 2.3 + s.sd * 9)) * ss(-.3, .3, Math.sin(t * .31 + s.sd * 20));
    const G = ground(this.world); for (let k = 0; k < N; k++) { const u = k / (N - 1), nk = Math.max(0, 1 - u / .17), z = lerp(.020 * st * Math.sin(u * 5.5) * mv + .05 * ss(.45, 1, u) * Math.sin(s.sd * 40 + t * .12), (.010 + .125 * u * u) * Math.sin(u * 8.2 - s.ph) * clamp(.3 + s.sp / L * 1.7, 0, 1.15), w) - (s.turn ?? 0) * .10 * (u - .3) * Math.abs(u - .3) * 3 + nk * nk * .05 * eat * Math.sin(t * .5 + s.sd * 30); const q = this.pts[k]; F.pt(.5 - u, (1 - w) * (.012 * (1 - nk) * ss(.5, .3, u) - .035 * ss(.42, .7, u) + nk * nk * (.035 * (1 - eat) - .050 * eat - .022 * bite)) + .010 * w * Math.sin(t * .8) * u, z, q); if (w < .9) { const g = G.y(q.x, q.z) + L * H(u) * .72; if (q.y < g) q.y = lerp(g, q.y, w); else if (u > .5 && !s.mode) q.y = lerp(q.y, Math.max(g, q.y - L * .25), ss(.5, .85, u) * (1 - w)); } } this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    for (let k = 0; k < 4; k++) { const { hip, side, fore } = this.legs(k), [st0, up] = this.foot(s, fore === (side > 0) ? 0 : .5, 3.6), x = hip[0] + st0 * .055 * lerp(.3, 1, mv), j = Math.round((.5 - hip[0]) * (N - 1)), h = this.pts[j].clone().addScaledVector(F.dir(0, -.012, hip[2], X), L), back = fore ? .105 : .12;
      const ft = F.pt(lerp(x, hip[0] - back, w), lerp(-.060 + up * .022 * mv, -.018, w), side * lerp(fore ? .100 : .108, .046, w)); if (w < .5) { const g = G.y(ft.x, ft.z) + L * (.010 + up * .02 * mv); ft.y = lerp(clamp(g, ft.y - L * .05, ft.y + L * .06), ft.y, w * 2); } const kn = F.pt(lerp((hip[0] + x) / 2 + (fore ? -.022 : .026), hip[0] - back * .5, w), lerp(.006, -.022, w), side * lerp(.078, .058, w), B); leg(this.bones, N + k * LB, h, kn, ft, F.dir(lerp(.75, -1, w), 0, side * lerp(.6, .1, w), Y1).normalize().clone(), A, L); }
    this.flag(i, 0, 0, s.sd, 0);
  }
  /** Drops its meal and swims for the surface. */
  override poke(i: number, e: THREE.Vector3) { const f = this.fish[i], s = this.st(f, () => this.first(f)); f.react = 2.2; f.mood = 'dart'; s.mode = 1; s.up = 40; s.air = 0; s.hx = clamp(f.p.x + (f.p.x > e.x ? 1 : -1) * f.len * 3, this.world.min.x + f.len, this.world.max.x - f.len); return f; }
}
MAKERS.iguana = Iguana as unknown as typeof Shoal;
registerSpecies({ id: 'iguana', name: 'Marine iguana', latin: 'Amblyrhynchus cristatus', group: 'Reptiles', shape: 'body', cm: 115, water: 'salt', temp: [14, 28], diet: 'plants', temper: 'calm', speed: .3, zone: [0, .4], most: 10 });
