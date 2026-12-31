import * as THREE from 'three';
import { MAKERS, NOISE, Shoal, type Species, patch, registerSpecies, water } from '../../engine/index.ts';
import { type Field, type Paint, Sculpt, type V3, along, cone, ell, mix, path, rgb, smax, smin, ss, table } from './sculpt.ts';

/** Deep-sea animals, sculpted in code. Their lights are real light sources in the picture: brighter than white, so they bloom. */
type Fish = Shoal['fish'][number];
interface Made { geo: THREE.BufferGeometry; mode: 0 | 1 | 2 | 3; /** 0 velvet skin, 1 silver scales, 2 jelly, 3 shell */ kind: 0 | 1 | 2 | 3; rough: number; hinge?: [number, number]; lure?: V3; lureColor?: V3; rim?: number }
const PH: V3 = [.35, 2.2, 5.2], noise = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const mirror = (p: V3, s: number): V3 => [p[0], p[1], p[2] * s];

function anglerfish(): Made {
  const S = new Sculpt(), H: V3 = [.12, -.10, .175], A = Math.atan2(.22, .255), ca = Math.cos(A), sa = Math.sin(A);
  const up = [1, -1].map(s => path([mirror(H, s), mirror([.20, .06, .172], s), mirror([.275, .165, .115], s), [.31, .212, .035 * s], [.312, .215, 0]])), low = [1, -1].map(s => path([mirror(H, s), mirror([.26, -.115, .178], s), mirror([.39, -.055, .125], s), [.462, .005, .04 * s], [.468, .012, 0]]));
  const dU = up.map(c => along(c, 9)), dL = low.map(c => along(c, 9));
  const cav: Field = (x, y, z) => { const a = x - .33, b = y - .055; return ell(a * ca + b * sa, -a * sa + b * ca, z, .245, .125, .158); };
  const lips: Field = (x, y, z) => { const q = z > 0 ? 0 : 1; return Math.min(dU[q](x, y, z) - .019, dL[q](x, y, z) - .021); };
  const f: Field = (x, y, z) => {
    let d = smin(ell(x + .03, y, z, .30, .27, .215), ell(x - .10, y - .05, z, .225, .235, .20), .09); d = smin(d, ell(x - .02, y + .10, z, .26, .22, .20), .08);
    const c = x - .25, e = y + .115; d = smin(d, ell(c * .93 + e * .37, -c * .37 + e * .93, z, .235, .085, .178), .05); d = smin(d, cone(x, y, z * 1.25, [-.18, .02, 0], [-.43, .02, 0], .15, .062), .10);
    d += .0016 * Math.sin(x * 47 + Math.sin(y * 31) * 2) * Math.sin(y * 53 + z * 37);
    d = smax(d, -cav(x, y, z), .02); return smin(d, lips(x, y, z), .022); };
  const jaw = (p: ArrayLike<number>) => { const a = p[0] - H[0], b = p[1] - H[1], u = a * ca + b * sa, v = -a * sa + b * ca; return ss(0, .11, u) * ss(.012, -.03, v); };
  const skin = rgb('#4a3229'), dark = rgb('#1f1412'), maw = rgb('#1c0a0a');
  S.field(f, [-.52, -.38, -.27], [.52, .36, .27], .0095, p => { const inside = ss(.022, .004, cav(...p)) * ss(.018, .034, lips(...p) + .019); const n = noise(Math.round(p[0] * 60), Math.round(p[1] * 60)); return { c: mix(mix(skin, dark, ss(.1, -.35, p[1]) * .5 + n * .15), maw, inside), part: 1, w: jaw(p) }; });
  // Needle teeth of every length, some leaning in
  const tooth = (c: THREE.CatmullRomCurve3, t: number, len: number, up: number, s: number) => { const p = c.getPointAt(t), inw = new THREE.Vector3(.30 - p.x, 0, -p.z).multiplyScalar(.9), d = new THREE.Vector3(-sa * up, ca * up, 0).add(inw).normalize(), b = p.clone().addScaledVector(d, -.012), m = p.clone().addScaledVector(d, len * .55).add(new THREE.Vector3(.012 * up, 0, .012 * s)), e = p.clone().addScaledVector(d, len).addScaledVector(inw, len * .7), w = jaw(up > 0 ? [p.x, p.y - .03, p.z] : [p.x, p.y + .03, p.z]);
    S.tube(path([b.toArray() as V3, m.toArray() as V3, e.toArray() as V3]), k => (.0062 + len * .022) * (1 - k) ** .75 + .0004, 8, 6, k => ({ c: mix(rgb('#8f8470'), rgb('#f3efe2'), k), part: 1, w: up > 0 ? w : 0, al: .96 })); };
  [1, -1].forEach((s, q) => { for (let i = 0; i < 15; i++) { const t = .20 + i * .0545, r = noise(i, 3 + q), big = i % 3 === 1; if (t < .985) { tooth(low[q], t, (big ? .10 : .038) + r * .045, 1, s); tooth(up[q], Math.min(.98, t + .02), (big ? .078 : .03) + noise(i, 9 + q) * .035, -1, s); } } });
  // Eyes: tiny, glassy, looking forwards
  for (const s of [1, -1]) { const e = Sculpt.onto(f, [.225, .20, .125 * s]), c: V3 = [e.p[0] + e.n[0] * .002, e.p[1] + e.n[1] * .002, e.p[2] + e.n[2] * .002]; S.ball(c, .021, n => { const k = n[0] * e.n[0] + n[1] * e.n[1] + n[2] * e.n[2]; return { c: k > .86 ? [.004, .006, .01] : k > .72 ? rgb('#7fa6a0') : dark }; }, 18); }
  // The fishing rod, with a lure full of glowing bacteria
  const rod = path([[.255, .225, 0], [.285, .315, 0], [.355, .385, 0], [.440, .392, 0]]); S.tube(rod, t => .0125 - .005 * t, 22, 8, t => ({ c: mix(skin, rgb('#4a3a34'), t), part: 5, w: t * t }));
  const L: V3 = [.470, .385, 0]; S.ball(L, [.036, .031, .031], n => { const k = ss(-.9, .5, n[0]); return { c: mix(rgb('#5a4a44'), rgb('#d8f4ea'), k), g: [.55 * k, 3.4 * k, 4.4 * k], part: 5, w: 1 }; }, 18);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, d: V3 = [.5, Math.sin(a) * .7, Math.cos(a) * .7]; S.tube(path([[L[0] + .02, L[1] + d[1] * .025, d[2] * .025], [L[0] + .055, L[1] + d[1] * .055, d[2] * .055], [L[0] + .085, L[1] + d[1] * .06 - .015, d[2] * .075]]), t => .0032 * (1 - t) + .0006, 7, 5, t => ({ c: rgb('#6a7a78'), g: [.1 * (1 - t), .8 * (1 - t), 1.1 * (1 - t)], part: 5, w: 1 })); }
  // Fins stand well back on the body
  const fc = rgb('#2c1e1a'), fr = rgb('#8a6a5a');
  S.fin({ root: u => [-.13 - .22 * u, .245 - .15 * u * u, 0], tip: u => [-.25 - .25 * u, .385 - .13 * u * u - .04 * (1 - u), 0], rays: 13, color: fc, ray: fr, al: .55, bow: .012 }); S.fin({ root: u => [-.27 - .1 * u, -.125 + .045 * u, 0], tip: u => [-.36 - .12 * u, -.25 + .07 * u, 0], rays: 4, color: fc, ray: fr, al: .55 });
  S.fin({ root: u => [-.425, .068 - .10 * u, 0], tip: u => { const a = (.5 - u) * 1.5; return [-.43 - .245 * Math.cos(a), .018 + .235 * Math.sin(a), 0]; }, rays: 9, color: fc, ray: fr, al: .5, ragged: .2, bow: .012, nv: 16 });
  for (const s of [1, -1]) S.fin({ root: u => [-.10, .02 - .11 * u, .205 * s], tip: u => { const a = (.5 - u) * 2.1; return [-.10 - .125 * Math.cos(a), -.035 + .12 * Math.sin(a), (.205 + .10 * Math.cos(a)) * s]; }, rays: 14, color: fc, ray: fr, al: .5, part: 2, py: -.035, pz: .205 * s });
  const k = .88, mv: V3 = [.09, -.03, 0]; return { geo: S.geometry(k, mv), mode: 0, kind: 0, rough: .62, hinge: [(H[0] + mv[0]) * k, (H[1] + mv[1]) * k], lure: L.map((v, i) => (v + mv[i]) * k) as V3, lureColor: [.35, 1.9, 2.3], rim: 1 };
}

