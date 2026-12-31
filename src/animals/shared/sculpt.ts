import * as THREE from "three";
import { type Fish, NOISE, patch, Shoal, water } from "../../engine/index.ts";
import { clamp, lerp, type RGB, type V3 } from "./curves.ts";
export { type RGB, type V3, rgb, mixc, ss, lerp, clamp, curve } from "./curves.ts";
export { Ground, ground, front, Cloud } from "./ground.ts";

const X = new THREE.Vector3();
const Yv = new THREE.Vector3();
const Z = new THREE.Vector3();
const MT = new THREE.Matrix4();
/** The bones of one animal: position, scale and rotation. */
export class Bones {
  readonly n: number;
  readonly d: Float32Array;
  o = 0;
  constructor(n: number, d = new Float32Array(n * 8)) {
    this.n = n;
    this.d = d;
  }
  set(i: number, p: THREE.Vector3, q: THREE.Quaternion, s = 1) {
    const k = this.o + i * 8;
    const d = this.d;
    d[k] = p.x;
    d[k + 1] = p.y;
    d[k + 2] = p.z;
    d[k + 3] = s;
    d[k + 4] = q.x;
    d[k + 5] = q.y;
    d[k + 6] = q.z;
    d[k + 7] = q.w;
  }
  pos(i: number, v = new THREE.Vector3()) {
    const k = this.o + i * 8;
    return v.set(this.d[k], this.d[k + 1], this.d[k + 2]);
  }
  rot(i: number, q = new THREE.Quaternion()) {
    const k = this.o + i * 8;
    return q.set(this.d[k + 4], this.d[k + 5], this.d[k + 6], this.d[k + 7]);
  }
  /** Lays bones along points. `up` is one direction carried along the chain, or one for each point. */
  chain(i0: number, pts: THREE.Vector3[], up: THREE.Vector3 | THREE.Vector3[], s: number | ((k: number) => number) = 1) {
    const n = pts.length;
    Yv.copy(Array.isArray(up) ? up[0] : up);
    for (let k = 0; k < n; k++) {
      X.copy(pts[Math.min(n - 1, k + 1)]).sub(pts[Math.max(0, k - 1)]);
      if (X.lengthSq() < 1e-12) X.set(1, 0, 0);
      X.normalize();
      if (Array.isArray(up)) Yv.copy(up[k]);
      Yv.addScaledVector(X, -Yv.dot(X));
      if (Yv.lengthSq() < 1e-6) Yv.set(-X.y, X.x, 0).addScaledVector(X, 0);
      Yv.normalize();
      Z.crossVectors(X, Yv);
      BQ.setFromRotationMatrix(MT.makeBasis(X, Yv, Z));
      this.set(i0 + k, pts[k], BQ, typeof s === "number" ? s : s(k));
    }
  }
}
const BQ = new THREE.Quaternion();
export interface Vert {
  /** bone, may lie between two */
  b: number;
  o: V3;
  c: RGB;
  /** pattern coordinates */
  u?: number;
  v?: number;
  /** second bone, for skin stretched between chains */
  b2?: number;
  w?: number;
}
export class Skin {
  private P: number[] = [];
  private O: number[] = [];
  private B: number[] = [];
  private U: number[] = [];
  private C: number[] = [];
  private I: number[] = [];
  readonly rest: Bones;
  private p = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private t = new THREE.Vector3();
  constructor(rest: Bones) {
    this.rest = rest;
  }
  vert(v: Vert, part: number) {
    const N = this.rest.n - 1;
    const a = Math.floor(clamp(v.b, 0, N));
    let b = Math.min(N, a + 1);
    let w = clamp(v.b, 0, N) - a;
    if (v.b2 !== undefined) {
      b = v.b2;
      w = v.w ?? 0;
    }
    const at = (i: number) => {
      this.rest.pos(i, this.p);
      this.rest.rot(i, this.q);
      return new THREE.Vector3(...v.o)
        .multiplyScalar(this.rest.d[i * 8 + 3])
        .applyQuaternion(this.q)
        .add(this.p);
    };
    this.t.copy(at(a)).lerp(at(b), w);
    this.P.push(this.t.x, this.t.y, this.t.z);
    this.O.push(...v.o);
    this.B.push(a, b, w, part);
    this.U.push(v.u ?? 0, v.v ?? 0);
    this.C.push(...v.c);
    return this.P.length / 3 - 1;
  }
  grid(nu: number, nv: number, part: number, f: (u: number, v: number) => Vert) {
    const b0 = this.P.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) this.vert(f(i / nu, j / nv), part);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = b0 + i * (nv + 1) + j;
        const b = a + nv + 1;
        this.I.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  /** A tube along bones b0..b1. `r` gives half height and half width; angle 0 is to the side, a quarter turn is up. Ends are rounded shut. */
  tube(o: {
    b0: number;
    b1: number;
    rings: number;
    sides: number;
    part: number;
    r: (t: number, a: number) => [number, number];
    y?: (t: number) => number;
    c: (t: number, a: number) => RGB;
    pow?: number;
    /** rounds the first end shut over this share of the length */
    round?: number;
  }) {
    this.grid(o.rings, o.sides, o.part, (t, v) => {
      const a = v * Math.PI * 2;
      const e = o.round && t < o.round ? Math.sqrt(1 - (1 - t / o.round) ** 2) : 1;
      const r = o.r(t, a);
      const h = r[0] * e;
      const w = r[1] * e;
      const k = o.pow ?? 1;
      const sg = (x: number) => Math.sign(x) * Math.abs(x) ** k;
      return { b: lerp(o.b0, o.b1, t), o: [0, (o.y?.(t) ?? 0) + sg(Math.sin(a)) * h, sg(Math.cos(a)) * w], c: o.c(t, a), u: t, v };
    });
  }
  /** A ball fixed to one bone. For an eye, u and v run across the pupil. */
  ball(o: { b: number; at: V3; r: V3; part: number; c: RGB | ((d: V3) => RGB); seg?: number; axis?: V3; warp?: (d: V3) => number }) {
    const s = o.seg ?? 14;
    const ax = new THREE.Vector3(...(o.axis ?? [0, 0, 1])).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const sd = new THREE.Vector3().crossVectors(up, ax);
    if (sd.lengthSq() < 1e-4) sd.set(1, 0, 0);
    sd.normalize();
    up.crossVectors(ax, sd);
    this.grid(s, s * 2, o.part, (u, v) => {
      const th = u * Math.PI;
      const ph = v * Math.PI * 2;
      const x = Math.sin(th) * Math.cos(ph);
      const y = Math.sin(th) * Math.sin(ph);
      const z = Math.cos(th);
      const d: V3 = [sd.x * x + up.x * y + ax.x * z, sd.y * x + up.y * y + ax.y * z, sd.z * x + up.z * y + ax.z * z];
      const k = o.warp?.(d) ?? 1;
      return {
        b: o.b,
        o: [o.at[0] + d[0] * o.r[0] * k, o.at[1] + d[1] * o.r[1] * k, o.at[2] + d[2] * o.r[2] * k],
        c: typeof o.c === "function" ? o.c(d) : o.c,
        u: x + (z < 0 ? 9 : 0),
        v: y,
      };
    });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setIndex(this.I);
    g.computeVertexNormals();
    // weld the normals where a surface closes on itself, then turn them into each bone's frame
    const nm = g.getAttribute("normal") as THREE.BufferAttribute;
    const by = new Map<string, number[]>();
    for (let i = 0; i < nm.count; i++) {
      const k = `${this.B[i * 4 + 3]}|${Math.round(this.P[i * 3] * 2e4)}|${Math.round(this.P[i * 3 + 1] * 2e4)}|${Math.round(this.P[i * 3 + 2] * 2e4)}`;
      const l = by.get(k);
      l ? l.push(i) : by.set(k, [i]);
    }
    const v = new THREE.Vector3();
    const t = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const q2 = new THREE.Quaternion();
    for (const l of by.values())
      if (l.length > 1) {
        v.set(0, 0, 0);
        for (const i of l) v.add(t.fromBufferAttribute(nm, i));
        if (v.lengthSq() < 0.02) continue;
        v.normalize();
        for (const i of l) nm.setXYZ(i, v.x, v.y, v.z);
      }
    for (let i = 0; i < nm.count; i++) {
      this.rest
        .rot(this.B[i * 4], q)
        .slerp(this.rest.rot(this.B[i * 4 + 1], q2), this.B[i * 4 + 2])
        .invert();
      v.fromBufferAttribute(nm, i).applyQuaternion(q);
      nm.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute("aOff", new THREE.Float32BufferAttribute(this.O, 3));
    g.setAttribute("aB", new THREE.Float32BufferAttribute(this.B, 4));
    g.setAttribute("aU", new THREE.Float32BufferAttribute(this.U, 2));
    return g;
  }
}
export interface Look {
  /** GLSL. In `move`, change `o` (offset in the bone's frame). Known: part, vU, vR (rest position), vS (state), uTime. */
  move?: string;
  /** In `color`: diffuseColor, part, vU, vR, vS; set `h` for the bump. */
  color?: string;
  bump?: number;
  rough?: number;
  finish?: string;
  glow?: string;
  alpha?: string;
  coat?: number;
  transparent?: boolean;
  back?: number;
}
const VH = (move: string) => /* glsl */ `
attribute vec3 aOff; attribute vec4 aB; attribute vec2 aU; uniform highp sampler2D uBones; uniform int uNB; varying float vPart; varying vec2 vU; varying vec3 vR; varying vec4 vS, vS2; float part;
vec3 qr(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
vec4 bt(float i, int k){ return texelFetch(uBones, ivec2(int(i+.5)*2+k, gl_InstanceID), 0); }
vec3 flesh(){ part = aB.w; vPart = part; vU = aU; vR = position; vS = texelFetch(uBones, ivec2(uNB*2, gl_InstanceID), 0); vS2 = texelFetch(uBones, ivec2(uNB*2+1, gl_InstanceID), 0); vec3 o = aOff; { ${move} }
  vec4 a = bt(aB.x,0), b = bt(aB.y,0); return mix(a.xyz + qr(bt(aB.x,1), o*a.w), b.xyz + qr(bt(aB.y,1), o*b.w), aB.z); }`;
const NV = `objectNormal = normalize(mix(qr(bt(aB.x,1), normal), qr(bt(aB.y,1), normal), aB.z));`;
export abstract class Sculpted extends Shoal {
  protected bones!: Bones;
  private tex!: THREE.DataTexture;
  private state = new WeakMap<Fish, Record<string, number>>();
  protected abstract readonly nb: number;
  protected abstract skin(): Skin;
  protected abstract look(): Look;
  protected abstract pose(i: number, f: Fish, rate: number): void;
  private len = 1;
  protected t = 0;
  protected dt = 0;
  /** Numbers an individual keeps between steps. */
  protected st(f: Fish, init: () => Record<string, number>) {
    let s = this.state.get(f);
    if (!s) this.state.set(f, (s = init()));
    return s;
  }
  protected peek(f: Fish): Record<string, number> {
    return this.state.get(f) ?? {};
  }
  protected flag(i: number, a: number, b = 0, c = 0, d = 0, e = 0, g = 0, h = 0) {
    this.bones.d.set([a, b, c, d, e, g, h, this.len], i * (this.nb + 1) * 8 + this.nb * 8);
  }
  protected override async build() {
    const w = (this.nb + 1) * 2;
    const d = new Float32Array(w * 4 * this.cap);
    this.bones = new Bones(this.nb, d);
    this.tex = new THREE.DataTexture(d, w, this.cap, THREE.RGBAFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
    const L = this.look();
    const id = this.s.id;
    const u = { uBones: { value: this.tex }, uNB: { value: this.nb } };
    const head = VH(L.move ?? "");
    const fh = `varying float vPart; varying vec2 vU; varying vec3 vR; varying vec4 vS, vS2; ${NOISE} float h; float part;
      float slit(vec2 p, float w, float r){ return smoothstep(1.12, .9, length(p/vec2(r, w))); }`;
    const m = patch(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: L.rough ?? 0.5,
        clearcoat: L.coat ?? 0.2,
        clearcoatRoughness: 0.35,
        envMapIntensity: 0.6,
        transparent: !!L.transparent,
      }),
      {
        key: `sc-${id}`,
        uniforms: u,
        vertexHead: head,
        normalVertex: NV,
        vertex: "transformed = flesh();",
        fragmentHead: fh,
        color: `h = 0.; part = floor(vPart+.5); { ${L.color ?? ""} }`,
        normal: `normal = bump(normal, -vViewPosition, h*${(L.bump ?? 0.01).toFixed(5)}*vS2.w, 1.); { ${L.finish ?? ""} }`,
        alpha: L.alpha,
        emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*${(L.back ?? 0.12).toFixed(3)}; { ${L.glow ?? ""} }`,
      },
    );
    const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: `scd-${id}`,
      uniforms: u,
      vertexHead: head,
      vertex: "transformed = flesh();",
    });
    return { geo: this.skin().geometry(), m, depth };
  }
  protected override place(i: number, f: Fish, rate: number) {
    if (!this.mesh) return;
    if (this.t !== water.uTime.value) {
      this.dt = clamp(water.uTime.value - this.t, 0, 0.05);
      this.t = water.uTime.value;
    }
    this.mesh.setMatrixAt(i, ID);
    this.bones.o = i * (this.nb + 1) * 8;
    this.len = f.len;
    this.flag(i, 0);
    this.pose(i, f, rate);
  }
  protected sync() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.tex.needsUpdate = true;
    this.mesh.count = this.fish.length;
  }
  override update(dt: number, others: Shoal[]) {
    this.dt = dt;
    if (this.moves) this.walk(dt, others);
    else super.update(dt, others);
    if (this.mesh) this.sync();
  }
  /** True for animals that do not swim like a fish: they get `walk` instead. */
  protected readonly moves: boolean = false;
  protected walk(_dt: number, _others: Shoal[]) {
    this.fish.forEach((f, i) => this.place(i, f, 0));
  }
  override dispose() {
    super.dispose();
    this.tex?.dispose();
    this.mesh?.children.forEach((c) => {
      const m = c as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material)?.dispose();
    });
  }
}
const ID = new THREE.Matrix4();
/** Places a chain given in the animal's own frame into the tank. */
export class Frame {
  readonly q = new THREE.Quaternion();
  readonly p = new THREE.Vector3();
  s = 1;
  private e = new THREE.Euler();
  at(f: Fish, roll = 0, pitch = f.pitch, yaw = f.yaw) {
    this.q.setFromEuler(this.e.set(roll, yaw, pitch, "YZX"));
    this.p.copy(f.p);
    this.s = f.len;
    return this;
  }
  pt(x: number, y: number, z: number, v = new THREE.Vector3()) {
    return v.set(x, y, z).multiplyScalar(this.s).applyQuaternion(this.q).add(this.p);
  }
  dir(x: number, y: number, z: number, v = new THREE.Vector3()) {
    return v.set(x, y, z).applyQuaternion(this.q);
  }
}
