// The leafy sea dragon.
import * as THREE from "three";
import { type Fish, MAKERS, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, curve, lerp, type Look, mixc, rgb, Sculpted, Skin, ss, type V3 } from "../shared/sculpt.ts";
import { eye, F, V, Y1 } from "./parts.ts";

// ---------- Leafy sea dragon ----------
const DN = 30;
const DH = 6;
const dW = curve([
  [0, 0.012],
  [0.05, 0.017],
  [0.16, 0.022],
  [0.26, 0.036],
  [0.36, 0.04],
  [0.46, 0.03],
  [0.54, 0.017],
  [0.75, 0.01],
  [1, 0.002],
]);
const dH = curve([
  [0, 0.015],
  [0.05, 0.022],
  [0.16, 0.028],
  [0.26, 0.052],
  [0.35, 0.058],
  [0.46, 0.04],
  [0.54, 0.021],
  [0.75, 0.012],
  [1, 0.002],
]);
class SeaDragon extends Sculpted {
  protected readonly nb = DN + DH;
  private pts = Array.from({ length: DN }, () => V());
  private hp = Array.from({ length: DH }, () => V());
  /** Neck, arched body and a tail that hangs and curls, in the side plane. */
  private line(w: number) {
    let a = Math.PI + 0.62;
    let x = 0.2;
    let y = 0.055;
    const st = 0.8 / (DN - 1);
    for (let i = 0; i < DN; i++) {
      const u = i / (DN - 1);
      this.pts[i].set(x, y, 0);
      a += u < 0.12 ? -0.1 : u < 0.3 ? -0.1 : u < 0.52 ? 0.115 + w * 0.012 : u < 0.72 ? 0.045 : -0.1 - w * 0.02;
      x += Math.cos(a) * st;
      y += Math.sin(a) * st;
    }
  }
  private head(tilt: number) {
    for (let i = 0; i < DH; i++) {
      const e = i / (DH - 1);
      this.hp[i].set(0.188 + Math.cos(tilt) * e * 0.27, 0.06 + Math.sin(tilt) * e * 0.27, 0);
    }
  }
  protected skin() {
    const R = new Bones(this.nb);
    this.line(0);
    R.chain(0, this.pts, V(0, 1, 0));
    this.head(-0.3);
    R.chain(DN, this.hp, V(0, 1, 0));
    const S = new Skin(R);
    const gold = rgb("#c79a3a");
    const ol = rgb("#6f6a24");
    const pale = rgb("#eadfa0");
    const leaf = rgb("#8a8f2c");
    const tip = rgb("#6a4a1c");
    S.tube({
      b0: 0,
      b1: DN - 1,
      rings: 240,
      sides: 32,
      part: 0,
      r: (t, a) => {
        const r = Math.abs(Math.cos(t * 52 * Math.PI)) ** 3;
        const c = Math.abs(Math.cos(a * 3)) ** 6;
        const k = 0.92 + 0.07 * r + 0.12 * r * c;
        return [dH(t) * k, dW(t) * k];
      },
      c: (t, a) => {
        const bar = ss(0.35, 0.8, Math.sin(t * 52 * Math.PI * 0.5)) * ss(0.2, 0.3, t) * ss(0.55, 0.46, t);
        return mixc(mixc(gold, ol, ss(-0.2, 0.9, Math.sin(a)) * 0.8), pale, bar * 0.75);
      },
    });
    const hw = curve([
      [0, 0.018],
      [0.1, 0.026],
      [0.26, 0.025],
      [0.38, 0.0145],
      [0.6, 0.0095],
      [0.9, 0.0115],
      [0.98, 0.011],
      [1, 0.003],
    ]);
    const hh = curve([
      [0, 0.022],
      [0.1, 0.036],
      [0.24, 0.034],
      [0.38, 0.019],
      [0.6, 0.0125],
      [0.9, 0.0155],
      [0.98, 0.014],
      [1, 0.003],
    ]);
    S.tube({
      b0: DN,
      b1: DN + DH - 1,
      rings: 50,
      sides: 28,
      part: 1,
      round: 0.12,
      r: (t) => [hh(t), hw(t)],
      c: (t, a) => mixc(mixc(gold, ol, ss(-0.2, 0.8, Math.sin(a)) * 0.7), pale, ss(0.45, 0.55, Math.sin(t * 60)) * 0.35),
    });
    for (const z of [1, -1]) {
      S.ball({ b: DN + 0.8, at: [0.008, 0.01, z * 0.0175], r: [0.0155, 0.015, 0.013], part: 1, c: ol, axis: [0, 0, z], seg: 10 });
      S.ball({ b: DN + 0.8, at: [0.008, 0.01, z * 0.0205], r: [0.0118, 0.0115, 0.0115], part: 4, c: gold, axis: [0, 0, z], seg: 12 });
    }
    // leaves: a stem, then flat lobes that branch from it
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blade = (b: number, at: V3, d: THREE.Vector3, n: THREE.Vector3, len: number, wd: number, u0: number, id: number) => {
      const s = new THREE.Vector3().crossVectors(d, n).normalize();
      for (const f of [1, -1])
        S.grid(14, 6, 5, (u, v) => {
          const w =
            (v - 0.5) *
            2 *
            wd *
            Math.sin(Math.min(1, u * 0.93 + 0.07) * Math.PI) ** 0.7 *
            (1 + 0.28 * Math.sin(u * 17 + id) * (v > 0.5 ? 1 : -1));
          const c = u * u * len * 0.25;
          const k = (j: 0 | 1 | 2) => {
            const x = "xyz"[j] as "x";
            return at[j] + d[x] * len * u + s[x] * w + n[x] * (c - Math.abs(w) * 0.45 + f * 0.0008);
          };
          return {
            b,
            o: [k(0), k(1), k(2)],
            c: mixc(mixc(leaf, gold, rnd() * 0.2 + 0.2 * u), tip, ss(0.65, 1, Math.abs(v - 0.5) * 2) * 0.6 + ss(0.85, 1, u) * 0.3),
            u: u0 + u * (1 - u0),
            v: id,
          };
        });
    };
    const spray = (b: number, at: V3, dir: V3, len: number, id: number) => {
      const d = new THREE.Vector3(...dir).normalize();
      const n = new THREE.Vector3(0.35, 0.2, 0.9).cross(d).normalize();
      const side = new THREE.Vector3().crossVectors(d, n).normalize();
      S.grid(8, 8, 5, (u, v) => {
        const a = v * 6.2832;
        const r = 0.0048 * (1 - u * 0.5);
        return {
          b,
          o: [
            at[0] + d.x * len * 0.75 * u + n.x * Math.cos(a) * r + side.x * Math.sin(a) * r,
            at[1] + d.y * len * 0.75 * u + n.y * Math.cos(a) * r + side.y * Math.sin(a) * r,
            at[2] + d.z * len * 0.75 * u + n.z * Math.cos(a) * r + side.z * Math.sin(a) * r,
          ],
          c: mixc(gold, ol, 0.5),
          u: u * 0.7,
          v: id,
        };
      });
      for (let k = 0; k < 7; k++) {
        const e = 0.32 + (k / 6) * 0.43;
        const sd = k === 6 ? 0 : k % 2 ? 1 : -1;
        const dd = d
          .clone()
          .addScaledVector(side, sd * (0.75 + rnd() * 0.4))
          .addScaledVector(n, (rnd() - 0.5) * 0.5)
          .normalize();
        const q = e * len;
        blade(
          b,
          [at[0] + d.x * q, at[1] + d.y * q, at[2] + d.z * q],
          dd,
          n,
          len * (0.34 + rnd() * 0.16) * (k === 6 ? 1.25 : 1),
          len * 0.072,
          e * 0.7,
          id + k * 0.3,
        );
      }
    };
    const B = (t: number) => t * (DN - 1);
    let id = 0;
    const put = (t: number, up: number, z: number, len: number, back = 0.5) => {
      const h = dH(t);
      spray(B(t), [0, up * h * 0.9, z * dW(t) * 0.7], [back, up, z], len, (id += 1.7));
    };
    spray(DN + 0.5, [-0.005, 0.03, 0], [-0.35, 1, 0.05], 0.13, 1);
    spray(DN + 1.6, [0, -0.02, 0], [-0.35, -1, 0], 0.085, 3);
    put(0.13, 1, 0, 0.16, 0.3);
    put(0.27, 1, 0.25, 0.21, 0.25);
    put(0.27, 1, -0.25, 0.19, 0.5);
    put(0.24, -1, 0.5, 0.15, 0.4);
    put(0.3, -1, -0.5, 0.17, 0.3);
    put(0.43, 1, 0.2, 0.2, 0.4);
    put(0.42, -1, 0.4, 0.2, 0.2);
    put(0.46, -1, -0.4, 0.17, 0.5);
    for (let i = 0; i < 6; i++) {
      const t = 0.57 + i * 0.07;
      put(t, 1, 0.35 * (i % 2 ? 1 : -1), 0.15 - i * 0.012);
      put(t + 0.03, -1, 0.35 * (i % 2 ? -1 : 1), 0.14 - i * 0.012);
    }
    S.grid(26, 6, 2, (u, v) => {
      const t = lerp(0.5, 0.64, u);
      const h = 0.036 * Math.sin(lerp(0.1, 0.95, u) * Math.PI) ** 0.6;
      return { b: t * (DN - 1), o: [v * 0.008, dH(t) * 0.85 + v * h, 0], c: pale, u, v };
    });
    for (const z of [1, -1])
      S.grid(8, 8, 3, (u, v) => {
        const a = lerp(-1, 1, v);
        const r = 0.004 + u * 0.03;
        return { b: 1.6, o: [Math.cos(a) * r * 0.5, Math.sin(a) * r, z * (0.018 + u * 0.014)], c: pale, u, v: v + (z > 0 ? 2 : 0) };
      });
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.6,
      coat: 0.1,
      bump: 0.002,
      back: 0.24,
      transparent: true,
      move: `if(part > 1.5 && part < 2.5) o.z += aU.y*.009*sin(aU.x*13. - uTime*29.); else if(part > 2.5 && part < 3.5) o.z += (aU.y > 1.5 ? 1. : -1.)*aU.x*.009*sin(fract(aU.y)*8. - uTime*31.); else if(part > 4.5){ float k = aU.x*aU.x; vec3 a = vec3(sin(uTime*.9 + aU.y*1.3 + vS.z*9. - aU.x*2.), sin(uTime*.7 + aU.y*2.1 - aU.x*1.6), sin(uTime*.8 + aU.y*.9 + vS.z*5. - aU.x*2.)); o += a*vec3(.022,.012,.026)*k*(.5+.5*uCurrent); }`,
      color: `{ vec3 q = vR; float f = n3(q*260.); if(part < 1.5){ diffuseColor.rgb = vColor.rgb*(.7+.55*f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.90,.75), smoothstep(.17,.08,cell(q*70.))*.6); h = f*.5; }
      else if(part > 4.5){ diffuseColor.rgb = vColor.rgb*(.72+.5*n3(q*80.))*(.85+.3*f); h = f*.4; }
      else if(part < 3.5){ float v = part > 2.5 ? fract(vU.y)*26. : vU.x*46., e = part > 2.5 ? vU.x : vU.y; float ray = smoothstep(.55,.95,abs(sin(v))); diffuseColor.rgb = vColor.rgb; diffuseColor.a = mix(.22,.7,ray)*smoothstep(1.02,.9,e); }
      else ${eye("vec3(.60,.42,.14)")} }`,
      finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .07;`,
      glow: `if(vPart > 4.5) totalEmissiveRadiance += diffuseColor.rgb*uSunCol*.10*pow(max(dot(normalize(vWP-cameraPosition), uSunDir)*.5+.5,0.),2.);`,
    };
  }
  protected override pose(i: number, f: Fish, rate: number) {
    const s = this.st(f, () => ({ sd: this.r(), dip: 0 }));
    const t = this.t;
    s.dip += ((f.react > 0 ? 1 : 0) - s.dip) * this.dt * 2;
    F.at(f, rate * -0.1 + Math.sin(t * 0.6 + s.sd * 9) * 0.05, f.pitch * 0.4 + Math.sin(t * 0.47 + s.sd * 7) * 0.05 - s.dip * 0.35);
    this.line(Math.sin(t * 0.4 + s.sd * 9) + s.dip * 3);
    this.pts.forEach((p, k) => {
      const u = k / (DN - 1);
      F.pt(p.x, p.y, f.bend * 0.25 * u * u + Math.sin(t * 0.5 - u * 3 + s.sd * 5) * 0.012 * u, p);
    });
    this.bones.chain(0, this.pts, F.dir(0, 1, 0, Y1), f.len);
    this.head(-0.3 + Math.sin(t * 0.29 + s.sd * 11) * 0.1 - s.dip * 0.35);
    this.hp.forEach((p) => F.pt(p.x, p.y, 0, p));
    this.bones.chain(DN, this.hp, F.dir(0, 1, 0, Y1), f.len);
    this.flag(i, 0, 0, s.sd, f.phase);
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = super.poke(i, eye);
    f.scare = 0;
    f.react = 3;
    f.mood = "tuck";
    return f;
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f) => {
      if (f.p.distanceTo(p) < r) f.react = Math.max(f.react, 1.5);
    });
  }
}
MAKERS.seadragon = SeaDragon as unknown as typeof Shoal;
registerSpecies({
  id: "seadragon",
  name: "Leafy sea dragon",
  latin: "Phycodurus eques",
  shape: "body",
  group: "Unusual fish",
  cm: 32,
  water: "salt",
  temp: [13, 20],
  diet: "plankton",
  temper: "calm",
  speed: 0.07,
  zone: [0.12, 0.5],
});
