import type * as THREE from "three";
import type { Fish, Mood, Shoal, World } from "./shoal.ts";

/**
 * The water an animal lives in.
 *
 * @example
 * ```ts
 * import { type WaterType } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const water: WaterType = "brackish";
 * console.log(water);
 * ```
 */
export type WaterType = "salt" | "fresh" | "brackish";
/**
 * Where a shape comes from: `side` is cut from a photograph taken from the side, `plan` from one taken from above, and `body` is sculpted.
 *
 * @example
 * ```ts
 * import { type Shape, SPECIES_LIST } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const shape: Shape = "plan";
 * console.log(SPECIES_LIST.find((one) => one.shape === shape)?.name);
 * ```
 */
export type Shape = "side" | "plan" | "body";
/**
 * Everything an animal needs to swim: how it looks, how it moves and what it needs to live.
 *
 * @example
 * ```ts
 * import { SPECIES, type Species } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const shark: Species = SPECIES.greatwhite;
 * console.log(shark.cm, shark.temper);
 * ```
 */
export interface Species {
  id: string;
  name: string;
  latin: string;
  shape: Shape;
  /** Adult length in centimetres. */
  cm: number;
  water: WaterType;
  /** Comfortable range, degrees C. */
  temp: [number, number];
  diet: "plants" | "plankton" | "meat" | "both";
  temper: "calm" | "nippy" | "fighter" | "predator";
  /** Cruising speed in body lengths per second. */
  speed: number;
  /** Preferred height in the water, 0 floor to 1 surface. */
  zone: [number, number];
  school?: number;
  /** Swaying of the body: 0 stiff, 1 eel-like. */
  wave?: number;
  pec?: string;
  group: string;
  /** Breathes air and leaps clear of the water now and then. */
  leap?: number;
  /** Rests on its back at the surface. */
  floats?: boolean;
  /** When it is up and about: `day` animals settle low at night, `night` animals lie low by day. Left out, it goes on as always. See awake.ts. */
  awake?: "day" | "night" | "any";
  /** Your own shape: about 1 unit long, head towards +x, up +y. Without it the shape comes from the photograph or from bodies.ts. */
  model?(): Promise<Model>;
  /** Your own way of moving. Set f.p, f.yaw, f.pitch and f.phase, then return true. Return false to swim as usual this time. */
  move?(f: Fish, c: MoveContext): boolean;
  /** Called once for each new animal, for example to put a crab on a rock. */
  spawn?(f: Fish, c: MoveContext): void;
  /** How it answers a poke. */
  mood?: Mood;
  /** Colour of the underside, for animals seen from above. */
  belly?: string;
  /** Most animals a person may add. */
  most?: number;
  /** Sits above the water, so the kind of water does not matter to it. */
  dry?: boolean;
}
/**
 * A shape of your own: about one unit long, its head towards +x and its back towards +y.
 *
 * @example
 * ```ts
 * import { type Model } from "@johnmorrisdotca/ikimono-animals/engine";
 * import { ConeGeometry, MeshStandardMaterial } from "three";
 *
 * const cone: Model = { geometry: new ConeGeometry(0.2, 1).rotateZ(-Math.PI / 2), material: new MeshStandardMaterial() };
 * console.log(cone.geometry.type);
 * ```
 */
export interface Model {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  depth?: THREE.Material;
}
/**
 * What an animal's own `move` is told: the time, its water and the animals around it.
 *
 * @example
 * ```ts
 * import { type Fish, type MoveContext } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * // A way to move: straight up and down.
 * export function bob(one: Fish, { time }: MoveContext): boolean {
 *   one.p.y = 2 + Math.sin(time + one.phase);
 *   return true;
 * }
 * ```
 */
