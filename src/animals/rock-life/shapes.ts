import * as THREE from 'three';
import { type Model, NOISE, patch, scanGeometry, texture } from '../../engine/index.ts';

type V3 = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = v3(0, 1, 0), clamp = THREE.MathUtils.clamp, mixN = THREE.MathUtils.lerp, S = THREE.MathUtils.smoothstep;
const rand = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/** How a vertex moves: 0 stays, 1 tentacle or spine, 2 body wall, 3 plume, 4 soft foot of a snail, 5 mantle, 6 and 7 the two shell halves. */
const FIX = 0, ARM = 1, WALL = 2, PLUME = 3, FOOT = 4, MANTLE = 5, VALVE = 6;

/** Collects parts into one geometry. aK: along the part, across it, a random phase, how it moves. aB: the point it grows from. */
class Build {
  P: number[] = []; N: number[] = []; U: number[] = []; C: number[] = []; K: number[] = []; B: number[] = []; I: number[] = [];
  get n() { return this.P.length / 3; }
  v(p: V3, c: THREE.Color, k: [number, number, number, number], b: V3 = p, u = 0, w = 0) { this.P.push(p.x, p.y, p.z); this.N.push(0, 1, 0); this.U.push(u, w); this.C.push(c.r, c.g, c.b); this.K.push(...k); this.B.push(b.x, b.y, b.z); }
  grid(b: number, rows: number, cols: number, flip = false) { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = b + i * cols + j, d = a + cols; flip ? this.I.push(a, d, a + 1, a + 1, d, d + 1) : this.I.push(a, a + 1, d, a + 1, d + 1, d); } }
  /** A tapering tube along a path. */
  tube(path: V3[], r: (k: number) => number, color: (k: number, a: number) => THREE.Color, move: number, phase: number, sides = 6, base = path[0], squash = 1) {
    const b0 = this.n, t = v3(), a = v3(), b = v3(); let up = Math.abs(path[path.length - 1].clone().sub(path[0]).normalize().y) > .9 ? v3(1, 0, 0) : Y.clone();
    path.forEach((p, i) => { const k = i / (path.length - 1); t.copy(path[Math.min(path.length - 1, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize(); a.crossVectors(up, t).normalize(); b.crossVectors(t, a); up = b.clone();
      for (let j = 0; j <= sides; j++) { const h = j / sides * Math.PI * 2; this.v(p.clone().addScaledVector(a, Math.cos(h) * r(k)).addScaledVector(b, Math.sin(h) * r(k) * squash), color(k, h), [k, h, phase, move], base, k, j / sides); } }); this.grid(b0, path.length, sides + 1);
  }
  scan(g: THREE.BufferGeometry, m: THREE.Matrix4, move: number, flip = false) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), i = g.index!, b0 = this.n, q = v3(), w = v3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let j = 0; j < p.count; j++) { q.fromBufferAttribute(p, j).applyMatrix4(m); w.fromBufferAttribute(n, j).applyMatrix3(nm).normalize(); this.v(q, WHITE, [1, 0, 0, move], q, u.getX(j), u.getY(j)); this.N.splice(-3, 3, w.x, w.y, w.z); }
    for (let j = 0; j < i.count; j += 3) flip ? this.I.push(b0 + i.getX(j), b0 + i.getX(j + 2), b0 + i.getX(j + 1)) : this.I.push(b0 + i.getX(j), b0 + i.getX(j + 1), b0 + i.getX(j + 2));
  }
  /** Finishes. Vertices from `from` on get smooth normals, joined wherever positions meet. */
  done(from = 0, to = this.n) {
    const g = new THREE.BufferGeometry(), f = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); const P = this.P, sum = new Map<string, V3>(), key = (i: number) => `${Math.round(P[i * 3] * 4e3)},${Math.round(P[i * 3 + 1] * 4e3)},${Math.round(P[i * 3 + 2] * 4e3)}`, a = v3(), b = v3(), c = v3();
    for (let t = 0; t < this.I.length; t += 3) { const q = [this.I[t], this.I[t + 1], this.I[t + 2]]; if (q[0] < from || q[0] >= to) continue; a.fromArray(P, q[0] * 3); b.fromArray(P, q[1] * 3).sub(a); c.fromArray(P, q[2] * 3).sub(a); b.cross(c); for (const i of q) { const k = key(i); const s = sum.get(k); s ? s.add(b) : sum.set(k, b.clone()); } }
    for (let i = from; i < to; i++) { const s = sum.get(key(i)); if (s && s.lengthSq() > 0) { a.copy(s).normalize(); this.N.splice(i * 3, 3, a.x, a.y, a.z); } }
    f('position', P, 3); f('normal', this.N, 3); f('uv', this.U, 2); f('color', this.C, 3); f('aK', this.K, 4); f('aB', this.B, 3); g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}
