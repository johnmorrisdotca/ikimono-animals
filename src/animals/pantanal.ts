import { BODIES, MAKERS, type Shoal, registerSpecies } from "../engine/index.ts";
import { noise } from "./shared/noise.ts";
import { blend, ss, tone } from "./shared/tones.ts";
import { Alligator } from "./freshwater.ts";

// ---------- Yacare caiman ----------
/** Smaller than an alligator, olive brown with dark bands down the flanks and tail, and dark blotches along the jaw. */
class Caiman extends Alligator {
  protected override look() {
    const L = super.look();
    const at = "diffuseColor.rgb = c; } else if(part > 3.5)";
    return {
      ...L,
      back: 0.14,
      color: L.color!.replace(
        at,
        `if(!gum){ float up = smoothstep(-.045,.0,q.y); float pale = smoothstep(.10,.30,vColor.r); c = mix(c*vec3(6.4,4.7,3.0) + vec3(.030,.020,.006), c*1.05, pale); float band = smoothstep(.15,.55, sin((.5-q.x)*46.+n3(q*vec3(8.,8.,8.)+vS.z*5.)*2.6))*smoothstep(.20,.26,.5-q.x); c = mix(c, vec3(.030,.026,.018), band*.80*up); float jaw = smoothstep(.36,.38,q.x)*smoothstep(.62,.72,n3(vec3(q.x*62.,q.y*30.,vS.z*9.)))*smoothstep(.004,-.006,q.y); c = mix(c, vec3(.04,.034,.022), jaw*.85); } ${at}`,
      ),
    };
  }
}
MAKERS.yacare = Caiman as unknown as typeof Shoal;
registerSpecies({
  id: "yacare",
  name: "Yacare caiman",
  latin: "Caiman yacare",
  shape: "body",
  group: "Pond and river",
  cm: 200,
  water: "fresh",
  temp: [20, 34],
  diet: "meat",
  temper: "predator",
  speed: 0.16,
  zone: [0.85, 1],
  most: 4,
});

// ---------- Giant otter ----------
const O = BODIES.otter;
const COCOA = tone("#4a2a1a");
const DEEP = tone("#25140c");
const CREAM = tone("#e6cfa2");
BODIES.giantotter = {
  ...O,
  rough: 0.55,
  mottle: 0.12,
  eye: [0.04, 0.015, 0.024, 0.0042],
  sections: [
    [0, 0.004, -0.01, 0.009],
    [0.008, 0.014, -0.017, 0.019],
    [0.03, 0.028, -0.025, 0.03],
    [0.06, 0.035, -0.031, 0.036],
    [0.1, 0.035, -0.034, 0.036],
    [0.16, 0.038, -0.041, 0.04],
    [0.24, 0.046, -0.052, 0.05],
    [0.34, 0.05, -0.057, 0.054],
    [0.44, 0.048, -0.053, 0.053],
    [0.53, 0.04, -0.042, 0.046],
    [0.6, 0.027, -0.026, 0.038],
    [0.68, 0.018, -0.016, 0.034],
    [0.78, 0.012, -0.01, 0.034],
    [0.88, 0.008, -0.007, 0.029],
    [0.95, 0.005, -0.004, 0.018],
    [1, 0.001, -0.001, 0.004],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.25, -0.032, 0.034],
        [0.258, -0.058, 0.048],
        [0.262, -0.08, 0.054],
        [0.262, -0.094, 0.054],
      ],
      chord: [0.036, 0.034, 0.042, 0.02],
      thick: 0.34,
    },
    {
      part: 2,
      pair: true,
      edge: [
        [-0.055, -0.024, 0.036],
        [-0.09, -0.04, 0.06],
        [-0.13, -0.05, 0.08],
        [-0.17, -0.054, 0.09],
      ],
      chord: [0.05, 0.054, 0.066, 0.03],
      thick: 0.16,
    },
  ],
  paint: (l) => {
    const n = noise(l.p.x * 60, l.p.y * 80, l.p.z * 80);
    let c = blend(COCOA, DEEP, n * 0.6 + (l.part ? 0.3 : 0));
    if (l.part) return c;
    const patchy = noise(l.p.x * 34 + 3, 2, l.p.z * 46);
    c = blend(
      c,
      CREAM,
      ss(0.205, 0.165, l.s + (patchy - 0.5) * 0.05) * ss(0.012, 0.026, l.s) * ss(-0.28, -0.58, l.v + (patchy - 0.5) * 0.7),
    ); // the throat patch, different in every otter
    return blend(c, [0.02, 0.012, 0.01], l.s < 0.008 ? 0.9 : 0);
  },
};
registerSpecies({
  id: "giantotter",
  name: "Giant otter",
  latin: "Pteronura brasiliensis",
  shape: "body",
  group: "Seals, otters and manatees",
  cm: 165,
  water: "fresh",
  temp: [20, 32],
  diet: "meat",
  temper: "predator",
  speed: 0.75,
  zone: [0.3, 0.98],
  school: 0.65,
  wave: 0.9,
  mood: "look",
  most: 8,
});

registerSpecies({
  id: "dorado",
  name: "Golden dorado",
  latin: "Salminus brasiliensis",
  shape: "side",
  group: "Pond and river",
  cm: 80,
  water: "fresh",
  temp: [17, 31],
  diet: "meat",
  temper: "predator",
  speed: 0.6,
  zone: [0.2, 0.8],
  school: 0.3,
  wave: 0.5,
  mood: "charge",
  most: 12,
});
registerSpecies({
  id: "motoro",
  name: "Ocellate river stingray",
  latin: "Potamotrygon motoro",
  shape: "plan",
  group: "Rays and turtles",
  cm: 80,
  water: "fresh",
  temp: [21, 32],
  diet: "meat",
  temper: "calm",
  speed: 0.22,
  zone: [0.02, 0.22],
  belly: "#e8dfcb",
  mood: "roll",
  most: 8,
});
