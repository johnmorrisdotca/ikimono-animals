// What the octopus and the cuttlefish share.
import * as THREE from "three";
import { Frame } from "../shared/sculpt.ts";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const F = new Frame();
export const X = V();
export const Y1 = V();
export const N1 = V();
export const D = V();
export const D2 = V();
export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
