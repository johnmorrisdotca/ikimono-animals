// The axolotl, with its feathery gills.
import type * as THREE from "three";
import type { Fish } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, mixc, rgb, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { A, B, eye, F, LB, leg, limb, reg, type S, TAU, UP, V, Walker, wrap, X, Y1 } from "./walker.ts";

// ---------- Axolotl ----------
const XN = 26;
const XG = 6;
const XGB = 6;
const xH = curve([
  [0, 0.01],
  [0.02, 0.024],
  [0.08, 0.036],
  [0.15, 0.043],
  [0.2, 0.04],
  [0.24, 0.037],
  [0.34, 0.052],
  [0.46, 0.05],
  [0.55, 0.035],
  [0.65, 0.024],
  [0.85, 0.012],
  [1, 0.003],
]);
const xW = curve([
  [0, 0.02],
  [0.02, 0.042],
  [0.08, 0.066],
  [0.14, 0.076],
  [0.19, 0.062],
  [0.24, 0.04],
  [0.34, 0.058],
  [0.46, 0.054],
  [0.55, 0.032],
  [0.65, 0.018],
  [0.85, 0.007],
  [1, 0.0015],
]);
class Axolotl extends Walker {
  protected readonly nb = XN + 4 * LB + XG * XGB;
  protected readonly gait = { pace: 0.13, clear: 0.055, rest: [5, 22] as [number, number], turn: 0.55 };
  private pts = Array.from({ length: XN }, () => V());
  private gp = Array.from({ length: XGB }, () => V());
  private legs(k: number): { hip: V3; side: number; fore: boolean } {
    const side = k % 2 ? 1 : -1;
    const fore = k < 2;
    return { hip: [fore ? 0.5 - 0.255 : 0.5 - 0.5, -0.012, side * (fore ? 0.036 : 0.034)], side, fore };
  }
  private gill(k: number): { t: number; y: number; z: number; d: V3 } {
    const side = k % 2 ? 1 : -1;
    const r = k >> 1;
    return {
      t: 0.165 + r * 0.014,
      y: [0.028, 0.014, -0.004][r],
      z: side * [0.044, 0.056, 0.056][r],
      d: [
        [-0.45, 0.95, 0.5],
        [-0.65, 0.5, 0.85],
        [-0.75, -0.02, 0.95],
      ][r].map((v, i) => (i === 2 ? v * side : v)) as V3,
    };
  }
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < XN; i++) p.push(V(0.5 - i / (XN - 1), 0, 0));
    R.chain(0, p, UP);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      leg(
        R,
        XN + k * LB,
        V(...hip),
        V(hip[0] + (fore ? -0.02 : 0.02), -0.02, side * 0.08),
        V(hip[0], -0.05, side * 0.115),
        V(0.7, 0, side * 0.7).normalize(),
        UP,
        1,
      );
    }
    for (let k = 0; k < XG; k++) {
      const g = this.gill(k);
      const d = V(...g.d).normalize();
      const q: THREE.Vector3[] = [];
      for (let e = 0; e < XGB; e++) q.push(V(0.5 - g.t, g.y, g.z).addScaledVector(d, (e / (XGB - 1)) * 0.115));
      R.chain(XN + 4 * LB + k * XGB, q, V(1, 0.3, 0));
    }
    const S = new Skin(R);
    const pink = rgb("#f0c6bd");
    const pale = rgb("#f7e0d8");
    const deep = rgb("#d88f8c");
    const red = rgb("#a5202c");
    S.tube({
      b0: 0,
      b1: XN - 1,
      rings: 130,
      sides: 40,
      part: 0,
      r: (t, a) => {
        const s = Math.sin(a);
        const m = ss(0.135, 0.115, t) * Math.exp(-(((s + 0.34) / 0.07) ** 2)) * 0.0028;
        const rib = ss(0.25, 0.29, t) * ss(0.52, 0.47, t) * 0.001 * Math.sin(t * 330);
        return [xH(t) * (s < 0 ? 0.8 : 1) - m + rib, xW(t) - m * 1.6 + rib];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const mouth = ss(0.128, 0.118, t) * ss(0.05, 0.02, Math.abs(s + 0.34));
        return mixc(mixc(pink, pale, ss(0.2, -0.8, s)), deep, Math.max(mouth * 0.9, 0.3 * ss(0.1, 0.02, t) + 0.25 * ss(0.6, 1, t)));
      },
    });
    for (const [t0, up, h] of [
      [0.24, 1, 0.046],
      [0.52, -1, 0.034],
    ] as const)
      S.grid(80, 6, 2, (u, v) => {
        const t = lerp(t0, 1, u);
        const k = t0 < 0.3 ? 0.22 * Math.min(1, u * 5) + 0.78 * ss(0.25, 0.55, u) : ss(0, 0.25, u);
        return {
          b: t * (XN - 1),
          o: [v * 0.02 * (1 - u) + v * 0.01, up * (xH(t) * (up < 0 ? 0.72 : 0.92) + v * h * k * (1 - ss(0.8, 1.02, u) * 0.92)), 0],
          c: mixc(pink, pale, v),
          u,
          v,
        };
      });
    for (const z of [1, -1])
      S.ball({
        b: 0.072 * (XN - 1),
        at: [0, 0.017, z * 0.0505],
        r: [0.0088, 0.0088, 0.007],
        part: 4,
        c: rgb("#e9b9b0"),
        axis: [0, 0.45, z],
        seg: 12,
      });
    for (let k = 0; k < 4; k++) {
      const { side, fore } = this.legs(k);
      limb(
        S,
        XN + k * LB,
        curve([
          [0, 0.017],
          [0.3, 0.014],
          [0.6, 0.0105],
          [0.85, 0.009],
          [1, 0.0095],
        ]),
        () => pink,
        0,
        { n: fore ? 4 : 5, len: 0.036, r: 0.0036, fan: 1.7 },
        side,
      );
    }
    for (let k = 0; k < XG; k++) {
      const b = XN + 4 * LB + k * XGB;
      S.grid(16, 8, 3, (u, v) => {
        const a = v * TAU;
        const r = 0.0082 * (1 - u * 0.72);
        return { b: b + u * (XGB - 1), o: [0, Math.sin(a) * r, Math.cos(a) * r], c: mixc(deep, red, u * 0.7), u: 0, v };
      });
      for (let i = 0; i < 64; i++)
        for (const z of [1, -1]) {
          const u = 0.1 + (i / 64) * 0.88;
          const len = 0.036 * Math.sin(Math.min(1, u * 1.05 + 0.18) * Math.PI) ** 0.6 * (i % 2 ? 1 : 0.82);
          const tw = ((i % 3) - 1) * 0.5;
          S.grid(4, 1, 3, (e, v) => ({
            b: b + u * (XGB - 1),
            o: [
              e * len * 0.55,
              -tw * e * len + (v - 0.5) * 0.0007,
              z * (0.004 + e * len * 0.8) + 0 * v + (v - 0.5) * 0.0052 * (1 - e * 0.7),
            ],
            c: mixc(red, deep, e * 0.55),
            u: e,
            v: i,
          }));
        }
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.36,
      coat: 0.45,
      bump: 0.0007,
      back: 0.34,
      transparent: true,
      move: `if(part > 2.5 && part < 3.5) o += vec3(sin(uTime*1.7 + aU.y*.5 + vS.z*9.), cos(uTime*1.3 + aU.y*.7), 0.)*.0045*aU.x; if(part > 1.5 && part < 2.5) o.z += aU.y*.005*sin(aU.x*24. - uTime*3.);`,
      color: `{ vec3 q = vR; float f = n3(q*240.), wild = step(.72, vS.z), gold = step(.55, vS.z)*(1.-wild); if(part < 3.5){ vec3 c = vColor.rgb*(.86+.2*f); vec3 dk = vec3(.105,.095,.070)*(.6+.9*n3(q*32.)+.3*f); dk = mix(dk, vec3(.42,.36,.20), smoothstep(.68,.76,n3(q*95.+5.))*.7); if(part < 2.5) c = mix(c, dk, wild*.95); else c = mix(c, c*vec3(.35,.22,.25), wild*.8); c = mix(c, c*vec3(1.05,.92,.55), gold*(part < 2.5 ? 1. : 0.)); diffuseColor.rgb = c; h = f; if(part > 1.5 && part < 2.5) diffuseColor.a = mix(.92,.42,vU.y); } else ${eye("vec3(.75,.55,.45)", "smoothstep(.70,.56,r)")} }`,
      finish: `if(part > 3.5) roughnessFactor = .06;`,
      glow: `if(vPart < 3.5) totalEmissiveRadiance += diffuseColor.rgb*vec3(.5,.18,.15)*uSunCol*.10;`,
    };
  }
  protected override special(f: Fish, s: S, dt: number) {
    const G = ground(this.world);
    const gy = G.y(f.p.x, f.p.z) + f.len * 0.055;
    if (s.up === undefined) {
      s.up = 20 + this.r() * 60;
      s.t = 0;
    }
    s.up -= dt;
    if (s.up < 0 && s.rest > 0) {
      s.up = 45 + this.r() * 70;
      s.t = 5 + this.r() * 5;
      s.ty = f.p.y + f.len * (1.2 + this.r() * 2);
    }
    if (s.t > 0) {
      s.t -= dt;
      const dy = wrap(Math.atan2(-(s.tz - f.p.z), s.tx - f.p.x) - f.yaw);
      const fast = f.react > 0 ? 1 : 0;
      s.swim += (1 - s.swim) * Math.min(1, dt * 4);
      f.yaw += clamp(dy, -1, 1) * dt * (1 + fast * 2);
      const kick = fast ? 1.5 : ss(4, 6, s.t) * 0.35 + 0.05;
      s.sp += (f.len * kick - s.sp) * dt * 3;
      f.p.x += Math.cos(f.yaw) * s.sp * dt;
      f.p.z -= Math.sin(f.yaw) * s.sp * dt;
      f.p.y += clamp(s.ty - f.p.y, -f.len * 0.5, f.len * 0.5) * dt * 0.9;
      f.v.set(Math.cos(f.yaw) * s.sp, 0, -Math.sin(f.yaw) * s.sp);
      if (s.t <= 0) {
        this.spotOn(f, s);
        s.rest = 4;
      }
      f.p.y = Math.max(f.p.y, gy);
      return true;
    }
    if (f.p.y > gy + f.len * 0.02) {
      f.p.y -= dt * f.len * 0.16;
      s.sp *= Math.exp(-dt * 1.2);
      f.p.x += Math.cos(f.yaw) * s.sp * dt;
      f.p.z -= Math.sin(f.yaw) * s.sp * dt;
      s.swim += (ss(0, 0.5, (f.p.y - gy) / f.len) * 0.8 - s.swim) * dt * 2;
      return true;
    }
    s.swim = Math.max(0, s.swim - dt);
    return false;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const w = s.swim ?? 0;
    s.ph = (s.ph ?? 0) + this.dt * (1.2 + (s.sp / L) * 10);
    F.at(f, s.roll, s.slope + w * 0.1);
    const st = Math.sin((s.step ?? 0) * 3.4 * TAU) * 0.5;
    const mv = clamp(s.sp / L / 0.1, 0, 1);
    for (let k = 0; k < XN; k++) {
      const u = k / (XN - 1);
      const z =
        lerp(0.022 * st * Math.sin(u * 5.2) * mv, (0.012 + 0.1 * u * u) * Math.sin(u * 7 - s.ph) * clamp(0.25 + s.sp / L, 0, 1.1), w) -
        s.turn * 0.12 * (u - 0.35) * Math.abs(u - 0.35) * 3 +
        0.012 * Math.sin(t * 0.4 + s.sd * 9) * u * u;
      F.pt(
        0.5 - u,
        -0.018 * ss(0.5, 1, u) * (1 - w) +
          (u < 0.2 ? 0.014 * (1 - u / 0.2) * (0.5 + 0.5 * Math.sin(t * 0.23 + s.sd * 9)) : 0) +
          0.018 * w * Math.sin(t * 0.7) * u,
        z,
        this.pts[k],
      );
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      const [st0, up] = this.foot(s, fore === side > 0 ? 0 : 0.5, 3.4);
      const x = hip[0] + st0 * 0.055 * lerp(0.35, 1, mv);
      const j = Math.round((0.5 - hip[0]) * (XN - 1));
      const h = this.pts[j].clone().addScaledVector(F.dir(0, -0.012, hip[2], X), L);
      const ft = F.pt(
        lerp(x, hip[0] - 0.085, w),
        lerp(-0.05 + up * 0.02 * mv, -0.02 - 0.02 * Math.sin(t * 1.1 + k), w),
        side * lerp(0.105, 0.062, w),
      );
      const kn = F.pt(
        lerp((hip[0] + x) / 2 + (fore ? -0.022 : 0.022), hip[0] - 0.045, w),
        lerp(-0.01, -0.02, w),
        side * lerp(0.082, 0.06, w),
        B,
      );
      leg(
        this.bones,
        XN + k * LB,
        h,
        kn,
        ft,
        F.dir(lerp(0.75, -0.9, w), 0, side * 0.6, Y1)
          .normalize()
          .clone(),
        A,
        L,
      );
    }
    const gu = V();
    for (let k = 0; k < XG; k++) {
      const g = this.gill(k);
      const d = X.set(...g.d)
        .normalize()
        .clone();
      const b0 = this.pts[Math.round(g.t * (XN - 1))].clone().addScaledVector(F.dir(0, g.y, g.z, Y1), L);
      const flick = Math.exp(-(((t * 0.5 + s.sd * 7) % 3.2) * 4)) * 0.8;
      const bk = 0.25 + (s.sp / L) * 0.9 + flick;
      for (let e = 0; e < XGB; e++) {
        const u = e / (XGB - 1);
        Y1.set(d.x - bk * u, d.y + 0.1 * Math.sin(t * 1.1 + k + s.sd * 5) * u, d.z + (d.z > 0 ? -0.12 : 0.12) * u).normalize();
        this.gp[e].copy(b0).addScaledVector(F.dir(Y1.x, Y1.y, Y1.z, Y1), u * 0.115 * L);
      }
      this.bones.chain(XN + 4 * LB + k * XGB, this.gp, F.dir(1, 0.3, 0, gu), L);
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number, e: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => this.first(f));
    f.react = 1.3;
    f.mood = "dart";
    const a = f.p.x > e.x ? 1 : -1;
    s.tx = clamp(f.p.x + a * f.len * 4, this.world.min.x + f.len, this.world.max.x - f.len);
    s.tz = f.p.z - f.len * 0.6;
    s.ty = f.p.y + f.len * 0.6;
    s.t = 1.5;
    return f;
  }
}
reg("axolotl", Axolotl, "Axolotl", "Ambystoma mexicanum", 24, [14, 20], "meat", "predator", 0.1, [0, 0.4]);
