import * as THREE from "three";
import { BODIES, MAKERS, Shoal, fluke, hex, registerSpecies } from "../engine/index.ts";
import { noise } from "./shared/noise.ts";

const ss = THREE.MathUtils.smoothstep;
type RGB = ReturnType<typeof hex>;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// ---------- Yangtze finless porpoise: round head, a fixed smile, and a low ridge where others have a fin ----------
BODIES.finless = {
  mode: 0,
  rough: 0.3,
  mottle: 0.04,
  eye: [0.082, 0.0, 0.044, 0.0034],
  sections: [
    [0, 0.008, -0.02, 0.012],
    [0.01, 0.028, -0.032, 0.028],
    [0.03, 0.046, -0.041, 0.043],
    [0.06, 0.058, -0.05, 0.054],
    [0.1, 0.063, -0.058, 0.062],
    [0.15, 0.064, -0.067, 0.068],
    [0.22, 0.074, -0.081, 0.08],
    [0.33, 0.086, -0.092, 0.091],
    [0.45, 0.084, -0.087, 0.087],
    [0.57, 0.07, -0.07, 0.069],
    [0.69, 0.05, -0.049, 0.046],
    [0.8, 0.033, -0.031, 0.025],
    [0.9, 0.019, -0.018, 0.014],
    [0.97, 0.009, -0.009, 0.01],
    [1, 0.002, -0.002, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.275, -0.056, 0.058],
        [0.24, -0.086, 0.092],
        [0.19, -0.112, 0.124],
        [0.145, -0.124, 0.142],
      ],
      chord: [0.078, 0.08, 0.054, 0.006],
      thick: 0.13,
    },
    fluke(0.135, 0.078),
  ],
  paint: (l) => {
    const back = hex("#4b545c");
    const low = hex("#8b9499");
    if (l.part) return mix(back, low, l.under * 0.4);
    let c = mix(low, back, ss(l.v, -0.85, 0.1));
    c = mix(c, hex("#a9b0b2"), (1 - ss(Math.hypot((l.s - 0.035) / 0.035, (l.p.y + 0.036) / 0.016), 0.6, 1.2)) * 0.55);
    const m = l.p.y - (-0.022 + 3.2 * Math.max(0, l.s - 0.03) ** 2 * 3);
    return l.s < 0.072 && l.s > 0.004 ? mix(c, hex("#22282c"), (1 - ss(Math.abs(m), 0.001, 0.0034)) * 0.85) : c;
  },
};
registerSpecies({
  id: "finless",
  name: "Yangtze finless porpoise",
  latin: "Neophocaena asiaeorientalis",
  group: "Whales and dolphins",
  cm: 160,
  water: "fresh",
  temp: [4, 30],
  diet: "meat",
  temper: "predator",
  speed: 0.5,
  zone: [0.25, 0.9],
  shape: "body",
  school: 0.6,
  mood: "look",
});

