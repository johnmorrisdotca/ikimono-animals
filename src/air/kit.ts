import type * as THREE from "three";

/** What a flock is built into: `ticks` are called with the time and the step, both in seconds. */
export interface AirKit {
  group: THREE.Object3D;
  rnd: () => number;
  range(a: number, b: number): number;
  ticks: ((time: number, seconds: number) => void)[];
  /** the time, for shaders */
  time: { value: number };
}
