import * as THREE from 'three';
import { type Fish, type Model, type MoveContext, NOISE, type World, patch, registerSpecies } from '../engine/index.ts';
import { type Gait, move as crawl, spawn as settle } from './crustaceans/crawl.ts';
import { crab } from './crustaceans/models.ts';

/** Places a scene keeps for animals that never leave their spot: where, and how large against the usual. */
export interface Perch { p: THREE.Vector3; n: THREE.Vector3; size: number }
export const perches = new WeakMap<World, Record<string, Perch[]>>();

type V3 = [number, number, number];
const rand = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, col = (s: string): V3 => new THREE.Color(s).toArray() as V3, blend = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const Y = new THREE.Vector3(0, 1, 0), HEAD = 'attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vTint, vOP; varying float vLen;';
/** Collects points, colours and extra numbers for one animal. */
class Bag {
  P: number[] = []; C: number[] = []; K: number[] = []; T: number[] = []; D: number[] = []; I: number[] = [];
  get n() { return this.P.length / 3; }
  add(p: THREE.Vector3, c: V3, k: [number, number, number, number], t = p, d = Y) { this.P.push(p.x, p.y, p.z); this.C.push(...c); this.K.push(...k); this.T.push(t.x, t.y, t.z); this.D.push(d.x, d.y, d.z); }
  grid(nu: number, nv: number, f: (u: number, v: number) => void) { const b = this.n; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) f(i / nu, j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; this.I.push(a, a + 1, c, c, a + 1, c + 1); } }
  done(move: V3 = [0, 0, 0]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 4)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(this.T, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(this.D, 3)); g.setIndex(this.I); g.computeVertexNormals(); g.translate(...move); const t = g.getAttribute('aTop') as THREE.BufferAttribute; for (let i = 0; i < t.count; i++) t.setXYZ(i, t.getX(i) + move[0], t.getY(i) + move[1], t.getZ(i) + move[2]); return g; }
}
/** Moves every part marked 1 or more down its tube when the animal hides. aSwim.z says how far, and each worm has its own delay. */
const HIDE = /* glsl */`vTint = aTint; vOP = position; vLen = length(instanceMatrix[0].xyz); { float o = clamp(aSwim.z*1.7 - aK.z*.7, 0., 1.); o = max(o, smoothstep(.965,.99, sin(uTime*(.10+.07*aK.z) + aK.z*77. + aSwim.x*.2))); vHide = o; if(aK.x > .5){ vec3 r = transformed - aTop; float al = dot(r, aDir); vec3 ra = r - aDir*al; transformed = aTop + ra*mix(1.,.30,smoothstep(0.,.5,o)) + aDir*(al*mix(1.,.55,o) - o*uDeepIn); }
  float h = max(0., aTop.y - uBase)*aK.w; float sw = uCurrent*h*h; transformed.x += sw*uSway*(sin(uTime*.8 + aK.z*5. + aSwim.x) + .4*sin(uTime*2.1 + aK.z*30.)); transformed.z += sw*uSway*.6*cos(uTime*.65 + aK.z*7. + aSwim.x); }`;
function sessile(geometry: THREE.BufferGeometry, key: string, deep: number, base: number, sway: number, color: string, emissive: string, rough = .5): Model {
  const uniforms = { uDeepIn: { value: deep }, uBase: { value: base }, uSway: { value: sway } }, vertexHead = `${HEAD} attribute vec4 aK; attribute vec3 aTop, aDir; varying vec4 vK; varying float vHide; uniform float uDeepIn, uBase, uSway;`, vertex = `vK = aK; ${HIDE}`;
  return { geometry, material: patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide, clearcoat: .25, clearcoatRoughness: .4, envMapIntensity: .6 }), { key, uniforms, vertexHead, vertex, fragmentHead: `varying vec3 vTint, vOP; varying float vLen; varying vec4 vK; varying float vHide; ${NOISE} float bh;`, color, normal: 'normal = bump(normal, -vViewPosition, bh*vLen, 1.);', emissive }), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: key + 'd', uniforms, vertexHead, vertex }) };
}

