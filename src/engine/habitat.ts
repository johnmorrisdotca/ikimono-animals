import type * as THREE from "three";
import type { World } from "./shoal.ts";

type V3 = [number, number, number];
/**
 * The rocks and other scenery that bottom animals settle on.
 *
 * @example
 * ```ts
 * import { type Kit } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * export const rocksIn = (kit: Kit): number => kit.rocks.length;
 * ```
 */
export interface Kit {
  readonly group: THREE.Object3D;
  readonly rocks: THREE.Mesh[];
  readonly world: World;
}
/**
 * What bottom animals need to know about the place they live in.
 *
 * @example
 * ```ts
 * import { type Habitat } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const pool: Habitat = {
 *   kind: "pool",
 *   look: { surfaceY: 6 },
 *   box: { z: [-4, 4] },
 *   camera: { at: [0, 3, 12], look: [0, 3, 0], fov: 50 },
 * };
 * console.log(pool.kind);
 * ```
 */
export interface Habitat {
  kind: string;
  look: { over?: boolean; surfaceY: number };
  box: { z: [number, number] };
  camera: { at: V3; look: V3; fov: number };
}
