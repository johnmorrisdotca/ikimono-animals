import { registerSpecies } from "../engine/index.ts";

const loch = { group: "Pond and river", water: "fresh", shape: "side", diet: "meat" } as const;
registerSpecies({
  ...loch,
  id: "browntrout",
  name: "Brown trout",
  latin: "Salmo trutta",
  cm: 46,
  temp: [2, 19],
  temper: "nippy",
  speed: 0.6,
  zone: [0.25, 0.92],
  wave: 0.6,
  school: 0.35,
  leap: 0.25,
  mood: "dart",
});
registerSpecies({
  ...loch,
  id: "pike",
  name: "Northern pike",
  latin: "Esox lucius",
  cm: 95,
  temp: [1, 23],
  temper: "predator",
  speed: 0.2,
  zone: [0.12, 0.55],
  wave: 0.5,
  mood: "dart",
  most: 6,
});
