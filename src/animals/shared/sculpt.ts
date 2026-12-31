import * as THREE from 'three';
import { type Fish, NOISE, PIXELS, Shoal, WATER_GLSL, type World, patch, water } from '../../engine/index.ts';

/**
 * Soft, jointed animals. A species describes its skin once, attached to chains of bones, and then
 * poses the bones of every individual on each step. The bones travel to the GPU in one small texture.
 * In a bone's own frame +x runs along the chain, +y is up and +z is to the side. Lengths are in body lengths.
 */
export type RGB = [number, number, number]; export type V3 = [number, number, number];
export const rgb = (h: string): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mixc = (a: RGB, b: RGB, k: number): RGB => { k = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
/** Smooth curve through [position, value] pairs. */
export function curve(pts: [number, number][]) {
  const n = pts.length, m = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return i === 0 || i === n - 1 || (p[1] - a[1]) * (b[1] - p[1]) <= 0 ? 0 : (b[1] - a[1]) / (b[0] - a[0]); });
  return (x: number) => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (pts[i + 1][0] < x) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

const X = new THREE.Vector3(), Yv = new THREE.Vector3(), Z = new THREE.Vector3(), MT = new THREE.Matrix4();
/** The bones of one animal: position, scale and rotation. */
export class Bones {
  readonly n: number; readonly d: Float32Array; o = 0;
  constructor(n: number, d = new Float32Array(n * 8)) { this.n = n; this.d = d; }
  set(i: number, p: THREE.Vector3, q: THREE.Quaternion, s = 1) { const k = this.o + i * 8, d = this.d; d[k] = p.x; d[k + 1] = p.y; d[k + 2] = p.z; d[k + 3] = s; d[k + 4] = q.x; d[k + 5] = q.y; d[k + 6] = q.z; d[k + 7] = q.w; }
  pos(i: number, v = new THREE.Vector3()) { const k = this.o + i * 8; return v.set(this.d[k], this.d[k + 1], this.d[k + 2]); }
  rot(i: number, q = new THREE.Quaternion()) { const k = this.o + i * 8; return q.set(this.d[k + 4], this.d[k + 5], this.d[k + 6], this.d[k + 7]); }
  /** Lays bones along points. `up` is one direction carried along the chain, or one for each point. */
  chain(i0: number, pts: THREE.Vector3[], up: THREE.Vector3 | THREE.Vector3[], s: number | ((k: number) => number) = 1) {
    const n = pts.length; Yv.copy(Array.isArray(up) ? up[0] : up);
    for (let k = 0; k < n; k++) {
      X.copy(pts[Math.min(n - 1, k + 1)]).sub(pts[Math.max(0, k - 1)]); if (X.lengthSq() < 1e-12) X.set(1, 0, 0); X.normalize(); if (Array.isArray(up)) Yv.copy(up[k]);
      Yv.addScaledVector(X, -Yv.dot(X)); if (Yv.lengthSq() < 1e-6) Yv.set(-X.y, X.x, 0).addScaledVector(X, 0); Yv.normalize(); Z.crossVectors(X, Yv);
      BQ.setFromRotationMatrix(MT.makeBasis(X, Yv, Z)); this.set(i0 + k, pts[k], BQ, typeof s === 'number' ? s : s(k));
    }
  }
}
const BQ = new THREE.Quaternion();

