// Small sums the sculpted animals share: colours, curves and steps.
import * as THREE from "three";

/**
 * Soft, jointed animals. A species describes its skin once, attached to chains of bones, and then
 * poses the bones of every individual on each step. The bones travel to the GPU in one small texture.
 * In a bone's own frame +x runs along the chain, +y is up and +z is to the side. Lengths are in body lengths.
 */
export type RGB = [number, number, number];
export type V3 = [number, number, number];
export const rgb = (h: string): RGB => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
export const mixc = (a: RGB, b: RGB, k: number): RGB => {
  k = Math.max(0, Math.min(1, k));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = THREE.MathUtils.lerp,
  clamp = THREE.MathUtils.clamp;
/** Smooth curve through [position, value] pairs. */
export function curve(pts: [number, number][]) {
  const n = pts.length;
  const m = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    return i === 0 || i === n - 1 || (p[1] - a[1]) * (b[1] - p[1]) <= 0 ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (pts[i + 1][0] < x) i++;
    const h = pts[i + 1][0] - pts[i][0];
    const t = (x - pts[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