const WHITE = new THREE.Color(1, 1, 1), col = (c: string) => new THREE.Color(c), blend = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp(k, 0, 1));

// ---------- Movement on the graphics card ----------
const HEAD = `attribute vec4 aK; attribute vec3 aB; attribute vec4 aSwim; attribute vec3 aTint; varying vec4 vK; varying vec3 vOP, vTint; varying vec2 vQ; varying float vPoke; uniform float uFlex;`;
const INTRO = `vK = aK; vOP = position; vTint = aTint; vQ = uv; vPoke = aSwim.w; float ph = aSwim.x, wk = aSwim.w;`;
/** Arms lift, bend and follow the curve of the rock. */
const STAR = `${INTRO} { float r = length(transformed.xz), th = atan(transformed.z, transformed.x); float rr = r*r;
  float a = uFlex*rr*(.55*sin(ph*.31+th*2.)+.35*sin(ph*.23-th*3.+2.)); float c = cos(a), s = sin(a); transformed.xz = mat2(c, s, -s, c)*transformed.xz;
  transformed.y += rr*(aSwim.z + uFlex*.16*(sin(ph*.4+th*2.+1.)+.6*sin(ph*.27+th*3.)) + wk*(.1+.5*min(uFlex,1.2))); transformed.xz *= 1. - wk*r*.3*min(uFlex,1.); }`;
const SOFT = `${INTRO} { int m = int(aK.w+.5); vec3 b = aB, d = transformed - b; float k = aK.x, q = aK.z*6.283; float L = length(d);
  if(m == 1){ vec3 side = normalize(vec3(sin(q*3.), cos(q*5.)*.4, cos(q*3.)));
    d += uFlex*k*k*L*(side*.22*sin(ph*1.1+q) + vec3(.34*sin(ph*.7+b.x*5.+b.z*3.), 0., .20*cos(ph*.6+b.z*5.)));
    d *= 1. - wk*uFlex*.72; b.xz *= 1. - wk*uFlex*.45; if(uFlex < .5) d += side*L*k*(.10*sin(ph*1.3+q*2.) + wk*.22*sin(ph*9.+q)); transformed = b + d; }
  else if(m == 2){ transformed.yz *= 1. + .05*sin(transformed.x*13. - ph*1.6) + wk*.22; transformed.x *= 1. - wk*.22 + .02*sin(ph*.8); }
  else if(m == 3){ d.x += .05*k*sin(ph*.8+q)*uFlex; d.z += .04*k*cos(ph*.7+q); d *= 1. - .96*smoothstep(0.,.55,wk); transformed = b + d; }
  else if(m == 4){ transformed = mix(transformed, vec3(transformed.x*.45-.05, .10, transformed.z*.45), smoothstep(0.,.6,wk)); transformed.y += .012*sin(position.x*26.-ph*3.)*step(.5,aK.x)*(1.-wk); }
  else if(m == 5){ float s = 1. - .75*smoothstep(0.,.5,wk); transformed.z *= s; transformed.y *= 1.-(1.-s)*.32; transformed.y += .008*sin(ph*1.2+transformed.x*20.); }
  else if(m >= 6){ float a = (m == 6 ? -1. : 1.)*(.27*smoothstep(0.,.5,wk) + .012*sin(ph*.5)); float c = cos(a), s = sin(a); transformed.yz = vec2(c*transformed.y - s*transformed.z, s*transformed.y + c*transformed.z); } }`;
const FHEAD = `varying vec4 vK; varying vec3 vOP, vTint; varying vec2 vQ; varying float vPoke; ${NOISE} float hh;
  float far(float f){ return 1.-smoothstep(.12,.45,length(fwidth(vOP))*f); } float rnd1(){ return fract(vTint.g*173.3); }`;

function finish(id: string, m: THREE.MeshStandardMaterial, vertex: string, flex: number, o: { color: string; normal?: string; emissive?: string; discard?: string; uniforms?: Record<string, THREE.IUniform> }) {
  const u = { uFlex: { value: flex }, ...o.uniforms };
  patch(m, { key: 'rl-' + id, uniforms: u, vertexHead: HEAD, vertex, fragmentHead: FHEAD + Object.entries(o.uniforms ?? {}).map(([k, v]) => `uniform ${v.value instanceof THREE.Color ? 'vec3' : 'float'} ${k};`).join(''), color: o.color, normal: o.normal, emissive: o.emissive ?? 'totalEmissiveRadiance += diffuseColor.rgb*(uShallow*.10 + uGlow*.35);' });
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), { key: 'rld-' + (vertex === STAR ? 'star' : 'soft') + (o.discard ? id : ''), uniforms: u, vertexHead: HEAD, vertex, fragmentHead: o.discard ? FHEAD : undefined, color: o.discard }); return { material: m, depth };
}

