import { mulberry32 } from '@johnmorrisdotca/tane';
import * as THREE from 'three';
import { json, texture } from './assets.ts';
import { awakeOf, settles } from './awake.ts';
import { BODIES, bodyGeometry, thinBody } from './bodies.ts';
import { lane } from './lane.ts';
import { NOISE } from './noise.ts';
import { type MoveContext, SPECIES, type Species } from './species.ts';
import { ease, type Field, fits, free, steer } from './steer.ts';
import { patch, water } from './water.ts';

interface SideData { ar: number; top: number[]; bot: number[]; w: number[] }
interface PlanData { ar: number; g: number; z: number[] }
// Animals from packs bring their own outline in fish/<id>.json.
const side = async (id: string): Promise<SideData> => (await json<Record<string, SideData>>('fish/fish.json'))[id] ?? json(`fish/${id}.json`);
const plan = async (id: string): Promise<PlanData> => (await json<Record<string, PlanData>>('fish/plan.json'))[id] ?? json(`fish/${id}.json`);
/** Starts fetching an animal's files early, while the scenery is still being built. */
export function warm(id: string) { const s = SPECIES[id]; if (!s || s.shape === 'body' || s.model || MAKERS[id]) return; for (const p of [texture(`fish/${id}.webp`), s.shape === 'side' ? side(id) : plan(id)] as Promise<unknown>[]) p.catch(() => { /* asked again when the animal is made */ }); }

/** aFin: 0 on the body, 1 on thin fins. aPec: which side a flapping pectoral fin is on, 0 elsewhere. */
function finish(P: number[], U: number[], F: number[], C: number[], I: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aFin', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('aPec', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); return g;
}
/** The back runs smoothly under the fins. The measured outline rises into them, which would make humps, so bumps shorter than a quarter of the body are taken off. */
function smoothBack(d: SideData): SideData {
  const near = (a: number[], f: (...n: number[]) => number) => a.map((_, i) => f(...a.slice(Math.max(0, i - Math.round(a.length / 8)), i + Math.round(a.length / 8) + 1))), soft = (a: number[]) => a.map((_, i) => { const n = a.slice(Math.max(0, i - 2), i + 3); return n.reduce((x, y) => x + y) / n.length; });
  const [up, down] = [Math.max, Math.min], cut = (a: number[], one: typeof up, two: typeof up) => soft(near(near(a, one), two)); return { ar: d.ar, top: cut(d.top, up, down).map((x, i) => up(x, d.top[i])), bot: cut(d.bot, down, up).map((x, i) => down(x, d.bot[i])), w: cut(d.w, down, up).map((x, i) => down(x, d.w[i])) };
}
/** Builds a rounded, closed body plus fins, thick at the root, from the outline measured in the photograph. Length 1, head towards +x. */
function sideGeometry(d: SideData, pec: boolean, fine: 0 | 1 | 2) {
  if (fine < 2) { const n = fine ? 41 : 25, m = d.top.length, thin = (a: number[]) => Array.from({ length: n }, (_, i) => { const x = i / (n - 1) * (m - 1), k = Math.min(m - 2, Math.floor(x)); return a[k] + (a[k + 1] - a[k]) * (x - k); }); d = { ar: d.ar, top: thin(d.top), bot: thin(d.bot), w: thin(d.w) }; }
  const P: number[] = [], U: number[] = [], F: number[] = [], C: number[] = [], I: number[] = [], N = d.top.length, R = [8, 11, 14][fine];
  let cy = 0, cw = 0; for (let i = 0; i < N; i++) { const h = d.bot[i] - d.top[i]; cy += (d.bot[i] + d.top[i]) / 2 * h; cw += h; } cy /= cw;
  const v = (u: number, t: number, z: number, f: number, m = 0) => { P.push(u - .5, (cy - t) * d.ar, z); U.push(u, t); F.push(f); C.push(0, 0, m); };
  const grid = (cols: number, rows: number, base: number, flip: boolean) => { for (let i = 0; i < cols - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = base + i * rows + j, b = a + rows; flip ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); } };
  for (const s of [1, -1]) { const b0 = P.length / 3;
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const th = j / (R - 1) * Math.PI, m = (d.top[i] + d.bot[i]) / 2, h = (d.bot[i] - d.top[i]) / 2; v(i / (N - 1), m - Math.cos(th) * h, s * Math.sin(th) ** .85 * d.w[i] * .42, 0, m); }
    grid(N, R, b0, s > 0); }
  const g0 = finish(P, U, F, C, I); g0.computeVertexNormals(); const nor = Array.from(g0.getAttribute('normal').array);
  // where the tail is thinner than a hair its faces have no direction of their own
  for (let i = 0; i < nor.length; i += 3) if (!(Math.hypot(nor[i], nor[i + 1], nor[i + 2]) > .5)) { nor[i] = nor[i + 1] = 0; nor[i + 2] = i < N * R * 3 ? 1 : -1; }
  // the two halves share their light along the back and the belly, so no seam shows there
  for (let i = 0; i < N; i++) for (const j of [0, R - 1]) { const a = (i * R + j) * 3, b = a + N * R * 3, x = nor[a] + nor[b], y = nor[a + 1] + nor[b + 1], l = Math.hypot(x, y); for (const k of [a, b]) { nor[k] = l > .01 ? x / l : 0; nor[k + 1] = l > .01 ? y / l : j ? -1 : 1; nor[k + 2] = 0; } }

  for (const top of [true, false]) for (const s of [1, -1]) { const b0 = P.length / 3; for (let i = 0; i < N; i++) { const h = d.bot[i] - d.top[i], room = top ? d.top[i] : 1 - d.bot[i];
    for (let j = 0; j < 6; j++) { const k = 1 - (1 - j / 5) ** 2, off = room * (1 - k), t = off - (j === 5 ? h * .08 : 0); v(i / (N - 1), top ? d.top[i] - t : d.bot[i] + t, s * d.w[i] * (.004 + .075 * Math.exp(-off * d.ar * 28)), 1); P[P.length - 2] += (top ? -1 : 1) * Math.min(.009, h * d.ar * .12); nor.push(0, top ? .25 : -.4, s * (top ? .97 : .92)); } } grid(N, 6, b0, top === s > 0); }
  if (pec) { const i = Math.round(N * .70), u = i / (N - 1), t = d.top[i] + (d.bot[i] - d.top[i]) * .62, L = Math.min(.13, (d.bot[i] - d.top[i]) * d.ar * .42);
    for (const s of [1, -1]) { const b0 = P.length / 3; for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const x = a / 5, y = b / 4 - .5; P.push(u - .5 - x * L, (cy - t) * d.ar + y * L * (.35 + x * .9) - x * L * .25, s * d.w[i] * .47); U.push(x, b / 4); F.push(1); C.push(s, x * L, 1); nor.push(0, 0, s); } grid(6, 5, b0, s > 0); } }
  const g = finish(P, U, F, C, I); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
