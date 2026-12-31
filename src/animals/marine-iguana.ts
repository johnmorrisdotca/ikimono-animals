import * as THREE from "three";
import { type Fish, MAKERS, type Shoal, registerSpecies, water } from "../engine/index.ts";
import { LB, Walker, eye, leg, limb } from "./freshwater.ts";
import { Bones, Frame, type Look, Skin, type V3, clamp, curve, ground, lerp, mixc, rgb, ss } from "./shared/sculpt.ts";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V();
const Y1 = V();
const A = V();
const B = V();
const UP = V(0, 1, 0);
const F = new Frame();
const TAU = Math.PI * 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type S = Record<string, number>;
/** Bones from nose to tail tip, and where the hips are. */
const N = 32;
const H = curve([
  [0, 0.012],
  [0.008, 0.022],
  [0.03, 0.031],
  [0.06, 0.038],
  [0.085, 0.037],
  [0.11, 0.032],
  [0.15, 0.04],
  [0.22, 0.052],
  [0.32, 0.05],
  [0.4, 0.037],
  [0.47, 0.029],
  [0.6, 0.025],
  [0.8, 0.02],
  [0.94, 0.012],
  [1, 0.002],
]);
const W = curve([
  [0, 0.012],
  [0.008, 0.022],
  [0.03, 0.029],
  [0.06, 0.036],
  [0.085, 0.038],
  [0.11, 0.034],
  [0.15, 0.046],
  [0.22, 0.064],
  [0.32, 0.062],
  [0.4, 0.042],
  [0.46, 0.026],
  [0.55, 0.015],
  [0.75, 0.008],
  [1, 0.0012],
]);