// ---------- Sea stars ----------
export interface StarShape { arms: number; /** half width of an arm at its root, against its length */ wide: number; /** 0 keeps the width, 1 comes to a point */ taper: number; high: number; /** extra height in the middle */ dome?: number; flex: number; look: keyof typeof SKIN; feet?: string }
const SKIN = {
  blue: `float m = n3(p*9.)*.6+n3(p*31.)*.4; vec3 c = mix(vec3(.012,.055,.34), vec3(.05,.22,.72), smoothstep(.25,.75,m)); c = mix(c, vec3(.16,.40,.86), .35*smoothstep(.7,1.,abs(vK.y))); float dots = 1.-smoothstep(.10,.32,mix(.27,cell(p*34.),far(34.))); c *= 1.-.28*dots; hh = dots*.5+n3(p*90.)*.35;`,
  bat: `float m = n3(p*5.+rnd1()*20.)*.6+n3(p*17.)*.4; vec3 a = mix(vec3(.62,.11,.03), vec3(.42,.06,.16), step(.62,rnd1())); vec3 c = mix(a*.55, a*1.35, smoothstep(.3,.7,m)); c = mix(c, vec3(.75,.50,.30), smoothstep(.60,.72,n3(p*7.+9.)*.7+n3(p*23.)*.3)*.7); float g = 1.-smoothstep(.12,.45,mix(.27,cell(p*46.),far(46.))); c *= .72+.5*g; hh = g*.9;`,
  ochre: `vec3 a = rnd1() < .55 ? vec3(.17,.035,.20) : rnd1() < .85 ? vec3(.62,.17,.02) : vec3(.20,.07,.04); float m = n3(p*8.)*.6+n3(p*27.)*.4; vec3 c = a*(.5+m); float net = smoothstep(.085,.02,abs(n3(p*15.)-.5)); float mid = smoothstep(.16,.05,abs(vK.y))*step(.1,vK.x); float bead = 1.-smoothstep(.16,.40,mix(.27,cell(p*44.),far(44.))); float w = clamp(max(net,mid)*1.2,0.,1.)*bead + far(44.)*bead*.20*step(.6,n3(p*31.)); c = mix(c, vec3(.86,.80,.72), clamp(w,0.,1.)*.92); hh = bead*(.35+w)+m*.3;`,
  sun: `vec3 a = rnd1() < .5 ? vec3(.46,.12,.035) : vec3(.27,.07,.20); float m = n3(p*9.)*.6+n3(p*33.)*.4; vec3 c = mix(a*.6, a*1.6, m); float tuft = 1.-smoothstep(.10,.42,mix(.27,cell(p*42.),far(42.))); c = mix(c, vec3(.72,.42,.36), tuft*.55); c = mix(c, vec3(.80,.62,.50), smoothstep(.72,1.,abs(vK.y))*.45); hh = tuft+n3(p*85.)*.4;`,
  cushion: `float m = n3(p*4.+rnd1()*9.)*.55+n3(p*13.)*.45; vec3 c = mix(vec3(.24,.13,.05), vec3(.58,.36,.12), smoothstep(.3,.65,m)); c = mix(c, vec3(.20,.24,.10), smoothstep(.55,.75,n3(p*6.+30.))*.7); float g = 1.-smoothstep(.10,.34,cell(p*17.)); float f = 1.-smoothstep(.1,.4,mix(.27,cell(p*52.),far(52.))); c = mix(c, vec3(.85,.52,.20), g*.75); c *= .75+.4*f; hh = g*1.1+f*.4;`,
};
/** A closed star, arm by arm: each arm is a strip that is cut off where it meets its neighbour. Underneath it carries rows of tube feet. */
function starGeometry(o: StarShape) {
  const b = new Build(), R = .5, ns = o.arms > 9 ? 15 : 26, nt = o.arms > 9 ? 7 : 13, tn = Math.tan(Math.PI / o.arms), tip = (s: number) => s > .8 ? Math.max(0, 1 - ((s - .8) / .2) ** 2) ** .6 : 1;
  let joint = 0; for (let s = 0; s < 1; s += .01) if (o.wide * (1 - o.taper * s) * tip(s) > s * tn) joint = s;
  for (let i = 0; i < o.arms; i++) {
    const j = o.arms > 9 ? .86 + rand(i, 3) * .14 : .94 + rand(i, 3) * .08, h = (i + (rand(i, 1) - .5) * .10) / o.arms * Math.PI * 2, a0 = i / o.arms * Math.PI * 2;
    const at = (s: number, t: number, top: boolean) => { const w = o.wide * R * (1 - o.taper * s) * tip(s), lim = s * R * tn, hw = Math.min(w, lim), q = w > 1e-5 ? hw * t / w : 0, H = (o.high * (1 - .62 * s) + (o.dome ?? 0) * Math.max(0, 1 - s * s) ** 1.5) * tip(s), e = S(s, joint + .02, 1), an = a0 + (h - a0) * e, L = s * R * (1 + (j - 1) * e);
      const y = top ? H * Math.max(0, 1 - q * q) ** .55 : H * (.10 + .34 * Math.exp(-((q / .16) ** 2)) * S(s, .02, .12)) * (1 - Math.abs(q) ** 6) * .8;
      const x = L, z = hw * t; return { p: v3(x * Math.cos(an) - z * Math.sin(an), y, x * Math.sin(an) + z * Math.cos(an)), q }; };
    for (const top of [true, false]) { const b0 = b.n; for (let s = 0; s < ns; s++) for (let t = 0; t < nt; t++) { const sv = (s / (ns - 1)) ** 1.1, c = at(sv, t / (nt - 1) * 2 - 1, top); b.v(c.p, WHITE, [sv, c.q, i, top ? 1 : 0], c.p); } b.grid(b0, ns, nt, !top); }
    const foot = col(o.feet ?? '#e8d3a8'), nf = o.arms > 9 ? 4 : 16; for (let f = 0; f < nf; f++) for (const side of [-1, 1]) { const s = .13 + f / nf * .82, w = o.wide * R * (1 - o.taper * s), t = clamp(.2 * side * Math.min(1, w / (s * R * tn)), -.4, .4), p = at(s, t, false).p, l = .030 + rand(f + i * 31, side) * .014, d = v3(rand(f, i) - .5, -1.6, rand(i, f) - .5).normalize(); b.tube([p.clone().setY(p.y + .006), p.clone().addScaledVector(d, l * .85), p.clone().addScaledVector(d, l)], k => k < .3 ? .0075 : k < .8 ? .006 : .0105, () => foot, FIX, 2, 4); for (let z = b.K.length - 15 * 4; z < b.K.length; z += 4) b.K[z + 3] = 2; }
  } return b.done();
}
export async function star(id: string, o: StarShape): Promise<Model> {
  const g = starGeometry(o); return { geometry: g, ...finish(id, new THREE.MeshPhysicalMaterial({ roughness: .62, vertexColors: true, side: THREE.DoubleSide, clearcoat: .25, clearcoatRoughness: .45, envMapIntensity: .5 }), STAR, o.flex, {
    color: `{ vec3 p = vOP; if(vK.w > 1.5){ diffuseColor.rgb = vColor.rgb*(.75+.4*n3(p*60.)); hh = 0.; } else if(vK.w > .5){ ${SKIN[o.look]} diffuseColor.rgb = c*vTint; }
      else { ${SKIN[o.look]} vec3 pale = mix(vec3(.72,.52,.34), c*1.6+.12, .38); float gr = exp(-pow(vK.y/.15,2.))*smoothstep(.02,.1,vK.x); float bar = mix(.5,.5+.5*sin(vK.x*110.),far(60.)); diffuseColor.rgb = mix(pale*(.75+.35*n3(p*40.)), pale*.42, gr)*(1.-.16*bar*smoothstep(.10,.2,abs(vK.y))*smoothstep(.42,.3,abs(vK.y))); hh = bar*.3+n3(p*70.)*.5; } }`,
    normal: 'normal = bump(normal, -vViewPosition, hh*.020*far(50.), 1.0);' }) };
}

