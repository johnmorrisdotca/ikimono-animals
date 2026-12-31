import { hex } from "../../engine/index.ts";

export type RGB = [number, number, number];
/** GLSL's smoothstep, with the edges first. */
export const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const blend = (a: RGB, b: RGB, k: number): RGB => {
  k = Math.max(0, Math.min(1, k));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const tone = (h: string) => hex(h) as RGB;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
