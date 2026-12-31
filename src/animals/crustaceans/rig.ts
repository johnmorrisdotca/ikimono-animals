import * as THREE from "three";
import { type Model, NOISE, patch, scanGeometry } from "../../engine/index.ts";

export type V3 = [number, number, number];
export type Paint = (p: THREE.Vector3, along: number, around: number) => THREE.Color;
/** What a part does in the shader. */
export const BODY = 0,
  LEG = 1,
  CLAW = 2,
  FEELER = 3,
  EYE = 4,
  SOFT = 5,
  CLUB = 6,
  FLAP = 7;
const Y = new THREE.Vector3(0, 1, 0);
export const col = (s: string) => new THREE.Color(s);
export const flat = (s: string): Paint => {
  const c = col(s);
  return () => c;
};
/** Cheap smooth noise for painting vertices. */
export const wob = (p: THREE.Vector3, f: number) =>
  (Math.sin(p.x * f + 1.3) * Math.sin(p.y * f * 1.3 + 4) +
    Math.sin(p.z * f * 1.1 + p.x * f * 0.6) +
    Math.sin(p.y * f * 0.8 - p.z * f * 1.7 + 2)) /
  3;

/** Collects the parts of one animal: tubes, blobs and scans, each vertex knowing how it moves. */
export class Rig {
  private P: number[] = [];
  private N: number[] = [];
  private U: number[] = [];
  private C: number[] = [];
  private R: number[] = [];
  private I: number[] = [];
  private add(P: number[], C: number[], R: number[], I: number[], N?: ArrayLike<number>, U?: ArrayLike<number>) {
    const b = this.P.length / 3;
    const n = P.length / 3;
    if (!N) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      N = g.getAttribute("normal").array;
    }
    for (const v of P) this.P.push(v);
    for (const v of C) this.C.push(v);
    for (const v of R) this.R.push(v);
    for (const i of I) this.I.push(i + b);
    for (let i = 0; i < n * 3; i++) this.N.push(N[i]);
    for (let i = 0; i < n * 2; i++) this.U.push(U ? U[i] : -1);
  }
  /** A limb or body along a line of points. radii: half height, half width. `around` is 0 on top, .5 below. */
  tube(
    pts: V3[],
    radii: [number, number][],
    o: {
      kind?: number;
      phase?: number;
      side?: number;
      w?: (t: number) => number;
      paint: Paint;
      sides?: number;
      steps?: number;
      ridge?: number;
      ridges?: number;
      smooth?: boolean;
    },
  ) {
    const sides = o.sides ?? 7;
    const steps = o.steps ?? (pts.length - 1) * 3;
    const v = pts.map((p) => new THREE.Vector3(...p));
    const curve = o.smooth === false ? null : new THREE.CatmullRomCurve3(v, false, "centripetal");
    const P: number[] = [];
    const C: number[] = [];
    const R: number[] = [];
    const I: number[] = [];
    const T = new THREE.Vector3();
    const S = new THREE.Vector3();
    const up = new THREE.Vector3();
    const q = new THREE.Vector3();
    const a = new THREE.Vector3();
    const at = (t: number, out: THREE.Vector3) => {
      if (curve) return curve.getPoint(t, out);
      const k = Math.min(v.length - 1.0001, t * (v.length - 1));
      const i = Math.floor(k);
      return out.lerpVectors(v[i], v[i + 1], k - i);
    };
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const k = Math.min(radii.length - 1.0001, t * (radii.length - 1));
      const j = Math.floor(k);
      const f = k - j;
      let rh = THREE.MathUtils.lerp(radii[j][0], radii[j + 1][0], f);
      let rw = THREE.MathUtils.lerp(radii[j][1], radii[j + 1][1], f);
      if (o.ridges) {
        const s = 1 + (o.ridge ?? 0.08) * (((t * o.ridges) % 1) - 0.5);
        rh *= s;
        rw *= s;
      }
      at(t, a);
      at(Math.min(1, t + 0.01), T);
      at(Math.max(0, t - 0.01), q);
      T.sub(q).normalize();
      S.crossVectors(T, Math.abs(T.y) > 0.95 ? q.set(1, 0, 0) : Y).normalize();
      up.crossVectors(S, T);
      for (let s = 0; s <= sides; s++) {
        const an = (s / sides) * Math.PI * 2;
        q.copy(a)
          .addScaledVector(up, Math.cos(an) * rh)
          .addScaledVector(S, Math.sin(an) * rw);
        P.push(q.x, q.y, q.z);
        const c = o.paint(q, t, s / sides);
        C.push(c.r, c.g, c.b);
        R.push(o.kind ?? BODY, o.phase ?? 0, o.w ? o.w(t) : 0, o.side ?? 0);
      }
    }
    const w = sides + 1;
    for (let i = 0; i < steps; i++)
      for (let s = 0; s < sides; s++) {
        const b = i * w + s;
        I.push(b, b + 1, b + w, b + 1, b + w + 1, b + w);
      }
    this.add(P, C, R, I);
    return this;
  }
  blob(c: V3, r: V3, o: { kind?: number; phase?: number; side?: number; w?: number; paint: Paint; turn?: V3; detail?: number }) {
    const n = o.detail ?? 10;
    const g = new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7));
    const p = g.getAttribute("position");
    const q = new THREE.Vector3();
    const e = new THREE.Euler(...(o.turn ?? [0, 0, 0]));
    const P: number[] = [];
    const C: number[] = [];
    const R: number[] = [];
    for (let i = 0; i < p.count; i++) {
      q.set(p.getX(i) * r[0], p.getY(i) * r[1], p.getZ(i) * r[2]);
      const al = p.getX(i) * 0.5 + 0.5;
      const ar = p.getY(i) * -0.5 + 0.5;
      q.applyEuler(e);
      q.x += c[0];
      q.y += c[1];
      q.z += c[2];
      P.push(q.x, q.y, q.z);
      const k = o.paint(q, al, ar);
      C.push(k.r, k.g, k.b);
      R.push(o.kind ?? BODY, o.phase ?? 0, o.w ?? 0, o.side ?? 0);
    }
    this.add(P, C, R, [...g.index!.array]);
    return this;
  }
  /** A museum scan, placed and coloured vertex by vertex. */
  scan(
    g: THREE.BufferGeometry,
    m: THREE.Matrix4,
    paint: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color,
    rig: (p: THREE.Vector3) => [number, number, number, number],
    textured = true,
  ) {
    const h = g.clone().applyMatrix4(m);
    const p = h.getAttribute("position");
    const n = h.getAttribute("normal");
    const P: number[] = [];
    const C: number[] = [];
    const R: number[] = [];
    const q = new THREE.Vector3();
    const z = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i);
      z.fromBufferAttribute(n, i);
      P.push(q.x, q.y, q.z);
      const c = paint(q, z);
      C.push(c.r, c.g, c.b);
      R.push(...rig(q));
    }
    this.add(P, C, R, [...h.index!.array], n.array, textured ? h.getAttribute("uv").array : undefined);
    return this;
  }
  /** Closes the large openings of a scan, such as the sockets where its legs were, with skin that runs in to a point inside. */
  close(
    g: THREE.BufferGeometry,
    m: THREE.Matrix4,
    inside: (middle: THREE.Vector3) => THREE.Vector3,
    paint: (p: THREE.Vector3) => THREE.Color,
    least = 20,
  ) {
    const p = g.getAttribute("position");
    const ix = g.index!.array;
    const ids = new Map<string, number>();
    const at: THREE.Vector3[] = [];
    const edges = new Map<number, number[]>();
    const used = new Set<string>();
    const id = (i: number) => {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const k = `${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`;
      let n = ids.get(k);
      if (n === undefined) {
        n = at.length;
        ids.set(k, n);
        at.push(v.applyMatrix4(m));
      }
      return n;
    };
    const T = Array.from(ix, id);
    for (let i = 0; i < T.length; i++) used.add(`${T[i]} ${T[i % 3 === 2 ? i - 2 : i + 1]}`);
    for (const e of used) {
      const [a, b] = e.split(" ").map(Number);
      if (a !== b && !used.has(`${b} ${a}`)) {
        edges.set(a, [...(edges.get(a) ?? []), b]);
        if (!edges.has(b)) edges.set(b, []);
      }
    }
    const group = new Map<number, number>();
    const find = (a: number): number => {
      const q = group.get(a) ?? a;
      return q === a ? a : find(q);
    };
    for (const [a, to] of edges) for (const b of to) group.set(find(a), find(b));
    const rims = new Map<number, [number, number][]>();
    for (const [a, to] of edges)
      for (const b of to) {
        const k = find(a);
        rims.set(k, [...(rims.get(k) ?? []), [a, b]]);
      }
    for (const rim of rims.values()) {
      if (rim.length < least) continue;
      const mid = new THREE.Vector3();
      for (const [a] of rim) mid.addScaledVector(at[a], 1 / rim.length);
      const c = inside(mid);
      const P: number[] = [];
      const C: number[] = [];
      const R: number[] = [];
      const I: number[] = [];
      for (const [a, b] of rim) {
        const n = P.length / 3;
        for (const v of [at[b], at[a], c]) {
          P.push(v.x, v.y, v.z);
          const k = paint(v);
          C.push(k.r, k.g, k.b);
          R.push(BODY, 0, 0, 0);
        }
        I.push(n, n + 1, n + 2);
      }
      this.add(P, C, R, I);
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [
      ["position", this.P, 3],
      ["normal", this.N, 3],
      ["uv", this.U, 2],
      ["color", this.C, 3],
      ["aRig", this.R, 4],
    ] as [string, number[], number][])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(this.I);
    return g;
  }
}

