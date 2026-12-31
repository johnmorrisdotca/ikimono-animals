// The green moray.
import * as THREE from "three";
import { type Fish, MAKERS, NOISE, patch, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, clamp, curve, front, lerp, type Look, mixc, rgb, Sculpted, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { eye, UP, V, X, Y1 } from "./parts.ts";

// ---------- Green moray ----------
// The chain starts at the snout and runs back, so +x points to the tail.
const MN = 44;
const JAW = MN;
const GAPE = 0.095;
// share of the length that is mouth
const mH = curve([
  [0, 0.01],
  [0.012, 0.019],
  [0.045, 0.027],
  [0.085, 0.037],
  [0.12, 0.05],
  [0.17, 0.058],
  [0.25, 0.054],
  [0.45, 0.047],
  [0.7, 0.034],
  [0.9, 0.017],
  [1, 0.003],
]);
const mW = curve([
  [0, 0.008],
  [0.012, 0.014],
  [0.045, 0.019],
  [0.085, 0.027],
  [0.13, 0.034],
  [0.18, 0.035],
  [0.3, 0.032],
  [0.6, 0.025],
  [0.9, 0.01],
  [1, 0.002],
]);
class Moray extends Sculpted {
  protected readonly nb = MN + 1;
  protected override readonly moves = true;
  private pts = Array.from({ length: MN }, () => V());
  private holes?: THREE.InstancedMesh;
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  protected skin() {
    const R = new Bones(this.nb);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < MN; i++) p.push(V(0.5 - i / (MN - 1), 0, 0));
    R.chain(0, p, UP);
    const hb = GAPE * (MN - 1);
    R.set(JAW, R.pos(Math.round(hb)), R.rot(0), 1);
    const hinge = Math.round(hb) / (MN - 1);
    const S = new Skin(R);
    const g = rgb("#98a336");
    const d = rgb("#64722a");
    const y = rgb("#bdbb58");
    const mouth = rgb("#c9a08a");
    const lip = (t: number) => -0.1 * mH(t) - 0.004 * ss(0, 0.06, t); // height of the mouth line
    S.tube({
      b0: 0,
      b1: MN - 1,
      rings: 170,
      sides: 40,
      part: 0,
      pow: 0.92,
      r: (t, a) => {
        const s = Math.sin(a);
        const m = ss(hinge + 0.004, hinge - 0.018, t);
        return [s < 0 ? lerp(mH(t), Math.max(0.002, -lip(t) + 0.002), m) : mH(t), mW(t)];
      },
      c: (t, a) => {
        const s = Math.sin(a);
        const m = ss(hinge + 0.002, hinge - 0.012, t);
        return s < -0.25 && m > 0.5 ? mouth : mixc(mixc(g, d, ss(0, 1, s) * 0.6), y, ss(0, -0.9, s) * 0.6);
      },
    });
    // lower jaw, hinged behind the eye
    S.grid(34, 30, 1, (u, v) => {
      const a = v * 6.2832;
      const t = lerp(hinge + 0.014, 0.004, u);
      const s = Math.sin(a);
      const k = u > 0.9 ? Math.sqrt(1 - ((u - 0.9) / 0.1) ** 2 * 0.96) : u < 0.12 ? ss(-0.03, 0.12, u) : 1;
      const w = mW(t) * 0.94 * k;
      const low = (mH(t) * 0.74 + lip(t) * 0.2) * k;
      return {
        b: JAW,
        o: [t - hinge, lip(t) - 0.002 + (s < 0 ? s * low : s * 0.0035), Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.9 * w],
        c: s > 0.15 ? mouth : mixc(g, y, 0.55),
        u,
        v,
      };
    });
    // back fin from head to tail tip, joining the lower fin
    for (const [t0, up, h] of [
      [0.13, 1, 0.036],
      [0.46, -1, 0.02],
    ] as const)
      S.grid(110, 5, 2, (u, v) => {
        const t = lerp(t0, 1, u);
        const k = Math.min(1, u * 6) * (1 - 0.35 * u);
        return { b: t * (MN - 1), o: [v * 0.012, up * (mH(t) * 0.92 + v * h * k), 0], c: mixc(d, g, v), u: t, v };
      });
    const tooth = (b: number, at: V3, len: number, up: number) =>
      S.grid(3, 5, 3, (u, v) => {
        const a = v * 6.2832;
        const r = 0.0017 * (1 - u);
        return { b, o: [at[0] + Math.cos(a) * r + u * len * 0.35, at[1] + up * len * u, at[2] + Math.sin(a) * r], c: rgb("#f2efe0"), u, v };
      });
    for (let i = 0; i < 9; i++) {
      const t = 0.008 + i * 0.0082;
      for (const z of [1, -1]) {
        tooth(t * (MN - 1), [0, lip(t), z * mW(t) * 0.8], 0.0085 + (i < 3 ? 0.004 : 0), -1);
        tooth(JAW, [t + 0.003 - hinge, lip(t), z * mW(t) * 0.76], 0.008 + (i < 3 ? 0.003 : 0), 1);
      }
    }
    for (const z of [1, -1]) {
      S.ball({ b: 0.052 * (MN - 1), at: [0, 0.012, z * 0.0165], r: [0.0098, 0.0094, 0.0068], part: 4, c: d, axis: [0, 0.15, z], seg: 12 });
      S.grid(6, 8, 0, (u, v) => {
        const a = v * 6.2832;
        const r = 0.0032 * (1 - u * 0.35);
        return {
          b: 0.006 * (MN - 1),
          o: [-u * 0.013, 0.008 + Math.sin(a) * r + u * 0.005, z * (0.009 + u * 0.003) + Math.cos(a) * r],
          c: y,
          u: 0.02,
          v,
        };
      });
      S.ball({
        b: 0.15 * (MN - 1),
        at: [0, -0.008, z * 0.0325],
        r: [0.0075, 0.0058, 0.0028],
        part: 5,
        c: rgb("#1a1c0a"),
        axis: [0, 0, z],
        seg: 8,
      });
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.42,
      coat: 0.35,
      bump: 0.0018,
      back: 0.12,
      move: `if(part > 1.5 && part < 2.5) o.z += aU.y*.008*sin(aU.x*55. - uTime*3.5 + vS.z*9.);`,
      color: `{ vec3 q = vR; float f = n3(q*170.), b = n3(q*vec3(34.,46.,46.)+vS.z*9.); if(part < 2.5){ bool gum = vColor.r > vColor.g*1.15; vec3 c = vColor.rgb; if(!gum){ c *= (.62+.5*f)*(.72+.55*b); c = mix(c, c*vec3(.42,.46,.36), smoothstep(.55,.72,n3(q*78.+3.))*.6); h = f*.35 + b*.4; } else { c *= .5+.5*f; h = f*.6; } diffuseColor.rgb = c; }
      else if(part > 3.5 && part < 4.5) ${eye("vec3(.80,.76,.42)", 0.34)} }`,
      finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .06;`,
    };
  }
  override async load() {
    await super.load();
    const m = patch(
      new THREE.MeshStandardMaterial({
        color: "#04060a",
        roughness: 1,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        envMapIntensity: 0,
      }),
      {
        key: "den",
        vertexHead: "varying vec3 vOP;",
        vertex: "vOP = position;",
        fragmentHead: `varying vec3 vOP; ${NOISE}`,
        alpha: `{ float r = length(vOP.xy); float a = atan(vOP.y,vOP.x); r += (n3(vec3(cos(a)*2.,sin(a)*2.,3.))-.5)*.5; diffuseColor.a = smoothstep(.95,.50,r)*.93; }`,
      },
    );
    this.holes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 12).scale(1, 1, 0.3), m, this.cap);
    this.holes.frustumCulled = false;
    this.holes.count = 0;
    this.holes.renderOrder = 1;
    this.mesh.add(this.holes);
    return this;
  }
  /** A hollow in the rock that faces the viewer. */
  private den(f: Fish, s: Record<string, number>) {
    const w = this.world;
    const Fz = front(w);
    const L = f.len;
    const H = w.max.y - w.min.y;
    let best = -1e9;
    s.den = 0;
    if (!w.rocks?.length) return;
    for (let i = 0; i < 420; i++) {
      const x = lerp(w.min.x, w.max.x, 0.08 + this.r() * 0.84);
      const y = w.min.y + H * (0.03 + this.r() * 0.42);
      const z = Fz.y(x, y);
      if (z < w.min.z * 0.75 || z > w.max.z + 1.5 || y < w.floor(x, z) + L * 0.1) continue;
      const e = L * 0.1;
      const n = Math.min(Fz.y(x - e, y), Fz.y(x + e, y), Fz.y(x, y + e), Fz.y(x, y - e));
      if (n < -20 || z - n > L * 0.5) continue;
      const hollow = (Fz.y(x - e, y) + Fz.y(x + e, y) + Fz.y(x, y + e) + Fz.y(x, y - e)) / 4 - z;
      let v = clamp(hollow / L, -0.1, 0.12) * 14 + ((z - w.min.z) / (w.max.z - w.min.z)) * 1.6;
      for (const o of this.fish) {
        const t = o === f ? null : this.peek(o);
        if (t?.den) v -= Math.max(0, 1 - Math.hypot(t.x - x, t.y - y) / (L * 1.2)) * 6;
      }
      if (v > best) {
        best = v;
        s.den = 1;
        s.x = x;
        s.y = y;
        s.z = z;
        const g = L * 0.12;
        X.set(Fz.y(x - g, y) - Fz.y(x + g, y), Fz.y(x, y - g) - Fz.y(x, y + g), 2 * g).normalize();
        X.z = Math.max(X.z, 0.75);
        X.y = clamp(X.y, -0.2, 0.45);
        X.normalize();
        s.nx = X.x;
        s.ny = X.y;
        s.nz = X.z;
      }
    }
  }
  protected override walk(dt: number, others: Shoal[]) {
    const roam: Fish[] = [];
    const M = new THREE.Matrix4();
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => {
        const s: Record<string, number> = { sd: this.r(), out: 0.5, gape: 0, tail: 0 };
        this.den(f, s);
        return s;
      });
      if (!s.den) {
        roam.push(f);
        return;
      }
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      f.scare = Math.max(0, f.scare - dt);
      const calm = 0.3 + 0.13 * Math.sin(this.t * 0.13 + s.sd * 20) + 0.03 * Math.sin(this.t * 0.47 + s.sd * 9);
      const want = f.react > 0 ? 0.015 : calm;
      s.out += (want - s.out) * Math.min(1, dt * (f.react > 0 ? 9 : 0.55));
      f.p.set(s.x + s.nx * s.out * f.len * 0.7, s.y + s.ny * s.out * f.len * 0.7, s.z + s.nz * s.out * f.len * 0.7);
      this.place(i, f, 0);
      if (this.holes) {
        this.q.setFromUnitVectors(X.set(0, 0, 1), Y1.set(s.nx, s.ny, s.nz));
        this.holes.setMatrixAt(
          i,
          M.compose(
            X.set(s.x, s.y, s.z).addScaledVector(Y1, -f.len * 0.01),
            this.q,
            new THREE.Vector3(1, 1, 1).multiplyScalar(f.len * 0.105),
          ),
        );
      }
    });
    if (roam.length) Object.getPrototypeOf(Sculpted.prototype).update.call(this, dt, others); // no rocks here: swim like any other fish
    if (this.holes) {
      this.holes.count = roam.length ? 0 : this.fish.length;
      this.holes.instanceMatrix.needsUpdate = true;
    }
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ sd: 0, den: 0 }));
    const L = f.len;
    const t = this.t;
    const st = L / (MN - 1);
    const P = this.pts;
    let sc: number | ((k: number) => number) = L;
    if (s.den) {
      // built from the den outwards: straight out, then a lazy S towards the open water
      const n = X.set(s.nx, s.ny, s.nz).clone();
      const side = V().crossVectors(UP, n).normalize();
      const up = V().crossVectors(n, side);
      const out = s.out;
      const vis = Math.round((out + 0.16) * (MN - 1));
      const look = Math.sin(t * 0.19 + s.sd * 11) * 0.9 + Math.sin(t * 0.07 + s.sd * 5) * 0.6;
      const lift = 0.35 + 0.3 * Math.sin(t * 0.15 + s.sd * 17);
      const p = V(s.x, s.y, s.z).addScaledVector(n, -0.16 * L);
      const d = V();
      let a = 0;
      let b = 0;
      for (let k = vis; k >= 0; k--) {
        const u = clamp(((vis - k) * st) / L - 0.16, 0, 1) / Math.max(0.08, out);
        P[Math.min(k, MN - 1)].copy(p);
        if (u > 0) {
          a += look * 0.115 * Math.cos(u * 2.6) + 0.012 * Math.sin(t * 0.9 - u * 3 + s.sd * 9);
          b += 0.06 * lift * Math.cos(u * 2.9) + 0.008 * Math.sin(t * 0.7 + u * 2);
        }
        d.copy(n)
          .multiplyScalar(Math.cos(a) * Math.cos(b))
          .addScaledVector(side, Math.sin(a) * Math.cos(b))
          .addScaledVector(up, Math.sin(b));
        p.addScaledVector(d, st);
      }
      for (let k = vis + 1; k < MN; k++) P[k].set(s.x, s.y, s.z).addScaledVector(n, -(0.16 + (k - vis) * 0.0005) * L);
      sc = (k) => (k > vis - 1 ? 0.002 : L);
      f.yaw = Math.atan2(-(P[0].z - P[3].z), P[0].x - P[3].x);
      f.pitch = 0;
    } else {
      s.tail = (s.tail ?? 0) + this.dt * (2.2 + (f.v.length() / L) * 7);
      const c = Math.cos(f.yaw);
      const q = -Math.sin(f.yaw);
      for (let k = 0; k < MN; k++) {
        const u = k / (MN - 1);
        const w = (0.018 + 0.075 * u) * Math.sin(u * 9 - s.tail) + f.bend * 0.5 * (u - 0.3) * u;
        P[k].set(
          f.p.x + (c * (0.5 - u) - -q * w * -1) * L,
          f.p.y + (Math.sin(f.pitch) * (0.5 - u) + 0.01 * Math.sin(u * 5 - s.tail * 0.5)) * L,
          f.p.z + (q * (0.5 - u) + c * w) * L,
        );
      }
    }
    this.bones.chain(0, P, UP, sc);
    const hb = Math.round(GAPE * (MN - 1));
    const g = 0.1 + 0.08 * Math.sin(t * 1.5 + s.sd * 9) + (f.react > 0 ? 0 : 0.22 * ss(0.8, 1, Math.sin(t * 0.29 + s.sd * 13)));
    this.bones.rot(hb - 1, this.q).multiply(this.q2.setFromAxisAngle(X.set(0, 0, 1), Math.max(0.02, g)));
    this.bones.set(JAW, this.bones.pos(hb, Y1), this.q, L);
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => ({ den: 0 }));
    if (!s.den) return super.poke(i, eye);
    f.react = 4.5;
    f.mood = "tuck";
    return f;
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f) => {
      if (f.p.distanceTo(p) < r) f.react = Math.max(f.react, 2.2);
    });
  }
}
MAKERS.moray = Moray as unknown as typeof Shoal;
registerSpecies({
  id: "moray",
  name: "Green moray eel",
  latin: "Gymnothorax funebris",
  shape: "body",
  group: "Unusual fish",
  cm: 180,
  water: "salt",
  temp: [22, 29],
  diet: "meat",
  temper: "predator",
  speed: 0.22,
  zone: [0.03, 0.3],
});
