// How a body bends and shines: the materials of the swimmers.
import * as THREE from "three";
import { BODIES } from "./bodies.ts";
import { NOISE } from "./noise.ts";
import type { Species } from "./species.ts";
import { patch } from "./water.ts";

const HEAD = /* glsl */ `
attribute float aFin; attribute vec3 aPec; attribute vec4 aSwim; attribute vec3 aTint; varying float vFin, vPec; varying vec3 vTint; varying vec2 vPUv; varying float vBelly, vMid;
uniform float uWave; uniform float uPlan;`;
// aSwim: phase, amplitude, bend, spare
const SWIM_SIDE = /* glsl */ `
  vFin = aFin; vPec = abs(aPec.x); vTint = aTint; vPUv = uv; vBelly = 0.0; vMid = aPec.z;
  transformed.y *= 1.0 + aFin*aSwim.w*0.28;
  { float s = clamp(0.5 - transformed.x, 0.0, 1.0);
    if(vPec > 0.5){ float fl = 0.55 + 0.45*sin(aSwim.x*1.7 + aPec.x*0.8 + aPec.y*9.0); transformed.z += aPec.x*aPec.y*(0.25 + fl); transformed.y += aPec.y*0.35*sin(aSwim.x*1.7+1.2+aPec.x*.8); transformed.x += aPec.y*fl*0.35; }
    float env = mix(0.02 + 0.98*s*s*s, 0.12 + 0.88*s*s, uWave);
    float k = mix(2.2, 5.6, uWave);
    transformed.z += aSwim.y*env*sin(k*s - aSwim.x) + aSwim.z*(s-0.35)*(s-0.35)*sign(s-0.2);
    transformed.z += aFin*(1.0-vPec)*0.010*sin(aSwim.x*0.9 + position.x*22.0)*smoothstep(0.0,0.25,abs(position.y)); }`;
const SWIM_SIDE_N = /* glsl */ `
  { float s = clamp(0.5 - position.x, 0.0, 1.0); float k = mix(2.2, 5.6, uWave); float sl = aSwim.y*(0.12+0.88*s*s)*k*cos(k*s - aSwim.x) + aSwim.z*2.0*(s-0.35);
    objectNormal = normalize(vec3(objectNormal.x*1.0 + sl*objectNormal.z, objectNormal.y, objectNormal.z - sl*objectNormal.x)); }`;
const SWIM_PLAN = /* glsl */ `
  vFin = 0.0; vPec = 0.0; vTint = aTint; vPUv = uv; vBelly = aFin; vMid = 0.0;
  { float r = abs(transformed.z);
    if(uPlan < 1.5){ float q = max(r-0.06,0.0); float f = sin(aSwim.x*0.55 - r*2.6 + (0.5-transformed.x)*1.4); transformed.y += q*q*1.5*f*(0.6+aSwim.y*4.0) + q*0.10; transformed.z *= 1.0 - q*q*0.9*abs(f); }
    else { float tk = aSwim.w*smoothstep(.24,.30,r); transformed.z *= 1.0 - tk*0.42; transformed.x -= tk*(transformed.x-.02)*.5; transformed.x -= aSwim.w*smoothstep(.30,.36,transformed.x)*(1.0-smoothstep(.10,.16,r))*(transformed.x-.30)*.75; r = abs(transformed.z); float w = smoothstep(0.27, 0.46, r); float front = smoothstep(-0.05, 0.12, transformed.x); float f = sin(aSwim.x*0.45 + (front>0.5?0.0:2.4)); transformed.y += w*(r-0.24)*(1.5*f)*mix(0.45,1.25,front); transformed.x -= w*front*(r-0.24)*0.55*cos(aSwim.x*0.45); }
    transformed.z += aSwim.z*0.5*(0.4-transformed.x)*(0.4-transformed.x); }`;
