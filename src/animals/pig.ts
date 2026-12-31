import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Fish, type MoveContext, NOISE, patch, registerSpecies, scanGeometry, water } from "../engine/index.ts";

/** The skin comes from tools/sculpt_pig.py. Here it gets eyes, a tail and bristles, colours, and legs that paddle or trot. */
const MID = 0.4;
let made: Promise<THREE.BufferGeometry> | undefined;
const part = (g: THREE.BufferGeometry, id: number, open = 1) => {
  const n = g.getAttribute("position").count;
  g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Float32Array(n).fill(id), 1));
  if (id) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(open), 2));
  return g.index ? g : g.setIndex([...Array(n).keys()]);
};
async function build() {
  const skin = (await scanGeometry("../packs/exuma-pigs/pig")).clone();
  skin.scale(1 / 0.9, 1 / 0.9, 1 / 0.9);
  const L = [part(skin, 0)];
  for (const s of [1, -1]) L.push(part(new THREE.SphereGeometry(0.0128, 16, 12).translate(0.372, 0.393, s * 0.0665), 1));
  const curl: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const a = t * 9.2;
    const r = 0.03 * Math.min(1, t * 4) * (1 - t * 0.35);
    curl.push(new THREE.Vector3(-0.468 - t * 0.088, 0.432 - 0.018 * t + Math.cos(a) * r, Math.sin(a) * r));
  }
  const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 54, 0.0105, 7);
  const tp = tail.getAttribute("position");
  const c = new THREE.CatmullRomCurve3(curl);
  for (let i = 0; i <= 54; i++) {
    const o = c.getPointAt(i / 54);
    const k = 1.25 - (0.95 * i) / 54;
    for (let j = 0; j <= 7; j++) {
      const q = i * 8 + j;
      tp.setXYZ(q, o.x + (tp.getX(q) - o.x) * k, o.y + (tp.getY(q) - o.y) * k, o.z + (tp.getZ(q) - o.z) * k);
    }
  }
  L.push(part(tail, 2));
  // sparse bristles, longest along the spine and on the ears
  const p = skin.getAttribute("position");
  const n = skin.getAttribute("normal");
  const H: number[] = [];
  const N: number[] = [];
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const v = Math.floor(r() * p.count);
    const y = p.getY(v);
    const z = p.getZ(v);
    const x = p.getX(v);
    const top = THREE.MathUtils.smoothstep(y, 0.4, 0.54);
    if (x > 0.42 || y < 0.22 || r() > 0.25 + top) continue;
    const len = 0.01 + 0.024 * top * (Math.abs(z) < 0.05 ? 1 : 0.55);
    const w = 0.0008;
    const a = new THREE.Vector3(x, y, z).add(new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.01));
    const d = new THREE.Vector3(n.getX(v) - 0.9, n.getY(v), n.getZ(v)).normalize().multiplyScalar(len);
    H.push(a.x, a.y, a.z - w, a.x + w * 1.4, a.y, a.z + w, a.x + d.x, a.y + d.y, a.z + d.z);
    for (let k = 0; k < 3; k++) N.push(n.getX(v), n.getY(v), n.getZ(v));
  }
  const hair = new THREE.BufferGeometry();
  hair.setAttribute("position", new THREE.Float32BufferAttribute(H, 3));
  hair.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  L.push(part(hair, 3));
  const g = mergeGeometries(L);
  g.translate(0, -MID, 0);
  g.computeBoundingSphere();
  return g;
}
export const pigGeometry = async () => (await (made ??= build())).clone();

