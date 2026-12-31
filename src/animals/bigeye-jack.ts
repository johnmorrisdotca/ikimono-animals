import { registerSpecies } from "../engine/index.ts";

registerSpecies({
  id: "bigeyejack",
  name: "Bigeye trevally",
  latin: "Caranx sexfasciatus",
  shape: "side",
  group: "Schooling fish",
  cm: 70,
  water: "salt",
  temp: [21, 30],
  diet: "meat",
  temper: "predator",
  speed: 0.62,
  zone: [0.22, 0.5],
  school: 0.85,
  wave: 0.45,
  mood: "dart",
  most: 160,
});