/** Rays and turtles: photographed from above, raised from a height map. */
/** How solid the photograph is at each point of an n by n grid, 0 to 1. */
function solidity(map: THREE.Texture, n: number): Float32Array | null {
  try { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n * 2; if (!x) return null; x.drawImage(map.image as CanvasImageSource, 0, 0, n * 2, n * 2); const p = x.getImageData(0, 0, n * 2, n * 2).data;
    return Float32Array.from({ length: n * n }, (_, k) => { const i = k % n * 2, j = Math.floor(k / n) * 2, at = (a: number, b: number) => p[((j + b) * n * 2 + i + a) * 4 + 3]; return (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 1020; }); } catch { return null; }
}
/** Two shells from the height map of a photograph taken from above. They come together near the outline, and a narrow rim along it closes the body. */
function planGeometry(d: PlanData, map: THREE.Texture) {
  const P: number[] = [], U: number[] = [], F: number[] = [], C: number[] = [], I: number[] = [], G = d.g, n = G * 2, a = solidity(map, n), z = d.z.slice(), UP = .8, DOWN = .42;
  const clear = (u: number, t: number) => { if (!a) return 1; const x = THREE.MathUtils.clamp(u * n - .5, 0, n - 1.001), y = THREE.MathUtils.clamp(t * n - .5, 0, n - 1.001), i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, k = j * n + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + n] * (1 - p) + a[k + n + 1] * p) * q; };
  const v = (u: number, t: number, h: number, f: number) => { P.push(u - .5, h, (t - .5) * d.ar); U.push(u, t); F.push(f); C.push(0, 0, 0); };
  const near = 5, solid = z.map((_, k) => clear(k % G / (G - 1), Math.floor(k / G) / (G - 1)) > .5);
  if (a) for (let k = 0; k < z.length; k++) { const i = k % G, j = Math.floor(k / G); let far = near; for (let y = -near; y <= near; y++) for (let x = -near; x <= near; x++) { const X = i + x, Y = j + y; if (X < 0 || Y < 0 || X >= G || Y >= G || !solid[Y * G + X]) far = Math.min(far, Math.hypot(x, y * d.ar)); } z[k] *= .3 + .7 * Math.sqrt(1 - (1 - far / near) ** 2); }
  for (const s of [1, -1]) { const b0 = P.length / 3;
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) v(i / (G - 1), j / (G - 1), s * z[j * G + i] * (s > 0 ? UP : DOWN), s < 0 ? 1 : 0);
    for (let i = 0; i < G - 1; i++) for (let j = 0; j < G - 1; j++) { const a = b0 + i * G + j, b = a + G; s > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g0 = finish(P, U, F, C, I); g0.computeVertexNormals(); const nor = Array.from(g0.getAttribute('normal').array);
  // the height of the shell exactly as its triangles run
  const high = (u: number, t: number) => { const x = Math.min(u * (G - 1), G - 1.001), y = Math.min(t * (G - 1), G - 1.001), i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, k = j * G + i; return p + q < 1 ? z[k] + (z[k + 1] - z[k]) * p + (z[k + G] - z[k]) * q : z[k + G + 1] + (z[k + G] - z[k + G + 1]) * (1 - p) + (z[k + 1] - z[k + G + 1]) * (1 - q); };
  if (a) for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
    const k = j * n + i, c: [number, number, number][] = [[i, j, a[k]], [i + 1, j, a[k + 1]], [i + 1, j + 1, a[k + n + 1]], [i, j + 1, a[k + n]]], cut: [number, number][] = [];
    c.forEach((p, m) => { const q = c[(m + 1) % 4]; if (p[2] > .5 !== q[2] > .5) { const w = (.5 - p[2]) / (q[2] - p[2]); cut.push([(p[0] + (q[0] - p[0]) * w + .5) / n, (p[1] + (q[1] - p[1]) * w + .5) / n]); } });
    for (let m = 0; m + 1 < cut.length; m += 2) { let p = cut[m], q = cut[m + 1]; const slope = (u: number, t: number) => { const e = 1.5 / n, x = clear(u + e, t) - clear(u - e, t), y = (clear(u, t + e) - clear(u, t - e)) / d.ar, l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
      const [x, y] = slope((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); if ((q[1] - p[1]) * d.ar * x - (q[0] - p[0]) * y > 0) [p, q] = [q, p]; const b0 = P.length / 3;
      for (const e of [p, q]) { const [ex, ey] = slope(e[0], e[1]), h = high(e[0], e[1]) + .0012; for (const [up, f] of [[h * UP, 0], [h * (UP - DOWN) / 2, 0], [h * (UP - DOWN) / 2, 1], [-h * DOWN, 1]]) { v(e[0], e[1], up, f); U[U.length - 2] += ex * 1.6 / n; U[U.length - 1] += ey * 1.6 / n / d.ar; const t = up > h * .5 ? .6 : up < 0 ? -.6 : 0; nor.push(-ex * Math.sqrt(1 - t * t), t, -ey * Math.sqrt(1 - t * t)); } }
      for (const r of [0, 2]) I.push(b0 + r, b0 + r + 1, b0 + r + 4, b0 + r + 1, b0 + r + 5, b0 + r + 4); } }
  const g = finish(P, U, F, C, I); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

const HEAD = /* glsl */`
attribute float aFin; attribute vec3 aPec; attribute vec4 aSwim; attribute vec3 aTint; varying float vFin, vPec; varying vec3 vTint; varying vec2 vPUv; varying float vBelly, vMid;
uniform float uWave; uniform float uPlan;`;
// aSwim: phase, amplitude, bend, spare
const SWIM_SIDE = /* glsl */`
  vFin = aFin; vPec = abs(aPec.x); vTint = aTint; vPUv = uv; vBelly = 0.0; vMid = aPec.z;
  transformed.y *= 1.0 + aFin*aSwim.w*0.28;
  { float s = clamp(0.5 - transformed.x, 0.0, 1.0);
    if(vPec > 0.5){ float fl = 0.55 + 0.45*sin(aSwim.x*1.7 + aPec.x*0.8 + aPec.y*9.0); transformed.z += aPec.x*aPec.y*(0.25 + fl); transformed.y += aPec.y*0.35*sin(aSwim.x*1.7+1.2+aPec.x*.8); transformed.x += aPec.y*fl*0.35; }
    float env = mix(0.02 + 0.98*s*s*s, 0.12 + 0.88*s*s, uWave);
    float k = mix(2.2, 5.6, uWave);
    transformed.z += aSwim.y*env*sin(k*s - aSwim.x) + aSwim.z*(s-0.35)*(s-0.35)*sign(s-0.2);
    transformed.z += aFin*(1.0-vPec)*0.010*sin(aSwim.x*0.9 + position.x*22.0)*smoothstep(0.0,0.25,abs(position.y)); }`;
const SWIM_SIDE_N = /* glsl */`
  { float s = clamp(0.5 - position.x, 0.0, 1.0); float k = mix(2.2, 5.6, uWave); float sl = aSwim.y*(0.12+0.88*s*s)*k*cos(k*s - aSwim.x) + aSwim.z*2.0*(s-0.35);
    objectNormal = normalize(vec3(objectNormal.x*1.0 + sl*objectNormal.z, objectNormal.y, objectNormal.z - sl*objectNormal.x)); }`;
const SWIM_PLAN = /* glsl */`
  vFin = 0.0; vPec = 0.0; vTint = aTint; vPUv = uv; vBelly = aFin; vMid = 0.0;
  { float r = abs(transformed.z);
    if(uPlan < 1.5){ float q = max(r-0.06,0.0); float f = sin(aSwim.x*0.55 - r*2.6 + (0.5-transformed.x)*1.4); transformed.y += q*q*1.5*f*(0.6+aSwim.y*4.0) + q*0.10; transformed.z *= 1.0 - q*q*0.9*abs(f); }
    else { float tk = aSwim.w*smoothstep(.24,.30,r); transformed.z *= 1.0 - tk*0.42; transformed.x -= tk*(transformed.x-.02)*.5; transformed.x -= aSwim.w*smoothstep(.30,.36,transformed.x)*(1.0-smoothstep(.10,.16,r))*(transformed.x-.30)*.75; r = abs(transformed.z); float w = smoothstep(0.27, 0.46, r); float front = smoothstep(-0.05, 0.12, transformed.x); float f = sin(aSwim.x*0.45 + (front>0.5?0.0:2.4)); transformed.y += w*(r-0.24)*(1.5*f)*mix(0.45,1.25,front); transformed.x -= w*front*(r-0.24)*0.55*cos(aSwim.x*0.45); }
    transformed.z += aSwim.z*0.5*(0.4-transformed.x)*(0.4-transformed.x); }`;

// Sculpted animals: whales and otters beat up and down, seals side to side, penguins and sea lions fly on their flippers.
// Each one bends along a spine: every slice of the body is carried round the curve and turned with it, so it keeps its girth and the light follows.
// aFlex: how far the whole body curls sideways and upwards, then how far the head turns sideways and upwards beyond that (radians). A negative aSwim.w is a glide.
const BODY_HEAD = /* glsl */`attribute vec4 aFin, aSwim, aFlex; attribute vec3 aTint; varying vec3 vTint, vOP; varying float vPart; uniform float uMode; uniform vec3 uSupple; vec3 bentP;
vec2 spineAt(float s){ float q = clamp(s, 0., 1.), d = .38 - q, ph = aSwim.x, A = aSwim.y*uSupple.x, nk = 1. - smoothstep(uSupple.z*.25, uSupple.z, q);
  vec2 a = aFlex.xy*d*(1. + .5*smoothstep(.45, 1., q)) + aFlex.zw*nk;
  if(uMode < .5) a.y += A*(4.1*q*q*cos(2.6*q - ph) - .9*(1.-q)*(1.-q)*cos(ph + .5) + 3.6*smoothstep(.89, .97, q)*cos(1.7 - ph));
  else if(uMode < 1.5) a.x += A*(4.6*q*q*cos(3.2*q - ph) - .8*(1.-q)*(1.-q)*cos(ph + .4) + 2.2*smoothstep(.86, .96, q)*cos(2.2 - ph));
  else a.y += A*(1.5*(q - .3)*cos(ph*1.6 - q*1.5) + 1.7*smoothstep(.8, 1., q)*cos(ph*1.6 - 2.4) - .7*nk*cos(ph*1.6 - .4));
  return a; }
void bendBody(inout vec3 p, inout vec3 n){ float ph = aSwim.x, tuck = max(aSwim.w, 0.), glide = max(-aSwim.w, 0.);
  if(aFin.x > .5 && aFin.x < 1.5){ vec2 o = aFin.yz, d = p.yz - o; float reach = length(d), sd = aFin.w, a;
    if(uMode > 1.5){ float st = 1. - glide, w = ph*1.6 - reach*3.4; float tw = .75*cos(w)*st*smoothstep(.0, .12, reach); d.x += (p.x - (.215 - reach*.75))*tw; a = (.12 + .80*sin(w))*st - glide*(.10 + .9*reach) - .12 + sd*aFlex.x*.22; p.x -= reach*(.20*cos(ph*1.6)*st + glide*.35); }
    else if(uMode > .5) a = -.42 + .75*min(1., abs(aFlex.x)*1.1) + .05*sin(ph*.6);
    else a = .10*sin(ph*.55 - reach*3.) + sd*aFlex.x*.30 - aFlex.y*.25;
    a = (a + tuck*.8)*sd; float c = cos(a), q = sin(a); p.yz = o + vec2(d.x*c + d.y*q, d.y*c - d.x*q); n.yz = vec2(n.y*c + n.z*q, n.z*c - n.y*q); }
  if(uMode > .5 && uMode < 1.5 && aFin.x > 1.5 && aFin.x < 2.5) p.y = mix(p.y, p.y*(1.25 + .35*sin(ph)), .8);
  float s1 = .5 - p.x, h = (s1 - .38)/6.; vec3 o = vec3(.12, 0., 0.);
  for(int i = 0; i < 6; i++){ vec2 a = spineAt(.38 + (float(i) + .5)*h); o -= h*vec3(cos(a.y)*cos(a.x), sin(a.y), -cos(a.y)*sin(a.x)); }
  vec2 a = spineAt(s1), c = cos(a), q = sin(a); vec3 F = vec3(c.y*c.x, q.y, -c.y*q.x), U = vec3(-q.y*c.x, c.y, q.y*q.x), Z = vec3(q.x, 0., c.x);
  p = o + U*p.y + Z*p.z; n = F*n.x + U*n.y + Z*n.z; if(uMode > 1.5) p.y += aSwim.y*.26*sin(ph*1.6 + 1.2); }`;
const BEND_N = 'bentP = position; bendBody(bentP, objectNormal);', SWIM_BODY = 'vTint = aTint; vOP = position; vPart = aFin.x; transformed = bentP;', SWIM_BODY_D = 'vTint = aTint; vOP = position; vPart = aFin.x; { vec3 n0 = vec3(0., 1., 0.); bendBody(transformed, n0); }';
export const suppleness = (id: string) => { const b = BODIES[id], x = b?.flex ?? {}; return { wave: x.wave ?? 1, turn: x.turn ?? .7, neck: x.neck ?? (b?.mode === 2 ? .3 : b?.mode === 1 ? 0 : .1), until: x.until ?? .18 }; };
function bodyMaterials(id: string) {
  const b = BODIES[id], fx = suppleness(id), u = { uSupple: { value: new THREE.Vector3(fx.wave, fx.turn, fx.until) }, uMode: { value: b.mode }, uMot: { value: b.mottle }, uFur: { value: id === 'otter' ? 1 : 0 } };
  const m = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: b.rough, side: THREE.DoubleSide, clearcoat: b.rough < .5 ? .25 : 0, clearcoatRoughness: .3, envMapIntensity: .55 }), { key: 'body', uniforms: u, vertexHead: BODY_HEAD, normalVertex: BEND_N, vertex: SWIM_BODY,
    fragmentHead: `varying vec3 vTint, vOP; varying float vPart; uniform float uMot, uFur; ${NOISE} float bh;`,
    color: `{ float a = n3(vOP*38.), b = n3(vOP*vec3(120.,150.,150.)), f = n3(vOP*vec3(90.,520.,520.)); bh = mix(a*.6+b*.4, f, uFur); if(vPart < 3.5) diffuseColor.rgb *= vTint*(1. + (bh-.5)*2.2*uMot); }`,
    normal: `if(vPart < 3.5) normal = bump(normal, -vViewPosition, bh*(.010+.05*uMot)*length(vViewPosition)*.06, 1.0);`,
    emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*.10;` });
  return { m, depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'bodyd', uniforms: u, vertexHead: BODY_HEAD, vertex: SWIM_BODY_D }) };
}
function materials(s: Species, map: THREE.Texture, belly: string | null) {
  const u = { uWave: { value: s.wave ?? .5 }, uPlan: { value: s.shape === 'side' ? 0 : s.id.startsWith('turtle') ? 2 : 1 }, uPecCol: { value: new THREE.Color(s.pec ?? '#fff') }, uBelly: { value: new THREE.Color(belly ?? '#ddd') } };
  const vert = s.shape === 'side' ? SWIM_SIDE : SWIM_PLAN, nv = s.shape === 'side' ? SWIM_SIDE_N : '';
  const fh = 'varying float vFin, vPec, vBelly, vMid; varying vec3 vTint; varying vec2 vPUv; uniform vec3 uPecCol, uBelly; uniform float uPlan;';
  const pecA = `if(vPec > 0.5){ float ty = (vPUv.y-.5)*2.0; float rr = 0.5+0.5*sin(ty*21.0); float ed = 1.0-smoothstep(0.80,1.0,length(vec2(max(vPUv.x-.35,0.0)/.65, ty*(1.25-vPUv.x*.3)))); diffuseColor = vec4(uPecCol*uPecCol*(0.55+0.45*rr), ed*mix(0.55,0.16,vPUv.x)*(0.55+0.75*rr)); }`;
  const m = patch(new THREE.MeshPhysicalMaterial({ map, roughness: s.shape === 'plan' ? .68 : .42, metalness: 0, side: THREE.DoubleSide, alphaTest: .02, alphaToCoverage: true, clearcoat: s.shape === 'plan' ? .06 : .35, clearcoatRoughness: .35, envMapIntensity: s.shape === 'plan' ? .35 : .9 }), {
    key: 'fish' + s.shape, uniforms: u, vertexHead: HEAD, vertex: vert, normalVertex: nv, fragmentHead: fh,
    // Where the photograph is clear inside the body, such as in the notch behind a fin, the skin comes from nearer the middle of the flank.
    color: `if(vFin > .5 && vPec < .5 && !gl_FrontFacing) discard; if(uPlan < .5 && vFin < .001 && vPec < .5){ if(diffuseColor.a < .97) for(int i = 1; i < 13; i++){ vec4 q = textureLod(map, mix(vMapUv, vec2(vMapUv.x, vMid), float(i)/12.), 0.); if(q.a > .97){ diffuseColor = q; break; } } } diffuseColor.rgb *= vTint; if(uPlan > .5) diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.3))*.62; ${pecA} if(vBelly > 0.5 && uBelly.r < 2.0) diffuseColor.rgb = uBelly*uBelly*(0.45+0.55*smoothstep(.0,.16,diffuseColor.g));
      float fishL = dot(diffuseColor.rgb, vec3(.3,.6,.1));`,
    // The photograph's own fine contrast stands in for scales catching the light.
    normal: `{ float h = dot(texture2D(map, vMapUv).rgb, vec3(.33)); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(h), dFdy(h)); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); if(abs(det) > 1e-9 && vPec < 0.5){ vec3 gr = sign(det)*(dh.x*r1 + dh.y*r2); float gl = length(gr)/abs(det); normal = normalize(normal - gr/abs(det)*min(0.012, 0.35/max(gl,1e-4))); } }`,
    emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*(0.10 + (uPlan > .5 ? 0. : vFin*0.35));`,
  });
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 }), { key: 'fishd' + s.shape, uniforms: u, vertexHead: HEAD, vertex: vert });
  return { m, depth };
}

