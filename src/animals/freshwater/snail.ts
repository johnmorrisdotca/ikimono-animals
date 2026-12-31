// The ramshorn snail.
import * as THREE from "three";
import type { Fish } from "../../engine/index.ts";
import { Bones, curve, lerp, type Look, mixc, rgb, Skin, ss } from "../shared/sculpt.ts";
import { A, F, reg, type S, TAU, UP, V, Walker, Y1 } from "./walker.ts";

// ---------- Ramshorn snail ----------
const RN = 10;
class Snail extends Walker {
  protected readonly nb = RN + 1 + 2 * 5;
  protected readonly gait = { pace: 0.055, clear: 0.0, rest: [3, 14] as [number, number], turn: 0.22 };
  private pts = Array.from({ length: RN }, () => V());
  private tp = Array.from({ length: 5 }, () => V());
  private q = new THREE.Quaternion();
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < RN; i++) p.push(V(0.42 - (i / (RN - 1)) * 0.74, 0.03, 0));
    R.chain(0, p, UP);
    R.set(RN, V(0, 0.3, 0), new THREE.Quaternion(), 1);
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      const q: THREE.Vector3[] = [];
      for (let e = 0; e < 5; e++) q.push(V(0.38 + e * 0.055, 0.07 + e * 0.02, side * (0.04 + e * 0.035)));
      R.chain(RN + 1 + k * 5, q, UP);
    }
    const S = new Skin(R);
    const sh = rgb("#8a4a22");
    const lt = rgb("#c98a4a");
    const sk = rgb("#5a2a26");
    const T = 3.6 * TAU;
    // a flat coil, opening forwards and down
    const c = (th: number) => {
      const r = 0.012 + 0.285 * (th / T) ** 1.35;
      const a = -1.0 - (T - th);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, cs: Math.cos(a), sn: Math.sin(a), r: 0.006 + 0.118 * (th / T) ** 1.25 };
    };
    S.grid(260, 26, 1, (u, v) => {
      const th = u * T;
      const k = c(th);
      const a = v * TAU;
      const gr = 1 + 0.018 * Math.sin(u * 420) * u;
      const lip = 1 + 0.1 * ss(0.985, 1, u);
      const rr = k.r * gr * lip;
      const d = Math.cos(a) * rr * 1.02;
      const z = Math.sin(a) * rr * 1.16;
      return { b: RN, o: [k.x + k.cs * d, k.y + k.sn * d, z], c: mixc(lt, sh, 0.4 + 0.4 * Math.sin(u * 19) + 0.3 * u), u, v };
    });
    S.grid(7, 12, 1, (u, v) => {
      const th = u * Math.PI;
      const a = v * TAU;
      const r = 0.042;
      return { b: RN, o: [Math.sin(th) * Math.cos(a) * r, Math.sin(th) * Math.sin(a) * r, Math.cos(th) * r * 0.35], c: sh, u: 0, v };
    }); // the heart of the coil is solid
    S.grid(4, 26, 5, (u, v) => {
      const k = c(T);
      const a = v * TAU;
      const r = k.r * (1 - u) * 1.05;
      return {
        b: RN,
        o: [k.x + k.cs * Math.cos(a) * r + k.sn * u * 0.05, k.y + k.sn * Math.cos(a) * r - k.cs * u * 0.05, Math.sin(a) * r * 1.16],
        c: rgb("#1a0c08"),
        u,
        v,
      };
    });
    const w = curve([
      [0, 0.02],
      [0.06, 0.07],
      [0.16, 0.092],
      [0.28, 0.105],
      [0.6, 0.085],
      [0.9, 0.025],
      [1, 0.004],
    ]);
    const h = curve([
      [0, 0.015],
      [0.06, 0.05],
      [0.16, 0.078],
      [0.3, 0.086],
      [0.45, 0.076],
      [0.7, 0.025],
      [1, 0.003],
    ]);
    S.tube({
      b0: 0,
      b1: RN - 1,
      rings: 50,
      sides: 26,
      part: 0,
      round: 0.05,
      r: (t, a) => {
        const s = Math.sin(a);
        return [h(t) * (s < 0 ? 0.5 : 1), w(t) * (s < -0.3 ? 1.12 : 1)];
      },
      c: (_t, a) => mixc(sk, rgb("#8a4a42"), ss(0, -0.8, Math.sin(a))),
    });
    S.grid(16, 12, 0, (u, v) => {
      const a = v * TAU;
      const r = lerp(0.055, 0.07, u);
      return { b: 4.3 - u * 0.3, o: [Math.cos(a) * r, 0.02 + u * 0.15, Math.sin(a) * r], c: sk, u: 0, v };
    });
    for (let k = 0; k < 2; k++)
      S.grid(14, 8, 0, (u, v) => {
        const a = v * TAU;
        const r = 0.013 * (1 - u * 0.85);
        return { b: RN + 1 + k * 5 + u * 4, o: [0, Math.sin(a) * r, Math.cos(a) * r], c: rgb("#7a4038"), u: 0, v };
      });
    for (const z of [1, -1])
      S.ball({ b: 0.62, at: [0, 0.05, z * 0.04], r: [0.0105, 0.0105, 0.0105], part: 4, c: [0.01, 0.01, 0.01], seg: 8 });
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.3,
      coat: 0.6,
      bump: 0.006,
      back: 0.16,
      color: `{ vec3 q = vR; float f = n3(q*60.); if(part > .5 && part < 1.5){ float g = sin(vU.x*820.+f*2.); vec3 c = vColor.rgb*(.7+.5*f)*(.90+.10*g); c = mix(c, c*vec3(.45,.35,.30), smoothstep(.50,.68,n3(q*17.+vS.z*9.))*.7); c = mix(c, vec3(.16,.22,.05), smoothstep(.62,.80,n3(q*11.+3.))*.45*step(.4,vS.z)); diffuseColor.rgb = c; h = g*.10*(.3+vU.x) + f*.12; } else if(part < .5){ diffuseColor.rgb = vColor.rgb*(.65+.6*f); h = f*.5; } else diffuseColor.rgb = vColor.rgb*.6; }`,
    };
  }
  protected override special(f: Fish, s: S, dt: number) {
    s.in = (s.in ?? 0) + ((f.react > 0.6 ? 1 : 0) - (s.in ?? 0)) * Math.min(1, dt * (f.react > 0.6 ? 7 : 0.8));
    return false;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const z = s.in ?? 0;
    const n = 1 - z;
    F.at(f, s.roll, s.slope);
    for (let k = 0; k < RN; k++) {
      const u = k / (RN - 1);
      F.pt(
        lerp(0.42 - u * 0.74 + 0.012 * Math.sin(s.step * 60 - u * 9), 0.07 - u * 0.04, z),
        0.03 + z * 0.1,
        s.turn * 0.5 * (u - 0.4) ** 2 * (u < 0.4 ? -1 : 0.6) * n * 3,
        this.pts[k],
      );
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L * lerp(1, 0.55, z));
    this.q.copy(F.q);
    this.q.multiply(
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler((0.1 * Math.sin(t * 0.5 + s.sd * 9) + 0.22) * n, 0, 0.05 * Math.sin(t * 0.9 + s.sd * 5) * n - 0.15 * z),
      ),
    );
    this.bones.set(RN, F.pt(-0.03, lerp(0.385, 0.325, z), 0, Y1), this.q, L);
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      for (let e = 0; e < 5; e++) {
        const u = e / 4;
        F.pt(
          lerp(0.375 + u * 0.2, 0.05, z),
          0.07 + u * (0.1 + 0.05 * Math.sin(t * 0.8 + k * 2 + s.sd * 7)) * n + z * 0.08,
          side * lerp(0.035 + u * (0.17 + 0.04 * Math.sin(t * 0.6 + k + s.sd * 9)), 0.02 + u * 0.01, z),
          this.tp[e],
        );
      }
      this.bones.chain(RN + 1 + k * 5, this.tp, A, L * lerp(1, 0.4, z));
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) {
    const f = this.fish[i];
    this.st(f, () => this.first(f));
    f.react = 6;
    f.mood = "tuck";
    return f;
  }
}
reg("snail", Snail, "Ramshorn snail", "Planorbarius corneus", 3.5, [8, 28], "plants", "calm", 0.05, [0, 0.05], "Pond life");