// ---------- Giant tube worm: one "animal" is a whole thicket ----------
const LOW = -.20;
function tubeworm(): Model {
  const b = new Bag(), N = 34, white = col('#e6e2d2'), stain = col('#6e4a24'), deep = col('#6d0306'), red = col('#c2150f'), pale = col('#f0c6b4');
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + rand(i) * .7, q = Math.sqrt((i + .5) / N), R = .27 * q, base = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R * .8), len = (.22 + .24 * rand(i + 40)) * (1.12 - q * .35), lean = .10 + .55 * q * rand(i + 9), w = .0082 + .0036 * rand(i + 3), seed = rand(i + 77);
    const top = base.clone().add(new THREE.Vector3(Math.cos(a) * lean * len + (rand(i + 5) - .5) * .10, len, Math.sin(a) * lean * len + (rand(i + 6) - .5) * .10)), mid = base.clone().lerp(top, .5).add(new THREE.Vector3((rand(i + 7) - .5) * .11, -.01, (rand(i + 8) - .5) * .11)), curve = new THREE.QuadraticBezierCurve3(base.clone().setY(-.06), mid, top), dir = curve.getTangent(1).normalize(), p = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), o = new THREE.Vector3();
    b.grid(8, 6, (u, v) => { curve.getPoint(u, p); curve.getTangent(u, o).normalize(); t1.set(0, 0, 1).cross(o).normalize(); t2.copy(o).cross(t1); const f = v * 6.28318, r = w * (.78 + .30 * u + .035 * Math.sin(u * 23 + i)); o.copy(p).addScaledVector(t1, Math.cos(f) * r).addScaledVector(t2, Math.sin(f) * r); b.add(o, blend(stain, white, S(u + (rand(i + 2) - .5) * .25, .06, .5)), [0, u, seed, u * u], top, dir); });
    // the plume: hundreds of fine gills in two thick leaves around a pale core
    t1.set(Math.cos(a * 3), 0, Math.sin(a * 3)); t1.addScaledVector(dir, -t1.dot(dir)).normalize(); t2.copy(dir).cross(t1); const H = .100 + .060 * rand(i + 12);
    b.grid(8, 16, (u, v) => { const f = v * 6.28318, fringe = 1 + .26 * Math.cos(v * 50.27 + u * 2) * u * (.6 + .8 * rand(i * 31 + Math.round(v * 16) % 16)), pr = w * (.60 + 1.45 * Math.sin(Math.PI * Math.min(1, .02 + u ** 1.30 * .955)) ** .9 * (.85 + .3 * rand(i + 31))), cleft = 1 - .45 * Math.abs(Math.sin(f)) ** 12 * u; o.copy(top).addScaledVector(dir, u * H - .004 - .010 * u * Math.abs(Math.cos(f)) * u).addScaledVector(t1, Math.cos(f) * pr * 1.25 * fringe * cleft).addScaledVector(t2, Math.sin(f) * pr * .55 * fringe); b.add(o, u > .97 ? blend(red, pale, .55) : blend(deep, red, S(u, .02, .55) * (.45 + .55 * (fringe - .8) / .4)), [1, u, seed, 1], top, dir); });
  }
  return sessile(b.done([0, LOW, 0]), 'riftia', .115, LOW, .55, `{ float f = n3(vWP*11.), g = n3(vWP*34.); if(vK.x < .5){ float ring = sin(vK.y*95. + f*2.); bh = ring*.0004 + g*.0012; diffuseColor.rgb *= vTint*(.60+.36*f+.16*g)*(.975+.025*ring); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40,.24,.10), smoothstep(.60,.80,f)*.55*(1.-vK.y)); } else { float hair = n3(vec3(vOP.xz*420., vOP.y*70.)), gill = n3(vec3(vOP.xz*170., vOP.y*36.+5.)); bh = hair*.0011 + gill*.0012; float rim = pow(1.-abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.); diffuseColor.rgb *= .45 + .75*hair*.6 + .5*gill; diffuseColor.rgb += vec3(.34,.045,.030)*rim*(.4+.6*vK.y); } }`, 'if(vK.x > .5) totalEmissiveRadiance += diffuseColor.rgb*.06;');
}
const rooted = (id: string, sink: number) => ({
  spawn(f: Fish, c: MoveContext) {
    const at = perches.get(c.world)?.[id], i = c.shoal.fish.indexOf(f), k = i < 0 ? c.shoal.fish.length : i, s = at?.[k]; let p: THREE.Vector3, n: THREE.Vector3;
    if (s) { p = s.p; n = s.n; f.len = c.shoal.s.cm * c.world.unitsPerCm * s.size; } else { const l = c.world.land!(lerp(c.world.min.x, c.world.max.x, .08 + c.rnd() * .84), lerp(c.world.min.z, c.world.max.z, .2 + c.rnd() * .5), .25); p = l.p; n = l.n; if (c.world.unitsPerCm * c.shoal.s.cm > 8) f.len *= .6; }
    f.yaw = c.rnd() * 6.28; f.pitch = 0; f.v.set(0, 0, 0); f.q = new THREE.Quaternion().setFromUnitVectors(Y, n).multiply(new THREE.Quaternion().setFromAxisAngle(Y, f.yaw)); f.p.copy(p).addScaledVector(n, sink * f.len); f.bend = 0; f.data.hold = 0; f.data.set = 1;
  },
  /** In like a flash, out again slowly. */
  move(f: Fish, c: MoveContext) {
    if (!f.data.set) return false; const d = f.data; f.v.set(0, 0, 0); if (f.react > 0) d.hold = Math.max(d.hold, 5.5 + c.rnd()); else if (f.scare > 0) d.hold = Math.max(d.hold, 2.2); d.hold = Math.max(0, d.hold - c.dt); const want = d.hold > 0 ? 1 : 0; f.bend += (want - f.bend) * Math.min(1, c.dt * (want ? 9 : .55)); return true;
  },
});
registerSpecies({ id: 'tubeworm', name: 'Giant tube worms', latin: 'Riftia pachyptila', group: 'On the rocks and sand', cm: 150, water: 'salt', temp: [2, 30], diet: 'both', temper: 'calm', speed: 0, zone: [0, 0], shape: 'side', mood: 'tuck', most: 24, model: async () => tubeworm(), ...rooted('tubeworm', -LOW - .01) });