const HEAD = /* glsl */ `
attribute float aPart; attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vOP, vTint; varying float vPt, vOpen, vKind; uniform float uLand;
void turn(inout vec3 p, inout float sum, vec2 o, float a){ float c=cos(a), s=sin(a); vec2 d=p.xy-o; p.xy=o+vec2(d.x*c-d.y*s, d.x*s+d.y*c); sum+=a; }
// Bones by place: each leg has a shoulder or hip and a knee or hock; the neck lifts the head clear of the water.
vec3 pose(vec3 q, out float sum, out float yaw){ sum=0.; vec3 p=q; float y=q.y+${MID.toFixed(2)}, ph=aSwim.x, sd=q.z>0.?0.:3.14159; float side=smoothstep(.012,.05,abs(q.z));
  float front=(1.-smoothstep(.085,.13,abs(q.x-.065)))*side*step(aPart,.5), hind=(1.-smoothstep(.10,.17,abs(q.x+.325)))*side*step(aPart,.5);
  float go = mix(1., aSwim.w, uLand);
  { float f=ph+sd, up=front*(1.-smoothstep(.20,.33,y)), lo=front*(1.-smoothstep(.115,.165,y)); float flex=max(cos(f),0.); 
    turn(p,sum,vec2(.080,${(0.135 - MID).toFixed(3)}), -lo*mix(.35+1.15*flex, .95*flex*go, uLand)); turn(p,sum,vec2(.085,${(0.33 - MID).toFixed(3)}), up*mix(.30+.62*sin(f), .36*sin(f)*go, uLand)); }
  { float f=ph+sd+3.14159*.9, up=hind*(1.-smoothstep(.20,.36,y)), lo=hind*(1.-smoothstep(.125,.175,y)); float flex=max(cos(f),0.);
    turn(p,sum,vec2(-.372,${(0.15 - MID).toFixed(3)}), lo*mix(.10+.80*flex, .70*flex*go, uLand)); turn(p,sum,vec2(-.32,${(0.34 - MID).toFixed(3)}), up*mix(-.28+.50*sin(f), .32*sin(f)*go, uLand)); }
  float hw=smoothstep(.15,.30,q.x); turn(p,sum,vec2(.19,.01), hw*mix(.50+.05*sin(ph*2.)+.18*aSwim.w, aSwim.y+.03*sin(ph*2.)*go, uLand));
  yaw=aSwim.z*hw; { float c=cos(yaw), s=sin(yaw); vec2 d=p.xz-vec2(.17,0.); p.xz=vec2(.17,0.)+vec2(d.x*c+d.y*s, d.y*c-d.x*s); }
  float ear=step(.055,abs(q.z))*smoothstep(.445,.47,y)*step(.24,q.x)*step(aPart,.5); p.y+=ear*(abs(q.z)-.055)*.35*sin(ph*2.+q.z*9.);
  if(aPart>1.5 && aPart<2.5) p.z+=(-.45-q.x)*.8*sin(uTime*5.+ph);
  return p; }`;
