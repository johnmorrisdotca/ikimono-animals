// The state of one animal, and of the water it lives in.
import * as THREE from "three";
import type { Species } from "./species.ts";
import type { Field } from "./steer.ts";

export interface World {
  /** Swimming space. */
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** Rounded obstacles to steer around. */
  solids: THREE.Sphere[];
  /** How far every place is from solid things, once the scene is mapped. */
  field?: Field;
  /** World units per centimetre of animal. */
  unitsPerCm: number;
  /** Rock meshes, for animals that live on them. */
  rocks?: THREE.Mesh[];
  food: Food[];
  floor: (x: number, z: number) => number;
  /** How far the night has come, 0 to 1. Left out where a scene has its own time of day. */
  rest?: number;
  /** Set by the framing: how much of a widescreen view this screen shows, half its width, and the whole space before narrowing. */
  narrow?: number;
  half?: number;
  full?: [number, number];
  /** The top of the rock or sand at a point, with its normal. `lean` tilts the search towards the glass, to find rock faces. */
  land?: (x: number, z: number, lean?: number) => { p: THREE.Vector3; n: THREE.Vector3; rock: boolean };
}
export interface Food {
  p: THREE.Vector3;
  eaten: boolean;
  age: number;
}
/** The most of a tank's width that an animal covers in a second when nothing hurries it. */
export const CALM = 0.07;
export interface Fish {
  /** seconds since it died; it rolls over and drifts away */
  dying?: number;
  /** free for a species' own move function */
  data: Record<string, number>;
  /** the whole turn, if yaw and pitch are not enough, such as a crab on a sloping rock */
  q?: THREE.Quaternion;
  p: THREE.Vector3;
  v: THREE.Vector3;
  target: THREE.Vector3;
  yaw: number;
  pitch: number;
  bend: number;
  /** how fast it turns, and how far it leans into the turn */
  turn?: number;
  lean?: number;
  phase: number;
  len: number;
  next: number;
  /** makes some sleep deeper than others */
  phase0?: number;
  burst: number;
  cruise: number;
  hungry: number;
  scare: number;
  /** counts down after a poke */
  react: number;
  mood: Mood;
  /** seconds until the next leap, or until a rest ends */
  air: number;
  flying: boolean;
  float: number;
  roll?: number;
  /** 0 to 1: hangs still in the water, as at a cleaning station. Fades by itself, so set it every step */
  still?: number;
}
/** How an animal answers a poke. */
export type Mood = "" | "dart" | "tuck" | "roll" | "look" | "shiver" | "charge" | "flare" | "puff";
export const MOOD_TIME: Record<Mood, number> = {
  "": 0,
  dart: 1.4,
  tuck: 3.2,
  roll: 2.2,
  look: 4.5,
  shiver: 2.4,
  charge: 2.6,
  flare: 3,
  puff: 7,
};
export function moodOf(s: Species): Mood {
  if (s.mood) return s.mood;
  if (s.id.startsWith("turtle")) return "tuck";
  if (s.shape === "plan") return "roll";
  if (s.id === "lionfish") return "flare";
  if (s.id === "clownfish" || s.temper === "fighter") return "charge";
  if (s.group === "Sharks" || s.group.startsWith("Seals") || s.id === "dolphin" || s.id === "beluga") return "look";
  return s.cm > 140 ? "shiver" : "dart";
}
export const tmp = new THREE.Vector3();
export const acc = new THREE.Vector3();
export const M = new THREE.Matrix4();
export const Q = new THREE.Quaternion();
export const E = new THREE.Euler();
export const SC = new THREE.Vector3();
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
