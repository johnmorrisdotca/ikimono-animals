import * as THREE from "three";
import { NOISE, patch } from "../engine/index.ts";
import type { Bird, C3 } from "./birds.ts";
export { type Bird, BIRDS } from "./birds.ts";

type V3 = [number, number, number];
class Net {
  P: number[] = [];
  C: number[] = [];
  W: number[] = [];
  I: number[] = [];
  c = new THREE.Color();
  v(p: V3, col: THREE.Color | string, w = 0, side = 0) {
    this.c.set(col);
    this.P.push(...p);
    this.C.push(this.c.r, this.c.g, this.c.b);
    this.W.push(w, side);
    return this.P.length / 3 - 1;
  }
  grid(b: number, n: number, m: number) {
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = b + i * m + j;
        this.I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
      }
  }
  /** A tube through rings: centre, half height, half width, colour above, colour below. */
  tube(R: { c: V3; h: number; w: number; top: C3; low: C3 }[], m = 14) {
    const b = this.P.length / 3;
    const a = new THREE.Color();
    const q = new THREE.Color();
    for (const r of R)
      for (let j = 0; j < m; j++) {
        const t = (j / (m - 1)) * Math.PI * 2;
        const y = Math.cos(t);
        const z = Math.sin(t);
        a.set(r.low).lerp(q.set(r.top), THREE.MathUtils.smoothstep(y, -0.25, 0.25));
        this.v([r.c[0], r.c[1] + y * r.h, r.c[2] + z * r.w], a.clone());
      }
    this.grid(b, R.length, m);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute("aWing", new THREE.Float32BufferAttribute(this.W, 2));
    g.setIndex(this.I);
    g.computeVertexNormals();
    return g;
  }
}
export function birdGeometry(b: Bird, stand: boolean) {
  const n = new Net();
  const f = 0.098 * (b.fat ?? 1);
  const long = b.neck ?? 0;
  const tail = b.tail ?? 0.2;
  const cap = b.cap ?? b.head;
  const up = stand ? long * 0.42 + 0.07 : long > 0.9 && !b.trail ? 0 : 0.02;
  const hx = stand ? 0.3 + (long > 0.5 ? 0.02 : 0.06) : 0.36 + (b.trail ? -0.03 : long * 0.08);
  // body from tail to breast
  const mid = b.trail ? 0.05 : 0;
  const R = [
    [-0.5 + tail * 0.8, 0.012, 0.3],
    [-0.3, f * 0.45, 0.55],
    [-0.18, f * 0.82, 0.85],
    [-0.02, f, 1],
    [0.12, f * 0.98, 1],
    [0.22, f * 0.72, 0.8],
  ].map(([x, h, w]) => ({ c: [x + mid, stand ? 0.02 + x * 0.28 : 0, 0] as V3, h, w: h * (0.7 + 0.3 * w), top: b.back, low: b.belly }));
  const last = R[R.length - 1].c;
  const H: V3 = [hx, (stand ? last[1] : 0) + up, 0];
  const hr = (0.052 + 0.008 * (b.fat ?? 1)) * (long > 0.9 ? 0.62 : 1);
  const N = long > 0.3 ? 7 : 2;
  for (let i = 1; i <= N; i++) {
    const u = i / (N + 1);
    const s = Math.sin(u * Math.PI);
    const S = stand && long > 0.3 ? Math.sin(u * Math.PI * 2) * 0.07 * long : 0;
    R.push({
      c: [
        last[0] + (H[0] - last[0]) * u + S - (b.trail && !stand ? s * 0.02 : 0),
        last[1] + (H[1] - last[1]) * u - (b.trail && !stand ? s * 0.09 : 0),
        0,
      ],
      h: THREE.MathUtils.lerp(f * 0.6, hr * (long > 0.3 ? 0.62 : 0.95), Math.min(1, u * (long > 0.3 ? 2.2 : 1))),
      w: THREE.MathUtils.lerp(f * 0.55, hr * (long > 0.3 ? 0.6 : 0.9), Math.min(1, u * (long > 0.3 ? 2.2 : 1))),
      top: u > 0.5 ? b.head : b.back,
      low: u > 0.5 ? b.head : b.belly,
    });
  }
  R.push(
    { c: H, h: hr, w: hr * 0.85, top: cap, low: b.head },
    { c: [H[0] + hr * 0.7, H[1] + 0.002, 0], h: hr * 0.88, w: hr * 0.72, top: cap, low: b.head },
    { c: [H[0] + hr * 1.35, H[1] - hr * 0.1, 0], h: hr * 0.42, w: hr * 0.38, top: b.head, low: b.head },
  );
  n.tube(R);
  const [bl, bt, bc, hook = 0] = b.beak;
  const bx = H[0] + hr * 1.2;
  const by = H[1] - hr * 0.12;
  n.tube(
    [0, 0.35, 0.7, 0.92, 1].map((u, i) => ({
      c: [bx + bl * u, by - hook * bl * 0.22 * u * u, 0] as V3,
      h: bt * [1, 0.8, 0.6, 0.5, 0.08][i],
      w: bt * [0.8, 0.6, 0.42, 0.3, 0.05][i],
      top: bc,
      low: b.pouch ?? bc,
    })),
    8,
  );
  if (b.pouch)
    n.tube(
      [0, 0.3, 0.7, 1].map((u, i) => ({
        c: [bx - hr * 0.6 + (bl + hr * 0.3) * u * 0.9, by - bt * [0.5, 1.6, 1.1, 0.5][i], 0] as V3,
        h: bt * [0.6, 1.5, 0.9, 0.1][i],
        w: bt * [0.5, 0.9, 0.6, 0.1][i],
        top: b.pouch!,
        low: b.pouch!,
      })),
      8,
    );
  for (const s of [1, -1])
    n.tube(
      [
        [-0.006, 0.001],
        [-0.004, 0.006],
        [0, 0.0085],
        [0.004, 0.006],
        [0.006, 0.001],
      ].map(([z, r]) => ({
        c: [H[0] + hr * 0.55, H[1] + hr * 0.28, s * (hr * 0.7 + z)] as V3,
        h: r,
        w: 0.0001,
        top: "#0a0a0a",
        low: "#0a0a0a",
      })),
      8,
    );
  if (b.crest) {
    const i = n.v([H[0] - 0.01, H[1] + hr * 0.7, 0], cap);
    const j = n.v([H[0] - 0.16, H[1] + hr * 0.4, 0.004], cap);
    const k = n.v([H[0] - 0.01, H[1] + hr * 0.3, 0], cap);
    n.I.push(i, j, k);
  }
  // tail
  const tb = n.P.length / 3;
  const ty = stand ? -0.09 : 0;
  const fork = b.fork ?? 0;
  for (let i = 0; i <= 5; i++)
    for (let j = 0; j <= 8; j++) {
      const u = i / 5;
      const w = j / 4 - 1;
      const len = tail * (1 + (fork > 0 ? (Math.abs(w) - 1) * 0.65 * fork : Math.abs(w) * 0.45 * fork));
      const wide = stand ? 0.035 : fork > 0 ? 0.045 + 0.02 * u : 0.05 + 0.09 * u;
      n.v(
        [-0.5 + tail * 0.92 - len * u * 0.95 + mid, ty * (0.6 + u * 0.6) + 0.012, w * wide * (fork > 0 ? 1 + u * 0.7 : 1)],
        b.tailColor ?? (u > 0.5 ? b.back : b.back),
      );
    }
  n.grid(tb, 6, 9);
  const half = b.span / 2;
  const wx = 0.16 + mid;
  if (!stand)
    for (const s of [1, -1])
      for (const side of [1, -1]) {
        // each wing has an upper and a lower skin
        const w0 = n.P.length / 3;
        const NS = 18;
        const NC = 8;
        const col = new THREE.Color();
        const t = new THREE.Color(b.tip);
        for (let i = 0; i < NS; i++)
          for (let j = 0; j < NC; j++) {
            const u = i / (NS - 1);
            const c = j / (NC - 1);
            const hand = Math.max(0, u - 0.42) / 0.58;
            const lead = wx + 0.06 * Math.sin(Math.min(1, u / 0.42) * Math.PI * 0.5) - hand * hand * (0.1 + 0.22 * b.point);
            const ch =
              b.chord * (u < 0.42 ? 1 - 0.12 * u : (1 - 0.05) * Math.max(0, 1 - hand ** (1.4 + (1 - b.point) * 2.6)) ** 0.75) + 0.004;
            const finger = b.point < 0.3 && u > 0.8 && c > 0.5 ? -0.035 * Math.abs(Math.sin(u * 70)) : 0;
            const z = s * (f * 0.55 + u * (half - f * 0.55));
            const x = lead - c * ch + finger;
            const y = f * 0.45 + Math.sin(Math.min(1, c * 1.5) * Math.PI) * 0.018 * (1 - u) * side + side * 0.004;
            col.set(side > 0 ? b.back : (b.under ?? b.belly));
            if (side > 0 && c > 0.72) col.multiplyScalar(0.8);
            if (u > (b.tipAt ?? 0.9))
              col.lerp(t, THREE.MathUtils.smoothstep(u + (c - 0.5) * 0.12, b.tipAt ?? 0.9, (b.tipAt ?? 0.9) + 0.05));
            n.v([x, y, z], col.clone(), u, s);
          }
        if (s * side > 0) n.grid(w0, NS, NC);
        else
          for (let i = 0; i < NS - 1; i++)
            for (let j = 0; j < NC - 1; j++) {
              const a = w0 + i * NC + j;
              n.I.push(a, a + 1, a + NC, a + 1, a + NC + 1, a + NC);
            }
      }
  else
    for (const s of [1, -1])
      n.tube(
        [
          [0.2, 0.3],
          [0.1, 0.85],
          [-0.05, 1],
          [-0.22, 0.72],
          [-0.38, 0.4],
          [-0.52, 0.06],
        ].map(([x, h], i) => ({
          c: [x + mid, 0.035 + x * 0.26, s * f * 0.62 * (i > 3 ? 0.6 : 1)] as V3,
          h: f * 0.72 * h,
          w: f * 0.3 * h + 0.003,
          top: i > 3 ? b.tip : b.back,
          low: i > 3 ? b.tip : b.back,
        })),
        10,
      );
  if (b.legs) {
    const [l, c] = b.legs;
    for (const s of [1, -1]) {
      const z = s * f * 0.4;
      if (stand) {
        n.tube(
          [
            [0, 0],
            [-0.012, 0.5],
            [0.012, 0.52],
            [0, 1],
          ].map(([x, u]) => ({ c: [x + 0.02, -f * 0.6 - l * u, z] as V3, h: 0.001, w: 0.009, top: c, low: c })),
          6,
        );
        const i = n.v([0.1, -f * 0.6 - l, z + 0.035], c);
        const j = n.v([0.1, -f * 0.6 - l, z - 0.035], c);
        const k = n.v([-0.01, -f * 0.6 - l + 0.006, z], c);
        n.I.push(i, j, k);
        for (const d of [-0.006, 0.006]) {
          const p = [n.v([0.02 + d, -f * 0.5, z], c), n.v([0.028 + d, -f * 0.6 - l, z], c), n.v([0.02 - d, -f * 0.5, z], c)];
          n.I.push(...p);
        }
      } else if (b.trail)
        n.tube(
          [0, 0.5, 1].map((u) => ({ c: [-0.22 + mid - u * l, -0.02, z * 0.4] as V3, h: 0.008, w: 0.008, top: c, low: c })),
          6,
        );
    }
  }
  return n.geometry();
}
/** aFly: phase of the beat, strength of the beat, how far the wings are raised in a glide, pecking. */
export function birdMaterial() {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.35 }), {
    key: "bird",
    vertexHead: "attribute vec2 aWing; attribute vec4 aFly; varying vec3 vBP;",
    vertex: `vBP = position; if(aWing.x > 0.){ float u = aWing.x, s = aWing.y, in1 = min(u,.42), out1 = max(u-.42,0.), L = abs(position.z)/max(u,.02), a = aFly.y*(sin(aFly.x)*.62+.10) + aFly.z, b = a - aFly.y*.75*cos(aFly.x) - aFly.z*1.5; transformed.y += L*(sin(a)*in1 + sin(b)*out1); transformed.z = s*L*(cos(a)*in1 + cos(b)*out1); transformed.x -= aFly.y*out1*.16*(1.+cos(aFly.x)); }
      if(aFly.w > 0. && position.x > .14){ float k = aFly.w*smoothstep(.14,.36,position.x), c = cos(k*1.5), q = sin(k*1.5); vec2 o = vec2(.10,-.02), d = transformed.xy-o; transformed.xy = o + vec2(d.x*c+d.y*q, d.y*c-d.x*q); }`,
    fragmentHead: `varying vec3 vBP; ${NOISE}`,
    color: "diffuseColor.rgb *= .84+.30*n3(vec3(vBP.x*26., vBP.y*60., vBP.z*(abs(vBP.z) > .12 ? 48. : 60.))) ;",
    emissive: "totalEmissiveRadiance += diffuseColor.rgb*.2;",
  });
}
