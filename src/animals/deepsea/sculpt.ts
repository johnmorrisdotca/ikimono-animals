import * as THREE from 'three';

/**
 * Sculpting tools for animals that no photograph can supply: smooth distance-field bodies, membranes, tubes and beads,
 * gathered into one geometry. Length is about 1, head towards +x, up is +y.
 */
export type V3 = [number, number, number];
/** part and weight choose the movement in the shader; py and pz are the root of a moving part. */
export interface Paint { c: V3; g?: V3; al?: number; part?: number; w?: number; py?: number; pz?: number }
export type Field = (x: number, y: number, z: number) => number;

export const rgb = (h: string): V3 => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mix = (a: V3, b: V3, k: number): V3 => { k = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
/** A rounded cone between two points. */
export const cone = (x: number, y: number, z: number, a: V3, b: V3, ra: number, rb: number) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };
export const path = (pts: V3[]) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
/** Distance to a bent tube of steady thickness. */
export const along = (curve: THREE.CatmullRomCurve3, n = 10) => { const p = curve.getPoints(n).map(v => v.toArray() as V3); return (x: number, y: number, z: number) => { let d = 1e9; for (let i = 0; i < n; i++) d = Math.min(d, cone(x, y, z, p[i], p[i + 1], 0, 0)); return d; }; };
/** Looks up a table of [s, ...values] with smooth steps between rows. */
export const table = (rows: number[][]) => { const c = rows[0].slice(1).map((_, k) => new THREE.CatmullRomCurve3(rows.map(r => new THREE.Vector3(r[0], r[k + 1], 0)), false, 'centripetal').getPoints(300)); return (k: number, s: number) => { const a = c[k]; let lo = 0, hi = a.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m].x < s) lo = m; else hi = m; } const t = Math.max(0, Math.min(1, (s - a[lo].x) / Math.max(1e-6, a[hi].x - a[lo].x))); return a[lo].y + (a[hi].y - a[lo].y) * t; }; };

