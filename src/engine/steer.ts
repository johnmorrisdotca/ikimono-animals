import * as THREE from "three";

/** Something that spreads its work over several turns of the event loop, so that a scene which is playing does not stop. */
type Work = Generator<void, void>;
const FAR = 1e9;
const clamp = THREE.MathUtils.clamp;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * How far every place in the water is from the nearest solid thing. Below zero is inside. It is made once, from the triangles of whatever
 * stands in the water.
 *
 * @param min - The lowest corner of the space.
 * @param max - The highest corner.
 * @param floor - The height of the ground at a place.
 * @param cells - How many cells the map has.
 * @example
 * ```ts
 * import { Field } from "@johnmorrisdotca/ikimono-animals/engine";
 * import { SphereGeometry, Matrix4, Vector3 } from "three";
 *
 * const field = new Field(new Vector3(-2, -2, -2), new Vector3(2, 2, 2));
 * for (const _ of field.add(new SphereGeometry(1, 24, 16), [new Matrix4()]));
 * for (const _ of field.finish());
 * console.log(field.at(1.8, 0, 0) > 0.5);
 * ```
 */
export class Field {
  readonly n: [number, number, number];
  readonly cell: number;
  readonly at0: THREE.Vector3;
  /** rounded obstacles that the map already holds */
  known = new Set<THREE.Sphere>();
  private bed: Float32Array;
  private flat: Uint8Array;
  private hit: Uint8Array;
  private d!: Float32Array;
  /** whether anything solid is in it */
  any = false;
  readonly min: THREE.Vector3;
  readonly max: THREE.Vector3;
  /** `floor` is the height of the ground. Gentle ground is left out, because animals already keep above it; steep ground counts as a wall. */
  constructor(min: THREE.Vector3, max: THREE.Vector3, floor?: (x: number, z: number) => number, cells = 110000) {
    this.min = min;
    this.max = max;
    const s = new THREE.Vector3().subVectors(max, min);
    this.cell = Math.cbrt((s.x * s.y * s.z) / cells);
    this.n = [s.x, s.y, s.z].map((v) => Math.max(3, Math.ceil(v / this.cell) + 1)) as [number, number, number];
    this.at0 = min.clone();
    this.hit = new Uint8Array(this.n[0] * this.n[1] * this.n[2]);
    const [a, , c] = this.n;
    const q = this.cell;
    this.bed = new Float32Array(a * c).fill(-FAR);
    this.flat = new Uint8Array(a * c);
    if (floor) {
      for (let k = 0; k < c; k++) for (let i = 0; i < a; i++) this.bed[i + a * k] = floor(min.x + i * q, min.z + k * q);
      for (let k = 0; k < c; k++)
        for (let i = 0; i < a; i++) {
          const h = this.bed;
          const u = Math.abs(h[Math.min(a - 1, i + 1) + a * k] - h[Math.max(0, i - 1) + a * k]);
          const v = Math.abs(h[i + a * Math.min(c - 1, k + 1)] - h[i + a * Math.max(0, k - 1)]);
          this.flat[i + a * k] = Math.max(u, v) < q * 2.2 ? 1 : 0;
        }
    }
  }
  private mark(x: number, y: number, z: number) {
    const c = this.cell;
    const o = this.at0;
    const [a, b, e] = this.n;
    const i = Math.round((x - o.x) / c);
    const j = Math.round((y - o.y) / c);
    const k = Math.round((z - o.z) / c);
    if (i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= e || (this.flat[i + a * k] && y < this.bed[i + a * k] + c * 0.35)) return;
    this.hit[i + a * (j + b * k)] = 1;
  }
  /** Adds a shape once for every matrix. Points closer together than half a cell are joined first, so that a detailed model costs no more than a plain one. */
  *add(g: THREE.BufferGeometry, places: THREE.Matrix4[]): Work {
    const P = g.getAttribute("position");
    const I = g.index;
    if (!P || !places.length) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const box = new THREE.Box3();
    const mine = new THREE.Box3(this.min.clone(), this.max.clone());
    const use = places.filter((m) => box.copy(g.boundingBox!).applyMatrix4(m).intersectsBox(mine));
    if (!use.length) return;
    let big = 0;
    for (const m of use) big = Math.max(big, m.getMaxScaleOnAxis());
    if (!(big > 0)) return;
    const step = (this.cell * 0.5) / big;
    const seen = new Set<number>();
    const pts: number[] = [];
    const B = g.boundingBox!;
    const one = use.length === 1 ? use[0] : null;
    const lim =
      one?.determinant() &&
      new THREE.Box3(this.min.clone(), this.max.clone())
        .expandByScalar(this.cell + this.max.distanceTo(this.min) * 0.3)
        .applyMatrix4(new THREE.Matrix4().copy(one).invert());
    const nx = Math.ceil((B.max.x - B.min.x) / step) + 2;
    const ny = Math.ceil((B.max.y - B.min.y) / step) + 2;
    const put = (x: number, y: number, z: number) => {
      if (lim && (x < lim.min.x || y < lim.min.y || z < lim.min.z || x > lim.max.x || y > lim.max.y || z > lim.max.z)) return;
      const q = Math.round((x - B.min.x) / step) + nx * (Math.round((y - B.min.y) / step) + ny * Math.round((z - B.min.z) / step));
      if (!seen.has(q)) {
        seen.add(q);
        pts.push(x, y, z);
      }
    };
    const n = Math.floor((I ? Math.min(I.count, g.drawRange.start + g.drawRange.count) : P.count) / 3);
    for (let t = 0; t < n; t++) {
      const a = I ? I.getX(t * 3) : t * 3;
      const b = I ? I.getX(t * 3 + 1) : t * 3 + 1;
      const c = I ? I.getX(t * 3 + 2) : t * 3 + 2;
      const ax = P.getX(a);
      const ay = P.getY(a);
      const az = P.getZ(a);
      const bx = P.getX(b) - ax;
      const by = P.getY(b) - ay;
      const bz = P.getZ(b) - az;
      const cx = P.getX(c) - ax;
      const cy = P.getY(c) - ay;
      const cz = P.getZ(c) - az;
      if (
        lim &&
        (Math.max(ax, ax + bx, ax + cx) < lim.min.x ||
          Math.min(ax, ax + bx, ax + cx) > lim.max.x ||
          Math.max(ay, ay + by, ay + cy) < lim.min.y ||
          Math.min(ay, ay + by, ay + cy) > lim.max.y ||
          Math.max(az, az + bz, az + cz) < lim.min.z ||
          Math.min(az, az + bz, az + cz) > lim.max.z)
      )
        continue;
      const long = Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz), Math.hypot(bx - cx, by - cy, bz - cz));
      const k = clamp(Math.ceil(long / step), 1, 160);
      for (let u = 0; u <= k; u++)
        for (let v = 0; v <= k - u; v++) put(ax + (bx * u + cx * v) / k, ay + (by * u + cy * v) / k, az + (bz * u + cz * v) / k);
      if (t % 20000 === 19999) yield;
    }
    const v = new THREE.Vector3();
    const o = this.at0;
    const s = this.cell;
    const [na, nb, nc] = this.n;
    let c = 0;
    for (const m of use) {
      box.copy(g.boundingBox!).applyMatrix4(m);
      const i0 = Math.round((box.min.x - o.x) / s);
      const j0 = Math.round((box.min.y - o.y) / s);
      const k0 = Math.round((box.min.z - o.z) / s);
      const w = Math.round((box.max.x - o.x) / s) - i0 + 1;
      const h = Math.round((box.max.y - o.y) / s) - j0 + 1;
      const d = Math.round((box.max.z - o.z) / s) - k0 + 1;
      // Scanned rocks are shells without a bottom. What lies under a shell and between its sides, both ways, is inside it. Something as large as the scene is a place to swim in, not a stone.
      const shell = w > 2 && h > 1 && d > 2 && w * h * d < na * nb * nc * 0.45 && !(w > na * 0.8 && d > nc * 0.8);
      const top = shell ? new Int16Array(w * d).fill(-1) : null;
      const x0 = shell ? new Int16Array(h * d).fill(32000) : null;
      const x1 = shell ? new Int16Array(h * d).fill(-1) : null;
      const z0 = shell ? new Int16Array(w * h).fill(32000) : null;
      const z1 = shell ? new Int16Array(w * h).fill(-1) : null;
      for (let q = 0; q < pts.length; q += 3) {
        v.set(pts[q], pts[q + 1], pts[q + 2]).applyMatrix4(m);
        this.mark(v.x, v.y, v.z);
        if (shell) {
          const i = clamp(Math.round((v.x - o.x) / s) - i0, 0, w - 1);
          const j = clamp(Math.round((v.y - o.y) / s) - j0, 0, h - 1);
          const k = clamp(Math.round((v.z - o.z) / s) - k0, 0, d - 1);
          const jk = j + h * k;
          const ij = i + w * j;
          if (j > top![i + w * k]) top![i + w * k] = j;
          if (i < x0![jk]) x0![jk] = i;
          if (i > x1![jk]) x1![jk] = i;
          if (k < z0![ij]) z0![ij] = k;
          if (k > z1![ij]) z1![ij] = k;
        }
        if (++c % 300000 === 0) yield;
      }
      if (shell)
        for (let k = Math.max(0, -k0); k < d && k + k0 < nc; k++)
          for (let j = Math.max(0, -j0); j < h && j + j0 < nb; j++) {
            const jk = j + h * k;
            for (let i = Math.max(0, x0![jk], -i0); i <= x1![jk] && i + i0 < na; i++)
              if (j < top![i + w * k] && k > z0![i + w * j] && k < z1![i + w * j]) this.hit[i + i0 + na * (j + j0 + nb * (k + k0))] = 1;
          }
    }
  }
  /** Everything under the floor counts as solid, and so does every hollow that open water does not reach. Then the distances. */
  *finish(): Work {
    const [a, b, c] = this.n;
    const N = a * b * c;
    const H = this.hit;
    const o = this.at0;
    const s = this.cell;
    for (const h of H)
      if (h) {
        this.any = true;
        break;
      }
    if (!this.any) return;
    for (let k = 0; k < c; k++)
      for (let i = 0; i < a; i++) {
        const f = this.bed[i + a * k];
        const u = this.flat[i + a * k];
        for (let j = 0; j < b && o.y + j * s < f; j++) {
          const q = i + a * (j + b * k);
          if (!u) H[q] = 1;
          else if (!H[q]) H[q] = 2;
        }
      }
    const part = new Int32Array(N);
    const stack = new Int32Array(N);
    let best = 0;
    let size = 0;
    let id = 0;
    for (let q = 0; q < N; q++)
      if (!H[q] && !part[q]) {
        id++;
        let top = 0;
        let m = 0;
        stack[top++] = q;
        part[q] = id;
        while (top) {
          const p = stack[--top];
          const i = p % a;
          const j = ((p / a) | 0) % b;
          const k = (p / (a * b)) | 0;
          m++;
          const go = (r: number) => {
            if (!H[r] && !part[r]) {
              part[r] = id;
              stack[top++] = r;
            }
          };
          if (i) go(p - 1);
          if (i < a - 1) go(p + 1);
          if (j) go(p - a);
          if (j < b - 1) go(p + a);
          if (k) go(p - a * b);
          if (k < c - 1) go(p + a * b);
        }
        if (m > size) {
          size = m;
          best = id;
        }
      }
    yield;
    const out = new Float32Array(N);
    const inn = new Float32Array(N);
    for (let q = 0; q < N; q++) {
      const solid = part[q] !== best && H[q] !== 2;
      out[q] = solid ? 0 : FAR;
      inn[q] = solid ? FAR : 0;
    }
    this.spread(out);
    yield;
    this.spread(inn);
    for (let q = 0; q < N; q++) out[q] = out[q] ? (Math.sqrt(out[q]) - 0.5) * s : (0.5 - Math.sqrt(inn[q])) * s;
    this.d = out;
    this.hit = new Uint8Array(0);
  }
  /** Squared distances in cells, one direction after another (Felzenszwalb and Huttenlocher). */
  private spread(f: Float32Array) {
    const [a, b, c] = this.n;
    const L = Math.max(a, b, c);
    const g = new Float64Array(L);
    const v = new Int32Array(L);
    const z = new Float64Array(L + 1);
    const line = (at: number, by: number, n: number) => {
      for (let i = 0; i < n; i++) g[i] = f[at + i * by];
      let k = 0;
      v[0] = 0;
      z[0] = -Infinity;
      z[1] = Infinity;
      for (let q = 1; q < n; q++) {
        let s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) {
          k--;
          s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        }
        v[++k] = q;
        z[k] = s;
        z[k + 1] = Infinity;
      }
      k = 0;
      for (let q = 0; q < n; q++) {
        while (z[k + 1] < q) k++;
        f[at + q * by] = (q - v[k]) ** 2 + g[v[k]];
      }
    };
    for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) line(a * (j + b * k), 1, a);
    for (let k = 0; k < c; k++) for (let i = 0; i < a; i++) line(i + a * b * k, a, b);
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) line(i + a * j, a * b, c);
  }
  /** The distance to the nearest solid thing. Outside the mapped water it is that of the nearest edge. */
  at(x: number, y: number, z: number) {
    const D = this.d;
    const o = this.at0;
    const s = this.cell;
    const [a, b, c] = this.n;
    const u = clamp((x - o.x) / s, 0, a - 1.001);
    const v = clamp((y - o.y) / s, 0, b - 1.001);
    const w = clamp((z - o.z) / s, 0, c - 1.001);
    const i = u | 0;
    const j = v | 0;
    const k = w | 0;
    const p = u - i;
    const q = v - j;
    const r = w - k;
    const n = i + a * (j + b * k);
    const e = a * b;
    const m = (h: number) => D[h] + (D[h + 1] - D[h]) * p;
    const y0 = m(n) + (m(n + a) - m(n)) * q;
    const y1 = m(n + e) + (m(n + e + a) - m(n + e)) * q;
    return y0 + (y1 - y0) * r;
  }
  /** The way out: points straight away from the nearest solid thing. */
  away(p: THREE.Vector3, o: THREE.Vector3) {
    const e = this.cell;
    o.set(
      this.at(p.x + e, p.y, p.z) - this.at(p.x - e, p.y, p.z),
      this.at(p.x, p.y + e, p.z) - this.at(p.x, p.y - e, p.z),
      this.at(p.x, p.y, p.z + e) - this.at(p.x, p.y, p.z - e),
    );
    const l = o.length();
    return l > 1e-6 ? o.divideScalar(l) : o.set(0, 1, 0);
  }
}