export interface Vert { /** bone, may lie between two */ b: number; o: V3; c: RGB; /** pattern coordinates */ u?: number; v?: number; /** second bone, for skin stretched between chains */ b2?: number; w?: number }
export class Skin {
  private P: number[] = []; private O: number[] = []; private B: number[] = []; private U: number[] = []; private C: number[] = []; private I: number[] = []; readonly rest: Bones;
  private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private t = new THREE.Vector3();
  constructor(rest: Bones) { this.rest = rest; }
  vert(v: Vert, part: number) {
    const N = this.rest.n - 1; let a = Math.floor(clamp(v.b, 0, N)), b = Math.min(N, a + 1), w = clamp(v.b, 0, N) - a; if (v.b2 !== undefined) { b = v.b2; w = v.w ?? 0; }
    const at = (i: number) => { this.rest.pos(i, this.p); this.rest.rot(i, this.q); return new THREE.Vector3(...v.o).multiplyScalar(this.rest.d[i * 8 + 3]).applyQuaternion(this.q).add(this.p); };
    this.t.copy(at(a)).lerp(at(b), w); this.P.push(this.t.x, this.t.y, this.t.z); this.O.push(...v.o); this.B.push(a, b, w, part); this.U.push(v.u ?? 0, v.v ?? 0); this.C.push(...v.c); return this.P.length / 3 - 1;
  }
  grid(nu: number, nv: number, part: number, f: (u: number, v: number) => Vert) {
    const b0 = this.P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) this.vert(f(i / nu, j / nv), part);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b0 + i * (nv + 1) + j, b = a + nv + 1; this.I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  /** A tube along bones b0..b1. `r` gives half height and half width; angle 0 is to the side, a quarter turn is up. Ends are rounded shut. */
  tube(o: { b0: number; b1: number; rings: number; sides: number; part: number; r: (t: number, a: number) => [number, number]; y?: (t: number) => number; c: (t: number, a: number) => RGB; pow?: number; /** rounds the first end shut over this share of the length */ round?: number }) {
    this.grid(o.rings, o.sides, o.part, (t, v) => { const a = v * Math.PI * 2, e = o.round && t < o.round ? Math.sqrt(1 - (1 - t / o.round) ** 2) : 1, r = o.r(t, a), h = r[0] * e, w = r[1] * e, k = o.pow ?? 1, sg = (x: number) => Math.sign(x) * Math.abs(x) ** k; return { b: lerp(o.b0, o.b1, t), o: [0, (o.y?.(t) ?? 0) + sg(Math.sin(a)) * h, sg(Math.cos(a)) * w], c: o.c(t, a), u: t, v }; });
  }
  /** A ball fixed to one bone. For an eye, u and v run across the pupil. */
  ball(o: { b: number; at: V3; r: V3; part: number; c: RGB | ((d: V3) => RGB); seg?: number; axis?: V3; warp?: (d: V3) => number }) {
    const s = o.seg ?? 14, ax = new THREE.Vector3(...(o.axis ?? [0, 0, 1])).normalize(), up = new THREE.Vector3(0, 1, 0), sd = new THREE.Vector3().crossVectors(up, ax); if (sd.lengthSq() < 1e-4) sd.set(1, 0, 0); sd.normalize(); up.crossVectors(ax, sd);
    this.grid(s, s * 2, o.part, (u, v) => { const th = u * Math.PI, ph = v * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th); const d: V3 = [sd.x * x + up.x * y + ax.x * z, sd.y * x + up.y * y + ax.y * z, sd.z * x + up.z * y + ax.z * z], k = o.warp?.(d) ?? 1; return { b: o.b, o: [o.at[0] + d[0] * o.r[0] * k, o.at[1] + d[1] * o.r[1] * k, o.at[2] + d[2] * o.r[2] * k], c: typeof o.c === 'function' ? o.c(d) : o.c, u: x + (z < 0 ? 9 : 0), v: y }; });
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setIndex(this.I); g.computeVertexNormals();
    // weld the normals where a surface closes on itself, then turn them into each bone's frame
    const nm = g.getAttribute('normal') as THREE.BufferAttribute, by = new Map<string, number[]>(); for (let i = 0; i < nm.count; i++) { const k = `${this.B[i * 4 + 3]}|${Math.round(this.P[i * 3] * 2e4)}|${Math.round(this.P[i * 3 + 1] * 2e4)}|${Math.round(this.P[i * 3 + 2] * 2e4)}`; const l = by.get(k); l ? l.push(i) : by.set(k, [i]); }
    const v = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(); for (const l of by.values()) if (l.length > 1) { v.set(0, 0, 0); for (const i of l) v.add(t.fromBufferAttribute(nm, i)); if (v.lengthSq() < .02) continue; v.normalize(); for (const i of l) nm.setXYZ(i, v.x, v.y, v.z); }
    for (let i = 0; i < nm.count; i++) { this.rest.rot(this.B[i * 4], q).slerp(this.rest.rot(this.B[i * 4 + 1], q2), this.B[i * 4 + 2]).invert(); v.fromBufferAttribute(nm, i).applyQuaternion(q); nm.setXYZ(i, v.x, v.y, v.z); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aOff', new THREE.Float32BufferAttribute(this.O, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(this.B, 4)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.U, 2)); return g;
  }
}

