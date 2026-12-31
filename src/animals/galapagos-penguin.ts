import * as THREE from "three";
import { BODIES, hex, registerSpecies } from "../engine/index.ts";

// The Galápagos penguin is the smallest of its family: a thin white line round the face and two dark bands on the chest.
const base = BODIES.humboldt;
const K = hex("#2b2927");
const W = hex("#e9e6dc");
const ss = THREE.MathUtils.smoothstep;
BODIES.galapenguin = {
  ...base,
  paint: (l) => {
    let c = base.paint(l);
    const mixTo = (t: typeof K, k: number) => {
      c = [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k];
    };
    if (!l.part && l.s > 0.2 && l.v < 0.15) {
      mixTo(W, 0.8 * ss(l.s, 0.2, 0.22));
      mixTo(
        K,
        Math.max(
          ss(l.s, 0.222, 0.232) * (1 - ss(l.s, 0.252, 0.262)),
          ss(l.s, 0.295, 0.305) * (1 - ss(l.s, 0.322, 0.332)),
          ss(l.v, -0.42, -0.36) * (1 - ss(l.v, -0.2, -0.14)) * ss(l.s, 0.3, 0.33) * (1 - ss(l.s, 0.74, 0.8)),
        ),
      );
    }
    if (!l.part && l.v > 0.05) mixTo(K, 0.35);
    return c;
  },
};
registerSpecies({
  id: "galapenguin",
  name: "Galápagos penguin",
  latin: "Spheniscus mendiculus",
  group: "Penguins",
  cm: 50,
  water: "salt",
  temp: [14, 28],
  diet: "meat",
  temper: "calm",
  speed: 1,
  zone: [0.35, 0.98],
  shape: "body",
  school: 0.6,
  leap: 0.8,
  mood: "look",
});
