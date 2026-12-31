// Where the ground is under an animal, and the clouds of ink or sand it raises.
import * as THREE from "three";
import { NOISE, PIXELS, water, waterGlsl, type World } from "../../engine/index.ts";
import { clamp } from "./curves.ts";

// ---------- The ground, rocks included ----------
export class Ground {
  private h: Float32Array;
  private nx: number;
  private nz: number;
  private x0: number;
  private z0: number;
  private k = 0.14;
  constructor(w: World, front = false) {
    const A = front ? "y" : "z";
    const B = front ? "z" : "y"; // seen from above, or from the viewer's side
    this.x0 = w.min.x - 4;
    this.z0 = w.min[A] - 4;
    this.nx = Math.ceil((w.max.x + 4 - this.x0) / this.k) + 1;
    this.nz = Math.ceil((w.max[A] + 4 - this.z0) / this.k) + 1;
    const h = (this.h = new Float32Array(this.nx * this.nz));
    for (let j = 0; j < this.nz; j++)
      for (let i = 0; i < this.nx; i++) h[j * this.nx + i] = front ? -99 : w.floor(this.x0 + i * this.k, this.z0 + j * this.k);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (const r of w.rocks ?? []) {
      r.updateMatrixWorld();
      const p = r.geometry.getAttribute("position");
      const ix = r.geometry.index;
      const at = (k: number) => (ix ? ix.getX(k) : k);
      const N = ix ? ix.count : p.count;
      for (let t = 0; t < N; t += 3) {
        a.fromBufferAttribute(p, at(t)).applyMatrix4(r.matrixWorld);
        b.fromBufferAttribute(p, at(t + 1)).applyMatrix4(r.matrixWorld);
        c.fromBufferAttribute(p, at(t + 2)).applyMatrix4(r.matrixWorld);
        const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - this.x0) / this.k));
        const i1 = Math.min(this.nx - 1, Math.floor((Math.max(a.x, b.x, c.x) - this.x0) / this.k));
        const j0 = Math.max(0, Math.ceil((Math.min(a[A], b[A], c[A]) - this.z0) / this.k));
        const j1 = Math.min(this.nz - 1, Math.floor((Math.max(a[A], b[A], c[A]) - this.z0) / this.k));
        const D = (b[A] - c[A]) * (a.x - c.x) + (c.x - b.x) * (a[A] - c[A]);
        if (Math.abs(D) < 1e-9) continue;
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const x = this.x0 + i * this.k;
            const z = this.z0 + j * this.k;
            const u = ((b[A] - c[A]) * (x - c.x) + (c.x - b.x) * (z - c[A])) / D;
            const v = ((c[A] - a[A]) * (x - c.x) + (a.x - c.x) * (z - c[A])) / D;
            if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
            const y = a[B] * u + b[B] * v + c[B] * (1 - u - v);
            const q = j * this.nx + i;
            if (y > h[q]) h[q] = y;
          }
      }
    }
  }
  y(x: number, z: number) {
    const u = clamp((x - this.x0) / this.k, 0, this.nx - 1.001);
    const v = clamp((z - this.z0) / this.k, 0, this.nz - 1.001);
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = u - i;
    const b = v - j;
    const h = this.h;
    const q = j * this.nx + i;
    return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + this.nx] * (1 - a) + h[q + this.nx + 1] * a) * b;
  }
  normal(x: number, z: number, e = 0.2, o = new THREE.Vector3()) {
    return o.set(this.y(x - e, z) - this.y(x + e, z), 2 * e, this.y(x, z - e) - this.y(x, z + e)).normalize();
  }
}
const grounds = new WeakMap<World, Ground>();
export const ground = (w: World) => {
  let g = grounds.get(w);
  if (!g) grounds.set(w, (g = new Ground(w)));
  return g;
};
/** How far the rocks reach towards the viewer: y(x, height) is z, or -99 for open water. */
const fronts = new WeakMap<World, Ground>();
export const front = (w: World) => {
  let g = fronts.get(w);
  if (!g) fronts.set(w, (g = new Ground(w, true)));
  return g;
};
/** Clouds that billow and thin out: ink from an octopus, sand from a hiding eel. */
export class Cloud {
  readonly mesh: THREE.Points;
  private n: number;
  private life: number;
  private v: Float32Array;
  private a: Float32Array;
  private p: Float32Array;
  private next = 0;
  constructor(color: THREE.ColorRepresentation, n = 260, life = 9, dense = 0.55) {
    this.life = life;
    this.n = n;
    this.p = new Float32Array(n * 3).fill(-999);
    this.v = new Float32Array(n * 3);
    this.a = new Float32Array(n * 3).fill(99);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    g.setAttribute("aA", new THREE.BufferAttribute(this.a, 3));
    this.mesh = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...water, uPx: PIXELS, uC: { value: new THREE.Color(color) }, uLife: { value: life }, uD: { value: dense } },
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute vec3 aA; uniform float uPx,uLife; varying vec3 vWP; varying vec2 vA; void main(){ vWP=position; float k=aA.x/uLife; vec4 v=viewMatrix*vec4(position,1.); gl_Position=k>1.?vec4(9.,9.,9.,1.):projectionMatrix*v; gl_PointSize=min(uPx*aA.y*(.35+1.9*sqrt(k))/-v.z, 420.); vA=vec2(k,aA.z); }`,
        fragmentShader: `varying vec3 vWP; varying vec2 vA; uniform vec3 uC; uniform float uD; ${waterGlsl()} ${NOISE} void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; vec3 s=vec3(q*1.6+vA.y*31., vA.x*2.5+vA.y*9.); float f=n3(s)*.6+n3(s*2.3)*.3+n3(s*5.)*.15; float k=vA.x; float a=smoothstep(1.,.1,r)*smoothstep(.28+k*.38,.75+k*.25,f+.28*(1.-r))*uD*smoothstep(0.,.02,k)*pow(1.-k,1.4); vec3 c=uC*(uShallow*.8+uSunCol*.35)*(.7+.6*f); gl_FragColor=vec4(applyWater(c,vWP,cameraPosition),a); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }
  puff(at: THREE.Vector3, dir: THREE.Vector3, size: number, count: number, spread = 0.6) {
    for (let i = 0; i < count; i++) {
      const k = this.next;
      this.next = (k + 1) % this.n;
      const R = () => (Math.random() - 0.5) * 2;
      const q = Math.random();
      this.p.set([at.x + R() * size * 0.2, at.y + R() * size * 0.2, at.z + R() * size * 0.2], k * 3);
      this.v.set([dir.x * q + R() * size * spread, dir.y * q + R() * size * spread, dir.z * q + R() * size * spread], k * 3);
      this.a.set([Math.random() * 0.12, size * (0.5 + Math.random() * 0.8), Math.random()], k * 3);
    }
  }
  update(dt: number) {
    let live = false;
    for (let i = 0; i < this.n; i++) {
      if (this.a[i * 3] > this.life) continue;
      live = true;
      this.a[i * 3] += dt;
      const t = this.a[i * 3];
      const s = this.a[i * 3 + 2] * 40;
      const d = Math.exp(-1.9 * dt);
      for (let k = 0; k < 3; k++) {
        this.v[i * 3 + k] *= d;
        this.p[i * 3 + k] += (this.v[i * 3 + k] + Math.sin(t * 0.8 + s + k * 2) * 0.02 * this.a[i * 3 + 1]) * dt;
      }
    }
    this.mesh.visible = live;
    if (live) {
      this.mesh.geometry.getAttribute("position").needsUpdate = true;
      this.mesh.geometry.getAttribute("aA").needsUpdate = true;
    }
  }
}
