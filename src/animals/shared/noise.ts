import * as THREE from "three";

const h3 = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const s1 = (t: number) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;
export function noise(x: number, y: number, z: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = s1(x - i);
  const v = s1(y - j);
  const w = s1(z - k);
  const g = (a: number, b: number, c: number) => h3(i + a, j + b, k + c);
  return lerp(
    lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v),
    lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v),
    w,
  );
}