/** Body through measured cross-sections: [distance from the nose, top, bottom, half width]. */
function loft(S: Sculpt, rows: number[][], paint: (s: number, v: number, p: V3) => Paint, nx = 90, m = 36) { const t = table(rows), end = rows[rows.length - 1][0]; S.sheet(nx, m, (u, v) => { const s = end * u * (.55 + .45 * u), a = v * Math.PI * 2, T = t(0, s), B = t(1, s); return [.5 - s, (T + B) / 2 + (T - B) / 2 * Math.sin(a), t(2, s) * Math.cos(a)]; }, (_, v, p) => paint(.5 - p[0], Math.sin(v * Math.PI * 2), p), true); return (s: number, y: number) => { const T = t(0, s), B = t(1, s), q = Math.max(-1, Math.min(1, (y - (T + B) / 2) / ((T - B) / 2))); return t(2, s) * Math.sqrt(1 - q * q); }; }
function eye(S: Sculpt, c: V3, r: number, s: number, iris: string, tilt = 0) { S.ball(c, [r, r, r * .62], n => { const k = n[2] * s * Math.cos(tilt) + n[1] * Math.sin(tilt); return { c: k > .80 ? [.003, .005, .01] : k > .4 ? rgb(iris) : rgb('#20262c') }; }, 20); }

function lanternfish(): Made {
  const S = new Sculpt(), back = rgb('#26343c'), side = rgb('#74858a'), low = rgb('#98a3a2');
  const rows = [[0, .002, -.004, .001], [.012, .032, -.038, .024], [.04, .058, -.060, .040], [.09, .080, -.080, .050], [.18, .100, -.101, .056], [.3, .108, -.106, .056], [.45, .093, -.088, .046], [.6, .066, -.058, .033], [.74, .042, -.036, .020], [.84, .034, -.030, .009]];
  const w = loft(S, rows, (s, v) => { let c = mix(low, side, ss(-.9, -.2, v)); c = mix(c, back, ss(.15, .75, v)); const gill = Math.abs(Math.hypot((s - .10) / .125, v * .62) - 1); c = mix(c, back, ss(.10, .0, gill) * .7 * (s > .12 ? 1 : 0)); const m = Math.abs(v + .30 + s * 1.6); return { c: mix(c, [.02, .02, .025], s < .16 ? ss(.09, .02, m) : 0) }; }, 64, 26);
  for (const s of [1, -1]) { eye(S, [.425, .022, w(.075, .022) * .80 * s], .036, s, '#7d98a4');
    const spots: [number, number, number][] = []; for (let i = 0; i < 6; i++) spots.push([.20 + i * .038, -.083 + .004 * i, 1]); for (let i = 0; i < 9; i++) spots.push([.45 + i * .026, -.066 + i * .0048, .85]); for (let i = 0; i < 4; i++) spots.push([.71 + i * .024, -.026, .8]); spots.push([.17, -.03, 1], [.19, -.056, 1], [.29, -.02, .9], [.36, -.045, .9], [.42, .01, .9], [.50, -.02, .9], [.60, .012, .8], [.115, -.062, 1], [.075, -.055, .9], [.8, .015, .8]);
    for (const [x, y, k] of spots) S.ball([.5 - x, y, (w(x, y) + .0004) * s], [.0062 * k, .0062 * k, .0032], { c: rgb('#cfeaff'), g: PH.map(v => v * .75) as V3 }, 6); }
  const c = rgb('#4c5a60'), r = rgb('#aab4b4'), f = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) => S.fin({ root, tip, rays, color: c, ray: r, al: .16, nv: 5, ...x });
  f(u => [.13 - .17 * u, .104 - .018 * u, 0], u => [.05 - .20 * u, .215 - .095 * u, 0], 12); f(u => [-.06 - .17 * u, -.078 + .032 * u, 0], u => [-.13 - .16 * u, -.165 + .085 * u, 0], 14); f(u => [-.17 - .02 * u, .050, 0], u => [-.20 - .02 * u, .076, 0], 2);
  for (const q of [1, -1]) f(u => [-.33, (.030 - .028 * u) * q, 0], u => [-.5 + .10 * u, (.135 - .115 * u) * q, 0], 9);
  for (const s of [1, -1]) { f(u => [.27, -.03 - .025 * u, .050 * s], u => [.12 + .05 * u, -.055 - .055 * u, .085 * s], 9, { part: 2, py: -.04, pz: .05 * s }); f(u => [.12 - .02 * u, -.092, .02 * s], u => [.05 - .02 * u, -.145, .045 * s], 6); }
  return { geo: S.geometry(), mode: 0, kind: 1, rough: .32, rim: 1 };
}