// ---------- Museum scans, given back their living colours ----------
interface Living { lo: string; hi: string; from: number; to: number; /** how much of the scan's own hue stays */ keep: number; rough: number; wet?: number }
async function scanned(id: string, g: THREE.BufferGeometry, tex: string, vertex: string, flex: number, l: Living, extra = ''): Promise<Model> {
  const [map, normalMap] = await Promise.all([texture(`packs/rock-life/${tex}.webp`), texture(`packs/rock-life/${tex}_n.webp`, { srgb: false })]);
  return { geometry: g, ...finish(id, new THREE.MeshPhysicalMaterial({ map, normalMap, vertexColors: true, roughness: l.rough, side: THREE.DoubleSide, clearcoat: l.wet ?? .2, clearcoatRoughness: .35, envMapIntensity: .55 }), vertex, flex, {
    uniforms: { uLo: { value: col(l.lo) }, uHi: { value: col(l.hi) }, uA: { value: l.from }, uZ: { value: l.to }, uKeep: { value: l.keep } },
    color: `if(vK.w > 3.5 && vK.w < 4.5){ vec3 c = vColor.rgb*(.7+.5*n3(vOP*46.)); c = mix(c, c*.3, smoothstep(.56,.68,n3(vOP*30.+7.))*.7); diffuseColor.rgb = c; hh = n3(vOP*70.); } else if(vK.w < 4.5 || vK.w > 5.5) { vec3 o = diffuseColor.rgb/max(vColor.rgb, vec3(.01)); float l = dot(o, vec3(.35,.5,.15)); vec3 c = mix(uLo, uHi, smoothstep(uA, uZ, sqrt(l))); c = mix(c, c*o/max(l,.02), uKeep); diffuseColor.rgb = c*vTint; hh = 0.; } ${extra}`,
    normal: 'if(vK.w > 3.5 && vK.w < 5.5) normal = bump(normalize(vNormal)*(gl_FrontFacing?1.:-1.), -vViewPosition, hh*far(60.)*.02, 1.0);',
    emissive: 'totalEmissiveRadiance += diffuseColor.rgb*(uShallow*(vK.w > 4.5 && vK.w < 5.5 ? .28 : .10) + uGlow*(vK.w > 4.5 && vK.w < 5.5 ? 1.6 : .2));' }) };
}
const geo = (n: string) => scanGeometry('../packs/rock-life/' + n);
export async function scanStar(id: string, flex: number, l: Living) { const b = new Build(); b.scan(await geo(id), new THREE.Matrix4(), 0); return scanned(id, b.done(0, 0), id, STAR, flex, l); }

