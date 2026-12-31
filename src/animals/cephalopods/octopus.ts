// The giant Pacific octopus.
import type * as THREE from "three";
import { type Fish, MAKERS, registerSpecies, type Shoal } from "../../engine/index.ts";
import { Bones, clamp, Cloud, curve, ground, lerp, mixc, rgb, type RGB, Sculpted, Skin, ss } from "../shared/sculpt.ts";
import { D, D2, N1, turn, UP, V, X, Y1 } from "./parts.ts";

// ---------- Giant Pacific octopus ----------
const ARMS = 8;
const AN = 26;
const HN = 12;
const ARM = 0.66;
const armR = curve([
  [0, 0.04],
  [0.12, 0.036],
  [0.35, 0.026],
  [0.65, 0.0135],
  [0.88, 0.0058],
  [1, 0.0022],
]);
const headR = curve([
  [0, 0.05],
  [0.1, 0.06],
  [0.24, 0.064],
  [0.36, 0.055],
  [0.46, 0.066],
  [0.62, 0.104],
  [0.78, 0.112],
  [0.9, 0.088],
  [0.97, 0.046],
  [1, 0.004],
]);
const REACH = 9;
// how far along the arm the web goes, in bones
class Octopus extends Sculpted {
  protected readonly nb = HN + ARMS * AN;
  protected override readonly moves = true;
  private ink = new Cloud("#0a0608", 320, 10, 0.8);
  private pts = Array.from({ length: AN }, () => V());
  private ups = Array.from({ length: AN }, () => V());
  private hp = Array.from({ length: HN }, () => V());
  protected skin() {
    const R = new Bones(this.nb);
    const head: THREE.Vector3[] = [];
    for (let i = 0; i < HN; i++) {
      const t = i / (HN - 1);
      head.push(V(-0.03 - t * 0.4, 0.035 + t * 0.14, 0));
    }
    R.chain(0, head, UP);
    for (let k = 0; k < ARMS; k++) {
      const a = ((k + 0.5) / ARMS) * Math.PI * 2;
      const p = [];
      for (let i = 0; i < AN; i++) p.push(V(Math.cos(a) * (0.035 + (i / (AN - 1)) * ARM), 0, Math.sin(a) * (0.035 + (i / (AN - 1)) * ARM)));
      R.chain(HN + k * AN, p, UP);
    }
    const S = new Skin(R);
    const rust = rgb("#a8452a");
    const dark = rgb("#7c2a1a");
    const pale = rgb("#d9a585");
    const W: RGB = rgb("#e9cbb5");
    S.tube({
      b0: 0,
      b1: HN - 1,
      rings: 64,
      sides: 48,
      part: 0,
      r: (t, a) => {
        const r = headR(t);
        const m = ss(0.42, 0.6, t);
        const low = Math.sin(a) < 0 ? 1 - 0.22 * m : 1;
        return [r * lerp(0.92, 0.95, m) * low, r * lerp(0.94, 1.12, m)];
      },
      c: (t, a) => mixc(rust, mixc(dark, pale, ss(-0.4, -1, Math.sin(a)) * 0.5), 0.35 + 0.25 * Math.sin(t * 9)),
    });
    // eyes ride high on the head, each in its own swelling
    for (const z of [1, -1]) {
      S.ball({ b: 2.2, at: [0, 0.036, z * 0.036], r: [0.046, 0.038, 0.03], part: 0, c: rust, axis: [0, 0.5, z], seg: 16 });
      S.ball({ b: 2.2, at: [0, 0.047, z * 0.052], r: [0.017, 0.015, 0.015], part: 4, c: rgb("#c98a3a"), axis: [0, 0.28, z], seg: 14 });
    }
    // siphon
    S.grid(8, 14, 0, (u, v) => {
      const a = v * 6.2832;
      const r = lerp(0.024, 0.013, u) * (u > 0.99 ? 0.7 : 1);
      return {
        b: 3.5 - u * 2.4,
        o: [0, -0.045 + Math.sin(a) * r - u * 0.01, 0.052 + Math.cos(a) * r + u * 0.012],
        c: mixc(rust, pale, 0.3),
        u,
        v,
      };
    });
    for (let k = 0; k < ARMS; k++) {
      const b = HN + k * AN;
      S.grid(78, 14, 1, (u, v) => {
        const a = v * 6.2832;
        const r = armR(u) * ss(-0.004, 0.03, u);
        const s = Math.sin(a);
        const fl = s < -0.55 ? 0.72 : 1;
        return { b: b + u * (AN - 1), o: [0, s * r * fl, Math.cos(a) * r * 1.04], c: mixc(rust, W, ss(-0.35, -0.75, s)), u: u + k * 2, v };
      });
      for (let n = 0; n < 34; n++)
        for (const z of [1, -1]) {
          const u = 0.05 + (n / 34) ** 0.82 * 0.9 + (z > 0 ? 0.008 : 0);
          const r = armR(u);
          const q = r * 0.4 * (n < 3 ? 0.75 : 1);
          const bb = b + u * (AN - 1);
          const cx = 0;
          const cz = z * r * 0.46;
          const cy = -r * 0.7; // cups: rim, wall, floor
          const prof: [number, number][] = [
            [0.62, 0.2],
            [1, -0.1],
            [1.06, -0.42],
            [0.86, -0.6],
            [0.56, -0.46],
            [0.3, -0.16],
            [0, -0.08],
          ];
          S.grid(6, 8, 3, (e, v) => {
            const [pr, ph] = prof[Math.round(e * 6)];
            const a = v * 6.2832;
            return {
              b: bb,
              o: [cx + Math.cos(a) * pr * q, cy + ph * q, cz + Math.sin(a) * pr * q],
              c: mixc(W, rgb("#b98068"), e > 0.7 ? 0.8 : e < 0.2 ? 0.3 : 0),
              u: e,
              v,
            };
          });
        }
      // the web between this arm and the next
      const b2 = HN + ((k + 1) % ARMS) * AN;
      for (const side of [1, -1])
        S.grid(REACH, 10, 2, (u, v) => {
          const i = Math.round(u * REACH);
          const r = armR(i / (AN - 1));
          const sag = Math.sin(v * Math.PI);
          return {
            b: b + i,
            b2: b2 + i,
            w: v,
            o: [
              -sag * 0.055 * u - (u > 0.99 ? sag * 0.012 : 0),
              r * lerp(0.55, 0.3, sag) * (1 - u * 0.5) * 1 + side * 0.0045 + (1 - u) * 0.012,
              0,
            ],
            c: side > 0 ? mixc(rust, dark, 0.3 * u) : W,
            u,
            v,
          };
        });
    }
    return S;
  }
  protected look() {
    return {
      rough: 0.6,
      coat: 0.12,
      bump: 0.0048,
      back: 0.16,
      move: `float br = sin(vS.w); if(part < .5){ float m = smoothstep(.38,.7,aU.x)*step(-.5,-abs(aU.x-.5)); o.yz *= 1. + m*.055*br; } else if(part > 3.5) o *= 1.;`,
      color: `{ vec3 q = vR; float net = 1.-smoothstep(.05,.42,cell(q*34.)), fine = n3(q*210.), big = n3(q*11.+vS.z*7.); float pap = smoothstep(.34,.05,cell(q*46.+5.))*.8 + smoothstep(.3,.05,cell(q*17.+9.));
      float flash = clamp(vS.x + (sin(vS.w*.7+q.x*14.+big*5.)*.5+.5)*.22*step(vS.x,.5), 0., 1.); float under = 0.; if(part>.5 && part<1.5) under = smoothstep(-.35,-.8,sin(vU.y*6.2832));
      if(part < 2.5){ vec3 c = vColor.rgb*(.62+.55*big)*(.82+.4*fine); c = mix(c, vColor.rgb*vec3(.30,.18,.16), (1.-net)*.0 + net*0.); float vein = smoothstep(.32,.62,cell(q*30.)); c = mix(c*1.18, c*vec3(.38,.27,.25), vein*(1.-under)*.85); c = mix(c, vec3(.80,.62,.50)*(.7+.4*fine), smoothstep(.63,.74,n3(q*26.+3.))*.45*(1.-under));
        vec3 wh = vec3(.80,.72,.64)*(.75+.3*fine)*(1.-vein*.25); vec3 bl = vec3(.23,.035,.02)*(.7+.6*big); c = mix(c, wh, flash*(1.-under)); c = mix(c, bl*(1.-vein*.4), vS.y*(1.-under*.8)); diffuseColor.rgb = c; h = (pap*(.55+vS.y*.9)+fine*.22+(1.-vein)*.35)*(1.-under*.75); }
      else if(part > 3.5){ vec2 p = vU; float r = length(p); vec3 iris = mix(vec3(.72,.42,.12), vec3(.30,.12,.05), smoothstep(.2,.75,r))*(.75+.5*n3(vec3(atan(p.y,p.x)*9., r*6., 1.))); float lid = smoothstep(.70,.80,r); float pu = slit(p, .17+.12*vS.x, .60); diffuseColor.rgb = mix(iris, vec3(.004), pu); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10,.03,.02), lid); h = 0.; }
      else { diffuseColor.rgb = vColor.rgb*(.85+.25*fine); h = 0.; } }`,
      finish: `if(part > 3.5){ roughnessFactor = .08; } else roughnessFactor = mix(.58,.72,h*.5);`,
    };
  }
  override async load() {
    await super.load();
    this.mesh.add(this.ink.mesh);
    return this;
  }
  private goal(f: Fish, s: Record<string, number>) {
    const w = this.world;
    const G = ground(w);
    let best = -1e9;
    for (let i = 0; i < 24; i++) {
      const x = lerp(w.min.x, w.max.x, 0.1 + this.r() * 0.8);
      const z = lerp(w.min.z, w.max.z, 0.35 + this.r() * 0.6);
      const n = G.normal(x, z, f.len * 0.22);
      const d = Math.hypot(x - f.p.x, z - f.p.z);
      const v = n.y * 4 + n.z * 1.2 - (Math.abs(d - f.len * 1.6) / f.len) * 0.8 - Math.max(0, G.y(x, z) - w.max.y * 0.6) + z * 0.06;
      if (v > best) {
        best = v;
        f.target.set(x, G.y(x, z), z);
      }
    }
    s.rest = 0;
  }
  protected override walk(dt: number) {
    const G = ground(this.world);
    this.fish.forEach((f, i) => {
      const s = this.st(f, () => {
        const s = { rest: 0, jet: 0, air: 0, dark: 0, white: 0, pap: 0, sway: 0, step: this.r() * 9, sd: this.r() };
        this.goal(f, s);
        f.p.copy(f.target);
        f.p.y += f.len * 0.06;
        this.goal(f, s);
        s.rest = 4;
        return s;
      });
      const dx = f.target.x - f.p.x;
      const dz = f.target.z - f.p.z;
      const d = Math.hypot(dx, dz);
      const want = Math.atan2(-dz, dx);
      let dy = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
      s.jet = Math.max(0, s.jet - dt);
      f.react = Math.max(0, f.react - dt);
      if (!f.react) f.mood = "";
      const gy = G.y(f.p.x, f.p.z) + f.len * 0.065;
      if (s.jet > 0) {
        // mantle first, in strokes
        const st = Math.max(0, Math.sin(s.jet * 5.2));
        f.v.addScaledVector(X.copy(f.target).sub(f.p).normalize(), dt * f.len * 1.9 * st);
        f.v.multiplyScalar(Math.exp(-1.1 * dt));
        f.p.addScaledVector(f.v, dt);
        f.yaw = turn(f.yaw, Math.atan2(f.v.z, -f.v.x), dt * 3);
        s.air += (1 - s.air) * Math.min(1, dt * 4);
        if (d < f.len * 0.3) s.jet = 0;
      } else if (f.p.y > gy + f.len * 0.05 && s.air > 0.02) {
        f.v.multiplyScalar(Math.exp(-1.3 * dt));
        f.v.y -= dt * f.len * 0.13;
        f.p.addScaledVector(f.v, dt);
        s.air = lerp(s.air, clamp(((f.p.y - gy) / f.len) * 1.2, 0, 1) * 0.75, Math.min(1, dt * 1.4));
        if (f.p.y <= gy + f.len * 0.05) {
          this.goal(f, s);
          s.rest = 3;
        }
      } else {
        s.air = Math.max(0, s.air - dt * 0.9);
        if (s.rest > 0) {
          s.rest -= dt;
          dy = 0;
          f.v.multiplyScalar(Math.exp(-3 * dt));
        } else {
          f.yaw += clamp(dy, -1, 1) * dt * 0.5;
          const pull = 0.55 + 0.45 * Math.sin(s.step * 2);
          const sp = f.len * 0.1 * pull * Math.max(0.1, Math.cos(dy));
          s.step += dt;
          f.v.set(Math.cos(f.yaw) * sp, 0, -Math.sin(f.yaw) * sp);
          if (d < f.len * 0.15) {
            this.goal(f, s);
            s.rest = 5 + this.r() * 14;
          }
        }
        f.p.x += f.v.x * dt;
        f.p.z += f.v.z * dt;
        f.p.y += (gy - f.p.y) * Math.min(1, dt * 2.5);
      }
      const w = this.world;
      f.p.x = clamp(f.p.x, w.min.x, w.max.x);
      f.p.z = clamp(f.p.z, w.min.z, w.max.z);
      f.p.y = Math.min(f.p.y, w.max.y - f.len * 0.3);
      s.white = Math.max(0, s.white - dt * 1.3);
      const dk = s.jet > 0 || f.react > 0 ? 1 : 0;
      s.dark += (dk * 0.85 - s.dark) * Math.min(1, dt * (dk ? 2.2 : 0.35));
      s.sway = lerp(s.sway, clamp(dy, -1, 1) * 0.5, dt);
      f.phase += dt * (1.5 + s.dark * 2);
      this.place(i, f, 0);
    });
    this.ink.update(dt);
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ air: 0, dark: 0, white: 0, sway: 0, step: 0, sd: 0 }));
    const G = ground(this.world);
    const L = f.len;
    const J = ss(0, 1, s.air);
    const t = this.t;
    const c = Math.cos(f.yaw);
    const q = -Math.sin(f.yaw);
    const n = G.normal(f.p.x, f.p.z, L * 0.14, N1);
    n.lerp(UP, 0.35 + J * 0.65).normalize();
    const back = D.set(-c, 0, -q);
    if (J > 0.01 && f.v.lengthSq() > 1e-5) back.lerp(X.copy(f.v).normalize(), J * 0.9).normalize();
    // head and mantle
    let el = lerp(0.62, 0, J);
    const p = this.hp[0].copy(f.p).addScaledVector(n, L * 0.012 * (1 - J));
    const st = (L * 0.43) / (HN - 1);
    const side = X.crossVectors(back, UP).normalize().clone();
    for (let k = 1; k < HN; k++) {
      const e = k / (HN - 1);
      el -= (1 - J) * (0.055 + 0.09 * e) - 0.02 * Math.sin(f.phase * 0.5 + e * 2) * (1 - J) * e;
      const yw = (s.sway * 0.1 + 0.02 * Math.sin(t * 0.31 + s.sd * 9)) * (1 - J);
      back.applyAxisAngle(UP, yw);
      p.addScaledVector(back, 0);
      this.hp[k]
        .copy(this.hp[k - 1])
        .addScaledVector(back, st * Math.cos(el))
        .addScaledVector(J > 0.5 ? UP : n, st * Math.sin(el));
      const gy = G.y(this.hp[k].x, this.hp[k].z) + L * headR(e) * 0.72;
      if (this.hp[k].y < gy) this.hp[k].y = gy;
    }
    this.bones.chain(0, this.hp, Y1.copy(n).lerp(UP, J), L);
    const hd = D2.copy(this.hp[2]).sub(this.hp[0]).normalize();
    for (let k = 0; k < ARMS; k++) {
      const a = ((k + 0.5) / ARMS) * Math.PI * 2;
      const ph = k * 2.399 + s.sd * 20;
      const seg = (L * ARM) / (AN - 1); // a arm towards +z is on the animal's right
      let dir = Math.atan2(q, c) + a;
      const P = this.pts;
      const U = this.ups;
      const reach = 1 + 0.16 * Math.sin(s.step * 2 + k * 2.1) * (1 - J);
      let px = f.p.x + Math.cos(dir) * L * 0.036;
      let pz = f.p.z + Math.sin(dir) * L * 0.036;
      let py = f.p.y;
      P[0].set(px, py, pz).addScaledVector(n, 0);
      P[0].y -= (n.x * (px - f.p.x) + n.z * (pz - f.p.z)) / Math.max(0.4, n.y);
      py = P[0].y;
      const curl = Math.sin(ph) > 0 ? 1 : -1;
      const act = 0.5 + 0.5 * Math.sin(t * 0.13 + ph);
      const kb = (-0.55 * Math.sin(a) * (1 - 0.5 * act)) / AN; // arms sweep back as the body moves on
      for (let e = 1; e < AN; e++) {
        const u = e / (AN - 1);
        dir +=
          kb * 1.3 +
          (0.1 * Math.sin(u * 7 - t * 0.42 + ph) + 0.05 * Math.sin(u * 15 - t * 0.7 + ph * 2)) * ss(0.12, 0.5, u) +
          curl * (0.1 + 0.28 * act) * ss(0.62, 1, u);
        const nx = px + Math.cos(dir) * seg * reach;
        const nz = pz + Math.sin(dir) * seg * reach;
        const r = L * armR(u) * 0.78;
        const lift =
          L * (0.05 * Math.exp((-e * e) / 7) + 0.1 * ss(0.55, 1, u) * act * (0.4 + 0.6 * Math.sin(t * 0.23 + ph * 3)) * ss(0, 1, act));
        const gy = Math.max(G.y(nx, nz), G.y((nx + px) / 2, (nz + pz) / 2)) + r + lift;
        X.set(nx - px, gy - py, nz - pz);
        if (X.y < -seg * 2.4) X.y = -seg * 2.4;
        X.setLength(seg * reach);
        px += X.x;
        py += X.y;
        pz += X.z;
        P[e].set(px, py, pz);
      }
      if (J > 0.001) {
        const rx = side;
        const ry = Y1.crossVectors(rx, hd).normalize();
        const ca = Math.cos(a + 1.57);
        const sa = Math.sin(a + 1.57);
        const pulse = 0.5 + 0.5 * Math.sin(f.phase * 1.3);
        for (let e = 0; e < AN; e++) {
          const u = e / (AN - 1);
          const rr = L * (0.036 + (0.05 + 0.05 * pulse) * Math.sin(Math.min(1, u * 1.35) * Math.PI) * (1 - 0.4 * u) + 0.02 * u);
          const wob = L * 0.035 * u * u;
          const w1 = Math.sin(u * 5 - t * 1.7 + ph);
          const w2 = Math.cos(u * 4 - t * 1.4 + ph);
          X.copy(f.p)
            .addScaledVector(hd, -u * ARM * L * 0.97)
            .addScaledVector(rx, ca * rr + w1 * wob)
            .addScaledVector(ry, sa * rr + w2 * wob);
          P[e].lerp(X, J);
        }
      }
      for (let e = 0; e < AN; e++) {
        const u = e / (AN - 1);
        U[e].copy(e < 3 ? n : UP);
        if (J < 0.99 && e >= 3) {
          G.normal(P[e].x, P[e].z, L * 0.05, U[e]);
          U[e].lerp(UP, 0.3);
        }
        X.copy(P[e]).sub(f.p);
        X.addScaledVector(hd, -X.dot(hd));
        if (J > 0.01) U[e].lerp(X.normalize(), J);
        if (u > 0.6) {
          X.set(Math.cos(dir + curl * 1.57), 0.25, Math.sin(dir + curl * 1.57));
          U[e].addScaledVector(X, -ss(0.6, 1, u) * act * 0.8);
        }
        U[e].normalize();
      }
      this.bones.chain(HN + k * AN, P, U, L);
    }
    this.flag(i, s.white, s.dark, s.sd, f.phase);
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = this.fish[i];
    const s = this.st(f, () => ({}));
    const w = this.world;
    const away = f.p.x > eye.x ? 1 : -1;
    const sx = f.p.x + away * f.len * 2.4;
    f.react = 5;
    f.mood = "dart";
    s.jet = 2.6;
    s.white = 1;
    f.target.set(
      clamp(sx > w.max.x || sx < w.min.x ? f.p.x - away * f.len * 2.4 : sx, w.min.x + f.len * 0.3, w.max.x - f.len * 0.3),
      Math.min(w.max.y - f.len * 0.4, f.p.y + f.len * 1.1),
      clamp(f.p.z - f.len * 0.2, w.min.z, w.max.z),
    );
    f.v.set(0, f.len * 0.4, 0);
    this.ink.puff(f.p, X.set(-away * f.len * 0.25, f.len * 0.25, f.len * 0.1), f.len * 0.42, 120, 0.85);
    return f;
  }
  override startle(p: THREE.Vector3, r: number) {
    this.fish.forEach((f) => {
      if (f.p.distanceTo(p) < r) {
        const s = this.st(f, () => ({}));
        s.white = Math.max(s.white ?? 0, 0.6);
        s.rest = 0;
      }
    });
  }
}
MAKERS.octopus = Octopus as unknown as typeof Shoal;
registerSpecies({
  id: "octopus",
  name: "Giant Pacific octopus",
  latin: "Enteroctopus dofleini",
  shape: "body",
  group: "Octopus and relatives",
  cm: 170,
  water: "salt",
  temp: [7, 16],
  diet: "meat",
  temper: "predator",
  speed: 0.1,
  zone: [0, 0.3],
});
