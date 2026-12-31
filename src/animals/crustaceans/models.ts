import * as THREE from "three";
import type { Model } from "../../engine/index.ts";
import { BLACK, leg, mix, S, tex } from "./parts.ts";
import { BODY, CLUB, col, EYE, FEELER, FLAP, flat, LEG, mesh, model, type Paint, Rig, wob } from "./rig.ts";
export { type CrabLook, crab, reefcrab, shorecrab, sallycrab, decoratorcrab, hermitcrab } from "./crabs.ts";

/** Shrimps of the cleaner family share a body plan: humped, thin legged, with very long feelers. */
function shrimp(o: { body: Paint; tail: Paint; feeler: Paint; leg: Paint; clear: number; longFeelers: number; sides?: number }) {
  const r = new Rig();
  r.tube(
    [
      [0.36, 0.245, 0],
      [0.24, 0.235, 0],
      [0.08, 0.245, 0],
      [-0.08, 0.275, 0],
      [-0.2, 0.26, 0],
      [-0.3, 0.19, 0],
      [-0.36, 0.125, 0],
    ],
    [
      [0.004, 0.003],
      [0.032, 0.026],
      [0.062, 0.048],
      [0.072, 0.056],
      [0.074, 0.056],
      [0.07, 0.052],
      [0.064, 0.046],
      [0.056, 0.04],
      [0.046, 0.034],
      [0.034, 0.026],
      [0.018, 0.018],
    ],
    { paint: o.body, sides: o.sides ?? 14, steps: 54, ridges: 9, ridge: 0.09 },
  );
  r.tube(
    [
      [0.27, 0.265, 0],
      [0.36, 0.285, 0],
      [0.43, 0.3, 0],
    ],
    [
      [0.012, 0.006],
      [0.008, 0.004],
      [0.001, 0.001],
    ],
    { paint: o.body, sides: 5 },
  ); // the beak
  for (const [dz, l] of [
    [0, 1],
    [0.5, 0.95],
    [-0.5, 0.95],
    [0.95, 0.85],
    [-0.95, 0.85],
  ])
    r.tube(
      [
        [-0.345, 0.13, dz * 0.012],
        [-0.41, 0.09, dz * 0.05],
        [-0.47, 0.055, dz * 0.095],
      ],
      [
        [0.008, 0.012],
        [0.007, 0.032],
        [0.005, 0.036 * l],
        [0.002, 0.012],
      ],
      { kind: FLAP, w: (t) => t * 0.2, paint: o.tail, sides: 8 },
    );
  for (let i = 0; i < 5; i++)
    for (const s of [1, -1]) {
      const x = -0.03 - i * 0.05;
      const y = 0.205 - Math.max(0, i - 2) * 0.022;
      r.tube(
        [
          [x, y, s * 0.02],
          [x - 0.012, y - 0.035, s * 0.026],
          [x - 0.03, y - 0.065, s * 0.024],
        ],
        [
          [0.006, 0.012],
          [0.005, 0.017],
          [0.002, 0.006],
        ],
        { kind: FLAP, phase: i, w: (t) => t, paint: o.tail, sides: 6 },
      );
    }
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      const x = 0.17 - i * 0.045;
      const f = 0.5 - i * 0.27;
      const th = i < 2 ? 0.01 : 0.008;
      r.tube(
        [
          [x, 0.195, s * 0.025],
          [x + f * 0.09, 0.165 + (i < 2 ? 0.02 : 0.03), s * 0.1],
          [x + f * 0.17, 0.09, s * 0.135],
          [x + f * 0.24, 0, s * 0.155],
        ],
        [
          [th, th],
          [th * 0.9, th * 0.9],
          [th * 0.75, th * 0.75],
          [th * 0.6, th * 0.6],
          [th * 0.2, th * 0.2],
        ],
        { kind: LEG, phase: i * 1.7 + (s > 0 ? 0 : Math.PI), side: s, w: (t) => t, paint: o.leg, sides: 5, steps: 14 },
      );
    }
    r.tube(
      [
        [0.245, 0.26, s * 0.015],
        [0.29, 0.275, s * 0.042],
      ],
      [
        [0.008, 0.008],
        [0.01, 0.01],
      ],
      { kind: EYE, side: s, w: () => 1, paint: o.body, sides: 6 },
    ).blob([0.296, 0.278, s * 0.047], [0.017, 0.017, 0.017], { kind: EYE, side: s, w: 1, paint: BLACK });
    r.tube(
      [
        [0.27, 0.235, s * 0.02],
        [0.34, 0.235, s * 0.04],
        [0.4, 0.23, s * 0.05],
      ],
      [
        [0.004, 0.01],
        [0.004, 0.018],
        [0.001, 0.008],
      ],
      { paint: o.tail, sides: 6 },
    );
    // two pairs forked at the front, one very long pair sweeping round
    [
      [0.55, 0.24, 0.1],
      [0.5, 0.02, 0.26],
      [0.95, 0.16, 0.52],
    ].forEach(([x, y, z], i) => {
      const L = o.longFeelers;
      r.tube(
        [
          [0.31, 0.245, s * 0.022],
          [0.31 + x * 0.3 * L, 0.25 + y * 0.75, s * (0.03 + z * 0.35)],
          [0.31 + x * 0.65 * L, 0.25 + y, s * (0.03 + z * 0.75)],
          [0.31 + x * L * (i === 2 ? 0.85 : 1), 0.25 + y * 0.55, s * (0.03 + z * 1.2)],
        ],
        [
          [0.0062, 0.0062],
          [0.0052, 0.0052],
          [0.0042, 0.0042],
          [0.002, 0.002],
        ],
        { kind: FEELER, phase: i * 1.3, side: s, w: (t) => t, paint: o.feeler, sides: 4, steps: 20 },
      );
    });
  }
  return model(r, { rough: 0.3, coat: 0.7, stride: [0.045, 0, 0], flex: 2.2, mottle: 0.12, clear: o.clear });
}
export const cleanershrimp = async () => {
  const red = col("#d3120e");
  const white = col("#fff8ee");
  const tan = col("#e8b070");
  const pale = col("#f4dcb0");
  return shrimp({
    clear: 0.22,
    longFeelers: 1,
    body: (_p, _t, a) => {
      const d = Math.min(a, 1 - a);
      return d < 0.045 ? white : d < 0.19 ? red : mix(tan, pale, S(d, 0.2, 0.42));
    },
    tail: (p, t) => mix(red, white, S(Math.abs(Math.sin(p.z * 60 + t * 5)), 0.75, 0.9)),
    feeler: flat("#ffffff"),
    leg: (_, t) => mix(col("#e9a45e"), white, t),
  });
};
/** Digs and keeps the burrow that it shares with a goby: cream bands on brown, stout. */
export const pistolshrimp = async () => {
  const brown = col("#8a4f2a");
  const cream = col("#f3dfae");
  const rust = col("#c46a2c");
  return shrimp({
    clear: 0.1,
    longFeelers: 0.55,
    body: (_p, t, a) => mix(mix(brown, rust, S(Math.sin(a * 9 + t * 7), 0, 1)), cream, S(Math.abs(Math.sin(t * 13 + 0.4)), 0.72, 0.82)),
    tail: (p, t) => mix(rust, cream, S(Math.sin(p.z * 70 + t * 5), 0.4, 0.7)),
    feeler: flat("#e0562a"),
    leg: (_, t) => mix(cream, rust, Math.sin(t * 16) * 0.5 + 0.5),
  });
};
export const peppermintshrimp = async () => {
  const red = col("#c01a1c");
  const pale = col("#f3cdb8");
  return shrimp({
    clear: 0.28,
    longFeelers: 0.8,
    sides: 26,
    body: (_p, t, a) => {
      const s = Math.cos(a * Math.PI * 2 * 6) > 0.35 || Math.sin(t * 56) > 0.96;
      return s ? red : pale;
    },
    tail: (p, _t) => mix(pale, red, Math.sin(p.z * 160) * 0.5 + 0.3),
    feeler: flat("#c9383a"),
    leg: (_, t) => mix(red, pale, Math.sin(t * 22) * 0.5 + 0.5),
  });
};
export async function mantisshrimp(): Promise<Model> {
  const r = new Rig();
  const g = col("#1f7a3a");
  const dk = col("#0d3a24");
  const or = col("#e8541c");
  const bl = col("#1a5fd0");
  const cy = col("#22c4c0");
  const wh = col("#f2ead2");
  const rd = col("#c81e1a");
  const ol = col("#6d8a2a");
  const body: Paint = (p, t, a) => {
    const d = Math.min(a, 1 - a);
    const seg = (t * 13) % 1;
    let c = mix(mix(g, ol, wob(p, 22) * 0.5 + 0.4), dk, S(seg, 0.78, 0.95) * 0.85);
    if (seg < 0.12) c = mix(c, cy, 0.5);
    c = mix(c, or, S(d, 0.3, 0.42) * 0.8);
    if (t < 0.24 && d > 0.1 && d < 0.36) {
      const u = Math.sin(p.x * 120) * Math.sin(a * 70);
      c = u > 0.35 ? wh : u > 0.1 ? col("#3a1608") : c;
    }
    return c;
  };
  r.tube(
    [
      [0.33, 0.2, 0],
      [0.2, 0.185, 0],
      [0.04, 0.125, 0],
      [-0.14, 0.1, 0],
      [-0.3, 0.095, 0],
      [-0.41, 0.085, 0],
    ],
    [
      [0.012, 0.02],
      [0.04, 0.052],
      [0.05, 0.066],
      [0.052, 0.07],
      [0.048, 0.062],
      [0.05, 0.068],
      [0.052, 0.076],
      [0.053, 0.08],
      [0.053, 0.082],
      [0.05, 0.08],
      [0.042, 0.072],
      [0.024, 0.055],
    ],
    { paint: body, sides: 18, steps: 78, ridges: 13, ridge: 0.12 },
  );
  r.tube(
    [
      [-0.4, 0.085, 0],
      [-0.45, 0.078, 0],
      [-0.5, 0.062, 0],
    ],
    [
      [0.034, 0.058],
      [0.03, 0.06],
      [0.014, 0.045],
      [0.004, 0.02],
    ],
    { paint: (p, t) => mix(g, rd, Math.abs(Math.sin(p.z * 90)) * 0.6 + t * 0.3), sides: 12 },
  );
  for (const s of [1, -1]) {
    for (const [o, l] of [
      [0.4, 1],
      [0.9, 0.85],
    ])
      r.tube(
        [
          [-0.4, 0.07, s * 0.05],
          [-0.45, 0.06, s * (0.07 + o * 0.035)],
          [-0.52, 0.045, s * (0.075 + o * 0.075)],
        ],
        [
          [0.012, 0.015],
          [0.008, 0.032 * l],
          [0.006, 0.036 * l],
          [0.002, 0.012],
        ],
        { kind: FLAP, w: (t) => t * 0.2, paint: (_p, t) => (t > 0.75 ? bl : t > 0.5 ? rd : mix(or, g, t)), sides: 8 },
      );
    for (let i = 0; i < 5; i++) {
      const x = -0.1 - i * 0.062;
      r.tube(
        [
          [x, 0.07, s * 0.05],
          [x - 0.01, 0.035, s * 0.066],
          [x - 0.025, 0.008, s * 0.06],
        ],
        [
          [0.009, 0.016],
          [0.006, 0.026],
          [0.002, 0.01],
        ],
        { kind: FLAP, phase: i, w: (t) => t, paint: (_, t) => mix(or, rd, t), sides: 6 },
      );
    }
    for (let i = 0; i < 3; i++) {
      const x = 0.06 - i * 0.05;
      leg(
        r,
        [x, 0.1, s * 0.045],
        [x + 0.02, 0.1, s * 0.12],
        [x + 0.03, 0.05, s * 0.145],
        [x + 0.035, 0, s * 0.15],
        0.0085,
        i * 2.1 + (s > 0 ? 0 : Math.PI),
        s,
        (_, t) => mix(ol, bl, S(t, 0.4, 0.8)),
        1.1,
      );
    }
    // folded clubs, held ready under the head
    r.tube(
      [
        [0.18, 0.15, s * 0.05],
        [0.27, 0.1, s * 0.085],
        [0.36, 0.135, s * 0.075],
      ],
      [
        [0.018, 0.015],
        [0.03, 0.021],
        [0.034, 0.022],
        [0.024, 0.018],
      ],
      { kind: CLUB, side: s, w: (t) => t * 0.6, paint: (_p, t) => mix(or, ol, Math.sin(t * 9) * 0.4 + 0.3), sides: 10 },
    ).tube(
      [
        [0.36, 0.14, s * 0.075],
        [0.3, 0.165, s * 0.083],
        [0.245, 0.155, s * 0.086],
      ],
      [
        [0.018, 0.015],
        [0.027, 0.021],
        [0.024, 0.019],
        [0.008, 0.007],
      ],
      { kind: CLUB, side: s, w: (t) => 1 - t * 0.3, paint: (_, t) => mix(rd, or, t), sides: 9 },
    );
    r.tube(
      [
        [0.32, 0.205, s * 0.015],
        [0.365, 0.232, s * 0.04],
      ],
      [
        [0.01, 0.01],
        [0.012, 0.012],
      ],
      { kind: EYE, side: s, w: () => 1, paint: flat("#3a9ad0"), sides: 7 },
    ).blob([0.378, 0.25, s * 0.046], [0.021, 0.031, 0.023], {
      kind: EYE,
      side: s,
      w: 1,
      turn: [s * 0.35, 0, 0.25],
      detail: 14,
      paint: (_, _a, v) => (Math.abs(v - 0.5) < 0.055 ? col("#191022") : mix(col("#8a5fc0"), col("#4fc0b0"), Math.abs(v - 0.5) * 2)),
    });
    r.tube(
      [
        [0.29, 0.18, s * 0.04],
        [0.36, 0.185, s * 0.1],
        [0.43, 0.19, s * 0.15],
      ],
      [
        [0.008, 0.01],
        [0.006, 0.034],
        [0.006, 0.036],
        [0.002, 0.008],
      ],
      {
        kind: FEELER,
        side: s,
        w: (t) => t * 0.35,
        paint: (p, t) => (t > 0.78 ? rd : t > 0.4 ? mix(cy, bl, Math.abs(Math.sin(p.z * 160))) : ol),
        sides: 8,
      },
    );
    for (const [x, y, z] of [
      [0.26, 0.1, 0.05],
      [0.24, 0.02, 0.12],
      [0.3, 0.06, 0.2],
    ])
      r.tube(
        [
          [0.33, 0.195, s * 0.02],
          [0.33 + x * 0.5, 0.2 + y, s * (0.02 + z * 0.5)],
          [0.33 + x, 0.2 + y * 0.6, s * (0.02 + z)],
        ],
        [
          [0.005, 0.005],
          [0.004, 0.004],
          [0.0012, 0.0012],
        ],
        { kind: FEELER, phase: z * 20, side: s, w: (t) => t, paint: flat("#d8602a"), sides: 4, steps: 10 },
      );
  }
  return model(r, { rough: 0.28, coat: 0.9, stride: [0.05, 0, 0], mottle: 0.5, clear: 0.08, spots: ["#0b2a1a", 90, 0.34, 0.55] });
}
export async function spinylobster(): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh("lobster"), tex("lobster")]);
  const r = new Rig();
  const a = col("#b0593a");
  const b = col("#4a2f4c");
  const w = col("#fff2d0");
  const P = (p: THREE.Vector3) => mix(mix(a, b, wob(p, 14) * 0.7 + 0.4), w, 0).multiplyScalar(1.7);
  r.scan(g, new THREE.Matrix4(), P, (p) => {
    const z = Math.abs(p.z);
    const foot = S(z, 0.1, 0.34) * (p.x < 0.3 ? 1 : S(z, 0.04, 0.12));
    return p.x > -0.25 && z > 0.1
      ? [LEG, p.x * 17 + (p.z > 0 ? 0 : Math.PI), Math.max(foot, S(0.1 - p.y, 0, 0.1) * 0.8), Math.sign(p.z)]
      : [BODY, 0, 0, 0];
  });
  for (const s of [1, -1]) {
    r.tube(
      [
        [0.17, 0.24, s * 0.13],
        [0.36, 0.33, s * 0.2],
        [0.62, 0.47, s * 0.34],
        [0.95, 0.6, s * 0.52],
        [1.25, 0.62, s * 0.68],
      ],
      [
        [0.017, 0.017],
        [0.013, 0.013],
        [0.01, 0.01],
        [0.007, 0.007],
        [0.002, 0.002],
      ],
      {
        kind: FEELER,
        side: s,
        w: (t) => t * 1.1,
        paint: (_p, t) => mix(col("#7a3a26"), w, Math.sin(t * 60) > 0.75 ? 0.6 : 0),
        sides: 7,
        steps: 40,
      },
    );
    r.tube(
      [
        [0.24, 0.25, s * 0.03],
        [0.34, 0.31, s * 0.05],
        [0.46, 0.34, s * 0.1],
      ],
      [
        [0.007, 0.007],
        [0.005, 0.005],
        [0.0015, 0.0015],
      ],
      { kind: FEELER, side: s, phase: 2, w: (t) => t * 0.5, paint: flat("#6a3a30"), sides: 5, steps: 10 },
    );
  }
  return model(r, { map, normalMap, rough: 0.5, coat: 0.35, stride: [0.05, 0, 0], mottle: 0.25, spots: ["#f6e6bf", 80, 0.34, 0.8] });
}