function hatchetfish(): Made {
  const S = new Sculpt(), back = rgb('#1d2a35'), silver = rgb('#8f9ca4');
  const rows = [[0, .030, .020, .002], [.015, .060, -.040, .024], [.05, .100, -.120, .048], [.12, .150, -.205, .066], [.23, .195, -.255, .074], [.36, .205, -.268, .068], [.48, .175, -.250, .054], [.56, .130, -.205, .042], [.62, .095, -.110, .030], [.69, .074, -.056, .021], [.78, .056, -.044, .014], [.84, .052, -.044, .008]];
  const w = loft(S, rows, (s, v, p) => { let c = mix(silver, back, ss(.35, .8, v)); const ribs = Math.sin((s + p[1] * .25) * 150); if (p[1] < -.13 && s < .6) c = mix(c, rgb('#4f606c'), ss(.2, .9, ribs) * .6); const mouth = Math.abs(s - .035 - (.045 - p[1]) * .18); const gill = Math.abs(Math.hypot((s - .06) / .165, (p[1] + .03) / .19) - 1); if (s > .1) c = mix(c, back, ss(.05, 0, gill) * .6); return { c: mix(c, [.02, .025, .03], p[1] < .05 && p[1] > -.13 && s < .1 ? ss(.007, .002, mouth) : 0) }; }, 120, 44);
  for (const s of [1, -1]) { eye(S, [.395, .095, w(.105, .095) * .74 * s], .056, s, '#b9d8c4', .55);
    for (let i = 0; i < 12; i++) { const x = .17 + i * .031, y = -.228 - .012 * Math.sin(i / 11 * 3.1) + (i > 9 ? (i - 9) * .012 : 0); S.ball([.5 - x, y, (w(x, y) + .001) * s], [.0105, .021, .006], { c: rgb('#cfeaff'), g: PH.map(v => v * .7) as V3 }, 9); }
    for (let i = 0; i < 6; i++) { const x = .20 + i * .034, y = -.135 + i * .004; S.ball([.5 - x, y, (w(x, y) + .001) * s], [.008, .010, .004], { c: rgb('#cfeaff'), g: PH.map(v => v * .5) as V3 }, 8); }
    for (let i = 0; i < 4; i++) { const x = .71 + i * .028, y = -.030; S.ball([.5 - x, y, (w(x, y) + .001) * s], [.009, .011, .004], { c: rgb('#cfeaff'), g: PH.map(v => v * .6) as V3 }, 8); } }
  const c = rgb('#4a5a66'), r = rgb('#b9c4c8'), f = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) => S.fin({ root, tip, rays, color: c, ray: r, al: .16, ...x });
  f(u => [.08 - .13 * u, .20 - .05 * u, 0], u => [.0 - .17 * u, .325 - .10 * u, 0], 9); S.fin({ root: u => [.13 - .05 * u, .200, 0], tip: u => [.085 - .03 * u, .30 - .0 * u, 0], rays: 5, color: silver, ray: silver, al: .8 }); f(u => [-.09 - .13 * u, -.13 + .08 * u, 0], u => [-.16 - .12 * u, -.20 + .10 * u, 0], 10);
  for (const q of [1, -1]) f(u => [-.33, .004 + (.046 - .044 * u) * q, 0], u => [-.5 + .09 * u, .004 + (.150 - .125 * u) * q, 0], 9); for (const s of [1, -1]) f(u => [.27, -.10 - .03 * u, .068 * s], u => [.10 + .04 * u, -.10 - .08 * u, .11 * s], 10, { part: 2, py: -.11, pz: .068 * s });
  return { geo: S.geometry(), mode: 0, kind: 1, rough: .2, rim: 1 };
}