/** A creeping foot, two eye stalks and a siphon, so the shell has somebody at home. */
function snailBody(b: Build, len: number, wide: number, c: THREE.Color, x = 0) {
  const b0 = b.n, n = 16, m = 11; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = i / (n - 1), t = j / (m - 1) * 2 - 1, w = Math.sin(Math.PI * clamp(u * .96 + .02, 0, 1)) ** .5 * wide * (1 + .25 * u) * .5; const p = v3(x + (u - .5) * len, (1 - t * t) * .075 * Math.sin(Math.PI * clamp(u, .06, .97)) + .004, t * w * (1 + .05 * Math.sin(u * 50))); b.v(p, blend(c, col('#efe2c8'), Math.abs(t) ** 5 * .7), [1, 0, 0, FOOT], p); } b.grid(b0, n, m, true);
  const f = x + len * .46; for (const s of [-1, 1]) b.tube([0, .4, .8, 1].map(k => v3(f + k * .10, .035 + k * .035 + k * k * .02, s * (.025 + k * .05))), k => .010 * (1 - k * .55), k => k > .9 ? col('#111') : c, FOOT, 0, 5);
  b.tube([0, .3, .6, 1].map(k => v3(f - .04 + k * .15, .07 + k * .10, .01)), k => .018 + .006 * k, k => blend(c, col('#3a2413'), Math.sin(k * 14) * .5 + .3), FOOT, 0, 7);
}
export async function snail(id: string, l: Living, skin: string, body = .9): Promise<Model> {
  const b = new Build(), g = await geo(id); b.scan(g, new THREE.Matrix4().makeTranslation(0, .035, 0), 0); const n = b.n; snailBody(b, body, .3, col(skin), .04); return scanned(id, b.done(n), id, SOFT, 0, l);
}

