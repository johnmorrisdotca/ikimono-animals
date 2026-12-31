import * as THREE from "three";
import { OTHERS } from "./bodies-others.ts";
import { WHALES } from "./bodies-whales.ts";
import { type Body, hex, type Look, mix, type RGB, ss } from "./body-parts.ts";
export { type Body, hex, fluke } from "./body-parts.ts";

/**
 * The bodies made from sections and fins, by the animal's id.
 *
 * @example
 * ```ts
 * import { BODIES } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log("orca" in BODIES);
 * ```
 */
export const BODIES: Record<string, Body> = { ...WHALES, ...OTHERS };
/** Smooth width along a fin, without steps between the given points. */
function chordAt(c: number[], i: number, t: number) {
  const a = c[Math.max(0, i - 1)];
  const b = c[i];
  const d = c[i + 1];
  const e = c[Math.min(c.length - 1, i + 2)];
  return Math.max(0.002, 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t));
}
/**
 * Builds the shape of a body, one unit long with its head towards +x.
 *
 * @param id - One of `BODIES`.
 * @param stand - Bends the neck, so that a penguin can stand upright on the ice.
 * @returns A new geometry, with its colours painted on.
 * @example
 * ```ts
 * import { bodyGeometry } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const orca = bodyGeometry("orca");
 * console.log(orca.getAttribute("position").count > 1000);
 * ```
 */
