import * as THREE from 'three';
import { type Fish, MAKERS, type Shoal, registerSpecies } from '../engine/index.ts';
import { Bones, Cloud, Frame, type RGB, Sculpted, Skin, clamp, curve, ground, lerp, mixc, rgb, ss } from './shared/sculpt.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), F = new Frame();

// ---------- Giant Pacific octopus ----------
const ARMS = 8, AN = 26, HN = 12, ARM = .66;
const armR = curve([[0, .040], [.12, .036], [.35, .026], [.65, .0135], [.88, .0058], [1, .0022]]), headR = curve([[0, .050], [.10, .060], [.24, .064], [.36, .055], [.46, .066], [.62, .104], [.78, .112], [.90, .088], [.97, .046], [1, .004]]);
const REACH = 9; // how far along the arm the web goes, in bones
class Octopus extends Sculpted {
  protected readonly nb = HN + ARMS * AN; protected override readonly moves = true; private ink = new Cloud('#0a0608', 320, 10, .8);
  private pts = Array.from({ length: AN }, () => V()); private ups = Array.from({ length: AN }, () => V()); private hp = Array.from({ length: HN }, () => V());
  protected skin() {
    const R = new Bones(this.nb), head: THREE.Vector3[] = []; for (let i = 0; i < HN; i++) { const t = i / (HN - 1); head.push(V(-.03 - t * .40, .035 + t * .14, 0)); } R.chain(0, head, UP);
    for (let k = 0; k < ARMS; k++) { const a = (k + .5) / ARMS * Math.PI * 2, p = []; for (let i = 0; i < AN; i++) p.push(V(Math.cos(a) * (.035 + i / (AN - 1) * ARM), 0, Math.sin(a) * (.035 + i / (AN - 1) * ARM))); R.chain(HN + k * AN, p, UP); }
    const S = new Skin(R), rust = rgb('#a8452a'), dark = rgb('#7c2a1a'), pale = rgb('#d9a585'), W: RGB = rgb('#e9cbb5');
    S.tube({ b0: 0, b1: HN - 1, rings: 64, sides: 48, part: 0, r: (t, a) => { const r = headR(t), m = ss(.42, .6, t), low = Math.sin(a) < 0 ? 1 - .22 * m : 1; return [r * lerp(.92, .95, m) * low, r * lerp(.94, 1.12, m)]; }, c: (t, a) => mixc(rust, mixc(dark, pale, ss(-.4, -1, Math.sin(a)) * .5), .35 + .25 * Math.sin(t * 9)) });
    // eyes ride high on the head, each in its own swelling
    for (const z of [1, -1]) { S.ball({ b: 2.2, at: [0, .036, z * .036], r: [.046, .038, .030], part: 0, c: rust, axis: [0, .5, z], seg: 16 }); S.ball({ b: 2.2, at: [0, .047, z * .0520], r: [.0170, .0150, .0150], part: 4, c: rgb('#c98a3a'), axis: [0, .28, z], seg: 14 }); }
    // siphon
    S.grid(8, 14, 0, (u, v) => { const a = v * 6.2832, r = lerp(.024, .013, u) * (u > .99 ? .7 : 1); return { b: 3.5 - u * 2.4, o: [0, -.045 + Math.sin(a) * r - u * .01, .052 + Math.cos(a) * r + u * .012], c: mixc(rust, pale, .3), u, v }; });
    for (let k = 0; k < ARMS; k++) { const b = HN + k * AN;
      S.grid(78, 14, 1, (u, v) => { const a = v * 6.2832, r = armR(u) * ss(-.004, .03, u), s = Math.sin(a), fl = s < -.55 ? .72 : 1; return { b: b + u * (AN - 1), o: [0, s * r * fl, Math.cos(a) * r * 1.04], c: mixc(rust, W, ss(-.35, -.75, s)), u: u + k * 2, v }; });
      for (let n = 0; n < 34; n++) for (const z of [1, -1]) { const u = .05 + (n / 34) ** .82 * .90 + (z > 0 ? .008 : 0), r = armR(u), q = r * .40 * (n < 3 ? .75 : 1), bb = b + u * (AN - 1), cx = 0, cz = z * r * .46, cy = -r * .70; // cups: rim, wall, floor
        const prof: [number, number][] = [[.62, .20], [1, -.10], [1.06, -.42], [.86, -.60], [.56, -.46], [.30, -.16], [0, -.08]]; S.grid(6, 8, 3, (e, v) => { const [pr, ph] = prof[Math.round(e * 6)], a = v * 6.2832; return { b: bb, o: [cx + Math.cos(a) * pr * q, cy + ph * q, cz + Math.sin(a) * pr * q], c: mixc(W, rgb('#b98068'), e > .7 ? .8 : e < .2 ? .3 : 0), u: e, v }; }); }
      // the web between this arm and the next
      const b2 = HN + ((k + 1) % ARMS) * AN; for (const side of [1, -1]) S.grid(REACH, 10, 2, (u, v) => { const i = Math.round(u * REACH), r = armR(i / (AN - 1)), sag = Math.sin(v * Math.PI); return { b: b + i, b2: b2 + i, w: v, o: [-sag * .055 * u - (u > .99 ? sag * .012 : 0), r * lerp(.55, .30, sag) * (1 - u * .5) * 1 + side * .0045 + (1 - u) * .012, 0], c: side > 0 ? mixc(rust, dark, .3 * u) : W, u, v }; });
    }
    return S;
  }
  protected look() { return { rough: .6, coat: .12, bump: .0048, back: .16,
    move: `float br = sin(vS.w); if(part < .5){ float m = smoothstep(.38,.7,aU.x)*step(-.5,-abs(aU.x-.5)); o.yz *= 1. + m*.055*br; } else if(part > 3.5) o *= 1.;`,
    color: `{ vec3 q = vR; float net = 1.-smoothstep(.05,.42,cell(q*34.)), fine = n3(q*210.), big = n3(q*11.+vS.z*7.); float pap = smoothstep(.34,.05,cell(q*46.+5.))*.8 + smoothstep(.3,.05,cell(q*17.+9.));
      float flash = clamp(vS.x + (sin(vS.w*.7+q.x*14.+big*5.)*.5+.5)*.22*step(vS.x,.5), 0., 1.); float under = 0.; if(part>.5 && part<1.5) under = smoothstep(-.35,-.8,sin(vU.y*6.2832));
      if(part < 2.5){ vec3 c = vColor.rgb*(.62+.55*big)*(.82+.4*fine); c = mix(c, vColor.rgb*vec3(.30,.18,.16), (1.-net)*.0 + net*0.); float vein = smoothstep(.32,.62,cell(q*30.)); c = mix(c*1.18, c*vec3(.38,.27,.25), vein*(1.-under)*.85); c = mix(c, vec3(.80,.62,.50)*(.7+.4*fine), smoothstep(.63,.74,n3(q*26.+3.))*.45*(1.-under));
        vec3 wh = vec3(.80,.72,.64)*(.75+.3*fine)*(1.-vein*.25); vec3 bl = vec3(.23,.035,.02)*(.7+.6*big); c = mix(c, wh, flash*(1.-under)); c = mix(c, bl*(1.-vein*.4), vS.y*(1.-under*.8)); diffuseColor.rgb = c; h = (pap*(.55+vS.y*.9)+fine*.22+(1.-vein)*.35)*(1.-under*.75); }
      else if(part > 3.5){ vec2 p = vU; float r = length(p); vec3 iris = mix(vec3(.72,.42,.12), vec3(.30,.12,.05), smoothstep(.2,.75,r))*(.75+.5*n3(vec3(atan(p.y,p.x)*9., r*6., 1.))); float lid = smoothstep(.70,.80,r); float pu = slit(p, .17+.12*vS.x, .60); diffuseColor.rgb = mix(iris, vec3(.004), pu); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10,.03,.02), lid); h = 0.; }
      else { diffuseColor.rgb = vColor.rgb*(.85+.25*fine); h = 0.; } }`,
    finish: `if(part > 3.5){ roughnessFactor = .08; } else roughnessFactor = mix(.58,.72,h*.5);` }; }
  override async load() { await super.load(); this.mesh.add(this.ink.mesh); return this; }
  private goal(f: Fish, s: Record<string, number>) { const w = this.world, G = ground(w); let best = -1e9; for (let i = 0; i < 24; i++) { const x = lerp(w.min.x, w.max.x, .1 + this.r() * .8), z = lerp(w.min.z, w.max.z, .35 + this.r() * .6), n = G.normal(x, z, f.len * .22), d = Math.hypot(x - f.p.x, z - f.p.z), v = n.y * 4 + n.z * 1.2 - Math.abs(d - f.len * 1.6) / f.len * .8 - Math.max(0, G.y(x, z) - w.max.y * .6) + z * .06; if (v > best) { best = v; f.target.set(x, G.y(x, z), z); } } s.rest = 0; }
  protected override walk(dt: number) {
    const G = ground(this.world); this.fish.forEach((f, i) => { const s = this.st(f, () => { const s = { rest: 0, jet: 0, air: 0, dark: 0, white: 0, pap: 0, sway: 0, step: this.r() * 9, sd: this.r() }; this.goal(f, s); f.p.copy(f.target); f.p.y += f.len * .06; this.goal(f, s); s.rest = 4; return s; });
      const dx = f.target.x - f.p.x, dz = f.target.z - f.p.z, d = Math.hypot(dx, dz), want = Math.atan2(-dz, dx); let dy = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)); s.jet = Math.max(0, s.jet - dt); f.react = Math.max(0, f.react - dt); if (!f.react) f.mood = '';
      const gy = G.y(f.p.x, f.p.z) + f.len * .065;
      if (s.jet > 0) { // mantle first, in strokes
        const st = Math.max(0, Math.sin(s.jet * 5.2)); f.v.addScaledVector(X.copy(f.target).sub(f.p).normalize(), dt * f.len * 1.9 * st); f.v.multiplyScalar(Math.exp(-1.1 * dt)); f.p.addScaledVector(f.v, dt); f.yaw = turn(f.yaw, Math.atan2(f.v.z, -f.v.x), dt * 3); s.air += (1 - s.air) * Math.min(1, dt * 4); if (d < f.len * .3) s.jet = 0;
      } else if (f.p.y > gy + f.len * .05 && s.air > .02) { f.v.multiplyScalar(Math.exp(-1.3 * dt)); f.v.y -= dt * f.len * .13; f.p.addScaledVector(f.v, dt); s.air = lerp(s.air, clamp((f.p.y - gy) / f.len * 1.2, 0, 1) * .75, Math.min(1, dt * 1.4)); if (f.p.y <= gy + f.len * .05) { this.goal(f, s); s.rest = 3; } }
      else { s.air = Math.max(0, s.air - dt * .9); if (s.rest > 0) { s.rest -= dt; dy = 0; f.v.multiplyScalar(Math.exp(-3 * dt)); } else { f.yaw += clamp(dy, -1, 1) * dt * .5; const pull = .55 + .45 * Math.sin(s.step * 2), sp = f.len * .10 * pull * Math.max(.1, Math.cos(dy)); s.step += dt; f.v.set(Math.cos(f.yaw) * sp, 0, -Math.sin(f.yaw) * sp); if (d < f.len * .15) { this.goal(f, s); s.rest = 5 + this.r() * 14; } } f.p.x += f.v.x * dt; f.p.z += f.v.z * dt; f.p.y += (gy - f.p.y) * Math.min(1, dt * 2.5); }
      const w = this.world; f.p.x = clamp(f.p.x, w.min.x, w.max.x); f.p.z = clamp(f.p.z, w.min.z, w.max.z); f.p.y = Math.min(f.p.y, w.max.y - f.len * .3);
      s.white = Math.max(0, s.white - dt * 1.3); const dk = s.jet > 0 || f.react > 0 ? 1 : 0; s.dark += (dk * .85 - s.dark) * Math.min(1, dt * (dk ? 2.2 : .35)); s.sway = lerp(s.sway, clamp(dy, -1, 1) * .5, dt); f.phase += dt * (1.5 + s.dark * 2); this.place(i, f, 0); }); this.ink.update(dt);
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ air: 0, dark: 0, white: 0, sway: 0, step: 0, sd: 0 })), G = ground(this.world), L = f.len, J = ss(0, 1, s.air), t = this.t, c = Math.cos(f.yaw), q = -Math.sin(f.yaw), n = G.normal(f.p.x, f.p.z, L * .14, N1); n.lerp(UP, .35 + J * .65).normalize();
    const back = D.set(-c, 0, -q); if (J > .01 && f.v.lengthSq() > 1e-5) back.lerp(X.copy(f.v).normalize(), J * .9).normalize();
    // head and mantle
    let el = lerp(.62, 0, J); const p = this.hp[0].copy(f.p).addScaledVector(n, L * .012 * (1 - J)), st = L * .43 / (HN - 1), side = X.crossVectors(back, UP).normalize().clone();
    for (let k = 1; k < HN; k++) { const e = k / (HN - 1); el -= (1 - J) * (.055 + .09 * e) - .02 * Math.sin(f.phase * .5 + e * 2) * (1 - J) * e; const yw = (s.sway * .10 + .02 * Math.sin(t * .31 + s.sd * 9)) * (1 - J); back.applyAxisAngle(UP, yw); p.addScaledVector(back, 0); this.hp[k].copy(this.hp[k - 1]).addScaledVector(back, st * Math.cos(el)).addScaledVector(J > .5 ? UP : n, st * Math.sin(el)); const gy = G.y(this.hp[k].x, this.hp[k].z) + L * headR(e) * .72; if (this.hp[k].y < gy) this.hp[k].y = gy; }
    this.bones.chain(0, this.hp, Y1.copy(n).lerp(UP, J), L); const hd = D2.copy(this.hp[2]).sub(this.hp[0]).normalize();
    for (let k = 0; k < ARMS; k++) { const a = (k + .5) / ARMS * Math.PI * 2, ph = k * 2.399 + s.sd * 20, seg = L * ARM / (AN - 1); // a arm towards +z is on the animal's right
      let dir = Math.atan2(q, c) + a; const P = this.pts, U = this.ups; const reach = 1 + .16 * Math.sin(s.step * 2 + k * 2.1) * (1 - J); let px = f.p.x + Math.cos(dir) * L * .036, pz = f.p.z + Math.sin(dir) * L * .036, py = f.p.y; P[0].set(px, py, pz).addScaledVector(n, 0); P[0].y -= (n.x * (px - f.p.x) + n.z * (pz - f.p.z)) / Math.max(.4, n.y); py = P[0].y;
      const curl = Math.sin(ph) > 0 ? 1 : -1, act = .5 + .5 * Math.sin(t * .13 + ph), kb = -.55 * Math.sin(a) * (1 - .5 * act) / AN; // arms sweep back as the body moves on
      for (let e = 1; e < AN; e++) { const u = e / (AN - 1); dir += kb * 1.3 + (.10 * Math.sin(u * 7 - t * .42 + ph) + .05 * Math.sin(u * 15 - t * .7 + ph * 2)) * ss(.12, .5, u) + curl * (.10 + .28 * act) * ss(.62, 1, u); const nx = px + Math.cos(dir) * seg * reach, nz = pz + Math.sin(dir) * seg * reach, r = L * armR(u) * .78, lift = L * (.05 * Math.exp(-e * e / 7) + .10 * ss(.55, 1, u) * act * (.4 + .6 * Math.sin(t * .23 + ph * 3)) * ss(0, 1, act)); const gy = Math.max(G.y(nx, nz), G.y((nx + px) / 2, (nz + pz) / 2)) + r + lift; X.set(nx - px, gy - py, nz - pz); if (X.y < -seg * 2.4) X.y = -seg * 2.4; X.setLength(seg * reach); px += X.x; py += X.y; pz += X.z; P[e].set(px, py, pz); }
      if (J > .001) { const rx = side, ry = Y1.crossVectors(rx, hd).normalize(), ca = Math.cos(a + 1.57), sa = Math.sin(a + 1.57), pulse = .5 + .5 * Math.sin(f.phase * 1.3); for (let e = 0; e < AN; e++) { const u = e / (AN - 1), rr = L * (.036 + (.05 + .05 * pulse) * Math.sin(Math.min(1, u * 1.35) * Math.PI) * (1 - .4 * u) + .02 * u), wob = L * .035 * u * u, w1 = Math.sin(u * 5 - t * 1.7 + ph), w2 = Math.cos(u * 4 - t * 1.4 + ph); X.copy(f.p).addScaledVector(hd, -u * ARM * L * .97).addScaledVector(rx, ca * rr + w1 * wob).addScaledVector(ry, sa * rr + w2 * wob); P[e].lerp(X, J); } }
      for (let e = 0; e < AN; e++) { const u = e / (AN - 1); U[e].copy(e < 3 ? n : UP); if (J < .99 && e >= 3) { G.normal(P[e].x, P[e].z, L * .05, U[e]); U[e].lerp(UP, .3); } X.copy(P[e]).sub(f.p); X.addScaledVector(hd, -X.dot(hd)); if (J > .01) U[e].lerp(X.normalize(), J); if (u > .6) { X.set(Math.cos(dir + curl * 1.57), .25, Math.sin(dir + curl * 1.57)); U[e].addScaledVector(X, -ss(.6, 1, u) * act * .8); } U[e].normalize(); }
      this.bones.chain(HN + k * AN, P, U, L); }
    this.flag(i, s.white, s.dark, s.sd, f.phase);
  }
  override poke(i: number, eye: THREE.Vector3) { const f = this.fish[i], s = this.st(f, () => ({})), w = this.world, away = f.p.x > eye.x ? 1 : -1, sx = f.p.x + away * f.len * 2.4; f.react = 5; f.mood = 'dart'; s.jet = 2.6; s.white = 1; f.target.set(clamp(sx > w.max.x || sx < w.min.x ? f.p.x - away * f.len * 2.4 : sx, w.min.x + f.len * .3, w.max.x - f.len * .3), Math.min(w.max.y - f.len * .4, f.p.y + f.len * 1.1), clamp(f.p.z - f.len * .2, w.min.z, w.max.z)); f.v.set(0, f.len * .4, 0); this.ink.puff(f.p, X.set(-away * f.len * .25, f.len * .25, f.len * .1), f.len * .42, 120, .85); return f; }
  override startle(p: THREE.Vector3, r: number) { this.fish.forEach(f => { if (f.p.distanceTo(p) < r) { const s = this.st(f, () => ({})); s.white = Math.max(s.white ?? 0, .6); s.rest = 0; } }); }
}
const X = V(), Y1 = V(), N1 = V(), D = V(), D2 = V();
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
MAKERS.octopus = Octopus as unknown as typeof Shoal;
registerSpecies({ id: 'octopus', name: 'Giant Pacific octopus', latin: 'Enteroctopus dofleini', shape: 'body', group: 'Octopus and relatives', cm: 170, water: 'salt', temp: [7, 16], diet: 'meat', temper: 'predator', speed: .1, zone: [0, .3] });