const HEAD = `attribute vec4 aRig, aSwim; attribute vec3 aTint; varying vec3 vTint, vOP; varying float vKind, vTex; uniform vec3 uStride; uniform vec4 uTuck; uniform float uFlex;`;
// aSwim: walking phase, walking amount, claw lift, reaction. aRig: kind, phase offset, weight, side
const MOVE = /* glsl */ `
  vTint = aTint; vOP = position; vKind = aRig.x; vTex = uv.x < -.5 ? 0. : 1.;
  { float walk = clamp((aSwim.y - .035)/.085, 0., 1.), ph = aSwim.x + aRig.y, w = aRig.z, sd = aRig.w, k = aRig.x, id = aTint.g*91.; float t = uTime;
    transformed.y += .006*sin(t*1.7 + id)*(k > .5 && k < 1.5 ? 1. - w : 1.) + walk*.008*sin(ph*2.)*(1. - w);
    if(k > .5 && k < 1.5) transformed += w*(uStride*cos(ph)*(walk + .04*sin(t*.7 + aRig.y*3.)) + vec3(0., max(0., sin(ph))*.07*walk, 0.));
    else if(k < 2.5 && k > 1.5){ float a = w*(aSwim.z*.55*(.8 + .2*sin(t*5. + sd)) + .03*sin(t*.9 + id + sd*1.4) + aSwim.w*.24); transformed.y += a*.42; transformed.x += a*.04; transformed.z += sd*a*.12; }
    else if(k < 3.5 && k > 2.5){ float a = w*w; transformed.z += a*(.11*sin(t*.9 + id + sd*2. + aRig.y) + .04*sin(t*2.3 + w*3. + aRig.y*5.))*(.6 + .4*uCurrent); transformed.y += a*(.10*sin(t*.7 + aRig.y*3. + sd + id) + aSwim.w*.18); transformed.x -= a*walk*.06; }
    else if(k < 4.5 && k > 3.5) transformed += w*vec3(.010*sin(t*.8 + sd*2. + id), .006*sin(t*1.1 + id), .012*sin(t*.6 + sd + id));
    else if(k < 6.5 && k > 5.5){ float hit = smoothstep(.55,1.,aSwim.w)*(.5 + .5*sin(t*30.)); transformed += w*vec3(.12*hit, .04*hit + .01*sin(t*1.3 + id), 0.); }
    else if(k > 6.5) transformed.x += w*.03*sin(t*(3. + walk*8.) + aRig.y*1.4);
    if(uFlex > 0.){ float s = max(0., .02 - transformed.x); transformed.y -= s*s*aSwim.w*uFlex; transformed.x += s*s*aSwim.w*uFlex*.6; }
    if(uTuck.w > 0. && k > .5) transformed = mix(transformed, uTuck.xyz, aSwim.w*uTuck.w); }`;

