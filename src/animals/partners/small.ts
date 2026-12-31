import * as THREE from "three";
import { type Model, NOISE, patch } from "../../engine/index.ts";

/** Small, slender fish with painted markings, for animals too rare in photographs to cut out. x runs from the tail (-.5) to the nose (.5). */
type Row = [x: number, top: number, bottom: number, half: number];
export interface Small {
  rows: Row[];
  paint(x: number, /** -1 belly, 1 back */ h: number): THREE.Color;
  eye: [x: number, y: number, r: number, color?: string];
  tail: { len: number; h: number; round?: number; color: string | ((v: number) => string) };
  fins: { x0: number; x1: number; h: number; y: number; dir: 1 | -1; color: string; spine?: number }[];
  pec?: { x: number; y: number; len: number; color: string };
  /** the ridged sucker on a remora's head */
  sucker?: boolean;
  gloss?: number;
}
export function smallFish(o: Small): Model {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const c = new THREE.Color();
  const v = (x: number, y: number, z: number, k: THREE.Color | string) => {
    c.set(k);
    P.push(x, y, z);
    C.push(c.r, c.g, c.b);
    return P.length / 3 - 1;
  };
  const grid = (b: number, n: number, m: number) => {
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = b + i * m + j;
        I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
      }
  };
  const R = o.rows;
  const curve = (k: 1 | 2 | 3) => {
    const q = new THREE.CatmullRomCurve3(
      R.map((r) => new THREE.Vector3(r[0], r[k], 0)),
      false,
      "centripetal",
    );
    return (t: number) => q.getPoint(t);
  };
  const top = curve(1);
  const low = curve(2);
  const half = curve(3);
  const N = 56;
  const M = 22;
  let b = 0;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const a = top(t);
    const l = low(t).y;
    const w = half(t).y;
    const mid = (a.y + l) / 2;
    const hh = Math.max(0.001, (a.y - l) / 2);
    for (let j = 0; j < M; j++) {
      const q = (j / (M - 1)) * Math.PI * 2;
      const y = Math.cos(q);
      const z = Math.sin(q);
      v(a.x, mid + y * hh, Math.sign(z) * Math.abs(z) ** 0.9 * Math.max(0.001, w), o.paint(a.x, y));
    }
  }
  grid(0, N, M);
  const T = R[0];
  const ty = (T[1] + T[2]) / 2;
  const col = o.tail.color;
  b = P.length / 3;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++) {
      const u = i / 5;
      const w = j / 4 - 1;
      const L = o.tail.len * (o.tail.round ? 1 - o.tail.round * w * w : 0.72 + 0.28 * w * w);
      v(
        T[0] + 0.01 - u * L,
        ty + w * THREE.MathUtils.lerp((T[1] - T[2]) / 2, o.tail.h, u ** 0.7),
        0,
        typeof col === "string" ? col : col(w),
      );
    }
  grid(b, 6, 9);
  for (const f of o.fins) {
    b = P.length / 3;
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 3; j++) {
        const u = i / 13;
        const x = THREE.MathUtils.lerp(f.x1, f.x0, u);
        const sh =
          Math.sin((Math.min(1, u * 3.2) * Math.PI) / 2) ** 0.8 * (1 - 0.55 * u) * Math.min(1, (1 - u) * 6) +
          (f.spine && u < 0.25 ? f.spine * Math.sin((u / 0.25) * Math.PI) : 0);
        v(x - (j / 2) * f.h * 0.5, f.y + ((f.dir * j) / 2) * f.h * sh, 0, f.color);
      }
    grid(b, 14, 3);
  }
  if (o.pec)
    for (const s of [1, -1]) {
      b = P.length / 3;
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          const u = i / 4;
          const w = j / 2 - 1;
          v(
            o.pec.x - u * o.pec.len * 0.85,
            o.pec.y + w * o.pec.len * 0.42 * Math.sqrt(u) - u * 0.02,
            s * (hAt(R, o.pec.x) + u * o.pec.len * 0.42),
            o.pec.color,
          );
        }
      grid(b, 5, 5);
    }
  for (const s of [1, -1]) {
    const [x, y, r, k] = o.eye;
    const z = hAt(R, x) * 0.93;
    for (const [q, d, color] of [
      [1, 0, k ?? "#d8c58a"],
      [0.62, 0.35, "#07080a"],
    ] as const) {
      b = P.length / 3;
      v(x, y, s * (z + r * (0.42 + d * 0.5)), color);
      for (let j = 0; j <= 14; j++) {
        const a = (j / 14) * Math.PI * 2;
        v(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, s * (z + r * d * 0.45 - r * 0.12), color);
        if (j) I.push(b, b + j, b + j + 1);
      }
    }
  }
  if (o.sucker) {
    b = P.length / 3;
    for (let i = 0; i < 25; i++)
      for (let j = 0; j < 7; j++) {
        const u = i / 24;
        const w = j / 3 - 1;
        const x = 0.2 + u * 0.27;
        v(
          x,
          top((x + 0.5) / 0.985).y + 0.012 + (i % 2 ? 0.01 : 0) - w * w * 0.01,
          w * 0.052 * Math.sin(Math.min(1, u * 1.02) * Math.PI) ** 0.4,
          i % 2 ? "#6d747c" : "#23282e",
        );
      }
    grid(b, 25, 7);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const vertexHead = "attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vSP, vST;";
  const vertex = `vSP = position; vST = aTint; { float k = clamp(.30 - position.x, 0., 1.); transformed.z += sin(aSwim.x + position.x*5.5)*aSwim.y*k*k*1.9 + aSwim.z*k*k*.5; }`;
  const material = patch(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.38,
      clearcoat: o.gloss ?? 0.5,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.7,
      side: THREE.DoubleSide,
    }),
    {
      key: "smallfish",
      vertexHead,
      vertex,
      fragmentHead: `varying vec3 vSP, vST; ${NOISE}`,
      color: "diffuseColor.rgb *= vST*(.90+.2*n3(vSP*90.));",
      emissive: "totalEmissiveRadiance += diffuseColor.rgb*uShallow*.14;",
    },
  );
  return {
    geometry: g,
    material,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: "smallfishd", vertexHead, vertex }),
  };
}
function hAt(R: Row[], x: number) {
  for (let i = 1; i < R.length; i++)
    if (x <= R[i][0]) return THREE.MathUtils.lerp(R[i - 1][3], R[i][3], (x - R[i - 1][0]) / (R[i][0] - R[i - 1][0]));
  return R[R.length - 1][3];
}