// ---------- Chinese sturgeon: five rows of bony plates and a shark's tail ----------
BODIES.csturgeon = {
  mode: 1,
  rough: 0.55,
  mottle: 0.1,
  eye: [0.108, 0.013, 0.04, 0.0036],
  sections: [
    [0, 0.006, -0.004, 0.008],
    [0.015, 0.011, -0.01, 0.019],
    [0.05, 0.021, -0.02, 0.034],
    [0.09, 0.033, -0.029, 0.044],
    [0.13, 0.043, -0.037, 0.051],
    [0.18, 0.053, -0.045, 0.057],
    [0.26, 0.064, -0.055, 0.065],
    [0.36, 0.068, -0.06, 0.068],
    [0.47, 0.061, -0.056, 0.061],
    [0.58, 0.049, -0.045, 0.048],
    [0.68, 0.036, -0.033, 0.034],
    [0.76, 0.026, -0.023, 0.022],
    [0.83, 0.02, -0.016, 0.015],
    [0.9, 0.022, -0.006, 0.009],
    [0.96, 0.026, 0.008, 0.005],
    [1, 0.03, 0.022, 0.002],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.3, -0.04, 0.05],
        [0.265, -0.05, 0.088],
        [0.225, -0.056, 0.118],
        [0.195, -0.058, 0.132],
      ],
      chord: [0.075, 0.07, 0.046, 0.006],
      thick: 0.11,
    },
    {
      part: 3,
      pair: true,
      edge: [
        [-0.115, -0.044, 0.028],
        [-0.15, -0.064, 0.046],
        [-0.178, -0.074, 0.054],
      ],
      chord: [0.06, 0.044, 0.006],
      thick: 0.11,
    },
    {
      part: 3,
      edge: [
        [-0.205, 0.036, 0],
        [-0.24, 0.066, 0],
        [-0.272, 0.09, 0],
      ],
      chord: [0.105, 0.062, 0.008],
      thick: 0.07,
    },
    {
      part: 3,
      edge: [
        [-0.235, -0.028, 0],
        [-0.265, -0.056, 0],
        [-0.29, -0.072, 0],
      ],
      chord: [0.06, 0.042, 0.006],
      thick: 0.08,
    },
    {
      part: 3,
      edge: [
        [-0.345, -0.01, 0],
        [-0.385, -0.052, 0],
        [-0.42, -0.085, 0],
      ],
      chord: [0.115, 0.07, 0.008],
      thick: 0.07,
    },
    {
      part: 3,
      edge: [
        [-0.335, 0.016, 0],
        [-0.42, 0.046, 0],
        [-0.51, 0.086, 0],
        [-0.575, 0.112, 0],
      ],
      chord: [0.09, 0.075, 0.05, 0.004],
      thick: 0.07,
    },
  ],
  paint: (l) => {
    const back = hex("#5a5548");
    const low = hex("#d9d2bf");
    const n = noise(l.p.x * 90, l.p.y * 90, l.p.z * 90);
    if (l.part) return mix(mix(back, hex("#8f8670"), 0.3), hex("#3f3b32"), n * 0.4);
    let c = mix(low, back, ss(l.v, -0.32, -0.02));
    c = mix(c, hex("#35322b"), n * 0.35 * ss(l.v, -0.2, 0.3));
    if (l.s < 0.16) c = mix(c, hex("#4a4539"), ss(noise(l.p.x * 160, l.p.y * 160, l.p.z * 160), 0.55, 0.8) * 0.5);
    return c;
  },
};
class Sturgeon extends Shoal {
  protected override async build() {
    const o = await super.build();
    const g = o.geo;
    const P = Array.from(g.getAttribute("position").array);
    const N = Array.from(g.getAttribute("normal").array);
    const C = Array.from(g.getAttribute("color").array);
    const F = Array.from(g.getAttribute("aFin").array);
    const I = Array.from(g.index!.array);
    const sec = BODIES.csturgeon.sections;
    const at = (s: number) => {
      let i = 0;
      while (i < sec.length - 2 && sec[i + 1][0] < s) i++;
      const a = sec[i];
      const b = sec[i + 1];
      const t = (s - a[0]) / (b[0] - a[0]);
      return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t);
    };
    const add = (q: THREE.BufferGeometry, c: RGB, tip: RGB) => {
      q.computeVertexNormals();
      const b = P.length / 3;
      const p = q.getAttribute("position");
      const n = q.getAttribute("normal");
      q.computeBoundingSphere();
      const m = q.boundingSphere!;
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        const k = Math.min(1, Math.hypot(p.getY(i) - m.center.y, p.getZ(i) - m.center.z) / m.radius);
        C.push(...mix(tip, c, k));
        F.push(0, 0, 0, 0);
      }
      for (const i of q.index!.array) I.push(i + b);
      q.dispose();
    };
    const X = new THREE.Vector3(1, 0, 0);
    const M = new THREE.Matrix4();
    const plate = (s: number, ang: number, size: number, high: number) => {
      const [t, b, w] = at(s);
      const out = new THREE.Vector3(0, Math.sin(ang), Math.cos(ang));
      const side = new THREE.Vector3().crossVectors(out, X).normalize();
      const cy = (t + b) / 2;
      const r = new THREE.Vector3(0.5 - s, cy + ((t - b) / 2) * Math.sin(ang), w * Math.cos(ang));
      const q = new THREE.ConeGeometry(1, 1, 7, 2).translate(0, 0.32, 0);
      M.makeBasis(X.clone().multiplyScalar(size), out.multiplyScalar(high), side.multiplyScalar(size * 0.62));
      const p = q.getAttribute("position");
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - Math.max(0, p.getY(i)) * 0.5);
      q.applyMatrix4(M);
      q.translate(r.x, r.y, r.z);
      add(q, hex("#6f6959"), hex("#cfc6ae"));
    };
    for (let i = 0; i < 13; i++) plate(0.175 + i * 0.039, Math.PI / 2, 0.02 * (1 - i * 0.025), 0.017);
    for (const z of [1, -1]) {
      for (let i = 0; i < 30; i++) {
        const s = 0.165 + i * 0.0225;
        const a = 0.02;
        plate(s, z > 0 ? a : Math.PI - a, 0.0125 * (1 - i * 0.016), 0.0085);
      }
      for (let i = 0; i < 11; i++) {
        const a = -0.95;
        plate(0.225 + i * 0.031, z > 0 ? a : Math.PI - a, 0.014, 0.009);
      }
      for (const [x, w] of [
        [0.444, 0.007],
        [0.44, 0.017],
      ]) {
        const q = new THREE.CylinderGeometry(0.0006, 0.0016, 0.034, 5, 4)
          .rotateX(Math.PI)
          .rotateZ(-0.45)
          .translate(x - 0.008, -0.031, z * w);
        add(q, hex("#cbbfa6"), hex("#cbbfa6"));
      }
    }
    const n = new THREE.BufferGeometry();
    n.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    n.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    n.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    n.setAttribute("aFin", new THREE.Float32BufferAttribute(F, 4));
    n.setIndex(I);
    g.dispose();
    return { ...o, geo: n };
  }
}
MAKERS.csturgeon = Sturgeon;
registerSpecies({
  id: "csturgeon",
  name: "Chinese sturgeon",
  latin: "Acipenser sinensis",
  group: "Pond and river",
  cm: 270,
  water: "fresh",
  temp: [8, 26],
  diet: "meat",
  temper: "calm",
  speed: 0.22,
  zone: [0.05, 0.4],
  shape: "body",
  school: 0,
  mood: "roll",
});
registerSpecies({
  id: "silvercarp",
  name: "Silver carp",
  latin: "Hypophthalmichthys molitrix",
  group: "Pond and river",
  cm: 72,
  water: "fresh",
  temp: [6, 30],
  diet: "plankton",
  temper: "calm",
  speed: 0.7,
  zone: [0.35, 0.9],
  shape: "side",
  school: 0.7,
  wave: 0.55,
  leap: 0.5,
  mood: "dart",
});
