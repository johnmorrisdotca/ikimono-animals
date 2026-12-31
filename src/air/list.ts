/**
 * An animal of the air. `cm` is the size it is drawn at: beak to tail for a bird, wing tip to wing tip for a butterfly.
 *
 * @example
 * ```ts
 * import { FLYERS, type FlyerKind } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const gull: FlyerKind = FLYERS[0];
 * console.log(gull.name, gull.cm);
 * ```
 */
export interface FlyerKind {
  id: string;
  name: string;
  latin: string;
  group: "Birds" | "Insects";
  cm: number;
}
/**
 * The birds and insects that `Flyers` can make.
 *
 * @example
 * ```ts
 * import { FLYERS } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * console.log(FLYERS.filter((one) => one.group === "Insects").map((one) => one.id));
 * ```
 */
export const FLYERS: readonly FlyerKind[] = [
  { id: "gull", name: "Herring gull", latin: "Larus argentatus", group: "Birds", cm: 60 },
  { id: "tern", name: "Common tern", latin: "Sterna hirundo", group: "Birds", cm: 36 },
  { id: "frigate", name: "Magnificent frigatebird", latin: "Fregata magnificens", group: "Birds", cm: 100 },
  { id: "booby", name: "Blue-footed booby", latin: "Sula nebouxii", group: "Birds", cm: 80 },
  { id: "northerngannet", name: "Northern gannet", latin: "Morus bassanus", group: "Birds", cm: 92 },
  { id: "albatross", name: "Wandering albatross", latin: "Diomedea exulans", group: "Birds", cm: 115 },
  { id: "skua", name: "Brown skua", latin: "Stercorarius antarcticus", group: "Birds", cm: 58 },
  { id: "petrel", name: "Antarctic petrel", latin: "Thalassoica antarctica", group: "Birds", cm: 40 },
  { id: "pelican", name: "Brown pelican", latin: "Pelecanus occidentalis", group: "Birds", cm: 130 },
  { id: "egret", name: "Little egret", latin: "Egretta garzetta", group: "Birds", cm: 62 },
  { id: "heron", name: "Grey heron", latin: "Ardea cinerea", group: "Birds", cm: 95 },
  { id: "ibis", name: "Scarlet ibis", latin: "Eudocimus ruber", group: "Birds", cm: 60 },
  { id: "crane", name: "Red-crowned crane", latin: "Grus japonensis", group: "Birds", cm: 140 },
  { id: "kite", name: "Black kite", latin: "Milvus migrans", group: "Birds", cm: 60 },
  { id: "crow", name: "Carrion crow", latin: "Corvus corone", group: "Birds", cm: 48 },
  { id: "swallow", name: "Barn swallow", latin: "Hirundo rustica", group: "Birds", cm: 18 },
  { id: "cormorant", name: "Great cormorant", latin: "Phalacrocorax carbo", group: "Birds", cm: 85 },
  { id: "plover", name: "Kentish plover", latin: "Anarhynchus alexandrinus", group: "Birds", cm: 16 },
  { id: "duck", name: "Mallard", latin: "Anas platyrhynchos", group: "Birds", cm: 56 },
  { id: "swan", name: "Mute swan", latin: "Cygnus olor", group: "Birds", cm: 150 },
  { id: "macaw", name: "Hyacinth macaw", latin: "Anodorhynchus hyacinthinus", group: "Birds", cm: 90 },
  { id: "morpho", name: "Blue morpho", latin: "Morpho helenor", group: "Insects", cm: 13 },
  { id: "tigerbutterfly", name: "Striped tiger butterfly", latin: "Danaus genutia", group: "Insects", cm: 8 },
  { id: "sulphur", name: "Cloudless sulphur", latin: "Phoebis sennae", group: "Insects", cm: 6 },
  { id: "waterstrider", name: "Water strider", latin: "Aquarius paludum", group: "Insects", cm: 5 },
  { id: "dragonfly", name: "Scarlet skimmer", latin: "Crocothemis servilia", group: "Insects", cm: 4.5 },
  { id: "midges", name: "Midges", latin: "Chironomidae", group: "Insects", cm: 0.5 },
];
