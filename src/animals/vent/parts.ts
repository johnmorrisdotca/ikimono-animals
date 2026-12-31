// What the animals of the hot vents share.
import * as THREE from "three";
import { type Model, NOISE, patch, type World } from "../../engine/index.ts";

/** Places a scene keeps for animals that never leave their spot: where, and how large against the usual. */
export interface Perch {
  p: THREE.Vector3;
  n: THREE.Vector3;
  size: number;
}
export const perches = new WeakMap<World, Record<string, Perch[]>>();
type V3 = [number, number, number];
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
export const S = THREE.MathUtils.smoothstep;
export const lerp = THREE.MathUtils.lerp;
export const col = (s: string): V3 => new THREE.Color(s).toArray() as V3;
export const blend = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const Y = new THREE.Vector3(0, 1, 0);
export const HEAD = "attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vTint, vOP; varying float vLen;";
/** Collects points, colours and extra numbers for one animal. */
export class Bag {
  P: number[] = [];
  C: number[] = [];
  K: number[] = [];
  T: number[] = [];
  D: number[] = [];
  I: number[] = [];
  get n() {
    return this.P.length / 3;
  }
  add(p: THREE.Vector3, c: V3, k: [number, number, number, number], t = p, d = Y) {
    this.P.push(p.x, p.y, p.z);
    this.C.push(...c);
    this.K.push(...k);
    this.T.push(t.x, t.y, t.z);
    this.D.push(d.x, d.y, d.z);
  }
  grid(nu: number, nv: number, f: (u: number, v: number) => void) {
    const b = this.n;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) f(i / nu, j / nv);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = b + i * (nv + 1) + j;
        const c = a + nv + 1;
        this.I.push(a, a + 1, c, c, a + 1, c + 1);
      }
  }
  done(move: V3 = [0, 0, 0]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute("aK", new THREE.Float32BufferAttribute(this.K, 4));
    g.setAttribute("aTop", new THREE.Float32BufferAttribute(this.T, 3));
    g.setAttribute("aDir", new THREE.Float32BufferAttribute(this.D, 3));
    g.setIndex(this.I);
    g.computeVertexNormals();
    g.translate(...move);
    const t = g.getAttribute("aTop") as THREE.BufferAttribute;
    for (let i = 0; i < t.count; i++) t.setXYZ(i, t.getX(i) + move[0], t.getY(i) + move[1], t.getZ(i) + move[2]);
    return g;
  }
}
/** Moves every part marked 1 or more down its tube when the animal hides. aSwim.z says how far, and each worm has its own delay. */
const HIDE = /* glsl */ `vTint = aTint; vOP = position; vLen = length(instanceMatrix[0].xyz); { float o = clamp(aSwim.z*1.7 - aK.z*.7, 0., 1.); o = max(o, smoothstep(.965,.99, sin(uTime*(.10+.07*aK.z) + aK.z*77. + aSwim.x*.2))); vHide = o; if(aK.x > .5){ vec3 r = transformed - aTop; float al = dot(r, aDir); vec3 ra = r - aDir*al; transformed = aTop + ra*mix(1.,.30,smoothstep(0.,.5,o)) + aDir*(al*mix(1.,.55,o) - o*uDeepIn); }
  float h = max(0., aTop.y - uBase)*aK.w; float sw = uCurrent*h*h; transformed.x += sw*uSway*(sin(uTime*.8 + aK.z*5. + aSwim.x) + .4*sin(uTime*2.1 + aK.z*30.)); transformed.z += sw*uSway*.6*cos(uTime*.65 + aK.z*7. + aSwim.x); }`;
export function sessile(
  geometry: THREE.BufferGeometry,
  key: string,
  deep: number,
  base: number,
  sway: number,
  color: string,
  emissive: string,
  rough = 0.5,
): Model {
  const uniforms = { uDeepIn: { value: deep }, uBase: { value: base }, uSway: { value: sway } };
  const vertexHead = `${HEAD} attribute vec4 aK; attribute vec3 aTop, aDir; varying vec4 vK; varying float vHide; uniform float uDeepIn, uBase, uSway;`;
  const vertex = `vK = aK; ${HIDE}`;
  return {
    geometry,
    material: patch(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: rough,
        side: THREE.DoubleSide,
        clearcoat: 0.25,
        clearcoatRoughness: 0.4,
        envMapIntensity: 0.6,
      }),
      {
        key,
        uniforms,
        vertexHead,
        vertex,
        fragmentHead: `varying vec3 vTint, vOP; varying float vLen; varying vec4 vK; varying float vHide; ${NOISE} float bh;`,
        color,
        normal: "normal = bump(normal, -vViewPosition, bh*vLen, 1.);",
        emissive,
      },
    ),
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: `${key}d`, uniforms, vertexHead, vertex }),
  };
}
