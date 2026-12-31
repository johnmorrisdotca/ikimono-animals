import * as THREE from "three";
import { type Fish, MAKERS, type Shoal, type World, registerSpecies, water } from "../engine/index.ts";
import { Bones, Frame, type Look, type RGB, Sculpted, Skin, clamp, curve, ground, lerp, mixc, rgb, ss } from "./shared/sculpt.ts";
import { LB, eye, leg } from "./freshwater.ts";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const A = V();
const B = V();
const C = V();
const UP = V(0, 1, 0);
const F = new Frame();
const TAU = Math.PI * 2;
type S = Record<string, number>;
/** Where bears like to stand in a habitat, for example below a waterfall. */
export const stands = new WeakMap<World, { x: number; z: number; yaw: number }[]>();

/** Bones along the back, nose first. */
const N = 20;
/** Bones along the back, nose first. */
const X0 = 0.5;
/** Bones along the back, nose first. */
const MID = 0.34;
const mid = curve([
  [0, 0.395],
  [0.1, 0.425],
  [0.18, 0.452],
  [0.27, 0.44],
  [0.4, 0.395],
  [0.6, 0.37],
  [0.84, 0.365],
  [1, 0.33],
]); // height of the spine over the ground
const H = curve([
  [0, 0.012],
  [0.012, 0.026],
  [0.05, 0.034],
  [0.1, 0.04],
  [0.135, 0.064],
  [0.19, 0.076],
  [0.26, 0.092],
  [0.33, 0.128],
  [0.41, 0.162],
  [0.5, 0.148],
  [0.64, 0.14],
  [0.8, 0.148],
  [0.91, 0.122],
  [0.975, 0.07],
  [1, 0.008],
]);
const W = curve([
  [0, 0.012],
  [0.012, 0.024],
  [0.05, 0.031],
  [0.1, 0.038],
  [0.135, 0.062],
  [0.19, 0.08],
  [0.26, 0.088],
  [0.33, 0.108],
  [0.41, 0.122],
  [0.5, 0.126],
  [0.64, 0.136],
  [0.8, 0.132],
  [0.91, 0.104],
  [0.975, 0.055],
  [1, 0.006],
]);
const SH = 6; // coats of fur

