import { registerSpecies } from "../engine/index.ts";

registerSpecies({
  id: "mextetra",
  name: "Mexican tetra",
  latin: "Astyanax mexicanus",
  group: "Pond and river",
  cm: 9,
  water: "fresh",
  temp: [20, 28],
  diet: "both",
  temper: "nippy",
  speed: 1.0,
  zone: [0.15, 0.8],
  shape: "side",
  school: 0.8,
  wave: 0.5,
});
registerSpecies({
  id: "mayancichlid",
  name: "Mayan cichlid",
  latin: "Mayaheros urophthalmus",
  group: "Pond and river",
  cm: 22,
  water: "fresh",
  temp: [22, 33],
  diet: "both",
  temper: "fighter",
  speed: 0.4,
  zone: [0.06, 0.5],
  shape: "side",
  wave: 0.4,
});
