// Turns the outline of a photographed animal into a rounded mesh: fish from the side, rays from above.
import * as THREE from "three";
import { json } from "./assets.ts";

interface SideData {
  ar: number;
  top: number[];
  bot: number[];
  w: number[];
}
interface PlanData {
  ar: number;
  g: number;
  z: number[];
}
// Animals from packs bring their own outline in fish/<id>.json.
export const side = async (id: string): Promise<SideData> =>
  (await json<Record<string, SideData>>("fish/fish.json"))[id] ?? json(`fish/${id}.json`);
export const plan = async (id: string): Promise<PlanData> =>
  (await json<Record<string, PlanData>>("fish/plan.json"))[id] ?? json(`fish/${id}.json`);
/** aFin: 0 on the body, 1 on thin fins. aPec: which side a flapping pectoral fin is on, 0 elsewhere. */
function finish(P: number[], U: number[], F: number[], C: number[], I: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("aFin", new THREE.Float32BufferAttribute(F, 1));
  g.setAttribute("aPec", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
/** The back runs smoothly under the fins. The measured outline rises into them, which would make humps, so bumps shorter than a quarter of the body are taken off. */
export function smoothBack(d: SideData): SideData {
  const near = (a: number[], f: (...n: number[]) => number) =>
    a.map((_, i) => f(...a.slice(Math.max(0, i - Math.round(a.length / 8)), i + Math.round(a.length / 8) + 1)));
  const soft = (a: number[]) =>
    a.map((_, i) => {
      const n = a.slice(Math.max(0, i - 2), i + 3);
      return n.reduce((x, y) => x + y) / n.length;
    });
  const [up, down] = [Math.max, Math.min];
  const cut = (a: number[], one: typeof up, two: typeof up) => soft(near(near(a, one), two));
  return {
    ar: d.ar,
    top: cut(d.top, up, down).map((x, i) => up(x, d.top[i])),
    bot: cut(d.bot, down, up).map((x, i) => down(x, d.bot[i])),
    w: cut(d.w, down, up).map((x, i) => down(x, d.w[i])),
  };
}
/** Builds a rounded, closed body plus fins, thick at the root, from the outline measured in the photograph. Length 1, head towards +x. */
export function sideGeometry(d: SideData, pec: boolean, fine: 0 | 1 | 2) {
  if (fine < 2) {
    const n = fine ? 41 : 25;
    const m = d.top.length;
    const thin = (a: number[]) =>
      Array.from({ length: n }, (_, i) => {
        const x = (i / (n - 1)) * (m - 1);
        const k = Math.min(m - 2, Math.floor(x));
        return a[k] + (a[k + 1] - a[k]) * (x - k);
      });
    d = { ar: d.ar, top: thin(d.top), bot: thin(d.bot), w: thin(d.w) };
  }
  const P: number[] = [];
  const U: number[] = [];
  const F: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const N = d.top.length;
  const R = [8, 11, 14][fine];
  let cy = 0;
  let cw = 0;
  for (let i = 0; i < N; i++) {
    const h = d.bot[i] - d.top[i];
    cy += ((d.bot[i] + d.top[i]) / 2) * h;
    cw += h;
  }
  cy /= cw;
  const v = (u: number, t: number, z: number, f: number, m = 0) => {
    P.push(u - 0.5, (cy - t) * d.ar, z);
    U.push(u, t);
    F.push(f);
    C.push(0, 0, m);
  };
  const grid = (cols: number, rows: number, base: number, flip: boolean) => {
    for (let i = 0; i < cols - 1; i++)
      for (let j = 0; j < rows - 1; j++) {
        const a = base + i * rows + j;
        const b = a + rows;
        flip ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
      }
  };
  for (const s of [1, -1]) {
    const b0 = P.length / 3;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < R; j++) {
        const th = (j / (R - 1)) * Math.PI;
        const m = (d.top[i] + d.bot[i]) / 2;
        const h = (d.bot[i] - d.top[i]) / 2;
        v(i / (N - 1), m - Math.cos(th) * h, s * Math.sin(th) ** 0.85 * d.w[i] * 0.42, 0, m);
      }
    grid(N, R, b0, s > 0);
  }
  const g0 = finish(P, U, F, C, I);
  g0.computeVertexNormals();
  const nor = Array.from(g0.getAttribute("normal").array);
  // where the tail is thinner than a hair its faces have no direction of their own
  for (let i = 0; i < nor.length; i += 3)
    if (!(Math.hypot(nor[i], nor[i + 1], nor[i + 2]) > 0.5)) {
      nor[i] = nor[i + 1] = 0;
      nor[i + 2] = i < N * R * 3 ? 1 : -1;
    }
  // the two halves share their light along the back and the belly, so no seam shows there
  for (let i = 0; i < N; i++)
    for (const j of [0, R - 1]) {
      const a = (i * R + j) * 3;
      const b = a + N * R * 3;
      const x = nor[a] + nor[b];
      const y = nor[a + 1] + nor[b + 1];
      const l = Math.hypot(x, y);
      for (const k of [a, b]) {
        nor[k] = l > 0.01 ? x / l : 0;
        nor[k + 1] = l > 0.01 ? y / l : j ? -1 : 1;
        nor[k + 2] = 0;
      }
    }

  for (const top of [true, false])
    for (const s of [1, -1]) {
      const b0 = P.length / 3;
      for (let i = 0; i < N; i++) {
        const h = d.bot[i] - d.top[i];
        const room = top ? d.top[i] : 1 - d.bot[i];
        for (let j = 0; j < 6; j++) {
          const k = 1 - (1 - j / 5) ** 2;
          const off = room * (1 - k);
          const t = off - (j === 5 ? h * 0.08 : 0);
          v(i / (N - 1), top ? d.top[i] - t : d.bot[i] + t, s * d.w[i] * (0.004 + 0.075 * Math.exp(-off * d.ar * 28)), 1);
          P[P.length - 2] += (top ? -1 : 1) * Math.min(0.009, h * d.ar * 0.12);
          nor.push(0, top ? 0.25 : -0.4, s * (top ? 0.97 : 0.92));
        }
      }
      grid(N, 6, b0, top === s > 0);
    }
  if (pec) {
    const i = Math.round(N * 0.7);
    const u = i / (N - 1);
    const t = d.top[i] + (d.bot[i] - d.top[i]) * 0.62;
    const L = Math.min(0.13, (d.bot[i] - d.top[i]) * d.ar * 0.42);
    for (const s of [1, -1]) {
      const b0 = P.length / 3;
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 5; b++) {
          const x = a / 5;
          const y = b / 4 - 0.5;
          P.push(u - 0.5 - x * L, (cy - t) * d.ar + y * L * (0.35 + x * 0.9) - x * L * 0.25, s * d.w[i] * 0.47);
          U.push(x, b / 4);
          F.push(1);
          C.push(s, x * L, 1);
          nor.push(0, 0, s);
        }
      grid(6, 5, b0, s > 0);
    }
  }
  const g = finish(P, U, F, C, I);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** Rays and turtles: photographed from above, raised from a height map. */
/** How solid the photograph is at each point of an n by n grid, 0 to 1. */
function solidity(map: THREE.Texture, n: number): Float32Array | null {
  try {
    const c = document.createElement("canvas");
    const x = c.getContext("2d", { willReadFrequently: true });
    c.width = c.height = n * 2;
    if (!x) return null;
    x.drawImage(map.image as CanvasImageSource, 0, 0, n * 2, n * 2);
    const p = x.getImageData(0, 0, n * 2, n * 2).data;
    return Float32Array.from({ length: n * n }, (_, k) => {
      const i = (k % n) * 2;
      const j = Math.floor(k / n) * 2;
      const at = (a: number, b: number) => p[((j + b) * n * 2 + i + a) * 4 + 3];
      return (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 1020;
    });
  } catch {
    return null;
  }
}
/** Two shells from the height map of a photograph taken from above. They come together near the outline, and a narrow rim along it closes the body. */
export function planGeometry(d: PlanData, map: THREE.Texture) {
  const P: number[] = [];
  const U: number[] = [];
  const F: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const G = d.g;
  const n = G * 2;
  const a = solidity(map, n);
  const z = d.z.slice();
  const UP = 0.8;
  const DOWN = 0.42;
  const clear = (u: number, t: number) => {
    if (!a) return 1;
    const x = THREE.MathUtils.clamp(u * n - 0.5, 0, n - 1.001);
    const y = THREE.MathUtils.clamp(t * n - 0.5, 0, n - 1.001);
    const i = Math.floor(x);
    const j = Math.floor(y);
    const p = x - i;
    const q = y - j;
    const k = j * n + i;
    return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + n] * (1 - p) + a[k + n + 1] * p) * q;
  };
  const v = (u: number, t: number, h: number, f: number) => {
    P.push(u - 0.5, h, (t - 0.5) * d.ar);
    U.push(u, t);
    F.push(f);
    C.push(0, 0, 0);
  };
  const near = 5;
  const solid = z.map((_, k) => clear((k % G) / (G - 1), Math.floor(k / G) / (G - 1)) > 0.5);
  if (a)
    for (let k = 0; k < z.length; k++) {
      const i = k % G;
      const j = Math.floor(k / G);
      let far = near;
      for (let y = -near; y <= near; y++)
        for (let x = -near; x <= near; x++) {
          const X = i + x;
          const Y = j + y;
          if (X < 0 || Y < 0 || X >= G || Y >= G || !solid[Y * G + X]) far = Math.min(far, Math.hypot(x, y * d.ar));
        }
      z[k] *= 0.3 + 0.7 * Math.sqrt(1 - (1 - far / near) ** 2);
    }
  for (const s of [1, -1]) {
    const b0 = P.length / 3;
    for (let i = 0; i < G; i++)
      for (let j = 0; j < G; j++) v(i / (G - 1), j / (G - 1), s * z[j * G + i] * (s > 0 ? UP : DOWN), s < 0 ? 1 : 0);
    for (let i = 0; i < G - 1; i++)
      for (let j = 0; j < G - 1; j++) {
        const a = b0 + i * G + j;
        const b = a + G;
        s > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  const g0 = finish(P, U, F, C, I);
  g0.computeVertexNormals();
  const nor = Array.from(g0.getAttribute("normal").array);
  // the height of the shell exactly as its triangles run
  const high = (u: number, t: number) => {
    const x = Math.min(u * (G - 1), G - 1.001);
    const y = Math.min(t * (G - 1), G - 1.001);
    const i = Math.floor(x);
    const j = Math.floor(y);
    const p = x - i;
    const q = y - j;
    const k = j * G + i;
    return p + q < 1
      ? z[k] + (z[k + 1] - z[k]) * p + (z[k + G] - z[k]) * q
      : z[k + G + 1] + (z[k + G] - z[k + G + 1]) * (1 - p) + (z[k + 1] - z[k + G + 1]) * (1 - q);
  };
  if (a)
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const k = j * n + i;
        const c: [number, number, number][] = [
          [i, j, a[k]],
          [i + 1, j, a[k + 1]],
          [i + 1, j + 1, a[k + n + 1]],
          [i, j + 1, a[k + n]],
        ];
        const cut: [number, number][] = [];
        c.forEach((p, m) => {
          const q = c[(m + 1) % 4];
          if (p[2] > 0.5 !== q[2] > 0.5) {
            const w = (0.5 - p[2]) / (q[2] - p[2]);
            cut.push([(p[0] + (q[0] - p[0]) * w + 0.5) / n, (p[1] + (q[1] - p[1]) * w + 0.5) / n]);
          }
        });
        for (let m = 0; m + 1 < cut.length; m += 2) {
          let p = cut[m];
          let q = cut[m + 1];
          const slope = (u: number, t: number) => {
            const e = 1.5 / n;
            const x = clear(u + e, t) - clear(u - e, t);
            const y = (clear(u, t + e) - clear(u, t - e)) / d.ar;
            const l = Math.hypot(x, y) || 1;
            return [x / l, y / l];
          };
          const [x, y] = slope((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
          if ((q[1] - p[1]) * d.ar * x - (q[0] - p[0]) * y > 0) [p, q] = [q, p];
          const b0 = P.length / 3;
          for (const e of [p, q]) {
            const [ex, ey] = slope(e[0], e[1]);
            const h = high(e[0], e[1]) + 0.0012;
            for (const [up, f] of [
              [h * UP, 0],
              [(h * (UP - DOWN)) / 2, 0],
              [(h * (UP - DOWN)) / 2, 1],
              [-h * DOWN, 1],
            ]) {
              v(e[0], e[1], up, f);
              U[U.length - 2] += (ex * 1.6) / n;
              U[U.length - 1] += (ey * 1.6) / n / d.ar;
              const t = up > h * 0.5 ? 0.6 : up < 0 ? -0.6 : 0;
              nor.push(-ex * Math.sqrt(1 - t * t), t, -ey * Math.sqrt(1 - t * t));
            }
          }
          for (const r of [0, 2]) I.push(b0 + r, b0 + r + 1, b0 + r + 4, b0 + r + 1, b0 + r + 5, b0 + r + 4);
        }
      }
  const g = finish(P, U, F, C, I);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
