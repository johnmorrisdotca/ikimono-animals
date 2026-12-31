import { type Model, registerSpecies, type Species } from "../../engine/index.ts";
import { move, type Sits, spawn } from "./place.ts";
import { anemone, clam, cucumber, duster, scanStar, snail, star, turban, urchin } from "./shapes.ts";

const GROUP = "On the rocks and sand";
/** The animals that sit on the rocks. They look for a better seat with `again` once the whole scene stands. */
export const sitters = new Set<string>();
type Extra = Partial<Pick<Species, "diet" | "temper" | "most">>;
function add(
  id: string,
  name: string,
  latin: string,
  cm: number,
  temp: [number, number],
  sits: Sits,
  model: () => Promise<Model>,
  x: Extra = {},
) {
  sitters.add(id);
  registerSpecies({
    id,
    name,
    latin,
    group: GROUP,
    cm,
    temp,
    water: "salt",
    diet: "meat",
    temper: "calm",
    speed: sits.creep,
    zone: [0, 0],
    shape: "side",
    mood: "tuck",
    most: 14,
    ...x,
    model,
    spawn: (f, c) => spawn(f, c, sits),
    move: (f, c) => move(f, c, sits),
  });
}
const STAR: Sits = { up: 0, flat: true, glass: true, creep: 0.012 };
const SNAIL: Sits = { up: 0, creep: 0.05, stride: 7 };
const ROOTED: Sits = { up: 0.55, creep: 0, rock: true };

add(
  "bluestar",
  "Blue sea star",
  "Linckia laevigata",
  25,
  [22, 29],
  STAR,
  () => star("bluestar", { arms: 5, wide: 0.2, taper: 0.42, high: 0.062, flex: 1.5, look: "blue", feet: "#c9d2cf" }),
  { diet: "both" },
);
add("orangestar", "Orange cushioned star", "Pentaceraster", 20, [21, 29], { ...STAR }, () =>
  scanStar("orangestar", 0.5, { lo: "#5a1206", hi: "#ff7a1c", from: 0.3, to: 0.86, keep: 0.15, rough: 0.6 }),
);
add(
  "batstar",
  "Bat star",
  "Patiria miniata",
  16,
  [6, 19],
  STAR,
  () => star("batstar", { arms: 5, wide: 0.66, taper: 0.74, high: 0.075, dome: 0.04, flex: 0.6, look: "bat" }),
  { diet: "both" },
);
add("ochrestar", "Ochre star", "Pisaster ochraceus", 28, [5, 19], STAR, () =>
  star("ochrestar", { arms: 5, wide: 0.36, taper: 0.6, high: 0.1, dome: 0.02, flex: 1, look: "ochre" }),
);
add(
  "sunflowerstar",
  "Sunflower star",
  "Pycnopodia helianthoides",
  60,
  [4, 16],
  { ...STAR, glass: false, creep: 0.03 },
  () => star("sunflowerstar", { arms: 20, wide: 0.115, taper: 0.45, high: 0.055, dome: 0.035, flex: 1.3, look: "sun", feet: "#e8b27a" }),
  { temper: "predator", most: 4 },
);
add(
  "cushionstar",
  "Cushion star",
  "Culcita novaeguineae",
  22,
  [22, 29],
  { up: 0, flat: true, creep: 0.008 },
  () => star("cushionstar", { arms: 5, wide: 0.98, taper: 0.35, high: 0.2, dome: 0.1, flex: 0.12, look: "cushion" }),
  { diet: "both", most: 8 },
);
add(
  "crownofthorns",
  "Crown-of-thorns star",
  "Acanthaster",
  32,
  [22, 29],
  { up: 0, flat: true, creep: 0.015 },
  () => scanStar("crownofthorns", 0.5, { lo: "#2a1b33", hi: "#d86a4a", from: 0.22, to: 0.74, keep: 0.1, rough: 0.6 }),
  { temper: "predator", most: 5 },
);
add(
  "urchin",
  "Long-spined urchin",
  "Diadema setosum",
  22,
  [21, 30],
  { up: 0.3, creep: 0.01, stride: 24 },
  () => urchin("urchin", { spines: 300, len: 0.4, test: 0.125, thick: 0.0062, body: "#0d0b12", base: "#08070c", tip: "#2b2436" }),
  { diet: "plants" },
);
add(
  "purpleurchin",
  "Purple sea urchin",
  "Strongylocentrotus purpuratus",
  10,
  [4, 20],
  { up: 0.1, creep: 0.008, stride: 24, rock: true },
  () => urchin("purpleurchin", { spines: 300, len: 0.2, test: 0.32, thick: 0.018, body: "#2c1238", base: "#4a1a63", tip: "#9a62bd" }),
  { diet: "plants", most: 30 },
);
add(
  "anemone",
  "Giant green anemone",
  "Anthopleura xanthogrammica",
  18,
  [5, 18],
  ROOTED,
  () =>
    anemone("anemone", {
      n: 120,
      len: 0.24,
      thick: 0.021,
      disc: 0.3,
      tall: 0.24,
      bulb: 0,
      stem: "#4a5a2c",
      body: "#3f8a4a",
      tip: "#a8e08a",
      glow: 0.34,
    }),
  { most: 20 },
);
add(
  "bubbleanemone",
  "Bubble-tip anemone",
  "Entacmaea quadricolor",
  28,
  [23, 28],
  ROOTED,
  () =>
    anemone("bubbleanemone", {
      n: 84,
      len: 0.34,
      thick: 0.021,
      disc: 0.22,
      tall: 0.2,
      bulb: 0.75,
      stem: "#7a3a2c",
      body: "#8a6a45",
      tip: "#e6a0c8",
      glow: 0.32,
    }),
  { most: 8 },
);
add("giantclam", "Fluted giant clam", "Tridacna squamosa", 21, [23, 30], { up: 0.7, creep: 0 }, clam, { diet: "plankton", most: 8 });
add("seacucumber", "Sea cucumber", "Stichopus", 28, [20, 30], { up: 0.1, creep: 0.02, stride: 12, sand: true }, cucumber, {
  diet: "both",
  most: 8,
});
add(
  "conesnail",
  "Textile cone",
  "Conus textile",
  9,
  [21, 30],
  { ...SNAIL },
  () => snail("conesnail", { lo: "#4a1c08", hi: "#ffe9c8", from: 0.3, to: 0.72, keep: 0.2, rough: 0.28, wet: 0.7 }, "#d8b48a"),
  { temper: "predator" },
);
add("harpsnail", "Harp snail", "Harpa amouretta", 8, [22, 29], { ...SNAIL }, () =>
  snail("harpsnail", { lo: "#5e2418", hi: "#ffd2b0", from: 0.28, to: 0.68, keep: 0.2, rough: 0.28, wet: 0.7 }, "#c97a4a"),
);
add("murexsnail", "Venus comb", "Murex pecten", 13, [22, 30], { ...SNAIL, sand: true }, () =>
  snail("murexsnail", { lo: "#6e4a2c", hi: "#fff0d8", from: 0.28, to: 0.72, keep: 0.1, rough: 0.45, wet: 0.3 }, "#b8966a", 0.5),
);
add("turbansnail", "Black turban snail", "Tegula funebralis", 5, [6, 20], { ...SNAIL, rock: true }, turban, { diet: "plants", most: 40 });
add("featherduster", "Feather duster worm", "Sabellastarte", 14, [20, 29], { up: 0.75, creep: 0 }, duster, { diet: "plankton", most: 20 });
