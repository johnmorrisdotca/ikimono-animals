import type * as THREE from 'three';

/** What a flock is built into: `ticks` are called with the time in seconds. */
export interface AirKit { group: THREE.Object3D; rnd: () => number; range(a: number, b: number): number; ticks: ((time: number) => void)[]; /** the time, for shaders */ time: { value: number } }