// ---------- Pompeii worm: lives in a paper tube on the hot chimney wall ----------
function pompeii(): Model {
  const b = new Bag(), paper = col('#d8cdb2'), rust = col('#94795a'), skin = col('#e2857a'), fleece = col('#b9bcbc'), gill = col('#c01a18'), o = new THREE.Vector3();
  for (let i = 0; i < 6; i++) { // its own tube, and the empty ones of its neighbours
    const a = i * 2.2, r = i ? .15 + .07 * rand(i) : 0, B = new THREE.Vector3(Math.cos(a) * r, -.10, Math.sin(a) * r), d = new THREE.Vector3((i ? .14 : .08) * Math.cos(a), 1, .14 * Math.sin(a)).normalize(), h = i ? .20 + .18 * rand(i + 4) : .34; b.grid(4, 10, (u, v) => { const f = v * 6.28318, w = (.074 + .020 * u) * (1 + .12 * Math.sin(f * 3 + i) * u) ; o.copy(B).addScaledVector(d, u * h); o.x += Math.cos(f) * w; o.z += Math.sin(f) * w; b.add(o, blend(rust, paper, u), [0, u, rand(i), 0]); });
  }
  const top = new THREE.Vector3(.02, .20, 0), dir = new THREE.Vector3(.20, 1, .10).normalize(), c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .0, 0), top, new THREE.Vector3(.08, .42, .05), new THREE.Vector3(.20, .60, .12)]), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3();
  b.grid(18, 9, (u, v) => { c.getPoint(u, p); c.getTangent(u, t).normalize(); t1.set(0, 0, 1).cross(t).normalize(); t2.copy(t).cross(t1); const f = v * 6.28318, back = Math.max(0, Math.cos(f - .6)), w = .050 * (1 + .07 * Math.sin(u * 75)) * (u > .94 ? Math.sqrt(Math.max(.02, 1 - ((u - .94) / .06) ** 2)) : 1); o.copy(p).addScaledVector(t1, -Math.cos(f) * w).addScaledVector(t2, Math.sin(f) * w); b.add(o, blend(skin, fleece, back * .7), [1, u, .2, 0], top, dir); });
  for (let i = 0; i < 60; i++) { const u = .30 + .58 * rand(i), f = .6 + (rand(i + 200) - .5) * 2.4, L = .055 + .05 * rand(i + 300); c.getPoint(u, p); c.getTangent(u, t).normalize(); t1.set(0, 0, 1).cross(t).normalize(); t2.copy(t).cross(t1); const n = t1.clone().multiplyScalar(-Math.cos(f)).addScaledVector(t2, Math.sin(f)), side = n.clone().cross(t); b.grid(2, 1, (x, y) => { o.copy(p).addScaledVector(n, .044 + x * L * .8).addScaledVector(t, -x * x * L * .9).addScaledVector(side, (y - .5) * .012 * (1 - x * .8)); b.add(o, blend(fleece, [.85, .86, .84], x), [2, x, .2, 0], top, dir); }); } // the bacteria it wears like a fleece
  for (let i = 0; i < 4; i++) { c.getPoint(.93, p); const a = i * 1.57 + .4, d = new THREE.Vector3(.5 + .5 * Math.cos(a), .75, .3 + .7 * Math.sin(a)).normalize(); for (let j = 0; j < 14; j++) { const u = j / 13; for (const s of [-1, 1]) b.grid(2, 1, (x, y) => { o.copy(p).addScaledVector(d, .02 + u * .15); o.x += s * x * .040 * (1 - u * .6) * Math.sin(a + .6); o.z += s * x * .040 * (1 - u * .6) * Math.cos(a + .6); o.y += x * .018 + (y - .5) * .010; b.add(o, gill, [2, x, .2, 0], top, dir); }); } }
  return sessile(b.done([0, -.20, 0]), 'alvinella', .42, -.2, 0, `{ float f = n3(vOP*30.), g = n3(vOP*60.); bh = (f*.7+g*.3)*.008; diffuseColor.rgb *= vTint*(.70+.4*f+.2*g); }`, '', .75);
}
registerSpecies({ id: 'pompeiiworm', name: 'Pompeii worm', latin: 'Alvinella pompejana', group: 'On the rocks and sand', cm: 13, water: 'salt', temp: [2, 80], diet: 'both', temper: 'calm', speed: 0, zone: [0, 0], shape: 'side', mood: 'tuck', most: 40, model: async () => pompeii(), ...rooted('pompeiiworm', .22) });