const VERT = `float s0, y0; vOP=position; vTint=aTint; vPt=aPart; vOpen=uv.x; vKind=mod(float(gl_InstanceID)+uLand*2., 3.); transformed=pose(position,s0,y0);`;
const NORM = `{ float a, w; vec3 t=pose(position,a,w); float c=cos(a), s=sin(a); objectNormal.xy=vec2(objectNormal.x*c-objectNormal.y*s, objectNormal.x*s+objectNormal.y*c); c=cos(w); s=sin(w); objectNormal.xz=vec2(objectNormal.x*c+objectNormal.z*s, objectNormal.z*c-objectNormal.x*s); }`;
/** Pink, black-spotted and ginger pigs, in turn. */
export function pigMaterials(land = false) {
  const uniforms = { uLand: { value: land ? 1 : 0 } };
  const material = patch(
    new THREE.MeshPhysicalMaterial({
      roughness: 0.62,
      side: THREE.DoubleSide,
      envMapIntensity: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.38,
    }),
    {
      key: "pig",
      uniforms,
      vertexHead: HEAD,
      normalVertex: NORM,
      vertex: VERT,
      fragmentHead: `varying vec3 vOP, vTint; varying float vPt, vOpen, vKind; ${NOISE} float ph;`,
      color: `{ vec3 o=vOP; float y=o.y+${MID.toFixed(2)}, a=n3(o*7.+floor(vKind+.5)*9.), f=n3(o*42.), g=n3(o*vec3(120.,260.,260.)); float K=floor(vKind+.5);
      vec3 pink=mix(vec3(.60,.215,.165), vec3(.72,.33,.255), a*.8+f*.3), c=pink;
      float nose=smoothstep(.40,.47,o.x), ear=smoothstep(.055,.10,abs(o.z))*smoothstep(.43,.46,y)*step(.24,o.x);
      if(K>.5 && K<1.5){ float sp=n3(o*vec3(6.,7.,7.)+3.)*.75+n3(o*17.)*.25; c=mix(c, vec3(.040,.034,.032), smoothstep(.53,.565,sp)*(1.-nose*.8)); }
      if(K>1.5){ c=mix(vec3(.235,.105,.045), vec3(.40,.20,.095), a*.7+g*.4); c=mix(c, vec3(.075,.040,.025), smoothstep(.60,.70,n3(o*9.+20.))*.7); c=mix(c, vec3(.42,.24,.18), nose*.8); }
      else { c=mix(c, vec3(.66,.23,.19), max(nose*.6, ear*.5)); c*=1.-.22*smoothstep(.70,.80,n3(o*85.)); c=mix(c, vec3(.58,.25,.19), smoothstep(.22,.10,y)*.45); }
      float dirt=smoothstep(.45,.70,n3(o*5.+40.)+.25*smoothstep(.3,.05,y)); c=mix(c, c*vec3(.72,.62,.50), dirt*.45);
      c*=mix(.42,1.,smoothstep(.15,.85,vOpen)); float hoof=1.-smoothstep(.036,.044,y+.004*f); c=mix(c, mix(vec3(.075,.055,.045), vec3(.21,.16,.12), f), hoof*step(vPt,.5));
      { vec2 r=vec2(dot(o.xy-vec2(.478,-.089), vec2(.367,.93)), abs(o.z)-.0155); float h=length(r/vec2(1.3,1.)); if(o.x>.462) c*=mix(.10,1.,smoothstep(.0055,.0105,h)); }
      { vec2 e=o.xy-vec2(.372,-.007); float d=length(e*vec2(1.,1.35)); if(abs(o.z)>.05) c=mix(c*.42, c, smoothstep(.013,.026,d)); }
      if(vPt>.5 && vPt<1.5) c=vec3(.018,.011,.008); if(vPt>2.5) c=K>1.5?vec3(.10,.05,.03):K>.5?vec3(.55,.48,.42):vec3(.86,.76,.64);
      ph=n3(o*vec3(70.,240.,240.))*.55+n3(o*36.)*.45; if(vPt>.5) ph=0.; diffuseColor.rgb=c*vTint; }`,
      normal: "normal = bump(normal, -vViewPosition, ph*.0032, 1.0);",
      emissive: `{ float back=pow(max(dot(normalize(vWP-cameraPosition), uSunDir),0.),2.); float thin=smoothstep(.06,.12,abs(vOP.z))*smoothstep(.43,.47,vOP.y+${MID.toFixed(2)})*step(.24,vOP.x); totalEmissiveRadiance += diffuseColor.rgb*(uShallow*.04+vec3(.9,.25,.15)*thin*(.12+back)*uSunCol*.5); if(vPt>.5 && vPt<1.5) totalEmissiveRadiance += vec3(.0); }`,
    },
  );
  return {
    material,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: "pigd",
      uniforms,
      vertexHead: HEAD,
      vertex: VERT,
    }),
  };
}

/** The same swell as the surface of the water. */
const lap = (x: number, z: number, t: number) =>
  0.07 * Math.sin(x * 0.9 + z * 0.5 + t * 1.1) + 0.045 * Math.sin(x * 2.1 - z * 0.8 - t * 1.6);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const tint = (f: Fish) => f.len;
