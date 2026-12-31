// Shapes of the giant isopod, the sea angel and the dumbo octopus.
import * as THREE from "three";
import { type Made, noise } from "./deep-parts.ts";
import { cone, ell, type Field, mix, type Paint, path, rgb, Sculpt, smin, ss, table, type V3 } from "./sculpt.ts";

export function isopod(): Made {
  const S = new Sculpt();
  const shell = rgb("#8a7570");
  const edge = rgb("#bda697");
  const shade = rgb("#4f403f");
  // head, seven leg-bearing plates, five short ones and a spined tail shield
  const cuts = [0.045, 0.135, 0.225, 0.315, 0.405, 0.495, 0.58, 0.655, 0.69, 0.72, 0.75, 0.78, 0.81, 1];
  const half = table(
    [
      [0, 0.03],
      [0.045, 0.115],
      [0.12, 0.165],
      [0.25, 0.205],
      [0.42, 0.222],
      [0.6, 0.208],
      [0.72, 0.175],
      [0.82, 0.168],
      [0.9, 0.158],
      [0.96, 0.118],
      [0.99, 0.06],
      [1, 0.012],
    ].map((r) => [r[0], r[1]]),
  );
  const plate = (s: number) => {
    let i = 0;
    while (i < cuts.length - 1 && s > cuts[i]) i++;
    const a = i ? cuts[i - 1] : 0;
    const b = cuts[i];
    return { i, k: (s - a) / (b - a) };
  };
  const dome = (s: number, v: number): V3 => {
    const { i, k } = plate(s);
    const o = 1 + (i > 0 ? 0.075 - 0.075 * (1 - k) ** 3 - 0.02 : 0);
    const w = half(0, s) * (1 + (i > 0 && i < 8 ? 0.05 * ss(0.1, 0.9, k) : 0));
    const a = v * Math.PI;
    const sn = Math.sin(a);
    const h = 0.118 * Math.sqrt(Math.max(0, Math.min(1, s * 9))) * (1 - 0.55 * ss(0.7, 1, s)) * o;
    return [0.5 - s, 0.015 + h * sn ** 0.8 - 0.035 * Math.abs(Math.cos(a)) ** 3, w * Math.cos(a)];
  };
  const col = (s: number, v: number): Paint => {
    const { i, k } = plate(s);
    const e = ss(0.8, 0.97, k) * (1 - ss(0.985, 1, k));
    const n = noise(Math.floor(s * 180), Math.floor(v * 90));
    const rim = ss(0.1, 0.02, Math.min(v, 1 - v));
    let c = mix(shell, shade, ss(0.18, 0, k) * (i ? 0.8 : 0) + n * 0.16);
    c = mix(c, edge, Math.max(e * 0.8, rim * 0.6));
    return { c };
  };
  S.sheet(
    300,
    44,
    (u, v) => dome(u, v),
    (u, v) => col(u, v),
    true,
  );
  S.sheet(
    60,
    12,
    (u, v) => {
      const w = half(0, u) * 0.97;
      return [0.5 - u, -0.02 - 0.035 * Math.sin(v * Math.PI) * ss(0, 0.1, u) * ss(1, 0.8, u), w * Math.cos(v * Math.PI)];
    },
    () => ({ c: mix(shell, shade, 0.7) }),
    false,
  );
  for (let i = -3; i <= 3; i++)
    S.tube(
      path([
        [-0.485, 0.005, i * 0.017],
        [-0.515, 0.002, i * 0.019],
        [-0.54, 0.004, i * 0.02],
      ]),
      (t) => 0.0062 * (1 - t) + 0.0006,
      5,
      6,
      () => ({ c: edge }),
    );
  for (const s of [1, -1]) {
    // compound eyes shine back at the light
    S.ball(
      [0.452, 0.032, 0.088 * s],
      [0.017, 0.014, 0.034],
      (n) => {
        const k = noise(Math.round(n[0] * 14), Math.round(n[2] * 14 + n[1] * 9));
        return { c: mix(rgb("#1b1a18"), rgb("#8d9a78"), k * 0.5), g: [0.012, 0.022, 0.016] };
      },
      22,
    );
    S.tube(
      path([
        [0.472, 0.0, 0.05 * s],
        [0.53, 0.035, 0.1 * s],
        [0.585, 0.03, 0.17 * s],
        [0.6, -0.01, 0.29 * s],
        [0.55, -0.045, 0.42 * s],
      ]),
      (t) => 0.0095 * (1 - t) ** 0.8 + 0.0012,
      40,
      7,
      (t) => ({ c: mix(shell, edge, Math.sin(t * 160) > 0.2 ? 0.8 : 0), part: 5, w: t * t }),
    );
    S.tube(
      path([
        [0.487, 0.0, 0.025 * s],
        [0.535, 0.03, 0.045 * s],
        [0.575, 0.02, 0.075 * s],
      ]),
      (t) => 0.006 * (1 - t) + 0.001,
      12,
      6,
      () => ({ c: edge, part: 5, w: 0.2 }),
    );
    for (let i = 0; i < 7; i++) {
      const x = 0.5 - (cuts[i] + 0.045);
      const w = half(0, 0.5 - x);
      const ph = i * 2.1 + (s > 0 ? 0 : 3.14);
      const lean = (i - 2.4) * -0.032;
      const pts: V3[] = [
        [x, -0.03, w * 0.55 * s],
        [x + lean * 0.4, -0.018, w * 1.02 * s],
        [x + lean, -0.055, (w + 0.034) * s],
        [x + lean * 1.6, -0.122, (w + 0.036) * s],
        [x + lean * 1.9 + 0.008, -0.148, (w + 0.022) * s],
      ];
      S.tube(
        path(pts),
        (t) => 0.0125 * (1 - t * 0.72) * (1 + 0.16 * Math.sin(t * 19)),
        22,
        8,
        (t) => ({ c: mix(edge, shade, ss(0.85, 1, t)), part: 3, w: ss(0.15, 0.8, t), py: 0, pz: ph }),
      );
    }
    S.sheet(
      8,
      8,
      (u, v) => [-0.34 - 0.13 * u, -0.012 - 0.02 * u, (0.135 + 0.05 * Math.sin(v * 3.1) * Math.sin(0.4 + u * 2.4) + 0.012 * u) * s],
      () => ({ c: edge }),
      s < 0,
    );
  }
  return { geo: S.geometry(), mode: 1, kind: 3, rough: 0.42, rim: 0.8 };
}
export function seaangel(): Made {
  const S = new Sculpt();
  const ball = (c: V3, r: V3, a: string, b: string, g = 0.12) =>
    S.ball(
      c,
      r,
      (n) => {
        const q = mix(rgb(a), rgb(b), ss(-1, 1, n[1]) + 0.25 * Math.sin(n[0] * 9 + n[2] * 8));
        return { c: q, g: [q[0] * g, q[1] * g, q[2] * g] };
      },
      22,
    );
  // organs first: they are seen through the skin
  ball([0, 0.045, 0], [0.05, 0.125, 0.047], "#d43a12", "#ff8a2c", 0.3);
  ball([0.012, -0.135, 0], [0.034, 0.1, 0.032], "#b8300f", "#e2601e", 0.25);
  ball([0, 0.155, 0], [0.028, 0.045, 0.028], "#ff7a30", "#ffb060", 0.25);
  for (const s of [1, -1]) ball([0.008, 0.335, 0.028 * s], [0.02, 0.045, 0.019], "#ff5a1c", "#ff9c50", 0.4);
  ball([0.0, 0.285, 0], [0.022, 0.028, 0.024], "#e8722c", "#f09a5a", 0.2);
  S.ball([0, -0.445, 0], [0.016, 0.042, 0.016], { c: rgb("#ff6a34"), g: [0.35, 0.08, 0.03] }, 12);
  const wing = (s: number) =>
    S.sheet(
      26,
      16,
      (u, v) => {
        const e = Math.sin(u ** 0.72 * Math.PI * 0.86 + 0.16);
        const c = 0.115 * e + 0.012;
        return [0.004 * Math.sin(v * 3.1) * (1 - u), 0.185 + (v - 0.5) * c * 2 + 0.055 * u - 0.06 * u * u, (0.045 + 0.3 * u) * s];
      },
      (u, v) => {
        const r = 0.5 + 0.5 * Math.sin(v * 44 + u * 6);
        const e = ss(0.86, 1, Math.max(u, Math.abs(v - 0.5) * 2));
        return {
          c: mix([0.62, 0.8, 0.95], [0.95, 0.98, 1], r * 0.4 + e * 0.6),
          g: [0.02, 0.035, 0.05],
          al: 0.2 + 0.1 * r + 0.32 * e,
          part: 4,
          w: u,
          py: 0.185,
          pz: 0.045 * s,
        };
      },
    );
  wing(1);
  wing(-1);
  const f: Field = (x, y, z) => {
    let d = cone(x, y, z, [0, 0.115, 0], [0, -0.485, 0], 0.088, 0.01);
    d = smin(d, cone(x, y, z, [0, 0.1, 0], [0, 0.2, 0], 0.085, 0.055), 0.05);
    d = smin(d, ell(x - 0.004, y - 0.325, z, 0.07, 0.083, 0.073), 0.045);
    for (const s of [1, -1]) d = smin(d, cone(x, y, z, [0.01, 0.385, 0.034 * s], [0.018, 0.465, 0.048 * s], 0.016, 0.005), 0.02);
    return d;
  };
  S.field(f, [-0.12, -0.52, -0.12], [0.12, 0.5, 0.12], 0.0085, (p) => ({
    c: mix([0.7, 0.86, 0.98], [1, 0.55, 0.38], ss(-0.33, -0.47, p[1]) * 0.6),
    g: [0.015, 0.03, 0.045],
    al: 0.24,
    part: 0,
  }));
  return { geo: S.geometry(), mode: 2, kind: 2, rough: 0.12, rim: 1.6 };
}
export function dumbo(): Made {
  const S = new Sculpt();
  const skin = rgb("#d97a62");
  const pale = rgb("#f3c3b0");
  const deep = rgb("#93404a");
  const f: Field = (x, y, z) => {
    let d = ell(x + 0.015, y - 0.2, z, 0.175, 0.195, 0.165);
    d = smin(d, ell(x, y - 0.055, z, 0.15, 0.1, 0.15), 0.08);
    for (const s of [1, -1]) d = smin(d, ell(x - 0.055, y - 0.085, z - 0.125 * s, 0.06, 0.055, 0.042), 0.035);
    return d + 0.0016 * Math.sin(x * 60 + y * 20) * Math.sin(y * 70 + z * 50);
  };
  S.field(f, [-0.24, -0.09, -0.24], [0.24, 0.43, 0.24], 0.0105, (p, n) => ({
    c: mix(mix(skin, pale, ss(0.2, 0.9, n[1]) * 0.45), deep, ss(0.06, -0.05, p[1]) * 0.5),
    part: 0,
  }));
  for (const s of [1, -1]) {
    const e = Sculpt.onto(f, [0.075, 0.09, 0.2 * s]);
    S.ball(
      e.p,
      [0.04, 0.04, 0.022],
      (n) => {
        const k = n[2] * s;
        const slot = Math.hypot(n[0], n[1] * 1.05);
        return { c: k > 0.2 && slot < 0.52 ? [0.004, 0.005, 0.01] : k > 0.1 && slot < 0.8 ? rgb("#7ea3b4") : mix(deep, skin, 0.3) };
      },
      26,
    );
    // ear fins: thick at the root, paper-thin at the edge
    for (const face of [1, -1])
      S.sheet(
        22,
        22,
        (u, v) => {
          const a = (v - 0.5) * 2.5;
          const R = 0.285 * Math.cos(a * 0.62) ** 0.8 * u;
          const th = face * 0.017 * (1 - u) * (1 - u * 0.5) * Math.cos(a);
          const y = 0.245 + Math.sin(a + 0.3) * R;
          const x = -0.055 + th - 0.045 * u * u;
          return [x, y + 0.02 * (v - 0.5) * (1 - u) * 3, (0.12 + Math.cos(a + 0.18) * R) * s];
        },
        (u, v) => ({
          c: mix(mix(skin, pale, u * 0.7), deep, 0.25 * ss(0.6, 1, Math.sin(v * 60)) * u),
          al: 1 - 0.4 * ss(0.55, 1, u),
          part: 4,
          w: u,
          py: 0.245,
          pz: 0.12 * s,
        }),
        s * face < 0,
      );
  }
  const N = 8;
  const rid = (phi: number) => (0.5 + 0.5 * Math.cos(phi * N)) ** 1.6;
  const web = (phi: number, v: number, inn = 0): V3 => {
    const k = rid(phi);
    const r = (0.118 + 0.3 * Math.sin(v * 1.35) - 0.05 * v * v) * (1 - 0.17 * v * (1 - k)) - inn;
    const y = 0.045 - 0.115 * v - 0.235 * v * v - 0.1 * v * v * v * k;
    return [r * Math.cos(phi), y, r * Math.sin(phi)];
  };
  S.sheet(
    160,
    26,
    (u, v) => web(u * 6.28318, v),
    (u, v) => {
      const k = rid(u * 6.28318);
      return { c: mix(mix(deep, skin, k), pale, 0.25 * v), g: [0.03 * v, 0.008 * v, 0.006 * v], al: 1 - 0.42 * v * (1 - k), part: 6, w: v };
    },
    false,
  );
  for (let i = 0; i < N; i++) {
    const phi = (i / N) * 6.28318;
    const p: V3[] = [];
    for (let j = 0; j <= 6; j++) p.push(web(phi, j / 6, 0.01));
    const e = web(phi, 1, 0);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    p.push(
      [e[0] + c * 0.045, e[1] - 0.055, e[2] + s * 0.045],
      [e[0] + c * 0.105, e[1] - 0.06, e[2] + s * 0.105],
      [e[0] + c * 0.13, e[1] - 0.025, e[2] + s * 0.13],
    );
    const curve = path(p);
    const wt = (t: number) => Math.min(1.12, curve.getUtoTmapping(t, 0) * 1.5);
    S.tube(
      curve,
      (t) => 0.0225 * (1 - t * 0.8),
      46,
      9,
      (t) => ({ c: mix(skin, pale, t * 0.5), part: 6, w: wt(t) }),
    );
    for (let j = 0; j < 22; j++) {
      const t = 0.16 + j * 0.036;
      const q = curve.getPointAt(t);
      const g = curve.getTangentAt(t);
      const o = new THREE.Vector3(-g.y * -c, 0, 0);
      o.set(c * g.y, -(g.x * c + g.z * s), s * g.y).normalize();
      const r = 0.0225 * (1 - t * 0.8);
      S.ball(
        [q.x + o.x * r, q.y + o.y * r, q.z + o.z * r],
        0.0085 * (1 - t * 0.7),
        { c: rgb("#ffe6d2"), g: [0.05, 0.07, 0.08], part: 6, w: wt(t) },
        7,
      );
    }
  }
  return { geo: S.geometry(0.95, [0, 0.04, 0]), mode: 3, kind: 2, rough: 0.38, rim: 1.1 };
}
