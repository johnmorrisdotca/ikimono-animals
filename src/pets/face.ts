import * as THREE from "three";
import { texture } from "../engine/index.ts";
import type { Look, Moving } from "./pet.ts";

/** One eye in the pixels of the photograph: its middle, half its width and height, and how far it slants. */
export interface Eye {
  at: [number, number];
  r: [number, number];
  slant: number;
}
/** An animal that looks at you: a photograph laid over a sculpted head. Lengths are pixels of the photograph unless told otherwise. */
export interface Face {
  path: string;
  size: [number, number];
  /** metres in a pixel */
  scale: number;
  /** the point the head turns about */
  mid: [number, number];
  /** how far each point of the picture stands out */
  relief(x: number, y: number): number;
  eyes: [Eye, Eye];
  /** GLSL that colours the eyeball: `d` from the middle of the eye, `f` from the middle of the iris, `o` the middle, `ball` the result */
  ball: string;
  /** highlights: across, down, size */
  shine: [number, number, number];
  /** farthest the eyes turn: aside, up, down */
  gaze: [number, number, number];
  /** below this line in the picture nothing sways with the ears */
  ears: number;
  /** how far an ear moves, in metres */
  flap: number;
  /** where the fur over the lid is taken from, above the eye */
  brow: number;
  /** the head goes down as it leans in, in metres: forward, down */
  lean: [number, number];
  /** seconds between twitches */
  twitch: number;
  /** nods and tilts, 1 is calm */
  lively?: number;
}
export const bump = (x: number, y: number, a: number, b: number) => Math.exp(-((x / a) ** 2 + (y / b) ** 2));