export interface MoveContext {
  dt: number;
  time: number;
  world: World;
  rnd: () => number;
  shoal: Shoal;
  shoals: Shoal[];
}
const S = (
  id: string,
  name: string,
  latin: string,
  group: string,
  cm: number,
  water: WaterType,
  temp: [number, number],
  diet: Species["diet"],
  temper: Species["temper"],
  speed: number,
  zone: [number, number],
  x: Partial<Species> = {},
): Species => ({ id, name, latin, group, cm, water, temp, diet, temper, speed, zone, shape: "side", ...x });

/**
 * Every animal that swims, in the order they were added.
 *
 * @example
 * ```ts
 * import { SPECIES_LIST } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(SPECIES_LIST[0].name);
 * ```
 */
export const SPECIES_LIST: Species[] = [
  S("clownfish", "Clownfish", "Amphiprion percula", "Reef fish", 9, "salt", [24, 28], "both", "calm", 0.7, [0.08, 0.4], { wave: 0.75 }),
  S("bluetang", "Blue tang", "Paracanthurus hepatus", "Reef fish", 24, "salt", [24, 28], "plankton", "calm", 0.8, [0.25, 0.8], {
    pec: "#e8d24a",
    wave: 0.4,
  }),
  S("yellowtang", "Yellow tang", "Zebrasoma flavescens", "Reef fish", 18, "salt", [24, 28], "plants", "nippy", 0.7, [0.2, 0.75], {
    pec: "#ffe23a",
    wave: 0.35,
  }),
  S("emperor", "Emperor angelfish", "Pomacanthus imperator", "Reef fish", 32, "salt", [24, 28], "both", "nippy", 0.45, [0.2, 0.65], {
    wave: 0.3,
  }),
  S("queen", "Queen angelfish", "Holacanthus ciliaris", "Reef fish", 34, "salt", [23, 28], "both", "nippy", 0.45, [0.2, 0.7], {
    wave: 0.3,
  }),
  S("french", "French angelfish", "Pomacanthus paru", "Reef fish", 36, "salt", [23, 28], "both", "nippy", 0.4, [0.15, 0.6], { wave: 0.3 }),
  S("regal", "Regal angelfish", "Pygoplites diacanthus", "Reef fish", 22, "salt", [24, 28], "both", "calm", 0.45, [0.15, 0.55], {
    pec: "#ffc83a",
    wave: 0.35,
  }),
  S("copperband", "Copperband butterflyfish", "Chelmon rostratus", "Reef fish", 18, "salt", [24, 28], "meat", "calm", 0.45, [0.15, 0.6], {
    wave: 0.25,
  }),
  S("threadfin", "Threadfin butterflyfish", "Chaetodon auriga", "Reef fish", 20, "salt", [23, 28], "both", "calm", 0.5, [0.2, 0.65], {
    wave: 0.3,
  }),
  S("raccoon", "Raccoon butterflyfish", "Chaetodon lunula", "Reef fish", 19, "salt", [23, 28], "both", "calm", 0.5, [0.2, 0.65], {
    pec: "#f3e05a",
    wave: 0.3,
  }),
  S("moorish", "Moorish idol", "Zanclus cornutus", "Reef fish", 26, "salt", [24, 28], "both", "calm", 0.45, [0.25, 0.7], {
    pec: "#e9e4c0",
    wave: 0.25,
  }),
  S(
    "bannerfish",
    "Pennant bannerfish",
    "Heniochus chrysostomus",
    "Reef fish",
    24,
    "salt",
    [24, 28],
    "plankton",
    "calm",
    0.45,
    [0.3, 0.75],
    { school: 0.5, wave: 0.3 },
  ),
  S("powderblue", "Powder blue tang", "Acanthurus leucosternon", "Reef fish", 22, "salt", [24, 28], "plants", "nippy", 0.8, [0.25, 0.75], {
    pec: "#f4d64a",
    wave: 0.35,
  }),
  S("achilles", "Achilles tang", "Acanthurus achilles", "Reef fish", 22, "salt", [24, 28], "plants", "nippy", 0.85, [0.3, 0.8], {
    wave: 0.35,
  }),
  S(
    "clowntrigger",
    "Clown triggerfish",
    "Balistoides conspicillum",
    "Reef fish",
    34,
    "salt",
    [24, 28],
    "meat",
    "fighter",
    0.45,
    [0.15, 0.6],
    { wave: 0.25 },
  ),
  S("picasso", "Picasso triggerfish", "Rhinecanthus aculeatus", "Reef fish", 24, "salt", [24, 28], "meat", "fighter", 0.5, [0.08, 0.4], {
    wave: 0.25,
  }),
  S("lionfish", "Red lionfish", "Pterois volitans", "Reef fish", 30, "salt", [23, 28], "meat", "predator", 0.16, [0.12, 0.5], {
    wave: 0.15,
  }),
  S("foxface", "Foxface rabbitfish", "Siganus vulpinus", "Reef fish", 22, "salt", [24, 28], "plants", "calm", 0.55, [0.2, 0.65], {
    pec: "#ffe23a",
    wave: 0.35,
  }),
  S("gramma", "Royal gramma", "Gramma loreto", "Reef fish", 8, "salt", [23, 28], "plankton", "nippy", 0.7, [0.08, 0.35], { wave: 0.5 }),
  S("damsel", "Blue damselfish", "Chrysiptera cyanea", "Reef fish", 8, "salt", [23, 28], "plankton", "fighter", 0.9, [0.1, 0.45], {
    wave: 0.5,
    school: 0.3,
  }),
  S("sergeant", "Sergeant major", "Abudefduf saxatilis", "Reef fish", 15, "salt", [22, 29], "both", "nippy", 0.8, [0.4, 0.92], {
    school: 0.7,
    wave: 0.45,
  }),
  S("chromis", "Blue-green chromis", "Chromis viridis", "Schooling fish", 8, "salt", [24, 28], "plankton", "calm", 1.1, [0.35, 0.85], {
    school: 1,
    wave: 0.5,
  }),
  S("anthias", "Sea goldie", "Pseudanthias squamipinnis", "Schooling fish", 11, "salt", [23, 28], "plankton", "calm", 1.0, [0.35, 0.85], {
    school: 0.8,
    wave: 0.5,
  }),
  S("sardine", "Pacific sardine", "Sardinops sagax", "Schooling fish", 20, "salt", [12, 24], "plankton", "calm", 1.3, [0.45, 0.9], {
    school: 1.5,
    wave: 0.6,
  }),
  S("trevally", "Golden trevally", "Gnathanodon speciosus", "Schooling fish", 70, "salt", [21, 29], "meat", "predator", 0.7, [0.35, 0.85], {
    school: 0.9,
    wave: 0.4,
  }),
  S("garibaldi", "Garibaldi", "Hypsypops rubicundus", "Cool water", 28, "salt", [12, 21], "both", "fighter", 0.5, [0.15, 0.6], {
    wave: 0.4,
  }),
  S("sheephead", "California sheephead", "Bodianus pulcher", "Cool water", 60, "salt", [11, 21], "meat", "nippy", 0.4, [0.12, 0.6], {
    wave: 0.35,
  }),
  S("napoleon", "Napoleon wrasse", "Cheilinus undulatus", "Giants", 170, "salt", [23, 29], "meat", "calm", 0.28, [0.2, 0.65], {
    wave: 0.3,
  }),
  S("grouper", "Giant grouper", "Epinephelus lanceolatus", "Giants", 200, "salt", [22, 29], "meat", "predator", 0.22, [0.1, 0.5], {
    wave: 0.35,
  }),
  S("tuna", "Yellowfin tuna", "Thunnus albacares", "Giants", 150, "salt", [18, 29], "meat", "predator", 0.95, [0.4, 0.9], {
    school: 0.6,
    wave: 0.3,
  }),
  S("greyreef", "Grey reef shark", "Carcharhinus amblyrhynchos", "Sharks", 170, "salt", [22, 29], "meat", "predator", 0.42, [0.25, 0.8], {
    wave: 0.65,
  }),
  S(
    "blacktip",
    "Blacktip reef shark",
    "Carcharhinus melanopterus",
    "Sharks",
    140,
    "salt",
    [22, 29],
    "meat",
    "predator",
    0.48,
    [0.25, 0.85],
    { wave: 0.7 },
  ),
  S("leopard", "Leopard shark", "Triakis semifasciata", "Sharks", 130, "salt", [11, 22], "meat", "predator", 0.35, [0.06, 0.5], {
    wave: 0.8,
  }),
  S("whaleshark", "Whale shark", "Rhincodon typus", "Giants", 850, "salt", [21, 30], "plankton", "calm", 0.13, [0.42, 0.8], { wave: 0.55 }),
  S("manta", "Reef manta ray", "Mobula alfredi", "Rays and turtles", 330, "salt", [21, 30], "plankton", "calm", 0.32, [0.3, 0.85], {
    shape: "plan",
  }),
  S("eagleray", "Spotted eagle ray", "Aetobatus narinari", "Rays and turtles", 180, "salt", [22, 30], "meat", "calm", 0.4, [0.15, 0.75], {
    shape: "plan",
  }),
  S("turtle", "Green sea turtle", "Chelonia mydas", "Rays and turtles", 105, "salt", [20, 30], "plants", "calm", 0.3, [0.2, 0.9], {
    shape: "plan",
  }),
  S("turtle2", "Green sea turtle, young", "Chelonia mydas", "Rays and turtles", 70, "salt", [20, 30], "both", "calm", 0.35, [0.2, 0.9], {
    shape: "plan",
  }),
  S("goldfish", "Goldfish", "Carassius auratus", "Pond and river", 20, "fresh", [10, 24], "both", "calm", 0.5, [0.15, 0.8], {
    wave: 0.7,
    school: 0.4,
  }),
  S("koi", "Koi, ochiba", "Cyprinus rubrofuscus", "Pond and river", 60, "fresh", [8, 26], "both", "calm", 0.38, [0.12, 0.85], {
    wave: 0.65,
    school: 0.5,
  }),
  S("koired", "Koi, red", "Cyprinus rubrofuscus", "Pond and river", 65, "fresh", [8, 26], "both", "calm", 0.38, [0.12, 0.9], {
    wave: 0.65,
    school: 0.5,
    pec: "#f7d6c4",
  }),
  S("bluegill", "Bluegill", "Lepomis macrochirus", "Pond and river", 18, "fresh", [10, 28], "both", "nippy", 0.5, [0.2, 0.8], {
    wave: 0.45,
    school: 0.4,
  }),
  S("bass", "Largemouth bass", "Micropterus salmoides", "Pond and river", 45, "fresh", [10, 28], "meat", "predator", 0.35, [0.15, 0.7], {
    wave: 0.5,
  }),
  S("catfish", "Channel catfish", "Ictalurus punctatus", "Pond and river", 60, "fresh", [10, 29], "both", "calm", 0.35, [0.03, 0.3], {
    wave: 0.7,
  }),
  S("gar", "Florida gar", "Lepisosteus platyrhincus", "Pond and river", 80, "fresh", [14, 30], "meat", "predator", 0.22, [0.5, 0.95], {
    wave: 0.6,
  }),
  S("oscar", "Oscar", "Astronotus ocellatus", "Pond and river", 30, "fresh", [23, 28], "meat", "fighter", 0.35, [0.2, 0.7], { wave: 0.4 }),
  S(
    "angelfish",
    "Freshwater angelfish",
    "Pterophyllum scalare",
    "Pond and river",
    13,
    "fresh",
    [24, 29],
    "both",
    "fighter",
    0.3,
    [0.25, 0.8],
    { wave: 0.2 },
  ),
  S("orca", "Orca", "Orcinus orca", "Whales and dolphins", 650, "salt", [-1, 20], "meat", "predator", 0.34, [0.3, 0.9], {
    shape: "body",
    school: 0.5,
    leap: 0.4,
  }),
  S(
    "dolphin",
    "Bottlenose dolphin",
    "Tursiops truncatus",
    "Whales and dolphins",
    280,
    "salt",
    [10, 30],
    "meat",
    "predator",
    0.62,
    [0.4, 0.95],
    { shape: "body", school: 0.7, leap: 1 },
  ),
  S(
    "humpback",
    "Humpback whale",
    "Megaptera novaeangliae",
    "Whales and dolphins",
    1300,
    "salt",
    [-1, 29],
    "plankton",
    "calm",
    0.11,
    [0.3, 0.85],
    { shape: "body" },
  ),
  S("beluga", "Beluga", "Delphinapterus leucas", "Whales and dolphins", 420, "salt", [-1, 16], "meat", "calm", 0.28, [0.3, 0.85], {
    shape: "body",
    school: 0.4,
  }),
  S(
    "sealion",
    "California sea lion",
    "Zalophus californianus",
    "Seals, otters and manatees",
    200,
    "salt",
    [8, 24],
    "meat",
    "predator",
    0.65,
    [0.25, 0.95],
    { shape: "body", leap: 0.3 },
  ),
  S("seal", "Harbour seal", "Phoca vitulina", "Seals, otters and manatees", 165, "salt", [-1, 20], "meat", "predator", 0.42, [0.15, 0.9], {
    shape: "body",
  }),
  S("otter", "Sea otter", "Enhydra lutris", "Seals, otters and manatees", 130, "salt", [3, 18], "meat", "calm", 0.4, [0.5, 1], {
    shape: "body",
    floats: true,
  }),
  S("emperor_p", "Emperor penguin", "Aptenodytes forsteri", "Penguins", 118, "salt", [-2, 8], "meat", "calm", 0.8, [0.35, 0.95], {
    shape: "body",
    school: 0.6,
    leap: 0.6,
  }),
  S("gentoo", "Gentoo penguin", "Pygoscelis papua", "Penguins", 80, "salt", [-2, 14], "meat", "calm", 1, [0.35, 0.98], {
    shape: "body",
    school: 0.7,
    leap: 1,
  }),
  S("humboldt", "Humboldt penguin", "Spheniscus humboldti", "Penguins", 68, "salt", [5, 24], "meat", "calm", 1, [0.35, 0.98], {
    shape: "body",
    school: 0.7,
    leap: 0.8,
  }),
  S(
    "manatee",
    "West Indian manatee",
    "Trichechus manatus",
    "Seals, otters and manatees",
    300,
    "fresh",
    [20, 30],
    "plants",
    "calm",
    0.14,
    [0.15, 0.85],
    { shape: "body" },
  ),
];
/**
 * Every animal that swims or lives in the water, by its id.
 *
 * @example
 * ```ts
 * import { SPECIES } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * console.log(SPECIES.clownfish.name, SPECIES.clownfish.temp);
 * ```
 */
export const SPECIES: Record<string, Species> = Object.fromEntries(SPECIES_LIST.map((s) => [s.id, s]));
/**
 * Adds an animal of your own. `Tank.open` then knows its id.
 *
 * @param s - The animal. Give it a `model()` for a shape of your own.
 * @example
 * ```ts
 * import { registerSpecies, SPECIES } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * registerSpecies({ ...SPECIES.manta, id: "tinymanta", name: "Tiny manta", cm: 40 });
 * console.log(SPECIES.tinymanta.cm);
 * ```
 */
export function registerSpecies(s: Species) {
  SPECIES[s.id] = s;
  if (!SPECIES_LIST.includes(s)) SPECIES_LIST.push(s);
}
