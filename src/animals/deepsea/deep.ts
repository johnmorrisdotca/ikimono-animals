import * as THREE from "three";
import { MAKERS, NOISE, patch, registerSpecies, Shoal, type Species, water } from "../../engine/index.ts";
import { anglerfish, hatchetfish, lanternfish, viperfish } from "./deep-fish.ts";
import { dumbo, isopod, seaangel } from "./deep-others.ts";
import type { Fish, Made } from "./deep-parts.ts";
import { ss } from "./sculpt.ts";

const VERT_HEAD = /* glsl */ `
attribute vec4 aA, aSwim, aMood; attribute vec3 aGlow, aTint; attribute float aAl; varying vec3 vGl, vOP, vON; varying vec2 vMo; varying float vAl;
uniform vec2 uHinge; uniform float uMode;
void turn(inout vec2 p, float a){ float c = cos(a), s = sin(a); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c); }
void deform(inout vec3 q, inout vec3 n){
  float ph = aSwim.x, w = aA.y; int part = int(aA.x + .5);
  if(part == 1){ float a = aMood.x*w; vec2 d = q.xy - uHinge; turn(d, a); q.xy = d + uHinge; turn(n.xy, a); }
  else if(part == 2 || part == 4){ float sd = sign(aA.w), big = part == 4 ? (uMode > 2.5 ? .62 : 1.05) : .28; float rate = part == 4 ? (uMode > 2.5 ? 1.5 : 2.6) : 1.5; float a = (big*sin(ph*rate - w*1.1) + (part == 4 ? .10 : .15))*(1. - aMood.w*.85) - aMood.w*(uMode > 2.5 ? -.5 : 1.35);
    vec2 d = vec2(q.z - aA.w, q.y - aA.z); d.x *= sd; turn(d, a*(part == 4 ? .55 + .6*w : 1.)); q.z = aA.w + d.x*sd; q.y = aA.z + d.y; vec2 m = vec2(n.z*sd, n.y); turn(m, a); n.z = m.x*sd; n.y = m.y; if(part == 4) q.x += .09*w*cos(ph*rate - w*1.1)*(uMode > 2.5 ? .8 : 1.); }
  else if(part == 3){ float a = ph*3. + aA.w; q.x += w*.030*sin(a); q.y += w*.034*max(0., cos(a)); }
  else if(part == 5){ q.y += w*.022*sin(ph*.9 + 1.) - w*aMood.w*.03; q.z += w*(.028*sin(ph*.62) + aSwim.z*.2); q.x += w*.012*sin(ph*1.1); }
  else if(part == 6){ float p = sin(ph*.75); float k = w*(.10*p + .07*sin(ph*.75 - w*2.2)) + aMood.w*w*(1.25 - w)*.95; q.xz *= 1. + k*1.3; q.y += w*w*(.05*p + aMood.w*.20); float an = atan(q.z, q.x); q.xz += .014*w*w*vec2(sin(ph*.8 + an*3.), cos(ph*.7 + an*2.)); }
  else if(part == 7) q.z += w*.022*sin(ph*1.1 + q.x*14. + q.y*7.);
  float s = clamp(.5 - q.x, 0., 1.);
  if(uMode < .5){ float e = .04 + .96*s*s, k = 4.2; float sl = aSwim.y*e*k*cos(k*s - ph) + aSwim.z*1.4*(s - .35); q.z += aSwim.y*e*sin(k*s - ph) + aSwim.z*(s - .35)*(s - .35)*sign(s - .2); n = normalize(vec3(n.x + sl*n.z, n.y, n.z - sl*n.x)); }
  else if(uMode < 1.5 && aMood.w > .002){ float k = aMood.w*4.6, a = q.x*k; vec2 c = vec2(sin(a), cos(a))*(q.y + 1./k) - vec2(0., 1./k); q.xy = c + vec2(0., aMood.w*.16); turn(n.xy, -a); }
  else if(uMode > 2.5){ turn(q.xy, -.42); turn(n.xy, -.42); }
  else if(uMode > 1.5){ q.x += .05*sin(ph*.5 + q.y*3.)*(.4 - q.y); }
}`;
function material(d: Made) {
  const L = new THREE.Vector3(...(d.lure ?? [9, 9, 9]));
  const u = {
    uHinge: { value: new THREE.Vector2(...(d.hinge ?? [0, 0])) },
    uMode: { value: d.mode },
    uKind: { value: d.kind },
    uLure: { value: L },
    uLureC: { value: new THREE.Vector3(...(d.lureColor ?? [0, 0, 0])) },
    uRim: { value: d.rim ?? 1 },
  };
  const m = patch(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: d.rough,
      side: THREE.DoubleSide,
      transparent: true,
      clearcoat: d.mode === 3 ? 0.35 : d.kind === 2 ? 0.8 : d.kind === 0 ? 0.14 : 0.3,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.8,
    }),
    {
      key: "deep",
      uniforms: u,
      vertexHead: VERT_HEAD,
      normalVertex: "{ vec3 q0 = position; deform(q0, objectNormal); }",
      vertex:
        "vGl = aGlow; vOP = position; vON = normal; vMo = aMood.yz; vAl = aAl; { vec3 n0 = vec3(0.,1.,0.); deform(transformed, n0); }",
      fragmentHead: `varying vec3 vGl, vOP, vON; varying vec2 vMo; varying float vAl; uniform float uKind, uRim; uniform vec3 uLure, uLureC; ${NOISE} float dh;
      vec2 hexd(vec2 p){ vec2 a = mod(p, vec2(1.,1.732)) - vec2(.5,.866), b = mod(p + vec2(.5,.866), vec2(1.,1.732)) - vec2(.5,.866); vec2 g = dot(a,a) < dot(b,b) ? a : b; return vec2(length(g), h31(vec3(p - g, 3.))); }`,
      color: `{ if(!gl_FrontFacing && vAl < .9 && uKind > 1.5 && uKind < 2.5 && vAl > .239 && vAl < .241) discard; diffuseColor.a = vAl; float a = n3(vOP*34.), b = n3(vOP*110.), c = n3(vOP*320.), px = length(fwidth(vOP)); c = mix(c, .5, smoothstep(.12,.45,px*320.)); b = mix(b, .5, smoothstep(.15,.5,px*110.)); dh = 0.;
      if(uKind < .5){ dh = a*.16 + b*.22 + c*.22; diffuseColor.rgb *= .62 + .5*a + .3*b; float wart = smoothstep(.20,.03,cell(vOP*24.))*step(.95,vAl); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*2.4+.012, wart*.55); dh += wart*.30; }
      else if(uKind < 1.5){ vec2 h = hexd(vOP.xy*vec2(58.,66.)); float body = step(.95, vAl)*(1. - smoothstep(.10, .26, px*62.)); dh = (1.-smoothstep(.30,.58,h.x))*.5*body; diffuseColor.rgb *= mix(1., .84 + .22*h.y + .2*dh, body); diffuseColor.rgb *= .85 + .3*n3(vOP*vec3(9.,30.,9.)); }
      else if(uKind < 2.5){ dh = a*.6 + b*.3; diffuseColor.rgb *= .80 + .35*a; }
      else { float pit = smoothstep(.35,.1,cell(vOP*70.)); dh = b*.5 + c*.3 - pit*.5; diffuseColor.rgb *= (.50 + .75*a + .25*b - .25*pit)*mix(vec3(1.), vec3(1.05,.84,.70), smoothstep(.45,.7,n3(vOP*13.))); } }`,
      normal: `normal = bump(normal, -vViewPosition, dh*(uKind < .5 ? .020 : uKind < 1.5 ? .006 : uKind < 2.5 ? .005 : .012), 1.0);`,
      emissive: `{ vec3 V = normalize(vViewPosition); float nv = clamp(abs(dot(normal, V)), 0., 1.); vec3 nw = inverseTransformDirection(normal, viewMatrix); float fr = pow(1. - nv, 2.6);
      if(uKind > 1.5 && uKind < 2.5) totalEmissiveRadiance += diffuseColor.rgb*vec3(.13,.11,.11);
      if(uKind > 1.5 && uKind < 2.5) diffuseColor.a = mix(diffuseColor.a, 1., fr*.75);
      vec3 cool = vec3(.16,.42,.72); totalEmissiveRadiance += cool*fr*uRim*(.10 + .22*max(nw.y,0.))*(.25 + 1.6*diffuseColor.rgb);
      if(uKind > .5 && uKind < 1.5 && vAl > .95){ float m = .5 + .5*nw.y; vec3 film = .5 + .5*cos(6.283*(vec3(0.,.33,.62) + nv*1.1 + vOP.y*1.6)); totalEmissiveRadiance += diffuseColor.rgb*(vec3(.05,.10,.15)*(.35 + 1.5*m*m) + film*vec3(.05,.08,.09)*smoothstep(.2,.9,nv)); }
      vec3 l = uLure - vOP; float r2 = dot(l,l); vec3 on = normalize(vON)*(gl_FrontFacing ? 1. : -1.); float wrap = max(0., (dot(on, l/sqrt(r2)) + .25)/1.25); totalEmissiveRadiance += uLureC*vMo.x*(diffuseColor.rgb*1.1 + .012)*wrap*wrap*.16/(r2 + .014);
      totalEmissiveRadiance += vGl*vMo.x; if(max(vGl.g, vGl.r) > .4) diffuseColor.a = 1.; }`,
    },
  );
  return {
    m,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: "deepd",
      uniforms: u,
      vertexHead: VERT_HEAD,
      vertex: "{ vec3 n0 = vec3(0.,1.,0.); deform(transformed, n0); }",
    }),
  };
}
const MAKE: Record<string, () => Made> = { anglerfish, lanternfish, hatchetfish, viperfish, isopod, seaangel, dumbo };
const env = (f: Fish, total: number) => (f.react > 0 ? total - f.react : -1);
export class DeepShoal extends Shoal {
  private feel!: THREE.InstancedBufferAttribute;
  protected override async build() {
    const d = MAKE[this.s.id]();
    const { m, depth } = material(d);
    this.feel = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4);
    d.geo.setAttribute("aMood", this.feel);
    return { geo: d.geo as THREE.BufferGeometry, m: m as THREE.Material, depth: depth as THREE.Material };
  }
  override async load() {
    await super.load();
    this.mesh.receiveShadow = false;
    return this;
  }
  /** Jaw angle, brightness, a private number and how strongly the animal is reacting. */
  protected override place(i: number, f: Fish, rate: number, extra: number) {
    super.place(i, f, rate, extra);
    if (!this.feel) return;
    const id = this.s.id;
    const t = water.uTime.value;
    const own = (i * 0.618) % 1;
    let jaw = 0;
    let glow = 1;
    let act = 0;
    const at = env(f, f.mood === "charge" ? 2.6 : f.mood === "tuck" ? 3.2 : f.mood === "flare" ? 3 : 1.4);
    const hump = f.react > 0 ? ss(0, 0.35, at) * ss(0, 0.8, f.react) : 0;
    if (id === "anglerfish") {
      glow = 0.78 + 0.22 * Math.sin(t * 1.3 + own * 9) * Math.sin(t * 0.37 + own * 5);
      jaw = 0.16 + 0.05 * Math.sin(t * 0.8 + own * 7);
      if (f.react > 0) {
        const open = ss(0, 0.9, at);
        const snap = ss(1.25, 1.34, at);
        const back = ss(1.9, 2.9, at);
        jaw = THREE.MathUtils.lerp(jaw, -0.2, open * (1 - snap));
        jaw = THREE.MathUtils.lerp(jaw, 0.52, snap * (1 - back));
        glow *= 1 + 1.7 * open * (1 - back);
      }
    } else if (id === "viperfish") {
      glow = 0.7 + 0.3 * Math.sin(t * 0.9 + own * 6);
      jaw = 0.2 + 0.06 * Math.sin(t * 0.7 + own * 4);
      if (f.react > 0) {
        jaw = THREE.MathUtils.lerp(jaw, -0.35, ss(0, 0.4, at) * (1 - ss(1.2, 1.28, at)));
        glow *= 1 + 1.6 * hump;
      }
    } else if (id === "lanternfish") {
      const wave = Math.max(0, Math.sin(t * 0.9 + f.p.x * 0.55 + own * 1.5)) ** 6;
      glow = 0.45 + 0.5 * wave;
      if (f.react > 0 || f.scare > 0) glow = 1 + 5 * Math.max(0, Math.sin((f.react || f.scare) * 13)) ** 3;
    } else if (id === "hatchetfish")
      glow = f.react > 0 || f.scare > 0 ? 0.02 : 0.6 + 0.15 * Math.sin(t * 0.5 + own * 6); // hides by switching off its lights
    else act = hump;
    if (id === "dumbo") glow = 1 + 3 * hump;
    this.feel.setXYZW(i, jaw, glow, own, act);
    this.feel.needsUpdate = true;
  }
  override poke(i: number, eye: THREE.Vector3) {
    const f = super.poke(i, eye);
    const id = this.s.id;
    const set = (m: Fish["mood"], s: number) => {
      f.mood = m;
      f.react = f.next = s;
      f.scare = 0;
    };
    if (id === "anglerfish") {
      set("flare", 3);
      f.target.copy(f.p).lerp(eye, 0.2);
    } else if (id === "viperfish") {
      set("charge", 2.6);
      f.target
        .copy(f.p)
        .lerp(eye, 0.22)
        .setZ(Math.min(this.world.max.z, f.p.z + f.len * 1.5));
    } else if (id === "dumbo") {
      set("flare", 3);
    } else if (id === "seaangel" || id === "isopod") {
      set("tuck", 3.2);
      f.target.set(f.p.x, f.p.y - f.len * 1.2, f.p.z);
    }
    return f;
  }
}
/** Walks over the sea bed on fourteen legs, resting often. */
export class Crawler extends DeepShoal {
  override update(dt: number) {
    const w = this.world;
    const r = this.r;
    this.fish.forEach((f, i) => {
      f.next -= dt;
      if (f.react > 0 && (f.react -= dt) <= 0) f.mood = "";
      if (f.next < 0) {
        f.next = 6 + r() * 14;
        f.float = r() < 0.3 ? 0 : 1;
        this.spot(f.target, f.len);
        f.target.z = Math.max(f.target.z, w.min.z * 0.45);
      }
      const dx = f.target.x - f.p.x;
      const dz = f.target.z - f.p.z;
      if (Math.hypot(dx, dz) < f.len * 0.6) f.float = 0;
      let ax = dx;
      let az = dz;
      const l = Math.hypot(ax, az) || 1;
      ax /= l;
      az /= l;
      for (const o of w.solids) {
        const x = f.p.x - o.center.x;
        const z = f.p.z - o.center.z;
        const d = Math.hypot(x, z);
        const R = o.radius * 1.25 + f.len * 0.5;
        if (d < R) {
          ax += (x / d) * 2.5 * (1 - d / R) + (x / d) * 0.5;
          az += (z / d) * 2.5 * (1 - d / R) + (z / d) * 0.5;
          if (d < R * 0.85) f.float = 1;
        }
      }
      for (const g of this.fish)
        if (g !== f) {
          const x = f.p.x - g.p.x;
          const z = f.p.z - g.p.z;
          const d = Math.hypot(x, z) || 1;
          if (d < f.len * 1.3) {
            ax += x / d;
            az += z / d;
          }
        }
      const go = f.react > 0 ? 0 : f.float;
      const sp = f.cruise * go;
      const turn =
        THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(-az, ax) - f.yaw), Math.cos(Math.atan2(-az, ax) - f.yaw)), -1, 1) * 0.5 * go;
      f.yaw += turn * dt;
      f.v.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(sp);
      f.p.addScaledVector(f.v, dt);
      f.p.x = THREE.MathUtils.clamp(f.p.x, w.min.x, w.max.x);
      f.p.z = THREE.MathUtils.clamp(f.p.z, w.min.z, w.max.z);
      const h = (k: number) => w.floor(f.p.x + Math.cos(f.yaw) * k, f.p.z - Math.sin(f.yaw) * k);
      const a = h(f.len * 0.4);
      const b = h(-f.len * 0.4);
      f.pitch = Math.atan2(a - b, f.len * 0.8);
      f.p.y = (a + b) / 2 + f.len * 0.15;
      f.phase += dt * ((sp / f.len) * 26 + (go ? 0 : 0.25));
      this.place(i, f, 0, 0);
    });
    if (this.mesh) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.swim.needsUpdate = true;
    }
  }
  override startle() {
    /* armour does not run */
  }
}
const D = (
  id: string,
  name: string,
  latin: string,
  cm: number,
  temp: [number, number],
  diet: Species["diet"],
  temper: Species["temper"],
  speed: number,
  zone: [number, number],
  x: Partial<Species> = {},
) => {
  registerSpecies({ id, name, latin, group: "Deep sea", cm, water: "salt", temp, diet, temper, speed, zone, shape: "body", ...x });
  MAKERS[id] = id === "isopod" ? Crawler : DeepShoal;
};
D("anglerfish", "Humpback anglerfish", "Melanocetus johnsonii", 18, [1, 8], "meat", "predator", 0.1, [0.3, 0.75], { wave: 0.2 });
D("viperfish", "Sloane's viperfish", "Chauliodus sloani", 30, [2, 12], "meat", "predator", 0.22, [0.35, 0.85], { wave: 0.6 });
D("lanternfish", "Spotted lanternfish", "Myctophum punctatum", 9, [2, 14], "plankton", "calm", 0.8, [0.45, 0.95], { school: 1, wave: 0.5 });
D("hatchetfish", "Marine hatchetfish", "Argyropelecus aculeatus", 8, [2, 13], "plankton", "calm", 0.45, [0.4, 0.9], {
  school: 0.6,
  wave: 0.2,
});
D("isopod", "Giant isopod", "Bathynomus giganteus", 23, [2, 9], "both", "calm", 0.1, [0, 0.05]);
D("seaangel", "Sea angel", "Clione limacina", 6, [-2, 9], "meat", "calm", 0.35, [0.4, 0.9]);
D("dumbo", "Dumbo octopus", "Grimpoteuthis", 28, [1, 6], "meat", "calm", 0.12, [0.15, 0.6]);