export interface Look {
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  rough?: number;
  coat?: number;
  /** direction of a step */
  stride?: V3;
  /** where the soft parts hide, and how far they go */
  tuck?: [number, number, number, number];
  /** how much the tail can flick */
  flex?: number;
  mottle?: number;
  clear?: number;
  fuzz?: number;
  /** speckles drawn in the shader: colour, size, how many 0 to 1, strength */
  spots?: [string, number, number, number];
}
/** One material for every crustacean, so they share a shader. */
export function shell(o: Look) {
  const u = {
    uStride: { value: new THREE.Vector3(...(o.stride ?? [0.05, 0, 0])) },
    uTuck: { value: new THREE.Vector4(...(o.tuck ?? [0, 0, 0, 0])) },
    uFlex: { value: o.flex ?? 0 },
    uMot: { value: o.mottle ?? 0.3 },
    uClear: { value: o.clear ?? 0.1 },
    uBump: { value: 0.01 + (o.fuzz ?? 0) },
    uSpotC: { value: new THREE.Color(o.spots?.[0] ?? "#fff") },
    uSpot: { value: new THREE.Vector3(...(o.spots ? (o.spots.slice(1) as V3) : [40, 0, 0])) },
  };
  const key = `crust${!!o.map}${!!o.normalMap}`;
  const material = patch(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      map: o.map ?? null,
      normalMap: o.normalMap ?? null,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: o.rough ?? 0.42,
      clearcoat: o.coat ?? 0.4,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.7,
      side: THREE.DoubleSide,
    }),
    {
      key,
      uniforms: u,
      vertexHead: HEAD,
      vertex: MOVE,
      fragmentHead: `varying vec3 vTint, vOP; varying float vKind, vTex; uniform float uMot, uClear, uBump; uniform vec3 uSpotC, uSpot; ${NOISE} float ch;`,
      color: `{ if(vTex < .5) diffuseColor.rgb = vec3(1.); float a = n3(vOP*34.), b = n3(vOP*95.), c = n3(vOP*13.+5.); ch = a*.6 + b*.4; if(uSpot.z > 0. && (vKind < 3.5 || vKind > 4.5)){ float q = n3(vOP*uSpot.x)*.65 + n3(vOP*uSpot.x*2.3+9.)*.35; q = smoothstep(.70 - uSpot.y*.4, .86 - uSpot.y*.4, q)*uSpot.z; diffuseColor.rgb = mix(diffuseColor.rgb, uSpotC/max(vColor.rgb, vec3(.04)), q); } if(vKind < 3.5 || vKind > 4.5) diffuseColor.rgb *= vTint*(1. + (a*.5 + b*.25 + c*.25 - .5)*2.4*uMot); }`,
      normal: `if(vTex < .5) normal = normalize(${o.normalMap ? "nonPerturbedNormal" : "normal"}); if(vKind < 3.5 || vKind > 4.5) normal = bump(normal, -vViewPosition, ch*uBump*length(vViewPosition)*.10, 1.0);`,
      emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*(.08 + uClear);`,
    },
  );
  return {
    material,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: "crustd",
      uniforms: u,
      vertexHead: HEAD,
      vertex: MOVE,
    }),
  };
}
export const model = (r: Rig, o: Look): Model => ({ geometry: r.geometry(), ...shell(o) });
/** Pack scans use the same format as the scenery ones. */
export const mesh = (name: string) => scanGeometry(`../packs/crustaceans/${name}`);
export const TEX = "packs/crustaceans/";