export interface Look {
  /** GLSL. In `move`, change `o` (offset in the bone's frame). Known: part, vU, vR (rest position), vS (state), uTime. */ move?: string;
  /** In `color`: diffuseColor, part, vU, vR, vS; set `h` for the bump. */ color?: string; bump?: number; rough?: number; finish?: string; glow?: string; alpha?: string; coat?: number; transparent?: boolean; back?: number;
}
const VH = (move: string) => /* glsl */`
attribute vec3 aOff; attribute vec4 aB; attribute vec2 aU; uniform highp sampler2D uBones; uniform int uNB; varying float vPart; varying vec2 vU; varying vec3 vR; varying vec4 vS, vS2; float part;
vec3 qr(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
vec4 bt(float i, int k){ return texelFetch(uBones, ivec2(int(i+.5)*2+k, gl_InstanceID), 0); }
vec3 flesh(){ part = aB.w; vPart = part; vU = aU; vR = position; vS = texelFetch(uBones, ivec2(uNB*2, gl_InstanceID), 0); vS2 = texelFetch(uBones, ivec2(uNB*2+1, gl_InstanceID), 0); vec3 o = aOff; { ${move} }
  vec4 a = bt(aB.x,0), b = bt(aB.y,0); return mix(a.xyz + qr(bt(aB.x,1), o*a.w), b.xyz + qr(bt(aB.y,1), o*b.w), aB.z); }`;
const NV = `objectNormal = normalize(mix(qr(bt(aB.x,1), normal), qr(bt(aB.y,1), normal), aB.z));`;