// Sculpted animals: whales and otters beat up and down, seals side to side, penguins and sea lions fly on their flippers.
// Each one bends along a spine: every slice of the body is carried round the curve and turned with it, so it keeps its girth and the light follows.
// aFlex: how far the whole body curls sideways and upwards, then how far the head turns sideways and upwards beyond that (radians). A negative aSwim.w is a glide.
const BODY_HEAD = /* glsl */ `attribute vec4 aFin, aSwim, aFlex; attribute vec3 aTint; varying vec3 vTint, vOP; varying float vPart; uniform float uMode; uniform vec3 uSupple; vec3 bentP;
vec2 spineAt(float s){ float q = clamp(s, 0., 1.), d = .38 - q, ph = aSwim.x, A = aSwim.y*uSupple.x, nk = 1. - smoothstep(uSupple.z*.25, uSupple.z, q);
  vec2 a = aFlex.xy*d*(1. + .5*smoothstep(.45, 1., q)) + aFlex.zw*nk;
  if(uMode < .5) a.y += A*(4.1*q*q*cos(2.6*q - ph) - .9*(1.-q)*(1.-q)*cos(ph + .5) + 3.6*smoothstep(.89, .97, q)*cos(1.7 - ph));
  else if(uMode < 1.5) a.x += A*(4.6*q*q*cos(3.2*q - ph) - .8*(1.-q)*(1.-q)*cos(ph + .4) + 2.2*smoothstep(.86, .96, q)*cos(2.2 - ph));
  else a.y += A*(1.5*(q - .3)*cos(ph*1.6 - q*1.5) + 1.7*smoothstep(.8, 1., q)*cos(ph*1.6 - 2.4) - .7*nk*cos(ph*1.6 - .4));
  return a; }
void bendBody(inout vec3 p, inout vec3 n){ float ph = aSwim.x, tuck = max(aSwim.w, 0.), glide = max(-aSwim.w, 0.);
  if(aFin.x > .5 && aFin.x < 1.5){ vec2 o = aFin.yz, d = p.yz - o; float reach = length(d), sd = aFin.w, a;
    if(uMode > 1.5){ float st = 1. - glide, w = ph*1.6 - reach*3.4; float tw = .75*cos(w)*st*smoothstep(.0, .12, reach); d.x += (p.x - (.215 - reach*.75))*tw; a = (.12 + .80*sin(w))*st - glide*(.10 + .9*reach) - .12 + sd*aFlex.x*.22; p.x -= reach*(.20*cos(ph*1.6)*st + glide*.35); }
    else if(uMode > .5) a = -.42 + .75*min(1., abs(aFlex.x)*1.1) + .05*sin(ph*.6);
    else a = .10*sin(ph*.55 - reach*3.) + sd*aFlex.x*.30 - aFlex.y*.25;
    a = (a + tuck*.8)*sd; float c = cos(a), q = sin(a); p.yz = o + vec2(d.x*c + d.y*q, d.y*c - d.x*q); n.yz = vec2(n.y*c + n.z*q, n.z*c - n.y*q); }
  if(uMode > .5 && uMode < 1.5 && aFin.x > 1.5 && aFin.x < 2.5) p.y = mix(p.y, p.y*(1.25 + .35*sin(ph)), .8);
  float s1 = .5 - p.x, h = (s1 - .38)/6.; vec3 o = vec3(.12, 0., 0.);
  for(int i = 0; i < 6; i++){ vec2 a = spineAt(.38 + (float(i) + .5)*h); o -= h*vec3(cos(a.y)*cos(a.x), sin(a.y), -cos(a.y)*sin(a.x)); }
  vec2 a = spineAt(s1), c = cos(a), q = sin(a); vec3 F = vec3(c.y*c.x, q.y, -c.y*q.x), U = vec3(-q.y*c.x, c.y, q.y*q.x), Z = vec3(q.x, 0., c.x);
  p = o + U*p.y + Z*p.z; n = F*n.x + U*n.y + Z*n.z; if(uMode > 1.5) p.y += aSwim.y*.26*sin(ph*1.6 + 1.2); }`;
const BEND_N = "bentP = position; bendBody(bentP, objectNormal);";
const SWIM_BODY = "vTint = aTint; vOP = position; vPart = aFin.x; transformed = bentP;";
const SWIM_BODY_D = "vTint = aTint; vOP = position; vPart = aFin.x; { vec3 n0 = vec3(0., 1., 0.); bendBody(transformed, n0); }";
/**
 * How supple a sculpted body is.
 *
 * @param id - One of `BODIES`.
 * @returns The strength of the swimming wave, how far the body curls into a turn, how far the neck turns, and where along the body the
 * neck ends.
 * @example
 * ```ts
 * import { suppleness } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(suppleness("orca"));
 * ```
 */
