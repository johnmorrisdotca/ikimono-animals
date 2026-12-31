import { registerSpecies } from "../engine/index.ts";

registerSpecies({
  id: "rattail",
  name: "Rattail (grenadier)",
  latin: "Coryphaenoides rupestris",
  shape: "side",
  group: "Deep sea",
  cm: 75,
  water: "salt",
  temp: [1, 6],
  diet: "meat",
  temper: "calm",
  speed: 0.16,
  zone: [0.03, 0.4],
  wave: 1,
  mood: "look",
});