/** Marine iguana: grazes the green algae on the rocks, then swims up for air with its flat tail, legs held to its sides. */
class Iguana extends Walker {
  protected readonly nb = N + 4 * LB;
  protected readonly gait = { pace: 0.12, clear: 0.066, rest: [9, 26] as [number, number], turn: 0.6 };
  private pts = Array.from({ length: N }, () => V());
  private legs(k: number): { hip: V3; side: number; fore: boolean } {
    const side = k % 2 ? 1 : -1;
    const fore = k < 2;
    return { hip: [fore ? 0.5 - 0.165 : 0.5 - 0.385, -0.012, side * (fore ? 0.03 : 0.024)], side, fore };
  }
  protected override spotOn(f: Fish, s: S, far = 5) {
    // rocks with a top to stand on, near the glass, away from the others
    const w = this.world;
    const G = ground(w);
    let best = -1e9;
    for (let i = 0; i < 26; i++) {
      const x = clamp(f.p.x + (this.r() - 0.5) * f.len * far * 1.6, w.min.x + f.len, w.max.x - f.len);
      const z = lerp(w.min.z, w.max.z, 0.25 + this.r() * 0.7);
      const n = G.normal(x, z, f.len * 0.3);
      const up = G.y(x, z) - w.floor(x, z);
      let v = n.y * 5 + Math.min(2.4, up * 1.3) + this.r() * 2 + ((z - w.min.z) / (w.max.z - w.min.z)) * 2 - Math.abs(x) / w.max.x;
      for (const o of this.fish)
        if (o !== f && this.peek(o).tx !== undefined) v -= Math.max(0, 1 - Math.hypot(o.p.x - x, o.p.z - z) / f.len / 1.3) * 5;
      if (v > best) {
        best = v;
        s.tx = x;
        s.tz = z;
      }
    }
  }
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) p.push(V(0.5 - i / (N - 1), 0, 0));
    R.chain(0, p, UP);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      leg(
        R,
        N + k * LB,
        V(...hip),
        V(hip[0] + (fore ? -0.02 : 0.02), -0.012, side * 0.08),
        V(hip[0], -0.06, side * 0.105),
        V(0.7, 0, side * 0.7).normalize(),
        UP,
        1,
      );
    }
    const S = new Skin(R);
    const dk = rgb("#1d1c1b");
    const md = rgb("#45403a");
    const rust = rgb("#96432c");
    const sage = rgb("#6f7a5c");
    const pale = rgb("#a59a84");
    S.tube({
      b0: 0,
      b1: N - 1,
      rings: 120,
      sides: 30,
      part: 0,
      r: (t, a) => {
        const s = Math.sin(a);
        const jaw = ss(0.1, 0.08, t) * Math.exp(-(((s + 0.38) / 0.1) ** 2)) * 0.0022;
        const lap = ss(0.1, 0.13, t) * ss(0.24, 0.16, t) * (s < 0 ? 0.1 : 0);
        return [H(t) * (s < 0 ? 0.78 + lap : 1) - jaw, W(t) - jaw];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const flank = Math.exp(-(((s - 0.15) / 0.45) ** 2)) * ss(0.12, 0.2, t) * ss(0.46, 0.36, t);
        let c = mixc(mixc(pale, md, ss(-0.85, -0.35, s)), dk, ss(-0.1, 0.7, s));
        c = mixc(c, rust, flank * 0.75);
        c = mixc(c, sage, ss(0.5, 0.95, s) * ss(0.12, 0.16, t) * ss(0.5, 0.3, t) * 0.6);
        return mixc(c, dk, ss(0.1, 0.08, t) * ss(0.05, 0.02, Math.abs(s + 0.38)) * 0.9 + ss(0.42, 0.55, t) * 0.55);
      },
    });
    // cone-shaped scales on the forehead, heavy lids, nostrils
    for (let i = 0; i < 34; i++) {
      const t = 0.012 + ((i % 7) / 7) * 0.085 + (i % 3) * 0.003;
      const a = Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.3;
      const r = 0.0062 - Math.abs(a - Math.PI / 2) * 0.0015;
      const y = Math.sin(a) * H(t);
      const z = Math.cos(a) * W(t);
      S.grid(3, 6, 1, (u, v) => {
        const q = v * TAU;
        const w = r * (1 - u * 0.8);
        return {
          b: t * (N - 1),
          o: [Math.cos(q) * w, y * (0.93 + u * 0.24), z * 0.95 + Math.sin(q) * w],
          c: mixc(md, pale, u * 0.55),
          u,
          v,
        };
      });
    }
    for (const z of [1, -1]) {
      S.ball({
        b: 0.058 * (N - 1),
        at: [0, 0.014, z * 0.0335],
        r: [0.0078, 0.0072, 0.0062],
        part: 4,
        c: dk,
        axis: [-0.15, 0.1, z],
        seg: 10,
      });
      S.ball({ b: 0.058 * (N - 1), at: [0.002, 0.0212, z * 0.0305], r: [0.0125, 0.005, 0.0085], part: 0, c: md, seg: 8 });
      S.ball({ b: 0.008 * (N - 1), at: [0, 0.012, z * 0.0125], r: [0.0035, 0.003, 0.002], part: 1, c: [0.005, 0.005, 0.005], seg: 6 });
    }
    // the comb: long soft spines at the neck, short ones down the tail
    for (let i = 0; i < 58; i++) {
      const u = i / 57;
      const t = lerp(0.092, 0.93, u);
      const len = lerp(0.052, 0.012, ss(0, 0.42, u)) * (0.85 + 0.3 * ((i * 0.618) % 1)) * ss(-0.03, 0.03, u) * (1 - 0.5 * ss(0.8, 1, u));
      S.grid(4, 6, 2, (e, v) => {
        const q = v * TAU;
        const w = 0.0046 * (1 - e * 0.85) * (u > 0.3 ? 1.15 : 1);
        return {
          b: t * (N - 1),
          o: [Math.cos(q) * w * 1.5 + e * e * len * 0.75, H(t) * 0.92 + e * len, Math.sin(q) * w * 0.55],
          c: mixc(md, pale, 0.15 + e * 0.6),
          u: e,
          v: i,
        };
      });
    }
    for (let k = 0; k < 4; k++) {
      const { side, fore } = this.legs(k);
      limb(
        S,
        N + k * LB,
        curve(
          fore
            ? [
                [0, 0.015],
                [0.3, 0.0165],
                [0.6, 0.0135],
                [0.85, 0.0115],
                [1, 0.0115],
              ]
            : [
                [0, 0.018],
                [0.3, 0.0205],
                [0.6, 0.0145],
                [0.85, 0.012],
                [1, 0.0125],
              ],
        ),
        (_u, a) => mixc(md, dk, ss(-0.3, 0.5, Math.sin(a))),
        0,
        { n: 5, len: fore ? 0.042 : 0.056, r: 0.0046, fan: 1.5, claw: rgb("#0b0a09") },
        side,
      );
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.72,
      coat: 0.08,
      bump: 0.0011,
      back: 0.1,
      move: "if(part > 1.5 && part < 2.5) o.z += aU.x*aU.x*.006*sin(uTime*2.1 + aU.y*.4 + vS.z*9.);",
      color: `{ vec3 q = vR; float f = n3(q*220.); if(part < 3.5){ float c1 = cell(q*vec3(105.,130.,130.)); float fw = clamp(length(fwidth(q))*150., 0., 1.); h = mix((1.-c1), .5, fw)*.8 + f*.15; vec3 c = vColor.rgb*1.45*(.62 + .75*mix(1.-c1, .5, fw) + .15*f); float salt = smoothstep(.55,.78,n3(q*24.+vS.z*7.)*.7+f*.3)*step(.34,q.x); c = mix(c, vec3(.62,.60,.55), salt*.55); float blot = smoothstep(.50,.72,n3(q*17.+vS.z*11.)); c = mix(c, c*.45, blot*.7); c = mix(c, vec3(.10,.17,.05), smoothstep(.60,.80,n3(q*30.+3.))*smoothstep(0.,.03,q.y)*.55); diffuseColor.rgb = c; } else ${eye("vec3(.30,.20,.10)", "smoothstep(.62,.50,r)")} }`,
      finish: "if(part > 3.5) roughnessFactor = .06;",
    };
  }
  protected override special(f: Fish, s: S, dt: number) {
    const G = ground(this.world);
    const L = f.len;
    const gy = G.y(f.p.x, f.p.z) + L * 0.066;
    const Y = water.uSurfaceY.value;
    if (s.up === undefined) {
      s.up = 6 + this.r() * 40;
      s.mode = 0;
    }
    s.up -= dt;
    s.eat = (s.eat ?? 0) + ((s.rest > 1 && !f.react ? 1 : 0) - (s.eat ?? 0)) * Math.min(1, dt * 1.5);
    if (s.up < 0 && !s.mode) {
      s.mode = 1;
      s.up = 45 + this.r() * 60;
      const a = f.p.x > 0 ? -1 : 1;
      s.hx = clamp(f.p.x + a * L * (2 + this.r() * 2), this.world.min.x + L, this.world.max.x - L);
      s.air = 0;
    }
    if (!s.mode) return false; // 1 up for air, 2 back down to another rock
    const tx = s.mode === 1 ? s.hx : s.tx;
    const tz = s.mode === 1 ? f.p.z * 0.6 : s.tz;
    const ty = s.mode === 1 ? Y - L * 0.045 : G.y(s.tx, s.tz) + L * 0.066;
    const dx = tx - f.p.x;
    const dz = tz - f.p.z;
    const d = Math.hypot(dx, dz);
    const dy = wrap(Math.atan2(-dz, dx) - f.yaw);
    const fast = f.react > 0 ? 1.9 : 1;
    s.swim += (1 - s.swim) * Math.min(1, dt * 2.5);
    s.turn += (clamp(dy, -1, 1) * 1.1 - s.turn) * Math.min(1, dt * 2.5);
    f.yaw = wrap(f.yaw + s.turn * dt * fast);
    s.sp += (L * 0.42 * fast * clamp(1.2 - Math.abs(dy) * 0.5, 0.3, 1) * (s.mode === 2 ? clamp(d / L, 0.25, 1) : 1) - s.sp) * dt * 1.8;
    const climb = clamp((ty - f.p.y) / Math.max(L * 0.8, d), -0.75, 0.75);
    const up = climb * s.sp * 1.15;
    f.p.x += Math.cos(f.yaw) * s.sp * dt;
    f.p.z -= Math.sin(f.yaw) * s.sp * dt;
    f.p.y = Math.min(Y - L * 0.03, Math.max(f.p.y + up * dt, G.y(f.p.x, f.p.z) + L * 0.11));
    s.nose = (s.nose ?? 0) + (Math.atan2(up, s.sp + 0.01) - (s.nose ?? 0)) * Math.min(1, dt * 2);
    f.v.set(Math.cos(f.yaw) * s.sp, up, -Math.sin(f.yaw) * s.sp);
    if (s.mode === 1 && f.p.y > Y - L * 0.1) {
      s.air += dt;
      if (s.air > 4 && !f.react) {
        s.mode = 2;
        this.spotOn(f, s, 7);
      }
    }
    if (s.mode === 2 && d < L * 0.3 && f.p.y - gy < L * 0.16) {
      s.mode = 0;
      s.rest = 8 + this.r() * 14;
    }
    return true;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const w = (s.swim = s.mode ? (s.swim ?? 0) : Math.max(0, (s.swim ?? 0) - this.dt * 0.8));
    s.ph = (s.ph ?? 0) + this.dt * (1 + (s.sp / L) * 13);
    if (!s.mode) s.nose = (s.nose ?? 0) * (1 - Math.min(1, this.dt * 3));
    F.at(f, s.roll, (s.slope ?? 0) * (1 - w) + (s.nose ?? 0));
    const st = Math.sin((s.step ?? 0) * 3.6 * TAU);
    const mv = clamp(s.sp / L / 0.1, 0, 1) * (1 - w);
    const eat = (s.eat ?? 0) * (1 - w);
    const bite = eat * (0.5 + 0.5 * Math.sin(t * 2.3 + s.sd * 9)) * ss(-0.3, 0.3, Math.sin(t * 0.31 + s.sd * 20));
    const G = ground(this.world);
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1);
      const nk = Math.max(0, 1 - u / 0.17);
      const z =
        lerp(
          0.02 * st * Math.sin(u * 5.5) * mv + 0.05 * ss(0.45, 1, u) * Math.sin(s.sd * 40 + t * 0.12),
          (0.01 + 0.125 * u * u) * Math.sin(u * 8.2 - s.ph) * clamp(0.3 + (s.sp / L) * 1.7, 0, 1.15),
          w,
        ) -
        (s.turn ?? 0) * 0.1 * (u - 0.3) * Math.abs(u - 0.3) * 3 +
        nk * nk * 0.05 * eat * Math.sin(t * 0.5 + s.sd * 30);
      const q = this.pts[k];
      F.pt(
        0.5 - u,
        (1 - w) *
          (0.012 * (1 - nk) * ss(0.5, 0.3, u) - 0.035 * ss(0.42, 0.7, u) + nk * nk * (0.035 * (1 - eat) - 0.05 * eat - 0.022 * bite)) +
          0.01 * w * Math.sin(t * 0.8) * u,
        z,
        q,
      );
      if (w < 0.9) {
        const g = G.y(q.x, q.z) + L * H(u) * 0.72;
        if (q.y < g) q.y = lerp(g, q.y, w);
        else if (u > 0.5 && !s.mode) q.y = lerp(q.y, Math.max(g, q.y - L * 0.25), ss(0.5, 0.85, u) * (1 - w));
      }
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      const [st0, up] = this.foot(s, fore === side > 0 ? 0 : 0.5, 3.6);
      const x = hip[0] + st0 * 0.055 * lerp(0.3, 1, mv);
      const j = Math.round((0.5 - hip[0]) * (N - 1));
      const h = this.pts[j].clone().addScaledVector(F.dir(0, -0.012, hip[2], X), L);
      const back = fore ? 0.105 : 0.12;
      const ft = F.pt(lerp(x, hip[0] - back, w), lerp(-0.06 + up * 0.022 * mv, -0.018, w), side * lerp(fore ? 0.1 : 0.108, 0.046, w));
      if (w < 0.5) {
        const g = G.y(ft.x, ft.z) + L * (0.01 + up * 0.02 * mv);
        ft.y = lerp(clamp(g, ft.y - L * 0.05, ft.y + L * 0.06), ft.y, w * 2);
      }
      const kn = F.pt(
        lerp((hip[0] + x) / 2 + (fore ? -0.022 : 0.026), hip[0] - back * 0.5, w),
        lerp(0.006, -0.022, w),
        side * lerp(0.078, 0.058, w),
        B,
      );
      leg(
        this.bones,
        N + k * LB,
        h,
        kn,
        ft,
        F.dir(lerp(0.75, -1, w), 0, side * lerp(0.6, 0.1, w), Y1)
          .normalize()
          .clone(),
        A,
        L,
      );
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  /** Drops its meal and swims for the surface. */
  override poke(i: number, e: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => this.first(f));
    f.react = 2.2;
    f.mood = "dart";
    s.mode = 1;
    s.up = 40;
    s.air = 0;
    s.hx = clamp(f.p.x + (f.p.x > e.x ? 1 : -1) * f.len * 3, this.world.min.x + f.len, this.world.max.x - f.len);
    return f;
  }
}
MAKERS.iguana = Iguana as unknown as typeof Shoal;
registerSpecies({
  id: "iguana",
  name: "Marine iguana",
  latin: "Amblyrhynchus cristatus",
  group: "Reptiles",
  shape: "body",
  cm: 115,
  water: "salt",
  temp: [14, 28],
  diet: "plants",
  temper: "calm",
  speed: 0.3,
  zone: [0, 0.4],
  most: 10,
});
