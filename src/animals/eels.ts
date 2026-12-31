import * as THREE from 'three';
import { type Fish, MAKERS, NOISE, type Shoal, patch, registerSpecies } from '../engine/index.ts';
import { Bones, type Look, Sculpted, Skin, type V3, clamp, curve, front, ground, lerp, mixc, rgb, ss } from './shared/sculpt.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y1 = V(), UP = V(0, 1, 0);
const eye = (iris: string, pupil: number) => `{ float r = length(vU); vec3 e = ${iris}*(.75+.45*n3(vec3(atan(vU.y,vU.x)*4.,r*8.,1.))); e = mix(e, vec3(.003), smoothstep(${(pupil + .05).toFixed(2)},${(pupil - .04).toFixed(2)},r)); diffuseColor.rgb = mix(e, vColor.rgb*.45, smoothstep(.82,.93,r)); h = 0.; }`;

// ---------- Green moray ----------
// The chain starts at the snout and runs back, so +x points to the tail.
const MN = 44, JAW = MN, GAPE = .095; // share of the length that is mouth
const mH = curve([[0, .010], [.012, .019], [.045, .027], [.085, .037], [.12, .050], [.17, .058], [.25, .054], [.45, .047], [.70, .034], [.90, .017], [1, .003]]), mW = curve([[0, .008], [.012, .014], [.045, .019], [.085, .027], [.13, .034], [.18, .035], [.30, .032], [.60, .025], [.90, .010], [1, .002]]);
class Moray extends Sculpted {
  protected readonly nb = MN + 1; protected override readonly moves = true; private pts = Array.from({ length: MN }, () => V()); private holes?: THREE.InstancedMesh; private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion();
  protected skin() {
    const R = new Bones(this.nb), p: THREE.Vector3[] = []; for (let i = 0; i < MN; i++) p.push(V(.5 - i / (MN - 1), 0, 0)); R.chain(0, p, UP); const hb = GAPE * (MN - 1); R.set(JAW, R.pos(Math.round(hb)), R.rot(0), 1); const hinge = Math.round(hb) / (MN - 1);
    const S = new Skin(R), g = rgb('#98a336'), d = rgb('#64722a'), y = rgb('#bdbb58'), mouth = rgb('#c9a08a');
    const lip = (t: number) => -.10 * mH(t) - .004 * ss(0, .06, t); // height of the mouth line
    S.tube({ b0: 0, b1: MN - 1, rings: 170, sides: 40, part: 0, pow: .92, r: (t, a) => { const s = Math.sin(a), m = ss(hinge + .004, hinge - .018, t); return [s < 0 ? lerp(mH(t), Math.max(.002, -lip(t) + .002), m) : mH(t), mW(t)]; }, c: (t, a) => { const s = Math.sin(a), m = ss(hinge + .002, hinge - .012, t); return s < -.25 && m > .5 ? mouth : mixc(mixc(g, d, ss(0, 1, s) * .6), y, ss(0, -.9, s) * .6); } });
    // lower jaw, hinged behind the eye
    S.grid(34, 30, 1, (u, v) => { const a = v * 6.2832, t = lerp(hinge + .014, .004, u), s = Math.sin(a), k = u > .9 ? Math.sqrt(1 - ((u - .9) / .1) ** 2 * .96) : u < .12 ? ss(-.03, .12, u) : 1, w = mW(t) * .94 * k, low = (mH(t) * .74 + lip(t) * .2) * k; return { b: JAW, o: [t - hinge, lip(t) - .002 + (s < 0 ? s * low : s * .0035), Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .9 * w], c: s > .15 ? mouth : mixc(g, y, .55), u, v }; });
    // back fin from head to tail tip, joining the lower fin
    for (const [t0, up, h] of [[.13, 1, .036], [.46, -1, .020]] as const) S.grid(110, 5, 2, (u, v) => { const t = lerp(t0, 1, u), k = Math.min(1, u * 6) * (1 - .35 * u); return { b: t * (MN - 1), o: [v * .012, up * (mH(t) * .92 + v * h * k), 0], c: mixc(d, g, v), u: t, v }; });
    const tooth = (b: number, at: V3, len: number, up: number) => S.grid(3, 5, 3, (u, v) => { const a = v * 6.2832, r = .0017 * (1 - u); return { b, o: [at[0] + Math.cos(a) * r + u * len * .35, at[1] + up * len * u, at[2] + Math.sin(a) * r], c: rgb('#f2efe0'), u, v }; });
    for (let i = 0; i < 9; i++) { const t = .008 + i * .0082; for (const z of [1, -1]) { tooth(t * (MN - 1), [0, lip(t), z * mW(t) * .80], .0085 + (i < 3 ? .004 : 0), -1); tooth(JAW, [t + .003 - hinge, lip(t), z * mW(t) * .76], .0080 + (i < 3 ? .003 : 0), 1); } }
    for (const z of [1, -1]) { S.ball({ b: .052 * (MN - 1), at: [0, .012, z * .0165], r: [.0098, .0094, .0068], part: 4, c: d, axis: [0, .15, z], seg: 12 }); S.grid(6, 8, 0, (u, v) => { const a = v * 6.2832, r = .0032 * (1 - u * .35); return { b: .006 * (MN - 1), o: [-u * .013, .008 + Math.sin(a) * r + u * .005, z * (.009 + u * .003) + Math.cos(a) * r], c: y, u: .02, v }; });
      S.ball({ b: .150 * (MN - 1), at: [0, -.008, z * .0325], r: [.0075, .0058, .0028], part: 5, c: rgb('#1a1c0a'), axis: [0, 0, z], seg: 8 }); }
    return S;
  }
  protected look(): Look { return { rough: .42, coat: .35, bump: .0018, back: .12,
    move: `if(part > 1.5 && part < 2.5) o.z += aU.y*.008*sin(aU.x*55. - uTime*3.5 + vS.z*9.);`,
    color: `{ vec3 q = vR; float f = n3(q*170.), b = n3(q*vec3(34.,46.,46.)+vS.z*9.); if(part < 2.5){ bool gum = vColor.r > vColor.g*1.15; vec3 c = vColor.rgb; if(!gum){ c *= (.62+.5*f)*(.72+.55*b); c = mix(c, c*vec3(.42,.46,.36), smoothstep(.55,.72,n3(q*78.+3.))*.6); h = f*.35 + b*.4; } else { c *= .5+.5*f; h = f*.6; } diffuseColor.rgb = c; }
      else if(part > 3.5 && part < 4.5) ${eye('vec3(.80,.76,.42)', .34)} }`,
    finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .06;` }; }
  override async load() { await super.load(); const m = patch(new THREE.MeshStandardMaterial({ color: '#04060a', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, envMapIntensity: 0 }), { key: 'den', vertexHead: 'varying vec3 vOP;', vertex: 'vOP = position;', fragmentHead: `varying vec3 vOP; ${NOISE}`, alpha: `{ float r = length(vOP.xy); float a = atan(vOP.y,vOP.x); r += (n3(vec3(cos(a)*2.,sin(a)*2.,3.))-.5)*.5; diffuseColor.a = smoothstep(.95,.50,r)*.93; }` });
    this.holes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 12).scale(1, 1, .30), m, this.cap); this.holes.frustumCulled = false; this.holes.count = 0; this.holes.renderOrder = 1; this.mesh.add(this.holes); return this; }
  /** A hollow in the rock that faces the viewer. */
  private den(f: Fish, s: Record<string, number>) {
    const w = this.world, Fz = front(w), L = f.len, H = w.max.y - w.min.y; let best = -1e9; s.den = 0; if (!w.rocks?.length) return;
    for (let i = 0; i < 420; i++) { const x = lerp(w.min.x, w.max.x, .08 + this.r() * .84), y = w.min.y + H * (.03 + this.r() * .42), z = Fz.y(x, y); if (z < w.min.z * .75 || z > w.max.z + 1.5 || y < w.floor(x, z) + L * .10) continue; const e = L * .10, n = Math.min(Fz.y(x - e, y), Fz.y(x + e, y), Fz.y(x, y + e), Fz.y(x, y - e)); if (n < -20 || z - n > L * .5) continue; const hollow = (Fz.y(x - e, y) + Fz.y(x + e, y) + Fz.y(x, y + e) + Fz.y(x, y - e)) / 4 - z; let v = clamp(hollow / L, -.1, .12) * 14 + (z - w.min.z) / (w.max.z - w.min.z) * 1.6; for (const o of this.fish) { const t = o === f ? null : this.peek(o); if (t?.den) v -= Math.max(0, 1 - Math.hypot(t.x - x, t.y - y) / (L * 1.2)) * 6; } if (v > best) { best = v; s.den = 1; s.x = x; s.y = y; s.z = z; const g = L * .12; X.set(Fz.y(x - g, y) - Fz.y(x + g, y), Fz.y(x, y - g) - Fz.y(x, y + g), 2 * g).normalize(); X.z = Math.max(X.z, .75); X.y = clamp(X.y, -.2, .45); X.normalize(); s.nx = X.x; s.ny = X.y; s.nz = X.z; } }
  }
  protected override walk(dt: number, others: Shoal[]) {
    const roam: Fish[] = [], M = new THREE.Matrix4(); this.fish.forEach((f, i) => { const s = this.st(f, () => { const s: Record<string, number> = { sd: this.r(), out: .5, gape: 0, tail: 0 }; this.den(f, s); return s; }); if (!s.den) { roam.push(f); return; }
      f.react = Math.max(0, f.react - dt); if (!f.react) f.mood = ''; f.scare = Math.max(0, f.scare - dt); const calm = .30 + .13 * Math.sin(this.t * .13 + s.sd * 20) + .03 * Math.sin(this.t * .47 + s.sd * 9), want = f.react > 0 ? .015 : calm; s.out += (want - s.out) * Math.min(1, dt * (f.react > 0 ? 9 : .55));
      f.p.set(s.x + s.nx * s.out * f.len * .7, s.y + s.ny * s.out * f.len * .7, s.z + s.nz * s.out * f.len * .7); this.place(i, f, 0); if (this.holes) { this.q.setFromUnitVectors(X.set(0, 0, 1), Y1.set(s.nx, s.ny, s.nz)); this.holes.setMatrixAt(i, M.compose(X.set(s.x, s.y, s.z).addScaledVector(Y1, -f.len * .01), this.q, new THREE.Vector3(1, 1, 1).multiplyScalar(f.len * .105))); } });
    if (roam.length) Object.getPrototypeOf(Sculpted.prototype).update.call(this, dt, others); // no rocks here: swim like any other fish
    if (this.holes) { this.holes.count = roam.length ? 0 : this.fish.length; this.holes.instanceMatrix.needsUpdate = true; }
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ sd: 0, den: 0 })), L = f.len, t = this.t, st = L / (MN - 1), P = this.pts; let sc: number | ((k: number) => number) = L;
    if (s.den) { // built from the den outwards: straight out, then a lazy S towards the open water
      const n = X.set(s.nx, s.ny, s.nz).clone(), side = V().crossVectors(UP, n).normalize(), up = V().crossVectors(n, side), out = s.out, vis = Math.round((out + .16) * (MN - 1)), look = Math.sin(t * .19 + s.sd * 11) * .9 + Math.sin(t * .07 + s.sd * 5) * .6, lift = .35 + .3 * Math.sin(t * .15 + s.sd * 17), p = V(s.x, s.y, s.z).addScaledVector(n, -.16 * L), d = V(); let a = 0, b = 0;
      for (let k = vis; k >= 0; k--) { const u = clamp((vis - k) * st / L - .16, 0, 1) / Math.max(.08, out); P[Math.min(k, MN - 1)].copy(p); if (u > 0) { a += (look * .115 * Math.cos(u * 2.6)) + .012 * Math.sin(t * .9 - u * 3 + s.sd * 9); b += .06 * lift * Math.cos(u * 2.9) + .008 * Math.sin(t * .7 + u * 2); } d.copy(n).multiplyScalar(Math.cos(a) * Math.cos(b)).addScaledVector(side, Math.sin(a) * Math.cos(b)).addScaledVector(up, Math.sin(b)); p.addScaledVector(d, st); }
      for (let k = vis + 1; k < MN; k++) P[k].set(s.x, s.y, s.z).addScaledVector(n, -(.16 + (k - vis) * .0005) * L); sc = k => k > vis - 1 ? .002 : L; f.yaw = Math.atan2(-(P[0].z - P[3].z), P[0].x - P[3].x); f.pitch = 0;
    } else { s.tail = (s.tail ?? 0) + this.dt * (2.2 + f.v.length() / L * 7); const c = Math.cos(f.yaw), q = -Math.sin(f.yaw); for (let k = 0; k < MN; k++) { const u = k / (MN - 1), w = (.018 + .075 * u) * Math.sin(u * 9 - s.tail) + f.bend * .5 * (u - .3) * u; P[k].set(f.p.x + (c * (.5 - u) - -q * w * -1) * L, f.p.y + (Math.sin(f.pitch) * (.5 - u) + .01 * Math.sin(u * 5 - s.tail * .5)) * L, f.p.z + (q * (.5 - u) + c * w) * L); } }
    this.bones.chain(0, P, UP, sc); const hb = Math.round(GAPE * (MN - 1)), g = .10 + .08 * Math.sin(t * 1.5 + s.sd * 9) + (f.react > 0 ? 0 : .22 * ss(.8, 1, Math.sin(t * .29 + s.sd * 13)));
    this.bones.rot(hb - 1, this.q).multiply(this.q2.setFromAxisAngle(X.set(0, 0, 1), Math.max(.02, g))); this.bones.set(JAW, this.bones.pos(hb, Y1), this.q, L); this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number, eye: THREE.Vector3) { const f = this.fish[i], s = this.st(f, () => ({ den: 0 })); if (!s.den) return super.poke(i, eye); f.react = 4.5; f.mood = 'tuck'; return f; }
  override startle(p: THREE.Vector3, r: number) { this.fish.forEach(f => { if (f.p.distanceTo(p) < r) f.react = Math.max(f.react, 2.2); }); }
}
MAKERS.moray = Moray as unknown as typeof Shoal;
registerSpecies({ id: 'moray', name: 'Green moray eel', latin: 'Gymnothorax funebris', shape: 'body', group: 'Unusual fish', cm: 180, water: 'salt', temp: [22, 29], diet: 'meat', temper: 'predator', speed: .22, zone: [.03, .3] });

// ---------- Spotted garden eel ----------
const GN = 22, gR = curve([[0, .004], [.008, .0085], [.03, .0125], [.07, .0135], [.4, .0130], [1, .012]]);
class GardenEels extends Sculpted {
  protected readonly nb = GN; protected override readonly moves = true; private pts = Array.from({ length: GN }, () => V()); private cx = 0; private cz = 0; private found = false;
  protected skin() {
    const R = new Bones(GN), p: THREE.Vector3[] = []; for (let i = 0; i < GN; i++) p.push(V(-i / (GN - 1), 0, 0)); R.chain(0, p, UP); const S = new Skin(R), w = rgb('#e9e2cf'), dk = rgb('#1d1712');
    S.tube({ b0: 0, b1: GN - 1, rings: 90, sides: 18, part: 0, r: (t, a) => [gR(t) * (t < .012 ? .85 : 1), gR(t) * (Math.sin(a) < 0 ? .95 : 1)], c: () => w });
    S.grid(50, 3, 2, (u, v) => { const t = lerp(.07, .8, u); return { b: t * (GN - 1), o: [0, gR(t) * .9 + v * .008 * Math.min(1, u * 8), 0], c: w, u, v }; });
    for (const z of [1, -1]) { S.ball({ b: .017 * (GN - 1), at: [0, .0035, z * .0082], r: [.0062, .0060, .0042], part: 4, c: dk, axis: [0, 0, z], seg: 10 }); S.grid(3, 4, 0, (u, v) => ({ b: .058 * (GN - 1), o: [u * .012, (v - .5) * .010 * (.4 + u), z * (.0125 + u * .004)], c: w, u, v })); }
    return S;
  }
  protected look(): Look { return { rough: .5, coat: .2, bump: .001, back: .2,
    color: `{ vec3 q = vR; float f = n3(q*300.); if(part < 2.5){ vec3 c = vColor.rgb*(.8+.3*f); vec3 e = vec3(floor(vU.x*0.)); vec2 g = vec2(-q.x*95., vU.y*9.); vec2 id = floor(g); float ds = 9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 k = id+vec2(x,y); vec2 r = vec2(h31(vec3(k.x,mod(k.y,9.),1.)), h31(vec3(k.x,mod(k.y,9.),2.))); ds = min(ds, length(k+.2+r*.6-g)/(.55+r.x*.5)); } c = mix(c, vec3(.07,.05,.045), smoothstep(.42,.30,ds)); float big = min(length(vec2(-q.x-.085, (abs(fract(vU.y+.25)-.5)-.25)*.05)), length(vec2(-q.x-.36,(abs(fract(vU.y+.25)-.5)-.25)*.05))); c = mix(c, vec3(.05,.04,.035), smoothstep(.0125,.0105,big)); if(part > .5) c = vec3(.75,.72,.62); if(-q.x < .032){ float m = abs(q.y+.0035+q.x*.09); c = mix(c, vec3(.12,.09,.08), smoothstep(.0011,.0005,m)*step(-q.x,.024)); } diffuseColor.rgb = c; } else ${eye('vec3(.72,.66,.45)', .56)} }`,
    finish: `if(part > 3.5) roughnessFactor = .06;` }; }
  /** Open sand near the front, clear of rock. */
  private meadow() { const w = this.world, G = ground(w); let best = -1e9; for (let i = 0; i < 80; i++) { const x = lerp(w.min.x, w.max.x, .15 + this.r() * .7), z = lerp(w.min.z, w.max.z, .45 + this.r() * .5); let v = (z - w.min.z) / (w.max.z - w.min.z) - Math.abs(x) / (w.max.x - w.min.x) * .6; for (let k = 0; k < 12; k++) { const a = k * 2.4, r = Math.sqrt((k + .5) / 12) * 1.8; if (G.y(x + Math.cos(a) * r * 1.6, z + Math.sin(a) * r) > w.floor(x + Math.cos(a) * r * 1.6, z + Math.sin(a) * r) + .05) v -= .5; } if (v > best) { best = v; this.cx = x; this.cz = z; } } this.found = true; }
  protected override walk(dt: number, others: Shoal[]) {
    if (!this.found) this.meadow(); const w = this.world, G = ground(w), big: Fish[] = []; for (const o of others) if (o !== (this as unknown as Shoal)) for (const g of o.fish) if (g.len > .9 && Math.hypot(g.p.x - this.cx, g.p.z - this.cz) < 5 + g.len) big.push(g);
    this.fish.forEach((f, i) => { const s = this.st(f, () => { const s: Record<string, number> = { sd: this.r(), up: .5, hide: 0 }; for (let k = 0; k < 40; k++) { const a = this.r() * 6.283, r = Math.sqrt(this.r()) * f.len * (.55 + .36 * Math.sqrt(this.fish.length)); s.x = this.cx + Math.cos(a) * r * 1.7; s.z = this.cz + Math.sin(a) * r; if (G.y(s.x, s.z) < w.floor(s.x, s.z) + .04 && this.fish.every(o => { const q = this.peek(o); return o === f || q.x === undefined || Math.hypot(q.x - s.x, q.z - s.z) > f.len * .34; })) break; } return s; });
      f.react = Math.max(0, f.react - dt); if (!f.react) f.mood = ''; f.scare = 0; const y = w.floor(s.x, s.z); let fear = f.react > 0 ? 1 : 0; for (const g of big) { const d = Math.hypot(g.p.x - s.x, g.p.y - y, g.p.z - s.z); fear = Math.max(fear, ss(g.len * 1.0 + f.len * 1.6, g.len * .5 + f.len * .6, d)); }
      s.hide += (fear - s.hide) * Math.min(1, dt * (fear > s.hide ? 7 : .5)); s.up = lerp(.52 + .16 * Math.sin(this.t * .1 + s.sd * 30), .0, s.hide); f.p.set(s.x, y + s.up * f.len * .6, s.z); f.yaw = 0; f.pitch = 0; this.place(i, f, 0); });
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ sd: 0, up: .5, x: 0, z: 0, hide: 0 })), L = f.len, t = this.t, y0 = this.world.floor(s.x, s.z), P = this.pts, st = L / (GN - 1), vis = Math.max(.001, s.up), n0 = vis * (GN - 1); let a = 0, b = 0; // grow upwards from the burrow, leaning into the current with a hooked neck
    const face = .35 * Math.sin(t * .21 + s.sd * 9) + (s.sd - .5) * .7, p = V(s.x, y0 - (1 - vis) * L, s.z); for (let k = GN - 1; k >= 0; k--) { const h = clamp((n0 - k) / n0, 0, 1); P[k].copy(p); const e = k / n0; if (k < n0) { a += (.11 * Math.sin(t * .8 + s.sd * 4 + s.x * .8 - h * 2.4) * (1 - h) * 1.3 - .05 * (1 - h) + ss(.40, .02, e) * .62 * (1 - s.hide)) * 11 / Math.max(6, n0); b += .06 * Math.sin(t * .6 + s.sd * 6 - h * 2) * (1 - h); } X.set(Math.sin(a) * Math.cos(face), Math.cos(a), -Math.sin(a) * Math.sin(face) + Math.sin(b)).normalize(); p.addScaledVector(X, st); }
    this.bones.chain(0, P, Y1.set(-.1, 1, 0).addScaledVector(X, 0), L); this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) { const f = this.fish[i]; f.react = 5; f.mood = 'tuck'; this.startle(f.p, f.len * 1.8); return f; }
  override startle(p: THREE.Vector3, r: number) { this.fish.forEach(f => { const d = f.p.distanceTo(p); if (d < r) f.react = Math.max(f.react, 3 + this.r() * 2.5); }); }
}
MAKERS.gardeneel = GardenEels as unknown as typeof Shoal;
registerSpecies({ id: 'gardeneel', name: 'Spotted garden eel', latin: 'Heteroconger hassi', shape: 'body', group: 'Unusual fish', cm: 38, water: 'salt', temp: [23, 28], diet: 'plankton', temper: 'calm', speed: .1, zone: [0, .15], school: .1 });
