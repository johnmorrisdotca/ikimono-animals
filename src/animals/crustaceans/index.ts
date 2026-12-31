import { registerSpecies, type Species } from "../../engine/index.ts";
import { type Gait, move, spawn } from "./crawl.ts";
import * as M from "./models.ts";

const G = "Crabs, shrimp and lobsters";
const add = (
  id: string,
  name: string,
  latin: string,
  cm: number,
  temp: [number, number],
  model: Species["model"],
  g: Gait,
  x: Partial<Species>,
) =>
  registerSpecies({
    id,
    name,
    latin,
    group: G,
    cm,
    water: "salt",
    temp,
    diet: "both",
    temper: "calm",
    speed: g.walk,
    zone: [0, 0],
    shape: "side",
    wave: 0.571,
    mood: "flare",
    most: 16,
    model,
    spawn: spawn(g),
    move: move(g),
    ...x,
  });
const CRAB: Gait = { sideways: true, walk: 0.75, run: 2.6, stride: 0.1, rest: [1.5, 8], fright: "run", waves: true };
const SHRIMP: Gait = { walk: 0.35, run: 1, stride: 0.045, rest: [3, 12], fright: "hop", on: "rock" };

add("reefcrab", "Red reef crab", "Carpilius convexus", 16, [22, 29], M.reefcrab, { ...CRAB, walk: 0.5 }, { temper: "nippy" });
add("shorecrab", "Green shore crab", "Carcinus maenas", 13, [4, 20], M.shorecrab, CRAB, { temper: "nippy" });
add(
  "sallycrab",
  "Sally Lightfoot crab",
  "Grapsus grapsus",
  16,
  [17, 29],
  M.sallycrab,
  { ...CRAB, walk: 0.9, run: 3.4, rest: [1, 6], on: "rock" },
  { diet: "plants" },
);
add(
  "decoratorcrab",
  "Decorator crab",
  "Loxorhynchus crispatus",
  14,
  [9, 22],
  M.decoratorcrab,
  { ...CRAB, walk: 0.22, run: 0.6, rest: [6, 20], fright: "stay", waves: false },
  {},
);
add(
  "hermitcrab",
  "Hermit crab",
  "Dardanus megistos",
  11,
  [21, 29],
  M.hermitcrab,
  { walk: 0.32, run: 0.3, stride: 0.055, rest: [2, 9], fright: "stay" },
  { mood: "tuck" },
);
add("cleanershrimp", "Cleaner shrimp", "Lysmata amboinensis", 7, [22, 28], M.cleanershrimp, SHRIMP, { most: 24 });
add("peppermintshrimp", "Peppermint shrimp", "Lysmata wurdemanni", 6, [20, 28], M.peppermintshrimp, SHRIMP, { most: 24 });
add(
  "mantisshrimp",
  "Peacock mantis shrimp",
  "Odontodactylus scyllarus",
  16,
  [22, 28],
  M.mantisshrimp,
  { walk: 0.4, run: 1.2, stride: 0.05, rest: [4, 11], fright: "stay", on: "sand", home: true },
  { diet: "meat", temper: "predator", most: 4 },
);
add(
  "spinylobster",
  "Spiny lobster",
  "Panulirus longipes",
  34,
  [20, 28],
  M.spinylobster,
  { walk: 0.22, run: 0.9, stride: 0.05, rest: [6, 18], fright: "hop" },
  { most: 8 },
);