// ---------- Common cuttlefish ----------
const CN = 14, CA = 8, CB = 9, cutW = curve([[0, .060], [.06, .088], [.16, .096], [.22, .098], [.30, .128], [.50, .142], [.70, .128], [.88, .078], [.97, .034], [1, .004]]), cutH = curve([[0, .046], [.08, .066], [.18, .068], [.26, .070], [.40, .086], [.60, .082], [.80, .056], [.95, .022], [1, .003]]);
class Cuttlefish extends Sculpted {
  protected readonly nb = CN + CA * CB; private ink = new Cloud('#120b08', 260, 9, .75); private pts = Array.from({ length: CN }, () => V()); private ap = Array.from({ length: CB }, () => V());
  protected skin() {
    const R = new Bones(this.nb), b: THREE.Vector3[] = []; for (let i = 0; i < CN; i++) b.push(V(.18 - i / (CN - 1) * .68, 0, 0)); R.chain(0, b, UP); for (let k = 0; k < CA; k++) { const p = []; for (let i = 0; i < CB; i++) p.push(V(.17 + i / (CB - 1) * .32, -.01 + this.arm(k)[1], this.arm(k)[0])); R.chain(CN + k * CB, p, UP); }
    const S = new Skin(R), top = rgb('#a88560'), low = rgb('#e6ddcc'), mid = rgb('#b89a78');
    S.tube({ b0: 0, b1: CN - 1, rings: 80, sides: 56, part: 0, r: (t, a) => { const s = Math.sin(a), lip = ss(.232, .262, t) * ss(.36, .29, t) * .012 * ss(-.5, .5, s); return [cutH(t) * (s < 0 ? .72 : 1) + lip, cutW(t) + lip * .6]; }, c: (_t, a) => mixc(mixc(low, mid, ss(-.55, -.1, Math.sin(a))), top, ss(-.15, .45, Math.sin(a))) });
    // the skirt: one long rippling fin down each side
    for (const z of [1, -1]) for (const side of [1, -1]) S.grid(90, 6, 2, (u, v) => { const t = lerp(.27, .995, u), w = .052 * Math.sin(Math.min(1, u * 1.02 + .02) * Math.PI) ** .35 * (u > .97 ? .8 : 1); return { b: t * (CN - 1), o: [-v * .01, -cutH(t) * .06 + side * .0018 * (1 - v), z * (cutW(t) * .97 + v * w)], c: mixc(side > 0 ? top : low, low, v * .5), u: u + (z > 0 ? 2 : 0), v }; });
    for (const z of [1, -1]) { S.ball({ b: 1.75, at: [0, .018, z * .072], r: [.044, .037, .030], part: 0, c: mid, axis: [0, .15, z], seg: 16 }); S.ball({ b: 1.75, at: [0, .015, z * .0835], r: [.0255, .0235, .0215], part: 4, c: low, axis: [0, .08, z], seg: 16 }); }
    for (let k = 0; k < CA; k++) S.grid(30, 12, 1, (u, v) => { const a = v * 6.2832, r = lerp(.026, .0035, u ** .85) * (u > .985 ? .4 : 1); return { b: CN + k * CB + u * (CB - 1), o: [0, Math.sin(a) * r * 1.25, Math.cos(a) * r * .85], c: mixc(mid, top, ss(-.2, .5, Math.sin(a))), u, v }; });
    return S;
  }
  private arm(k: number): [number, number] { const side = k % 2 ? 1 : -1, row = k >> 1; return [side * [.013, .034, .044, .030][row], [.030, .018, -.006, -.026][row]]; }
  protected look() { return { rough: .5, coat: .2, bump: .003, back: .22,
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
    finish: `if(part > 3.5) roughnessFactor = .07;`, alpha: `if(vPart > 1.5 && vPart < 2.5) diffuseColor.a = 1.;` }; }
  override async load() { await super.load(); this.mesh.add(this.ink.mesh); return this; }
  override update(dt: number, others: Shoal[]) { super.update(dt, others); this.ink.update(dt); }
  protected override pose(i: number, f: Fish, rate: number) {
    const s = this.st(f, () => ({ white: 0, dark: 0, sd: this.r(), jet: 0, ph: 0, lift: 0, yaw: f.yaw })), dt = this.dt, L = f.len; s.white = Math.max(0, s.white - dt * .9); s.dark += ((f.react > 0 ? .8 : 0) - s.dark) * dt * (f.react > 0 ? 1.5 : .4);
    if (s.jet > 0) { s.jet -= dt; f.p.addScaledVector(X.set(-Math.cos(s.yaw), .12, Math.sin(s.yaw)), dt * L * 2.6 * Math.max(0, s.jet)); f.p.clamp(this.world.min, this.world.max); f.yaw = s.yaw; }
    s.ph += dt * (1.6 + f.v.length() / L * 2.5); F.at(f, rate * -.12, f.pitch * .5);
    for (let k = 0; k < CN; k++) { const u = k / (CN - 1); F.pt(.18 - u * .68, .006 * Math.sin(this.t * 1.1 + s.sd * 9 - u * 2), f.bend * .12 * (u - .3) * Math.abs(u - .3) * 2, this.pts[k]); } this.bones.chain(0, this.pts, F.dir(0, 1, 0, Y1), L);
    s.lift += (Math.max(ss(.55, .95, Math.sin(this.t * .17 + s.sd * 12)), f.react > 0 ? 1 : 0) - s.lift) * dt * 1.2;
    for (let k = 0; k < CA; k++) { const [z, y] = this.arm(k), row = k >> 1, up = row === 0 ? s.lift : 0; for (let e = 0; e < CB; e++) { const u = e / (CB - 1), w = Math.sin(this.t * 1.3 + k * 1.7 - u * 2.2) * .008 * u; F.pt(.165 + u * (.30 - row * .02) - up * u * u * .16, y * (1 - u * .55) - .055 * u * u + up * u * .20 + w, z * (1 - u * .35) + w * .8 + up * z * u * 1.4, this.ap[e]); } this.bones.chain(CN + k * CB, this.ap, F.dir(0, 1, 0, Y1), L); }
    this.flag(i, s.white, s.dark, s.sd, s.ph);
  }
  override poke(i: number, eye: THREE.Vector3) { const f = super.poke(i, eye), s = this.st(f, () => ({})); f.scare = 0; f.react = 3; f.mood = 'dart'; s.white = 1; s.jet = 1; s.yaw = f.yaw; f.target.copy(f.p); f.next = 3; this.ink.puff(F.at(f).pt(.25, -.03, 0), F.dir(L0 * f.len * .5, 0, 0), f.len * .55, 110, .7); return f; }
}
const L0 = 1;
MAKERS.cuttlefish = Cuttlefish as unknown as typeof Shoal;
registerSpecies({ id: 'cuttlefish', name: 'Common cuttlefish', latin: 'Sepia officinalis', shape: 'body', group: 'Octopus and relatives', cm: 42, water: 'salt', temp: [12, 25], diet: 'meat', temper: 'predator', speed: .22, zone: [.08, .45], school: .25 });
