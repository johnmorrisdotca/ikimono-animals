import * as THREE from 'three';
import { type Fish, type Model, type MoveContext, NOISE, type World, patch, registerSpecies } from '../engine/index.ts';

const V = THREE.Vector3, TAU = Math.PI * 2, { lerp, clamp, smoothstep: S } = THREE.MathUtils, col = (c: string) => new THREE.Color(c), v3 = (x = 0, y = 0, z = 0) => new V(x, y, z), mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp(k, 0, 1));
type Paint = THREE.Color | ((u: number, a: number) => THREE.Color);
/** Small animals modelled from balls and tubes, coloured point by point. About one unit long, head towards +x. */
class Clay {
  private P: number[] = []; private C: number[] = []; private I: number[] = [];
  private v(p: THREE.Vector3, c: THREE.Color) { this.P.push(p.x, p.y, p.z); this.C.push(c.r, c.g, c.b); }
  /** A tube along points; `r` gives [height, width] at 0 to 1. */
  tube(pts: THREE.Vector3[], r: (u: number, a: number) => number | [number, number], paint: Paint, n = 24, m = 14, up = v3(0, 1, 0)) {
    const c = new THREE.CatmullRomCurve3(pts), b = this.P.length / 3, T = v3(), X = v3(), Y = v3(), p = v3(); for (let i = 0; i <= n; i++) { const u = i / n, end = Math.min(u, 1 - u) / .07, shut = end >= 1 ? 1 : Math.max(.02, Math.sqrt(1 - (1 - end) ** 2)); c.getPoint(u, p); c.getTangent(u, T); X.crossVectors(T, up); if (X.lengthSq() < 1e-6) X.set(0, 0, 1); X.normalize(); Y.crossVectors(X, T); for (let j = 0; j < m; j++) { const a = j / m * TAU, q = r(u, a), [h, w] = typeof q === 'number' ? [q, q] : q; this.v(p.clone().addScaledVector(Y, Math.sin(a) * h * shut).addScaledVector(X, Math.cos(a) * w * shut), typeof paint === 'function' ? paint(u, a) : paint); if (i < n) { const o = b + i * m + j, k = b + i * m + (j + 1) % m; this.I.push(o, k, o + m, k, k + m, o + m); } } } return this;
  }
  ball(at: [number, number, number], r: [number, number, number], paint: Paint, turn = 0, n = 14) { const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), turn), b = this.P.length / 3, m = n * 2; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const e = i / n * Math.PI, a = j / m * TAU; this.v(v3(Math.cos(e) * r[0], Math.sin(e) * Math.sin(a) * r[1], Math.sin(e) * Math.cos(a) * r[2]).applyQuaternion(q).add(v3(...at)), typeof paint === 'function' ? paint(i / n, a) : paint); if (i < n) { const o = b + i * m + j, k = b + i * m + (j + 1) % m; this.I.push(o, o + m, k, k, o + m, k + m); } } return this; }
  /** A sheet from a function of 0 to 1 both ways. */
  sheet(n: number, m: number, f: (u: number, w: number) => THREE.Vector3, paint: (u: number, w: number) => THREE.Color) { const b = this.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { this.v(f(i / n, j / m), paint(i / n, j / m)); if (i < n && j < m) { const o = b + i * (m + 1) + j; this.I.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2); } } return this; }
  done(key: string, vertex: string, o: THREE.MeshPhysicalMaterialParameters, color = ''): Model {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeVertexNormals(); const vertexHead = 'attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vSP;', body = `vSP = position; ${vertex}`;
    return { geometry: g, material: patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: .6, ...o }), { key: 'foodlife' + key, vertexHead, vertex: body, fragmentHead: `varying vec3 vSP; ${NOISE}`, color }), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'foodlifed' + key, vertexHead, vertex: body }) };
  }
}
/** What a scene offers its small guests: the rim of a dish, and paths over leaves. */
export interface Perch { rim?: { r: number; y: number }; paths?: { p: THREE.Vector3; n: THREE.Vector3 }[][]; /** where on the rim each sits at first, in radians */ start?: Record<string, number[]>; grow?: Record<string, number> }
const perches = new WeakMap<World, Perch>(); export const offer = (w: World, p: Perch) => { perches.set(w, p); };
const X = v3(), Y = v3(), Z = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const stand = (f: Fish, up: THREE.Vector3, dir: THREE.Vector3, k: number) => { Y.copy(up).normalize(); X.copy(dir).addScaledVector(Y, -dir.dot(Y)).normalize(); Z.crossVectors(X, Y); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); f.q ??= Q.clone(); f.q.slerp(Q, k); f.yaw = Math.atan2(-X.z, X.x); };
const size = (f: Fish, c: MoveContext) => { const g = perches.get(c.world)?.grow?.[c.shoal.s.id]; if (g && !f.data.big) { f.data.big = 1; f.len *= g; } };
/** Round the rim: a snail creeps along it, a frog sits and now and then hops on. */
const onRim = (hop: boolean) => (f: Fish, c: MoveContext) => {
  size(f, c); const rim = perches.get(c.world)?.rim, d = f.data, i = Math.max(0, c.shoal.fish.indexOf(f)); if (!rim) { const l = c.world.land!(f.p.x, f.p.z, 0); f.p.copy(l.p); stand(f, l.n, X.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).clone(), 1); return true; }
  if (d.a === undefined) { d.a = perches.get(c.world)?.start?.[c.shoal.s.id]?.[i] ?? c.rnd() * TAU; d.way = i % 2 ? -1 : 1; d.k = 1; d.from = d.to = d.a; d.wait = 9 + c.rnd() * 12; d.turn = 0; } f.phase += c.dt;
  if (hop) { d.wait -= c.dt * (f.react > 0 || f.scare > 0 ? 12 : 1); if (d.k >= 1 && d.wait < 0) { d.k = 0; d.from = d.a; d.to = d.a + (c.rnd() < .5 ? -1 : 1) * f.len * (1.2 + c.rnd()) / rim.r; d.wait = 12 + c.rnd() * 22; d.turn = (c.rnd() - .5) * 1.4; } if (d.k < 1) { d.k = Math.min(1, d.k + c.dt * 2.4); d.a = lerp(d.from, d.to, d.k); } }
  else if (!(f.react > 0)) d.a += d.way * c.dt * f.len * .035 / rim.r;
  const lift = hop ? Math.sin(d.k * Math.PI) * f.len * .8 : 0; f.p.set(Math.cos(d.a) * rim.r, rim.y + lift, Math.sin(d.a) * rim.r); f.bend = hop ? Math.sin(d.k * Math.PI) : f.react > 0 ? 1 : 0; const t = hop ? Math.atan2(-f.p.z, -f.p.x) + d.turn : 0;
  stand(f, Y.set(0, 1, 0).clone(), hop ? X.set(Math.cos(t), 0, Math.sin(t)).clone() : X.set(-Math.sin(d.a) * d.way, 0, Math.cos(d.a) * d.way).clone(), Math.min(1, c.dt * 6 + (c.time < 1 ? 1 : 0))); f.v.set(0, 0, 0); return true;
};
/** Slowly up and down a leaf. */
const onLeaf = (f: Fish, c: MoveContext) => {
  size(f, c); const L = perches.get(c.world)?.paths, d = f.data, i = Math.max(0, c.shoal.fish.indexOf(f)); f.phase += c.dt; if (!L?.length) { const l = c.world.land!(f.p.x, f.p.z, .2); f.p.copy(l.p); stand(f, l.n, X.set(1, 0, 0).clone(), 1); return true; }
  const p = L[i % L.length], n = p.length - 1; if (d.u === undefined) { d.u = .15 + ((i * .37) % 1) * .7; d.way = i % 2 ? -1 : 1; } if (!(f.react > 0)) d.u += d.way * c.dt * f.len * .02 / Math.max(.1, p[0].p.distanceTo(p[n].p)); if (d.u > .97) d.way = -1; if (d.u < .03) d.way = 1; d.u = clamp(d.u, 0, 1);
  const k = Math.min(n - 1, Math.floor(d.u * n)), e = d.u * n - k, a = p[k], b = p[k + 1]; f.p.lerpVectors(a.p, b.p, e); stand(f, a.n.clone().lerp(b.n, e), b.p.clone().sub(a.p).multiplyScalar(d.way), Math.min(1, c.dt * 1.2 + (c.time < 1 ? 1 : 0))); f.bend = f.react > 0 ? 1 : 0; f.v.set(0, 0, 0); return true;
};