export function bodyGeometry(id: string, stand = false): THREE.BufferGeometry {
  const B = BODIES[id];
  const P: number[] = [];
  const C: number[] = [];
  const F: number[] = [];
  const I: number[] = [];
  const sec = B.sections;
  const x0 = sec[0][0];
  const x1 = sec[sec.length - 1][0];
  const cur = [1, 2, 3].map(
    (k) =>
      new THREE.CatmullRomCurve3(
        sec.map((q) => new THREE.Vector3(q[0], q[k], 0)),
        false,
        "centripetal",
      ),
  );
  const pts = cur.map((c) => c.getPoints(400));
  const at = (k: number, s: number) => {
    const a = pts[k];
    let lo = 0;
    let hi = a.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      a[m].x < s ? (lo = m) : (hi = m);
    }
    const t = (s - a[lo].x) / Math.max(1e-6, a[hi].x - a[lo].x);
    return a[lo].y + (a[hi].y - a[lo].y) * t;
  };
  const put = (p: THREE.Vector3, col: RGB, f: [number, number, number, number]) => {
    P.push(p.x, p.y, p.z);
    C.push(...col);
    F.push(...f);
  };
  const CAP = 5;
  const N = 150 + CAP;
  const M = 64;
  const l: Look = { p: new THREE.Vector3(), s: 0, v: 0, part: 0, t: 0, under: 0 };
  for (let i = 0; i <= N; i++) {
    const e = Math.max(0, CAP - i) / CAP;
    const cs = Math.sqrt(1 - e * e);
    const q = Math.max(0, i - CAP) / (N - CAP);
    const s = x0 + (x1 - x0) * (q < 0.5 ? q * q * 1.2 + q * 0.4 : 1 - (1 - q) * 1.0);
    const S = Math.min(x1, Math.max(x0, q < 0.5 ? s * 1 : s));
    const top = at(0, S);
    const bot = at(1, S);
    const hw = at(2, S);
    const cy = (top + bot) / 2;
    const hh = ((top - bot) / 2) * cs;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      const sy = Math.sin(a);
      const sz = Math.cos(a);
      l.p.set(0.5 - S + e * Math.min(hw, (top - bot) / 2) * 0.7, cy + hh * sy, hw * cs * sz);
      l.s = S;
      l.v = sy;
      l.part = 0;
      l.t = 0;
      put(l.p, B.paint(l), [0, 0, 0, 0]);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = a + M + 1;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  for (const f of B.fins)
    for (const side of f.pair ? [1, -1] : [1]) {
      const E = new THREE.CatmullRomCurve3(
        f.edge.map((e) => new THREE.Vector3(e[0], e[1], e[2] * side)),
        false,
        "centripetal",
      );
      const n = 40;
      const m = 20;
      const b0 = P.length / 3;
      const dir = new THREE.Vector3(...(f.dir ?? [-1, 0, 0])).normalize();
      if (f.dir) dir.z *= side;
      const root = E.getPoint(0);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const le = E.getPoint(t);
        const tan = E.getTangent(t);
        const nor = new THREE.Vector3().crossVectors(tan, dir).normalize().multiplyScalar(side);
        const k = t * (f.chord.length - 1);
        const q = Math.min(f.chord.length - 2, Math.floor(k));
        const c = chordAt(f.chord, q, k - q);
        for (let j = 0; j <= m; j++) {
          const a = (j / m) * Math.PI * 2;
          const u = 0.5 - 0.5 * Math.cos(a);
          const th =
            (a < Math.PI ? 1 : -1) *
            f.thick *
            c *
            2.2 *
            (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4) *
            (1 - t * 0.35);
          l.p
            .copy(le)
            .addScaledVector(dir, u * c)
            .addScaledVector(nor, th);
          l.s = 0.5 - l.p.x;
          l.part = f.part;
          l.t = t;
          const up = a < Math.PI ? nor.y : -nor.y;
          l.under = f.part === 3 ? 0 : ss(0.05, -0.05, up);
          l.v = 0;
          put(l.p, B.paint(l), [f.part, root.y, root.z, f.pair ? side : 0]);
        }
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const a = b0 + i * (m + 1) + j;
          const b = a + m + 1;
          side > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
  const ball = (x: number, y: number, z: number, r: number, col: RGB, sx = 1, sy = 1) => {
    const g = new THREE.SphereGeometry(r, 14, 10);
    const b0 = P.length / 3;
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) put(new THREE.Vector3(x + p.getX(i) * sx, y + p.getY(i) * sy, z + p.getZ(i)), col, [4, 0, 0, 0]);
    g.index!.array.forEach((i) => I.push(i + b0));
  };
  for (const z of [1, -1]) {
    const S = B.eye[0];
    const top = at(0, S);
    const bot = at(1, S);
    const cy = (top + bot) / 2;
    const dy = (B.eye[1] - cy) / ((top - bot) / 2);
    const w = at(2, S) * Math.sqrt(Math.max(0.05, 1 - dy * dy));
    ball(0.5 - S, B.eye[1], z * (w - B.eye[3] * 0.35), B.eye[3], [0.004, 0.004, 0.005]);
  }
  if (B.beak) {
    const { len, r, color, drop = 0 } = B.beak;
    const y = (at(0, x0 + 0.008) + at(1, x0 + 0.008)) / 2;
    const b0 = P.length / 3;
    const bx = 0.5 - x0 - 0.012;
    const col = hex(color);
    for (let i = 0; i <= 14; i++)
      for (let j = 0; j <= 14; j++) {
        const t = i / 14;
        const a = (j / 14) * 6.2832;
        const q = r * (1 - t) ** 0.62;
        const seam = Math.abs(Math.sin(a)) < 0.18;
        put(
          new THREE.Vector3(bx + len * t, y + Math.sin(a) * q * 1.1 + drop * t * t, Math.cos(a) * q * 0.8),
          seam ? mix(col, id === "emperor_p" ? hex("#e08a4a") : [0, 0, 0], 0.7) : col,
          [4, 0, 0, 0],
        );
      }
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 14; j++) {
        const a = b0 + i * 15 + j;
        const b = a + 15;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
  }
  if (stand)
    for (let i = 0; i < P.length; i += 3) {
      // hinge the head at the neck, fold the flippers, then stand it up
      let x = P[i];
      let y = P[i + 1];
      let z = P[i + 2];
      const part = F[(i / 3) * 4];
      const sd = F[(i / 3) * 4 + 3];
      if (part === 1) {
        const ry = F[(i / 3) * 4 + 1];
        const rz = F[(i / 3) * 4 + 2];
        const a = -1.25 * sd;
        const dy = y - ry;
        const dz = z - rz;
        y = ry + dy * Math.cos(a) + dz * Math.sin(a);
        z = rz + dz * Math.cos(a) - dy * Math.sin(a) + sd * 0.035;
      }
      if (part === 2) {
        const d = -0.36 - x;
        x = -0.418 + (y + 0.04) * 1.5;
        y = 0.01 - Math.max(0, d) * 1.35;
        z = sd * 0.048 + (z - sd * 0.028) * 2.6;
      } else if (part === 0 && x < -0.2) {
        const d = -0.2 - x;
        x = -0.2 - d * 0.76;
        const fat = 1 + (10.5 * d * d) / (d + 0.11);
        z *= fat;
        y = y * fat + d * d * 0.5;
      }
      const px = 0.3;
      const len = 0.13;
      const k = ss(px, px + len, x) * 1.35;
      if (x > px) {
        const dx = x - px;
        const dy = y;
        const f = Math.min(1, dx / len);
        const a = k;
        x = px + dx * Math.cos(a * f * 0.8) + dy * Math.sin(a) * 1;
        y = dy * Math.cos(a) - dx * Math.sin(a * 0.72);
      }
      P[i] = -y;
      P[i + 1] = x - 0.07;
      P[i + 2] = -z;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("aFin", new THREE.Float32BufferAttribute(F, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  // close the seam left by the texture-free wrap
  const nm = g.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i <= N; i++) {
    const a = i * (M + 1);
    const b = a + M;
    for (const k of ["X", "Y", "Z"] as const) {
      const v = (nm[`get${k}`](a) + nm[`get${k}`](b)) / 2;
      nm[`set${k}`](a, v);
      nm[`set${k}`](b, v);
    }
  }
  return g;
}
/**
 * Leaves out triangles, for a body that is small on the screen: every second slice (all of them on the head, where the markings are fine)
 * and every second point around it.
 *
 * @param g - What `bodyGeometry` made.
 * @param id - The same id.
 * @returns A geometry that shares the points and has fewer triangles.
 * @example
 * ```ts
 * import { bodyGeometry, thinBody } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const full = bodyGeometry("orca");
 * const thin = thinBody(full, "orca");
 * console.log(thin.index!.count < full.index!.count);
 * ```
 */
export function thinBody(g: THREE.BufferGeometry, id: string): THREE.BufferGeometry {
  const old = g.index!.array;
  const fins = BODIES[id].fins.reduce((n, f) => n + (f.pair ? 2 : 1), 0);
  const t = 155 * 64 * 6;
  const end = t + fins * 4800;
  if (old.length < end || g.getAttribute("position").count < 156 * 65 + fins * 861) return g;
  const I: number[] = [];
  const grid = (o: number, rows: number, cols: number, dr: (i: number) => number, start: number) => {
    const flip = old[start + 1] === o + 1;
    for (let i = 0; i < rows; ) {
      const q = Math.min(dr(i), rows - i);
      for (let j = 0; j < cols; j += 2) {
        const a = o + i * (cols + 1) + j;
        const b = a + q * (cols + 1);
        if (flip) I.push(a, a + 2, b, b, a + 2, b + 2);
        else I.push(a, b, a + 2, b, b + 2, a + 2);
      }
      i += q;
    }
  };
  grid(0, 155, 64, (i) => (i < 48 ? 1 : 2), 0);
  for (let f = 0; f < fins; f++) grid(156 * 65 + f * 861, 40, 20, () => 2, t + f * 4800);
  for (let i = end; i < old.length; i++) I.push(old[i]);
  g.setIndex(I);
  return g;
}
