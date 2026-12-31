import * as THREE from 'three';
import { type Fish, MAKERS, NOISE, type Shoal, patch, registerSpecies } from '../engine/index.ts';
import { Bones, Frame, type Look, Sculpted, Skin, type V3, clamp, curve, ground, lerp, mixc, rgb, ss } from './shared/sculpt.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(), Y1 = V(), F = new Frame();
/** Eye with a dark round pupil in a ring of colour. */
const eye = (iris: string, ring = 'vec3(.8,.7,.45)') => `{ float r = length(vU); vec3 e = ${iris}*(.7+.5*n3(vec3(atan(vU.y,vU.x)*5.,r*9.,1.))); e = mix(e, ${ring}, smoothstep(.07,.02,abs(r-.46))*.7); e = mix(e, vec3(.004), smoothstep(.44,.38,r)); diffuseColor.rgb = mix(e, vColor.rgb*.5, smoothstep(.80,.92,r)); h = 0.; }`;

// ---------- Seahorse ----------
// Body length runs from the crown to the curled tail. Bones: trunk and tail in one chain, then the head.
const SN = 34, HB = 5, TR = .34; // TR: share of the chain that is trunk
const trunkW = curve([[0, .030], [.05, .034], [.12, .050], [.20, .066], [.28, .062], [.35, .040], [.42, .028], [.60, .019], [.80, .011], [1, .0035]]), trunkH = curve([[0, .034], [.05, .042], [.12, .066], [.20, .088], [.27, .086], [.34, .052], [.42, .032], [.60, .021], [.80, .012], [1, .0035]]);
const ringy = (t: number) => t < TR ? t / TR * 11 : 11 + (t - TR) / (1 - TR) * 34;
class Seahorse extends Sculpted {
  protected readonly nb = SN + HB; protected override readonly moves = true; private pts = Array.from({ length: SN }, () => V()); private hp = Array.from({ length: HB }, () => V()); private stalks?: THREE.InstancedMesh;
  /** Trunk and tail in the side plane: x forward, y up. `curl` winds the tail in. */
  private line(curl: number, bend: number, out: THREE.Vector3[], wob = 0) { let a = -1.42, x = 0, y = 0; const st = .86 / (SN - 1); for (let i = 0; i < SN; i++) { out[i].set(x, y, 0); const u = i / (SN - 1); a += u < .10 ? -.10 : u < .30 ? .062 : u < .44 ? -.055 + bend * .04 : lerp(.03, .24, ss(.44, .95, u)) * curl + wob * .01; x += Math.cos(a) * st; y += Math.sin(a) * st; } }
  private head(o: THREE.Vector3, tilt: number, f = (x: number, y: number, v: THREE.Vector3) => v.set(x, y, 0)) { for (let i = 0; i < HB; i++) { const e = i / (HB - 1); f(o.x - .012 + Math.cos(tilt) * e * .21, o.y + .020 + Math.sin(tilt) * e * .21, this.hp[i]); } }
  protected skin() {
    const R = new Bones(this.nb); this.line(1, 0, this.pts); const O = V(); R.chain(0, this.pts, V(1, 0, 0)); this.head(O, -.42); R.chain(SN, this.hp, V(0, 1, 0)); // the trunk's "up" is the belly side
    const S = new Skin(R), c1 = rgb('#d99a2e'), c2 = rgb('#8a4d14'), lt = rgb('#f0cf7e');
    // seven-sided, armoured rings with a knob at each corner
    const plate = (t: number, a: number) => { const k = 7, n = Math.cos(((a / 6.2832 * k + .5) % 1 - .5) * 2 * Math.PI / k) , cr = Math.abs(Math.cos(a * k / 2)) ** 5, r = ringy(t), rr = Math.abs(Math.cos(r * Math.PI)) ** 3; return (1 / Math.max(.8, n)) * (.91 + .06 * rr + .13 * cr * rr * (t < TR + .1 ? 1 : .8)); };
    S.tube({ b0: 0, b1: SN - 1, rings: 276, sides: 42, part: 0, r: (t, a) => { const p = plate(t, a); return [trunkH(t) * p, trunkW(t) * p]; }, y: t => .020 * ss(.06, .2, t) * ss(.36, .26, t), c: (t, a) => { const r = Math.abs(Math.cos(ringy(t) * Math.PI)) ** 6; return mixc(mixc(c1, c2, .25 + .45 * (1 - r)), lt, ss(.2, .9, Math.sin(a)) * .55 * ss(.4, .3, t) + r * .25); } });
    const hw = curve([[0, .018], [.12, .040], [.30, .043], [.44, .030], [.54, .0165], [.75, .0135], [.92, .0165], [.98, .0165], [1, .006]]), hh = curve([[0, .026], [.12, .054], [.28, .058], [.42, .040], [.54, .0215], [.75, .0170], [.92, .0215], [.98, .020], [1, .006]]), b = SN;
    S.tube({ b0: b, b1: b + HB - 1, rings: 60, sides: 32, part: 1, round: .12, r: t => [hh(t), hw(t)], c: (t, a) => mixc(mixc(c1, c2, .2 + .3 * Math.max(0, Math.sin(a))), lt, ss(.5, .8, t) * .3) });
    // crown and brow spines
    const spine = (at: V3, d: V3, len: number, r: number, bn = b + .5) => S.grid(8, 8, 1, (u, v) => { const a = v * 6.2832, q = r * (1 - u * .85) * (1 + .5 * ss(.8, 1, u)) * (u > .99 ? 0 : 1); return { b: bn, o: [at[0] + d[0] * len * u + Math.cos(a) * q, at[1] + d[1] * len * u, at[2] + d[2] * len * u + Math.sin(a) * q], c: mixc(c2, lt, u), u: 0, v }; });
    S.grid(12, 14, 1, (u, v) => { const a = v * 6.2832, q = lerp(.022, .015, u) + .009 * ss(.65, .95, u); return { b: b + .2, o: [.0 + Math.cos(a) * q * (u > .99 ? 0 : 1) - u * .012, .040 + u * .046, Math.sin(a) * q * (u > .99 ? 0 : 1)], c: mixc(c1, c2, .3 + .3 * u), u: 0, v }; });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; spine([-.012 + Math.cos(a) * .020, .082, Math.sin(a) * .020], [Math.cos(a) * .7, .75, Math.sin(a) * .7], .026, .0065, b + .2); }
    for (const z of [1, -1]) { spine([.012, .046, z * .024], [-.15, .9, z * .45], .024, .006, b + 1); spine([-.004, -.034, z * .034], [-.3, -.6, z * .75], .020, .0055, b + 1); S.ball({ b: b + 1, at: [.010, .014, z * .034], r: [.0225, .0215, .0150], part: 1, c: mixc(c1, c2, .4), axis: [0, 0, z], seg: 12 }); S.ball({ b: b + 1, at: [.010, .014, z * .0385], r: [.0165, .0160, .0140], part: 4, c: c2, axis: [0, 0, z], seg: 14 });
      // pectoral fin behind the cheek
      S.grid(8, 10, 3, (u, v) => { const a = lerp(-1.1, 1.0, v), r = .006 + u * .044; return { b: b + .3, o: [-.012 - Math.cos(a) * r * .55, -.006 + Math.sin(a) * r, z * (.036 + u * .020)], c: lt, u, v: v + (z > 0 ? 2 : 0) }; }); }
    // dorsal fin at the small of the back
    S.grid(26, 8, 2, (u, v) => { const t = lerp(.245, .40, u), h = .062 * Math.sin(lerp(.12, .97, u) * Math.PI) ** .6; return { b: t * (SN - 1), o: [v * .012, -trunkH(t) * .82 - v * h, 0], c: lt, u, v }; });
    return S;
  }
  protected look(): Look { return { rough: .6, coat: .1, bump: .0035, back: .2, transparent: true,
    move: `if(part > 1.5 && part < 2.5){ o.z += aU.y*.013*sin(aU.x*15. - uTime*31.); } if(part > 2.5 && part < 3.5){ float v = aU.y > 1.5 ? aU.y-2. : aU.y; o.z += (aU.y > 1.5 ? 1. : -1.)*aU.x*.012*sin(v*9. - uTime*33.); }`,
    color: `{ vec3 q = vR; float f = n3(q*260.), b = n3(q*24.+vS.z*20.); vec3 tint = vS.z < .3 ? vec3(1.,.95,.75) : vS.z < .55 ? vec3(1.05,.48,.30) : vS.z < .8 ? vec3(.62,.50,.42) : vec3(1.0,1.15,.62);
      if(part < 1.5){ vec3 c = vColor.rgb*tint*(.72+.5*f); c = mix(c, c*vec3(.30,.24,.22), smoothstep(.52,.72,b)*.75); c = mix(c, vec3(.92,.88,.74), smoothstep(.20,.10,cell(q*62.+3.))*.75); if(part > .5) c = mix(c, c*.45, smoothstep(.1,.7,sin(vU.x*70.))*step(.5,vU.x)*.5); diffuseColor.rgb = c; h = f*.5 + smoothstep(.35,.1,cell(q*85.))*.6; }
      else if(part < 3.5){ float v = part > 2.5 ? fract(vU.y) : vU.x, e = part > 2.5 ? vU.x : vU.y; float ray = smoothstep(.55,.95,abs(sin(v*(part > 2.5 ? 26. : 48.)))); diffuseColor.rgb = mix(vColor.rgb*tint, vec3(.95,.9,.75), .4); diffuseColor.a = mix(.30, .85, ray)*smoothstep(1.02,.9,e); }
      else ${eye('vec3(.55,.36,.12)')} }`,
    finish: `if(part > 3.5) roughnessFactor = .07;` }; }
  override async load() { await super.load(); const n = this.cap, g = twig(), m = patch(new THREE.MeshStandardMaterial({ color: '#7a3550', roughness: .85 }), { key: 'twig', vertexHead: 'varying vec3 vOP;', vertex: 'vOP = position; { float k = max(position.y,0.); transformed.x += k*k*.05*sin(uTime*.7*(.5+uCurrent*.5)+instanceMatrix[3].x*2.); }', fragmentHead: `varying vec3 vOP; ${NOISE} float h;`, color: `h = smoothstep(.5,.1,cell(vOP*95.)); diffuseColor.rgb *= .5+.5*n3(vOP*20.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.52,.55), h*.45);`, normal: 'normal = bump(normal, -vViewPosition, h*.003, 1.);' });
    this.stalks = new THREE.InstancedMesh(g, m, n); this.stalks.castShadow = this.stalks.receiveShadow = true; this.stalks.frustumCulled = false; this.stalks.count = 0; this.mesh.add(this.stalks); return this; }
  private home(f: Fish, s: Record<string, number>) { const w = this.world, G = ground(w); let best = -1e9; for (let i = 0; i < 30; i++) { const x = lerp(w.min.x, w.max.x, .18 + this.r() * .64), z = lerp(w.min.z, w.max.z, .55 + this.r() * .43), n = G.normal(x, z, f.len * .4); let v = n.y * 3 + (z - w.min.z) / (w.max.z - w.min.z) * 2.5 - G.y(x, z) * .12; for (const o of this.fish) if (o !== f) { const t = this.peek(o); if (t.hx !== undefined) v -= Math.max(0, 1 - Math.hypot(t.hx - x, t.hz - z) / (f.len * 1.6)) * 5; } if (v > best) { best = v; s.hx = x; s.hz = z; s.hy = G.y(x, z); } } s.hs = f.len * (1.5 + this.r() * .5); }
  protected override walk(dt: number) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); this.fish.forEach((f, i) => { const s = this.st(f, () => { const s: Record<string, number> = { hold: 1, wait: 12 + this.r() * 40, sd: this.r(), tuck: 0, yaw: this.r() < .5 ? .3 : 2.8, up: 0 }; this.home(f, s); f.p.set(s.hx, s.hy + s.hs * .8, s.hz); return s; });
      f.react = Math.max(0, f.react - dt); if (!f.react) f.mood = ''; s.tuck += ((f.react > 0 ? 1 : 0) - s.tuck) * dt * (f.react > 0 ? 6 : 1); s.wait -= dt; f.scare = Math.max(0, f.scare - dt);
      if (s.wait < 0) { if (s.hold > .5) { s.hold = 0; s.wait = 10 + this.r() * 14; s.tx = clamp(s.hx + (this.r() - .5) * f.len * 7, this.world.min.x + f.len, this.world.max.x - f.len); s.tz = clamp(s.hz + (this.r() - .5) * f.len * 2, this.world.min.z, this.world.max.z); s.ty = Math.max(ground(this.world).y(s.tx, s.tz) + f.len * (1 + this.r()), s.hy + f.len); } else { s.hold = 1; s.wait = 25 + this.r() * 60; } }
      // the point where the tail grips is half way up the twig
      const face = Math.cos(s.yaw) > 0 ? 1 : -1; if (s.hold) X.set(s.hx - face * f.len * .10, s.hy + s.hs * .56 + f.len * .50, s.hz + f.len * .02); else X.set(s.tx, s.ty, s.tz); X.y += Math.sin(this.t * .8 + s.sd * 9) * f.len * .012; X.x += Math.sin(this.t * .43 + s.sd * 5) * f.len * .02; Y1.copy(X).sub(f.p); const d = Y1.length(), sp = Math.min(f.len * .28, d * .8); f.v.lerp(Y1.setLength(sp + 1e-6), Math.min(1, dt * 1.5)); f.p.addScaledVector(f.v, dt); s.grip = ss(f.len * .35, f.len * .05, d) * s.hold;
      if (d > f.len * .5) s.yaw = X.x > f.p.x ? .25 : 2.9; f.yaw += clamp(Math.atan2(Math.sin(s.yaw + Math.sin(this.t * .11 + s.sd * 20) * .5 - f.yaw), Math.cos(s.yaw + Math.sin(this.t * .11 + s.sd * 20) * .5 - f.yaw)), -.7, .7) * dt; this.place(i, f, 0); if (this.stalks) this.stalks.setMatrixAt(i, M.compose(X.set(s.hx, s.hy - .02 * f.len, s.hz), Q.setFromAxisAngle(Y1.set(0, 1, 0), s.sd * 6.28), Y1.set(s.hs, s.hs, s.hs))); });
    if (this.stalks) { this.stalks.count = this.fish.length; this.stalks.instanceMatrix.needsUpdate = true; }
  }
  protected override pose(i: number, f: Fish) {
    const s = this.st(f, () => ({ tuck: 0, grip: 0, sd: 0, hold: 1 })), t = this.t; F.at(f, 0, -.10 - .22 * (1 - (s.grip ?? 0)) * Math.min(1, f.v.length() / f.len * 5) - s.tuck * .25, f.yaw); this.line(1 + .18 * (s.grip ?? 0) + s.tuck * .35 - .35 * (1 - (s.hold ?? 1)), s.tuck * 1.6 + Math.sin(t * .5 + s.sd * 9) * .12, this.pts, Math.sin(t * .37 + s.sd * 7)); for (const p of this.pts) F.pt(p.x, p.y + .32, p.z + 0, p); const L = f.len;
    this.bones.chain(0, this.pts, F.dir(1, 0, 0, Y1), L); this.head(V(), -.42 - s.tuck * .75 + Math.sin(t * .31 + s.sd * 12) * .13, (x, y, v) => F.pt(x, y + .32, 0, v)); this.bones.chain(SN, this.hp, F.dir(0, 1, 0, Y1), L); this.flag(i, 0, 0, s.sd, 0);
  }
  override poke(i: number) { const f = this.fish[i], s = this.st(f, () => ({})); f.react = 3.2; f.mood = 'tuck'; s.hold = 1; s.wait = 20 + this.r() * 20; return f; }
  override startle(p: THREE.Vector3, r: number) { this.fish.forEach(f => { if (f.p.distanceTo(p) < r) { f.react = Math.max(f.react, 1.5); } }); }
}
/** A sprig of sea fan for the tail to hold. */
function twig() {
  const P: number[] = [], I: number[] = [], add = (p: THREE.Vector3[], r0: number, r1: number) => { const c = new THREE.CatmullRomCurve3(p), g = new THREE.TubeGeometry(c, 22, 1, 8), q = g.getAttribute('position') as THREE.BufferAttribute, b = P.length / 3; for (let i = 0; i < q.count; i++) { const k = Math.floor(i / 9) / 22, o = c.getPointAt(k), r = lerp(r0, r1, k) * (k > .97 ? .5 : 1); P.push(o.x + (q.getX(i) - o.x) * r, o.y + (q.getY(i) - o.y) * r, o.z + (q.getZ(i) - o.z) * r); } g.index!.array.forEach(i => I.push(i + b)); };
  add([V(0, -.05, 0), V(.01, .25, 0), V(-.02, .55, .01), V(.02, .82, 0), V(.0, 1, 0)], .0125, .006); const B: [number, number, number, number][] = [[.18, 1, .20, .30], [.34, -1, .24, .34], [.66, 1, .18, .26], [.78, -1, .14, .20], [.26, -1, .14, .16]]; for (const [y, s, w, h] of B) add([V(0, y, 0), V(s * w * .55, y + h * .18, .02 * s), V(s * w * .9, y + h * .6, .01), V(s * w, y + h, -.02)], .0085, .005);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
MAKERS.seahorse = Seahorse as unknown as typeof Shoal;
registerSpecies({ id: 'seahorse', name: 'Yellow seahorse', latin: 'Hippocampus kuda', shape: 'body', group: 'Unusual fish', cm: 15, water: 'salt', temp: [22, 28], diet: 'plankton', temper: 'calm', speed: .15, zone: [.05, .5] });

// ---------- Leafy sea dragon ----------
const DN = 30, DH = 6, dW = curve([[0, .012], [.05, .017], [.16, .022], [.26, .036], [.36, .040], [.46, .030], [.54, .017], [.75, .010], [1, .002]]), dH = curve([[0, .015], [.05, .022], [.16, .028], [.26, .052], [.35, .058], [.46, .040], [.54, .021], [.75, .012], [1, .002]]);
class SeaDragon extends Sculpted {
  protected readonly nb = DN + DH; private pts = Array.from({ length: DN }, () => V()); private hp = Array.from({ length: DH }, () => V());
  /** Neck, arched body and a tail that hangs and curls, in the side plane. */
  private line(w: number) { let a = Math.PI + .62, x = .20, y = .055; const st = .80 / (DN - 1); for (let i = 0; i < DN; i++) { const u = i / (DN - 1); this.pts[i].set(x, y, 0); a += u < .12 ? -.10 : u < .30 ? -.10 : u < .52 ? .115 + w * .012 : u < .72 ? .045 : -.10 - w * .02; x += Math.cos(a) * st; y += Math.sin(a) * st; } }
  private head(tilt: number) { for (let i = 0; i < DH; i++) { const e = i / (DH - 1); this.hp[i].set(.188 + Math.cos(tilt) * e * .27, .060 + Math.sin(tilt) * e * .27, 0); } }
  protected skin() {
    const R = new Bones(this.nb); this.line(0); R.chain(0, this.pts, V(0, 1, 0)); this.head(-.30); R.chain(DN, this.hp, V(0, 1, 0)); const S = new Skin(R), gold = rgb('#c79a3a'), ol = rgb('#6f6a24'), pale = rgb('#eadfa0'), leaf = rgb('#8a8f2c'), tip = rgb('#6a4a1c');
    S.tube({ b0: 0, b1: DN - 1, rings: 240, sides: 32, part: 0, r: (t, a) => { const r = Math.abs(Math.cos(t * 52 * Math.PI)) ** 3, c = Math.abs(Math.cos(a * 3)) ** 6; const k = .92 + .07 * r + .12 * r * c; return [dH(t) * k, dW(t) * k]; }, c: (t, a) => { const bar = ss(.35, .8, Math.sin(t * 52 * Math.PI * .5)) * ss(.2, .3, t) * ss(.55, .46, t); return mixc(mixc(gold, ol, ss(-.2, .9, Math.sin(a)) * .8), pale, bar * .75); } });
    const hw = curve([[0, .018], [.10, .026], [.26, .025], [.38, .0145], [.6, .0095], [.9, .0115], [.98, .0110], [1, .003]]), hh = curve([[0, .022], [.10, .036], [.24, .034], [.38, .019], [.6, .0125], [.9, .0155], [.98, .014], [1, .003]]);
    S.tube({ b0: DN, b1: DN + DH - 1, rings: 50, sides: 28, part: 1, round: .12, r: t => [hh(t), hw(t)], c: (t, a) => mixc(mixc(gold, ol, ss(-.2, .8, Math.sin(a)) * .7), pale, ss(.45, .55, Math.sin(t * 60)) * .35) });
    for (const z of [1, -1]) { S.ball({ b: DN + .8, at: [.008, .010, z * .0175], r: [.0155, .0150, .0130], part: 1, c: ol, axis: [0, 0, z], seg: 10 }); S.ball({ b: DN + .8, at: [.008, .010, z * .0205], r: [.0118, .0115, .0115], part: 4, c: gold, axis: [0, 0, z], seg: 12 }); }
    // leaves: a stem, then flat lobes that branch from it
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blade = (b: number, at: V3, d: THREE.Vector3, n: THREE.Vector3, len: number, wd: number, u0: number, id: number) => { const s = new THREE.Vector3().crossVectors(d, n).normalize(); for (const f of [1, -1]) S.grid(14, 6, 5, (u, v) => { const w = (v - .5) * 2 * wd * Math.sin(Math.min(1, u * .93 + .07) * Math.PI) ** .7 * (1 + .28 * Math.sin(u * 17 + id) * (v > .5 ? 1 : -1)), c = u * u * len * .25; const k = (j: 0 | 1 | 2) => { const x = 'xyz'[j] as 'x'; return at[j] + d[x] * len * u + s[x] * w + n[x] * (c - Math.abs(w) * .45 + f * .0008); }; return { b, o: [k(0), k(1), k(2)], c: mixc(mixc(leaf, gold, rnd() * .2 + .2 * u), tip, ss(.65, 1, Math.abs(v - .5) * 2) * .6 + ss(.85, 1, u) * .3), u: u0 + u * (1 - u0), v: id }; }); };
    const spray = (b: number, at: V3, dir: V3, len: number, id: number) => { const d = new THREE.Vector3(...dir).normalize(), n = new THREE.Vector3(.35, .2, .9).cross(d).normalize(), side = new THREE.Vector3().crossVectors(d, n).normalize(); 
      S.grid(8, 8, 5, (u, v) => { const a = v * 6.2832, r = .0048 * (1 - u * .5); return { b, o: [at[0] + d.x * len * .75 * u + n.x * Math.cos(a) * r + side.x * Math.sin(a) * r, at[1] + d.y * len * .75 * u + n.y * Math.cos(a) * r + side.y * Math.sin(a) * r, at[2] + d.z * len * .75 * u + n.z * Math.cos(a) * r + side.z * Math.sin(a) * r], c: mixc(gold, ol, .5), u: u * .7, v: id }; });
      for (let k = 0; k < 7; k++) { const e = .32 + k / 6 * .43, sd = k === 6 ? 0 : k % 2 ? 1 : -1, dd = d.clone().addScaledVector(side, sd * (.75 + rnd() * .4)).addScaledVector(n, (rnd() - .5) * .5).normalize(), q = e * len; blade(b, [at[0] + d.x * q, at[1] + d.y * q, at[2] + d.z * q], dd, n, len * (.34 + rnd() * .16) * (k === 6 ? 1.25 : 1), len * .072, e * .7, id + k * .3); } };
    const B = (t: number) => t * (DN - 1); let id = 0; const put = (t: number, up: number, z: number, len: number, back = .5) => { const h = dH(t); spray(B(t), [0, up * h * .9, z * dW(t) * .7], [back, up, z], len, id += 1.7); };
    spray(DN + .5, [-.005, .030, 0], [-.35, 1, .05], .13, 1); spray(DN + 1.6, [0, -.020, 0], [-.35, -1, 0], .085, 3); put(.13, 1, 0, .16, .3); put(.27, 1, .25, .21, .25); put(.27, 1, -.25, .19, .5); put(.24, -1, .5, .15, .4); put(.30, -1, -.5, .17, .3); put(.43, 1, .2, .20, .4); put(.42, -1, .4, .20, .2); put(.46, -1, -.4, .17, .5); for (let i = 0; i < 6; i++) { const t = .57 + i * .07; put(t, 1, .35 * (i % 2 ? 1 : -1), .15 - i * .012); put(t + .03, -1, .35 * (i % 2 ? -1 : 1), .14 - i * .012); }
    S.grid(26, 6, 2, (u, v) => { const t = lerp(.50, .64, u), h = .036 * Math.sin(lerp(.1, .95, u) * Math.PI) ** .6; return { b: t * (DN - 1), o: [v * .008, dH(t) * .85 + v * h, 0], c: pale, u, v }; });
    for (const z of [1, -1]) S.grid(8, 8, 3, (u, v) => { const a = lerp(-1, 1, v), r = .004 + u * .030; return { b: 1.6, o: [Math.cos(a) * r * .5, Math.sin(a) * r, z * (.018 + u * .014)], c: pale, u, v: v + (z > 0 ? 2 : 0) }; });
    return S;
  }
  protected look(): Look { return { rough: .6, coat: .1, bump: .002, back: .24, transparent: true,
    move: `if(part > 1.5 && part < 2.5) o.z += aU.y*.009*sin(aU.x*13. - uTime*29.); else if(part > 2.5 && part < 3.5) o.z += (aU.y > 1.5 ? 1. : -1.)*aU.x*.009*sin(fract(aU.y)*8. - uTime*31.); else if(part > 4.5){ float k = aU.x*aU.x; vec3 a = vec3(sin(uTime*.9 + aU.y*1.3 + vS.z*9. - aU.x*2.), sin(uTime*.7 + aU.y*2.1 - aU.x*1.6), sin(uTime*.8 + aU.y*.9 + vS.z*5. - aU.x*2.)); o += a*vec3(.022,.012,.026)*k*(.5+.5*uCurrent); }`,
    color: `{ vec3 q = vR; float f = n3(q*260.); if(part < 1.5){ diffuseColor.rgb = vColor.rgb*(.7+.55*f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.90,.75), smoothstep(.17,.08,cell(q*70.))*.6); h = f*.5; }
      else if(part > 4.5){ diffuseColor.rgb = vColor.rgb*(.72+.5*n3(q*80.))*(.85+.3*f); h = f*.4; }
      else if(part < 3.5){ float v = part > 2.5 ? fract(vU.y)*26. : vU.x*46., e = part > 2.5 ? vU.x : vU.y; float ray = smoothstep(.55,.95,abs(sin(v))); diffuseColor.rgb = vColor.rgb; diffuseColor.a = mix(.22,.7,ray)*smoothstep(1.02,.9,e); }
      else ${eye('vec3(.60,.42,.14)')} }`,
    finish: `if(part > 3.5 && part < 4.5) roughnessFactor = .07;`, glow: `if(vPart > 4.5) totalEmissiveRadiance += diffuseColor.rgb*uSunCol*.10*pow(max(dot(normalize(vWP-cameraPosition), uSunDir)*.5+.5,0.),2.);` }; }
  protected override pose(i: number, f: Fish, rate: number) {
    const s = this.st(f, () => ({ sd: this.r(), dip: 0 })), t = this.t; s.dip += ((f.react > 0 ? 1 : 0) - s.dip) * this.dt * 2; F.at(f, rate * -.1 + Math.sin(t * .6 + s.sd * 9) * .05, f.pitch * .4 + Math.sin(t * .47 + s.sd * 7) * .05 - s.dip * .35);
    this.line(Math.sin(t * .4 + s.sd * 9) + s.dip * 3); this.pts.forEach((p, k) => { const u = k / (DN - 1); F.pt(p.x, p.y, f.bend * .25 * u * u + Math.sin(t * .5 - u * 3 + s.sd * 5) * .012 * u, p); }); this.bones.chain(0, this.pts, F.dir(0, 1, 0, Y1), f.len); this.head(-.30 + Math.sin(t * .29 + s.sd * 11) * .10 - s.dip * .35); this.hp.forEach(p => F.pt(p.x, p.y, 0, p)); this.bones.chain(DN, this.hp, F.dir(0, 1, 0, Y1), f.len); this.flag(i, 0, 0, s.sd, f.phase);
  }
  override poke(i: number, eye: THREE.Vector3) { const f = super.poke(i, eye); f.scare = 0; f.react = 3; f.mood = 'tuck'; return f; }
  override startle(p: THREE.Vector3, r: number) { this.fish.forEach(f => { if (f.p.distanceTo(p) < r) f.react = Math.max(f.react, 1.5); }); }
}
MAKERS.seadragon = SeaDragon as unknown as typeof Shoal;
registerSpecies({ id: 'seadragon', name: 'Leafy sea dragon', latin: 'Phycodurus eques', shape: 'body', group: 'Unusual fish', cm: 32, water: 'salt', temp: [13, 20], diet: 'plankton', temper: 'calm', speed: .07, zone: [.12, .5] });