/** Swimmers, for the rings they push across the water. */
export const afloat = new Set<Fish>();
const Z: [number, number] = [-1.5, 3.7];
const E = new THREE.Euler();
function goal(f: Fish, c: MoveContext) {
  // the roomiest of a few places, so that they spread out
  const w = c.world;
  const m = f.len * 0.4;
  let best = -1;
  for (let i = 0; i < 5; i++) {
    const x = THREE.MathUtils.lerp(w.min.x + m, w.max.x - m, c.rnd());
    const z = THREE.MathUtils.lerp(Z[0], Z[1], c.rnd());
    let near = 1e3;
    for (const o of c.shoal.fish)
      if (o !== f) near = Math.min(near, Math.hypot(x - o.target.x, z - o.target.z), Math.hypot(x - o.p.x, z - o.p.z));
    if (near > best) {
      best = near;
      f.target.set(x, 0, z);
    }
  }
  f.next = 7 + c.rnd() * 12;
}
registerSpecies({
  id: "swimmingpig",
  name: "Swimming pig",
  latin: "Sus domesticus",
  group: "Surprise guests",
  cm: 128,
  water: "salt",
  temp: [16, 33],
  diet: "both",
  temper: "calm",
  speed: 0.2,
  zone: [1, 1],
  shape: "side",
  mood: "flare",
  most: 9,
  async model() {
    return { geometry: await pigGeometry(), ...pigMaterials() };
  },
  spawn(f, c) {
    const i = c.shoal.fish.length - 1;
    if (i % 4 === 2) f.len *= 0.5;
    const n = i % 5;
    f.p.set([-3.6, 4.4, -0.6, 9.5, -9.5][n] + (c.rnd() - 0.5), 0, [3.3, 2.6, 3.8, 0.2, -0.6][n]);
    f.yaw = [0.35, Math.PI - 0.4, 0.5, Math.PI + 0.2, 0.1][n];
    goal(f, c);
    f.data.s = 1;
    afloat.add(f);
  },
  move(f, c) {
    const Y = water.uSurfaceY.value;
    const w = c.world;
    const dt = c.dt;
    const d = f.data;
    f.next -= dt;
    let go = 1; // The engine has already counted down f.react.
    if (f.react > 0 && !d.hit) {
      d.hit = 1;
      d.snort = 0;
      goal(f, c);
      c.shoal.onSplash?.(f.p, f.len * 0.22);
    }
    if (f.react <= 0) d.hit = 0;
    if (f.react > 0) {
      go = 2.1;
      d.snort += dt;
      if (d.snort > 0.45 && f.react > 0.8) {
        d.snort = 0;
        at.set(f.p.x + Math.cos(f.yaw) * f.len * 0.5, Y, f.p.z - Math.sin(f.yaw) * f.len * 0.5);
        c.shoal.onSplash?.(at, f.len * 0.07);
      }
    }
    let food = null;
    let best = 200;
    for (const k of w.food)
      if (!k.eaten && k.p.y > Y - f.len * 0.55) {
        const q = (k.p.x - f.p.x) ** 2 + (k.p.z - f.p.z) ** 2;
        if (q < best) {
          best = q;
          food = k;
        }
      }
    if (food) {
      f.target.set(food.p.x, 0, THREE.MathUtils.clamp(food.p.z, Z[0], Z[1]));
      go = 2.2;
      at.set(f.p.x + Math.cos(f.yaw) * f.len * 0.42, 0, f.p.z - Math.sin(f.yaw) * f.len * 0.42);
      if ((food.p.x - at.x) ** 2 + (food.p.z - at.z) ** 2 < (f.len * 0.2) ** 2) food.eaten = true;
    } else if (f.next < 0 || (f.target.x - f.p.x) ** 2 + (f.target.z - f.p.z) ** 2 < f.len * f.len * 0.3) goal(f, c);
    let ax = f.target.x - f.p.x;
    let az = f.target.z - f.p.z;
    const l = Math.hypot(ax, az) + 0.001;
    ax /= l;
    az /= l;
    for (const o of c.shoal.fish)
      if (o !== f) {
        const x = f.p.x - o.p.x;
        const z = f.p.z - o.p.z;
        const q = Math.hypot(x, z) + 0.01;
        const R = (f.len + o.len) * (food ? 0.5 : 0.85);
        if (q < R) {
          const k = (2.6 * (1 - q / R)) / q;
          ax += x * k;
          az += z * k;
        }
      }
    const off = wrap(Math.atan2(-az, ax) - f.yaw);
    const most = food ? 1.3 : 0.7;
    const turn = THREE.MathUtils.clamp(off * 1.2, -most, most);
    f.yaw = wrap(f.yaw + turn * dt);
    f.bend += (turn * 0.55 - f.bend) * Math.min(1, dt * 2);
    d.s += (go - d.s) * Math.min(1, dt * 1.5);
    const v = f.cruise * d.s * (food ? Math.max(0.2, Math.cos(off)) : 1 - 0.4 * Math.abs(turn));
    f.v.set(Math.cos(f.yaw) * v, 0, -Math.sin(f.yaw) * v);
    f.p.addScaledVector(f.v, dt);
    f.p.x = THREE.MathUtils.clamp(f.p.x, w.min.x - 1, w.max.x + 1);
    f.p.z = THREE.MathUtils.clamp(f.p.z, Z[0] - 0.6, Z[1] + 0.3);
    f.phase += (dt * (3.0 + 2.2 * d.s)) / Math.sqrt(tint(f) / 4);
    f.p.y = Y + lap(f.p.x, f.p.z, c.time) - f.len * (0.082 - 0.01 * Math.sin(f.phase * 2));
    f.pitch = 0.1 + 0.025 * Math.sin(f.phase * 2 + 1);
    E.set(0.05 * Math.sin(f.phase) - turn * 0.12, f.yaw, f.pitch, "YZX");
    (f.q ??= new THREE.Quaternion()).setFromEuler(E);
    return true;
  },
});
const at = new THREE.Vector3();