/** Two halves of a scanned shell with a living mantle spread between them. */
export async function clam(): Promise<Model> {
  const g = await geo('clam'), b = new Build(), open = .40, p = g.getAttribute('position'); let inner = 1e9; for (let i = 0; i < p.count; i++) inner = Math.min(inner, p.getZ(i));
  const A = new THREE.Matrix4().makeRotationX(open).multiply(new THREE.Matrix4().makeTranslation(0, 0, -inner - .02)), Bm = new THREE.Matrix4().makeScale(1, 1, -1).multiply(A);
  b.scan(g, A, VALVE); b.scan(g, Bm, VALVE + 1, true);
  const N = 72, M = 17, top: V3[] = [], q = v3(); for (let i = 0; i < N; i++) { const x = (i / (N - 1) - .5) * .74; let best = v3(x, -1, 0); for (let j = 0; j < p.count; j++) { q.fromBufferAttribute(p, j).applyMatrix4(A); if (Math.abs(q.x - x) < .014 && q.y > best.y) best = q.clone(); } top.push(best); }
  const sm = top.map((_, i) => { const r = v3(); let w = 0; for (let k = -4; k <= 4; k++) { const t = top[clamp(i + k, 0, N - 1)]; if (t.y < 0) continue; r.add(t); w++; } return r.multiplyScalar(1 / Math.max(1, w)); });
  const b0 = b.n; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u = i / (N - 1), t = j / (M - 1) * 2 - 1, e = sm[i], over = S(Math.abs(t), .72, 1), end = Math.sin(Math.PI * u) ** .35, fr = Math.sin(u * 58 + Math.sign(t)) * .016 * over; b.v(v3((u - .5) * .76, e.y * (.8 + .2 * end) + .045 + .03 * Math.cos(t * 1.4) * (1 - over) - over * .030 + fr, t * (Math.abs(e.z) + .055 * over) * (.12 + .88 * end)), WHITE, [u, t, 0, MANTLE]); } b.grid(b0, N, M, false);
  // the body closes the gap between the halves, from the mantle down to the hinge, and reaches just into the inside of each shell
  const inside = (x: number, y: number) => { let z = 9; for (const near of [.03, .06]) { for (let j = 0; j < p.count; j++) { q.fromBufferAttribute(p, j).applyMatrix4(A); if (Math.abs(Math.abs(q.x) - x) < near && Math.abs(q.y - y) < near) z = Math.min(z, Math.abs(q.z)); } if (z < 9) break; } return z < 9 ? z + .02 : .45 * y + .05; };
  const wide = Array.from({ length: 9 }, (_, i) => [mixN(.27, .20, i / 8), mixN(sm[4].y + .03, .03, i / 8)]).map(([x, y]) => [x, y, inside(x, y)]);
  for (const e of [0, 1]) { const b1 = b.n; for (let i = 0; i < 9; i++) for (let j = 0; j < M; j++) { const t = j / (M - 1) * 2 - 1, [x, y] = wide[i], z = (wide[Math.max(0, i - 1)][2] + wide[i][2] + wide[Math.min(8, i + 1)][2]) / 3; b.v(v3((e ? 1 : -1) * (x + .05 * (1 - t * t)), y, t * z), WHITE, [e ? .97 : .03, t * .6, 0, MANTLE]); } b.grid(b1, 9, M, !!e); }
  return scanned('giantclam', b.done(b0), 'clam', SOFT, 0, { lo: '#5e4a3c', hi: '#d9cdb8', from: .25, to: .95, keep: .25, rough: .7, wet: .05 },
    `else { float u = vK.x*30., t = vK.y; vec3 p = vec3(u, t*7., 2.+rnd1()*30.); float a = n3(p*.8)*.6+n3(p*2.3)*.4; vec3 base = rnd1() < .5 ? vec3(.02,.16,.42) : vec3(.05,.26,.20), hi = rnd1() < .5 ? vec3(.10,.72,.95) : vec3(.42,.80,.30); vec3 c = mix(base*.12, base*.9, smoothstep(.3,.7,a)); float sp = 1.-smoothstep(.16,.40,cell(p*vec3(1.1,1.5,1.))); c = mix(c, hi*.8, sp*.85*smoothstep(.15,.55,abs(t))); float ln = smoothstep(.10,.0,abs(n3(p*1.7+9.)-.5)); c = mix(c, hi*.5, ln*.35); c = mix(c, vec3(.02,.02,.05), smoothstep(.10,.03,abs(t))*smoothstep(.30,.34,vK.x)*smoothstep(.62,.58,vK.x)*.95); c = mix(c, hi*1.1, smoothstep(.9,.98,abs(t))*.6); diffuseColor.rgb = c; hh = sp*.8+a*.5; }`);
}

// ---------- Soft and spiny animals, built from parts ----------
async function soft(id: string, g: THREE.BufferGeometry, flex: number, o: { rough: number; wet?: number; mottle?: number; bump?: number; glow?: number; feather?: boolean }): Promise<Model> {
  const cut = o.feather ? `if(vK.w > 2.5 && vK.w < 3.5){ float a = abs(vK.y); float f = fwidth(vK.x*46.); float s = abs(fract(vK.x*46. - a*1.6)-.5)*2.; float gap = mix(smoothstep(.40,.55,s), .35, smoothstep(.35,.9,f)); if(a > .13 && gap*(.35+a) > .42) discard; }` : undefined;
  return { geometry: g, ...finish(id, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: o.rough, side: THREE.DoubleSide, clearcoat: o.wet ?? .3, clearcoatRoughness: .35, envMapIntensity: .6 }), SOFT, flex, { discard: cut,
    color: `${cut ?? ''} { float a = n3(vOP*13.)*.5+n3(vOP*41.)*.5; diffuseColor.rgb *= vTint*(1.+(a-.5)*${(o.mottle ?? .5).toFixed(2)}*2.); hh = n3(vOP*55.)*.6+n3(vOP*120.)*.4; }`,
    normal: `normal = bump(normal, -vViewPosition, hh*far(60.)*${(o.bump ?? .01).toFixed(4)}, 1.0);`, emissive: `totalEmissiveRadiance += diffuseColor.rgb*(uShallow*${(o.glow ?? .1).toFixed(2)} + uGlow*${((o.glow ?? .1) * 3).toFixed(2)});` }) };
}
const fib = (i: number, n: number) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return v3(Math.cos(a) * r, y, Math.sin(a) * r); };
function ball(b: Build, c: V3, r: V3, color: THREE.Color, move = FIX) { const b0 = b.n; for (let i = 0; i < 13; i++) for (let j = 0; j < 19; j++) { const t = i / 12 * Math.PI, a = j / 18 * Math.PI * 2; b.v(v3(c.x + Math.sin(t) * Math.cos(a) * r.x, c.y + Math.cos(t) * r.y, c.z + Math.sin(t) * Math.sin(a) * r.z), color, [0, 0, 0, move]); } b.grid(b0, 13, 19, false); }