/** A sea slug that looks like a lettuce leaf and lives on sunlight. */
const slug = async () => { const g = col('#5d8a34'), pale = col('#cfe08a'), edge = col('#f6f2d8'), rust = col('#d9803a'), b = new Clay(), spot = (x: number, y: number) => Math.sin(x * 61) * Math.sin(y * 47 + x * 19) > .72 ? 1 : 0;
  b.tube([v3(-.5, .035, 0), v3(-.25, .06, 0), v3(.1, .075, 0), v3(.34, .08, 0), v3(.46, .085, 0), v3(.5, .08, 0)], u => { const k = Math.pow(Math.sin(Math.PI * clamp(u * .96 + .03, 0, 1)), .55); return [.062 * k, .088 * k]; }, (u, a) => mix(mix(g, pale, .25 + .3 * Math.sin(a)), edge, spot(u, a) * .7), 40, 18);
  for (let r = 0; r < 7; r++) { const z0 = (r - 3) * .030, h = .17 - Math.abs(r - 3) * .012, ph = r * 1.9; b.sheet(90, 6, (u, w) => { const x = lerp(-.47, .27, u), k = Math.pow(Math.sin(Math.PI * clamp(u * .94 + .03, 0, 1)), .5), q = w * w; return v3(x + Math.cos(u * 48 + ph) * .022 * q, .085 + h * w * k, z0 * (1 + w * 1.5) + (Math.sin(u * 46 + ph) * .045 + Math.sin(u * 21 + ph * 2) * .03) * q); }, (u, w) => { const e = S(w, .84, .97); return mix(mix(mix(g, pale, w * .75), edge, spot(u * 2, w * 3) * .6), w > .95 ? rust : edge, e); }); }
  for (const s of [1, -1]) b.tube([v3(.36, .12, s * .035), v3(.42, .19, s * .055), v3(.47, .25, s * .075)], u => .022 * (1 - u * .35), u => mix(g, edge, u), 8, 10);
  return b.done('slug', '{ float e = smoothstep(.10,.26,position.y)*step(position.x,.30); transformed.z += e*.018*sin(uTime*1.1+position.x*22.+aSwim.x); transformed.y *= 1.-.25*aSwim.z*e; transformed.x += .012*sin(uTime*.9+position.x*7.); }', { roughness: .38, clearcoat: .6, clearcoatRoughness: .3, emissive: '#3d5a18', emissiveIntensity: .25 }, 'diffuseColor.rgb *= .85+.3*n3(vSP*70.);'); };
