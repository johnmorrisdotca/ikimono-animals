import * as THREE from "three";
import { BIRDS, birdGeometry, birdMaterial } from "./bird.ts";
import type { AirKit } from "./kit.ts";

/** Birds for any scene. Everything follows from the scene's own time, so several displays agree. */
export interface Flock {
  bird: string;
  n: number;
  /** soar: wide, slow circles. pass: across the view in a loose line, and back after a while. flit: quick turns close to the ground or water. stand: on the ground, a few steps now and then. float: on the water. perch: sits still where it is put */
  how: "soar" | "pass" | "flit" | "stand" | "float" | "perch";
  /** the middle of where they are */
  at: [number, number, number];
  /** how far they range: sideways, up, in depth */
  range?: [number, number, number];
  /** larger than its true size, for birds far away */
  big?: number;
  /** seconds between two passes */
  every?: number;
  /** flies in a V */
  vee?: boolean;
  spots?: [number, number, number, number?][];
}
const { sin, cos, PI } = Math;
const V = THREE.Vector3;
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new V();
const A = new V();
const S = new V();
/** Adds one flock. `unit` is scene units per centimetre; `ground` gives the height to stand on. */
export function flock(k: AirKit, f: Flock, unit: number, ground: (x: number, z: number) => number = () => f.at[1]) {
  const b = BIRDS[f.bird];
  const down = f.how === "stand" || f.how === "float" || f.how === "perch";
  const n = f.spots?.length ?? f.n;
  const L = b.cm * unit * (f.big ?? 1);
  const R = f.range ?? [10, 2, 5];
  const g = birdGeometry(b, down);
  const fly = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  g.setAttribute("aFly", fly);
  if (f.how === "float") g.translate(0, 0.1 * (b.fat ?? 1) * 0.55, 0);
  else if (down) g.translate(0, 0.115 * (b.fat ?? 1) * 0.6 + (b.legs?.[0] ?? 0.1), 0);
  const m = new THREE.InstancedMesh(g, birdMaterial(), n);
  m.frustumCulled = false;
  m.castShadow = down;
  m.name = "birds";
  k.group.add(m);
  const me = Array.from({ length: n }, (_, i) => ({ a: k.rnd() * PI * 2, b: k.rnd(), c: k.rnd(), d: k.rnd(), s: 0.9 + k.rnd() * 0.2, i }));
  const dir = k.rnd() < 0.5 ? 1 : -1;
  const v = Math.sqrt(b.cm / 50) * 620 * unit * (f.big ?? 1); // about 6 m a second for a gull
  const where = (o: (typeof me)[number], t: number, p: THREE.Vector3) => {
    if (f.how === "soar") {
      const r = 0.45 + 0.55 * o.b;
      const w = ((v * 0.55) / Math.max(L * 6, (R[0] + R[2]) * 0.5 * r)) * (0.8 + 0.4 * o.c);
      const a = o.a + t * w * (o.d < 0.8 ? dir : -dir);
      return p.set(
        f.at[0] + cos(a) * R[0] * r + sin(t * 0.05 + o.a) * R[0] * 0.25,
        f.at[1] + (o.c - 0.5) * 2 * R[1] + sin(a * 2 + o.a) * R[1] * 0.25,
        f.at[2] + sin(a) * R[2] * r,
      );
    }
    if (f.how === "flit") {
      const w = v / (R[0] * 1.6);
      const a = t * w * (0.8 + 0.4 * o.b) + o.a * 9;
      return p.set(
        f.at[0] + R[0] * (0.7 * sin(a) + 0.3 * sin(a * 2.3 + o.a)),
        f.at[1] + R[1] * (0.5 * sin(a * 1.7 + o.b * 9) + 0.5 * sin(a * 2.9 + o.c * 7)),
        f.at[2] + R[2] * (0.7 * cos(a * 0.83 + o.a) + 0.3 * sin(a * 1.9)),
      );
    }
    const T = f.every ?? 70;
    const span = R[0] * 2 + 14 * L * Math.sqrt(n);
    const time = span / v;
    const u = ((t + T * 0.82) % T) / time;
    const turn = Math.floor((t + T * 0.82) / T) % 2 ? -dir : dir;
    const j = o.i - (n - 1) / 2; // pass
    const lag = f.vee ? Math.abs(j) * 1.25 * L : (o.b * 7 + o.i * 1.1) * L;
    const off = f.vee ? j * 1.15 * L : (o.c - 0.5) * 2 * R[2];
    return p.set(
      f.at[0] + turn * (u * span - span / 2 - lag),
      f.at[1] + R[1] * sin(u * 3 + 0.4) * 0.6 + (f.vee ? 0 : (o.d - 0.5) * R[1]) + sin(t * 0.9 + o.a) * L * 0.15,
      f.at[2] + off + sin(u * 2) * R[2] * 0.3,
    );
  };
  const place = (t: number) => {
    for (const o of me) {
      const i = o.i;
      if (!down) {
        where(o, t, P);
        where(o, t + 0.12, A);
        A.sub(P);
        const h = Math.hypot(A.x, A.z);
        const yaw = Math.atan2(-A.z, A.x);
        const c = Math.atan2(A.y, h) * 0.7;
        where(o, t + 0.7, S);
        S.sub(P);
        const y2 = Math.atan2(-S.z, S.x);
        const bank = Math.max(-0.75, Math.min(0.75, Math.atan2(sin(y2 - yaw), cos(y2 - yaw)) * 1.5));
        const beat = Math.max(0, Math.min(1, (sin(t * 0.55 * (1 + o.b) + o.a) * 0.5 + 0.5 - b.glide) * 7 + (c > 0.12 ? 1 : 0)));
        fly.setXYZW(i, t * b.beat * PI * 2 * o.s + o.a, beat * 0.85, (1 - beat) * 0.13 + 0.03 * sin(t * 1.3 + o.a), 0);
        Q.setFromEuler(E.set(-bank, yaw, c, "YZX"));
        M.compose(P, Q, S.setScalar(L * o.s));
      } else if (f.spots) {
        const s = f.spots[i];
        fly.setXYZW(i, 0, 0, 0, 0);
        Q.setFromEuler(E.set(0, (s[3] ?? 0) + 0.15 * sin(t * 0.2 + o.a), 0));
        M.compose(P.set(s[0], s[1], s[2]), Q, S.setScalar(L * o.s));
      } else {
        // a few steps, a stop, a peck
        const T = 5 + o.b * 5;
        const q = Math.floor(t / T + o.c);
        const u = (t / T + o.c) % 1;
        const h = (z: number, w: number) => {
          const x = sin(z * 91.7 + w * 13.1 + o.a * 57) * 43758.5;
          return x - Math.floor(x);
        };
        const at = (z: number, p: THREE.Vector3) =>
          p.set(
            f.at[0] + (o.b * 2 - 1) * R[0] + (h(z, 1) - 0.5) * L * (f.how === "float" ? 6 : 5),
            0,
            f.at[2] + (o.d * 2 - 1) * R[2] + (h(z, 2) - 0.5) * L * 4,
          );
        const go = THREE.MathUtils.smootherstep(u, 0.0, f.how === "float" ? 1 : 0.38);
        at(q, P);
        at(q + 1, A);
        const yaw = Math.atan2(-(A.z - P.z), A.x - P.x);
        at(q + 2, S);
        const yn = Math.atan2(-(S.z - A.z), S.x - A.x);
        const y = yaw + Math.atan2(sin(yn - yaw), cos(yn - yaw)) * THREE.MathUtils.smoothstep(u, 0.86, 1);
        P.lerp(A, go);
        P.y = f.how === "float" ? f.at[1] + sin(t * 1.4 + o.a) * L * 0.02 : ground(P.x, P.z);
        const walking = u < 0.38 && f.how === "stand";
        const peck = f.how === "stand" && h(q, 3) > 0.35 ? Math.max(0, sin((u - 0.5) * PI * 6)) * (u > 0.5 && u < 0.84 ? 1 : 0) : 0;
        fly.setXYZW(i, 0, 0, 0, peck * 0.8 + (walking ? 0.06 * (1 + sin(t * 14 + o.a)) : 0));
        Q.setFromEuler(E.set(0, y, walking ? 0.05 * sin(t * 14 + o.a) : 0, "YZX"));
        M.compose(P, Q, S.setScalar(L * o.s));
      }
      m.setMatrixAt(i, M);
    }
    m.instanceMatrix.needsUpdate = fly.needsUpdate = true;
  };
  place(0);
  k.ticks.push((t) => place(t));
  return m;
}
