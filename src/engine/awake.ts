import type { Species } from "./species.ts";

/** Which animals sleep at night and which come out then. An animal's own `awake` wins over this list; whoever is on neither goes on as always. */
const DAY =
  "clownfish bluetang yellowtang emperor queen french regal copperband threadfin raccoon moorish bannerfish powderblue achilles clowntrigger picasso foxface gramma damsel sergeant mandarin chromis anthias garibaldi sheephead bluemaomao demoiselle napoleon turtle turtle2 goldfish koi koired bluegill bass angelfish mextetra mayancichlid orestias turtle_slider seahorse seadragon gardeneel neon discus discusblue piranha pacu tetra betta bettared iguana mbunazebra mbunacobalt mbunagold mbunaorange yellowlab venustus cleanerwrasse archerfish goldenjelly";
const NIGHT =
  "lionfish balloonfish moray octopus nurseshark zebrashark leopard sandtiger stingray shortray motoro catfish axolotl alligator yacare crayfish cuttlefish spinylobster elephantnose bigeyejack trevally";
/** These only slow down: they breathe air, must swim to breathe, or stay together in open water. */
const AFLOAT = new Set("turtle turtle2 turtle_slider iguana alligator yacare bigeyejack trevally sandtiger archerfish".split(" "));
const LIST: Record<string, "day" | "night"> = {};
for (const id of DAY.split(" ")) LIST[id] = "day";
for (const id of NIGHT.split(" ")) LIST[id] = "night";
/**
 * When an animal is up and about.
 *
 * @param s - The animal.
 * @returns `day`, `night`, or `any` for one that goes on as always.
 * @example
 * ```ts
 * import { awakeOf } from "@johnmorrisdotca/ikimono-animals/engine";
 * import { SPECIES } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * console.log(awakeOf(SPECIES.lionfish));
 * ```
 */
export const awakeOf = (s: Species) => s.awake ?? LIST[s.id] ?? "any";
/** Whether it lies low while it rests. */
export const settles = (s: Species) => !AFLOAT.has(s.id);