export class Sculpt {
  P: number[] = []; N: number[] = []; C: number[] = []; G: number[] = []; A: number[] = []; L: number[] = []; I: number[] = [];
  get n() { return this.P.length / 3; }
  add(p: ArrayLike<number>, n: ArrayLike<number>, m: Paint) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(...m.c); this.G.push(...(m.g ?? [0, 0, 0])); this.A.push(m.part ?? 0, m.w ?? 0, m.py ?? 0, m.pz ?? 0); this.L.push(m.al ?? 1); }
  /** Skins a distance field, visiting only the space near its surface. */
  field(f: Field, lo: V3, hi: V3, h: number, paint: (p: V3, n: V3) => Paint) {
    const B = 6, D = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h / B) * B + 1), [X, Y, Z] = D, V = new Float32Array(X * Y * Z).fill(NaN), id = (i: number, j: number, k: number) => i + X * (j + Y * k), skip = B * h * .87 * 1.35;
    for (let c = 0; c < Z - 1; c += B) for (let b = 0; b < Y - 1; b += B) for (let a = 0; a < X - 1; a += B) {
      if (Math.abs(f(lo[0] + (a + B / 2) * h, lo[1] + (b + B / 2) * h, lo[2] + (c + B / 2) * h)) > skip) continue;
      for (let k = c; k <= c + B; k++) for (let j = b; j <= b + B; j++) for (let i = a; i <= a + B; i++) { const q = id(i, j, k); if (Number.isNaN(V[q])) V[q] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); }
    }
    const cell = new Map<number, number>(), e = h * .5;
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      const v0 = V[id(i, j, k)]; if (Number.isNaN(v0)) continue; let neg = 0, c = 0, sx = 0, sy = 0, sz = 0; const v: number[] = [];
      for (let q = 0; q < 8; q++) { const d = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) neg++; } if (!neg || neg === 8 || v.some(Number.isNaN)) continue;
      for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const r = q | b; if (v[q] < 0 !== v[r] < 0) { const t = v[q] / (v[q] - v[r]); c++; sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); } }
      const p: V3 = [lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h], g: V3 = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l;
      cell.set(id(i, j, k), this.n); this.add(p, g, paint(p, g));
    }
    const quad = (a?: number, b?: number, c?: number, d?: number, flip?: boolean) => { if (a === undefined || b === undefined || c === undefined || d === undefined) return; if (flip) this.I.push(a, c, b, a, d, c); else this.I.push(a, b, c, a, c, d); };
    for (const q of cell.keys()) { const i = q % X, j = Math.floor(q / X) % Y, k = Math.floor(q / X / Y), a = V[q] < 0, g = (x: number, y: number, z: number) => cell.get(id(i - x, j - y, k - z));
      if (j && k && a !== V[id(i + 1, j, k)] < 0) quad(g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0), !a); if (i && k && a !== V[id(i, j + 1, k)] < 0) quad(g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1), !a); if (i && j && a !== V[id(i, j, k + 1)] < 0) quad(g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0), !a); }
  }
  /** A surface over u and v, both 0..1. */
  sheet(nu: number, nv: number, pos: (u: number, v: number) => V3, paint: (u: number, v: number, p: V3) => Paint, flip = false) {
    const b0 = this.n, e = 1e-3, s = flip ? -1 : 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = pos(u, v), a = pos(Math.min(1, u + e), v), b = pos(Math.max(0, u - e), v), c = pos(u, Math.min(1, v + e)), d = pos(u, Math.max(0, v - e));
      const x1 = a[0] - b[0], y1 = a[1] - b[1], z1 = a[2] - b[2], x2 = c[0] - d[0], y2 = c[1] - d[1], z2 = c[2] - d[2]; let n: V3 = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const l = Math.hypot(...n); n = l < 1e-12 ? [0, 1, 0] : [n[0] / l * s, n[1] / l * s, n[2] / l * s]; this.add(p, n, paint(u, v, p)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b0 + i * (nv + 1) + j, b = a + nv + 1; if (flip) this.I.push(a, a + 1, b, b, a + 1, b + 1); else this.I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  tube(curve: THREE.CatmullRomCurve3, r: (t: number) => number, n: number, m: number, paint: (t: number) => Paint) {
    const F = curve.computeFrenetFrames(n), b0 = this.n; for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPointAt(t), q = r(t), k = paint(t); for (let j = 0; j <= m; j++) { const a = j / m * 6.28318, d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); this.add([p.x + d.x * q, p.y + d.y * q, p.z + d.z * q], [d.x, d.y, d.z], k); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b0 + i * (m + 1) + j, b = a + m + 1; this.I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  ball(c: V3, r: number | V3, m: Paint | ((n: V3) => Paint), q = 12) { const R: V3 = typeof r === 'number' ? [r, r, r] : r; const g = new THREE.SphereGeometry(1, q, Math.ceil(q * .7)), p = g.getAttribute('position'), b0 = this.n; for (let i = 0; i < p.count; i++) { const n: V3 = [p.getX(i), p.getY(i), p.getZ(i)]; this.add([c[0] + n[0] * R[0], c[1] + n[1] * R[1], c[2] + n[2] * R[2]], n, typeof m === 'function' ? m(n) : m); } for (const i of g.index!.array) this.I.push(i + b0); g.dispose(); }
  /** A membrane held out by rays. root(u) and tip(u) run along the fin; edges between the rays are scalloped. */
  fin(o: { root: (u: number) => V3; tip: (u: number) => V3; rays: number; color: V3; ray: V3; al?: number; part?: number; py?: number; pz?: number; ragged?: number; bow?: number; nv?: number }) {
    const nu = o.rays * 6; this.sheet(nu, o.nv ?? 12, (u, v) => { const a = o.root(u), b = o.tip(u), k = Math.abs(((u * o.rays) % 1) - .5) * 2, w = v * (1 - (1 - k * k) * (o.ragged ?? .14)), z = (o.bow ?? 0) * Math.sin(v * 3.1) * Math.sin(u * 5); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w + z]; },
      (u, v) => { const k = Math.abs(((u * o.rays) % 1) - .5) * 2, r = ss(.30, .85, k); return { c: mix(o.color, o.ray, r), al: ((o.al ?? .5) + (1 - (o.al ?? .5)) * r) * (1 - .35 * v), part: o.part ?? 7, w: v, py: o.py, pz: o.pz }; });
  }
  /** Moves a point onto the skin of a field. */
  static onto(f: Field, p: V3): { p: V3; n: V3 } { const q: V3 = [...p], e = .003; let n: V3 = [0, 1, 0]; for (let i = 0; i < 12; i++) { const g: V3 = [f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)], l = Math.hypot(...g) || 1, d = f(...q); n = [g[0] / l, g[1] / l, g[2] / l]; q[0] -= n[0] * d * .9; q[1] -= n[1] * d * .9; q[2] -= n[2] * d * .9; } return { p: q, n }; }
  geometry(scale = 1, move: V3 = [0, 0, 0]) {
    const g = new THREE.BufferGeometry(), P = Float32Array.from(this.P, (v, i) => (v + move[i % 3]) * scale), A = Float32Array.from(this.A, (v, i) => i % 4 === 2 ? (v + move[1]) * scale : i % 4 === 3 ? v * scale : v);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.G, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aAl', new THREE.Float32BufferAttribute(this.L, 1)); g.setIndex(this.I); return g;
  }
}