// ---------- Vent crab ----------
const GAIT: Gait = { sideways: true, walk: .5, run: 2.2, stride: .10, rest: [2, 9], fright: 'run', waves: true };
const bone = new THREE.Color('#cfc8b6'), ivory = new THREE.Color('#e6e1d4'), grey = new THREE.Color('#a79f8c'), dark = new THREE.Color('#3a2a20');
const ventcrab = () => crab({ rough: .48, coat: .35, mottle: .16, shell: (p, up) => bone.clone().lerp(ivory, S(up, 0, .8)).lerp(grey, S(-up, .1, .8) * .5 + .18 * Math.abs(Math.sin(p.x * 31) * Math.sin(p.z * 27))), claw: (_p, t) => ivory.clone().lerp(dark, t * .85), leg: (_p, t) => bone.clone().lerp(ivory, .5 + .5 * Math.sin(t * 24)).lerp(grey, S(t, .85, 1) * .7) });
registerSpecies({ id: 'ventcrab', name: 'Vent crab', latin: 'Bythograea thermydron', group: 'Crabs, shrimp and lobsters', cm: 13, water: 'salt', temp: [2, 25], diet: 'both', temper: 'nippy', speed: GAIT.walk, zone: [0, 0], shape: 'side', wave: .571, mood: 'flare', most: 30, model: ventcrab, spawn: settle(GAIT), move: crawl(GAIT) });