export abstract class Sculpted extends Shoal {
  protected bones!: Bones; private tex!: THREE.DataTexture; private state = new WeakMap<Fish, Record<string, number>>();
  protected abstract readonly nb: number;
  protected abstract skin(): Skin; protected abstract look(): Look;
  protected abstract pose(i: number, f: Fish, rate: number): void;
  private len = 1; protected t = 0; protected dt = 0;
  /** Numbers an individual keeps between steps. */
  protected st(f: Fish, init: () => Record<string, number>) { let s = this.state.get(f); if (!s) this.state.set(f, s = init()); return s; }
  protected peek(f: Fish): Record<string, number> { return this.state.get(f) ?? {}; }
  protected flag(i: number, a: number, b = 0, c = 0, d = 0, e = 0, g = 0, h = 0) { this.bones.d.set([a, b, c, d, e, g, h, this.len], i * (this.nb + 1) * 8 + this.nb * 8); }
  protected override async build() {
    const w = (this.nb + 1) * 2, d = new Float32Array(w * 4 * this.cap); this.bones = new Bones(this.nb, d); this.tex = new THREE.DataTexture(d, w, this.cap, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const L = this.look(), id = this.s.id, u = { uBones: { value: this.tex }, uNB: { value: this.nb } }, head = VH(L.move ?? '');
    const fh = `varying float vPart; varying vec2 vU; varying vec3 vR; varying vec4 vS, vS2; ${NOISE} float h; float part;
      float slit(vec2 p, float w, float r){ return smoothstep(1.12, .9, length(p/vec2(r, w))); }`;
    const m = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: L.rough ?? .5, clearcoat: L.coat ?? .2, clearcoatRoughness: .35, envMapIntensity: .6, transparent: !!L.transparent }), { key: 'sc-' + id, uniforms: u, vertexHead: head, normalVertex: NV, vertex: 'transformed = flesh();',
      fragmentHead: fh, color: `h = 0.; part = floor(vPart+.5); { ${L.color ?? ''} }`, normal: `normal = bump(normal, -vViewPosition, h*${(L.bump ?? .01).toFixed(5)}*vS2.w, 1.); { ${L.finish ?? ''} }`, alpha: L.alpha,
      emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*${(L.back ?? .12).toFixed(3)}; { ${L.glow ?? ''} }` });
    const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'scd-' + id, uniforms: u, vertexHead: head, vertex: 'transformed = flesh();' });
    return { geo: this.skin().geometry(), m, depth };
  }
  protected override place(i: number, f: Fish, rate: number) {
    if (!this.mesh) return; if (this.t !== water.uTime.value) { this.dt = clamp(water.uTime.value - this.t, 0, .05); this.t = water.uTime.value; } this.mesh.setMatrixAt(i, ID); this.bones.o = i * (this.nb + 1) * 8; this.len = f.len; this.flag(i, 0); this.pose(i, f, rate);
  }
  protected sync() { this.mesh.instanceMatrix.needsUpdate = true; this.tex.needsUpdate = true; this.mesh.count = this.fish.length; }
  override update(dt: number, others: Shoal[]) { this.dt = dt; if (this.moves) this.walk(dt, others); else super.update(dt, others); if (this.mesh) this.sync(); }
  /** True for animals that do not swim like a fish: they get `walk` instead. */
  protected readonly moves: boolean = false;
  protected walk(_dt: number, _others: Shoal[]) { this.fish.forEach((f, i) => this.place(i, f, 0)); }
  override dispose() { super.dispose(); this.tex?.dispose(); this.mesh?.children.forEach(c => { const m = c as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); }); }
}
const ID = new THREE.Matrix4();
/** Places a chain given in the animal's own frame into the tank. */
export class Frame {
  readonly q = new THREE.Quaternion(); readonly p = new THREE.Vector3(); s = 1; private e = new THREE.Euler();
  at(f: Fish, roll = 0, pitch = f.pitch, yaw = f.yaw) { this.q.setFromEuler(this.e.set(roll, yaw, pitch, 'YZX')); this.p.copy(f.p); this.s = f.len; return this; }
  pt(x: number, y: number, z: number, v = new THREE.Vector3()) { return v.set(x, y, z).multiplyScalar(this.s).applyQuaternion(this.q).add(this.p); }
  dir(x: number, y: number, z: number, v = new THREE.Vector3()) { return v.set(x, y, z).applyQuaternion(this.q); }
}

// ---------- The ground, rocks included ----------
export class Ground {
  private h: Float32Array; private nx: number; private nz: number; private x0: number; private z0: number; private k = .14;
  constructor(w: World, front = false) { const A = front ? 'y' : 'z', B = front ? 'z' : 'y'; // seen from above, or from the viewer's side
    this.x0 = w.min.x - 4; this.z0 = w.min[A] - 4; this.nx = Math.ceil((w.max.x + 4 - this.x0) / this.k) + 1; this.nz = Math.ceil((w.max[A] + 4 - this.z0) / this.k) + 1; const h = this.h = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) h[j * this.nx + i] = front ? -99 : w.floor(this.x0 + i * this.k, this.z0 + j * this.k);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (const r of w.rocks ?? []) { r.updateMatrixWorld(); const p = r.geometry.getAttribute('position'), ix = r.geometry.index, at = (k: number) => ix ? ix.getX(k) : k, N = ix ? ix.count : p.count; for (let t = 0; t < N; t += 3) { a.fromBufferAttribute(p, at(t)).applyMatrix4(r.matrixWorld); b.fromBufferAttribute(p, at(t + 1)).applyMatrix4(r.matrixWorld); c.fromBufferAttribute(p, at(t + 2)).applyMatrix4(r.matrixWorld);
      const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - this.x0) / this.k)), i1 = Math.min(this.nx - 1, Math.floor((Math.max(a.x, b.x, c.x) - this.x0) / this.k)), j0 = Math.max(0, Math.ceil((Math.min(a[A], b[A], c[A]) - this.z0) / this.k)), j1 = Math.min(this.nz - 1, Math.floor((Math.max(a[A], b[A], c[A]) - this.z0) / this.k)), D = (b[A] - c[A]) * (a.x - c.x) + (c.x - b.x) * (a[A] - c[A]); if (Math.abs(D) < 1e-9) continue;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = this.x0 + i * this.k, z = this.z0 + j * this.k, u = ((b[A] - c[A]) * (x - c.x) + (c.x - b.x) * (z - c[A])) / D, v = ((c[A] - a[A]) * (x - c.x) + (a.x - c.x) * (z - c[A])) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = a[B] * u + b[B] * v + c[B] * (1 - u - v), q = j * this.nx + i; if (y > h[q]) h[q] = y; } } }
  }
  y(x: number, z: number) { const u = clamp((x - this.x0) / this.k, 0, this.nx - 1.001), v = clamp((z - this.z0) / this.k, 0, this.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = this.h, q = j * this.nx + i; return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + this.nx] * (1 - a) + h[q + this.nx + 1] * a) * b; }
  normal(x: number, z: number, e = .2, o = new THREE.Vector3()) { return o.set(this.y(x - e, z) - this.y(x + e, z), 2 * e, this.y(x, z - e) - this.y(x, z + e)).normalize(); }
}
const grounds = new WeakMap<World, Ground>();
export const ground = (w: World) => { let g = grounds.get(w); if (!g) grounds.set(w, g = new Ground(w)); return g; };
/** How far the rocks reach towards the viewer: y(x, height) is z, or -99 for open water. */
const fronts = new WeakMap<World, Ground>();
export const front = (w: World) => { let g = fronts.get(w); if (!g) fronts.set(w, g = new Ground(w, true)); return g; };

/** Clouds that billow and thin out: ink from an octopus, sand from a hiding eel. */
export class Cloud {
  readonly mesh: THREE.Points; private n: number; private life: number; private v: Float32Array; private a: Float32Array; private p: Float32Array; private next = 0;
  constructor(color: THREE.ColorRepresentation, n = 260, life = 9, dense = .55) { this.life = life;
    this.n = n; this.p = new Float32Array(n * 3).fill(-999); this.v = new Float32Array(n * 3); this.a = new Float32Array(n * 3).fill(99); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 3));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...water, uPx: PIXELS, uC: { value: new THREE.Color(color) }, uLife: { value: life }, uD: { value: dense } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aA; uniform float uPx,uLife; varying vec3 vWP; varying vec2 vA; void main(){ vWP=position; float k=aA.x/uLife; vec4 v=viewMatrix*vec4(position,1.); gl_Position=k>1.?vec4(9.,9.,9.,1.):projectionMatrix*v; gl_PointSize=min(uPx*aA.y*(.35+1.9*sqrt(k))/-v.z, 420.); vA=vec2(k,aA.z); }`,
      fragmentShader: `varying vec3 vWP; varying vec2 vA; uniform vec3 uC; uniform float uD; ${WATER_GLSL} ${NOISE} void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; vec3 s=vec3(q*1.6+vA.y*31., vA.x*2.5+vA.y*9.); float f=n3(s)*.6+n3(s*2.3)*.3+n3(s*5.)*.15; float k=vA.x; float a=smoothstep(1.,.1,r)*smoothstep(.28+k*.38,.75+k*.25,f+.28*(1.-r))*uD*smoothstep(0.,.02,k)*pow(1.-k,1.4); vec3 c=uC*(uShallow*.8+uSunCol*.35)*(.7+.6*f); gl_FragColor=vec4(applyWater(c,vWP,cameraPosition),a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  puff(at: THREE.Vector3, dir: THREE.Vector3, size: number, count: number, spread = .6) { for (let i = 0; i < count; i++) { const k = this.next; this.next = (k + 1) % this.n; const R = () => (Math.random() - .5) * 2, q = Math.random(); this.p.set([at.x + R() * size * .2, at.y + R() * size * .2, at.z + R() * size * .2], k * 3); this.v.set([dir.x * q + R() * size * spread, dir.y * q + R() * size * spread, dir.z * q + R() * size * spread], k * 3); this.a.set([Math.random() * .12, size * (.5 + Math.random() * .8), Math.random()], k * 3); } }
  update(dt: number) { let live = false; for (let i = 0; i < this.n; i++) { if (this.a[i * 3] > this.life) continue; live = true; this.a[i * 3] += dt; const t = this.a[i * 3], s = this.a[i * 3 + 2] * 40, d = Math.exp(-1.9 * dt); for (let k = 0; k < 3; k++) { this.v[i * 3 + k] *= d; this.p[i * 3 + k] += (this.v[i * 3 + k] + Math.sin(t * .8 + s + k * 2) * .02 * this.a[i * 3 + 1]) * dt; } } this.mesh.visible = live; if (live) { this.mesh.geometry.getAttribute('position').needsUpdate = true; this.mesh.geometry.getAttribute('aA').needsUpdate = true; } }
}
