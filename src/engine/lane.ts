import type { World } from "./shoal.ts";

/** The sideways limits for an animal of this length. */
export function lane(w: World, len: number): [number, number] {
  const need = len * 1.3;
  const mid = (w.min.x + w.max.x) / 2;
  const r = Math.max(need, (w.max.x - w.min.x) / 2);
  const [a, b] = w.full ?? [w.min.x, w.max.x];
  return [Math.max(a, mid - r), Math.min(b, mid + r)];
}
