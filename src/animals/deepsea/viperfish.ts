// The shape of Sloane's viperfish.
import { eye, type Made, PH } from "./deep-parts.ts";
import { cone, ell, type Field, mix, path, rgb, Sculpt, smax, smin, ss, type V3 } from "./sculpt.ts";

export function viperfish(): Made {
  const S = new Sculpt();
  const H: V3 = [0.345, -0.02, 0.026];
  const spine = [
    [0.36, 0.008, 0.05],
    [0.22, 0.01, 0.056],
    [0.02, 0.008, 0.05],
    [-0.2, 0.004, 0.034],
    [-0.4, 0, 0.015],
  ];
  const f: Field = (x, y, z) => {
    const Z = z * 1.55;
    let d = 1e9;
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i];
      const b = spine[i + 1];
      d = smin(d, cone(x, y, Z, [a[0], a[1], 0], [b[0], b[1], 0], a[2], b[2]), 0.02);
    }
    d = smin(d, cone(x, y, z * 1.25, [0.36, 0.022, 0], [0.462, 0.03, 0], 0.038, 0.015), 0.02);
    const low = Math.max(
      cone(x, y, z * 0.95, [0.335, -0.03, 0], [0.492, -0.118, 0], 0.026, 0.012),
      -ell(x - 0.43, y + 0.058, z, 0.09, 0.022, 0.017),
    );
    d = smin(d, low, 0.012);
    return smax(d, -ell(x - 0.41, y + 0.026, z, 0.055, 0.012, 0.018), 0.008) * 0.8;
  };
  const jaw = (p: V3) => ss(0, 0.05, p[0] - H[0]) * ss(-0.004, -0.022, p[1] + (p[0] - H[0]) * 0.28 - 0.012);
  const back = rgb("#1b2a2e");
  const side = rgb("#6f8a8c");
  S.field(f, [-0.43, -0.15, -0.055], [0.52, 0.09, 0.055], 0.0052, (p, n) => ({
    c: mix(
      mix(side, back, ss(-0.1, 0.7, n[1])),
      rgb("#150b0d"),
      Math.max(ss(0.35, 0.39, p[0]) * ss(0.012, 0.004, Math.abs(p[2])) * (p[1] < 0.012 && p[1] > -0.1 ? 0.8 : 0), 0),
    ),
    part: 1,
    w: jaw(p),
  }));
  const fang = (a: V3, b: V3, c: V3, r: number, w: number) =>
    S.tube(
      path([a, b, c]),
      (t) => r * (1 - t) ** 0.7 + 0.0003,
      12,
      7,
      (t) => ({ c: mix(rgb("#b8b3a2"), rgb("#f6f4ec"), t), part: 1, w, al: 0.94 }),
    );
  for (const s of [1, -1]) {
    const lo = (t: number): V3 => [0.36 + 0.13 * t, -0.036 - 0.072 * t + 0.012, (0.026 - 0.013 * t) * s]; // the longest fangs reach past the eyes
    fang(lo(0.97), [0.512, -0.04, 0.015 * s], [0.478, 0.062, 0.021 * s], 0.004, 1);
    fang(lo(0.66), [0.458, -0.05, 0.025 * s], [0.444, -0.018, 0.024 * s], 0.0028, 1);
    fang(lo(0.36), [0.412, -0.038, 0.027 * s], [0.402, -0.018, 0.025 * s], 0.0022, 1);
    fang([0.464, 0.022, 0.01 * s], [0.476, -0.022, 0.014 * s], [0.462, -0.072, 0.013 * s], 0.0034, 0);
    fang([0.436, 0.012, 0.019 * s], [0.444, -0.014, 0.022 * s], [0.434, -0.04, 0.02 * s], 0.0026, 0);
    eye(S, [0.41, 0.034, 0.0225 * s], 0.0165, s, "#4d6f6a");
    const e = Sculpt.onto(f, [0.388, 0.01, 0.04 * s]);
    S.ball(e.p, [0.007, 0.005, 0.003], { c: [1, 0.8, 0.9], g: [4, 0.8, 1.4] }, 9);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < (row ? 26 : 40); i++) {
        const x = 0.31 - i * (row ? 0.0205 : 0.017);
        const q = Sculpt.onto(f, [x, row ? -0.022 + i * 0.0004 : -0.05, (row ? 0.05 : 0.01) * s]);
        S.ball(q.p, (row ? 0.003 : 0.0036) * (1 - i * 0.008), { c: rgb("#cfeaff"), g: PH.map((v) => v * 0.8) as V3 }, 7);
      }
  }
  // A long first ray of the back fin works as a second fishing rod
  S.tube(
    path([
      [0.215, 0.06, 0],
      [0.205, 0.15, 0],
      [0.275, 0.215, 0],
      [0.385, 0.205, 0],
      [0.455, 0.165, 0],
    ]),
    (t) => 0.0032 - 0.0016 * t,
    34,
    6,
    (t) => ({ c: rgb("#7d8f90"), part: 5, w: t * t }),
  );
  S.ball([0.459, 0.161, 0], 0.0095, { c: [1, 1, 1], g: [1.0, 3.0, 4.2], part: 5, w: 1 }, 12);
  const c = rgb("#33474c");
  const r = rgb("#8fa3a4");
  const F = (root: (u: number) => V3, tip: (u: number) => V3, rays: number, x: object = {}) =>
    S.fin({ root, tip, rays, color: c, ray: r, al: 0.2, nv: 8, ...x });
  F(
    (u) => [0.2 - 0.05 * u, 0.064, 0],
    (u) => [0.12 - 0.05 * u, 0.135 - 0.04 * u, 0],
    6,
  );
  F(
    (u) => [-0.27 - 0.05 * u, 0.032 - 0.006 * u, 0],
    (u) => [-0.32 - 0.04 * u, 0.066 - 0.016 * u, 0],
    4,
  );
  F(
    (u) => [-0.25 - 0.09 * u, -0.026 + 0.006 * u, 0],
    (u) => [-0.31 - 0.09 * u, -0.08 + 0.034 * u, 0],
    11,
  );
  for (const q of [1, -1])
    F(
      (u) => [-0.395, (0.014 - 0.013 * u) * q, 0],
      (u) => [-0.5 + 0.055 * u, (0.078 - 0.066 * u) * q, 0],
      9,
    );
  for (const s of [1, -1]) {
    F(
      (u) => [0.27, -0.018 - 0.015 * u, 0.034 * s],
      (u) => [0.17 + 0.03 * u, -0.05 - 0.04 * u, 0.075 * s],
      10,
      { part: 2, py: -0.025, pz: 0.034 * s },
    );
    F(
      (u) => [0.02 - 0.015 * u, -0.04, 0.012 * s],
      (u) => [-0.07 - 0.01 * u, -0.115 + 0.02 * u, 0.035 * s],
      6,
    );
  }
  return {
    geo: S.geometry(1, [0, 0, 0]),
    mode: 0,
    kind: 1,
    rough: 0.3,
    hinge: [H[0], H[1]],
    lure: [0.459, 0.161, 0],
    lureColor: [0.05, 0.22, 0.3],
    rim: 1,
  };
}