const gardensnail = async () => { const b = new Clay(), skin = col('#a08a66'), dark = col('#5a4a34'), sand = col('#b98a48'), brown = col('#4a2510');
  b.tube([v3(-.5, .015, 0), v3(-.3, .04, 0), v3(0, .06, 0), v3(.28, .075, 0), v3(.42, .12, 0), v3(.49, .13, 0)], (u, a) => { const k = Math.pow(Math.sin(Math.PI * clamp(u * .97 + .02, 0, 1)), .6); return [Math.sin(a) < 0 ? .045 * k : .068 * k, .092 * k]; }, (u, a) => mix(dark, skin, .5 + .4 * Math.sin(u * 90) * Math.sin(a * 9)), 44, 18);
  for (const s of [1, -1]) { b.tube([v3(.42, .16, s * .03), v3(.50, .26, s * .06), v3(.55, .36, s * .085)], u => .015 * (1 - .4 * u), skin, 10, 8).ball([.555, .372, s * .087], [.017, .017, .017], col('#17120d'), 0, 6); b.tube([v3(.47, .10, s * .03), v3(.53, .075, s * .045)], u => .010 * (1 - .3 * u), skin, 5, 7); }
  const T = 3.4 * TAU, w = (p: number) => Math.exp((p - T) * .135), pts: THREE.Vector3[] = []; for (let i = 0; i <= 110; i++) { const p = i / 110 * T, R = w(p), a = -p + T - .55; pts.push(v3(-.09 + Math.cos(a) * R * .165, .255 + Math.sin(a) * R * .165, (1 - R) * .15 - .02)); }
  b.tube(pts, u => { const R = w(u * T); return [R * .148, R * .135]; }, (u, a) => { const band = [.5, 1.5, 2.6, 5.4].some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < .22) ? 1 : 0, str = .5 + .5 * Math.sin(u * T * 9 + Math.sin(a * 3)); return mix(sand, brown, band * (.55 + .45 * str) + str * .18); }, 220, 22, v3(0, 0, 1));
  return b.done('snail', '{ float h = smoothstep(.30,.55,position.x); transformed.x -= h*.16*aSwim.z; transformed.y += h*(.012*sin(uTime*.8+aSwim.x)-.06*aSwim.z); transformed.z += h*.03*sin(uTime*.5+aSwim.x+position.y*6.); }', { roughness: .30, clearcoat: .6, clearcoatRoughness: .25 }, 'diffuseColor.rgb *= .84+.3*n3(vSP*60.);'); };
