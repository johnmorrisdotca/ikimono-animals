// What the crabs, shrimps and lobsters share.
import * as THREE from "three";
import { texture } from "../../engine/index.ts";
import { col, flat, LEG, type Paint, type Rig, TEX, type V3 } from "./rig.ts";

export const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, THREE.MathUtils.clamp(k, 0, 1));
export const S = THREE.MathUtils.smoothstep;
export const BLACK = flat("#07080a");
export const tex = (n: string) => Promise.all([texture(`${TEX}${n}.webp`), texture(`${TEX}${n}_n.webp`, { srgb: false })]);
/** A jointed walking leg from hip to toe with swollen joints. */
export function leg(r: Rig, hip: V3, knee: V3, wrist: V3, toe: V3, th: number, phase: number, side: number, paint: Paint, flatten = 1.5) {
  r.tube(
    [hip, knee, wrist, toe],
    [
      [0.75, 0.5],
      [1, 0.8],
      [1.05, 0.85],
      [0.62, 0.55],
      [0.9, 0.7],
      [0.8, 0.65],
      [0.55, 0.5],
      [0.6, 0.5],
      [0.35, 0.3],
      [0.06, 0.06],
    ].map(([a, b]) => [a * th * flatten, b * th] as [number, number]),
    { kind: LEG, phase, side, w: (t) => S(t, 0, 1), paint, sides: 7, steps: 18, smooth: false },
  );
}
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5;
  return x - Math.floor(x);
};
export const under = col("#e9d9bd");