export interface World {
  /** Swimming space. */ min: THREE.Vector3; max: THREE.Vector3;
  /** Rounded obstacles to steer around. */ solids: THREE.Sphere[]; /** How far every place is from solid things, once the scene is mapped. */ field?: Field;
  /** World units per centimetre of animal. */ unitsPerCm: number;
  /** Rock meshes, for animals that live on them. */ rocks?: THREE.Mesh[];
  food: Food[]; floor: (x: number, z: number) => number;
  /** How far the night has come, 0 to 1. Left out where a scene has its own time of day. */ rest?: number;
  /** Set by the framing: how much of a widescreen view this screen shows, half its width, and the whole space before narrowing. */ narrow?: number; half?: number; full?: [number, number];
  /** The top of the rock or sand at a point, with its normal. `lean` tilts the search towards the glass, to find rock faces. */ land?: (x: number, z: number, lean?: number) => { p: THREE.Vector3; n: THREE.Vector3; rock: boolean };
}
export interface Food { p: THREE.Vector3; eaten: boolean; age: number }
/** The most of a tank's width that an animal covers in a second when nothing hurries it. */
const CALM = .07;
export interface Fish { /** seconds since it died; it rolls over and drifts away */ dying?: number; /** free for a species' own move function */ data: Record<string, number>; /** the whole turn, if yaw and pitch are not enough, such as a crab on a sloping rock */ q?: THREE.Quaternion; p: THREE.Vector3; v: THREE.Vector3; target: THREE.Vector3; yaw: number; pitch: number; bend: number; /** how fast it turns, and how far it leans into the turn */ turn?: number; lean?: number; phase: number; len: number; next: number; /** makes some sleep deeper than others */ phase0?: number; burst: number; cruise: number; hungry: number; scare: number; /** counts down after a poke */ react: number; mood: Mood; /** seconds until the next leap, or until a rest ends */ air: number; flying: boolean; float: number; roll?: number; /** 0 to 1: hangs still in the water, as at a cleaning station. Fades by itself, so set it every step */ still?: number }
/** How an animal answers a poke. */
export type Mood = '' | 'dart' | 'tuck' | 'roll' | 'look' | 'shiver' | 'charge' | 'flare' | 'puff';
const MOOD_TIME: Record<Mood, number> = { '': 0, dart: 1.4, tuck: 3.2, roll: 2.2, look: 4.5, shiver: 2.4, charge: 2.6, flare: 3, puff: 7 };
function moodOf(s: Species): Mood { if (s.mood) return s.mood; if (s.id.startsWith('turtle')) return 'tuck'; if (s.shape === 'plan') return 'roll'; if (s.id === 'lionfish') return 'flare'; if (s.id === 'clownfish' || s.temper === 'fighter') return 'charge'; if (s.group === 'Sharks' || s.group.startsWith('Seals') || s.id === 'dolphin' || s.id === 'beluga') return 'look'; return s.cm > 140 ? 'shiver' : 'dart'; }

