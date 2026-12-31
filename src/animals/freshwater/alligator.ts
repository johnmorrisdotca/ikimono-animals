// The American alligator.
import * as THREE from "three";
import { type Fish, water } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, mixc, rgb, Sculpted, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { A, eye, F, LB, leg, limb, reg, TAU, UP, V, wrap, X, Y1 } from "./walker.ts";

// ---------- American alligator ----------
const TN = 34;
const TJ = TN;
const TG = 0.15;
const tH = curve([
  [0, 0.009],
  [0.01, 0.015],
  [0.05, 0.0165],
  [0.085, 0.0195],
  [0.112, 0.0265],
  [0.135, 0.032],
  [0.16, 0.032],
  [0.21, 0.036],
  [0.28, 0.052],
  [0.38, 0.059],
  [0.48, 0.05],
  [0.55, 0.037],
  [0.65, 0.028],
  [0.8, 0.018],
  [0.93, 0.01],
  [1, 0.003],
]);
const tW = curve([
  [0, 0.022],
  [0.01, 0.035],
  [0.04, 0.0415],
  [0.085, 0.043],
  [0.115, 0.048],
  [0.145, 0.055],
  [0.17, 0.053],
  [0.21, 0.042],
  [0.28, 0.066],
  [0.38, 0.078],
  [0.48, 0.062],
  [0.55, 0.04],
  [0.65, 0.026],
  [0.8, 0.013],
  [0.93, 0.006],
  [1, 0.002],
]);
export class Alligator extends Sculpted {
  protected readonly nb = TN + 1 + 4 * LB;
  protected override readonly moves = true;
  private pts = Array.from({ length: TN }, () => V());
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  private legs(k: number): { hip: V3; side: number; fore: boolean } {
    const side = k % 2 ? 1 : -1;
    const fore = k < 2;
    return { hip: [fore ? 0.5 - 0.265 : 0.5 - 0.49, -0.02, side * (fore ? 0.036 : 0.03)], side, fore };
  }
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < TN; i++) p.push(V(0.5 - i / (TN - 1), 0, 0));
    R.chain(0, p, UP);
    const hj = Math.round(TG * (TN - 1));
    const hinge = hj / (TN - 1);
    R.set(TJ, R.pos(hj), R.rot(0), 1);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      leg(
        R,
        TN + 1 + k * LB,
        V(...hip),
        V(hip[0] + (fore ? -0.02 : 0.02), -0.03, side * 0.092),
        V(hip[0], -0.075, side * 0.11),
        V(0.8, 0, side * 0.6).normalize(),
        UP,
        1,
      );
    }
    const S = new Skin(R);
    const dk = rgb("#2c2f22");
    const md = rgb("#4b4a33");
    const cr = rgb("#cfc49a");
    const mouth = rgb("#c79a86");
    const tooth = rgb("#efe8d2");
    const lip = -0.3;
    // keeled plates in rows down the back
    const keel = (t: number, a: number) => {
      if (t < 0.215 || t > 0.6) return 0;
      const row = 7;
      const k = (a - Math.PI / 2) / 0.3;
      const d = Math.abs(k - Math.round(k));
      if (Math.abs(Math.round(k)) > row >> 1) return 0;
      const c = (t * 58) % 1;
      return Math.max(0, 1 - d * 2.6) * Math.sin(c * Math.PI) ** 0.7 * (1 - c * 0.3) * ss(0.215, 0.25, t) * 0.0095;
    };
    S.tube({
      b0: 0,
      b1: TN - 1,
      rings: 260,
      sides: 72,
      part: 0,
      round: 0.006,
      r: (t, a) => {
        const s = Math.sin(a);
        const m = ss(hinge + 0.004, hinge - 0.012, t);
        const sn = ss(0.1, 0.0, t);
        const brow = Math.exp(-(((t - 0.122) / 0.012) ** 2)) * Math.exp(-(((Math.abs(a - Math.PI / 2) - 0.72) / 0.26) ** 2)) * 0.0115;
        const nose = Math.exp(-(((t - 0.012) / 0.009) ** 2)) * Math.exp(-(((a - Math.PI / 2) / 0.55) ** 2)) * 0.0065;
        const wav = 0.0022 * Math.sin(t * 105) * ss(0.12, 0.09, t) * (Math.abs(s) < 0.5 ? 1 : 0);
        const k = keel(t, a);
        return [
          (s < 0 ? lerp(tH(t) * 0.92, tH(t) * Math.abs(lip) + 0.001, m) : tH(t) * (1 - 0.12 * sn)) + brow + nose + k,
          tW(t) + wav + k * 0.6 + brow * 0.3,
        ];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const m = ss(hinge + 0.002, hinge - 0.01, t);
        return s < -0.35 && m > 0.5 ? mouth : mixc(mixc(cr, md, ss(-0.72, -0.3, s)), dk, ss(-0.15, 0.5, s));
      },
    });
    S.grid(50, 40, 1, (u, v) => {
      const a = v * TAU;
      const t = lerp(hinge + 0.012, 0.004, u);
      const s = Math.sin(a);
      const k = u > 0.94 ? Math.sqrt(1 - ((u - 0.94) / 0.06) ** 2 * 0.97) : 1;
      const w = tW(t) * 0.9 * k;
      return {
        b: TJ,
        o: [
          t - hinge,
          tH(t) * lip - 0.001 + (s < 0 ? s * lerp(0.0125, 0.02, 1 - u) * k * 1.15 : s * 0.0015),
          Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * w,
        ],
        c: s > 0.1 ? mouth : mixc(cr, md, ss(-0.6, 0.1, s) * 0.75),
        u,
        v,
      };
    });
    const tth = (b: number, at: V3, len: number, up: number, r: number) =>
      S.grid(4, 6, 3, (u, v) => {
        const a = v * TAU;
        const q = r * (1 - u);
        return { b, o: [at[0] + Math.cos(a) * q, at[1] + up * len * u, at[2] + Math.sin(a) * q], c: mixc(tooth, md, 0.35 * (1 - u)), u, v };
      });
    for (let i = 0; i < 17; i++) {
      const t = 0.008 + (i / 16) * 0.108;
      const big = i === 3 || i === 9 ? 1.6 : i % 2 ? 1 : 0.75;
      for (const z of [1, -1]) {
        tth(t * (TN - 1), [0, tH(t) * lip + 0.0015, z * tW(t) * 0.955], 0.0092 * big, -1, 0.0019 * Math.sqrt(big));
        tth(TJ, [t + 0.0035 - hinge, tH(t) * lip - 0.001, z * tW(t) * 0.8], 0.0082 * big, 1, 0.0017);
      }
    }
    for (const z of [1, -1]) {
      S.ball({
        b: 0.122 * (TN - 1),
        at: [0, 0.0345, z * 0.0225],
        r: [0.0098, 0.0088, 0.0085],
        part: 4,
        c: dk,
        axis: [-0.25, 0.28, z],
        seg: 14,
      });
      S.ball({ b: 0.122 * (TN - 1), at: [0.001, 0.0395, z * 0.0205], r: [0.0122, 0.0062, 0.0098], part: 0, c: dk, seg: 10 });
    }
    // crest of tail plates: two low rows that join into one
    for (const z of [1, -1])
      S.grid(150, 3, 2, (u, v) => {
        const t = lerp(0.52, 0.985, u);
        const saw = (t * 58) % 1;
        const j = ss(0.74, 0.7, t);
        const h = 0.021 * ss(0, 0.25, u) * (1 - 0.45 * u) * (0.35 + 0.65 * (1 - Math.abs(saw * 1.25 - 0.55) * 0.9) ** 2);
        return {
          b: t * (TN - 1),
          o: [v * 0.01, tH(t) * (0.9 - 0.1 * j) + v * h, z * tW(t) * 0.5 * j * (1 + 0.3 * v) + z * 0.0008 * (1 - v)],
          c: mixc(dk, md, v * 0.5),
          u,
          v,
        };
      });
    for (let k = 0; k < 4; k++) {
      const { side, fore } = this.legs(k);
      limb(
        S,
        TN + 1 + k * LB,
        curve(
          fore
            ? [
                [0, 0.017],
                [0.3, 0.0155],
                [0.6, 0.0115],
                [0.85, 0.01],
                [1, 0.011],
              ]
            : [
                [0, 0.025],
                [0.3, 0.021],
                [0.6, 0.014],
                [0.85, 0.012],
                [1, 0.013],
              ],
        ),
        (_u, a) => mixc(md, dk, ss(-0.2, 0.6, Math.sin(a))),
        0,
        { n: fore ? 5 : 4, len: fore ? 0.04 : 0.056, r: 0.0048, fan: 1.35, web: fore ? 0.45 : 0.8, claw: rgb("#171510") },
        side,
      );
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.62,
      coat: 0.1,
      bump: 0.001,
      back: 0.09,
      color: `{ vec3 q = vR; float f = n3(q*260.); if(part < 2.5 || part > 6.5){ bool gum = part < 1.5 && vColor.r > vColor.g*1.18; vec3 c = vColor.rgb*(.7+.5*f); if(!gum){ float head = step(.33, q.x); vec2 g = part > .5 && part < 1.5 ? vec2(vU.x*22., vU.y*20.) : vec2((.5-q.x)*58., vU.y*46.); g.x += head*0.; vec2 e = abs(fract(g)-.5); vec2 fw = fwidth(g); float vis = smoothstep(.45,.12,max(fw.x,fw.y)); float seam = smoothstep(.36,.50,max(e.x,e.y))*vis; float bony = head > .5 ? cell(q*95.)*1.1 : 0.; h = (head > .5 ? bony*.5+f*.3 : (1.-seam)*.42 + f*.2)*(.25+.75*vis); c *= mix(1., head > .5 ? .75+.35*bony : .52, head > .5 ? 1. : seam); float alg = smoothstep(.55,.75,n3(q*13.+vS.z*9.))*smoothstep(-.01,.03,q.y); c = mix(c, c*vec3(.85,1.15,.6)+vec3(.008,.016,.0), alg*.6); float bar = smoothstep(.55,.9,sin(q.x*50.+n3(q*9.)*4.))*smoothstep(.035,-.01,q.y)*step(.0,.5-q.x-.22); c = mix(c, vec3(.52,.47,.30)*(.7+.4*f), bar*.35); } else { c *= .8+.3*f; h = f*.4; } diffuseColor.rgb = c; } else if(part > 3.5) ${eye("vec3(.62,.60,.22)", "slit(vU.yx, .16, .72)")} }`,
      finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .05;`,
    };
  }
  protected override walk(dt: number) {
    const w = this.world;
    const Y = water.uSurfaceY.value;
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => {
        f.p.set(lerp(w.min.x, w.max.x, 0.3 + this.r() * 0.4), Y, lerp(w.min.z, w.max.z, 0.3 + this.r() * 0.4));
        f.yaw = this.r() < 0.5 ? 0.25 : 2.9;
        return {
          sd: this.r(),
          sp: 0,
          turn: 0,
          rest: 5 + this.r() * 10,
          ph: this.r() * 9,
          sink: 0,
          dive: 0,
          hang: 1,
          tx: f.p.x,
          tz: f.p.z,
          snap: 0,
        };
      });
      const L = f.len;
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      f.scare = Math.max(0, f.scare - dt);
      s.rest -= dt;
      s.snap = Math.max(0, s.snap - dt);
      const dx = s.tx - f.p.x;
      const dz = s.tz - f.p.z;
      const d = Math.hypot(dx, dz);
      if (d < L * 0.5 && s.rest < 0) {
        s.rest = 12 + this.r() * 25;
        s.dive = this.r() < 0.35 ? 1 : 0;
        const right = f.p.x > 0;
        s.tx = lerp(w.min.x, w.max.x, right ? 0.15 + this.r() * 0.2 : 0.65 + this.r() * 0.2);
        s.tz = lerp(w.min.z, w.max.z, 0.2 + this.r() * 0.6);
      }
      const go = s.rest > 0 ? 0 : 1;
      const dy = wrap(Math.atan2(-dz, dx) - f.yaw);
      s.sp += (go * L * 0.11 * clamp(1.2 - Math.abs(dy) * 0.5, 0.3, 1) - s.sp) * dt * 0.6;
      if (s.snap > 1.1) s.sp = Math.max(s.sp, L * 0.5);
      s.turn += (go * clamp(dy, -1, 1) * 0.28 - s.turn) * dt;
      f.yaw = wrap(f.yaw + s.turn * dt);
      s.sink += (go * s.dive - s.sink) * dt * 0.3;
      s.hang += (1 - go - s.hang) * dt * 0.35;
      s.ph += dt * (0.5 + (s.sp / L) * 11);
      f.p.x += Math.cos(f.yaw) * s.sp * dt;
      f.p.z -= Math.sin(f.yaw) * s.sp * dt;
      f.p.x = clamp(f.p.x, w.min.x + L * 0.4, w.max.x - L * 0.4);
      f.p.z = clamp(f.p.z, w.min.z + L * 0.15, w.max.z - L * 0.2);
      const deep = Math.min(L * 0.34, (Y - w.floor(f.p.x, f.p.z)) * 0.5);
      f.p.y = Y - L * 0.036 - s.sink * deep + Math.sin(this.t * 0.6 + s.sd * 9) * L * 0.002;
      f.pitch = 0;
      f.v.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(s.sp);
      this.place(i, f, 0);
    });
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({}));
    const L = f.len;
    const t = this.t;
    const hang = s.hang ?? 1;
    const sw = clamp(s.sp / L / 0.11, 0, 1.4);
    const Y0 = ground(this.world).y(f.p.x, f.p.z);
    F.at(f, s.turn * -0.15, 0.02);
    let y = 0;
    let x = 0.5;
    const st = 1 / (TN - 1);
    for (let k = 0; k < TN; k++) {
      const u = k * st;
      const dn = hang * 0.62 * ss(0.17, 0.5, u) * (1 - 0.3 * ss(0.6, 1, u));
      const z =
        (0.02 + 0.13 * u) * u * Math.sin(u * 6.2 - s.ph) * (0.1 + 0.9 * sw) -
        s.turn * 0.9 * Math.max(0, u - 0.2) ** 2 +
        0.04 * hang * ss(0.5, 1, u) * Math.sin(t * 0.17 + s.sd * 9);
      F.pt(x, y, z, this.pts[k]);
      if (this.pts[k].y < Y0 + L * 0.05) this.pts[k].y = Y0 + L * 0.05;
      x -= st * Math.cos(dn);
      y -= st * Math.sin(dn);
    }
    const sn = s.snap ?? 0;
    const jaw = sn > 0 ? 0.62 * Math.abs(Math.sin(clamp((1.6 - sn) / 0.75, 0, 2) * Math.PI)) ** 0.6 : 0.012;
    if (sn > 0) for (let k = 0; k < 7; k++) this.pts[k].y += jaw * L * 0.1 * (1 - k / 7) * 0.7;
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, A), L);
    const hj = Math.round(TG * (TN - 1));
    this.bones.rot(hj, this.q).multiply(this.q2.setFromAxisAngle(X.set(0, 0, 1), jaw));
    this.bones.set(TJ, this.bones.pos(hj, Y1), this.q, L);
    for (let k = 0; k < 4; k++) {
      const { hip, side, fore } = this.legs(k);
      const j = Math.round((0.5 - hip[0]) * (TN - 1));
      const T = this.bones.rot(j, new THREE.Quaternion());
      const P0 = this.pts[j];
      const loc = (x: number, y: number, z: number, o = V()) => o.set(-x, y, -z).multiplyScalar(L).applyQuaternion(T).add(P0);
      const pd = Math.sin(t * 0.8 + k * 2.1 + s.sd * 9) * 0.012; // in the bone's own frame forward is -x and right is -z
      const tuck = clamp(sw, 0, 1);
      const h = loc(0, hip[1], hip[2]);
      const kn = loc(lerp(fore ? -0.018 : 0.012, -0.05, tuck), lerp(-0.045, -0.03, tuck), side * lerp(0.088, 0.062, tuck));
      const ft = loc(lerp(0.004, -0.105, tuck) + pd, lerp(-0.09, -0.036, tuck) + pd * 0.5, side * lerp(0.105, 0.06, tuck));
      leg(
        this.bones,
        TN + 1 + k * LB,
        h,
        kn,
        ft,
        X.copy(ft)
          .sub(kn)
          .normalize()
          .add(F.dir(0.55 * (1 - tuck), -0.1, side * 0.3, Y1))
          .normalize()
          .clone(),
        A,
        L,
      );
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) {
    const f = this.fish[i];
    const s = this.st(f, () => ({}));
    f.react = 2.6;
    f.mood = "charge";
    s.snap = 1.6;
    s.dive = 0;
    return f;
  }
  override startle() {
    /* nothing scares it */
  }
}
reg("alligator", Alligator, "American alligator", "Alligator mississippiensis", 170, [18, 33], "meat", "predator", 0.1, [0.6, 1]);
