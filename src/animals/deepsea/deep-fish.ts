// Shapes of three fish of the deep: anglerfish, lanternfish and hatchetfish.
import * as THREE from "three";
import { eye, loft, type Made, mirror, noise, PH } from "./deep-parts.ts";
import { along, cone, ell, type Field, mix, path, rgb, Sculpt, smax, smin, ss, type V3 } from "./sculpt.ts";
export { viperfish } from "./viperfish.ts";

export function anglerfish(): Made {
  const S = new Sculpt();
  const H: V3 = [0.12, -0.1, 0.175];
  const A = Math.atan2(0.22, 0.255);
  const ca = Math.cos(A);
  const sa = Math.sin(A);
  const up = [1, -1].map((s) =>
    path([mirror(H, s), mirror([0.2, 0.06, 0.172], s), mirror([0.275, 0.165, 0.115], s), [0.31, 0.212, 0.035 * s], [0.312, 0.215, 0]]),
  );
  const low = [1, -1].map((s) =>
    path([mirror(H, s), mirror([0.26, -0.115, 0.178], s), mirror([0.39, -0.055, 0.125], s), [0.462, 0.005, 0.04 * s], [0.468, 0.012, 0]]),
  );
  const dU = up.map((c) => along(c, 9));
  const dL = low.map((c) => along(c, 9));
  const cav: Field = (x, y, z) => {
    const a = x - 0.33;
    const b = y - 0.055;
    return ell(a * ca + b * sa, -a * sa + b * ca, z, 0.245, 0.125, 0.158);
  };
  const lips: Field = (x, y, z) => {
    const q = z > 0 ? 0 : 1;
    return Math.min(dU[q](x, y, z) - 0.019, dL[q](x, y, z) - 0.021);
  };
  const f: Field = (x, y, z) => {
    let d = smin(ell(x + 0.03, y, z, 0.3, 0.27, 0.215), ell(x - 0.1, y - 0.05, z, 0.225, 0.235, 0.2), 0.09);
    d = smin(d, ell(x - 0.02, y + 0.1, z, 0.26, 0.22, 0.2), 0.08);
    const c = x - 0.25;
    const e = y + 0.115;
    d = smin(d, ell(c * 0.93 + e * 0.37, -c * 0.37 + e * 0.93, z, 0.235, 0.085, 0.178), 0.05);
    d = smin(d, cone(x, y, z * 1.25, [-0.18, 0.02, 0], [-0.43, 0.02, 0], 0.15, 0.062), 0.1);
    d += 0.0016 * Math.sin(x * 47 + Math.sin(y * 31) * 2) * Math.sin(y * 53 + z * 37);
    d = smax(d, -cav(x, y, z), 0.02);
    return smin(d, lips(x, y, z), 0.022);
  };
  const jaw = (p: ArrayLike<number>) => {
    const a = p[0] - H[0];
    const b = p[1] - H[1];
    const u = a * ca + b * sa;
    const v = -a * sa + b * ca;
    return ss(0, 0.11, u) * ss(0.012, -0.03, v);
  };
  const skin = rgb("#4a3229");
  const dark = rgb("#1f1412");
  const maw = rgb("#1c0a0a");
  S.field(f, [-0.52, -0.38, -0.27], [0.52, 0.36, 0.27], 0.0095, (p) => {
    const inside = ss(0.022, 0.004, cav(...p)) * ss(0.018, 0.034, lips(...p) + 0.019);
    const n = noise(Math.round(p[0] * 60), Math.round(p[1] * 60));
    return { c: mix(mix(skin, dark, ss(0.1, -0.35, p[1]) * 0.5 + n * 0.15), maw, inside), part: 1, w: jaw(p) };
  });
  // Needle teeth of every length, some leaning in
  const tooth = (c: THREE.CatmullRomCurve3, t: number, len: number, up: number, s: number) => {
    const p = c.getPointAt(t);
    const inw = new THREE.Vector3(0.3 - p.x, 0, -p.z).multiplyScalar(0.9);
    const d = new THREE.Vector3(-sa * up, ca * up, 0).add(inw).normalize();
    const b = p.clone().addScaledVector(d, -0.012);
    const m = p
      .clone()
      .addScaledVector(d, len * 0.55)
      .add(new THREE.Vector3(0.012 * up, 0, 0.012 * s));
    const e = p
      .clone()
      .addScaledVector(d, len)
      .addScaledVector(inw, len * 0.7);
    const w = jaw(up > 0 ? [p.x, p.y - 0.03, p.z] : [p.x, p.y + 0.03, p.z]);
    S.tube(
      path([b.toArray() as V3, m.toArray() as V3, e.toArray() as V3]),
      (k) => (0.0062 + len * 0.022) * (1 - k) ** 0.75 + 0.0004,
      8,
      6,
      (k) => ({ c: mix(rgb("#8f8470"), rgb("#f3efe2"), k), part: 1, w: up > 0 ? w : 0, al: 0.96 }),
    );
  };
  [1, -1].forEach((s, q) => {
    for (let i = 0; i < 15; i++) {
      const t = 0.2 + i * 0.0545;
      const r = noise(i, 3 + q);
      const big = i % 3 === 1;
      if (t < 0.985) {
        tooth(low[q], t, (big ? 0.1 : 0.038) + r * 0.045, 1, s);
        tooth(up[q], Math.min(0.98, t + 0.02), (big ? 0.078 : 0.03) + noise(i, 9 + q) * 0.035, -1, s);
      }
    }
  });
  // Eyes: tiny, glassy, looking forwards
  for (const s of [1, -1]) {
    const e = Sculpt.onto(f, [0.225, 0.2, 0.125 * s]);
    const c: V3 = [e.p[0] + e.n[0] * 0.002, e.p[1] + e.n[1] * 0.002, e.p[2] + e.n[2] * 0.002];
    S.ball(
      c,
      0.021,
      (n) => {
        const k = n[0] * e.n[0] + n[1] * e.n[1] + n[2] * e.n[2];
        return { c: k > 0.86 ? [0.004, 0.006, 0.01] : k > 0.72 ? rgb("#7fa6a0") : dark };
      },
      18,
    );
  }
  // The fishing rod, with a lure full of glowing bacteria
  const rod = path([
    [0.255, 0.225, 0],
    [0.285, 0.315, 0],
    [0.355, 0.385, 0],
    [0.44, 0.392, 0],
  ]);
  S.tube(
    rod,
    (t) => 0.0125 - 0.005 * t,
    22,
    8,
    (t) => ({ c: mix(skin, rgb("#4a3a34"), t), part: 5, w: t * t }),
  );
  const L: V3 = [0.47, 0.385, 0];
  S.ball(
    L,
    [0.036, 0.031, 0.031],
    (n) => {
      const k = ss(-0.9, 0.5, n[0]);
      return { c: mix(rgb("#5a4a44"), rgb("#d8f4ea"), k), g: [0.55 * k, 3.4 * k, 4.4 * k], part: 5, w: 1 };
    },
    18,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28;
    const d: V3 = [0.5, Math.sin(a) * 0.7, Math.cos(a) * 0.7];
    S.tube(
      path([
        [L[0] + 0.02, L[1] + d[1] * 0.025, d[2] * 0.025],
        [L[0] + 0.055, L[1] + d[1] * 0.055, d[2] * 0.055],
        [L[0] + 0.085, L[1] + d[1] * 0.06 - 0.015, d[2] * 0.075],
      ]),
      (t) => 0.0032 * (1 - t) + 0.0006,
      7,
      5,
      (t) => ({ c: rgb("#6a7a78"), g: [0.1 * (1 - t), 0.8 * (1 - t), 1.1 * (1 - t)], part: 5, w: 1 }),
    );
  }
  // Fins stand well back on the body
  const fc = rgb("#2c1e1a");
  const fr = rgb("#8a6a5a");
  S.fin({
    root: (u) => [-0.13 - 0.22 * u, 0.245 - 0.15 * u * u, 0],
    tip: (u) => [-0.25 - 0.25 * u, 0.385 - 0.13 * u * u - 0.04 * (1 - u), 0],
    rays: 13,
    color: fc,
    ray: fr,
    al: 0.55,
    bow: 0.012,
  });
  S.fin({
    root: (u) => [-0.27 - 0.1 * u, -0.125 + 0.045 * u, 0],
    tip: (u) => [-0.36 - 0.12 * u, -0.25 + 0.07 * u, 0],
    rays: 4,
    color: fc,
    ray: fr,
    al: 0.55,
  });
  S.fin({
    root: (u) => [-0.425, 0.068 - 0.1 * u, 0],
    tip: (u) => {
      const a = (0.5 - u) * 1.5;
      return [-0.43 - 0.245 * Math.cos(a), 0.018 + 0.235 * Math.sin(a), 0];
    },
    rays: 9,
    color: fc,
    ray: fr,
    al: 0.5,
    ragged: 0.2,
    bow: 0.012,
    nv: 16,
  });
  for (const s of [1, -1])
    S.fin({
      root: (u) => [-0.1, 0.02 - 0.11 * u, 0.205 * s],
      tip: (u) => {
        const a = (0.5 - u) * 2.1;
        return [-0.1 - 0.125 * Math.cos(a), -0.035 + 0.12 * Math.sin(a), (0.205 + 0.1 * Math.cos(a)) * s];
      },
      rays: 14,
      color: fc,
      ray: fr,
      al: 0.5,
      part: 2,
      py: -0.035,
      pz: 0.205 * s,
    });
  const k = 0.88;
  const mv: V3 = [0.09, -0.03, 0];
  return {
    geo: S.geometry(k, mv),
    mode: 0,
    kind: 0,
    rough: 0.62,
    hinge: [(H[0] + mv[0]) * k, (H[1] + mv[1]) * k],
    lure: L.map((v, i) => (v + mv[i]) * k) as V3,
    lureColor: [0.35, 1.9, 2.3],
    rim: 1,
  };
}
export function lanternfish(): Made {
  const S = new Sculpt();
  const back = rgb("#26343c");
  const side = rgb("#74858a");
  const low = rgb("#98a3a2");
  const rows = [
    [0, 0.002, -0.004, 0.001],
    [0.012, 0.032, -0.038, 0.024],
    [0.04, 0.058, -0.06, 0.04],
    [0.09, 0.08, -0.08, 0.05],
    [0.18, 0.1, -0.101, 0.056],
    [0.3, 0.108, -0.106, 0.056],
    [0.45, 0.093, -0.088, 0.046],
    [0.6, 0.066, -0.058, 0.033],
    [0.74, 0.042, -0.036, 0.02],
    [0.84, 0.034, -0.03, 0.009],
  ];
  const w = loft(
    S,
    rows,
    (s, v) => {
      let c = mix(low, side, ss(-0.9, -0.2, v));
      c = mix(c, back, ss(0.15, 0.75, v));
      const gill = Math.abs(Math.hypot((s - 0.1) / 0.125, v * 0.62) - 1);
      c = mix(c, back, ss(0.1, 0.0, gill) * 0.7 * (s > 0.12 ? 1 : 0));
      const m = Math.abs(v + 0.3 + s * 1.6);
      return { c: mix(c, [0.02, 0.02, 0.025], s < 0.16 ? ss(0.09, 0.02, m) : 0) };
    },
    64,
    26,
  );
  for (const s of [1, -1]) {
    eye(S, [0.425, 0.022, w(0.075, 0.022) * 0.8 * s], 0.036, s, "#7d98a4");
    const spots: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) spots.push([0.2 + i * 0.038, -0.083 + 0.004 * i, 1]);
    for (let i = 0; i < 9; i++) spots.push([0.45 + i * 0.026, -0.066 + i * 0.0048, 0.85]);
    for (let i = 0; i < 4; i++) spots.push([0.71 + i * 0.024, -0.026, 0.8]);
    spots.push(
      [0.17, -0.03, 1],
      [0.19, -0.056, 1],
      [0.29, -0.02, 0.9],
      [0.36, -0.045, 0.9],
      [0.42, 0.01, 0.9],
      [0.5, -0.02, 0.9],
      [0.6, 0.012, 0.8],
      [0.115, -0.062, 1],
      [0.075, -0.055, 0.9],
      [0.8, 0.015, 0.8],
    );
    for (const [x, y, k] of spots)
      S.ball(
        [0.5 - x, y, (w(x, y) + 0.0004) * s],
        [0.0062 * k, 0.0062 * k, 0.0032],
        { c: rgb("#cfeaff"), g: PH.map((v) => v * 0.75) as V3 },
        6,
      );
  }
  const c = rgb("#4c5a60");
  const r = rgb("#aab4b4");
  const f = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) =>
    S.fin({ root, tip, rays, color: c, ray: r, al: 0.16, nv: 5, ...x });
  f(
    (u) => [0.13 - 0.17 * u, 0.104 - 0.018 * u, 0],
    (u) => [0.05 - 0.2 * u, 0.215 - 0.095 * u, 0],
    12,
  );
  f(
    (u) => [-0.06 - 0.17 * u, -0.078 + 0.032 * u, 0],
    (u) => [-0.13 - 0.16 * u, -0.165 + 0.085 * u, 0],
    14,
  );
  f(
    (u) => [-0.17 - 0.02 * u, 0.05, 0],
    (u) => [-0.2 - 0.02 * u, 0.076, 0],
    2,
  );
  for (const q of [1, -1])
    f(
      (u) => [-0.33, (0.03 - 0.028 * u) * q, 0],
      (u) => [-0.5 + 0.1 * u, (0.135 - 0.115 * u) * q, 0],
      9,
    );
  for (const s of [1, -1]) {
    f(
      (u) => [0.27, -0.03 - 0.025 * u, 0.05 * s],
      (u) => [0.12 + 0.05 * u, -0.055 - 0.055 * u, 0.085 * s],
      9,
      { part: 2, py: -0.04, pz: 0.05 * s },
    );
    f(
      (u) => [0.12 - 0.02 * u, -0.092, 0.02 * s],
      (u) => [0.05 - 0.02 * u, -0.145, 0.045 * s],
      6,
    );
  }
  return { geo: S.geometry(), mode: 0, kind: 1, rough: 0.32, rim: 1 };
}
export function hatchetfish(): Made {
  const S = new Sculpt();
  const back = rgb("#1d2a35");
  const silver = rgb("#8f9ca4");
  const rows = [
    [0, 0.03, 0.02, 0.002],
    [0.015, 0.06, -0.04, 0.024],
    [0.05, 0.1, -0.12, 0.048],
    [0.12, 0.15, -0.205, 0.066],
    [0.23, 0.195, -0.255, 0.074],
    [0.36, 0.205, -0.268, 0.068],
    [0.48, 0.175, -0.25, 0.054],
    [0.56, 0.13, -0.205, 0.042],
    [0.62, 0.095, -0.11, 0.03],
    [0.69, 0.074, -0.056, 0.021],
    [0.78, 0.056, -0.044, 0.014],
    [0.84, 0.052, -0.044, 0.008],
  ];
  const w = loft(
    S,
    rows,
    (s, v, p) => {
      let c = mix(silver, back, ss(0.35, 0.8, v));
      const ribs = Math.sin((s + p[1] * 0.25) * 150);
      if (p[1] < -0.13 && s < 0.6) c = mix(c, rgb("#4f606c"), ss(0.2, 0.9, ribs) * 0.6);
      const mouth = Math.abs(s - 0.035 - (0.045 - p[1]) * 0.18);
      const gill = Math.abs(Math.hypot((s - 0.06) / 0.165, (p[1] + 0.03) / 0.19) - 1);
      if (s > 0.1) c = mix(c, back, ss(0.05, 0, gill) * 0.6);
      return { c: mix(c, [0.02, 0.025, 0.03], p[1] < 0.05 && p[1] > -0.13 && s < 0.1 ? ss(0.007, 0.002, mouth) : 0) };
    },
    120,
    44,
  );
  for (const s of [1, -1]) {
    eye(S, [0.395, 0.095, w(0.105, 0.095) * 0.74 * s], 0.056, s, "#b9d8c4", 0.55);
    for (let i = 0; i < 12; i++) {
      const x = 0.17 + i * 0.031;
      const y = -0.228 - 0.012 * Math.sin((i / 11) * 3.1) + (i > 9 ? (i - 9) * 0.012 : 0);
      S.ball([0.5 - x, y, (w(x, y) + 0.001) * s], [0.0105, 0.021, 0.006], { c: rgb("#cfeaff"), g: PH.map((v) => v * 0.7) as V3 }, 9);
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.2 + i * 0.034;
      const y = -0.135 + i * 0.004;
      S.ball([0.5 - x, y, (w(x, y) + 0.001) * s], [0.008, 0.01, 0.004], { c: rgb("#cfeaff"), g: PH.map((v) => v * 0.5) as V3 }, 8);
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.71 + i * 0.028;
      const y = -0.03;
      S.ball([0.5 - x, y, (w(x, y) + 0.001) * s], [0.009, 0.011, 0.004], { c: rgb("#cfeaff"), g: PH.map((v) => v * 0.6) as V3 }, 8);
    }
  }
  const c = rgb("#4a5a66");
  const r = rgb("#b9c4c8");
  const f = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) =>
    S.fin({ root, tip, rays, color: c, ray: r, al: 0.16, ...x });
  f(
    (u) => [0.08 - 0.13 * u, 0.2 - 0.05 * u, 0],
    (u) => [0.0 - 0.17 * u, 0.325 - 0.1 * u, 0],
    9,
  );
  S.fin({
    root: (u) => [0.13 - 0.05 * u, 0.2, 0],
    tip: (u) => [0.085 - 0.03 * u, 0.3 - 0.0 * u, 0],
    rays: 5,
    color: silver,
    ray: silver,
    al: 0.8,
  });
  f(
    (u) => [-0.09 - 0.13 * u, -0.13 + 0.08 * u, 0],
    (u) => [-0.16 - 0.12 * u, -0.2 + 0.1 * u, 0],
    10,
  );
  for (const q of [1, -1])
    f(
      (u) => [-0.33, 0.004 + (0.046 - 0.044 * u) * q, 0],
      (u) => [-0.5 + 0.09 * u, 0.004 + (0.15 - 0.125 * u) * q, 0],
      9,
    );
  for (const s of [1, -1])
    f(
      (u) => [0.27, -0.1 - 0.03 * u, 0.068 * s],
      (u) => [0.1 + 0.04 * u, -0.1 - 0.08 * u, 0.11 * s],
      10,
      { part: 2, py: -0.11, pz: 0.068 * s },
    );
  return { geo: S.geometry(), mode: 0, kind: 1, rough: 0.2, rim: 1 };
}