function viperfish(): Made {
  const S = new Sculpt(), H: V3 = [.345, -.020, .026], spine = [[.36, .008, .050], [.22, .010, .056], [.02, .008, .050], [-.20, .004, .034], [-.40, 0, .015]];
  const f: Field = (x, y, z) => { const Z = z * 1.55; let d = 1e9; for (let i = 0; i < spine.length - 1; i++) { const a = spine[i], b = spine[i + 1]; d = smin(d, cone(x, y, Z, [a[0], a[1], 0], [b[0], b[1], 0], a[2], b[2]), .02); }
    d = smin(d, cone(x, y, z * 1.25, [.36, .022, 0], [.462, .030, 0], .038, .015), .02); const low = Math.max(cone(x, y, z * .95, [.335, -.030, 0], [.492, -.118, 0], .026, .012), -ell(x - .43, y + .058, z, .09, .022, .017)); d = smin(d, low, .012); return smax(d, -ell(x - .41, y + .026, z, .055, .012, .018), .008) * .8; };
  const jaw = (p: V3) => ss(0, .05, p[0] - H[0]) * ss(-.004, -.022, p[1] + (p[0] - H[0]) * .28 - .012);
  const back = rgb('#1b2a2e'), side = rgb('#6f8a8c');
  S.field(f, [-.43, -.15, -.055], [.52, .09, .055], .0052, (p, n) => ({ c: mix(mix(side, back, ss(-.1, .7, n[1])), rgb('#150b0d'), Math.max(ss(.35, .39, p[0]) * ss(.012, .004, Math.abs(p[2])) * (p[1] < .012 && p[1] > -.1 ? .8 : 0), 0)), part: 1, w: jaw(p) }));
  const fang = (a: V3, b: V3, c: V3, r: number, w: number) => S.tube(path([a, b, c]), t => r * (1 - t) ** .7 + .0003, 12, 7, t => ({ c: mix(rgb('#b8b3a2'), rgb('#f6f4ec'), t), part: 1, w, al: .94 }));
  for (const s of [1, -1]) { const lo = (t: number): V3 => [.36 + .13 * t, -.036 - .072 * t + .012, (.026 - .013 * t) * s]; // the longest fangs reach past the eyes
    fang(lo(.97), [.512, -.040, .015 * s], [.478, .062, .021 * s], .0040, 1); fang(lo(.66), [.458, -.050, .025 * s], [.444, -.018, .024 * s], .0028, 1); fang(lo(.36), [.412, -.038, .027 * s], [.402, -.018, .025 * s], .0022, 1);
    fang([.464, .022, .010 * s], [.476, -.022, .014 * s], [.462, -.072, .013 * s], .0034, 0); fang([.436, .012, .019 * s], [.444, -.014, .022 * s], [.434, -.040, .020 * s], .0026, 0);
    eye(S, [.410, .034, .0225 * s], .0165, s, '#4d6f6a'); const e = Sculpt.onto(f, [.388, .010, .04 * s]); S.ball(e.p, [.007, .005, .003], { c: [1, .8, .9], g: [4, .8, 1.4] }, 9);
    for (let row = 0; row < 2; row++) for (let i = 0; i < (row ? 26 : 40); i++) { const x = .31 - i * (row ? .0205 : .0170), q = Sculpt.onto(f, [x, row ? -.022 + i * .0004 : -.05, (row ? .05 : .010) * s]); S.ball(q.p, (row ? .0030 : .0036) * (1 - i * .008), { c: rgb('#cfeaff'), g: PH.map(v => v * .8) as V3 }, 7); } }
  // A long first ray of the back fin works as a second fishing rod
  S.tube(path([[.215, .060, 0], [.205, .150, 0], [.275, .215, 0], [.385, .205, 0], [.455, .165, 0]]), t => .0032 - .0016 * t, 34, 6, t => ({ c: rgb('#7d8f90'), part: 5, w: t * t })); S.ball([.459, .161, 0], .0095, { c: [1, 1, 1], g: [1.0, 3.0, 4.2], part: 5, w: 1 }, 12);
  const c = rgb('#33474c'), r = rgb('#8fa3a4'), F = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) => S.fin({ root, tip, rays, color: c, ray: r, al: .2, nv: 8, ...x });
  F(u => [.20 - .05 * u, .064, 0], u => [.12 - .05 * u, .135 - .04 * u, 0], 6); F(u => [-.27 - .05 * u, .032 - .006 * u, 0], u => [-.32 - .04 * u, .066 - .016 * u, 0], 4); F(u => [-.25 - .09 * u, -.026 + .006 * u, 0], u => [-.31 - .09 * u, -.080 + .034 * u, 0], 11);
  for (const q of [1, -1]) F(u => [-.395, (.014 - .013 * u) * q, 0], u => [-.5 + .055 * u, (.078 - .066 * u) * q, 0], 9); for (const s of [1, -1]) { F(u => [.27, -.018 - .015 * u, .034 * s], u => [.17 + .03 * u, -.05 - .04 * u, .075 * s], 10, { part: 2, py: -.025, pz: .034 * s }); F(u => [.02 - .015 * u, -.040, .012 * s], u => [-.07 - .01 * u, -.115 + .02 * u, .035 * s], 6); }
  return { geo: S.geometry(1, [0, 0, 0]), mode: 0, kind: 1, rough: .3, hinge: [H[0], H[1]], lure: [.459, .161, 0], lureColor: [.05, .22, .3], rim: 1 };
}

function isopod(): Made {
  const S = new Sculpt(), shell = rgb('#8a7570'), edge = rgb('#bda697'), shade = rgb('#4f403f');
  // head, seven leg-bearing plates, five short ones and a spined tail shield
  const cuts = [.045, .135, .225, .315, .405, .495, .58, .655, .69, .72, .75, .78, .81, 1], half = table([[0, .03], [.045, .115], [.12, .165], [.25, .205], [.42, .222], [.6, .208], [.72, .175], [.82, .168], [.90, .158], [.96, .118], [.99, .06], [1, .012]].map(r => [r[0], r[1]]));
  const plate = (s: number) => { let i = 0; while (i < cuts.length - 1 && s > cuts[i]) i++; const a = i ? cuts[i - 1] : 0, b = cuts[i]; return { i, k: (s - a) / (b - a) }; };
  const dome = (s: number, v: number): V3 => { const { i, k } = plate(s), o = 1 + (i > 0 ? (.075 - .075 * (1 - k) ** 3 - .02) : 0), w = half(0, s) * (1 + (i > 0 && i < 8 ? .05 * ss(.1, .9, k) : 0)), a = v * Math.PI, sn = Math.sin(a), h = (.118 * Math.sqrt(Math.max(0, Math.min(1, s * 9))) * (1 - .55 * ss(.7, 1, s))) * o; return [.5 - s, .015 + h * sn ** .8 - .035 * Math.abs(Math.cos(a)) ** 3, w * Math.cos(a)]; };
  const col = (s: number, v: number): Paint => { const { i, k } = plate(s), e = ss(.80, .97, k) * (1 - ss(.985, 1, k)), n = noise(Math.floor(s * 180), Math.floor(v * 90)), rim = ss(.10, .02, Math.min(v, 1 - v)); let c = mix(shell, shade, ss(.18, 0, k) * (i ? .8 : 0) + n * .16); c = mix(c, edge, Math.max(e * .8, rim * .6)); return { c }; };
  S.sheet(300, 44, (u, v) => dome(u, v), (u, v) => col(u, v), true); S.sheet(60, 12, (u, v) => { const w = half(0, u) * .97; return [.5 - u, -.020 - .035 * Math.sin(v * Math.PI) * ss(0, .1, u) * ss(1, .8, u), w * Math.cos(v * Math.PI)]; }, () => ({ c: mix(shell, shade, .7) }), false);
  for (let i = -3; i <= 3; i++) S.tube(path([[-.485, .005, i * .017], [-.515, .002, i * .019], [-.540, .004, i * .020]]), t => .0062 * (1 - t) + .0006, 5, 6, () => ({ c: edge }));
  for (const s of [1, -1]) {
    // compound eyes shine back at the light
    S.ball([.452, .032, .088 * s], [.017, .014, .034], n => { const k = noise(Math.round(n[0] * 14), Math.round(n[2] * 14 + n[1] * 9)); return { c: mix(rgb('#1b1a18'), rgb('#8d9a78'), k * .5), g: [.012, .022, .016] }; }, 22);
    S.tube(path([[.472, .0, .05 * s], [.53, .035, .10 * s], [.585, .03, .17 * s], [.60, -.01, .29 * s], [.55, -.045, .42 * s]]), t => .0095 * (1 - t) ** .8 + .0012, 40, 7, t => ({ c: mix(shell, edge, Math.sin(t * 160) > .2 ? .8 : 0), part: 5, w: t * t })); S.tube(path([[.487, .0, .025 * s], [.535, .03, .045 * s], [.575, .02, .075 * s]]), t => .006 * (1 - t) + .001, 12, 6, () => ({ c: edge, part: 5, w: .2 }));
    for (let i = 0; i < 7; i++) { const x = .5 - (cuts[i] + .045), w = half(0, .5 - x), ph = i * 2.1 + (s > 0 ? 0 : 3.14), lean = (i - 2.4) * -.032, pts: V3[] = [[x, -.03, w * .55 * s], [x + lean * .4, -.018, w * 1.02 * s], [x + lean, -.055, (w + .034) * s], [x + lean * 1.6, -.122, (w + .036) * s], [x + lean * 1.9 + .008, -.148, (w + .022) * s]]; S.tube(path(pts), t => .0125 * (1 - t * .72) * (1 + .16 * Math.sin(t * 19)), 22, 8, t => ({ c: mix(edge, shade, ss(.85, 1, t)), part: 3, w: ss(.15, .8, t), py: 0, pz: ph })); }
    S.sheet(8, 8, (u, v) => [-.34 - .13 * u, -.012 - .02 * u, (.135 + .05 * Math.sin(v * 3.1) * Math.sin(.4 + u * 2.4) + .012 * u) * s], () => ({ c: edge }), s < 0); }
  return { geo: S.geometry(), mode: 1, kind: 3, rough: .42, rim: .8 };
}

