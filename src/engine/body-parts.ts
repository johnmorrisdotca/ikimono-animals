// The parts a sculpted body is described with: sections, fins and colours.
import * as THREE from "three";

/**
 * Whales, seals, penguins and otters. These are sculpted here rather than cut from photographs:
 * a smooth skin through measured cross-sections, foil-shaped fins, and markings painted per point.
 * Length is 1, nose at +x, up is +y.
 */
export type RGB = [number, number, number];
type Section = [s: number, top: number, bottom: number, half: number];
interface Fin {
  part: number;
  /** leading edge from root to tip, for the left side */
  edge: [number, number, number][];
  chord: number[];
  thick: number;
  pair?: boolean;
  /** chord direction */
  dir?: [number, number, number];
}
export interface Look {
  p: THREE.Vector3;
  s: number;
  /** -1 belly .. 1 back */
  v: number;
  part: number;
  t: number;
  under: number;
}
/**
 * A body made from cross-sections and fins, and the function that paints it.
 *
 * @example
 * ```ts
 * import { BODIES, type Body } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const orca: Body = BODIES.orca;
 * console.log(orca.sections.length, orca.fins.length);
 * ```
 */
export interface Body {
  sections: Section[];
  fins: Fin[];
  eye: [number, number, number, number];
  paint(l: Look): RGB;
  mode: 0 | 1 | 2;
  rough: number;
  mottle: number;
  beak?: { len: number; r: number; color: string; drop?: number };
  /** How supple it is: strength of the swimming wave, how far the body curls into a turn, how far the neck turns, and where along the body the neck ends. */
  flex?: {
    wave?: number;
    turn?: number;
    neck?: number;
    until?: number;
  };
}
/**
 * Turns a CSS colour into the three numbers that a body is painted with.
 *
 * @param h - Such as `#0b0e12`.
 * @returns Red, green and blue from 0 to 1, in linear light.
 * @example
 * ```ts
 * import { hex } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(hex("#ffffff"));
 * ```
 */
export const hex = (h: string): RGB => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
export const mix = (a: RGB, b: RGB, k: number): RGB => {
  k = Math.max(0, Math.min(1, k));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const oval = (l: Look, x: number, y: number, rx: number, ry: number, tilt = 0, soft = 0.25) => {
  const dx = l.s - x;
  const dy = l.p.y - y;
  const c = Math.cos(tilt);
  const q = Math.sin(tilt);
  return 1 - ss(1 - soft, 1 + soft, Math.hypot((dx * c + dy * q) / rx, (-dx * q + dy * c) / ry));
};
const h3 = (x: number, y: number, z: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
export const noise = (p: THREE.Vector3, f: number) => {
  const x = p.x * f;
  const y = p.y * f;
  const z = p.z * f;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = ss(0, 1, x - i);
  const v = ss(0, 1, y - j);
  const w = ss(0, 1, z - k);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  const g = (a: number, b: number, c: number) => h3(i + a, j + b, k + c);
  return L(
    L(L(g(0, 0, 0), g(1, 0, 0), u), L(g(0, 1, 0), g(1, 1, 0), u), v),
    L(L(g(0, 0, 1), g(1, 0, 1), u), L(g(0, 1, 1), g(1, 1, 1), u), v),
    w,
  );
};
/**
 * The tail of a whale or dolphin, as a fin for a `Body`.
 *
 * @param w - Half its width, in body lengths.
 * @param c - How long it is at the middle, in body lengths.
 * @param x - Where it joins the body, from -0.5 at the tail to 0.5 at the nose.
 * @returns The fin.
 * @example
 * ```ts
 * import { fluke } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(fluke(0.12, 0.08).edge.length);
 * ```
 */
export const fluke = (w: number, c: number, x = -0.455): Fin => ({
  part: 2,
  pair: true,
  edge: [
    [x + 0.02, 0, 0],
    [x - 0.005, 0, w * 0.35],
    [x - 0.04, 0, w * 0.75],
    [x - 0.075, 0, w],
  ],
  chord: [c, c * 0.85, c * 0.42, 0.004],
  thick: 0.11,
});
export const INK = hex("#0b0e12");
export const WHITE = hex("#e9eeee");