/** The water an animal of this length wants around its middle. Large ones keep a wide berth. */
export const berth = (len: number) => len * 0.24 + Math.min(1.2, Math.max(0, len - 1) * 0.1);
/** What the steering needs to know about an animal. */
export interface Swimmer {
  p: THREE.Vector3;
  yaw: number;
  pitch: number;
  len: number;
  data: Record<string, number>;
}
const TURNS = [0, 0.35, -0.35, 0.75, -0.75, 1.25, -1.25, 1.9, -1.9, 2.7, -2.7];
const TILTS = [0, 0.38, -0.38];
const AHEAD = 6;
const tmp = new THREE.Vector3();

/** Turns the wish in `acc` towards the clearest way ahead. The animal follows, in its mind, the curve that it can really swim, and picks the way that stays clear and leads nearest to where it was going.
 * `rate` is how fast it can turn, in radians a second. `lo` and `hi` bound the height. Returns how much to slow down, 1 for not at all. */
export function steer(w: Field, f: Swimmer, acc: THREE.Vector3, sp: number, rate: number, think: boolean, lo: number, hi: number) {
  if (!w.any || sp <= 0) return 1;
  const need = berth(f.len);
  const here = w.at(f.p.x, f.p.y, f.p.z);
  const look = Math.max(f.len * 1.6, Math.min(sp * 7, f.len * 5)) + need * 0.5;
  if (here > look + need) {
    f.data.sk = 0;
    return 1;
  }
  if (think || f.data.sk === undefined || !f.data.sk) {
    const wy = Math.atan2(-acc.z, acc.x);
    const wp = clamp(Math.atan2(acc.y, Math.hypot(acc.x, acc.z) + sp * 0.35), -0.5, 0.5);
    const ds = look / AHEAD;
    const dt = ds / sp;
    let best = FAR;
    let by = wy;
    let bp = wp;
    let worst = 0;
    for (const t of TILTS)
      for (const d of TURNS) {
        const yaw = d ? f.yaw + d : wy;
        const pitch = t || (d ? f.pitch : wp);
        let cost =
          Math.abs(wrap(yaw - wy)) * 0.5 +
          Math.abs(wrap(yaw - f.yaw)) * 0.18 +
          Math.abs(pitch - wp) * 0.45 +
          (f.data.sk ? Math.abs(wrap(yaw - f.data.sy)) * 0.22 : 0);
        let y = f.yaw;
        let q = f.pitch;
        let X = f.p.x;
        let Y = f.p.y;
        let Z = f.p.z;
        let bad = 0;
        for (let k = 1; k <= AHEAD; k++) {
          y += clamp(wrap(yaw - y), -rate * dt, rate * dt);
          q += clamp(pitch - q, -0.5 * dt, 0.5 * dt);
          X += Math.cos(y) * Math.cos(q) * ds;
          Z -= Math.sin(y) * Math.cos(q) * ds;
          Y = clamp(Y + Math.sin(q) * ds, lo, hi);
          const g = w.at(X, Y, Z);
          const m = clamp(1 - g / need, 0, 2.5);
          const v = m * m * (5 - k * 0.45);
          cost += v;
          bad = Math.max(bad, g < need * 0.45 ? 1 - (k - 1) / AHEAD : 0);
          if (cost > best) break;
        }
        if (cost < best) {
          best = cost;
          by = yaw;
          bp = pitch;
          worst = bad;
        }
      }
    f.data.sk = best === FAR ? 0 : 1;
    f.data.sy = by;
    f.data.sp = bp;
    f.data.sl = 1 - 0.55 * worst;
    const m = clamp(1.35 - here / (look + need), 0, 1);
    f.data.sm = m;
  }
  const l = Math.max(acc.length(), sp * 0.5);
  const y = f.data.sy;
  const q = f.data.sp;
  acc.set(Math.cos(y) * Math.cos(q), Math.sin(q), -Math.sin(y) * Math.cos(q)).multiplyScalar(l);
  return f.data.sl;
}
/** A last soft push for an animal that is still too near. It moves less than a stroke does, so it never shows as a jump. */
export function ease(w: Field, f: Swimmer, sp: number, dt: number) {
  if (!w.any) return;
  const need = berth(f.len) * 0.72;
  const cy = Math.cos(f.yaw) * Math.cos(f.pitch);
  const sy = -Math.sin(f.yaw) * Math.cos(f.pitch);
  const ty = Math.sin(f.pitch);
  const most = Math.min(sp * 0.55 * dt, f.len * 0.012);
  for (const s of [0, 0.36, -0.36]) {
    const r = need * (s ? 0.55 : 1);
    tmp.set(f.p.x + cy * f.len * s, f.p.y + ty * f.len * s, f.p.z + sy * f.len * s);
    const d = w.at(tmp.x, tmp.y, tmp.z);
    if (d < r) {
      const k = Math.min(1, (r - d) / r) * most * (s ? 0.5 : 1);
      f.p.addScaledVector(w.away(tmp, tmp), k);
    }
  }
}
/** Moves a goal that lies in or against something solid out into open water. */
export function free(w: Field, p: THREE.Vector3, len: number) {
  if (!w.any) return;
  const need = berth(len) * 1.1;
  for (let i = 0; i < 6; i++) {
    const d = w.at(p.x, p.y, p.z);
    if (d >= need) return;
    p.addScaledVector(w.away(p, tmp), Math.max(need - d, w.cell * 0.6));
  }
}
/** Whether an animal of this length fits at a point. */
export const fits = (w: Field, p: THREE.Vector3, len: number) => !w.any || w.at(p.x, p.y, p.z) > berth(len) * 0.9;