// ---------- Vent eelpout: curls into a ring when touched ----------
const row = (t: [number, number][]) => (x: number) => { let i = 0; while (i < t.length - 2 && t[i + 1][0] < x) i++; const [a, p] = t[i], [b, q] = t[i + 1], k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return lerp(p, q, k * k * (3 - 2 * k)); };
const high = row([[0, .012], [.02, .030], [.07, .046], [.14, .055], [.25, .058], [.4, .052], [.7, .032], [.92, .012], [1, .003]]), wide = row([[0, .014], [.02, .034], [.06, .046], [.12, .046], [.2, .040], [.4, .032], [.7, .018], [1, .002]]);
const CURL = /* glsl */`vTint = aTint; vOP = position; vLen = length(instanceMatrix[0].xyz); vK = aK; { float s = .5 - position.x, k = aSwim.w*5.2; float w = aSwim.y*(.15+.85*s)*2.7*sin(7.5*s - aSwim.x) + aSwim.z*(s-.3)*(s-.3)*.8; float th = k*s; vec2 c = k > .01 ? vec2(.5 - sin(th)/k*1. , (1.-cos(th))/k) : vec2(position.x, 0.); vec2 n = vec2(sin(th), cos(th)); float z = transformed.z + w*(1.-aSwim.w); if(aK.x > .5 && aK.x < 1.5) z += .010*aK.y*sin(position.x*60. + uTime*4. + aSwim.x); if(aK.x > 2.5) z += aK.w*aK.y*(.030 + .022*sin(uTime*2.2 + aSwim.x*.7)); transformed.xz = c + n*z; }`;
function eelpout(): Model {
  const b = new Bag(), o = new THREE.Vector3(), pink = col('#dcb9ac'), pale = col('#efe0d4'), lip = col('#c98f86'), fin = col('#e8cfc4');
  b.grid(70, 16, (u, v) => { const x = u * u * .35 + u * .65, f = v * 6.28318, s = Math.sin(f), c = Math.cos(f), mouth = Math.exp(-(((x - .012) / .035) ** 2)) * Math.exp(-(((s + .42) / .16) ** 2)); o.set(.5 - x, s * high(x) * (s < 0 ? 1.05 : 1) - (x < .1 ? .008 * (1 - x / .1) : 0), Math.sign(c) * Math.abs(c) ** .85 * wide(x) * (1 - .30 * mouth)); b.add(o, blend(blend(pink, pale, S(-s, -.1, .9)), lip, Math.min(1, mouth * 1.4)), [0, x, 0, 0]); });
  for (const [a, up, h] of [[.17, 1, .030], [.42, -1, .024]] as const) b.grid(70, 2, (u, v) => { const x = lerp(a, 1, u); o.set(.5 - x - v * .012, up * (high(x) * .93 + v * h * Math.min(1, u * 8) * (1 - .3 * u)), 0); b.add(o, blend(pink, fin, v), [1, v, u, 0]); });
  for (const s of [1, -1]) { b.grid(8, 7, (u, v) => { const a = (v - .5) * 1.9; o.set(.5 - .165 - Math.cos(a) * u * .072, -.018 + Math.sin(a) * u * .052, s * (.040 + u * .012)); b.add(o, blend(pink, fin, u), [3, u, v, s]); });
    b.grid(7, 10, (u, v) => { const a = u * Math.PI, f = v * 6.28318, r = .0085; o.set(.5 - .062 + Math.cos(f) * Math.sin(a) * r, .024 + Math.sin(f) * Math.sin(a) * r, s * (.030 + Math.cos(a) * r * .8)); b.add(o, a < 1.05 ? [.012, .013, .02] : col('#6f7f8c'), [2, u, v, 0]); }); }
  const vertexHead = `${HEAD} attribute vec4 aK; varying vec4 vK;`;
  return { geometry: b.done(), material: patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, clearcoat: .35, clearcoatRoughness: .35, side: THREE.DoubleSide, envMapIntensity: .6, transparent: false, alphaToCoverage: true }), { key: 'eelpout', vertexHead, vertex: CURL, normalVertex: '{ float th = aSwim.w*5.2*(.5 - position.x); objectNormal.xz = objectNormal.x*vec2(cos(th), -sin(th)) + objectNormal.z*vec2(sin(th), cos(th)); }', fragmentHead: `varying vec3 vTint, vOP; varying float vLen; varying vec4 vK; ${NOISE} float bh;`, color: `{ float a = n3(vOP*42.), c = n3(vOP*150.), d = n3(vOP*vec3(16.,30.,30.)+4.); bh = a*.4 + c*.6; if(vK.x < 1.5 || vK.x > 2.5) diffuseColor.rgb *= vTint*(.74+.34*a+.16*c)*mix(vec3(1.), vec3(.86,.70,.68), smoothstep(.5,.75,d)); if((vK.x > .5 && vK.x < 1.5) || vK.x > 2.5){ float ray = .5+.5*sin(vK.z*(vK.x > 2. ? 70. : 420.)); diffuseColor.rgb *= .75+.4*ray; diffuseColor.a = mix(.95, .45 + .4*ray, vK.y); } if(vK.x < .5) diffuseColor.rgb *= 1. - .55*smoothstep(.0035,.0,abs(vOP.x - .355 - vOP.y*.25 + abs(vOP.y)*.25))*smoothstep(.045,.02,abs(vOP.y+.012)); }`, normal: 'normal = bump(normal, -vViewPosition, bh*.005*vLen, 1.);', emissive: '' }), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'eelpoutd', vertexHead, vertex: CURL, fragmentHead: 'varying vec4 vK;' }) };
}
registerSpecies({ id: 'eelpout', name: 'Vent eelpout', latin: 'Thermarces cerberus', group: 'Unusual fish', cm: 45, water: 'salt', temp: [2, 14], diet: 'meat', temper: 'calm', speed: .16, zone: [.04, .20], shape: 'side', wave: .7, mood: 'tuck', most: 12, model: async () => eelpout() });