/** Coastal brown bear: stands in the river, watches the water, then plunges its head in or swipes with a paw. */
class Bear extends Sculpted {
  protected readonly nb = N + 4 * LB;
  protected override readonly moves = true;
  private pts = Array.from({ length: N }, () => V());
  private hip(k: number) {
    const side = k % 2 ? 1 : -1;
    const fore = k < 2;
    return { x: fore ? 0.115 : -0.335, y: fore ? 0.39 : 0.38, z: side * (fore ? 0.05 : 0.056), side, fore };
  }
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      p.push(V(X0 - u, mid(u), 0));
    }
    R.chain(0, p, UP);
    for (let k = 0; k < 4; k++) {
      const h = this.hip(k);
      leg(
        R,
        N + k * LB,
        V(h.x, h.y, h.z),
        V(h.x + (h.fore ? -0.012 : 0.035), 0.17, h.z * 1.35),
        V(h.x + (h.fore ? 0.01 : -0.02), 0.035, h.z * 1.35),
        V(1, 0, 0),
        UP,
        1,
      );
    }
    const Q = new Skin(R);
    const dark = rgb("#46382d");
    const brown = rgb("#7d6750");
    const gold = rgb("#b79e7c");
    const muzzle = rgb("#a08a6c");
    const nose: RGB = [0.012, 0.01, 0.01];
    const coat = (u: number, a: number): RGB => {
      const s = Math.sin(a);
      let c = mixc(dark, brown, ss(-0.7, 0.1, s));
      c = mixc(c, gold, ss(0.1, 1, s) * ss(0.1, 0.28, u) * ss(0.75, 0.4, u) * 0.75);
      return mixc(c, muzzle, ss(0.13, 0.06, u));
    };
    // fur is a few thin coats over the skin, each showing fewer hairs than the one below
    for (let e = 0; e <= SH; e++) {
      const far = e / SH;
      Q.grid(e ? 46 : 60, e ? 22 : 28, e ? 10 + e : 0, (u, v) => {
        const a = v * TAU;
        const s = Math.sin(a);
        const long = 0.004 + 0.018 * ss(0.12, 0.3, u) + (s < 0 ? 0.01 * ss(0.3, 0.5, u) : 0);
        const f = far * long;
        const h = H(u) * (s < 0 ? 0.97 : 1) + f;
        const w = W(u) + f;
        const cheek = Math.exp(-(((u - 0.205) / 0.045) ** 2)) * 0.012 * Math.max(0, 1 - Math.abs(s + 0.2));
        return { b: u * (N - 1) + far * long * 16, o: [0, s * h - f * 0.35, Math.cos(a) * (w + cheek)], c: coat(u, a), u, v };
      });
    }
    for (let k = 0; k < 4; k++) {
      const h = this.hip(k);
      const r = curve(
        h.fore
          ? [
              [0, 0.05],
              [0.2, 0.084],
              [0.42, 0.076],
              [0.62, 0.06],
              [0.84, 0.047],
              [0.92, 0.047],
              [1, 0.042],
            ]
          : [
              [0, 0.066],
              [0.2, 0.108],
              [0.42, 0.092],
              [0.62, 0.064],
              [0.84, 0.046],
              [0.92, 0.046],
              [1, 0.04],
            ],
      );
      for (let e = 0; e <= 4; e++) {
        const f = (e / 4) * 0.015;
        Q.grid(16, 14, e ? 10 + Math.round((e * SH) / 4) : 0, (u, v) => {
          const a = v * TAU;
          const q = (r(u) + f) * Math.sqrt(Math.min(1, u * 4 + 0.01)) * (u > 0.98 ? 0.6 : 1);
          return {
            b: N + k * LB + Math.min(LB - 1, u * (LB - 1) + f * 9),
            o: [0, Math.sin(a) * q, Math.cos(a) * q * lerp(0.55, 1, ss(0.1, 0.5, u))],
            c: mixc(mixc(brown, gold, 0.45 * ss(0.6, 0, u)), dark, ss(0.45, 0.95, u) * 0.7),
            u: 0.3 + u * 0.4,
            v,
          };
        });
      }
      const b = N + k * LB + LB - 1;
      const len = h.fore ? 0.058 : 0.066;
      Q.ball({ b, at: [len * 0.35, -0.012, 0], r: [len, 0.024, 0.044], part: 0, c: dark, seg: 12 });
      for (let t = 0; t < 5; t++) {
        const z = (t - 2) * 0.0165;
        const x = len * (1.18 - Math.abs(t - 2) * 0.06);
        Q.ball({ b, at: [x, -0.014, z], r: [0.02, 0.015, 0.0105], part: 0, c: dark, seg: 7 });
        Q.grid(5, 5, 2, (u, v) => {
          const q = v * TAU;
          const w = 0.0044 * (1 - u * 0.9);
          return {
            b,
            o: [
              x + 0.014 + u * (h.fore ? 0.04 : 0.024),
              -0.01 + Math.sin(q) * w + 0.01 * Math.sin(u * 2.4) - u * u * 0.024,
              z + Math.cos(q) * w,
            ],
            c: mixc(rgb("#4a3a2a"), rgb("#c8b48e"), u),
            u,
            v,
          };
        });
      }
    }
    for (const z of [1, -1]) {
      // small deep-set eyes, round ears, a wide wet nose
      Q.ball({
        b: 0.128 * (N - 1),
        at: [0, 0.036, z * 0.043],
        r: [0.0092, 0.0088, 0.007],
        part: 4,
        c: dark,
        axis: [-0.62, 0.1, z],
        seg: 10,
      });
      Q.ball({ b: 0.135 * (N - 1), at: [0.002, 0.049, z * 0.043], r: [0.013, 0.004, 0.01], part: 0, c: brown, seg: 8 });
      for (let e = 0; e <= 3; e++)
        Q.ball({
          b: 0.225 * (N - 1),
          at: [0, 0.083, z * 0.06],
          r: [0.013 + e * 0.0025, 0.029 + e * 0.003, 0.026 + e * 0.003],
          part: e ? 10 + e * 2 : 0,
          c: (d) => mixc(brown, dark, d[0] > 0.3 ? 0.7 : 0.15),
          seg: 10,
        });
      Q.ball({ b: 0.008 * (N - 1), at: [-0.006, 0.012, z * 0.011], r: [0.004, 0.005, 0.0045], part: 5, c: [0.002, 0.002, 0.002], seg: 6 });
    }
    Q.ball({ b: 0.012 * (N - 1), at: [0, 0.012, 0], r: [0.014, 0.017, 0.022], part: 3, c: nose, seg: 12 });
    Q.ball({ b: 0.985 * (N - 1), at: [0.01, 0.03, 0], r: [0.03, 0.03, 0.022], part: 0, c: dark, seg: 8 });
    return Q;
  }
  protected look(): Look {
    return {
      rough: 0.86,
      coat: 0,
      bump: 0.0016,
      back: 0.03,
      color: `{ vec3 c = vColor.rgb; float wet = smoothstep(uSurfaceY+.55, uSurfaceY-.1, vWP.y + n3(vWP*2.5)*.5); float lay = n3(vR*vec3(16.,40.,40.)); float lock = n3(vR*vec3(45.,130.,130.));
      if(part < .5 || part > 9.5){ float k = part > 9.5 ? (part-10.)/6. : 0.; if(part > 9.5){ vec2 q = vec2(vU.x*170. + lay*3., vU.y*150.), i = floor(q), f = fract(q)-.5; float hh = h31(vec3(i, 3.))*.75 + lock*.45; if(hh < k*1.02 || length(f)*2. > 1.25 - k*.55) discard; }
        c *= (.50 + 1.0*k)*(.65 + .55*lock + .25*lay); c = mix(c, c*vec3(1.35,1.32,1.22), k*k*smoothstep(.45,.8,lay)*.6); float m = smoothstep(.0045,.001,abs(vR.y - .378 - (.5-vR.x)*.10))*step(.41,vR.x); c = mix(c, vec3(.012), m*.9); h = lock*2. + k; diffuseColor.rgb = mix(c, c*.42, wet); }
      else if(part < 2.5) diffuseColor.rgb = c; else if(part < 3.5){ h = n3(vR*420.)*.8; } else if(part < 4.5) ${eye("vec3(.20,.09,.03)", "smoothstep(.55,.42,r)")} }`,
      finish: "if(part > 2.5 && part < 5.5) roughnessFactor = part > 3.5 ? .06 : .32;",
    };
  }

  private settle(f: Fish, i: number): S {
    const w = this.world;
    const own = stands.get(w)?.[i];
    const G = ground(w);
    const Y = water.uSurfaceY.value;
    const s: S = {
      sd: this.r(),
      x: 0,
      z: 0,
      yaw: 0,
      act: 0,
      t: 0,
      wait: 3 + this.r() * 6 + i * 4,
      dip: 0,
      look: 0,
      paw: 0,
      side: 0,
      swim: 0,
    };
    if (own) {
      s.x = own.x;
      s.z = own.z;
      s.yaw = own.yaw;
    } else {
      let best = 1e9;
      for (let k = 0; k < 40; k++) {
        const x = lerp(w.min.x, w.max.x, 0.15 + this.r() * 0.7);
        const z = lerp(w.min.z, w.max.z, this.r());
        const v =
          Math.abs(G.y(x, z) - (Y - f.len * 0.26)) +
          this.fish.reduce(
            (c, o) =>
              c +
              (o !== f && this.peek(o).x !== undefined ? Math.max(0, f.len * 1.1 - Math.hypot(this.peek(o).x - x, this.peek(o).z - z)) : 0),
            0,
          );
        if (v < best) {
          best = v;
          s.x = x;
          s.z = z;
        }
      }
      s.yaw = this.r() < 0.5 ? -0.35 : Math.PI + 0.35;
    }
    s.swim = G.y(s.x, s.z) < Y - f.len * 0.42 ? 1 : 0;
    return s;
  }
  private head(f: Fish, s: S, o: THREE.Vector3) {
    return o.set(f.p.x + Math.cos(s.yaw - s.look) * f.len * 0.44, water.uSurfaceY.value, f.p.z - Math.sin(s.yaw - s.look) * f.len * 0.44);
  }
  protected override walk(dt: number, others: Shoal[]) {
    const G = ground(this.world);
    const Y = water.uSurfaceY.value;
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => this.settle(f, i));
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      s.t += dt;
      s.wait -= dt;
      if (!s.act && s.wait < 0) {
        s.act = this.r() < 0.62 ? 1 : 2;
        s.t = 0;
        s.hit = 0;
        s.side = this.r() < 0.5 ? 0 : 1;
        s.aim = (this.r() - 0.5) * 0.7;
      } // 1 head in, 2 paw swipe
      const T = s.act === 1 ? 4.2 : 1.7;
      const k = s.act ? s.t / T : 0;
      const up = this.world.floor(s.x, s.z) > Y;
      const ease = (a: number, r: number) => 1 - Math.exp(-r * a);
      const dip = s.act === 1 ? ss(0, 0.16, k) * ss(1, 0.78, k) : 0;
      const idle = 0.3 + 0.1 * Math.sin(this.t * 0.37 + s.sd * 9);
      const low = up ? 0.62 : 1;
      s.dip += (lerp(idle, low, dip) - (f.react > 0 && s.act !== 1 ? idle : 0) - s.dip) * ease(dt, 7);
      s.look +=
        ((s.act ? s.aim : f.react > 0 ? (s.toward ?? 0) : 0.42 * Math.sin(this.t * 0.23 + s.sd * 20)) - s.look) * ease(dt, s.act ? 4 : 1.6);
      s.paw = s.act === 2 ? Math.sin(clamp(k, 0, 1) * Math.PI) : s.paw * (1 - ease(dt, 6));
      s.shake = s.act === 1 && k > 0.3 && k < 0.72 ? 1 : 0;
      if (s.act && !s.hit && k > (s.act === 1 ? 0.13 : 0.55)) {
        s.hit = 1;
        const at = this.head(f, s, C);
        if (!up) {
          this.onSplash?.(at, s.act === 1 ? 2.2 : 2.6);
          for (const o of others) if (o !== this && o.s.cm < 100) o.startle(at, f.len * 0.5);
        }
      }
      if (s.act && s.t > T) {
        if (s.act === 1 && !up) this.onSplash?.(this.head(f, s, C), 1.2);
        s.act = 0;
        s.wait = 6 + this.r() * 12;
      }
      f.yaw = s.yaw;
      f.pitch = 0;
      const g = s.swim ? Y - f.len * 0.42 : G.y(s.x, s.z);
      f.p.set(s.x, g + f.len * MID + (s.swim ? Math.sin(this.t * 1.3) * 0.04 * f.len : 0), s.z);
      f.v.set(0, 0, 0);
      this.place(i, f, 0);
    });
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => this.settle(f, i));
    const L = f.len;
    const t = this.t;
    const G = ground(this.world);
    const breath = Math.sin(t * 1.5 + s.sd * 9) * 0.003;
    const sway = Math.sin(t * 0.55 + s.sd * 12) * 0.006;
    F.at(f, 0, -s.dip * 0.06 + 0.02);
    // the neck bends from the shoulders; the head follows
    const a = s.dip * 1.12 - 0.3;
    const y0 = s.look + s.shake! * Math.sin(t * 15) * 0.16;
    let x = X0 - 0.38;
    let y = mid(0.38) - MID;
    let z = sway;
    const n0 = Math.round(0.38 * (N - 1));
    for (let k = N - 1; k >= n0; k--) {
      const u = k / (N - 1);
      F.pt(X0 - u, mid(u) - MID + breath * ss(0.95, 0.6, u) - 0.02 * s.paw * ss(0.8, 0.4, u), sway * ss(1, 0.5, u), this.pts[k]);
    }
    x = X0 - n0 / (N - 1);
    y = mid(n0 / (N - 1)) - MID + breath - 0.02 * s.paw;
    z = sway;
    for (let k = n0 - 1; k >= 0; k--) {
      const u = k / (N - 1);
      const u1 = (k + 1) / (N - 1);
      const sl = Math.atan2(mid(u) - mid(u1), 1 / (N - 1));
      const bend = ss(0.4, 0.2, u);
      const an = sl - a * bend - 0.25 * s.dip * ss(0.22, 0.1, u);
      const yw = y0 * ss(0.4, 0.14, u) * 1.15;
      const d = Math.hypot(1 / (N - 1), mid(u) - mid(u1));
      x += Math.cos(an) * Math.cos(yw) * d;
      y += Math.sin(an) * d;
      z += Math.cos(an) * Math.sin(yw) * d;
      F.pt(x, y, z, this.pts[k]);
    }
    this.bones.chain(0, this.pts, UP, L);
    for (let k = 0; k < 4; k++) {
      const h = this.hip(k);
      const pw = k === s.side && h.fore ? s.paw : 0;
      const sw = s.swim ? Math.sin(t * 3 + (k === 1 || k === 2 ? Math.PI : 0)) : 0;
      const hp = F.pt(h.x, h.y - MID, h.z + sway, A).clone();
      const ft = F.pt(
        h.x + (h.fore ? 0.015 : -0.03) + (k % 3 ? 0.035 : -0.025) + pw * 0.26 + sw * 0.1,
        -MID + 0.035 + pw * 0.17,
        h.z * 1.4 + pw * 0.05,
        B,
      ).clone();
      if (!s.swim && !pw) ft.y = clamp(G.y(ft.x, ft.z) + L * 0.034, ft.y - L * 0.05, ft.y + L * 0.1);
      const kn = F.pt(h.x + (h.fore ? -0.022 : 0.05) + pw * 0.1, h.y - MID - 0.19 + pw * 0.05, h.z * 1.4, C).clone();
      leg(this.bones, N + k * LB, hp, kn, ft, F.dir(1, -pw * 0.5, 0).normalize(), F.dir(0, 1, 0), L);
    }
    this.flag(i, 0, 0, s.sd, 0);
  }
  /** Lifts its head, looks at you and slaps the water. */
  override poke(i: number, e: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => this.settle(f, i));
    f.react = 3.2;
    f.mood = "look";
    const d = Math.atan2(-(e.z - f.p.z), e.x - f.p.x) - s.yaw;
    s.toward = clamp(-Math.atan2(Math.sin(d), Math.cos(d)), -0.9, 0.9);
    s.act = 2;
    s.aim = s.toward;
    s.t = 0;
    s.hit = 0;
    s.side = s.toward > 0 ? 1 : 0;
    return f;
  }
}
MAKERS.brownbear = Bear as unknown as typeof Shoal;
registerSpecies({
  id: "brownbear",
  name: "Brown bear",
  latin: "Ursus arctos",
  group: "Pond and river",
  shape: "body",
  cm: 215,
  water: "fresh",
  temp: [2, 20],
  diet: "both",
  temper: "predator",
  speed: 0.1,
  zone: [0.6, 1],
  most: 3,
});
