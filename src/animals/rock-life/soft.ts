// Urchins, anemones, sea cucumbers and feather dusters.
import type * as THREE from "three";
import { ARM, blend, Build, clamp, col, FIX, mixN, PLUME, rand, S, v3, type V3, WALL } from "./build.ts";
import { soft } from "./shells.ts";

const fib = (i: number, n: number) => {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.39996;
  return v3(Math.cos(a) * r, y, Math.sin(a) * r);
};
function ball(b: Build, c: V3, r: V3, color: THREE.Color, move = FIX) {
  const b0 = b.n;
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 19; j++) {
      const t = (i / 12) * Math.PI;
      const a = (j / 18) * Math.PI * 2;
      b.v(v3(c.x + Math.sin(t) * Math.cos(a) * r.x, c.y + Math.cos(t) * r.y, c.z + Math.sin(t) * Math.sin(a) * r.z), color, [
        0,
        0,
        0,
        move,
      ]);
    }
  b.grid(b0, 13, 19, false);
}
export async function urchin(
  id: string,
  o: { spines: number; len: number; test: number; thick: number; body: string; base: string; tip: string },
) {
  const b = new Build();
  const C = v3(0, o.test * 0.72, 0);
  const base = col(o.base);
  const tip = col(o.tip);
  ball(b, C, v3(o.test, o.test * 0.72, o.test), col(o.body));
  for (let i = 0; i < o.spines; i++) {
    const d = fib(i, o.spines);
    if (d.y < -0.55) continue;
    const s = v3(d.x * o.test, d.y * o.test * 0.72, d.z * o.test).add(C);
    const l = o.len * (0.62 + rand(i) * 0.42) * (d.y < -0.1 ? 0.5 : 1);
    const e = d
      .clone()
      .add(v3(rand(i, 2) - 0.5, (rand(i, 4) - 0.3) * 0.8, rand(i, 6) - 0.5).multiplyScalar(0.28))
      .normalize();
    if (e.y < 0) e.y *= 0.3;
    b.tube(
      [s, s.clone().addScaledVector(e, l * 0.5), s.clone().addScaledVector(e, l)],
      (k) => o.thick * (1 - k * 0.93),
      (k) => blend(base, tip, k),
      ARM,
      rand(i, 9),
      5,
    );
  }
  return soft(id, b.done(), 0, { rough: 0.38, wet: 0.5, mottle: 0.4, bump: 0.006, glow: 0.06 });
}
export async function anemone(
  id: string,
  o: {
    n: number;
    len: number;
    thick: number;
    disc: number;
    tall: number;
    bulb: number;
    stem: string;
    body: string;
    tip: string;
    glow: number;
  },
) {
  const b = new Build();
  const stem = col(o.stem);
  const body = col(o.body);
  const tip = col(o.tip);
  const H = o.tall;
  const b0 = b.n;
  const prof: [number, number][] = [
    [0.86, 0],
    [0.74, 0.1],
    [0.68, 0.4],
    [0.74, 0.72],
    [0.95, 0.92],
    [1, 1],
    [0.92, 1.03],
    [0.6, 0.99],
    [0.3, 0.95],
    [0.12, 0.97],
    [0.05, 0.9],
  ];
  prof.forEach(([r, y], i) => {
    for (let j = 0; j <= 28; j++) {
      const a = (j / 28) * Math.PI * 2;
      const w = 1 + 0.05 * Math.sin(a * 3 + i * 0.3);
      b.v(
        v3(Math.cos(a) * r * o.disc * w, y * H, Math.sin(a) * r * o.disc * w),
        i < 5 ? blend(stem, body, i / 5) : blend(body, tip, (Math.sin(a * 24) * 0.5 + 0.5) * 0.25),
        [0, 0, 0, FIX],
      );
    }
  });
  b.grid(b0, prof.length, 29, false);
  for (let i = 0; i < o.n; i++) {
    const f = Math.sqrt((i + 0.5) / o.n);
    const r = mixN(0.4, 1.0, f) * o.disc;
    const a = i * 2.39996;
    const s = v3(Math.cos(a) * r, H * (0.97 + 0.03 * f), Math.sin(a) * r);
    const out = 0.35 + f * 1.15;
    const d = v3(Math.cos(a) * out, 1.15 - f * 0.75, Math.sin(a) * out).normalize();
    const l = o.len * (0.72 + rand(i) * 0.4);
    const path = [];
    const sg = o.bulb ? 12 : 6;
    for (let k = 0; k <= sg; k++) {
      const t = k / sg;
      path.push(
        s
          .clone()
          .addScaledVector(d, l * t)
          .add(v3((rand(i, 3) - 0.5) * l * t * t * 0.5, -0.18 * l * t * t * f + 0.1 * l * t * t, (rand(i, 5) - 0.5) * l * t * t * 0.5)),
      );
    }
    b.tube(
      path,
      (k) => o.thick * (k > 0.97 ? 0.4 : 1 - k * 0.42 + o.bulb * Math.exp(-(((k - 0.84) / 0.1) ** 2))),
      (k) => blend(body, tip, S(k, 0.5, 1)),
      ARM,
      rand(i, 7),
      o.bulb ? 9 : 6,
    );
  }
  return soft(id, b.done(), 1, { rough: 0.42, wet: 0.45, mottle: 0.25, bump: 0.004, glow: o.glow });
}
export async function cucumber() {
  const b = new Build();
  const n = 44;
  const m = 25;
  const b0 = b.n;
  const top = col("#3a2015");
  const low = col("#b8854f");
  const tip = col("#d98f3c");
  const rad = (u: number) => 0.115 * Math.sin(Math.PI * clamp(u * 0.95 + 0.025, 0, 1)) ** 0.42 * (1 + 0.05 * Math.sin(u * 40));
  const at = (u: number, a: number, k = 1) =>
    v3((u - 0.5) * 0.92, 0.1 + Math.sin(a) * rad(u) * (Math.sin(a) < 0 ? 0.72 : 1) * k, Math.cos(a) * rad(u) * 1.12 * k);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const u = i / (n - 1);
      const a = (j / (m - 1)) * Math.PI * 2;
      const s = Math.sin(a);
      b.v(at(u, a), blend(low, top, S(s + (rand(i * 31 + (j % (m - 1))) - 0.5) * 0.35, -0.45, 0.15)), [u, 0, 0, WALL]);
    }
  b.grid(b0, n, m, true);
  for (let i = 0; i < 150; i++) {
    const u = 0.05 + rand(i) * 0.9;
    const a = -0.25 + rand(i, 1) * (Math.PI + 0.5);
    const s = at(u, a, 0.96);
    const e = at(u, a, 1.18 + rand(i, 2) * 0.22);
    b.tube(
      [s, s.clone().lerp(e, 0.55), e],
      (k) => 0.012 * (1 - k * 0.82),
      (k) => blend(top, tip, k * 1.1),
      WALL,
      0,
      5,
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    const s = v3(0.455, 0.085, 0);
    const d = v3(0.055, Math.sin(a) * 0.06 - 0.02, Math.cos(a) * 0.07);
    b.tube(
      [s, s.clone().addScaledVector(d, 0.6), s.clone().add(d)],
      (k) => (k > 0.8 ? 0.014 : 0.006),
      () => col("#c9a06a"),
      ARM,
      rand(i),
      5,
    );
  }
  return soft("seacucumber", b.done(), 0.4, { rough: 0.5, wet: 0.4, mottle: 0.7, bump: 0.012 });
}
export async function duster() {
  const b = new Build();
  const H = 0.46;
  const stem = col("#8d7a5c");
  const dark = col("#6d1f2c");
  const pale = col("#f2dcc4");
  b.tube(
    [0, 0.25, 0.5, 0.75, 1].map((k) => v3(0.05 * Math.sin(k * 3), k * H, 0.03 * k)),
    (k) => 0.036 - k * 0.004,
    (k) => blend(stem, col("#5a4a38"), rand(Math.round(k * 9)) * 0.7),
    FIX,
    0,
    9,
  );
  const base = v3(0.05 * Math.sin(3), H - 0.02, 0.03);
  for (let i = 0; i < 64; i++) {
    const inner = i % 2;
    const a = (i / 64) * Math.PI * 2 + rand(i) * 0.05;
    const L = (inner ? 0.4 : 0.5) * (0.9 + rand(i, 1) * 0.16);
    const dir = v3(Math.cos(a), 0, Math.sin(a));
    const side = v3(-Math.sin(a), 0, Math.cos(a));
    const b0 = b.n;
    const nk = 12;
    for (let k = 0; k < nk; k++) {
      const t = k / (nk - 1);
      const r = L * (t * (inner ? 0.55 : 0.8) + 0.15 * t * t);
      const y = L * (0.62 * t * (1.35 - t * 0.72)) * (inner ? 1.3 : 0.92);
      const w = 0.04 * Math.sin(Math.PI * clamp(t * 0.86 + 0.12, 0, 1)) + 0.002;
      const c = blend(pale, dark, Math.sin(t * 21) * 0.75 + 0.45);
      for (let j = 0; j < 3; j++)
        b.v(
          base
            .clone()
            .addScaledVector(dir, r)
            .add(v3(0, y + Math.abs(j - 1) * w * 0.4, 0))
            .addScaledVector(side, (j - 1) * w),
          c,
          [t, j - 1, rand(i, 2), PLUME],
          base,
        );
    }
    b.grid(b0, nk, 3, false);
  }
  return soft("featherduster", b.done(), 1, { rough: 0.7, wet: 0.05, mottle: 0.2, bump: 0.001, glow: 0.28, feather: true });
}
