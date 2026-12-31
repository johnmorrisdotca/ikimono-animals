// The common cuttlefish.
import type * as THREE from "three";
import { type Fish, MAKERS, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, Cloud, curve, lerp, mixc, rgb, Sculpted, Skin, ss } from "../shared/sculpt.ts";
import { F, UP, V, X, Y1 } from "./parts.ts";

// ---------- Common cuttlefish ----------
const CN = 14;
const CA = 8;
const CB = 9;
const cutW = curve([
  [0, 0.06],
  [0.06, 0.088],
  [0.16, 0.096],
  [0.22, 0.098],
  [0.3, 0.128],
  [0.5, 0.142],
  [0.7, 0.128],
  [0.88, 0.078],
  [0.97, 0.034],
  [1, 0.004],
]);
const cutH = curve([
  [0, 0.046],
  [0.08, 0.066],
  [0.18, 0.068],
  [0.26, 0.07],
  [0.4, 0.086],
  [0.6, 0.082],
  [0.8, 0.056],
  [0.95, 0.022],
  [1, 0.003],
]);
class Cuttlefish extends Sculpted {
  protected readonly nb = CN + CA * CB;
  private ink = new Cloud("#120b08", 260, 9, 0.75);
  private pts = Array.from({ length: CN }, () => V());
  private ap = Array.from({ length: CB }, () => V());
  protected skin() {
    const R = new Bones(this.nb);
    const b: THREE.Vector3[] = [];
    for (let i = 0; i < CN; i++) b.push(V(0.18 - (i / (CN - 1)) * 0.68, 0, 0));
    R.chain(0, b, UP);
    for (let k = 0; k < CA; k++) {
      const p = [];
      for (let i = 0; i < CB; i++) p.push(V(0.17 + (i / (CB - 1)) * 0.32, -0.01 + this.arm(k)[1], this.arm(k)[0]));
      R.chain(CN + k * CB, p, UP);
    }
    const S = new Skin(R);
    const top = rgb("#a88560");
    const low = rgb("#e6ddcc");
    const mid = rgb("#b89a78");
    S.tube({
      b0: 0,
      b1: CN - 1,
      rings: 80,
      sides: 56,
      part: 0,
      r: (t, a) => {
        const s = Math.sin(a);
        const lip = ss(0.232, 0.262, t) * ss(0.36, 0.29, t) * 0.012 * ss(-0.5, 0.5, s);
        return [cutH(t) * (s < 0 ? 0.72 : 1) + lip, cutW(t) + lip * 0.6];
      },
      c: (_t, a) => mixc(mixc(low, mid, ss(-0.55, -0.1, Math.sin(a))), top, ss(-0.15, 0.45, Math.sin(a))),
    });
    // the skirt: one long rippling fin down each side
    for (const z of [1, -1])
      for (const side of [1, -1])
        S.grid(90, 6, 2, (u, v) => {
          const t = lerp(0.27, 0.995, u);
          const w = 0.052 * Math.sin(Math.min(1, u * 1.02 + 0.02) * Math.PI) ** 0.35 * (u > 0.97 ? 0.8 : 1);
          return {
            b: t * (CN - 1),
            o: [-v * 0.01, -cutH(t) * 0.06 + side * 0.0018 * (1 - v), z * (cutW(t) * 0.97 + v * w)],
            c: mixc(side > 0 ? top : low, low, v * 0.5),
            u: u + (z > 0 ? 2 : 0),
            v,
          };
        });
    for (const z of [1, -1]) {
      S.ball({ b: 1.75, at: [0, 0.018, z * 0.072], r: [0.044, 0.037, 0.03], part: 0, c: mid, axis: [0, 0.15, z], seg: 16 });
      S.ball({ b: 1.75, at: [0, 0.015, z * 0.0835], r: [0.0255, 0.0235, 0.0215], part: 4, c: low, axis: [0, 0.08, z], seg: 16 });
    }
    for (let k = 0; k < CA; k++)
      S.grid(30, 12, 1, (u, v) => {
        const a = v * 6.2832;
        const r = lerp(0.026, 0.0035, u ** 0.85) * (u > 0.985 ? 0.4 : 1);
        return {
          b: CN + k * CB + u * (CB - 1),
          o: [0, Math.sin(a) * r * 1.25, Math.cos(a) * r * 0.85],
          c: mixc(mid, top, ss(-0.2, 0.5, Math.sin(a))),
          u,
          v,
        };
      });
    return S;
  }
  private arm(k: number): [number, number] {
    const side = k % 2 ? 1 : -1;
    const row = k >> 1;
    return [side * [0.013, 0.034, 0.044, 0.03][row], [0.03, 0.018, -0.006, -0.026][row]];
  }
  protected look() {
    return {
      rough: 0.5,
      coat: 0.2,
      bump: 0.003,
      back: 0.22,
      move: `if(part > 1.5 && part < 2.5){ float s = aU.x > 1.5 ? 1. : -1.; float u = aU.x - (s > 0. ? 2. : 0.); float ph = u*20. - vS.w*3.2 + s*.4; o.y += aU.y*aU.y*.024*sin(ph) + aU.y*.010*sin(ph*.5); }`,
      color: `{ vec3 q = vR; float fine = n3(q*230.), big = n3(q*9.+vS.z*9.), dots = smoothstep(.42,.12,cell(q*62.)); float up = smoothstep(-.012,.030,q.y);
      if(part < 2.5){ vec3 c = vColor.rgb*(.78+.4*fine); 
        // zebra bands across the back, sliding forward when it is excited
        float ax = q.x*46. + 5.*(n3(vec3(q.x*16.,q.z*13.,vS.z*9.))-.5)*2. + abs(q.z)*13.; float z = smoothstep(.0,.55,sin(ax)); float wave = smoothstep(-.2,.75,sin(q.x*17. + abs(q.z)*9. - vS.w*2.6));
        float zeb = part < .5 ? z*(.55+.45*wave) : part < 1.5 ? smoothstep(-.1,.6,sin(vU.x*34.-vS.w))*.7 : smoothstep(.0,.6,sin(vU.x*62.))*.55; 
        c = mix(c, vec3(.13,.065,.035)*(.7+.6*fine), zeb*up*.86); c = mix(c, vec3(.78,.70,.58), smoothstep(.60,.70,n3(q*70.+3.)*.7+n3(q*150.)*.3)*up*.7); c = mix(c, c*.45, dots*up*.45);
        vec3 sheen = .5+.5*cos(6.28*(vec3(.0,.33,.67)+vU.x*2.+q.y*18.)); if(part > 1.5) c += sheen*vec3(.05,.12,.14)*smoothstep(.0,.25,.3-vU.y); 
        c = mix(c, vec3(.86,.82,.74)*(.8+.25*fine), vS.x*.92); c = mix(c, vec3(.16,.05,.03)*(.8+.4*fine), vS.y*up*.8); diffuseColor.rgb = c; h = (fine*.35 + smoothstep(.3,.08,cell(q*30.))*.9*up); }
      else { vec2 p = vU; float r = length(p); float w = p.y - .10 + .30*abs(abs(p.x)-.30)/.30*-1. + .22; float pu = smoothstep(.17,.11,abs(w+.02))*smoothstep(.70,.62,abs(p.x)); vec3 iris = mix(vec3(.30,.27,.17), vec3(.16,.19,.15), smoothstep(.0,.7,r))*(.8+.35*n3(vec3(p*14.,2.))); iris = mix(iris, vec3(.55,.50,.36), smoothstep(.10,.04,abs(r-.74))*.5); diffuseColor.rgb = mix(iris, vec3(.003), pu); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.07,.04), smoothstep(.80,.90,r)); } }`,
      finish: `if(part > 3.5) roughnessFactor = .07;`,
      alpha: `if(vPart > 1.5 && vPart < 2.5) diffuseColor.a = 1.;`,
    };
  }
  override async load() {
    await super.load();
    this.mesh.add(this.ink.mesh);
    return this;
  }
  override update(dt: number, others: Shoal[]) {
    super.update(dt, others);
    this.ink.update(dt);
  }
  protected override pose(i: number, f: Fish, rate: number) {
    const s = this.st(f, () => ({ white: 0, dark: 0, sd: this.r(), jet: 0, ph: 0, lift: 0, yaw: f.yaw }));
    const dt = this.dt;
    const L = f.len;
    s.white = Math.max(0, s.white - dt * 0.9);
    s.dark += ((f.react > 0 ? 0.8 : 0) - s.dark) * dt * (f.react > 0 ? 1.5 : 0.4);
    if (s.jet > 0) {
      s.jet -= dt;
      f.p.addScaledVector(X.set(-Math.cos(s.yaw), 0.12, Math.sin(s.yaw)), dt * L * 2.6 * Math.max(0, s.jet));
      f.p.clamp(this.world.min, this.world.max);
      f.yaw = s.yaw;
    }
    s.ph += dt * (1.6 + (f.v.length() / L) * 2.5);
    F.at(f, rate * -0.12, f.pitch * 0.5);
    for (let k = 0; k < CN; k++) {
      const u = k / (CN - 1);
      F.pt(
        0.18 - u * 0.68,
        0.006 * Math.sin(this.t * 1.1 + s.sd * 9 - u * 2),
        f.bend * 0.12 * (u - 0.3) * Math.abs(u - 0.3) * 2,
        this.pts[k],
      );
    }
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, Y1), L);
    s.lift += (Math.max(ss(0.55, 0.95, Math.sin(this.t * 0.17 + s.sd * 12)), f.react > 0 ? 1 : 0) - s.lift) * dt * 1.2;
    for (let k = 0; k < CA; k++) {
      const [z, y] = this.arm(k);
      const row = k >> 1;
      const up = row === 0 ? s.lift : 0;
      for (let e = 0; e < CB; e++) {
        const u = e / (CB - 1);
        const w = Math.sin(this.t * 1.3 + k * 1.7 - u * 2.2) * 0.008 * u;
        F.pt(
          0.165 + u * (0.3 - row * 0.02) - up * u * u * 0.16,
          y * (1 - u * 0.55) - 0.055 * u * u + up * u * 0.2 + w,
          z * (1 - u * 0.35) + w * 0.8 + up * z * u * 1.4,
          this.ap[e],
        );
      }
      this.bones.chain(CN + k * CB, this.ap, F.dir(0, 1, 0, Y1), L);
    }
    this.flag(i, s.white, s.dark, s.sd, s.ph);
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = super.poke(i, eye);
    const s = this.st(f, () => ({}));
    f.scare = 0;
    f.react = 3;
    f.mood = "dart";
    s.white = 1;
    s.jet = 1;
    s.yaw = f.yaw;
    f.target.copy(f.p);
    f.next = 3;
    this.ink.puff(F.at(f).pt(0.25, -0.03, 0), F.dir(L0 * f.len * 0.5, 0, 0), f.len * 0.55, 110, 0.7);
    return f;
  }
}
const L0 = 1;
MAKERS.cuttlefish = Cuttlefish as unknown as typeof Shoal;
registerSpecies({
  id: "cuttlefish",
  name: "Common cuttlefish",
  latin: "Sepia officinalis",
  shape: "body",
  group: "Octopus and relatives",
  cm: 42,
  water: "salt",
  temp: [12, 25],
  diet: "meat",
  temper: "predator",
  speed: 0.22,
  zone: [0.08, 0.45],
  school: 0.25,
});
