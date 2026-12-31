// The red swamp crayfish.
import * as THREE from "three";
import type { Fish } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, mixc, rgb, Skin, ss } from "../shared/sculpt.ts";
import { A, B, F, LB, leg, limb, reg, type S, TAU, UP, V, Walker, X, Y1 } from "./walker.ts";

// ---------- Crayfish ----------
const CR = 14;
// body bones, nose to tail fan
const cW = curve([
  [0, 0.004],
  [0.05, 0.02],
  [0.12, 0.05],
  [0.25, 0.064],
  [0.42, 0.062],
  [0.48, 0.05],
  [0.6, 0.05],
  [0.85, 0.04],
  [1, 0.034],
]);
const cH = curve([
  [0, 0.006],
  [0.05, 0.022],
  [0.12, 0.048],
  [0.25, 0.06],
  [0.42, 0.056],
  [0.48, 0.04],
  [0.6, 0.038],
  [0.85, 0.028],
  [1, 0.012],
]);
class Crayfish extends Walker {
  protected readonly nb = CR + 8 * LB + 2 * LB + 2 + 4 * 8;
  protected readonly gait = { pace: 0.22, clear: 0.085, rest: [4, 16] as [number, number], turn: 0.9 };
  private pts = Array.from({ length: CR }, () => V());
  private ap = Array.from({ length: 8 }, () => V());
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < CR; i++) p.push(V(0.32 - (i / (CR - 1)) * 0.72, 0, 0));
    R.chain(0, p, UP);
    for (let k = 0; k < 8; k++) {
      const side = k % 2 ? 1 : -1;
      const r = k >> 1;
      const x = 0.16 - r * 0.045;
      leg(
        R,
        CR + k * LB,
        V(x, -0.03, side * 0.04),
        V(x, 0.03, side * 0.13),
        V(x, -0.08, side * 0.2),
        V(0, -1, side * 0.2).normalize(),
        V(1, 0, 0),
        1,
      );
    }
    const C0 = CR + 8 * LB;
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      leg(R, C0 + k * LB, V(0.2, -0.02, side * 0.045), V(0.27, 0.0, side * 0.15), V(0.38, 0.0, side * 0.12), V(1, 0, 0), UP, 1);
      R.set(C0 + 2 * LB + k, R.pos(C0 + k * LB + LB - 1).add(V(0.1, 0, side * -0.026)), R.rot(C0 + k * LB + LB - 1), 1);
    }
    const A0 = C0 + 2 * LB + 2;
    for (let k = 0; k < 4; k++) {
      const q: THREE.Vector3[] = [];
      const side = k % 2 ? 1 : -1;
      const l = k < 2 ? 0.5 : 0.14;
      for (let e = 0; e < 8; e++) q.push(V(0.31 + (e / 7) * l * 0.8, 0.02 + (e / 7) * l * 0.3, side * (0.018 + (e / 7) * l * 0.5)));
      R.chain(A0 + k * 8, q, UP);
    }
    const S = new Skin(R);
    const rd = rgb("#a02a1a");
    const dk = rgb("#5a1a12");
    const or = rgb("#c25a2c");
    const pale = rgb("#c98f62");
    const seg = (t: number) => (t < 0.47 ? 0 : ((t - 0.47) / 0.53) * 6.0);
    S.tube({
      b0: 0,
      b1: CR - 1,
      rings: 170,
      sides: 44,
      part: 0,
      r: (t, a) => {
        const s = Math.sin(a);
        const g = seg(t);
        const e = g > 0 ? 0.86 + 0.16 * (g % 1) ** 0.5 - 0.1 * ss(0.88, 1, g % 1) : 1;
        const gr = Math.exp(-(((t - 0.285) / 0.008) ** 2)) * 0.0035 * (s > -0.2 ? 1 : 0);
        return [cH(t) * (s < 0 ? 0.62 : 1) * e - gr, cW(t) * e * (s < -0.2 && t > 0.47 ? 1.05 : 1) - gr];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const g = seg(t);
        return mixc(mixc(rd, dk, ss(0.1, 0.9, s) * 0.75), pale, ss(-0.2, -0.8, s) * 0.8 + (g > 0 ? ss(0.82, 0.98, g % 1) * 0.3 : 0));
      },
    });
    // rostrum
    S.grid(8, 10, 0, (u, v) => {
      const a = v * TAU;
      const r = 0.017 * (1 - u) + 0.0006;
      return {
        b: 1.0 - u * 1.9,
        o: [u > 0.5 ? -(u - 0.5) * 0.05 : 0, 0.02 + Math.sin(a) * r * 0.5 + u * 0.004, Math.cos(a) * r * 1.2],
        c: mixc(rd, or, u),
        u: 0,
        v,
      };
    });
    for (const z of [1, -1]) {
      S.grid(4, 8, 0, (u, v) => {
        const a = v * TAU;
        return {
          b: 0.85,
          o: [-u * 0.016, 0.02 + Math.sin(a) * 0.0065 + u * 0.006, z * (0.018 + u * 0.014) + Math.cos(a) * 0.0065],
          c: dk,
          u: 0,
          v,
        };
      });
      S.ball({ b: 0.85, at: [-0.017, 0.026, z * 0.0335], r: [0.0105, 0.0105, 0.0105], part: 4, c: dk, axis: [-0.4, 0.3, z], seg: 10 });
    }
    for (let k = 0; k < 8; k++)
      limb(
        S,
        CR + k * LB,
        (u) => lerp(0.0115, 0.0032, u) * (1 + 0.22 * Math.abs(Math.cos(u * Math.PI * 2.5)) ** 6),
        (u) => mixc(rd, or, u * 0.8),
        0,
        { n: 0, len: 0, r: 0, fan: 0 },
        1,
      );
    for (let k = 0; k < 2; k++) {
      const b = C0 + k * LB;
      const side = k ? 1 : -1;
      limb(
        S,
        b,
        curve([
          [0, 0.013],
          [0.3, 0.02],
          [0.48, 0.017],
          [0.62, 0.026],
          [0.8, 0.03],
          [0.93, 0.016],
          [1, 0.015],
        ]),
        (u, a) => mixc(rd, mixc(dk, or, 0.4), 0.4 + 0.4 * Math.sin(a) * u),
        0,
        { n: 0, len: 0, r: 0, fan: 0 },
        1,
      );
      const palm = curve([
        [0, 0.015],
        [0.15, 0.038],
        [0.36, 0.054],
        [0.5, 0.046],
        [0.6, 0.027],
        [0.85, 0.013],
        [1, 0.0015],
      ]); // palm with the fixed finger; the thumb has its own bone
      S.grid(34, 22, 0, (u, v) => {
        const a = v * TAU;
        const r = palm(u);
        const w = ss(0.44, 0.56, u);
        return {
          b: b + LB - 1,
          o: [
            u * 0.215,
            Math.sin(a) * r * 0.55,
            side * w * 0.021 + Math.cos(a) * r * lerp(0.92, 0.6, w) + side * 0.012 * ss(0.6, 1, u) * -1,
          ],
          c: mixc(mixc(rd, dk, 0.3 + 0.3 * Math.sin(a)), or, ss(0.8, 1, u) * 0.8 + ss(0.35, 0.1, u) * 0.3),
          u,
          v,
        };
      });
      S.grid(22, 14, 0, (u, v) => {
        const a = v * TAU;
        const r = lerp(0.0165, 0.0012, u ** 1.2);
        return {
          b: C0 + 2 * LB + k,
          o: [u * 0.125 - 0.012, Math.sin(a) * r * 0.85, side * -0.01 * Math.sin(u * Math.PI) + Math.cos(a) * r],
          c: mixc(rd, or, 0.2 + 0.7 * u),
          u,
          v,
        };
      });
    }
    for (let k = 0; k < 4; k++)
      S.grid(30, 6, 0, (u, v) => {
        const a = v * TAU;
        const r = (k < 2 ? 0.005 : 0.0032) * (1 - u) ** 0.7 + 0.0007;
        return { b: A0 + k * 8 + u * 7, o: [0, Math.sin(a) * r, Math.cos(a) * r], c: mixc(rd, or, u), u: 0, v };
      });
    // tail fan
    for (let k = -2; k <= 2; k++)
      for (const f of [1, -1])
        S.grid(12, 8, 6, (u, v) => {
          const a = k * 0.5;
          const w = (v - 0.5) * 2 * 0.036 * Math.sin(Math.min(1, u * 0.8 + 0.12) * Math.PI) ** 0.6;
          const l = 0.115 * u;
          const x = Math.cos(a) * l - Math.sin(a) * w;
          const z = Math.sin(a) * l + Math.cos(a) * w + Math.sign(k) * 0.012;
          return {
            b: CR - 1,
            o: [x, -0.004 + x * 0.16 - Math.abs(k) * 0.003 + f * 0.0014 - Math.abs(z) * 0.1, z],
            c: mixc(mixc(rd, dk, 0.4), or, ss(0.75, 1, u) * 0.8),
            u,
            v,
          };
        });
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.5,
      coat: 0.2,
      bump: 0.0012,
      back: 0.09,
      color: `{ vec3 q = vR; float f = n3(q*230.); if(part < 3.5 || part > 5.5){ float tub = smoothstep(.40,.12,cell(q*95.)); vec3 c = vColor.rgb*(.65+.55*f); c = mix(c, c*1.35+vec3(.02,.004,.0), tub*.45); c = mix(c, vec3(.05,.02,.02), smoothstep(.58,.75,n3(q*30.+vS.z*9.))*.45); if(part > 5.5){ c *= .8+.35*smoothstep(.3,.9,abs(sin(vU.y*22.))); } diffuseColor.rgb = c; h = tub*.8+f*.25; } else { diffuseColor.rgb = vec3(.006); } }`,
      finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .08;`,
    };
  }
  protected override special(f: Fish, s: S, dt: number) {
    if (!(s.flip > 0)) {
      if (f.react > 0) {
        s.sp += (-f.len * 0.16 - s.sp) * dt * 4;
        f.p.x += Math.cos(f.yaw) * s.sp * dt;
        f.p.z -= Math.sin(f.yaw) * s.sp * dt;
        s.step += (s.sp / f.len) * dt;
        s.turn = 0;
        f.p.y += (ground(this.world).y(f.p.x, f.p.z) + f.len * 0.085 - f.p.y) * Math.min(1, dt * 6);
        return true;
      }
      return false;
    } // tail flip: shoots backwards
    s.flip -= dt;
    const g = ground(this.world).y(f.p.x, f.p.z) + f.len * 0.085;
    const k = Math.max(0, Math.sin(s.flip * 9));
    s.sp += (-f.len * 3.4 * k - s.sp * 1.2) * dt * 5;
    f.p.x += Math.cos(f.yaw) * s.sp * dt;
    f.p.z -= Math.sin(f.yaw) * s.sp * dt;
    f.p.y = Math.max(g, f.p.y + (g + f.len * 0.5 * ss(0, 0.35, s.flip) - f.p.y) * dt * 5);
    s.curl = k;
    if (s.flip <= 0) s.curl = 0;
    return true;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const fear = (s.fear = (s.fear ?? 0) + ((f.react > 0 && !(s.flip > 0) ? 1 : 0) - (s.fear ?? 0)) * Math.min(1, this.dt * 6));
    const curl = s.curl ?? 0;
    F.at(f, s.roll, s.slope + fear * 0.28);
    let a = 0;
    let x = 0.32;
    let y = 0;
    const st = 0.72 / (CR - 1);
    for (let k = 0; k < CR; k++) {
      const u = k / (CR - 1);
      F.pt(x, y + 0.004 * Math.sin(t + s.sd * 9), -s.turn * 0.1 * u * u, this.pts[k]);
      if (u > 0.45) a += 0.028 + curl * 0.42 + 0.02 * Math.sin(t * 0.5 + s.sd * 5);
      x -= Math.cos(a) * st;
      y -= Math.sin(a) * st * (u > 0.45 ? 1 : 0);
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    const up = A.clone();
    const fx = F.dir(1, 0, 0, V());
    for (let k = 0; k < 8; k++) {
      const side = k % 2 ? 1 : -1;
      const r = k >> 1;
      const x0 = 0.16 - r * 0.045;
      const [sx, li] = this.foot(s, r * 0.25 + (side > 0 ? 0.5 : 0), 5);
      const mv = clamp(Math.abs(s.sp) / L / 0.1, 0.12, 1);
      const fl = curl > 0.1 ? 1 : 0;
      const fxx = x0 + (0.075 - r * 0.058) * 1.3 + sx * 0.04 * mv;
      const ft = F.pt(fxx + fl * 0.1, -0.088 + li * 0.035 * mv, side * (0.205 - r * 0.008) * (1 - 0.4 * fl));
      if (!fl) ft.y = Math.max(ft.y, ground(this.world).y(ft.x, ft.z) + li * 0.03 * L * mv);
      leg(
        this.bones,
        CR + k * LB,
        F.pt(x0, -0.028, side * 0.04, B).clone(),
        F.pt((x0 + fxx) / 2, 0.038 + li * 0.02, side * 0.135, Y1),
        ft,
        F.dir(0, -1, side * 0.25, X)
          .normalize()
          .clone(),
        fx,
        L,
      );
    }
    const C0 = CR + 8 * LB;
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      const w = Math.sin(t * 0.4 + side + s.sd * 7) * 0.01;
      const fl = curl > 0.1 ? 1 : 0;
      leg(
        this.bones,
        C0 + k * LB,
        F.pt(0.195, -0.022, side * 0.046, B).clone(),
        F.pt(0.255 - 0.01 * fear, 0.005 + fear * 0.05, side * (0.15 + 0.035 * fear) * (1 - fl * 0.4), Y1),
        F.pt(0.365 - 0.06 * fear + fl * 0.08 + w, 0.0 + fear * 0.135, side * (0.135 + 0.065 * fear) * (1 - fl * 0.55), V()),
        F.dir(lerp(0.94, 0.55, fear), lerp(-0.08, 0.75, fear), side * lerp(-0.22, 0.22, fear) * (1 - fl), X)
          .normalize()
          .clone(),
        up,
        L,
      );
      const b = C0 + k * LB + LB - 1;
      const open = 0.1 + fear * 0.45 + 0.08 * Math.max(0, Math.sin(t * 0.7 + side * 2 + s.sd * 9));
      this.bones.rot(b, this.q);
      this.bones.pos(b, Y1).add(
        X.set(0.1, 0, side * -0.026)
          .multiplyScalar(L)
          .applyQuaternion(this.q),
      );
      this.q.multiply(this.q2.setFromAxisAngle(X.set(0, 1, 0), side * open));
      this.bones.set(C0 + 2 * LB + k, Y1, this.q, L);
    }
    const A0 = C0 + 2 * LB + 2;
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1;
      const l = k < 2 ? 0.52 : 0.14;
      const sw = Math.sin(t * 0.6 + side * 1.3 + s.sd * 9 + k);
      const el = 0.38 + 0.22 * Math.sin(t * 0.43 + k * 2 + s.sd * 5);
      for (let e = 0; e < 8; e++) {
        const u = e / 7;
        F.pt(
          0.305 + l * u * lerp(0.75, 0.35, u * (k < 2 ? 1 : 0)) + curl * 0.1 * u,
          0.012 + l * u * (el + (k < 2 ? 0.25 * u : 0.3)) - l * u * u * 0.28,
          side * (0.02 + l * u * (0.3 + 0.32 * u + 0.18 * sw)),
          this.ap[e],
        );
      }
      this.bones.chain(A0 + k * 8, this.ap, up, L);
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) {
    const f = this.fish[i];
    const s = this.st(f, () => this.first(f));
    if (f.react > 0) {
      s.flip = 0.7;
      f.react = 1.2;
    } else f.react = 4;
    f.mood = "flare";
    s.rest = 5;
    return f;
  }
}
reg("crayfish", Crayfish, "Red swamp crayfish", "Procambarus clarkii", 14, [15, 29], "both", "fighter", 0.15, [0, 0.08], "Pond life");