export const suppleness = (id: string) => {
  const b = BODIES[id];
  const x = b?.flex ?? {};
  return {
    wave: x.wave ?? 1,
    turn: x.turn ?? 0.7,
    neck: x.neck ?? (b?.mode === 2 ? 0.3 : b?.mode === 1 ? 0 : 0.1),
    until: x.until ?? 0.18,
  };
};
export function bodyMaterials(id: string) {
  const b = BODIES[id];
  const fx = suppleness(id);
  const u = {
    uSupple: { value: new THREE.Vector3(fx.wave, fx.turn, fx.until) },
    uMode: { value: b.mode },
    uMot: { value: b.mottle },
    uFur: { value: id === "otter" ? 1 : 0 },
  };
  const m = patch(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: b.rough,
      side: THREE.DoubleSide,
      clearcoat: b.rough < 0.5 ? 0.25 : 0,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.55,
    }),
    {
      key: "body",
      uniforms: u,
      vertexHead: BODY_HEAD,
      normalVertex: BEND_N,
      vertex: SWIM_BODY,
      fragmentHead: `varying vec3 vTint, vOP; varying float vPart; uniform float uMot, uFur; ${NOISE} float bh;`,
      color: `{ float a = n3(vOP*38.), b = n3(vOP*vec3(120.,150.,150.)), f = n3(vOP*vec3(90.,520.,520.)); bh = mix(a*.6+b*.4, f, uFur); if(vPart < 3.5) diffuseColor.rgb *= vTint*(1. + (bh-.5)*2.2*uMot); }`,
      normal: `if(vPart < 3.5) normal = bump(normal, -vViewPosition, bh*(.010+.05*uMot)*length(vViewPosition)*.06, 1.0);`,
      emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*.10;`,
    },
  );
  return {
    m,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: "bodyd",
      uniforms: u,
      vertexHead: BODY_HEAD,
      vertex: SWIM_BODY_D,
    }),
  };
}
export function materials(s: Species, map: THREE.Texture, belly: string | null) {
  const u = {
    uWave: { value: s.wave ?? 0.5 },
    uPlan: { value: s.shape === "side" ? 0 : s.id.startsWith("turtle") ? 2 : 1 },
    uPecCol: { value: new THREE.Color(s.pec ?? "#fff") },
    uBelly: { value: new THREE.Color(belly ?? "#ddd") },
  };
  const vert = s.shape === "side" ? SWIM_SIDE : SWIM_PLAN;
  const nv = s.shape === "side" ? SWIM_SIDE_N : "";
  const fh =
    "varying float vFin, vPec, vBelly, vMid; varying vec3 vTint; varying vec2 vPUv; uniform vec3 uPecCol, uBelly; uniform float uPlan;";
  const pecA = `if(vPec > 0.5){ float ty = (vPUv.y-.5)*2.0; float rr = 0.5+0.5*sin(ty*21.0); float ed = 1.0-smoothstep(0.80,1.0,length(vec2(max(vPUv.x-.35,0.0)/.65, ty*(1.25-vPUv.x*.3)))); diffuseColor = vec4(uPecCol*uPecCol*(0.55+0.45*rr), ed*mix(0.55,0.16,vPUv.x)*(0.55+0.75*rr)); }`;
  const m = patch(
    new THREE.MeshPhysicalMaterial({
      map,
      roughness: s.shape === "plan" ? 0.68 : 0.42,
      metalness: 0,
      side: THREE.DoubleSide,
      alphaTest: 0.02,
      alphaToCoverage: true,
      clearcoat: s.shape === "plan" ? 0.06 : 0.35,
      clearcoatRoughness: 0.35,
      envMapIntensity: s.shape === "plan" ? 0.35 : 0.9,
    }),
    {
      key: `fish${s.shape}`,
      uniforms: u,
      vertexHead: HEAD,
      vertex: vert,
      normalVertex: nv,
      fragmentHead: fh,
      // Where the photograph is clear inside the body, such as in the notch behind a fin, the skin comes from nearer the middle of the flank.
      color: `if(vFin > .5 && vPec < .5 && !gl_FrontFacing) discard; if(uPlan < .5 && vFin < .001 && vPec < .5){ if(diffuseColor.a < .97) for(int i = 1; i < 13; i++){ vec4 q = textureLod(map, mix(vMapUv, vec2(vMapUv.x, vMid), float(i)/12.), 0.); if(q.a > .97){ diffuseColor = q; break; } } } diffuseColor.rgb *= vTint; if(uPlan > .5) diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.3))*.62; ${pecA} if(vBelly > 0.5 && uBelly.r < 2.0) diffuseColor.rgb = uBelly*uBelly*(0.45+0.55*smoothstep(.0,.16,diffuseColor.g));
      float fishL = dot(diffuseColor.rgb, vec3(.3,.6,.1));`,
      // The photograph's own fine contrast stands in for scales catching the light.
      normal: `{ float h = dot(texture2D(map, vMapUv).rgb, vec3(.33)); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(h), dFdy(h)); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); if(abs(det) > 1e-9 && vPec < 0.5){ vec3 gr = sign(det)*(dh.x*r1 + dh.y*r2); float gl = length(gr)/abs(det); normal = normalize(normal - gr/abs(det)*min(0.012, 0.35/max(gl,1e-4))); } }`,
      emissive: `totalEmissiveRadiance += diffuseColor.rgb*uShallow*(0.10 + (uPlan > .5 ? 0. : vFin*0.35));`,
    },
  );
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 }), {
    key: `fishd${s.shape}`,
    uniforms: u,
    vertexHead: HEAD,
    vertex: vert,
  });
  return { m, depth };
}
