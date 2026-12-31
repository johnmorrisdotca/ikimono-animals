// The vent crab and the eelpout.
import * as THREE from "three";
import { type Model, NOISE, patch, registerSpecies } from "../../engine/index.ts";
import { type Gait, move as crawl, spawn as settle } from "../crustaceans/crawl.ts";
import { crab } from "../crustaceans/models.ts";
import { Bag, blend, col, HEAD, lerp, S } from "./parts.ts";

// ---------- Vent crab ----------
const GAIT: Gait = { sideways: true, walk: 0.5, run: 2.2, stride: 0.1, rest: [2, 9], fright: "run", waves: true };
const bone = new THREE.Color("#cfc8b6");
const ivory = new THREE.Color("#e6e1d4");
const grey = new THREE.Color("#a79f8c");
const dark = new THREE.Color("#3a2a20");
const ventcrab = () =>
  crab({
    rough: 0.48,
    coat: 0.35,
    mottle: 0.16,
    shell: (p, up) =>
      bone
        .clone()
        .lerp(ivory, S(up, 0, 0.8))
        .lerp(grey, S(-up, 0.1, 0.8) * 0.5 + 0.18 * Math.abs(Math.sin(p.x * 31) * Math.sin(p.z * 27))),
    claw: (_p, t) => ivory.clone().lerp(dark, t * 0.85),
    leg: (_p, t) =>
      bone
        .clone()
        .lerp(ivory, 0.5 + 0.5 * Math.sin(t * 24))
        .lerp(grey, S(t, 0.85, 1) * 0.7),
  });
