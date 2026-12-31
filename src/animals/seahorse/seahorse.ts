// The yellow seahorse, holding on by its tail.
import * as THREE from "three";
import { type Fish, MAKERS, NOISE, patch, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, mixc, rgb, Sculpted, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { eye, F, V, X, Y1 } from "./parts.ts";

// ---------- Seahorse ----------
// Body length runs from the crown to the curled tail. Bones: trunk and tail in one chain, then the head.
const SN = 34;
const HB = 5;
const TR = 0.34;
// TR: share of the chain that is trunk
const trunkW = curve([
  [0, 0.03],
  [0.05, 0.034],
  [0.12, 0.05],
  [0.2, 0.066],
  [0.28, 0.062],
  [0.35, 0.04],
  [0.42, 0.028],
  [0.6, 0.019],
  [0.8, 0.011],
  [1, 0.0035],
]);
const trunkH = curve([
  [0, 0.034],
  [0.05, 0.042],
  [0.12, 0.066],
  [0.2, 0.088],
  [0.27, 0.086],
  [0.34, 0.052],
  [0.42, 0.032],
  [0.6, 0.021],
  [0.8, 0.012],
  [1, 0.0035],
]);
const ringy = (t: number) => (t < TR ? (t / TR) * 11 : 11 + ((t - TR) / (1 - TR)) * 34);
class Seahorse extends Sculpted {
  protected readonly nb = SN + HB;
  protected override readonly moves = true;
  private pts = Array.from({ length: SN }, () => V());
  private hp = Array.from({ length: HB }, () => V());
  private stalks?: THREE.InstancedMesh;
  /** Trunk and tail in the side plane: x forward, y up. `curl` winds the tail in. */
  private line(curl: number, bend: number, out: THREE.Vector3[], wob = 0) {
    let a = -1.42;
    let x = 0;
    let y = 0;
    const st = 0.86 / (SN - 1);
    for (let i = 0; i < SN; i++) {
      out[i].set(x, y, 0);
      const u = i / (SN - 1);
      a += u < 0.1 ? -0.1 : u < 0.3 ? 0.062 : u < 0.44 ? -0.055 + bend * 0.04 : lerp(0.03, 0.24, ss(0.44, 0.95, u)) * curl + wob * 0.01;
      x += Math.cos(a) * st;
      y += Math.sin(a) * st;
    }
  }
  private head(o: THREE.Vector3, tilt: number, f = (x: number, y: number, v: THREE.Vector3) => v.set(x, y, 0)) {
    for (let i = 0; i < HB; i++) {
      const e = i / (HB - 1);
      f(o.x - 0.012 + Math.cos(tilt) * e * 0.21, o.y + 0.02 + Math.sin(tilt) * e * 0.21, this.hp[i]);
    }
  }
  protected skin() {
    const R = new Bones(this.nb);
    this.line(1, 0, this.pts);
    const O = V();
    R.chain(0, this.pts, V(1, 0, 0));
    this.head(O, -0.42);
    R.chain(SN, this.hp, V(0, 1, 0)); // the trunk's "up" is the belly side
    const S = new Skin(R);
    const c1 = rgb("#d99a2e");
    const c2 = rgb("#8a4d14");
    const lt = rgb("#f0cf7e");
    // seven-sided, armoured rings with a knob at each corner
    const plate = (t: number, a: number) => {
      const k = 7;
      const n = Math.cos((((((a / 6.2832) * k + 0.5) % 1) - 0.5) * 2 * Math.PI) / k);
      const cr = Math.abs(Math.cos((a * k) / 2)) ** 5;
      const r = ringy(t);
      const rr = Math.abs(Math.cos(r * Math.PI)) ** 3;
      return (1 / Math.max(0.8, n)) * (0.91 + 0.06 * rr + 0.13 * cr * rr * (t < TR + 0.1 ? 1 : 0.8));
    };
    S.tube({
      b0: 0,
      b1: SN - 1,
      rings: 276,
      sides: 42,
      part: 0,
      r: (t, a) => {
        const p = plate(t, a);
        return [trunkH(t) * p, trunkW(t) * p];
      },
      y: (t) => 0.02 * ss(0.06, 0.2, t) * ss(0.36, 0.26, t),
      c: (t, a) => {
        const r = Math.abs(Math.cos(ringy(t) * Math.PI)) ** 6;
        return mixc(mixc(c1, c2, 0.25 + 0.45 * (1 - r)), lt, ss(0.2, 0.9, Math.sin(a)) * 0.55 * ss(0.4, 0.3, t) + r * 0.25);
      },
    });
    const hw = curve([
      [0, 0.018],
      [0.12, 0.04],
      [0.3, 0.043],
      [0.44, 0.03],
      [0.54, 0.0165],
      [0.75, 0.0135],
      [0.92, 0.0165],
      [0.98, 0.0165],
      [1, 0.006],
    ]);
    const hh = curve([
      [0, 0.026],
      [0.12, 0.054],
      [0.28, 0.058],
      [0.42, 0.04],
      [0.54, 0.0215],
      [0.75, 0.017],
      [0.92, 0.0215],
      [0.98, 0.02],
      [1, 0.006],
    ]);
    const b = SN;
    S.tube({
      b0: b,
      b1: b + HB - 1,
      rings: 60,
      sides: 32,
      part: 1,
      round: 0.12,
      r: (t) => [hh(t), hw(t)],
      c: (t, a) => mixc(mixc(c1, c2, 0.2 + 0.3 * Math.max(0, Math.sin(a))), lt, ss(0.5, 0.8, t) * 0.3),
    });
    // crown and brow spines
    const spine = (at: V3, d: V3, len: number, r: number, bn = b + 0.5) =>
      S.grid(8, 8, 1, (u, v) => {
        const a = v * 6.2832;
        const q = r * (1 - u * 0.85) * (1 + 0.5 * ss(0.8, 1, u)) * (u > 0.99 ? 0 : 1);
        return {
          b: bn,
          o: [at[0] + d[0] * len * u + Math.cos(a) * q, at[1] + d[1] * len * u, at[2] + d[2] * len * u + Math.sin(a) * q],
          c: mixc(c2, lt, u),
          u: 0,
          v,
        };
      });
    S.grid(12, 14, 1, (u, v) => {
      const a = v * 6.2832;
      const q = lerp(0.022, 0.015, u) + 0.009 * ss(0.65, 0.95, u);
      return {
        b: b + 0.2,
        o: [0.0 + Math.cos(a) * q * (u > 0.99 ? 0 : 1) - u * 0.012, 0.04 + u * 0.046, Math.sin(a) * q * (u > 0.99 ? 0 : 1)],
        c: mixc(c1, c2, 0.3 + 0.3 * u),
        u: 0,
        v,
      };
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.2832;
      spine([-0.012 + Math.cos(a) * 0.02, 0.082, Math.sin(a) * 0.02], [Math.cos(a) * 0.7, 0.75, Math.sin(a) * 0.7], 0.026, 0.0065, b + 0.2);
    }
    for (const z of [1, -1]) {
      spine([0.012, 0.046, z * 0.024], [-0.15, 0.9, z * 0.45], 0.024, 0.006, b + 1);
      spine([-0.004, -0.034, z * 0.034], [-0.3, -0.6, z * 0.75], 0.02, 0.0055, b + 1);
      S.ball({
        b: b + 1,
        at: [0.01, 0.014, z * 0.034],
        r: [0.0225, 0.0215, 0.015],
        part: 1,
        c: mixc(c1, c2, 0.4),
        axis: [0, 0, z],
        seg: 12,
      });
      S.ball({ b: b + 1, at: [0.01, 0.014, z * 0.0385], r: [0.0165, 0.016, 0.014], part: 4, c: c2, axis: [0, 0, z], seg: 14 });
      // pectoral fin behind the cheek
      S.grid(8, 10, 3, (u, v) => {
        const a = lerp(-1.1, 1.0, v);
        const r = 0.006 + u * 0.044;
        return {
          b: b + 0.3,
          o: [-0.012 - Math.cos(a) * r * 0.55, -0.006 + Math.sin(a) * r, z * (0.036 + u * 0.02)],
          c: lt,
          u,
          v: v + (z > 0 ? 2 : 0),
        };
      });
    }
    // dorsal fin at the small of the back
    S.grid(26, 8, 2, (u, v) => {
      const t = lerp(0.245, 0.4, u);
      const h = 0.062 * Math.sin(lerp(0.12, 0.97, u) * Math.PI) ** 0.6;
      return { b: t * (SN - 1), o: [v * 0.012, -trunkH(t) * 0.82 - v * h, 0], c: lt, u, v };
    });
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.6,
      coat: 0.1,
      bump: 0.0035,
      back: 0.2,
      transparent: true,
      move: `if(part > 1.5 && part < 2.5){ o.z += aU.y*.013*sin(aU.x*15. - uTime*31.); } if(part > 2.5 && part < 3.5){ float v = aU.y > 1.5 ? aU.y-2. : aU.y; o.z += (aU.y > 1.5 ? 1. : -1.)*aU.x*.012*sin(v*9. - uTime*33.); }`,
      color: `{ vec3 q = vR; float f = n3(q*260.), b = n3(q*24.+vS.z*20.); vec3 tint = vS.z < .3 ? vec3(1.,.95,.75) : vS.z < .55 ? vec3(1.05,.48,.30) : vS.z < .8 ? vec3(.62,.50,.42) : vec3(1.0,1.15,.62);
      if(part < 1.5){ vec3 c = vColor.rgb*tint*(.72+.5*f); c = mix(c, c*vec3(.30,.24,.22), smoothstep(.52,.72,b)*.75); c = mix(c, vec3(.92,.88,.74), smoothstep(.20,.10,cell(q*62.+3.))*.75); if(part > .5) c = mix(c, c*.45, smoothstep(.1,.7,sin(vU.x*70.))*step(.5,vU.x)*.5); diffuseColor.rgb = c; h = f*.5 + smoothstep(.35,.1,cell(q*85.))*.6; }
      else if(part < 3.5){ float v = part > 2.5 ? fract(vU.y) : vU.x, e = part > 2.5 ? vU.x : vU.y; float ray = smoothstep(.55,.95,abs(sin(v*(part > 2.5 ? 26. : 48.)))); diffuseColor.rgb = mix(vColor.rgb*tint, vec3(.95,.9,.75), .4); diffuseColor.a = mix(.30, .85, ray)*smoothstep(1.02,.9,e); }
      else ${eye("vec3(.55,.36,.12)")} }`,
      finish: `if(part > 3.5) roughnessFactor = .07;`,
    };
  }
  override async load() {
    await super.load();
    const n = this.cap;
    const g = twig();
    const m = patch(new THREE.MeshStandardMaterial({ color: "#7a3550", roughness: 0.85 }), {
      key: "twig",
      vertexHead: "varying vec3 vOP;",
      vertex:
        "vOP = position; { float k = max(position.y,0.); transformed.x += k*k*.05*sin(uTime*.7*(.5+uCurrent*.5)+instanceMatrix[3].x*2.); }",
      fragmentHead: `varying vec3 vOP; ${NOISE} float h;`,
      color: `h = smoothstep(.5,.1,cell(vOP*95.)); diffuseColor.rgb *= .5+.5*n3(vOP*20.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.52,.55), h*.45);`,
      normal: "normal = bump(normal, -vViewPosition, h*.003, 1.);",
    });
    this.stalks = new THREE.InstancedMesh(g, m, n);
    this.stalks.castShadow = this.stalks.receiveShadow = true;
    this.stalks.frustumCulled = false;
    this.stalks.count = 0;
    this.mesh.add(this.stalks);
    return this;
  }
  private home(f: Fish, s: Record<string, number>) {
    const w = this.world;
    const G = ground(w);
    let best = -1e9;
    for (let i = 0; i < 30; i++) {
      const x = lerp(w.min.x, w.max.x, 0.18 + this.r() * 0.64);
      const z = lerp(w.min.z, w.max.z, 0.55 + this.r() * 0.43);
      const n = G.normal(x, z, f.len * 0.4);
      let v = n.y * 3 + ((z - w.min.z) / (w.max.z - w.min.z)) * 2.5 - G.y(x, z) * 0.12;
      for (const o of this.fish)
        if (o !== f) {
          const t = this.peek(o);
          if (t.hx !== undefined) v -= Math.max(0, 1 - Math.hypot(t.hx - x, t.hz - z) / (f.len * 1.6)) * 5;
        }
      if (v > best) {
        best = v;
        s.hx = x;
        s.hz = z;
        s.hy = G.y(x, z);
      }
    }
    s.hs = f.len * (1.5 + this.r() * 0.5);
  }
  protected override walk(dt: number) {
    const M = new THREE.Matrix4();
    const Q = new THREE.Quaternion();
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => {
        const s: Record<string, number> = {
          hold: 1,
          wait: 12 + this.r() * 40,
          sd: this.r(),
          tuck: 0,
          yaw: this.r() < 0.5 ? 0.3 : 2.8,
          up: 0,
        };
        this.home(f, s);
        f.p.set(s.hx, s.hy + s.hs * 0.8, s.hz);
        return s;
      });
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      s.tuck += ((f.react > 0 ? 1 : 0) - s.tuck) * dt * (f.react > 0 ? 6 : 1);
      s.wait -= dt;
      f.scare = Math.max(0, f.scare - dt);
      if (s.wait < 0) {
        if (s.hold > 0.5) {
          s.hold = 0;
          s.wait = 10 + this.r() * 14;
          s.tx = clamp(s.hx + (this.r() - 0.5) * f.len * 7, this.world.min.x + f.len, this.world.max.x - f.len);
          s.tz = clamp(s.hz + (this.r() - 0.5) * f.len * 2, this.world.min.z, this.world.max.z);
          s.ty = Math.max(ground(this.world).y(s.tx, s.tz) + f.len * (1 + this.r()), s.hy + f.len);
        } else {
          s.hold = 1;
          s.wait = 25 + this.r() * 60;
        }
      }
      // the point where the tail grips is half way up the twig
      const face = Math.cos(s.yaw) > 0 ? 1 : -1;
      if (s.hold) X.set(s.hx - face * f.len * 0.1, s.hy + s.hs * 0.56 + f.len * 0.5, s.hz + f.len * 0.02);
      else X.set(s.tx, s.ty, s.tz);
      X.y += Math.sin(this.t * 0.8 + s.sd * 9) * f.len * 0.012;
      X.x += Math.sin(this.t * 0.43 + s.sd * 5) * f.len * 0.02;
      Y1.copy(X).sub(f.p);
      const d = Y1.length();
      const sp = Math.min(f.len * 0.28, d * 0.8);
      f.v.lerp(Y1.setLength(sp + 1e-6), Math.min(1, dt * 1.5));
      f.p.addScaledVector(f.v, dt);
      s.grip = ss(f.len * 0.35, f.len * 0.05, d) * s.hold;
      if (d > f.len * 0.5) s.yaw = X.x > f.p.x ? 0.25 : 2.9;
      f.yaw +=
        clamp(
          Math.atan2(
            Math.sin(s.yaw + Math.sin(this.t * 0.11 + s.sd * 20) * 0.5 - f.yaw),
            Math.cos(s.yaw + Math.sin(this.t * 0.11 + s.sd * 20) * 0.5 - f.yaw),
          ),
          -0.7,
          0.7,
        ) * dt;
      this.place(i, f, 0);
      if (this.stalks)
        this.stalks.setMatrixAt(
          i,
          M.compose(X.set(s.hx, s.hy - 0.02 * f.len, s.hz), Q.setFromAxisAngle(Y1.set(0, 1, 0), s.sd * 6.28), Y1.set(s.hs, s.hs, s.hs)),
        );
    });
    if (this.stalks) {
      this.stalks.count = this.fish.length;
      this.stalks.instanceMatrix.needsUpdate = true;
    }
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ tuck: 0, grip: 0, sd: 0, hold: 1 }));
    const t = this.t;
    F.at(f, 0, -0.1 - 0.22 * (1 - (s.grip ?? 0)) * Math.min(1, (f.v.length() / f.len) * 5) - s.tuck * 0.25, f.yaw);
    this.line(
      1 + 0.18 * (s.grip ?? 0) + s.tuck * 0.35 - 0.35 * (1 - (s.hold ?? 1)),
      s.tuck * 1.6 + Math.sin(t * 0.5 + s.sd * 9) * 0.12,
      this.pts,
      Math.sin(t * 0.37 + s.sd * 7),
    );
    for (const p of this.pts) F.pt(p.x, p.y + 0.32, p.z + 0, p);
    const L = f.len;
    this.bones.chain(0, this.pts, F.dir(1, 0, 0, Y1), L);
    this.head(V(), -0.42 - s.tuck * 0.75 + Math.sin(t * 0.31 + s.sd * 12) * 0.13, (x, y, v) => F.pt(x, y + 0.32, 0, v));
    this.bones.chain(SN, this.hp, F.dir(0, 1, 0, Y1), L);
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) {
    const f = this.fish[i];
    const s = this.st(f, () => ({}));
    f.react = 3.2;
    f.mood = "tuck";
    s.hold = 1;
    s.wait = 20 + this.r() * 20;
    return f;
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f) => {
      if (f.p.distanceTo(p) < r) {
        f.react = Math.max(f.react, 1.5);
      }
    });
  }
}
/** A sprig of sea fan for the tail to hold. */
function twig() {
  const P: number[] = [];
  const I: number[] = [];
  const add = (p: THREE.Vector3[], r0: number, r1: number) => {
    const c = new THREE.CatmullRomCurve3(p);
    const g = new THREE.TubeGeometry(c, 22, 1, 8);
    const q = g.getAttribute("position") as THREE.BufferAttribute;
    const b = P.length / 3;
    for (let i = 0; i < q.count; i++) {
      const k = Math.floor(i / 9) / 22;
      const o = c.getPointAt(k);
      const r = lerp(r0, r1, k) * (k > 0.97 ? 0.5 : 1);
      P.push(o.x + (q.getX(i) - o.x) * r, o.y + (q.getY(i) - o.y) * r, o.z + (q.getZ(i) - o.z) * r);
    }
    g.index!.array.forEach((i) => I.push(i + b));
  };
  add([V(0, -0.05, 0), V(0.01, 0.25, 0), V(-0.02, 0.55, 0.01), V(0.02, 0.82, 0), V(0.0, 1, 0)], 0.0125, 0.006);
  const B: [number, number, number, number][] = [
    [0.18, 1, 0.2, 0.3],
    [0.34, -1, 0.24, 0.34],
    [0.66, 1, 0.18, 0.26],
    [0.78, -1, 0.14, 0.2],
    [0.26, -1, 0.14, 0.16],
  ];
  for (const [y, s, w, h] of B)
    add([V(0, y, 0), V(s * w * 0.55, y + h * 0.18, 0.02 * s), V(s * w * 0.9, y + h * 0.6, 0.01), V(s * w, y + h, -0.02)], 0.0085, 0.005);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
MAKERS.seahorse = Seahorse as unknown as typeof Shoal;
registerSpecies({
  id: "seahorse",
  name: "Yellow seahorse",
  latin: "Hippocampus kuda",
  shape: "body",
  group: "Unusual fish",
  cm: 15,
  water: "salt",
  temp: [22, 28],
  diet: "plankton",
  temper: "calm",
  speed: 0.15,
  zone: [0.05, 0.5],
});
