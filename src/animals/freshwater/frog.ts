// The northern leopard frog.
import type * as THREE from "three";
import { type Fish, water } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, mixc, rgb, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { A, eye, F, LB, leg, limb, reg, type S, UP, V, Walker, wrap, Y1 } from "./walker.ts";

// ---------- Leopard frog ----------
const BN = 8;
const bW = curve([
  [0, 0.018],
  [0.03, 0.062],
  [0.12, 0.108],
  [0.25, 0.142],
  [0.36, 0.148],
  [0.55, 0.165],
  [0.75, 0.14],
  [0.92, 0.085],
  [1, 0.01],
]);
const bH = curve([
  [0, 0.012],
  [0.03, 0.038],
  [0.12, 0.062],
  [0.25, 0.088],
  [0.36, 0.098],
  [0.55, 0.11],
  [0.75, 0.092],
  [0.92, 0.05],
  [1, 0.006],
]);
export class Frog extends Walker {
  protected readonly nb = BN + 4 * LB;
  protected readonly gait = { pace: 0.0, clear: 0.115, rest: [20, 40] as [number, number], turn: 0.0 };
  private pts = Array.from({ length: BN }, () => V());
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < BN; i++) p.push(V(0.5 - i / (BN - 1), 0, 0));
    R.chain(0, p, UP);
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1;
      const x = k < 2 ? 0.16 : -0.38;
      leg(
        R,
        BN + k * LB,
        V(x, -0.03, side * 0.1),
        V(x + 0.1, -0.03, side * 0.25),
        V(x + 0.1, -0.1, side * 0.4),
        V(1, 0, side * 0.3).normalize(),
        UP,
        1,
      );
    }
    const S = new Skin(R);
    const g = rgb("#7f9a3c");
    const br = rgb("#9a8848");
    const w = rgb("#e6e2c4");
    S.tube({
      b0: 0,
      b1: BN - 1,
      rings: 90,
      sides: 52,
      part: 0,
      r: (t, a) => {
        const s = Math.sin(a);
        const f = Math.abs(Math.abs(a - Math.PI / 2) - 0.8);
        const ridge = Math.exp(-((f / 0.1) ** 2)) * 0.0095 * ss(0.24, 0.32, t) * ss(0.93, 0.8, t);
        const jaw = ss(0.03, 0.0, Math.abs(s + 0.12)) * ss(0.27, 0.24, t) * 0.0035;
        const hump = Math.exp(-(((t - 0.6) / 0.1) ** 2)) * ss(0.3, 1, s) * 0.022;
        return [bH(t) * (s < 0 ? 0.74 : 1) + ridge - jaw + hump, bW(t) + ridge * 0.8 - jaw];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const f = Math.abs(Math.abs(a - Math.PI / 2) - 0.8);
        return mixc(
          mixc(w, mixc(g, br, 0.35 + 0.3 * Math.sin(t * 5)), ss(-0.32, 0.02, s)),
          rgb("#c9b878"),
          Math.exp(-((f / 0.1) ** 2)) * ss(0.24, 0.32, t) * 0.85,
        );
      },
    });
    for (const z of [1, -1]) {
      const b = 0.155 * (BN - 1);
      S.ball({ b, at: [0, 0.058, z * 0.072], r: [0.049, 0.037, 0.034], part: 0, c: g, axis: [0, 0.3, z], seg: 14 });
      S.ball({ b, at: [-0.003, 0.066, z * 0.092], r: [0.0385, 0.0345, 0.033], part: 4, c: g, axis: [-0.15, 0.22, z], seg: 16 });
      S.ball({
        b: 0.27 * (BN - 1),
        at: [0, 0.024, z * 0.1245],
        r: [0.025, 0.025, 0.01],
        part: 5,
        c: rgb("#8a7440"),
        axis: [0, 0.15, z],
        seg: 10,
      });
    }
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1;
      const fore = k < 2;
      limb(
        S,
        BN + k * LB,
        fore
          ? curve([
              [0, 0.046],
              [0.3, 0.036],
              [0.6, 0.028],
              [0.85, 0.021],
              [1, 0.021],
            ])
          : curve([
              [0, 0.078],
              [0.22, 0.07],
              [0.4, 0.042],
              [0.55, 0.046],
              [0.72, 0.03],
              [0.85, 0.021],
              [1, 0.02],
            ]),
        (_u, a) => mixc(w, g, ss(-0.6, -0.1, Math.sin(a))),
        0,
        fore ? { n: 4, len: 0.1, r: 0.0105, fan: 1.9 } : { n: 5, len: 0.3, r: 0.0115, fan: 1.15, web: 0.8 },
        side,
      );
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.3,
      coat: 0.6,
      bump: 0.0035,
      back: 0.16,
      transparent: true,
      color: `{ vec3 q = vR; float f = n3(q*110.); if(part < 3.5 || part > 6.5){ vec3 c = vColor.rgb*(.78+.4*f); float up = smoothstep(.02,.12, vColor.g - vColor.b + .0); c = mix(c, c*vec3(1.25,.85,.62), step(.5,vS.z)*up*.7); float d = cell(q*vec3(9.,3.,10.)+vS.z*7.); float sp = smoothstep(.40,.35,d), rim = smoothstep(.50,.42,d)*(1.-sp); c = mix(c, c*1.35+.03, rim*up); c = mix(c, vec3(.055,.045,.022)*(.8+.5*f), sp*up*.95); diffuseColor.rgb = c; h = f*.4 + smoothstep(.35,.1,cell(q*38.))*.45*up; if(part > 6.5) diffuseColor = vec4(mix(c,vec3(.45,.40,.22),.5), .72); }
      else if(part > 4.5){ diffuseColor.rgb = vColor.rgb*(.6+.5*smoothstep(1.,.2,length(vU))); } else ${eye("mix(vec3(1.3,.95,.30),vec3(.75,.42,.10),smoothstep(.35,.8,r))", "smoothstep(1.1,.92,length(vU/vec2(.50,.34)))")} }`,
      finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .04;`,
    };
  }
  protected override special(f: Fish, s: S, dt: number) {
    // sit on the bottom, kick up for air, hang there, drift back down
    const w = this.world;
    const Y = water.uSurfaceY.value;
    const gy = ground(w).y(f.p.x, f.p.z) + f.len * 0.115;
    if (s.mode === undefined) {
      s.mode = 0;
      s.wait = 4 + this.r() * 25;
      s.k = 1;
      s.up = 0;
      s.pit = 0;
    }
    s.wait -= dt;
    const m = s.mode;
    if (m === 0) {
      f.p.y += (gy - f.p.y) * Math.min(1, dt * 5);
      s.k += (0 - s.k) * dt * 3;
      s.sp *= Math.exp(-3 * dt);
      s.pit += (0.3 - s.pit) * dt * 3;
      s.swim += (0 - s.swim) * dt * 3;
      if (s.wait < 0) {
        s.mode = 1;
        s.c = 0;
        this.spotOn(f, s, 9);
        s.ty = Y;
      }
      return true;
    }
    s.swim += (1 - s.swim) * Math.min(1, dt * 6);
    const dx = s.tx - f.p.x;
    const dz = s.tz - f.p.z;
    if (m === 1 || m === 3) {
      s.c += dt * (f.react > 0 ? 1.7 : 1.05);
      const c = s.c % 1;
      s.k = c < 0.28 ? ss(0, 0.28, c) : 1 - ss(0.55, 1, c);
      if (c < 0.28) s.sp += dt * f.len * 11;
      s.sp *= Math.exp(-1.7 * dt);
      const el = clamp(Math.atan2(s.ty - f.p.y, Math.hypot(dx, dz) + 0.3), -0.8, 0.95);
      s.pit += (el - s.pit) * dt * 2.5;
      f.yaw = wrap(f.yaw + clamp(wrap(Math.atan2(-dz, dx) - f.yaw), -1, 1) * dt * 2);
      f.p.x += Math.cos(f.yaw) * Math.cos(s.pit) * s.sp * dt;
      f.p.z -= Math.sin(f.yaw) * Math.cos(s.pit) * s.sp * dt;
      f.p.y += Math.sin(s.pit) * s.sp * dt;
      if (m === 1 && f.p.y > Y - f.len * 0.22) {
        s.mode = 2;
        s.wait = 7 + this.r() * 10;
      }
      if (m === 3 && (f.p.y < gy + f.len * 0.1 || s.wait < -14)) {
        s.mode = 0;
        s.wait = 15 + this.r() * 40;
      }
      f.p.y = Math.max(f.p.y, gy);
    } else {
      s.sp *= Math.exp(-2 * dt);
      s.k += (0.55 + 0.12 * Math.sin(this.t * 0.7 + s.sd * 9) - s.k) * dt * 1.5;
      s.pit += (0.55 - s.pit) * dt * 1.2;
      f.p.y += (Y - f.len * (0.2 - 0.01 * Math.sin(this.t * 1.1)) - f.p.y) * dt * 2;
      if (s.wait < 0) {
        s.mode = 3;
        s.c = 0.6;
        this.spotOn(f, s, 5);
        s.ty = ground(w).y(s.tx, s.tz);
      }
    }
    f.v.set(Math.cos(f.yaw) * s.sp, 0, -Math.sin(f.yaw) * s.sp);
    return true;
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const w = s.swim ?? 0;
    const k0 = s.k ?? 0;
    F.at(f, s.roll, s.slope + (s.pit ?? 0.3));
    const br = Math.sin(t * 3.4 + s.sd * 9) * 0.004;
    for (let k = 0; k < BN; k++) {
      const u = k / (BN - 1);
      F.pt(0.5 - u, -0.05 * (1 - w) * ss(0.55, 1, u) + br, 0, this.pts[k]);
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    const up = A.clone();
    const G = ground(this.world);
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1;
      const fore = k < 2;
      let hip: V3;
      let kn: V3;
      let ft: V3;
      let toe: V3;
      if (fore) {
        const st = side * Math.sin(t * 1.3 + side) * 0.02 * w;
        hip = [0.17, -0.04, side * 0.105];
        kn = [lerp(0.1, 0.02, w), lerp(-0.09, -0.07, w), side * lerp(0.205, 0.185, w)];
        ft = [lerp(0.215, lerp(0.1, -0.14, k0), w) + st, lerp(-0.215, -0.11, w), side * lerp(0.19, lerp(0.27, 0.17, k0), w)];
        toe = [lerp(0.8, 0.3 - k0, w), 0, side * lerp(-0.25, 0.7 - k0 * 0.6, w)];
      } else {
        const e = k0;
        hip = [-0.38, -0.03, side * 0.075];
        const knS: V3 = [-0.06, -0.01, side * 0.285];
        const ftS: V3 = [-0.4, -0.15, side * 0.23];
        const kn1: V3 = [lerp(-0.1, -0.7, e), -0.03, side * lerp(0.315, 0.115, e)];
        const ft1: V3 = [lerp(-0.42, -1.06, e), -0.045, side * lerp(0.2, 0.09, e)];
        const m = (a: V3, b: V3): V3 => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
        kn = m(knS, kn1);
        ft = m(ftS, ft1);
        toe = m([0.95, -0.1, side * 0.35], [lerp(0.15, -1, e), 0, side * lerp(0.9, 0.16, e)]);
      }
      const P = F.pt(...ft, V());
      const K = F.pt(...kn, Y1);
      const T = F.dir(...toe, V()).normalize();
      if (w < 0.5) {
        const y = G.y(P.x, P.z) + L * 0.022;
        P.y = lerp(y, P.y, w * 2);
        if (!fore) K.y = Math.max(K.y, y + L * 0.05);
        T.y *= w * 2;
        T.normalize();
      }
      leg(this.bones, BN + k * LB, F.pt(...hip, V()), K, P, T, up, L);
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number, e: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => this.first(f));
    f.react = 2.5;
    f.mood = "dart";
    const a = f.p.x > e.x ? 1 : -1;
    const low = f.p.y < water.uSurfaceY.value - f.len * 2;
    s.mode = low ? 1 : 3;
    s.c = 0;
    s.wait = 0;
    s.tx = clamp(f.p.x + a * f.len * 7, this.world.min.x + f.len, this.world.max.x - f.len);
    s.tz = clamp(f.p.z - f.len * 2, this.world.min.z, this.world.max.z);
    s.ty = low ? water.uSurfaceY.value : ground(this.world).y(s.tx, s.tz);
    return f;
  }
}
reg("frog", Frog, "Northern leopard frog", "Lithobates pipiens", 9, [8, 27], "meat", "calm", 0.3, [0, 1], "Pond life");