function seaangel(): Made {
  const S = new Sculpt(), ball = (c: V3, r: V3, a: string, b: string, g = .12) => S.ball(c, r, n => { const q = mix(rgb(a), rgb(b), ss(-1, 1, n[1]) + .25 * Math.sin(n[0] * 9 + n[2] * 8)); return { c: q, g: [q[0] * g, q[1] * g, q[2] * g] }; }, 22);
  // organs first: they are seen through the skin
  ball([0, .045, 0], [.050, .125, .047], '#d43a12', '#ff8a2c', .3); ball([.012, -.135, 0], [.034, .10, .032], '#b8300f', '#e2601e', .25); ball([0, .155, 0], [.028, .045, .028], '#ff7a30', '#ffb060', .25); for (const s of [1, -1]) ball([.008, .335, .028 * s], [.020, .045, .019], '#ff5a1c', '#ff9c50', .4); ball([.0, .285, 0], [.022, .028, .024], '#e8722c', '#f09a5a', .2);
  S.ball([0, -.445, 0], [.016, .042, .016], { c: rgb('#ff6a34'), g: [.35, .08, .03] }, 12);
  const wing = (s: number) => S.sheet(26, 16, (u, v) => { const e = Math.sin(u ** .72 * Math.PI * .86 + .16), c = .115 * e + .012; return [.004 * Math.sin(v * 3.1) * (1 - u), .185 + (v - .5) * c * 2 + .055 * u - .06 * u * u, (.045 + .30 * u) * s]; }, (u, v) => { const r = .5 + .5 * Math.sin(v * 44 + u * 6), e = ss(.86, 1, Math.max(u, Math.abs(v - .5) * 2)); return { c: mix([.62, .80, .95], [.95, .98, 1], r * .4 + e * .6), g: [.02, .035, .05], al: .20 + .10 * r + .32 * e, part: 4, w: u, py: .185, pz: .045 * s }; }); wing(1); wing(-1);
  const f: Field = (x, y, z) => { let d = cone(x, y, z, [0, .115, 0], [0, -.485, 0], .088, .010); d = smin(d, cone(x, y, z, [0, .10, 0], [0, .20, 0], .085, .055), .05); d = smin(d, ell(x - .004, y - .325, z, .070, .083, .073), .045); for (const s of [1, -1]) d = smin(d, cone(x, y, z, [.01, .385, .034 * s], [.018, .465, .048 * s], .016, .005), .02); return d; };
  S.field(f, [-.12, -.52, -.12], [.12, .50, .12], .0085, p => ({ c: mix([.70, .86, .98], [1, .55, .38], ss(-.33, -.47, p[1]) * .6), g: [.015, .03, .045], al: .24, part: 0 }));
  return { geo: S.geometry(), mode: 2, kind: 2, rough: .12, rim: 1.6 };
}

