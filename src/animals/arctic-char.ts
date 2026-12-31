import { registerSpecies } from "../engine/index.ts";

registerSpecies({
  id: "arcticchar",
  name: "Arctic char",
  latin: "Salvelinus alpinus",
  group: "Pond and river",
  cm: 42,
  water: "fresh",
  temp: [0, 15],
  diet: "meat",
  temper: "predator",
  speed: 0.4,
  zone: [0.15, 0.6],
  shape: "side",
  wave: 0.55,
});
