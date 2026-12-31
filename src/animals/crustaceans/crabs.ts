// Crabs, and the hermit crab in its shell.
import * as THREE from "three";
import type { Model } from "../../engine/index.ts";
import { BLACK, leg, mix, rnd, S, tex, under } from "./parts.ts";
import { BODY, CLAW, col, EYE, FEELER, flat, mesh, model, type Paint, Rig, SOFT, wob } from "./rig.ts";

export interface CrabLook {
  shell(p: THREE.Vector3, up: number): THREE.Color;
  claw(p: THREE.Vector3, tip: number): THREE.Color;
  leg: Paint;
  rough?: number;
  coat?: number;
  mottle?: number;
  fuzz?: number;
  legs?: number;
  spots?: [string, number, number, number];
  bits?(r: Rig): void;
}
/** Carapace and claws from the Smithsonian blue crab, with walking legs of our own. */
export async function crab(o: CrabLook): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh("crab"), tex("crab")]);
  const r = new Rig();
  const lift = 0.16;
  const L = o.legs ?? 1;
  r.scan(
    g,
    new THREE.Matrix4().makeTranslation(0, lift, 0),
    (p, n) => {
      const k = S(p.x, 0.19, 0.23) * (Math.abs(p.z) < 0.6 ? 1 : 0);
      const tip = S(0.17 - Math.abs(p.z), 0, 0.1) * S(p.x, 0.25, 0.28);
      return k > 0.5 || Math.abs(p.z) > 0.24 ? o.claw(p, tip) : o.shell(p, n.y);
    },
    (p) => {
      const c = Math.max(S(p.x, 0.18, 0.3), S(Math.abs(p.z), 0.24, 0.36) * S(p.x, 0.05, 0.15));
      return c > 0 ? [CLAW, 0, c, Math.sign(p.z)] : [BODY, 0, 0, 0];
    },
  );
  r.close(
    g,
    new THREE.Matrix4().makeTranslation(0, lift, 0),
    (c) => new THREE.Vector3(0.02, lift + 0.02, Math.sign(c.z) * 0.125),
    (p) => o.shell(p, -0.3).clone().multiplyScalar(0.6),
  );
  for (const s of [1, -1]) {
    [
      [0.07, 26],
      [0.01, 5],
      [-0.05, -16],
      [-0.105, -42],
    ].forEach(([x, a], i) => {
      const q = (a * Math.PI) / 180;
      const l = [0.92, 1, 1, 0.86][i] * L;
      const X = (d: number) => x + Math.sin(q) * d * l;
      const Z = (d: number) => s * (0.15 + Math.cos(q) * d * l);
      leg(
        r,
        [x, lift - 0.03, s * 0.13],
        [X(0.17), lift + 0.1, Z(0.17)],
        [X(0.27), lift + 0.03, Z(0.27)],
        [X(0.37), 0, Z(0.36)],
        0.021,
        i * 2.4 + (s > 0 ? 0 : Math.PI),
        s,
        o.leg,
      );
    });
    r.tube(
      [
        [0.155, lift + 0.035, s * 0.045],
        [0.185, lift + 0.06, s * 0.052],
      ],
      [
        [0.01, 0.01],
        [0.011, 0.011],
      ],
      { kind: EYE, side: s, w: () => 1, paint: (p) => o.shell(p, 1), sides: 6 },
    ).blob([0.19, lift + 0.069, s * 0.053], [0.015, 0.017, 0.015], { kind: EYE, side: s, w: 1, paint: BLACK });
    r.tube(
      [
        [0.17, lift + 0.02, s * 0.025],
        [0.23, lift + 0.07, s * 0.05],
        [0.27, lift + 0.13, s * 0.07],
      ],
      [
        [0.004, 0.004],
        [0.002, 0.002],
        [0.001, 0.001],
      ],
      { kind: FEELER, side: s, w: (t) => t * 0.5, paint: o.leg, sides: 4 },
    );
  }
  o.bits?.(r);
  return model(r, {
    map,
    normalMap,
    rough: o.rough ?? 0.4,
    coat: o.coat ?? 0.5,
    stride: [0, 0, 0.1],
    mottle: o.mottle ?? 0.3,
    fuzz: o.fuzz,
    spots: o.spots,
  });
}
export const reefcrab = () => {
  const a = col("#c4200f");
  const b = col("#7c0d0a");
  const c = col("#ff7a3a");
  const tipc = col("#1b0f0e");
  return crab({
    rough: 0.3,
    coat: 0.8,
    mottle: 0.22,
    shell: (p, up) => mix(mix(mix(a, b, wob(p, 26) * 0.8 + 0.2), c, S(p.x, 0.1, 0.2) * 0.5), under, S(-up, 0.1, 0.7)),
    claw: (p, t) => mix(mix(a, c, wob(p, 20) * 0.5 + 0.2), tipc, t),
    leg: (_p, t) => mix(mix(a, b, Math.sin(t * 28) * 0.5 + 0.3), c, S(t, 0.85, 1)),
  });
};
export const shorecrab = () => {
  const a = col("#5a6328");
  const b = col("#23290f");
  const c = col("#b9a865");
  const o = col("#b5672f");
  return crab({
    rough: 0.5,
    mottle: 0.55,
    spots: ["#a89e62", 120, 0.4, 0.6],
    shell: (p, up) => mix(mix(a, b, wob(p, 40) + 0.25), mix(o, under, 0.4), S(-up, 0.1, 0.6)),
    claw: (p, t) => mix(mix(a, o, 0.35 + wob(p, 30) * 0.3), c, t * 0.6),
    leg: (p, t) => mix(mix(a, b, wob(p, 60) * 0.8 + 0.2), o, S(t, 0.6, 1) * 0.7),
  });
};
export const sallycrab = () => {
  const a = col("#d8340f");
  const b = col("#ffb02e");
  const c = col("#6fc4d8");
  const d = col("#6a1509");
  return crab({
    rough: 0.35,
    coat: 0.7,
    mottle: 0.3,
    legs: 1.08,
    spots: ["#ffc24a", 130, 0.42, 0.75],
    shell: (p, up) =>
      mix(mix(mix(a, d, wob(p, 30) * 0.9 + 0.1), b, S(p.x, 0.08, 0.2) * 0.5), c, S(-up, 0, 0.5) * 0.9 + (p.x > 0.15 ? 0.25 : 0)),
    claw: (_p, t) => mix(mix(a, col("#d9486a"), 0.4), under, t * 0.7),
    leg: (p, t) => mix(mix(a, d, Math.sin(t * 40 + p.x * 20) * 0.45 + 0.2), b, S(t, 0.9, 1) * 0.6),
  });
};
export const decoratorcrab = () => {
  const a = col("#7a5a3c");
  const b = col("#3f2c1c");
  return crab({
    rough: 0.85,
    coat: 0,
    mottle: 0.6,
    fuzz: 0.03,
    legs: 1.05,
    shell: (p) => mix(a, b, wob(p, 40) + 0.3),
    claw: (p, t) => mix(mix(a, b, wob(p, 50)), col("#d9b48a"), t * 0.6),
    leg: (_p, t) => mix(a, b, Math.sin(t * 34) * 0.4 + 0.4),
    bits(r) {
      const C = ["#c8452e", "#d98a2a", "#7a9a3c", "#b56a9a", "#e0cfa0", "#8a4a6a"].map((c) => col(c).lerp(a, 0.4));
      for (let i = 0; i < 46; i++) {
        const c = C[i % 6];
        const u = rnd(i);
        const v = rnd(i + 50);
        const onLeg = i > 32;
        const x = onLeg ? (u - 0.5) * 0.3 : -0.14 + u * 0.27;
        const z = onLeg ? (v < 0.5 ? -1 : 1) * (0.24 + rnd(i + 9) * 0.12) : (v - 0.5) * 0.34;
        const y = onLeg ? 0.215 : 0.262 - 1.6 * (x * x + z * z);
        const k = i % 3;
        const h = 0.035 + rnd(i + 7) * 0.05;
        if (k === 0) r.blob([x, y, z], [h * 0.5, h * 0.42, h * 0.5], { paint: (p) => mix(c, b, wob(p, 160) * 0.8 + 0.15), detail: 7 });
        else
          for (let j = 0; j < (k === 1 ? 5 : 3); j++) {
            const an = j * 2.4 + i;
            const s = k === 1 ? 0.5 : 0.28;
            r.tube(
              [
                [x, y - 0.01, z],
                [x + Math.cos(an) * h * s * 0.6, y + h * 0.7, z + Math.sin(an) * h * s * 0.6],
                [x + Math.cos(an) * h * s * 1.5, y + h * (1.2 + rnd(j + i)), z + Math.sin(an) * h * s * 1.5],
              ],
              k === 1
                ? [
                    [0.004, 0.004],
                    [0.003, 0.01],
                    [0.001, 0.003],
                  ]
                : [
                    [0.007, 0.007],
                    [0.009, 0.009],
                    [0.008, 0.008],
                  ],
              { kind: FEELER, phase: j, w: (t) => t * 0.35, paint: (_, t) => mix(b, c, t + 0.3), sides: 4, steps: 3 },
            );
          }
      }
    },
  });
};
export async function hermitcrab(): Promise<Model> {
  const [g, [map, normalMap]] = await Promise.all([mesh("shell"), tex("shell")]);
  const r = new Rig();
  const a = col("#c8401c");
  const b = col("#5a1608");
  const w = col("#f4e3cf");
  // spire back and up, mouth down and forward
  const M = new THREE.Matrix4()
    .makeTranslation(-0.1, 0.33, 0)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.5, 0, 1.95, "ZYX")))
    .multiply(new THREE.Matrix4().makeScale(0.62, 0.62, 0.62))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0));
  r.scan(
    g,
    M,
    () => col("#ffffff").multiplyScalar(1.9),
    () => [BODY, 0, 0, 0],
  );
  const P: Paint = (_, t) => mix(mix(a, b, Math.sin(t * 34) * 0.5 + 0.25), w, t > 0.86 ? 0.5 : 0);
  r.tube(
    [
      [0.03, 0.205, 0],
      [0.13, 0.195, 0],
      [0.25, 0.185, 0],
    ],
    [
      [0.02, 0.03],
      [0.07, 0.08],
      [0.085, 0.085],
      [0.055, 0.06],
      [0.01, 0.02],
    ],
    { kind: SOFT, paint: P, sides: 10 },
  );
  for (const s of [1, -1]) {
    [
      [0.16, 0.3, 0.5],
      [0.1, 0.34, 0.0],
    ].forEach(([x, l, f], i) =>
      leg(
        r,
        [x, 0.17, s * 0.06],
        [x + f * 0.22 + 0.05, 0.27, s * (0.06 + l * 0.55)],
        [x + f * 0.3 + 0.08, 0.15, s * (0.06 + l * 0.85)],
        [x + f * 0.5 + 0.12, 0, s * (0.06 + l)],
        0.027,
        i * 2.6 + (s > 0 ? 0 : Math.PI),
        s,
        P,
      ),
    );
    const k = s > 0 ? 1.25 : 0.9; // one claw larger than the other
    r.tube(
      [
        [0.2, 0.16, s * 0.06],
        [0.3, 0.17, s * 0.14],
        [0.37, 0.13, s * 0.14],
        [0.46, 0.1, s * 0.1],
      ],
      [
        [0.026, 0.024],
        [0.034 * k, 0.032 * k],
        [0.05 * k, 0.036 * k],
        [0.056 * k, 0.034 * k],
        [0.03 * k, 0.02 * k],
        [0.006, 0.006],
      ],
      { kind: CLAW, side: s, w: (t) => S(t, 0.1, 0.7) * 0.7, paint: P, sides: 9 },
    );
    r.tube(
      [
        [0.38, 0.155, s * 0.12],
        [0.43, 0.15, s * 0.085],
        [0.475, 0.11, s * 0.075],
      ],
      [
        [0.022 * k, 0.018],
        [0.02 * k, 0.016],
        [0.004, 0.004],
      ],
      { kind: CLAW, side: s, w: () => 0.7, paint: (p, t) => mix(P(p, t, 0), w, t), sides: 7 },
    );
    r.tube(
      [
        [0.23, 0.22, s * 0.025],
        [0.285, 0.285, s * 0.045],
      ],
      [
        [0.01, 0.01],
        [0.011, 0.011],
      ],
      { kind: EYE, side: s, w: () => 1, paint: flat("#e8924a"), sides: 6 },
    ).blob([0.29, 0.298, s * 0.047], [0.015, 0.019, 0.015], { kind: EYE, side: s, w: 1, paint: flat("#10140f") });
    r.tube(
      [
        [0.24, 0.2, s * 0.035],
        [0.36, 0.27, s * 0.13],
        [0.52, 0.3, s * 0.26],
        [0.66, 0.25, s * 0.36],
      ],
      [
        [0.006, 0.006],
        [0.004, 0.004],
        [0.0025, 0.0025],
        [0.001, 0.001],
      ],
      { kind: FEELER, side: s, w: (t) => t, paint: flat("#d4552a"), sides: 4, steps: 12 },
    );
  }
  return model(r, { map, normalMap, rough: 0.5, coat: 0.35, stride: [0.055, 0, 0], tuck: [-0.02, 0.22, 0, 0.93], mottle: 0.2 });
}