function dumbo(): Made {
  const S = new Sculpt(), skin = rgb('#d97a62'), pale = rgb('#f3c3b0'), deep = rgb('#93404a');
  const f: Field = (x, y, z) => { let d = ell(x + .015, y - .20, z, .175, .195, .165); d = smin(d, ell(x, y - .055, z, .150, .10, .150), .08); for (const s of [1, -1]) d = smin(d, ell(x - .055, y - .085, z - .125 * s, .060, .055, .042), .035); return d + .0016 * Math.sin(x * 60 + y * 20) * Math.sin(y * 70 + z * 50); };
  S.field(f, [-.24, -.09, -.24], [.24, .43, .24], .0105, (p, n) => ({ c: mix(mix(skin, pale, ss(.2, .9, n[1]) * .45), deep, ss(.06, -.05, p[1]) * .5), part: 0 }));
  for (const s of [1, -1]) { const e = Sculpt.onto(f, [.075, .090, .20 * s]); S.ball(e.p, [.040, .040, .022], n => { const k = n[2] * s, slot = Math.hypot(n[0], n[1] * 1.05); return { c: k > .2 && slot < .52 ? [.004, .005, .01] : k > .1 && slot < .80 ? rgb('#7ea3b4') : mix(deep, skin, .3) }; }, 26);
    // ear fins: thick at the root, paper-thin at the edge
    for (const face of [1, -1]) S.sheet(22, 22, (u, v) => { const a = (v - .5) * 2.5, R = .285 * Math.cos(a * .62) ** .8 * u, th = face * .017 * (1 - u) * (1 - u * .5) * Math.cos(a), y = .245 + Math.sin(a + .30) * R, x = -.055 + th - .045 * u * u; return [x, y + .02 * (v - .5) * (1 - u) * 3, (.120 + Math.cos(a + .18) * R) * s]; }, (u, v) => ({ c: mix(mix(skin, pale, u * .7), deep, .25 * ss(.6, 1, Math.sin(v * 60)) * u), al: 1 - .40 * ss(.55, 1, u), part: 4, w: u, py: .245, pz: .120 * s }), s * face < 0); }
  const N = 8, rid = (phi: number) => (.5 + .5 * Math.cos(phi * N)) ** 1.6, web = (phi: number, v: number, inn = 0): V3 => { const k = rid(phi), r = (.118 + .30 * Math.sin(v * 1.35) - .05 * v * v) * (1 - .17 * v * (1 - k)) - inn, y = .045 - .115 * v - .235 * v * v - .10 * v * v * v * k; return [r * Math.cos(phi), y, r * Math.sin(phi)]; };
  S.sheet(160, 26, (u, v) => web(u * 6.28318, v), (u, v) => { const k = rid(u * 6.28318); return { c: mix(mix(deep, skin, k), pale, .25 * v), g: [.03 * v, .008 * v, .006 * v], al: 1 - .42 * v * (1 - k), part: 6, w: v }; }, false);
  for (let i = 0; i < N; i++) { const phi = i / N * 6.28318, p: V3[] = []; for (let j = 0; j <= 6; j++) p.push(web(phi, j / 6, .010)); const e = web(phi, 1, 0), c = Math.cos(phi), s = Math.sin(phi); p.push([e[0] + c * .045, e[1] - .055, e[2] + s * .045], [e[0] + c * .105, e[1] - .060, e[2] + s * .105], [e[0] + c * .130, e[1] - .025, e[2] + s * .130]);
    const curve = path(p), wt = (t: number) => Math.min(1.12, curve.getUtoTmapping(t, 0) * 1.5); S.tube(curve, t => .0225 * (1 - t * .80), 46, 9, t => ({ c: mix(skin, pale, t * .5), part: 6, w: wt(t) }));
    for (let j = 0; j < 22; j++) { const t = .16 + j * .036, q = curve.getPointAt(t), g = curve.getTangentAt(t), o = new THREE.Vector3(-g.y * -c, 0, 0); o.set(c * g.y, -(g.x * c + g.z * s), s * g.y).normalize(); const r = .0225 * (1 - t * .8); S.ball([q.x + o.x * r, q.y + o.y * r, q.z + o.z * r], .0085 * (1 - t * .7), { c: rgb('#ffe6d2'), g: [.05, .07, .08], part: 6, w: wt(t) }, 7); } }
  return { geo: S.geometry(.95, [0, .04, 0]), mode: 3, kind: 2, rough: .38, rim: 1.1 };
}

