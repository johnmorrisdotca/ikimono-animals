// What the shapes of the deep sea share.
import type * as THREE from "three";
import type { Shoal } from "../../engine/index.ts";
import { type Paint, rgb, type Sculpt, table, type V3 } from "./sculpt.ts";

/** Deep-sea animals, sculpted in code. Their lights are real light sources in the picture: brighter than white, so they bloom. */
export type Fish = Shoal["fish"][number];
export interface Made {
  geo: THREE.BufferGeometry;
  mode: 0 | 1 | 2 | 3;
  /** 0 velvet skin, 1 silver scales, 2 jelly, 3 shell */
  kind: 0 | 1 | 2 | 3;
  rough: number;
  hinge?: [number, number];
  lure?: V3;
  lureColor?: V3;
  rim?: number;
}
export const PH: V3 = [0.35, 2.2, 5.2];
export const noise = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const mirror = (p: V3, s: number): V3 => [p[0], p[1], p[2] * s];
/** Body through measured cross-sections: [distance from the nose, top, bottom, half width]. */
export function loft(S: Sculpt, rows: number[][], paint: (s: number, v: number, p: V3) => Paint, nx = 90, m = 36) {
  const t = table(rows);
  const end = rows[rows.length - 1][0];
  S.sheet(
    nx,
    m,
    (u, v) => {
      const s = end * u * (0.55 + 0.45 * u);
      const a = v * Math.PI * 2;
      const T = t(0, s);
      const B = t(1, s);
      return [0.5 - s, (T + B) / 2 + ((T - B) / 2) * Math.sin(a), t(2, s) * Math.cos(a)];
    },
    (_, v, p) => paint(0.5 - p[0], Math.sin(v * Math.PI * 2), p),
    true,
  );
  return (s: number, y: number) => {
    const T = t(0, s);
    const B = t(1, s);
    const q = Math.max(-1, Math.min(1, (y - (T + B) / 2) / ((T - B) / 2)));
    return t(2, s) * Math.sqrt(1 - q * q);
  };
}
export function eye(S: Sculpt, c: V3, r: number, s: number, iris: string, tilt = 0) {
  S.ball(
    c,
    [r, r, r * 0.62],
    (n) => {
      const k = n[2] * s * Math.cos(tilt) + n[1] * Math.sin(tilt);
      return { c: k > 0.8 ? [0.003, 0.005, 0.01] : k > 0.4 ? rgb(iris) : rgb("#20262c") };
    },
    20,
  );
}