const col = (s: string) => new THREE.Color(s);
const S = THREE.MathUtils.smoothstep;
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, THREE.MathUtils.clamp(t, 0, 1));
export const cleanerwrasse = async () => {
  const blue = col("#2f8df0");
  const pale = col("#dceefb");
  const yellow = col("#f2e9a8");
  const ink = col("#08090d");
  return smallFish({
    rows: [
      [-0.4, 0.038, -0.034, 0.01],
      [-0.28, 0.06, -0.056, 0.026],
      [-0.05, 0.092, -0.088, 0.044],
      [0.16, 0.092, -0.088, 0.048],
      [0.32, 0.064, -0.06, 0.038],
      [0.43, 0.03, -0.034, 0.022],
      [0.49, 0.004, -0.014, 0.006],
    ],
    eye: [0.335, 0.016, 0.017, "#6b3a20"],
    gloss: 0.7,
    paint: (x, h) => {
      const w = THREE.MathUtils.lerp(0.62, 0.16, S(x, -0.42, 0.42));
      const d = Math.abs(h - 0.12);
      const base = mix(blue, mix(yellow, pale, 0.4), S(x, -0.22, 0.3));
      return mix(ink, base, S(d, w - 0.05, w + 0.07));
    },
    tail: { len: 0.11, h: 0.066, round: 0.2, color: (w) => (Math.abs(w) > 0.72 ? "#2f8df0" : "#08090d") },
    fins: [
      { x0: -0.36, x1: 0.2, h: 0.045, y: 0.066, dir: 1, color: "#2a6ec0" },
      { x0: -0.36, x1: -0.04, h: 0.038, y: -0.06, dir: -1, color: "#5aa6ee" },
    ],
    pec: { x: 0.2, y: -0.02, len: 0.12, color: "#cfe0ec" },
  });
};
export const remora = async () => {
  const dark = col("#3c444c");
  const pale = col("#8d979d");
  const ink = col("#14181c");
  return smallFish({
    rows: [
      [-0.42, 0.016, -0.016, 0.008],
      [-0.25, 0.042, -0.042, 0.024],
      [0, 0.062, -0.066, 0.042],
      [0.22, 0.06, -0.07, 0.054],
      [0.38, 0.048, -0.054, 0.054],
      [0.47, 0.03, -0.026, 0.04],
      [0.5, 0.012, -0.012, 0.022],
    ],
    eye: [0.33, -0.004, 0.013, "#a89a6a"],
    gloss: 0.25,
    paint: (x, h) => mix(ink, mix(pale, dark, S(h, -0.8, 0.5)), S(Math.abs(h + 0.05), 0.16, 0.34) * 0.8 + 0.2 * (1 - S(x, -0.3, 0.4))),
    tail: { len: 0.1, h: 0.07, color: "#1d2227" },
    fins: [
      { x0: -0.36, x1: -0.04, h: 0.062, y: 0.04, dir: 1, color: "#262c32" },
      { x0: -0.36, x1: -0.06, h: 0.058, y: -0.044, dir: -1, color: "#262c32" },
    ],
    pec: { x: 0.19, y: 0.0, len: 0.12, color: "#30373e" },
    sucker: true,
  });
};
export const pilotfish = async () => {
  const silver = col("#c4d2da");
  const steel = col("#3f5f7a");
  const band = col("#121a28");
  return smallFish({
    rows: [
      [-0.38, 0.018, -0.018, 0.01],
      [-0.24, 0.062, -0.06, 0.028],
      [-0.02, 0.112, -0.11, 0.052],
      [0.2, 0.114, -0.11, 0.06],
      [0.36, 0.078, -0.076, 0.048],
      [0.46, 0.036, -0.038, 0.026],
      [0.5, 0.006, -0.012, 0.008],
    ],
    eye: [0.375, 0.018, 0.022, "#d6cfa0"],
    gloss: 0.7,
    paint: (x, h) => mix(mix(silver, steel, S(h, -0.1, 0.8)), band, S(Math.sin((x + 0.43) * 41), -0.05, 0.25)),
    tail: { len: 0.15, h: 0.125, color: (w) => (Math.abs(w) > 0.8 ? "#e8eef0" : "#1a2434") },
    fins: [
      { x0: -0.33, x1: 0.06, h: 0.085, y: 0.07, dir: 1, color: "#2b3a50" },
      { x0: -0.33, x1: -0.06, h: 0.075, y: -0.07, dir: -1, color: "#2b3a50" },
    ],
    pec: { x: 0.2, y: -0.02, len: 0.12, color: "#8ea4b2" },
  });
};
export const shrimpgoby = async () => {
  const base = col("#f1e8cc");
  const band = col("#8f4f24");
  const gold = col("#f0b92e");
  return smallFish({
    rows: [
      [-0.38, 0.04, -0.034, 0.014],
      [-0.22, 0.062, -0.054, 0.034],
      [0, 0.08, -0.07, 0.052],
      [0.2, 0.092, -0.078, 0.066],
      [0.36, 0.092, -0.066, 0.066],
      [0.46, 0.052, -0.04, 0.048],
      [0.5, 0.01, -0.018, 0.02],
    ],
    eye: [0.355, 0.078, 0.03, "#e6c050"],
    gloss: 0.4,
    paint: (x, h) =>
      mix(
        mix(base, gold, S(x, 0.22, 0.42) * 0.8 + 0.15),
        band,
        S(Math.sin((x + 0.04 * h + 0.5) * 27), 0.15, 0.45) * (0.55 + 0.45 * S(h, -0.8, 0.1)),
      ),
    tail: { len: 0.15, h: 0.078, round: 0.35, color: "#d8c08c" },
    fins: [
      { x0: -0.02, x1: 0.2, h: 0.16, y: 0.08, dir: 1, color: "#e8b54a", spine: 0.5 },
      { x0: -0.36, x1: -0.04, h: 0.085, y: 0.062, dir: 1, color: "#e2cd96" },
      { x0: -0.34, x1: -0.06, h: 0.055, y: -0.052, dir: -1, color: "#d9bd80" },
    ],
    pec: { x: 0.22, y: -0.03, len: 0.14, color: "#efe0b4" },
  });
};