export async function urchin(id: string, o: { spines: number; len: number; test: number; thick: number; body: string; base: string; tip: string }) {
  const b = new Build(), C = v3(0, o.test * .72, 0), base = col(o.base), tip = col(o.tip); ball(b, C, v3(o.test, o.test * .72, o.test), col(o.body));
  for (let i = 0; i < o.spines; i++) { const d = fib(i, o.spines); if (d.y < -.55) continue; const s = v3(d.x * o.test, d.y * o.test * .72, d.z * o.test).add(C), l = o.len * (.62 + rand(i) * .42) * (d.y < -.1 ? .5 : 1), e = d.clone().add(v3(rand(i, 2) - .5, (rand(i, 4) - .3) * .8, rand(i, 6) - .5).multiplyScalar(.28)).normalize(); if (e.y < 0) e.y *= .3; b.tube([s, s.clone().addScaledVector(e, l * .5), s.clone().addScaledVector(e, l)], k => o.thick * (1 - k * .93), k => blend(base, tip, k), ARM, rand(i, 9), 5); }
  return soft(id, b.done(), 0, { rough: .38, wet: .5, mottle: .4, bump: .006, glow: .06 });
}
export async function anemone(id: string, o: { n: number; len: number; thick: number; disc: number; tall: number; bulb: number; stem: string; body: string; tip: string; glow: number }) {
  const b = new Build(), stem = col(o.stem), body = col(o.body), tip = col(o.tip), H = o.tall, b0 = b.n;
  const prof: [number, number][] = [[.86, 0], [.74, .1], [.68, .4], [.74, .72], [.95, .92], [1, 1], [.92, 1.03], [.6, .99], [.3, .95], [.12, .97], [.05, .90]]; prof.forEach(([r, y], i) => { for (let j = 0; j <= 28; j++) { const a = j / 28 * Math.PI * 2, w = 1 + .05 * Math.sin(a * 3 + i * .3); b.v(v3(Math.cos(a) * r * o.disc * w, y * H, Math.sin(a) * r * o.disc * w), i < 5 ? blend(stem, body, i / 5) : blend(body, tip, (Math.sin(a * 24) * .5 + .5) * .25), [0, 0, 0, FIX]); } }); b.grid(b0, prof.length, 29, false);
  for (let i = 0; i < o.n; i++) { const f = Math.sqrt((i + .5) / o.n), r = mixN(.40, 1.0, f) * o.disc, a = i * 2.39996, s = v3(Math.cos(a) * r, H * (.97 + .03 * f), Math.sin(a) * r), out = .35 + f * 1.15, d = v3(Math.cos(a) * out, 1.15 - f * .75, Math.sin(a) * out).normalize(), l = o.len * (.72 + rand(i) * .4), path = []; const sg = o.bulb ? 12 : 6; for (let k = 0; k <= sg; k++) { const t = k / sg; path.push(s.clone().addScaledVector(d, l * t).add(v3((rand(i, 3) - .5) * l * t * t * .5, -.18 * l * t * t * f + .10 * l * t * t, (rand(i, 5) - .5) * l * t * t * .5))); }
    b.tube(path, k => o.thick * (k > .97 ? .4 : 1 - k * .42 + o.bulb * Math.exp(-(((k - .84) / .10) ** 2))), k => blend(body, tip, S(k, .5, 1)), ARM, rand(i, 7), o.bulb ? 9 : 6); }
  return soft(id, b.done(), 1, { rough: .42, wet: .45, mottle: .25, bump: .004, glow: o.glow });
}
export async function cucumber() {
  const b = new Build(), n = 44, m = 25, b0 = b.n, top = col('#3a2015'), low = col('#b8854f'), tip = col('#d98f3c'), rad = (u: number) => .115 * Math.sin(Math.PI * clamp(u * .95 + .025, 0, 1)) ** .42 * (1 + .05 * Math.sin(u * 40));
  const at = (u: number, a: number, k = 1) => v3((u - .5) * .92, .10 + Math.sin(a) * rad(u) * (Math.sin(a) < 0 ? .72 : 1) * k, Math.cos(a) * rad(u) * 1.12 * k);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = i / (n - 1), a = j / (m - 1) * Math.PI * 2, s = Math.sin(a); b.v(at(u, a), blend(low, top, S(s + (rand(i * 31 + j % (m - 1)) - .5) * .35, -.45, .15)), [u, 0, 0, WALL]); } b.grid(b0, n, m, true);
  for (let i = 0; i < 150; i++) { const u = .05 + rand(i) * .9, a = -.25 + rand(i, 1) * (Math.PI + .5), s = at(u, a, .96), e = at(u, a, 1.18 + rand(i, 2) * .22); b.tube([s, s.clone().lerp(e, .55), e], k => .012 * (1 - k * .82), k => blend(top, tip, k * 1.1), WALL, 0, 5); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, s = v3(.455, .085, 0), d = v3(.055, Math.sin(a) * .06 - .02, Math.cos(a) * .07); b.tube([s, s.clone().addScaledVector(d, .6), s.clone().add(d)], k => k > .8 ? .014 : .006, () => col('#c9a06a'), ARM, rand(i), 5); }
  return soft('seacucumber', b.done(), .4, { rough: .5, wet: .4, mottle: .7, bump: .012 });
}
export async function duster() {
  const b = new Build(), H = .46, stem = col('#8d7a5c'), dark = col('#6d1f2c'), pale = col('#f2dcc4'); b.tube([0, .25, .5, .75, 1].map(k => v3(.05 * Math.sin(k * 3), k * H, .03 * k)), k => .036 - k * .004, k => blend(stem, col('#5a4a38'), rand(Math.round(k * 9)) * .7), FIX, 0, 9); const base = v3(.05 * Math.sin(3), H - .02, .03);
  for (let i = 0; i < 64; i++) { const inner = i % 2, a = i / 64 * Math.PI * 2 + rand(i) * .05, L = (inner ? .40 : .50) * (.9 + rand(i, 1) * .16), dir = v3(Math.cos(a), 0, Math.sin(a)), side = v3(-Math.sin(a), 0, Math.cos(a)), b0 = b.n, nk = 12; for (let k = 0; k < nk; k++) { const t = k / (nk - 1), r = L * (t * (inner ? .55 : .8) + .15 * t * t), y = L * (.62 * t * (1.35 - t * .72)) * (inner ? 1.3 : .92), w = .040 * Math.sin(Math.PI * clamp(t * .86 + .12, 0, 1)) + .002, c = blend(pale, dark, Math.sin(t * 21) * .75 + .45); for (let j = 0; j < 3; j++) b.v(base.clone().addScaledVector(dir, r).add(v3(0, y + Math.abs(j - 1) * w * .4, 0)).addScaledVector(side, (j - 1) * w), c, [t, j - 1, rand(i, 2), PLUME], base); } b.grid(b0, nk, 3, false); }
  return soft('featherduster', b.done(), 1, { rough: .7, wet: .05, mottle: .2, bump: .001, glow: .28, feather: true });
}
/** A small black turban shell, wound turn by turn. */
export async function turban() {
  const b = new Build(), n = 110, m = 15, b0 = b.n, g = .19, turns = 3.6, ax = v3(-.32, .82, .10).normalize(), q = new THREE.Quaternion().setFromUnitVectors(Y, ax), dark = col('#241a2b'), worn = col('#a98f7c');
  for (let i = 0; i < n; i++) { const th = i / (n - 1) * turns * Math.PI * 2, s = Math.exp(g * (th - turns * Math.PI * 2)), R = .235 * s, r = .215 * s, y = .34 * (1 - s) * 1.12; for (let j = 0; j < m; j++) { const a = j / (m - 1) * Math.PI * 2, rib = 1 + .03 * Math.sin(th * 9 + a * 2), d = R + Math.cos(a) * r * rib, p = v3(Math.cos(th) * d, y + Math.sin(a) * r * .92 * rib, -Math.sin(th) * d).applyQuaternion(q).add(v3(-.03, .20, 0)); b.v(p, blend(dark, worn, S(1 - s, .45, .8) * .9 + (rand(i * 7 + j % (m - 1)) > .93 ? .3 : 0)), [0, 0, 0, FIX]); } } b.grid(b0, n, m, true); snailBody(b, .78, .30, col('#1f1b1d'), .06);
  return soft('turbansnail', b.done(), 0, { rough: .42, wet: .35, mottle: .5, bump: .010 });
}
