import * as THREE from "three";

const lerp = THREE.MathUtils.lerp;
const s1 = (t: number) => t * t * (3 - 2 * t);
/** Smooth curve through [x, y] points. */
export function curve(p: [number, number][]) {
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++)
      if (x <= p[i][0]) {
        const a = p[i - 1];
        const b = p[i];
        return lerp(a[1], b[1], s1((x - a[0]) / (b[0] - a[0])));
      }
    return p[p.length - 1][1];
  };
}