const VERT_HEAD = /* glsl */`
attribute vec4 aA, aSwim, aMood; attribute vec3 aGlow, aTint; attribute float aAl; varying vec3 vGl, vOP, vON; varying vec2 vMo; varying float vAl;
uniform vec2 uHinge; uniform float uMode;
void turn(inout vec2 p, float a){ float c = cos(a), s = sin(a); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c); }
void deform(inout vec3 q, inout vec3 n){
  float ph = aSwim.x, w = aA.y; int part = int(aA.x + .5);
  if(part == 1){ float a = aMood.x*w; vec2 d = q.xy - uHinge; turn(d, a); q.xy = d + uHinge; turn(n.xy, a); }
  else if(part == 2 || part == 4){ float sd = sign(aA.w), big = part == 4 ? (uMode > 2.5 ? .62 : 1.05) : .28; float rate = part == 4 ? (uMode > 2.5 ? 1.5 : 2.6) : 1.5; float a = (big*sin(ph*rate - w*1.1) + (part == 4 ? .10 : .15))*(1. - aMood.w*.85) - aMood.w*(uMode > 2.5 ? -.5 : 1.35);
    vec2 d = vec2(q.z - aA.w, q.y - aA.z); d.x *= sd; turn(d, a*(part == 4 ? .55 + .6*w : 1.)); q.z = aA.w + d.x*sd; q.y = aA.z + d.y; vec2 m = vec2(n.z*sd, n.y); turn(m, a); n.z = m.x*sd; n.y = m.y; if(part == 4) q.x += .09*w*cos(ph*rate - w*1.1)*(uMode > 2.5 ? .8 : 1.); }
  else if(part == 3){ float a = ph*3. + aA.w; q.x += w*.030*sin(a); q.y += w*.034*max(0., cos(a)); }
  else if(part == 5){ q.y += w*.022*sin(ph*.9 + 1.) - w*aMood.w*.03; q.z += w*(.028*sin(ph*.62) + aSwim.z*.2); q.x += w*.012*sin(ph*1.1); }
  else if(part == 6){ float p = sin(ph*.75); float k = w*(.10*p + .07*sin(ph*.75 - w*2.2)) + aMood.w*w*(1.25 - w)*.95; q.xz *= 1. + k*1.3; q.y += w*w*(.05*p + aMood.w*.20); float an = atan(q.z, q.x); q.xz += .014*w*w*vec2(sin(ph*.8 + an*3.), cos(ph*.7 + an*2.)); }
  else if(part == 7) q.z += w*.022*sin(ph*1.1 + q.x*14. + q.y*7.);
  float s = clamp(.5 - q.x, 0., 1.);
  if(uMode < .5){ float e = .04 + .96*s*s, k = 4.2; float sl = aSwim.y*e*k*cos(k*s - ph) + aSwim.z*1.4*(s - .35); q.z += aSwim.y*e*sin(k*s - ph) + aSwim.z*(s - .35)*(s - .35)*sign(s - .2); n = normalize(vec3(n.x + sl*n.z, n.y, n.z - sl*n.x)); }
  else if(uMode < 1.5 && aMood.w > .002){ float k = aMood.w*4.6, a = q.x*k; vec2 c = vec2(sin(a), cos(a))*(q.y + 1./k) - vec2(0., 1./k); q.xy = c + vec2(0., aMood.w*.16); turn(n.xy, -a); }
  else if(uMode > 2.5){ turn(q.xy, -.42); turn(n.xy, -.42); }
  else if(uMode > 1.5){ q.x += .05*sin(ph*.5 + q.y*3.)*(.4 - q.y); }
}`;
function material(d: Made) {
  const L = new THREE.Vector3(...(d.lure ?? [9, 9, 9])), u = { uHinge: { value: new THREE.Vector2(...(d.hinge ?? [0, 0])) }, uMode: { value: d.mode }, uKind: { value: d.kind }, uLure: { value: L }, uLureC: { value: new THREE.Vector3(...(d.lureColor ?? [0, 0, 0])) }, uRim: { value: d.rim ?? 1 } };
  const m = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: d.rough, side: THREE.DoubleSide, transparent: true, clearcoat: d.mode === 3 ? .35 : d.kind === 2 ? .8 : d.kind === 0 ? .14 : .3, clearcoatRoughness: .22, envMapIntensity: .8 }), {
    key: 'deep', uniforms: u, vertexHead: VERT_HEAD, normalVertex: '{ vec3 q0 = position; deform(q0, objectNormal); }', vertex: 'vGl = aGlow; vOP = position; vON = normal; vMo = aMood.yz; vAl = aAl; { vec3 n0 = vec3(0.,1.,0.); deform(transformed, n0); }',
    fragmentHead: `varying vec3 vGl, vOP, vON; varying vec2 vMo; varying float vAl; uniform float uKind, uRim; uniform vec3 uLure, uLureC; ${NOISE} float dh;
      vec2 hexd(vec2 p){ vec2 a = mod(p, vec2(1.,1.732)) - vec2(.5,.866), b = mod(p + vec2(.5,.866), vec2(1.,1.732)) - vec2(.5,.866); vec2 g = dot(a,a) < dot(b,b) ? a : b; return vec2(length(g), h31(vec3(p - g, 3.))); }`,
    color: `{ if(!gl_FrontFacing && vAl < .9 && uKind > 1.5 && uKind < 2.5 && vAl > .239 && vAl < .241) discard; diffuseColor.a = vAl; float a = n3(vOP*34.), b = n3(vOP*110.), c = n3(vOP*320.), px = length(fwidth(vOP)); c = mix(c, .5, smoothstep(.12,.45,px*320.)); b = mix(b, .5, smoothstep(.15,.5,px*110.)); dh = 0.;
      if(uKind < .5){ dh = a*.16 + b*.22 + c*.22; diffuseColor.rgb *= .62 + .5*a + .3*b; float wart = smoothstep(.20,.03,cell(vOP*24.))*step(.95,vAl); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*2.4+.012, wart*.55); dh += wart*.30; }
      else if(uKind < 1.5){ vec2 h = hexd(vOP.xy*vec2(58.,66.)); float body = step(.95, vAl)*(1. - smoothstep(.10, .26, px*62.)); dh = (1.-smoothstep(.30,.58,h.x))*.5*body; diffuseColor.rgb *= mix(1., .84 + .22*h.y + .2*dh, body); diffuseColor.rgb *= .85 + .3*n3(vOP*vec3(9.,30.,9.)); }
      else if(uKind < 2.5){ dh = a*.6 + b*.3; diffuseColor.rgb *= .80 + .35*a; }
      else { float pit = smoothstep(.35,.1,cell(vOP*70.)); dh = b*.5 + c*.3 - pit*.5; diffuseColor.rgb *= (.50 + .75*a + .25*b - .25*pit)*mix(vec3(1.), vec3(1.05,.84,.70), smoothstep(.45,.7,n3(vOP*13.))); } }`,
    normal: `normal = bump(normal, -vViewPosition, dh*(uKind < .5 ? .020 : uKind < 1.5 ? .006 : uKind < 2.5 ? .005 : .012), 1.0);`,
    emissive: `{ vec3 V = normalize(vViewPosition); float nv = clamp(abs(dot(normal, V)), 0., 1.); vec3 nw = inverseTransformDirection(normal, viewMatrix); float fr = pow(1. - nv, 2.6);
      if(uKind > 1.5 && uKind < 2.5) totalEmissiveRadiance += diffuseColor.rgb*vec3(.13,.11,.11);
      if(uKind > 1.5 && uKind < 2.5) diffuseColor.a = mix(diffuseColor.a, 1., fr*.75);
      vec3 cool = vec3(.16,.42,.72); totalEmissiveRadiance += cool*fr*uRim*(.10 + .22*max(nw.y,0.))*(.25 + 1.6*diffuseColor.rgb);
      if(uKind > .5 && uKind < 1.5 && vAl > .95){ float m = .5 + .5*nw.y; vec3 film = .5 + .5*cos(6.283*(vec3(0.,.33,.62) + nv*1.1 + vOP.y*1.6)); totalEmissiveRadiance += diffuseColor.rgb*(vec3(.05,.10,.15)*(.35 + 1.5*m*m) + film*vec3(.05,.08,.09)*smoothstep(.2,.9,nv)); }
      vec3 l = uLure - vOP; float r2 = dot(l,l); vec3 on = normalize(vON)*(gl_FrontFacing ? 1. : -1.); float wrap = max(0., (dot(on, l/sqrt(r2)) + .25)/1.25); totalEmissiveRadiance += uLureC*vMo.x*(diffuseColor.rgb*1.1 + .012)*wrap*wrap*.16/(r2 + .014);
      totalEmissiveRadiance += vGl*vMo.x; if(max(vGl.g, vGl.r) > .4) diffuseColor.a = 1.; }`,
  });
  return { m, depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'deepd', uniforms: u, vertexHead: VERT_HEAD, vertex: '{ vec3 n0 = vec3(0.,1.,0.); deform(transformed, n0); }' }) };
}