const tmp = new THREE.Vector3(), acc = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** All the animals of one species. They share one draw call; each has its own mind. */
export class Shoal {
  mesh!: THREE.InstancedMesh; readonly fish: Fish[] = []; protected swim!: THREE.InstancedBufferAttribute; protected tint!: THREE.InstancedBufferAttribute;
  protected r: () => number; readonly s: Species; protected world: World; private leader = new THREE.Vector3(); private leaderT = 0; private beat = 0; readonly cap: number;
  /** Sculpted animals only: how their spine is bent. */ private flex?: THREE.InstancedBufferAttribute; private supple = { wave: 1, turn: 0, neck: 0, until: .2 }; private step = 0;
  constructor(id: string, count: number, world: World, seed: number, cap = Math.max(count, 24)) {
    this.s = SPECIES[id]; this.wakes = awakeOf(this.s); this.low = settles(this.s); this.world = world; this.cap = cap; this.r = mulberry32(seed); this.newLeader(); this.set(count);
  }
  /** 0 wide awake to 1 at rest: day animals settle low at night, and night hunters lie low by day. */
  get sleepy() { const n = this.world.rest, a = this.wakes; return n === undefined || a === 'any' ? 0 : a === 'day' ? n : (1 - n) * .7; }
  private wakes: 'day' | 'night' | 'any' = 'any'; private low = true;
  private newLeader() { this.spot(this.leader, 6); this.leaderT = 8 + this.r() * 12; }
  protected spot(o: THREE.Vector3, len: number) {
    const w = this.world, r = this.r, h = w.max.y - w.min.y, z = this.s.zone, L = lane(w, len);
    for (let i = 0; i < 12; i++) {
      o.set(L[0] + (L[1] - L[0]) * r(), 0, w.min.z + (w.max.z - w.min.z) * r());
      const f = w.floor(o.x, o.z); o.y = Math.max(f + len * .3, w.min.y + h * (z[0] + (z[1] - z[0]) * r() * (1 - (this.low ? .65 * this.sleepy : 0))));
      if (w.field ? fits(w.field, o, len) && !this.near(o, len * .35) : !this.near(o, len * .35)) break;
    } return o;
  }
  /** Whether a rounded obstacle that is not on the map is this close. */
  private near(p: THREE.Vector3, gap: number) { const w = this.world; for (const s of w.solids) if (!w.field?.known.has(s) && s.center.distanceTo(p) < s.radius + gap) return true; return false; }
  /** Moves animals that woke up inside something, once the scene is mapped. */
  unstick() { const w = this.world.field; if (w && !this.s.move) for (const f of this.fish) if (!fits(w, f.p, f.len)) { this.spot(f.p, f.len); f.next = 0; } }
  /** Brings animals back into view after the screen has turned or folded. */
  gather() { for (const f of this.fish) { const [a, b] = lane(this.world, f.len), e = f.len * .5; if (f.p.x < a - e || f.p.x > b + e) { f.p.x = Math.min(b + e, Math.max(a - e, f.p.x)); f.next = 0; } } }
  set(n: number) {
    n = Math.min(n, this.cap);
    while (this.fish.length > n) this.fish.pop();
    while (this.fish.length < n) {
      const r = this.r, len = this.s.cm * this.world.unitsPerCm * (.82 + r() * .3), p = this.spot(new THREE.Vector3(), len);
      if (this.s.school) p.lerp(this.leader, .55);
      const yaw = r() < .5 ? r() * .5 : Math.PI + r() * .5, cruise = Math.min(this.s.speed * len * (.8 + r() * .4), CALM * (this.world.max.x - this.world.min.x) * (.85 + r() * .3)); // a big animal in a small tank takes its time
      this.fish.push({ data: {}, p, v: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(cruise), target: this.spot(new THREE.Vector3(), len), yaw, pitch: 0, bend: 0, phase: r() * 6.28, len, next: r() * 8, burst: r() * 60, cruise, hungry: 0, scare: 0, react: 0, mood: '', air: (3 + r() * 14) / (this.s.leap ?? 1), flying: false, float: this.s.floats && r() < .7 ? 1 : 0 });
      this.s.spawn?.(this.fish[this.fish.length - 1], this.context(0, []));
    }
    if (this.mesh) this.mesh.count = n;
  }
  /** The mesh and materials for one animal. A class in MAKERS may replace this. */
  protected async build(): Promise<{ geo: THREE.BufferGeometry; m: THREE.Material; depth?: THREE.Material }> {
    const s = this.s, size = s.cm * this.world.unitsPerCm, body = s.shape === 'body', own = await s.model?.(), map = body || own ? null : await texture(`fish/${s.id}.webp`);
    const geo = own ? own.geometry : body ? bodyGeometry(s.id) : s.shape === 'side' ? sideGeometry(smoothBack(await side(s.id)), !!s.pec, size > .8 || this.cap < 25 ? (size < 3 && this.fish.length > 18 ? (size < 1.6 && this.fish.length > 40 ? 0 : 1) : 2) : 0) : planGeometry(await plan(s.id), map!);
    const { m, depth } = own ? { m: own.material, depth: own.depth } : body ? bodyMaterials(s.id) : materials(s, map!, s.shape === 'plan' ? (s.belly ? s.belly : s.id === 'manta' ? '#dfe5e6' : s.id === 'eagleray' ? '#e4e6e2' : '#d9cf9f') : null);
    return { geo, m, depth };
  }
  async load() {
    const s = this.s, { geo, m, depth } = await this.build(); if (BODIES[s.id] && geo.index && geo.getAttribute('aFin')?.itemSize === 4 && (s.cm * this.world.unitsPerCm < 8 || this.fish.length > 6)) thinBody(geo, s.id);
    const n = this.cap; this.swim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) { const b = .9 + this.r() * .2; this.tint.setXYZ(i, b * (1 + (this.r() - .5) * .06), b, b * (1 + (this.r() - .5) * .06)); }
    geo.setAttribute('aSwim', this.swim); geo.setAttribute('aTint', this.tint);
    if (s.shape === 'body' && !s.model) { this.supple = suppleness(s.id); geo.setAttribute('aFlex', this.flex = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); }
    this.mesh = new THREE.InstancedMesh(geo, m, n); if (depth) this.mesh.customDepthMaterial = depth; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = this.fish.length; this.mesh.name = s.id;
    this.update(0, []); return this;
  }
  /** Whether the water ahead is open, so nothing breaches through ice or rock. */
  private clear(solids: THREE.Sphere[], f: Fish, Y: number) { const w = this.world.field; if (w?.any) for (let k = 0; k <= 8; k++) { const x = f.p.x + Math.cos(f.yaw) * f.len * k * .55, z = f.p.z - Math.sin(f.yaw) * f.len * k * .25; for (const y of [Math.min(f.p.y, Y - f.len * .3), Y, Y + f.len * .8]) if (w.at(x, y, z) < f.len * .42) return false; } for (let k = 0; k <= 4; k++) { const x = f.p.x + Math.cos(f.yaw) * f.len * k * 1.1, z = f.p.z - Math.sin(f.yaw) * f.len * k * .5; for (const o of solids) if (o.center.y + o.radius > Y - f.len * .5 && Math.hypot(o.center.x - x, o.center.z - z) < o.radius * 1.1 + f.len * .6) return false; } return true; }
  protected context(dt: number, shoals: Shoal[]): MoveContext { return { dt, time: water.uTime.value, world: this.world, rnd: this.r, shoal: this, shoals }; }
  update(dt: number, others: Shoal[]) {
    const w = this.world, s = this.s, sch = s.school ?? 0, r = this.r, cur = water.uCurrent.value, doze = this.sleepy; this.step = dt;
    this.leaderT -= dt; if (this.leaderT < 0) this.newLeader();
    const F = this.fish, skip = Math.max(1, Math.ceil(F.length / 160)); this.beat++; // a huge school checks a different part of itself each step
    const own = s.move && this.context(dt, others);
    for (let i = 0; i < F.length; i++) {
      const f = F[i]; f.next -= dt; f.burst -= dt; f.scare = Math.max(0, f.scare - dt); if (f.react > 0 && (f.react -= dt) <= 0) { f.mood = ''; f.next = 0; }
      if (f.dying !== undefined) { // no more swimming: roll over and drift
        f.dying += dt; const up = s.cm < 150 && s.shape === 'side', k = Math.min(1, f.dying / 3); f.v.multiplyScalar(1 - Math.min(1, dt * .9)); f.p.addScaledVector(f.v, dt); f.p.y = THREE.MathUtils.clamp(f.p.y + (up ? 1 : -1) * dt * .32 * k, w.floor(f.p.x, f.p.z) + f.len * .15, water.uSurfaceY.value - f.len * .12);
        f.p.x += Math.sin(water.uTime.value * .7 + f.phase) * dt * .05; f.pitch *= 1 - Math.min(1, dt); f.bend *= 1 - Math.min(1, dt); f.roll = Math.PI * .94 * THREE.MathUtils.smootherstep(k, 0, 1); f.mood = ''; this.place(i, f, 0, 0); continue; }
      if (own && s.move!(f, own)) { this.place(i, f, 0, 0); continue; }
      if (f.next < 0 || f.p.distanceToSquared(f.target) < f.len * f.len * 1.2) {
        this.spot(f.target, f.len); if (sch) { tmp.set(r() - .5, (r() - .5) * .5, r() - .5).multiplyScalar(f.len * (3 + F.length * .10)); f.target.copy(this.leader).add(tmp); }
        // Long, mostly sideways journeys look natural through the glass.
        if (f.len > 2) f.target.z = Math.min(f.target.z, w.max.z - f.len * .7);
        if (!sch && r() < .75) f.target.z = THREE.MathUtils.clamp(f.p.z + (r() - .5) * (w.max.z - w.min.z) * .5, w.min.z, w.max.z);
        if (w.field) free(w.field, f.target, f.len);
        f.next = 5 + r() * 14; if (s.id !== 'whaleshark' && r() < .22) f.next = 1.5 + r() * 2;
      }
      if (s.leap || s.floats) {
        const Y = water.uSurfaceY.value; f.air -= dt;
        if (f.flying) { f.v.y -= 9.8 * w.unitsPerCm * 100 * .32 * dt; f.p.addScaledVector(f.v, dt); f.pitch = Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)); if (f.p.y < Y - f.len * .1 && f.v.y < 0) { f.flying = false; f.air = (5 + r() * 16) / s.leap!; f.burst = 6; this.onSplash?.(f.p, f.len); f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 6, f.p.y - f.len * 2, f.p.z); f.next = 2.5; } this.place(i, f, 0, 0); continue; }
        if (s.leap && f.air < 0 && f.p.y > Y - f.len * 5 && !this.clear(w.solids, f, Y)) f.air = 2 + r() * 3;
        if (s.leap && f.air < 0 && f.p.y > Y - f.len * 5) { // run up at the surface, then clear it
          f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 3, Y + f.len * 2, f.p.z); f.next = 1; f.scare = Math.max(f.scare, .1);
          if (f.p.y > Y - f.len * .35) { f.flying = true; const g = 9.8 * w.unitsPerCm * 100 * .32, up = Math.sqrt(2 * g * f.len * (.55 + r() * .5)); f.v.set(Math.cos(f.yaw) * up * 1.1, up, -Math.sin(f.yaw) * up * .35); this.onSplash?.(f.p, f.len * .6); }
        }
        if (s.floats) { if (f.air < 0) { f.air = f.float ? 7 + r() * 8 : 25 + r() * 40; f.float = f.float ? 0 : 1; f.next = 0; } if (f.float) { f.target.set(f.p.x + Math.cos(f.yaw) * f.len, Y - f.len * .02, f.p.z); f.next = 1; f.burst = 2; } }
      }
      let sp = f.cruise; if (f.float && f.p.y > water.uSurfaceY.value - f.len * .4) sp *= .12; if (f.burst < 0) f.burst = 25 + r() * 60; if (f.burst < .8 && f.len < 6 && doze < .5) sp *= 1.7; sp *= 1 - .6 * doze * (.75 + .25 * Math.sin(f.phase0 ??= f.phase * 7)); // a short dash now and then, about once a minute
      const calm = f.scare > 0 ? 0 : f.still ?? 0; if (f.still) { f.still = Math.max(0, f.still - dt * .7); sp *= 1 - .97 * calm; }
      if (f.scare > 0) sp *= 3.2; if (f.mood === 'tuck') sp *= .25; else if (f.mood === 'flare' || f.mood === 'puff') sp *= .1; else if (f.mood === 'look') sp *= 1.7; else if (f.mood === 'charge') sp *= 2.8; else if (f.mood === 'shiver') sp *= 1.6;
      acc.copy(f.target).sub(f.p); 
      let food: Food | null = null, best = 60 * Math.max(1, f.len); if (w.food.length && f.len < 8 && s.temper !== 'predator') for (const k of w.food) { if (k.eaten) continue; const d = k.p.distanceToSquared(f.p); if (d < best) { best = d; food = k; } }
      if (food) { acc.copy(food.p).sub(f.p); sp *= 2; tmp.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(f.len * .45).add(f.p); if (tmp.distanceTo(food.p) < Math.max(.16, f.len * .2)) { food.eaten = true; f.burst = .6; } }
      acc.normalize().multiplyScalar(sp);
      if (sch && F.length > 1 && !food) { // follow a few neighbours rather than everyone
        let ax = 0, ay = 0, az = 0, c = 0; for (let q = 1; q <= 6; q++) { const o = F[(i + q * 7) % F.length]; if (o === f) continue; const d = o.p.distanceTo(f.p); if (d > f.len * 6) continue; ax += o.v.x; ay += o.v.y; az += o.v.z; c++; }
        if (c) { acc.x += ax / c * sch * .6; acc.y += ay / c * sch * .6; acc.z += az / c * sch * .6; acc.setLength(sp); } // neighbours give the direction, not extra speed
      }
      const sepR = f.len * (sch ? .75 : 1.1);
      for (let q = F.length > 160 ? (i + this.beat) % skip : 0; q < F.length; q += skip) if (q !== i) { tmp.copy(f.p).sub(F[q].p); const d = tmp.lengthSq(); if (d < sepR * sepR && d > 1e-6) acc.addScaledVector(tmp, sp * 1.1 / Math.sqrt(d) * (1 - Math.sqrt(d) / sepR)); }
      for (const O of others) if (O !== this && O.s.cm > s.cm * .6 && O.fish.length < 12) for (const g of O.fish) { tmp.copy(f.p).sub(g.p); const R = g.len * .42 + f.len * .6, d = tmp.length(); if (d < R) acc.addScaledVector(tmp, sp * 2.2 * (1 - d / R) / (d + .01)); }
      for (const o of w.solids) { if (w.field?.known.has(o)) continue; tmp.copy(f.p).sub(o.center); const R = o.radius + f.len * .45, d = tmp.length(); if (d < R) acc.addScaledVector(tmp, sp * 3 * (1 - d / R) / (d + .01) + sp * .3 / (d + .01)); }
      const e = f.len * .5 + .2; const [lo, hi] = lane(w, f.len); const push = (v: number, a: number, b: number) => v < a + e ? (a + e - v) / e : v > b - e ? (b - e - v) / e : 0;
      acc.x += push(f.p.x, lo, hi) * sp * 1.6; acc.z += push(f.p.z, w.min.z, w.max.z) * sp * 1.6; acc.y += push(f.p.y, Math.max(w.min.y, w.floor(f.p.x, f.p.z)), s.leap && f.air < 0 || f.float ? 1e3 : w.max.y) * sp * 1.6;
      // Turn like a body in water: limited rate, slight banking, bend into the turn.
      const big = Math.min(1, 1.1 / f.len); if (w.field) sp *= steer(w.field, f, acc, sp, .35 + 1.9 * big, (i + this.beat) % 8 === 0, Math.max(w.min.y, w.floor(f.p.x, f.p.z)), w.max.y);
      const want = Math.atan2(-acc.z, acc.x), dy = wrap(want - f.yaw), side = Math.abs(dy) > 2.6 && Math.abs(f.turn ?? 0) > .05 ? Math.sign(f.turn!) * Math.abs(dy) : dy, // a turn right round keeps to the side it began on
        rate = f.turn = (f.turn ?? 0) + (THREE.MathUtils.clamp(side * 1.7, -1, 1) * (.35 + 1.9 * big) * (f.scare > 0 ? 2.5 : 1 - calm) - (f.turn ?? 0)) * Math.min(1, dt * (f.scare > 0 ? 14 : 7)); // nothing with a body starts or stops turning at once
      f.yaw = wrap(f.yaw + rate * dt); f.bend += ((THREE.MathUtils.clamp(rate, -1.6, 1.6) * -.34) - f.bend) * Math.min(1, dt * 4);
      const hz = Math.hypot(acc.x, acc.z), wp = THREE.MathUtils.clamp(Math.atan2(acc.y, hz + sp * .35), -.5, .5); f.pitch += (wp - f.pitch) * Math.min(1, dt * 1.6);
      const have = f.v.length(), slow = 1 - .35 * Math.min(1, Math.abs(dy)); const nv = have + (Math.min(acc.length(), sp * 1.1) * slow - have) * Math.min(1, dt * 1.8);
      f.v.set(Math.cos(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.sin(f.yaw) * Math.cos(f.pitch)).multiplyScalar(Math.max(nv, f.cruise * .35 * (1 - .97 * calm)));
      if (w.field) ease(w.field, f, sp, dt);
      f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(water.uTime.value * .35 + f.phase) * dt * .03 * cur;
      f.p.y = THREE.MathUtils.clamp(f.p.y, w.floor(f.p.x, f.p.z) + f.len * .12, s.leap || s.floats ? water.uSurfaceY.value + f.len * .02 : Math.min(w.max.y, water.uSurfaceY.value - f.len * (.1 + .5 * Math.abs(Math.sin(f.pitch))))); 
      const beat = (f.v.length() / f.len) * 5.2 + 1.6 * Math.min(1.6, 1 / Math.sqrt(f.len)); f.phase += beat * dt;
      if (s.group === 'Penguins' && f.v.length() > f.cruise * .8 && r() < dt * 14) this.onTrail?.(tmp.copy(f.p).addScaledVector(f.v, -f.len * .3 / f.v.length()), f.len);
      if (s.floats) f.roll = (f.roll ?? 0) + ((f.float && f.p.y > water.uSurfaceY.value - f.len * .5 ? Math.PI : 0) - (f.roll ?? 0)) * Math.min(1, dt * 1.4);
      f.lean = (f.lean ?? 0) + (rate - (f.lean ?? 0)) * Math.min(1, dt * 4); this.place(i, f, f.lean, 0);
    }
    if (this.mesh) { this.mesh.instanceMatrix.needsUpdate = true; this.swim.needsUpdate = true; if (this.flex) this.flex.needsUpdate = true; }
  }
  /** Bends a sculpted animal into its turns, points its head where it is going, and lets it glide between strokes. Returns the glide, 0 to 1. */
  private curl(i: number, f: Fish) {
    const d = f.data, x = this.supple, dt = this.step, T = water.uTime.value, sd = f.len * 97, C = THREE.MathUtils.clamp, k = Math.min(1, dt * 3 / Math.max(1, Math.sqrt(f.len))), live = f.dying === undefined ? 1 : Math.max(0, 1 - f.dying);
    const yr = dt > 0 ? C(wrap(f.yaw - (d.fy ?? f.yaw)) / dt, -3, 3) : 0, pr = dt > 0 ? C((f.pitch - (d.fp ?? f.pitch)) / dt, -2, 2) : 0; d.fy = f.yaw; d.fp = f.pitch;
    const back = this.s.floats && Math.abs(f.roll ?? 0) > 1.6, dx = f.target.x - f.p.x, dy = f.target.y - f.p.y, dz = f.target.z - f.p.z, near = Math.hypot(dx, dy, dz) < f.len * .5 ? 0 : 1, idle = Math.sin(T * .47 + sd) * Math.sin(T * .81 + sd * 1.7);
    const go = (key: string, to: number, q = k) => (d[key] = (d[key] ?? 0) + (to * live - (d[key] ?? 0)) * q);
    const ax = go('fx', back ? .35 * idle : C(yr * 1.25, -1.15, 1.15) * x.turn), ay = go('fz', back ? -.75 : C(pr * 1.7, -.7, .7) * Math.min(1.2, x.turn));
    const hx = go('hx', x.neck * C((f.flying || back ? 0 : near * wrap(Math.atan2(-dz, dx) - f.yaw) * .5) + idle * (back ? .9 : .38), -.7, .7), k * .8), hy = go('hy', back ? -.45 : x.neck * C((f.flying ? -.25 : near * (Math.atan2(dy, Math.hypot(dx, dz)) - f.pitch) * .5) + .16 * Math.sin(T * .39 + sd * 2.3), -.5, .5), k * .8);
    this.flex!.setXYZW(i, ax, ay, hx, hy);
    const rush = f.v.length() / Math.max(1e-4, f.cruise) - 1, e = THREE.MathUtils.smoothstep(Math.sin(T * 1.5 / Math.max(.8, Math.sqrt(f.len)) + sd) + .35 + rush * .9 + Math.abs(yr) * .3, -.3, .35); return go('gl', f.flying ? 1 : (1 - e) * .9, Math.min(1, dt * 4));
  }
  /** Air squeezed from a penguin's feathers. */ onTrail?: (p: THREE.Vector3, size: number) => void;
  /** Tells the scene where an animal broke the surface. */ onSplash?: (p: THREE.Vector3, size: number) => void;
  protected place(i: number, f: Fish, rate: number, extra: number) {
    if (!this.mesh) return; const s = this.s;
      const amp = (f.dying === undefined ? 1 : Math.max(0, 1 - f.dying)) * Math.min(.12, .035 + f.v.length() / f.len * .045) * (.6 + (s.wave ?? .5) * .7);
      const T = MOOD_TIME[f.mood], re = f.react > 0 ? Math.sin(Math.min(1, (T - f.react) / T) * Math.PI) : 0, spin = f.mood === 'roll' ? THREE.MathUtils.smootherstep((T - f.react) / T, 0, 1) * Math.PI * 2 : f.mood === 'shiver' ? Math.sin(f.react * 26) * .10 * re : 0;
      const glide = this.flex ? this.curl(i, f) : 0, hold = f.mood === 'tuck' || f.mood === 'flare' || f.mood === 'puff';
      this.swim.setXYZW(i, f.phase, amp * (f.mood === 'tuck' ? 1 - re * .9 : 1) * (1 - glide * .8), f.bend, hold ? Math.min(1, re * 1.8) : -glide);
      E.set(s.shape === 'plan' ? rate * -.55 + Math.cos(f.yaw) * .42 + spin : rate * (s.shape === 'body' ? -.4 : -.10) + spin + extra + (f.roll ?? 0), f.yaw, f.pitch, 'YZX'); if (f.q) Q.copy(f.q); else Q.setFromEuler(E); SC.setScalar(f.len * (f.dying === undefined ? 1 : THREE.MathUtils.clamp((16 - f.dying) / 3, .001, 1))); M.compose(f.p, Q, SC); this.mesh.setMatrixAt(i, M);
  }
  /** The animal under a ray from the viewer, with how near the viewer it is. */
  pick(ray: THREE.Ray): { i: number; d: number } | null {
    let best: { i: number; d: number } | null = null; this.fish.forEach((f, i) => { for (const k of [-.32, 0, .32]) { tmp.set(Math.cos(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.sin(f.yaw) * Math.cos(f.pitch)).multiplyScalar(f.len * k).add(f.p); const d = tmp.sub(ray.origin).dot(ray.direction); if (d < 0) continue; const off = ray.at(d, acc).distanceTo(tmp.add(ray.origin)); if (off < Math.max(f.len * .24, d * .022) && (!best || d < best.d)) best = { i, d }; } }); return best;
  }
  poke(i: number, eye: THREE.Vector3) {
    const f = this.fish[i], away = f.p.x > eye.x ? 1 : -1, w = this.world; f.mood = moodOf(this.s); f.react = MOOD_TIME[f.mood]; f.next = f.react; f.burst = 9;
    if (f.mood === 'dart') { f.scare = 1.3; f.target.set(f.p.x + away * f.len * 9, f.p.y + (this.r() - .4) * f.len * 4, f.p.z - f.len * 5); }
    else if (f.mood === 'look') f.target.set(eye.x + (f.p.x - eye.x) * .25, (f.p.y + eye.y) / 2, w.max.z - f.len * .3);
    else if (f.mood === 'charge') f.target.copy(f.p).lerp(eye, .3).setZ(Math.min(w.max.z, f.p.z + f.len * 7));
    else if (f.mood === 'tuck') f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 2, f.p.y - f.len * .8, f.p.z);
    else f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 3, f.p.y + f.len * .2, f.p.z - f.len * .5);
    if (this.s.school) this.startle(f.p, f.len * 5); return f;
  }
  /** The animals' state as plain data, for keeping displays in line. */
  save() { return { fish: this.fish.map(f => structuredClone({ ...f, p: f.p.toArray(), v: f.v.toArray(), target: f.target.toArray(), q: f.q?.toArray() })), leader: this.leader.toArray(), leaderT: this.leaderT, beat: this.beat }; }
  restore(d: ReturnType<Shoal['save']>) {
    this.set(d.fish.length); d.fish.forEach((x, i) => { const f = this.fish[i]; if (!f) return; const { p, v, target, q, ...rest } = x; Object.assign(f, rest); f.p.fromArray(p); f.v.fromArray(v); f.target.fromArray(target); if (q) (f.q ??= new THREE.Quaternion()).fromArray(q); }); this.leader.fromArray(d.leader); this.leaderT = d.leaderT; this.beat = d.beat ?? this.beat;
  }
  reseed(seed: number) { this.r = mulberry32(seed); }
  startle(p: THREE.Vector3, radius: number) { for (const f of this.fish) if (f.p.distanceTo(p) < radius && f.len < 5) { f.scare = .7 + this.r() * .5; f.target.copy(f.p).sub(p).setLength(radius * 1.6).add(f.p); f.next = 2; } }
  /** Takes one animal out of the tank. */
  remove(f: Fish) { const i = this.fish.indexOf(f); if (i >= 0) this.fish.splice(i, 1); if (this.mesh) this.mesh.count = this.fish.length; }
  dispose() { if (!this.mesh) return; this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

/** Animals that need more than model() and move() bring their own class: MAKERS.octopus = Octopus. */
export const MAKERS: Record<string, typeof Shoal> = {};
export const makeShoal = (id: string, n: number, world: World, seed: number) => new (MAKERS[id] ?? Shoal)(id, n, world, seed);
