// Spotted garden eels, standing in the sand.
import type * as THREE from "three";
import { type Fish, MAKERS, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, clamp, curve, ground, lerp, type Look, rgb, Sculpted, Skin, ss } from "../shared/sculpt.ts";
import { eye, UP, V, X, Y1 } from "./parts.ts";

// ---------- Spotted garden eel ----------
const GN = 22;
const gR = curve([
  [0, 0.004],
  [0.008, 0.0085],
  [0.03, 0.0125],
  [0.07, 0.0135],
  [0.4, 0.013],
  [1, 0.012],
]);
class GardenEels extends Sculpted {
  protected readonly nb = GN;
  protected override readonly moves = true;
  private pts = Array.from({ length: GN }, () => V());
  private cx = 0;
  private cz = 0;
  private found = false;
  protected skin() {
    const R = new Bones(GN);
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < GN; i++) p.push(V(-i / (GN - 1), 0, 0));
    R.chain(0, p, UP);
    const S = new Skin(R);
    const w = rgb("#e9e2cf");
    const dk = rgb("#1d1712");
    S.tube({
      b0: 0,
      b1: GN - 1,
      rings: 90,
      sides: 18,
      part: 0,
      r: (t, a) => [gR(t) * (t < 0.012 ? 0.85 : 1), gR(t) * (Math.sin(a) < 0 ? 0.95 : 1)],
      c: () => w,
    });
    S.grid(50, 3, 2, (u, v) => {
      const t = lerp(0.07, 0.8, u);
      return { b: t * (GN - 1), o: [0, gR(t) * 0.9 + v * 0.008 * Math.min(1, u * 8), 0], c: w, u, v };
    });
    for (const z of [1, -1]) {
      S.ball({ b: 0.017 * (GN - 1), at: [0, 0.0035, z * 0.0082], r: [0.0062, 0.006, 0.0042], part: 4, c: dk, axis: [0, 0, z], seg: 10 });
      S.grid(3, 4, 0, (u, v) => ({
        b: 0.058 * (GN - 1),
        o: [u * 0.012, (v - 0.5) * 0.01 * (0.4 + u), z * (0.0125 + u * 0.004)],
        c: w,
        u,
        v,
      }));
    }
    return S;
  }
  protected look(): Look {
    return {
      rough: 0.5,
      coat: 0.2,
      bump: 0.001,
      back: 0.2,
      color: `{ vec3 q = vR; float f = n3(q*300.); if(part < 2.5){ vec3 c = vColor.rgb*(.8+.3*f); vec3 e = vec3(floor(vU.x*0.)); vec2 g = vec2(-q.x*95., vU.y*9.); vec2 id = floor(g); float ds = 9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 k = id+vec2(x,y); vec2 r = vec2(h31(vec3(k.x,mod(k.y,9.),1.)), h31(vec3(k.x,mod(k.y,9.),2.))); ds = min(ds, length(k+.2+r*.6-g)/(.55+r.x*.5)); } c = mix(c, vec3(.07,.05,.045), smoothstep(.42,.30,ds)); float big = min(length(vec2(-q.x-.085, (abs(fract(vU.y+.25)-.5)-.25)*.05)), length(vec2(-q.x-.36,(abs(fract(vU.y+.25)-.5)-.25)*.05))); c = mix(c, vec3(.05,.04,.035), smoothstep(.0125,.0105,big)); if(part > .5) c = vec3(.75,.72,.62); if(-q.x < .032){ float m = abs(q.y+.0035+q.x*.09); c = mix(c, vec3(.12,.09,.08), smoothstep(.0011,.0005,m)*step(-q.x,.024)); } diffuseColor.rgb = c; } else ${eye("vec3(.72,.66,.45)", 0.56)} }`,
      finish: `if(part > 3.5) roughnessFactor = .06;`,
    };
  }
  /** Open sand near the front, clear of rock. */
  private meadow() {
    const w = this.world;
    const G = ground(w);
    let best = -1e9;
    for (let i = 0; i < 80; i++) {
      const x = lerp(w.min.x, w.max.x, 0.15 + this.r() * 0.7);
      const z = lerp(w.min.z, w.max.z, 0.45 + this.r() * 0.5);
      let v = (z - w.min.z) / (w.max.z - w.min.z) - (Math.abs(x) / (w.max.x - w.min.x)) * 0.6;
      for (let k = 0; k < 12; k++) {
        const a = k * 2.4;
        const r = Math.sqrt((k + 0.5) / 12) * 1.8;
        if (G.y(x + Math.cos(a) * r * 1.6, z + Math.sin(a) * r) > w.floor(x + Math.cos(a) * r * 1.6, z + Math.sin(a) * r) + 0.05) v -= 0.5;
      }
      if (v > best) {
        best = v;
        this.cx = x;
        this.cz = z;
      }
    }
    this.found = true;
  }
  protected override walk(dt: number, others: Shoal[]) {
    if (!this.found) this.meadow();
    const w = this.world;
    const G = ground(w);
    const big: Fish[] = [];
    for (const o of others)
      if (o !== (this as unknown as Shoal))
        for (const g of o.fish) if (g.len > 0.9 && Math.hypot(g.p.x - this.cx, g.p.z - this.cz) < 5 + g.len) big.push(g);
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => {
        const s: Record<string, number> = { sd: this.r(), up: 0.5, hide: 0 };
        for (let k = 0; k < 40; k++) {
          const a = this.r() * 6.283;
          const r = Math.sqrt(this.r()) * f.len * (0.55 + 0.36 * Math.sqrt(this.fish.length));
          s.x = this.cx + Math.cos(a) * r * 1.7;
          s.z = this.cz + Math.sin(a) * r;
          if (
            G.y(s.x, s.z) < w.floor(s.x, s.z) + 0.04 &&
            this.fish.every((o) => {
              const q = this.peek(o);
              return o === f || q.x === undefined || Math.hypot(q.x - s.x, q.z - s.z) > f.len * 0.34;
            })
          )
            break;
        }
        return s;
      });
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      f.scare = 0;
      const y = w.floor(s.x, s.z);
      let fear = f.react > 0 ? 1 : 0;
      for (const g of big) {
        const d = Math.hypot(g.p.x - s.x, g.p.y - y, g.p.z - s.z);
        fear = Math.max(fear, ss(g.len * 1.0 + f.len * 1.6, g.len * 0.5 + f.len * 0.6, d));
      }
      s.hide += (fear - s.hide) * Math.min(1, dt * (fear > s.hide ? 7 : 0.5));
      s.up = lerp(0.52 + 0.16 * Math.sin(this.t * 0.1 + s.sd * 30), 0.0, s.hide);
      f.p.set(s.x, y + s.up * f.len * 0.6, s.z);
      f.yaw = 0;
      f.pitch = 0;
      this.place(i, f, 0);
    });
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ sd: 0, up: 0.5, x: 0, z: 0, hide: 0 }));
    const L = f.len;
    const t = this.t;
    const y0 = this.world.floor(s.x, s.z);
    const P = this.pts;
    const st = L / (GN - 1);
    const vis = Math.max(0.001, s.up);
    const n0 = vis * (GN - 1);
    let a = 0;
    let b = 0; // grow upwards from the burrow, leaning into the current with a hooked neck
    const face = 0.35 * Math.sin(t * 0.21 + s.sd * 9) + (s.sd - 0.5) * 0.7;
    const p = V(s.x, y0 - (1 - vis) * L, s.z);
    for (let k = GN - 1; k >= 0; k--) {
      const h = clamp((n0 - k) / n0, 0, 1);
      P[k].copy(p);
      const e = k / n0;
      if (k < n0) {
        a +=
          ((0.11 * Math.sin(t * 0.8 + s.sd * 4 + s.x * 0.8 - h * 2.4) * (1 - h) * 1.3 -
            0.05 * (1 - h) +
            ss(0.4, 0.02, e) * 0.62 * (1 - s.hide)) *
            11) /
          Math.max(6, n0);
        b += 0.06 * Math.sin(t * 0.6 + s.sd * 6 - h * 2) * (1 - h);
      }
      X.set(Math.sin(a) * Math.cos(face), Math.cos(a), -Math.sin(a) * Math.sin(face) + Math.sin(b)).normalize();
      p.addScaledVector(X, st);
    }
    this.bones.chain(0, P, Y1.set(-0.1, 1, 0).addScaledVector(X, 0), L);
    this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) {
    const f = this.fish[i];
    f.react = 5;
    f.mood = "tuck";
    this.startle(f.p, f.len * 1.8);
    return f;
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f) => {
      const d = f.p.distanceTo(p);
      if (d < r) f.react = Math.max(f.react, 3 + this.r() * 2.5);
    });
  }
}
MAKERS.gardeneel = GardenEels as unknown as typeof Shoal;
registerSpecies({
  id: "gardeneel",
  name: "Spotted garden eel",
  latin: "Heteroconger hassi",
  shape: "body",
  group: "Unusual fish",
  cm: 38,
  water: "salt",
  temp: [23, 28],
  diet: "plankton",
  temper: "calm",
  speed: 0.1,
  zone: [0, 0.15],
  school: 0.1,
});
