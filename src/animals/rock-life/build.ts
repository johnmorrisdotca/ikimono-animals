// Builds the meshes of the life on the rocks, and finishes them with a living skin.
import * as THREE from "three";
import { NOISE, patch } from "../../engine/index.ts";

export type V3 = THREE.Vector3;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Y = v3(0, 1, 0);
export const clamp = THREE.MathUtils.clamp;
export const mixN = THREE.MathUtils.lerp;
export const S = THREE.MathUtils.smoothstep;
export const rand = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** How a vertex moves: 0 stays, 1 tentacle or spine, 2 body wall, 3 plume, 4 soft foot of a snail, 5 mantle, 6 and 7 the two shell halves. */
export const FIX = 0;
export const ARM = 1;
export const WALL = 2;
export const PLUME = 3;
export const FOOT = 4;
export const MANTLE = 5;
export const VALVE = 6;
/** Collects parts into one geometry. aK: along the part, across it, a random phase, how it moves. aB: the point it grows from. */
export class Build {
  P: number[] = [];
  N: number[] = [];
  U: number[] = [];
  C: number[] = [];
  K: number[] = [];
  B: number[] = [];
  I: number[] = [];
  get n() {
    return this.P.length / 3;
  }
  v(p: V3, c: THREE.Color, k: [number, number, number, number], b: V3 = p, u = 0, w = 0) {
    this.P.push(p.x, p.y, p.z);
    this.N.push(0, 1, 0);
    this.U.push(u, w);
    this.C.push(c.r, c.g, c.b);
    this.K.push(...k);
    this.B.push(b.x, b.y, b.z);
  }
  grid(b: number, rows: number, cols: number, flip = false) {
    for (let i = 0; i < rows - 1; i++)
      for (let j = 0; j < cols - 1; j++) {
        const a = b + i * cols + j;
        const d = a + cols;
        flip ? this.I.push(a, d, a + 1, a + 1, d, d + 1) : this.I.push(a, a + 1, d, a + 1, d + 1, d);
      }
  }
  /** A tapering tube along a path. */
  tube(
    path: V3[],
    r: (k: number) => number,
    color: (k: number, a: number) => THREE.Color,
    move: number,
    phase: number,
    sides = 6,
    base = path[0],
    squash = 1,
  ) {
    const b0 = this.n;
    const t = v3();
    const a = v3();
    const b = v3();
    let up = Math.abs(path[path.length - 1].clone().sub(path[0]).normalize().y) > 0.9 ? v3(1, 0, 0) : Y.clone();
    path.forEach((p, i) => {
      const k = i / (path.length - 1);
      t.copy(path[Math.min(path.length - 1, i + 1)])
        .sub(path[Math.max(0, i - 1)])
        .normalize();
      a.crossVectors(up, t).normalize();
      b.crossVectors(t, a);
      up = b.clone();
      for (let j = 0; j <= sides; j++) {
        const h = (j / sides) * Math.PI * 2;
        this.v(
          p
            .clone()
            .addScaledVector(a, Math.cos(h) * r(k))
            .addScaledVector(b, Math.sin(h) * r(k) * squash),
          color(k, h),
          [k, h, phase, move],
          base,
          k,
          j / sides,
        );
      }
    });
    this.grid(b0, path.length, sides + 1);
  }
  scan(g: THREE.BufferGeometry, m: THREE.Matrix4, move: number, flip = false) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const u = g.getAttribute("uv");
    const i = g.index!;
    const b0 = this.n;
    const q = v3();
    const w = v3();
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let j = 0; j < p.count; j++) {
      q.fromBufferAttribute(p, j).applyMatrix4(m);
      w.fromBufferAttribute(n, j).applyMatrix3(nm).normalize();
      this.v(q, WHITE, [1, 0, 0, move], q, u.getX(j), u.getY(j));
      this.N.splice(-3, 3, w.x, w.y, w.z);
    }
    for (let j = 0; j < i.count; j += 3)
      flip
        ? this.I.push(b0 + i.getX(j), b0 + i.getX(j + 2), b0 + i.getX(j + 1))
        : this.I.push(b0 + i.getX(j), b0 + i.getX(j + 1), b0 + i.getX(j + 2));
  }
  /** Finishes. Vertices from `from` on get smooth normals, joined wherever positions meet. */
  done(from = 0, to = this.n) {
    const g = new THREE.BufferGeometry();
    const f = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    const P = this.P;
    const sum = new Map<string, V3>();
    const key = (i: number) => `${Math.round(P[i * 3] * 4e3)},${Math.round(P[i * 3 + 1] * 4e3)},${Math.round(P[i * 3 + 2] * 4e3)}`;
    const a = v3();
    const b = v3();
    const c = v3();
    for (let t = 0; t < this.I.length; t += 3) {
      const q = [this.I[t], this.I[t + 1], this.I[t + 2]];
      if (q[0] < from || q[0] >= to) continue;
      a.fromArray(P, q[0] * 3);
      b.fromArray(P, q[1] * 3).sub(a);
      c.fromArray(P, q[2] * 3).sub(a);
      b.cross(c);
      for (const i of q) {
        const k = key(i);
        const s = sum.get(k);
        s ? s.add(b) : sum.set(k, b.clone());
      }
    }
    for (let i = from; i < to; i++) {
      const s = sum.get(key(i));
      if (s && s.lengthSq() > 0) {
        a.copy(s).normalize();
        this.N.splice(i * 3, 3, a.x, a.y, a.z);
      }
    }
    f("position", P, 3);
    f("normal", this.N, 3);
    f("uv", this.U, 2);
    f("color", this.C, 3);
    f("aK", this.K, 4);
    f("aB", this.B, 3);
    g.setIndex(this.I);
    g.computeBoundingSphere();
    return g;
  }
}
export const WHITE = new THREE.Color(1, 1, 1);
export const col = (c: string) => new THREE.Color(c);
export const blend = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp(k, 0, 1));
// ---------- Movement on the graphics card ----------
const HEAD = `attribute vec4 aK; attribute vec3 aB; attribute vec4 aSwim; attribute vec3 aTint; varying vec4 vK; varying vec3 vOP, vTint; varying vec2 vQ; varying float vPoke; uniform float uFlex;`;
const INTRO = `vK = aK; vOP = position; vTint = aTint; vQ = uv; vPoke = aSwim.w; float ph = aSwim.x, wk = aSwim.w;`;
/** Arms lift, bend and follow the curve of the rock. */
export const STAR = `${INTRO} { float r = length(transformed.xz), th = atan(transformed.z, transformed.x); float rr = r*r;
  float a = uFlex*rr*(.55*sin(ph*.31+th*2.)+.35*sin(ph*.23-th*3.+2.)); float c = cos(a), s = sin(a); transformed.xz = mat2(c, s, -s, c)*transformed.xz;
  transformed.y += rr*(aSwim.z + uFlex*.16*(sin(ph*.4+th*2.+1.)+.6*sin(ph*.27+th*3.)) + wk*(.1+.5*min(uFlex,1.2))); transformed.xz *= 1. - wk*r*.3*min(uFlex,1.); }`;