/** Makes the head, in metres, and gives the function that moves it. It is made to be seen from in front. */
export async function face(F: Face): Promise<Moving> {
  const [W, H] = F.size;
  const M = F.scale;
  const map = await texture(F.path, { srgb: true, flipY: true });
  const g = new THREE.PlaneGeometry(W * M, H * M, 150, Math.round((150 * H) / W));
  const p = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const x = uv.getX(i) * W;
    const y = (1 - uv.getY(i)) * H;
    p.setXYZ(i, (x - F.mid[0]) * M, (F.mid[1] - y) * M, F.relief(x, y) * M);
  }
  g.computeVertexNormals();
  const u = { uGaze: { value: new THREE.Vector2() }, uLid: { value: 0 }, uWide: { value: 0.4 }, uEar: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({
    map,
    roughness: 1,
    envMapIntensity: 0.35,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide,
  });
  const f1 = (n: number) => n.toFixed(4);
  const v2 = (a: [number, number]) => `vec2(${a.map(f1).join()})`;
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, u);
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nuniform float uEar;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      { vec2 e = vec2(uv.x, 1.-uv.y)*${v2(F.size)}; float tip = smoothstep(${f1(F.ears)}, ${f1(F.ears * 0.12)}, e.y), side = e.x - ${f1(F.mid[0])}; transformed.x += tip*tip*(side < 0. ? -min(uEar, 0.) : -max(uEar, 0.))*${f1(F.flap)}; transformed.y -= tip*tip*abs(uEar)*step(0., side*uEar)*${f1(F.flap * 0.27)}; }`,
    );
    q.fragmentShader = q.fragmentShader
      .replace(
        "#include <map_pars_fragment>",
        `#include <map_pars_fragment>
      uniform vec2 uGaze; uniform float uLid, uWide;
      vec3 px(vec2 e){ return texture2D(map, vec2(e.x/${f1(W)}, 1.-e.y/${f1(H)})).rgb; }
      void eye(inout vec3 c, vec2 e, vec2 o, vec2 R, float tilt){ vec2 d = e-o; float a = d.x*cos(tilt)+d.y*sin(tilt), b = -d.x*sin(tilt)+d.y*cos(tilt), top = R.y*.98*sqrt(max(0.,1.-pow(a/(R.x*.99),2.))), open_ = smoothstep(1.02,.93, length(vec2(a,b)/R)), z = R.y/63.; if(open_ <= 0.) return;
        vec2 f = d-uGaze; float r = length(f); vec3 ball; ${F.ball} ball *= mix(.42, 1.06, smoothstep(-top, -top+30.*z, b)); // the shadow of the upper lid
        vec2 h = d-vec2(${f1(F.shine[0])},${f1(F.shine[1])}); float shine = smoothstep(1.,.55, length(h*vec2(1.,.72))/${f1(F.shine[2])}) + .5*smoothstep(.66,.33, length(d-vec2(-20.,22.)*z)/${f1(F.shine[2])}); ball += vec3(.95,.97,1.)*shine*.8;
        float lid = -top - 2.*z + uLid*(2.*top + 4.*z), shut = smoothstep(lid+2.*z, lid-2.*z, b); vec3 fur = px(vec2(e.x, o.y - ${f1(F.brow)} - (b + top)*.42)); fur = mix(fur, vec3(.05,.035,.03), smoothstep(lid-9.*z, lid-1.*z, b)*.9); ball = mix(ball, fur, shut*step(.001, uLid)); c = mix(c, ball, open_); }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      { vec2 e = vec2(vMapUv.x, 1.-vMapUv.y)*${v2(F.size)}; vec3 c = diffuseColor.rgb; ${F.eyes.map((q) => `if(distance(e, ${v2(q.at)}) < ${f1(Math.max(...q.r) * 1.1)}) eye(c, e, ${v2(q.at)}, ${v2(q.r)}, ${f1(q.slant)});`).join(" ")} diffuseColor.rgb = c; }`,
      );
  };
  const head = new THREE.Group();
  const skin = new THREE.Mesh(g, m);
  skin.castShadow = true;
  skin.renderOrder = 1;
  skin.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  head.add(skin);
  const goal = new THREE.Vector3(0, -0.2, 0.4);
  const n = F.lively ?? 1;
  let next = 0;
  let blink = 3;
  let clock = 0;
  let tilt = 0;
  let want = 0;
  let start = -9;
  const { sin, floor, max, min } = Math;
  const clamp = THREE.MathUtils.clamp;
  /** It watches what it is given; close by, its pupils grow. */
  const move = (t: number, look: Look) => {
    const dt = clamp(t - clock, 0, 0.1);
    clock = t;
    if (t > next) {
      next = t + 5 + (sin(t * 7.3) + 1) * 3;
      want = sin(t * 5.3) * 0.07 * n;
    }
    goal.lerp(look, 1 - Math.exp(-dt * 5));
    tilt += (want - tilt) * (1 - Math.exp(-dt * 2.2));
    const side = goal.x;
    const flat = max(0.15, goal.z);
    const lean = THREE.MathUtils.smoothstep(sin(t * 0.31 - 1.2), 0.1, 0.9);
    const fright = max(0, 1 - (t - start) / 1.6);
    u.uGaze.value.set(
      clamp((side / flat) * F.gaze[0] * 2.2, -F.gaze[0], F.gaze[0]),
      clamp((-goal.y / flat) * F.gaze[2] * 2, -F.gaze[1], F.gaze[2]),
    );
    head.rotation.set(
      0.08 + lean * 0.1 + sin(t * 0.37) * 0.015 - fright * 0.1,
      clamp(side * 0.9, -0.17, 0.17),
      tilt + sin(t * 0.23) * 0.02 * n,
    );
    head.position.set(
      sin(t * 0.13) * 0.018,
      sin(t * 0.9) * 0.003 + sin(t * 0.17) * 0.01 - lean * F.lean[1],
      sin(t * 0.11 + 1) * 0.015 + lean * F.lean[0] - fright * 0.06,
    );
    u.uWide.value += (max(fright, 0.38 + 0.42 * max(0, sin(t * 0.29))) - u.uWide.value) * min(1, dt * (fright ? 12 : 2));
    if (t > blink + 0.34) blink = t + 2.4 + (sin(t * 5.7) + 1) * 2.2;
    const b = (t - blink) / 0.34;
    u.uLid.value = b > 0 && b < 1 ? sin(b * Math.PI) : 0;
    const e = (t % F.twitch) / 0.5;
    u.uEar.value = e < 1 ? sin(e * Math.PI * 2) * (floor(t / F.twitch) % 2 ? 1 : -1) * (1 - e) : 0;
  };
  return {
    head,
    move,
    startle(t) {
      start = t;
      blink = t + 0.12;
    },
  };
}