const treefrog = async () => { const b = new Clay(), g = col('#6cb52c'), top = col('#83cc3a'), belly = col('#eef0d2'), line = col('#3a2a18'), coat = (_u: number, a: number) => { const s = Math.sin(a); return s < -.35 ? belly : s < -.12 ? mix(line, g, .15) : mix(g, top, s); };
  b.tube([v3(-.44, .13, 0), v3(-.28, .20, 0), v3(-.05, .29, 0), v3(.16, .37, 0), v3(.34, .41, 0), v3(.46, .405, 0)], u => { const k = Math.pow(Math.sin(Math.PI * clamp(u * .92 + .05, 0, 1)), .5); return [.150 * k * (1 - .28 * u), .185 * k * (1 - .12 * u)]; }, coat, 40, 28);
  for (const s of [1, -1]) { b.ball([.27, .495, s * .115], [.062, .058, .048], top, 0, 10).ball([.283, .502, s * .135], [.050, .046, .040], (u, a) => Math.abs(Math.sin(a)) < .45 && u > .12 && u < .88 ? col('#0b0a08') : col('#d9a83a'), 0, 12);
    b.tube([v3(.17, .27, s * .13), v3(.12, .16, s * .24), v3(.24, .045, s * .24), v3(.29, .02, s * .25)], u => .042 * (1 - u * .4), (_u, a) => Math.sin(a) < -.5 ? belly : g, 14, 12);
    b.tube([v3(-.34, .13, s * .11), v3(-.12, .19, s * .27), v3(.04, .15, s * .30), v3(-.12, .085, s * .29), v3(-.36, .055, s * .23), v3(-.26, .025, s * .28), v3(-.08, .02, s * .33)], u => u < .45 ? lerp(.080, .058, u / .45) : lerp(.050, .022, (u - .45) / .55), (_u, a) => Math.sin(a) < -.6 ? belly : g, 40, 14);
    for (let i = 0; i < 4; i++) for (const [x, z, l] of [[.29, .25, .085], [-.08, .33, .12]] as const) { const a = (i - 1.5) * .5, e = v3(x + Math.cos(a) * l, .012, s * (z + Math.sin(a) * l + .02)); b.tube([v3(x, .02, s * z), e], () => .0105, g, 4, 7).ball([e.x, .013, e.z], [.021, .012, .021], top, 0, 6); } }
  return b.done('frog', '{ float th = smoothstep(.36,.26,position.y)*smoothstep(.02,.20,position.x)*smoothstep(.14,.04,abs(position.z)); transformed.xy += vec2(.35,-.94)*th*.022*(.5+.5*sin(uTime*9.+aSwim.x))*step(.2,position.y); float leg = smoothstep(.05,-.10,position.x)*smoothstep(.16,.06,position.y); transformed.x -= aSwim.z*leg*.5; }', { roughness: .26, clearcoat: .8, clearcoatRoughness: .2, envMapIntensity: .8 }, 'diffuseColor.rgb *= .90+.18*n3(vSP*80.);'); };

const base = { diet: 'plants', temper: 'calm', speed: .02, shape: 'side', mood: 'tuck', most: 12 } as const;
registerSpecies({ id: 'lettuceslug', name: 'Lettuce sea slug', latin: 'Elysia crispata', group: 'On the rocks and sand', cm: 5, water: 'salt', temp: [20, 29], zone: [0, 0], ...base, model: slug, move: onLeaf });
registerSpecies({ id: 'gardensnail', name: 'Garden snail', latin: 'Cornu aspersum', group: 'Pond life', cm: 6, water: 'fresh', dry: true, temp: [5, 30], zone: [1, 1], ...base, model: gardensnail, move: onRim(false) });
registerSpecies({ id: 'treefrog', name: 'European tree frog', latin: 'Hyla arborea', group: 'Pond life', cm: 4.5, water: 'fresh', dry: true, temp: [8, 30], zone: [1, 1], ...base, diet: 'meat', model: treefrog, move: onRim(true) });
export { Clay, col, mix, v3 as vec };
