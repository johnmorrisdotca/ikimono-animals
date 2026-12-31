import type * as THREE from "three";
import type { World } from "./shoal.ts";

type V3 = [number, number, number];
/** The rocks and other scenery that bottom animals settle on. */
export interface Kit {
  readonly group: THREE.Object3D;
  readonly rocks: THREE.Mesh[];
  readonly world: World;
}
/** What bottom animals need to know about the place they live in. */
export interface Habitat {
  kind: string;
  look: { over?: boolean; surfaceY: number };
  box: { z: [number, number] };
  camera: { at: V3; look: V3; fov: number };
}