const MAKE: Record<string, () => Made> = { anglerfish, lanternfish, hatchetfish, viperfish, isopod, seaangel, dumbo };
const env = (f: Fish, total: number) => f.react > 0 ? total - f.react : -1;
export class DeepShoal extends Shoal {
  private feel!: THREE.InstancedBufferAttribute;
  protected override async build() {
    const d = MAKE[this.s.id](), { m, depth } = material(d); this.feel = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); d.geo.setAttribute('aMood', this.feel); return { geo: d.geo as THREE.BufferGeometry, m: m as THREE.Material, depth: depth as THREE.Material };
  }
  override async load() { await super.load(); this.mesh.receiveShadow = false; return this; }
  /** Jaw angle, brightness, a private number and how strongly the animal is reacting. */
  protected override place(i: number, f: Fish, rate: number, extra: number) {
    super.place(i, f, rate, extra); if (!this.feel) return; const id = this.s.id, t = water.uTime.value, own = (i * .618) % 1; let jaw = 0, glow = 1, act = 0; const at = env(f, f.mood === 'charge' ? 2.6 : f.mood === 'tuck' ? 3.2 : f.mood === 'flare' ? 3 : 1.4), hump = f.react > 0 ? ss(0, .35, at) * ss(0, .8, f.react) : 0;
    if (id === 'anglerfish') { glow = .78 + .22 * Math.sin(t * 1.3 + own * 9) * Math.sin(t * .37 + own * 5); jaw = .16 + .05 * Math.sin(t * .8 + own * 7); if (f.react > 0) { const open = ss(0, .9, at), snap = ss(1.25, 1.34, at), back = ss(1.9, 2.9, at); jaw = THREE.MathUtils.lerp(jaw, -.20, open * (1 - snap)); jaw = THREE.MathUtils.lerp(jaw, .52, snap * (1 - back)); glow *= 1 + 1.7 * open * (1 - back); } }
    else if (id === 'viperfish') { glow = .7 + .3 * Math.sin(t * .9 + own * 6); jaw = .20 + .06 * Math.sin(t * .7 + own * 4); if (f.react > 0) { jaw = THREE.MathUtils.lerp(jaw, -.35, ss(0, .4, at) * (1 - ss(1.2, 1.28, at))); glow *= 1 + 1.6 * hump; } }
    else if (id === 'lanternfish') { const wave = Math.max(0, Math.sin(t * .9 + f.p.x * .55 + own * 1.5)) ** 6; glow = .45 + .5 * wave; if (f.react > 0 || f.scare > 0) glow = 1 + 5 * Math.max(0, Math.sin((f.react || f.scare) * 13)) ** 3; }
    else if (id === 'hatchetfish') glow = f.react > 0 || f.scare > 0 ? .02 : .6 + .15 * Math.sin(t * .5 + own * 6); // hides by switching off its lights
    else act = hump;
    if (id === 'dumbo') glow = 1 + 3 * hump; this.feel.setXYZW(i, jaw, glow, own, act); this.feel.needsUpdate = true;
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = super.poke(i, eye), id = this.s.id; const set = (m: Fish['mood'], s: number) => { f.mood = m; f.react = f.next = s; f.scare = 0; };
    if (id === 'anglerfish') { set('flare', 3); f.target.copy(f.p).lerp(eye, .2); } else if (id === 'viperfish') { set('charge', 2.6); f.target.copy(f.p).lerp(eye, .22).setZ(Math.min(this.world.max.z, f.p.z + f.len * 1.5)); } else if (id === 'dumbo') { set('flare', 3); } else if (id === 'seaangel' || id === 'isopod') { set('tuck', 3.2); f.target.set(f.p.x, f.p.y - f.len * 1.2, f.p.z); } return f;
  }
}
/** Walks over the sea bed on fourteen legs, resting often. */
export class Crawler extends DeepShoal {
  override update(dt: number) {
    const w = this.world, r = this.r;
    this.fish.forEach((f, i) => {
      f.next -= dt; if (f.react > 0 && (f.react -= dt) <= 0) f.mood = ''; if (f.next < 0) { f.next = 6 + r() * 14; f.float = r() < .3 ? 0 : 1; this.spot(f.target, f.len); f.target.z = Math.max(f.target.z, w.min.z * .45); }
      const dx = f.target.x - f.p.x, dz = f.target.z - f.p.z; if (Math.hypot(dx, dz) < f.len * .6) f.float = 0; let ax = dx, az = dz; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
      for (const o of w.solids) { const x = f.p.x - o.center.x, z = f.p.z - o.center.z, d = Math.hypot(x, z), R = o.radius * 1.25 + f.len * .5; if (d < R) { ax += x / d * 2.5 * (1 - d / R) + x / d * .5; az += z / d * 2.5 * (1 - d / R) + z / d * .5; if (d < R * .85) f.float = 1; } }
      for (const g of this.fish) if (g !== f) { const x = f.p.x - g.p.x, z = f.p.z - g.p.z, d = Math.hypot(x, z) || 1; if (d < f.len * 1.3) { ax += x / d; az += z / d; } }
      const go = f.react > 0 ? 0 : f.float, sp = f.cruise * go, turn = THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(-az, ax) - f.yaw), Math.cos(Math.atan2(-az, ax) - f.yaw)), -1, 1) * .5 * go; f.yaw += turn * dt; f.v.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(sp);
      f.p.addScaledVector(f.v, dt); f.p.x = THREE.MathUtils.clamp(f.p.x, w.min.x, w.max.x); f.p.z = THREE.MathUtils.clamp(f.p.z, w.min.z, w.max.z); const h = (k: number) => w.floor(f.p.x + Math.cos(f.yaw) * k, f.p.z - Math.sin(f.yaw) * k), a = h(f.len * .4), b = h(-f.len * .4); f.pitch = Math.atan2(a - b, f.len * .8); f.p.y = (a + b) / 2 + f.len * .150; f.phase += dt * (sp / f.len * 26 + (go ? 0 : .25)); this.place(i, f, 0, 0);
    });
    if (this.mesh) { this.mesh.instanceMatrix.needsUpdate = true; this.swim.needsUpdate = true; }
  }
  override startle() { /* armour does not run */ }
}
const D = (id: string, name: string, latin: string, cm: number, temp: [number, number], diet: Species['diet'], temper: Species['temper'], speed: number, zone: [number, number], x: Partial<Species> = {}) => { registerSpecies({ id, name, latin, group: 'Deep sea', cm, water: 'salt', temp, diet, temper, speed, zone, shape: 'body', ...x }); MAKERS[id] = id === 'isopod' ? Crawler : DeepShoal; };
D('anglerfish', 'Humpback anglerfish', 'Melanocetus johnsonii', 18, [1, 8], 'meat', 'predator', .10, [.3, .75], { wave: .2 });
D('viperfish', "Sloane's viperfish", 'Chauliodus sloani', 30, [2, 12], 'meat', 'predator', .22, [.35, .85], { wave: .6 });
D('lanternfish', 'Spotted lanternfish', 'Myctophum punctatum', 9, [2, 14], 'plankton', 'calm', .8, [.45, .95], { school: 1, wave: .5 });
D('hatchetfish', 'Marine hatchetfish', 'Argyropelecus aculeatus', 8, [2, 13], 'plankton', 'calm', .45, [.4, .9], { school: .6, wave: .2 });
D('isopod', 'Giant isopod', 'Bathynomus giganteus', 23, [2, 9], 'both', 'calm', .10, [0, .05]);
D('seaangel', 'Sea angel', 'Clione limacina', 6, [-2, 9], 'meat', 'calm', .35, [.4, .9]);
D('dumbo', 'Dumbo octopus', 'Grimpoteuthis', 28, [1, 6], 'meat', 'calm', .12, [.15, .6]);
