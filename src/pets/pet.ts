import { mulberry32, seedFrom } from "@johnmorrisdotca/tane";
import * as THREE from "three";
import { face } from "./face.ts";
import { PETS, type PetKind } from "./list.ts";
import { CAT, DOG } from "./photos.ts";
import { tabby } from "./tabby.ts";

/** A point in front of the head, in metres: x to its left, y up, z ahead. */
export type Look = THREE.Vector3;
/** A head and what moves it. Times are in seconds. */
export interface Moving {
  head: THREE.Object3D;
  move(time: number, look: Look): void;
  startle(time: number): void;
}
/**
 * What `Pet.open` takes.
 *
 * @example
 * ```ts
 * import { type PetOptions } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const giant: PetOptions = { unitsPerCm: 3, paws: true };
 * console.log(giant.unitsPerCm);
 * ```
 */
export interface PetOptions {
  /** How long a centimetre is in your scene's units. Left out, the head is one unit wide. Make it large for a giant. */
  unitsPerCm?: number;
  /** The same seed gives the same fur. */
  seed?: string;
  /** For the tabby: two paws that hold on to an edge in front of it. */
  paws?: boolean;
}
/** How wide each head is as it was made, in metres. */
const MADE: Record<string, { width: number; make(rnd: () => number, paws?: boolean): Moving | Promise<Moving> }> = {
  cat: { width: 0.54, make: () => face(CAT) },
  goldenretriever: { width: 0.57, make: () => face(DOG) },
  tabbycat: { width: 0.1, make: tabby },
};
const STEP = 1 / 60;

/**
 * A pet that looks at things. Make one with `await Pet.open(id)`, add its `group` to your scene and call `update` in every frame. It faces
 * +z.
 *
 * @param kind - The entry of `PETS`.
 * @param it - The head and what moves it.
 * @param o - The options given to `Pet.open`.
 * @example
 * ```ts no-run
 * import { Pet } from "@johnmorrisdotca/ikimono-animals/three";
 * import * as THREE from "three";
 *
 * const scene = new THREE.Scene();
 * const cat = await Pet.open("cat", { unitsPerCm: 1 });
 * scene.add(cat.group);
 *
 * // in every frame; the second value is the place it watches
 * cat.update(1 / 60, new THREE.Vector3(5, 0, 20));
 * ```
 */
export class Pet {
  readonly group = new THREE.Group();
  readonly kind: PetKind;
  private readonly it: Moving;
  private time = 0;
  private rest = 0;
  private readonly look = new THREE.Vector3();
  private readonly size = new THREE.Group();
  private constructor(kind: PetKind, it: Moving, o: PetOptions) {
    this.kind = kind;
    this.it = it;
    this.size.scale.setScalar((kind.cm * (o.unitsPerCm ?? 1 / kind.cm)) / MADE[kind.id].width);
    this.size.add(it.head);
    this.group.add(this.size);
    this.step();
  }
  static async open(id: string, o: PetOptions = {}): Promise<Pet> {
    const kind = PETS.find((p) => p.id === id);
    if (!kind) throw new Error(`There is no pet called "${id}"`);
    return new Pet(kind, await MADE[id].make(mulberry32(seedFrom((o.seed ?? "ikimono") + id)), o.paws), o);
  }
  /** Without anything to watch it looks around by itself. */
  private step(at?: THREE.Vector3) {
    this.time += STEP;
    const t = this.time;
    const w = MADE[this.kind.id].width;
    if (at) {
      this.group.updateWorldMatrix(true, false);
      this.size.updateWorldMatrix(false, false);
      this.size.worldToLocal(this.look.copy(at));
    } else this.look.set(Math.sin(t * 0.4) * 0.5 * w, (Math.sin(t * 0.27) * 0.25 - 0.15) * w, w);
    this.it.move(t, this.look);
  }
  /** Moves it on by this many seconds. `at` is the place in the world that it watches, such as a fish or the pointer. */
  update(seconds: number, at?: THREE.Vector3) {
    this.rest = Math.min(this.rest + seconds, 0.25);
    while (this.rest >= STEP) {
      this.step(at);
      this.rest -= STEP;
    }
  }
  /** It starts back, blinks and opens its eyes wide. */
  startle() {
    this.it.startle(this.time);
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        for (const x of [m.material].flat()) x.dispose();
      }
    });
    this.group.removeFromParent();
  }
}