export const SOFT = `${INTRO} { int m = int(aK.w+.5); vec3 b = aB, d = transformed - b; float k = aK.x, q = aK.z*6.283; float L = length(d);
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
export function finish(
  id: string,
  m: THREE.MeshStandardMaterial,
  vertex: string,
  flex: number,
  o: { color: string; normal?: string; emissive?: string; discard?: string; uniforms?: Record<string, THREE.IUniform> },
) {
  const u = { uFlex: { value: flex }, ...o.uniforms };
  patch(m, {
    key: `rl-${id}`,
    uniforms: u,
    vertexHead: HEAD,
    vertex,
    fragmentHead:
      FHEAD +
      Object.entries(o.uniforms ?? {})
        .map(([k, v]) => `uniform ${v.value instanceof THREE.Color ? "vec3" : "float"} ${k};`)
        .join(""),
    color: o.color,
    normal: o.normal,
    emissive: o.emissive ?? "totalEmissiveRadiance += diffuseColor.rgb*(uShallow*.10 + uGlow*.35);",
  });
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), {
    key: `rld-${vertex === STAR ? "star" : "soft"}${o.discard ? id : ""}`,
    uniforms: u,
    vertexHead: HEAD,
    vertex,
    fragmentHead: o.discard ? FHEAD : undefined,
    color: o.discard,
  });
  return { material: m, depth };
}