registerSpecies({
  id: "ventcrab",
  name: "Vent crab",
  latin: "Bythograea thermydron",
  group: "Crabs, shrimp and lobsters",
  cm: 13,
  water: "salt",
  temp: [2, 25],
  diet: "both",
  temper: "nippy",
  speed: GAIT.walk,
  zone: [0, 0],
  shape: "side",
  wave: 0.571,
  mood: "flare",
  most: 30,
  model: ventcrab,
  spawn: settle(GAIT),
  move: crawl(GAIT),
});
// ---------- Vent eelpout: curls into a ring when touched ----------
const row = (t: [number, number][]) => (x: number) => {
  let i = 0;
  while (i < t.length - 2 && t[i + 1][0] < x) i++;
  const [a, p] = t[i];
  const [b, q] = t[i + 1];
  const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return lerp(p, q, k * k * (3 - 2 * k));
};
const high = row([
  [0, 0.012],
  [0.02, 0.03],
  [0.07, 0.046],
  [0.14, 0.055],
  [0.25, 0.058],
  [0.4, 0.052],
  [0.7, 0.032],
  [0.92, 0.012],
  [1, 0.003],
]);
const wide = row([
  [0, 0.014],
  [0.02, 0.034],
  [0.06, 0.046],
  [0.12, 0.046],
  [0.2, 0.04],
  [0.4, 0.032],
  [0.7, 0.018],
  [1, 0.002],
]);
const CURL = /* glsl */ `vTint = aTint; vOP = position; vLen = length(instanceMatrix[0].xyz); vK = aK; { float s = .5 - position.x, k = aSwim.w*5.2; float w = aSwim.y*(.15+.85*s)*2.7*sin(7.5*s - aSwim.x) + aSwim.z*(s-.3)*(s-.3)*.8; float th = k*s; vec2 c = k > .01 ? vec2(.5 - sin(th)/k*1. , (1.-cos(th))/k) : vec2(position.x, 0.); vec2 n = vec2(sin(th), cos(th)); float z = transformed.z + w*(1.-aSwim.w); if(aK.x > .5 && aK.x < 1.5) z += .010*aK.y*sin(position.x*60. + uTime*4. + aSwim.x); if(aK.x > 2.5) z += aK.w*aK.y*(.030 + .022*sin(uTime*2.2 + aSwim.x*.7)); transformed.xz = c + n*z; }`;
function eelpout(): Model {
  const b = new Bag();
  const o = new THREE.Vector3();
  const pink = col("#dcb9ac");
  const pale = col("#efe0d4");
  const lip = col("#c98f86");
  const fin = col("#e8cfc4");
  b.grid(70, 16, (u, v) => {
    const x = u * u * 0.35 + u * 0.65;
    const f = v * 6.28318;
    const s = Math.sin(f);
    const c = Math.cos(f);
    const mouth = Math.exp(-(((x - 0.012) / 0.035) ** 2)) * Math.exp(-(((s + 0.42) / 0.16) ** 2));
    o.set(
      0.5 - x,
      s * high(x) * (s < 0 ? 1.05 : 1) - (x < 0.1 ? 0.008 * (1 - x / 0.1) : 0),
      Math.sign(c) * Math.abs(c) ** 0.85 * wide(x) * (1 - 0.3 * mouth),
    );
    b.add(o, blend(blend(pink, pale, S(-s, -0.1, 0.9)), lip, Math.min(1, mouth * 1.4)), [0, x, 0, 0]);
  });
  for (const [a, up, h] of [
    [0.17, 1, 0.03],
    [0.42, -1, 0.024],
  ] as const)
    b.grid(70, 2, (u, v) => {
      const x = lerp(a, 1, u);
      o.set(0.5 - x - v * 0.012, up * (high(x) * 0.93 + v * h * Math.min(1, u * 8) * (1 - 0.3 * u)), 0);
      b.add(o, blend(pink, fin, v), [1, v, u, 0]);
    });
  for (const s of [1, -1]) {
    b.grid(8, 7, (u, v) => {
      const a = (v - 0.5) * 1.9;
      o.set(0.5 - 0.165 - Math.cos(a) * u * 0.072, -0.018 + Math.sin(a) * u * 0.052, s * (0.04 + u * 0.012));
      b.add(o, blend(pink, fin, u), [3, u, v, s]);
    });
    b.grid(7, 10, (u, v) => {
      const a = u * Math.PI;
      const f = v * 6.28318;
      const r = 0.0085;
      o.set(0.5 - 0.062 + Math.cos(f) * Math.sin(a) * r, 0.024 + Math.sin(f) * Math.sin(a) * r, s * (0.03 + Math.cos(a) * r * 0.8));
      b.add(o, a < 1.05 ? [0.012, 0.013, 0.02] : col("#6f7f8c"), [2, u, v, 0]);
    });
  }
  const vertexHead = `${HEAD} attribute vec4 aK; varying vec4 vK;`;
  return {
    geometry: b.done(),
    material: patch(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.46,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        side: THREE.DoubleSide,
        envMapIntensity: 0.6,
        transparent: false,
        alphaToCoverage: true,
      }),
      {
        key: "eelpout",
        vertexHead,
        vertex: CURL,
        normalVertex:
          "{ float th = aSwim.w*5.2*(.5 - position.x); objectNormal.xz = objectNormal.x*vec2(cos(th), -sin(th)) + objectNormal.z*vec2(sin(th), cos(th)); }",
        fragmentHead: `varying vec3 vTint, vOP; varying float vLen; varying vec4 vK; ${NOISE} float bh;`,
        color: `{ float a = n3(vOP*42.), c = n3(vOP*150.), d = n3(vOP*vec3(16.,30.,30.)+4.); bh = a*.4 + c*.6; if(vK.x < 1.5 || vK.x > 2.5) diffuseColor.rgb *= vTint*(.74+.34*a+.16*c)*mix(vec3(1.), vec3(.86,.70,.68), smoothstep(.5,.75,d)); if((vK.x > .5 && vK.x < 1.5) || vK.x > 2.5){ float ray = .5+.5*sin(vK.z*(vK.x > 2. ? 70. : 420.)); diffuseColor.rgb *= .75+.4*ray; diffuseColor.a = mix(.95, .45 + .4*ray, vK.y); } if(vK.x < .5) diffuseColor.rgb *= 1. - .55*smoothstep(.0035,.0,abs(vOP.x - .355 - vOP.y*.25 + abs(vOP.y)*.25))*smoothstep(.045,.02,abs(vOP.y+.012)); }`,
        normal: "normal = bump(normal, -vViewPosition, bh*.005*vLen, 1.);",
        emissive: "",
      },
    ),
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
      key: "eelpoutd",
      vertexHead,
      vertex: CURL,
      fragmentHead: "varying vec4 vK;",
    }),
  };
}
registerSpecies({
  id: "eelpout",
  name: "Vent eelpout",
  latin: "Thermarces cerberus",
  group: "Unusual fish",
  cm: 45,
  water: "salt",
  temp: [2, 14],
  diet: "meat",
  temper: "calm",
  speed: 0.16,
  zone: [0.04, 0.2],
  shape: "side",
  wave: 0.7,
  mood: "tuck",
  most: 12,
  model: async () => eelpout(),
});
