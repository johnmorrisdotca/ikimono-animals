import * as THREE from "three";
import { json, type Fish, MAKERS, PIXELS, Shoal, patch, texture, water, waterGlsl } from "../../engine/index.ts";

/** How many sardines swim in the ball. */
const N = 6800;
interface Hunter {
  x: number;
  y: number;
  z: number;
  ax: number;
  ay: number;
  az: number;
  r: number;
  life: number;
}
const v = new THREE.Vector3();

/** One sardine, light enough to draw thousands: two curved sides cut from the photograph's outline. */
async function sardine() {
  const d = (await json<Record<string, { ar: number; top: number[]; bot: number[]; w: number[] }>>("fish/fish.json")).sardine;
  const cols = [0, 0.07, 0.16, 0.3, 0.48, 0.68, 0.86, 1];
  const P: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  const rows = 4;
  const last = d.top.length - 1;
  for (const s of [1, -1]) {
    const b0 = P.length / 3;
    for (const u of cols) {
      const i = Math.round(u * last);
      const t0 = u < 0.12 ? 0 : d.top[i] * 0.55;
      const t1 = u < 0.12 ? 1 : 1 - (1 - d.bot[i]) * 0.55; // room for the fins; the picture's own edge cuts them out
      for (let j = 0; j < rows; j++) {
        const t = t0 + ((t1 - t0) * j) / (rows - 1);
        P.push(u - 0.5, (0.5 - t) * d.ar, j === 0 || j === rows - 1 ? 0 : s * (d.w[i] * 0.36 + 0.002));
        U.push(u, t);
      }
    }
    for (let i = 0; i < cols.length - 1; i++)
      for (let j = 0; j < rows - 1; j++) {
        const a = b0 + i * rows + j;
        const b = a + rows;
        if (s > 0) I.push(a, a + 1, b, b, a + 1, b + 1);
        else I.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/**
 * A bait ball. Every sardine is steered on its own: round the ball, back to its place in it, and away
 * from anything large. Holes torn by a hunter close behind it as the fish swim back.
 */
export class BaitBall extends Shoal {
  readonly center = new THREE.Vector3();
  radius = 4.7;
  private a = new Float32Array(N * 4);
  private b = new Float32Array(N * 4);
  private home = new Float32Array(N * 4);
  private at!: THREE.InstancedBufferAttribute;
  private vt!: THREE.InstancedBufferAttribute;
  private hunters: Hunter[] = [];
  private holes: Hunter[] = [];
  private past = new WeakMap<Fish, THREE.Vector3>();
  private t = 0;
  private throb = 0;
  private ready = false;
  private seat() {
    const w = this.world;
    this.center.set(0, (w.min.y + w.max.y) * 0.54, -3);
    const r = this.r;
    for (let i = 0; i < N; i++) {
      const y = r() * 2 - 1;
      const R = Math.sqrt(1 - y * y) * r() ** 0.42;
      const an = r() * 6.2832;
      const k = i * 4;
      this.home.set([y, R, 0.8 + r() * 0.5, r() * 6.2832], k);
      this.a.set(
        [
          this.center.x + Math.cos(an) * R * this.radius,
          this.center.y + y * this.radius,
          this.center.z + Math.sin(an) * R * this.radius,
          r() * 6.28,
        ],
        k,
      );
      this.b.set([-Math.sin(an), 0, Math.cos(an), 1], k);
    }
    this.ready = true;
  }
  protected override async build() {
    const [g, map] = await Promise.all([sardine(), texture("fish/sardine.webp")]);
    this.at = new THREE.InstancedBufferAttribute(this.a, 4);
    this.vt = new THREE.InstancedBufferAttribute(this.b, 4);
    this.at.setUsage(THREE.DynamicDrawUsage);
    this.vt.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aAt", this.at);
    g.setAttribute("aTo", this.vt);
    // aAt: place and throb. aTo: heading and how much daylight reaches this fish through the others.
    const TURN = `vec3 fx = normalize(aTo.xyz), fz = normalize(cross(fx, vec3(0.,1.,0.))); { float ro = .35*sin(aAt.w*.13 + aAt.x*1.7); fz = normalize(fz + vec3(0.,ro,0.)); } vec3 fy = cross(fz, fx); mat3 fm = mat3(fx, fy, fz);`;
    const m = patch(
      new THREE.MeshStandardMaterial({
        map,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.34,
        metalness: 0.25,
        envMapIntensity: 0.9,
      }),
      {
        key: "baitball",
        vertexHead: "attribute vec4 aAt, aTo; varying float vLit; varying vec3 vSide;",
        normalVertex: `${TURN} objectNormal = fm*objectNormal; vSide = fz;`,
        vertex:
          `{ float s = .5 - transformed.x; transformed.z += .07*(.12 + s*s)*sin(5.*s - aAt.w); transformed = fm*transformed*LEN + aAt.xyz; vLit = aTo.w; }`.replace(
            "LEN",
            ".42",
          ),
        fragmentHead: "varying float vLit; varying vec3 vSide;",
        color:
          "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))), .35)*vec3(1.05,1.12,1.15)*(.10 + .80*vLit*vLit);",
        emissive: `{ vec3 e = normalize(cameraPosition - vWP); vec3 n = normalize(vSide); n *= sign(dot(n, e)); float fl = pow(max(dot(n, normalize(e + uSunDir*.9)), 0.), 34.); float bel = smoothstep(.18,.55,dot(diffuseColor.rgb, vec3(.33))); totalEmissiveRadiance += uSunCol*vec3(.88,.97,1.)*fl*(.25+bel)*2.1*vLit + diffuseColor.rgb*uShallow*.25*vLit; }`,
      },
    );
    return { geo: g, m };
  }
  override async load() {
    await super.load();
    this.mesh.count = this.fish.length ? N : 0;
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    const M = new THREE.Matrix4();
    this.mesh.dispose();
    this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 16);
    for (let i = 0; i < N; i++) this.mesh.setMatrixAt(i, M);
    return this;
  }
  override set(n: number) {
    super.set(n);
    if (this.mesh) this.mesh.count = this.fish.length ? N : 0;
  }
  override update(dt: number, others: Shoal[]) {
    if (!this.ready) {
      if (!this.home) return;
      this.seat();
    }
    if (!dt || !this.mesh) return;
    this.t += dt;
    const t = this.t;
    const w = this.world;
    const C = this.center;
    // the ball drifts, breathes, and stretches from a globe to a column
    C.set(
      Math.sin(t * 0.061) * Math.min(3.2, (w.max.x - w.min.x) * 0.12),
      (w.min.y + w.max.y) * 0.54 + Math.sin(t * 0.083) * 0.7,
      -3 + Math.sin(t * 0.047) * 1.2,
    );
    const tall = 1 + 0.16 * Math.sin(t * 0.09) - 0.1;
    const wide = this.radius * (1.08 - 0.1 * Math.sin(t * 0.09) + 0.05 * Math.sin(t * 0.31));
    const high = this.radius * tall * 0.98;
    const lean = 0.28 * Math.sin(t * 0.07 + 1);
    const H = this.hunters;
    H.length = 0;
    for (const f of this.fish) {
      f.len = 0.01;
      f.p.copy(C);
    }
    for (const s of others)
      if (s !== this)
        for (const f of s.fish) {
          if (f.len < 0.7 || f.data.away) continue;
          let q = this.past.get(f);
          if (!q) this.past.set(f, (q = f.p.clone()));
          if (q.distanceToSquared(f.p) > 36) q.copy(f.p);
          q.lerp(f.p, Math.min(1, dt * 2.6));
          if (f.p.distanceTo(C) > this.radius * 2.3) continue;
          H.push({ x: f.p.x, y: f.p.y, z: f.p.z, ax: q.x, ay: q.y, az: q.z, r: 0.75 + f.len * 0.3, life: 1 });
        }
    for (const h of this.holes) {
      h.life -= dt * 0.42;
      h.r = 1.9 * Math.min(1, h.life * 2.2);
    }
    this.holes = this.holes.filter((h) => h.life > 0);
    for (const h of this.holes) H.push(h);
    const A = this.a;
    const B = this.b;
    const L = this.home;
    const nh = H.length;
    const kv = Math.min(1, dt * 6.8);
    const odd = ++this.throb & 1;
    const top = water.uSurfaceY.value - 0.35;
    for (let i = 0; i < N; i++) {
      if ((i & 1) === odd) {
        const k = i * 4;
        A[k] += B[k] * dt;
        A[k + 1] = Math.min(top, A[k + 1] + B[k + 1] * dt);
        A[k + 2] += B[k + 2] * dt;
        A[k + 3] += dt * 11;
        continue;
      } // half of them think on each step
      const k = i * 4;
      const x = A[k];
      const y = A[k + 1];
      const z = A[k + 2];
      const sp = L[k + 2];
      const ph = L[k + 3];
      const ry = y - C.y;
      const rx = x - C.x - ry * lean;
      const rz = z - C.z;
      const r = Math.sqrt(rx * rx + rz * rz) + 1e-4;
      const wob = Math.sin(t * 0.7 + ph) * 0.06;
      const want = (L[k + 1] + wob) * wide * (1 + 0.13 * Math.sin(Math.atan2(rz, rx) * 3 + ry * 0.8 - t * 0.6));
      const out = (want - r) * 1.3;
      const sw = 1.55 * sp * (0.65 + 0.35 * Math.min(1, r / 2));
      let vx = (-rz / r) * sw + (rx / r) * out;
      let vz = (rx / r) * sw + (rz / r) * out;
      let vy = (L[k] * high - ry) * 0.9 + 0.35 * Math.sin(t * 0.9 + ph + rx * 0.5);
      for (let j = 0; j < nh; j++) {
        const h = H[j];
        const dx = h.ax - h.x;
        const dy = h.ay - h.y;
        const dz = h.az - h.z;
        const qx = x - h.x;
        const qy = y - h.y;
        const qz = z - h.z;
        const l2 = dx * dx + dy * dy + dz * dz + 1e-5;
        let u = (qx * dx + qy * dy + qz * dz) / l2;
        u = Math.min(1, Math.max(0, u));
        const ex = qx - dx * u;
        const ey = qy - dy * u;
        const ez = qz - dz * u;
        const d2 = ex * ex + ey * ey + ez * ez;
        const R = h.r * (1 - u * 0.35);
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 0.02;
          const f = (9 * (1 - d / R)) / d + 1.2 / d;
          vx += ex * f;
          vy += ey * f;
          vz += ez * f;
        }
      }
      B[k] += (vx - B[k]) * kv;
      B[k + 1] += (vy - B[k + 1]) * kv;
      B[k + 2] += (vz - B[k + 2]) * kv;
      A[k] += B[k] * dt;
      A[k + 1] = Math.min(top, y + B[k + 1] * dt);
      A[k + 2] += B[k + 2] * dt;
      A[k + 3] += dt * (7 + Math.hypot(B[k], B[k + 1], B[k + 2]) * 3.5);
      B[k + 3] = Math.max(0.05, Math.min(1, 0.52 + (ry / high) * 0.42 + (r / wide - 0.75) * 0.45));
    }
    this.at.needsUpdate = this.vt.needsUpdate = true;
  }
  override pick(ray: THREE.Ray) {
    if (!this.fish.length) return null;
    const d = v.copy(this.center).sub(ray.origin).dot(ray.direction);
    if (d <= 0 || ray.at(d, v).distanceTo(this.center) >= this.radius * 0.95) return null;
    this.aim.copy(v);
    this.way.copy(ray.direction);
    return { i: 0, d: d + this.radius };
  }
  private aim = new THREE.Vector3();
  private way = new THREE.Vector3();
  /** Opens a tunnel through the ball where it was poked. */
  override poke(_i: number, _eye: THREE.Vector3) {
    this.tear(this.aim, this.way);
    const f = this.fish[0];
    f.mood = "dart";
    f.react = 1.4;
    return f;
  }
  private tear(p: THREE.Vector3, w: THREE.Vector3) {
    const R = this.radius * 1.1;
    this.holes.push({
      x: p.x - w.x * R,
      y: p.y - w.y * R,
      z: p.z - w.z * R,
      ax: p.x + w.x * R,
      ay: p.y + w.y * R,
      az: p.z + w.z * R,
      r: 1.9,
      life: 1.5,
    });
    if (this.holes.length > 5) this.holes.shift();
  }
  override startle(p: THREE.Vector3) {
    if (p.distanceTo(this.center) < this.radius * 1.2) this.tear(p, v.set(0, 0, -1).clone());
  }
}
MAKERS.baitball = BaitBall;

/** White plumes of air dragged down by diving birds. */
export class Plume {
  readonly mesh: THREE.Points;
  private p: Float32Array;
  private s: Float32Array;
  private v: Float32Array;
  private i = 0;
  private n: number;
  private last = 0;
  constructor(n = 4200) {
    this.n = n;
    this.p = new Float32Array(n * 3);
    this.s = new Float32Array(n * 2);
    this.v = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    g.setAttribute("aS", new THREE.BufferAttribute(this.s, 2));
    this.mesh = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...water, uPx: PIXELS },
        transparent: true,
        depthWrite: false,
        vertexShader:
          "attribute vec2 aS; uniform float uPx; varying vec3 vWP; varying float vA, vF; void main(){ vWP = position; vA = aS.x; vec4 q = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*q; float s = uPx*aS.y/-q.z; vF = min(1., s/1.5); gl_PointSize = aS.x > 0. ? max(s, 1.5) : 0.; }",
        fragmentShader: `varying vec3 vWP; varying float vA, vF; ${waterGlsl()} void main(){ vec2 q = gl_PointCoord*2.-1.; float r = length(q); if(r > 1. || vA <= 0.) discard; float rim = smoothstep(.3,.95,r)*smoothstep(1.,.9,r); vec3 c = (uShallow*.8+.35)*uSunCol*(.85+.6*rim) + uSunCol*smoothstep(.35,0.,length(q-vec2(-.3,-.4)))*.8; c = applyWater(c, vWP, cameraPosition); gl_FragColor = vec4(c, (.42+.5*rim)*min(1., vA*1.4)*vF); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = "bubbles";
  }
  add(x: number, y: number, z: number, size: number, r: () => number, push = 0.5) {
    const i = (this.i = (this.i + 1) % this.n);
    this.p.set([x, y, z], i * 3);
    this.v.set([(r() - 0.5) * push, (r() - 0.6) * push, (r() - 0.5) * push], i * 3);
    this.s[i * 2] = 1;
    this.s[i * 2 + 1] = size * (0.35 + r() * r() * 1.8);
  }
  update(t: number) {
    const dt = Math.min(0.05, Math.max(0, t - this.last));
    this.last = t;
    const Y = water.uSurfaceY.value;
    const { p, s, v } = this;
    for (let i = 0; i < this.n; i++) {
      if (s[i * 2] <= 0) continue;
      const k = i * 3;
      const up = 0.55 + s[i * 2 + 1] * 9;
      s[i * 2] -= dt * 0.27;
      const q = 1 - Math.min(1, dt * 1.7);
      v[k] *= q;
      v[k + 2] *= q;
      v[k + 1] += (up - v[k + 1]) * Math.min(1, dt * 1.5);
      p[k] += (v[k] + Math.sin(t * 5 + i) * 0.12) * dt;
      p[k + 1] += v[k + 1] * dt;
      p[k + 2] += (v[k + 2] + Math.cos(t * 4 + i * 1.7) * 0.12) * dt;
      if (p[k + 1] > Y - 0.04) s[i * 2] = 0;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.aS.needsUpdate = true;
  }
}
