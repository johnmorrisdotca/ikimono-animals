import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { water } from "../engine/index.ts";
import type { AirKit } from "./kit.ts";

/** Insects on and above the water. All of them follow from the scene's own time, so several displays agree. */
const { sin, cos, PI, floor, exp } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = V();
const N = V();
const UP = V(0, 1, 0);
const S = V();
const hash = (a: number, b: number, c: number) => {
  const x = sin(a * 91.7 + b * 13.13 + c * 57.31) * 43758.5;
  return x - floor(x);
};
/** One thin tube through the given points. */
const wire = (pts: THREE.Vector3[], r: number) =>
  pts.slice(1).map((b, i) => {
    const a = pts[i]!;
    const d = b.clone().sub(a);
    return new THREE.CylinderGeometry(r * 0.8, r, d.length(), 5, 1)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()))
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  });

/** Where the four long legs of a water strider touch the water, for a span of 1. */
const FEET: [number, number][] = [
  [0.2, 0.46],
  [0.2, -0.46],
  [-0.42, 0.3],
  [-0.42, -0.3],
];
function striderGeometry() {
  const g: THREE.BufferGeometry[] = [
    new THREE.SphereGeometry(1, 14, 10).scale(0.155, 0.026, 0.03).translate(-0.02, 0.075, 0),
    new THREE.SphereGeometry(1, 10, 8).scale(0.035, 0.024, 0.03).translate(0.15, 0.078, 0),
  ];
  for (const s of [-1, 1]) {
    g.push(
      new THREE.SphereGeometry(0.013, 8, 6).translate(0.165, 0.084, s * 0.024),
      ...wire([V(0.08, 0.07, s * 0.02), V(0.17, 0.085, s * 0.07), V(0.24, 0.004, s * 0.06)], 0.007),
      ...wire([V(0.18, 0.08, s * 0.01), V(0.26, 0.1, s * 0.05)], 0.004),
    );
    g.push(
      ...wire([V(0.03, 0.07, s * 0.025), V(0.1, 0.115, s * 0.24), V(0.2, 0.006, s * 0.46), V(0.24, 0.001, s * 0.52)], 0.0085),
      ...wire([V(-0.02, 0.07, s * 0.025), V(-0.18, 0.115, s * 0.16), V(-0.42, 0.006, s * 0.3), V(-0.48, 0.001, s * 0.33)], 0.0085),
    );
  }
  return mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)))!;
}

export interface Striders {
  n: number;
  /** the part of the water they keep to */
  x: [number, number];
  z: [number, number];
  /** larger than life */
  big?: number;
}
/** Water striders: they stand on the water, dart, and glide to a stop. Under each foot the water bends, and on the ground every foot throws a round shadow with a bright edge. */
export function striders(k: AirKit, f: Striders, unit: number, ground: (x: number, z: number) => number, eye: { y: number }) {
  const L = 5 * unit * (f.big ?? 1);
  const y0 = water.uSurfaceY.value;
  const W = f.x[1] - f.x[0];
  const D = f.z[1] - f.z[0];
  const me = Array.from({ length: f.n }, (_, i) => ({
    i,
    T: 1.8 + k.rnd() * 3.2,
    c: k.rnd(),
    k: k.rnd() * 99,
    s: 0.75 + k.rnd() * 0.4,
    x: f.x[0] + W * ((i + 0.2 + 0.6 * k.rnd()) / f.n),
    z: f.z[0] + D * k.rnd(),
  }));
  const bugs = new THREE.InstancedMesh(striderGeometry(), new THREE.MeshStandardMaterial({ color: "#2a2118", roughness: 0.55 }), f.n);
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  const feet = FEET.map((p) => `vec2(${p.map((v) => v.toFixed(3)).join()})`);
  const spot = (body: string, extra: object = {}) =>
    new THREE.ShaderMaterial({
      uniforms: { ...water },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      ...extra,
      vertexShader:
        "varying vec2 vP; void main(){ vP = vec2(position.x, position.z); gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec2 vP; uniform float uNight, uRain; uniform vec3 uShallow; void main(){ float dark = 0., rim = 0.; ${body} }`,
    });
  const dents = new THREE.InstancedMesh(
    flat,
    spot(
      `${feet.map((p) => `{ float r = length(vP - ${p}); dark = max(dark, smoothstep(.10,.02,r)); rim += exp(-pow((r-.10)/.035,2.)); }`).join("")} gl_FragColor = vec4(uShallow*rim*.55*(1.-uNight), dark*.6);`,
    ),
    f.n,
  );
  const shade = new THREE.InstancedMesh(
    flat,
    spot(
      `${feet.map((p) => `{ float r = length(vP - ${p}); dark = max(dark, smoothstep(.215,.10,r)); rim += exp(-pow((r-.235)/.05,2.)); }`).join("")} dark = max(dark, .6*smoothstep(1.,.3,length(vP/vec2(.24,.075)))); float day = (1.-uNight)*(1.-.8*uRain); gl_FragColor = vec4(vec3(1.,.95,.75)*rim*(1.-dark)*.08*day, dark*.78*day);`,
      { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 },
    ),
    f.n,
  );
  dents.renderOrder = 1;
  shade.renderOrder = 1;
  for (const m of [bugs, dents, shade]) {
    m.frustumCulled = false;
    m.name = "insects";
    k.group.add(m);
  }
  const spotAt = (o: (typeof me)[number], q: number, p: THREE.Vector3) =>
    p.set(
      Math.min(f.x[1], Math.max(f.x[0], o.x + (hash(q, 1, o.k) - 0.5) * L * 7)),
      y0,
      Math.min(f.z[1], Math.max(f.z[0], o.z + (hash(q, 2, o.k) - 0.5) * L * 7)),
    );
  const A = V();
  const B = V();
  const C = V();
  const yawAt = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(-(b.z - a.z), b.x - a.x);
  const sun = water.uSunDir.value;
  const place = (t: number) => {
    const below = eye.y < y0;
    for (const o of me) {
      // seen from the water they hang just under the surface, which would hide them otherwise
      const w = t / o.T + o.c;
      const q = floor(w);
      const u = (w - q) * o.T;
      spotAt(o, q, A);
      spotAt(o, q + 1, B);
      spotAt(o, q + 2, C); // a kick, a glide that dies away, then it turns to where it goes next
      const go = (1 - exp(-u * 4.5)) / (1 - exp(-o.T * 4.5));
      const y1 = yawAt(A, B);
      const y2 = yawAt(B, C);
      const turn = THREE.MathUtils.smoothstep(u, o.T * 0.62, o.T * 0.82);
      const yaw = y1 + Math.atan2(sin(y2 - y1), cos(y2 - y1)) * turn;
      P.lerpVectors(A, B, go);
      const s = L * o.s;
      Q.setFromEuler(E.set(0, yaw, 0));
      P.y = y0 - (below ? 0.125 * s : 0);
      bugs.setMatrixAt(o.i, M.compose(P, Q, S.setScalar(s)));
      P.y = y0 + (below ? -0.13 : 0.004) * s;
      dents.setMatrixAt(o.i, M.compose(P, Q, S));
      P.y = y0;
      let gy = ground(P.x, P.z);
      let gx = P.x;
      let gz = P.z;
      for (let j = 0; j < 3; j++) {
        const d = (y0 - gy) / Math.max(0.35, sun.y) / 1.33;
        gx = P.x - sun.x * d;
        gz = P.z - sun.z * d;
        gy = ground(gx, gz);
      }
      N.set(ground(gx - 0.2, gz) - ground(gx + 0.2, gz), 0.4, ground(gx, gz - 0.2) - ground(gx, gz + 0.2)).normalize();
      Q.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, N));
      shade.setMatrixAt(o.i, M.compose(P.set(gx, gy, gz).addScaledVector(N, 0.05), Q, S.setScalar(s * 1.25)));
    }
    for (const m of [bugs, dents, shade]) m.instanceMatrix.needsUpdate = true;
  };
  place(0);
  k.ticks.push(place);
}

const PAINT: Record<
  string,
  {
    cm: number;
    beat: number;
    /** a colour from vW, the place on the wing (0 at the body, 1 at the tip), and `hind` */
    top: string;
    under: string;
  }
> = {
  morpho: {
    cm: 13,
    beat: 4.2,
    top: "c = mix(vec3(.02,.16,.62), vec3(.10,.48,.95), smoothstep(.1,.6,vW.x)); c = mix(c, vec3(.012), edge);",
    under:
      "c = mix(vec3(.17,.10,.055), vec3(.30,.20,.11), n1); float e = length((vW-vec2(.55,hind>.5?.42:-.28))*vec2(1.,1.1)); c = mix(c, vec3(.62,.48,.2), smoothstep(.11,.09,e)); c = mix(c, vec3(.02), smoothstep(.08,.06,e));",
  },
  tigerbutterfly: {
    cm: 8,
    beat: 5.5,
    top: "c = vec3(.86,.30,.035); float v = smoothstep(.10,.02,abs(fract(atan(vW.y,vW.x+.05)*3.4)-.5)); c = mix(c, vec3(.02), max(edge, v*.9)); c = mix(c, vec3(.9), step(.5,edge)*smoothstep(.62,.7,n1));",
    under:
      "c = vec3(.78,.36,.09); float v = smoothstep(.10,.02,abs(fract(atan(vW.y,vW.x+.05)*3.4)-.5)); c = mix(c, vec3(.03), max(edge, v*.9)); c = mix(c, vec3(.9), step(.5,edge)*smoothstep(.62,.7,n1));",
  },
  sulphur: {
    cm: 6,
    beat: 7,
    top: "c = mix(vec3(.93,.78,.12), vec3(.95,.88,.42), vW.x); c = mix(c, vec3(.10,.07,.03), edge*(1.-hind)*.8);",
    under: "c = vec3(.88,.82,.42) * (.9+.2*n1);",
  },
};
export interface Butterflies {
  kind: string;
  n: number;
  at: [number, number, number];
  range: [number, number, number];
  big?: number;
}
/** Butterflies that tumble along over the water. They stay away at night and in the rain. */
export function butterflies(k: AirKit, f: Butterflies, unit: number) {
  const b = PAINT[f.kind]!;
  const L = (b.cm * unit * (f.big ?? 1)) / 2;
  const fore = new THREE.Shape();
  const hind = new THREE.Shape();
  fore.moveTo(0, 0.04);
  fore.bezierCurveTo(0.25, 0.42, 0.7, 0.72, 0.98, 0.62);
  fore.bezierCurveTo(1.06, 0.5, 0.86, 0.28, 0.8, 0.05);
  fore.bezierCurveTo(0.6, -0.06, 0.2, -0.06, 0, -0.04);
  hind.moveTo(0, 0.02);
  hind.bezierCurveTo(0.3, 0.06, 0.62, 0.1, 0.76, -0.02);
  hind.bezierCurveTo(0.82, -0.3, 0.62, -0.62, 0.36, -0.64);
  hind.bezierCurveTo(0.16, -0.6, 0.04, -0.3, 0, -0.12);
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, side: number, h: number) => {
    const n = g.getAttribute("position").count;
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      w.set([x, y, side, h], i * 4);
      if (side) p.setXYZ(i, y, h ? -0.004 : 0, side * x);
    }
    g.setAttribute("aWing", new THREE.BufferAttribute(w, 4));
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  for (const s of [-1, 1]) {
    add(new THREE.ShapeGeometry(fore, 8), s, 0);
    add(new THREE.ShapeGeometry(hind, 8), s, 1);
  }
  add(new THREE.SphereGeometry(1, 10, 8).scale(0.36, 0.045, 0.045).translate(-0.05, 0, 0), 0, 0);
  for (const s of [-1, 1]) for (const w of wire([V(0.28, 0.02, s * 0.02), V(0.52, 0.1, s * 0.16)], 0.008)) add(w, 0, 0);
  const g = mergeGeometries(parts)!;
  const beat = new THREE.InstancedBufferAttribute(new Float32Array(f.n), 1);
  g.setAttribute("aBeat", beat);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...water },
    vertexShader:
      "attribute vec4 aWing; attribute float aBeat; varying vec2 vW; varying float vSide, vHind, vLift; varying vec3 vN; void main(){ vec3 p = position; vW = aWing.xy; vSide = aWing.z; vHind = aWing.w; float a = aBeat - aWing.w*.12, c = cos(a), s = sin(a); vN = vec3(0.,1.,0.); if (abs(aWing.z) > .5) { float r = abs(p.z); p.z = aWing.z*r*c; p.y += r*s; vN = vec3(0., c, -aWing.z*s); } vN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vN); vec4 w = modelMatrix*instanceMatrix*vec4(p,1.); vLift = w.y; gl_Position = projectionMatrix*viewMatrix*w; }",
    fragmentShader: `varying vec2 vW; varying float vSide, vHind, vLift; varying vec3 vN; uniform vec3 uSunDir, uSunCol; uniform float uNight; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } void main(){ float hind = vHind, n1 = hs(floor(vW*16.)), edge = hind > .5 ? smoothstep(.50,.62,length(vW-vec2(.18,-.02))) : smoothstep(.76,.90,length(vW*vec2(1.,.72))); vec3 c; vec3 n = gl_FrontFacing == (vSide > 0.) ? vN : -vN; bool upper = dot(n, vN) > 0.; if (abs(vSide) < .5) c = vec3(.03,.025,.02); else if (upper) { ${b.top} } else { ${b.under} } float d = dot(n, uSunDir); vec3 light = uSunCol*(max(d,0.)*.75 + max(-d,0.)*.28) + vec3(.34,.40,.46); gl_FragColor = vec4(c*light*mix(1.,.12,uNight), 1.); }`,
  });
  const m = new THREE.InstancedMesh(g, mat, f.n);
  const me = Array.from({ length: f.n }, (_, i) => ({ i, a: k.rnd() * PI * 2, b: k.rnd(), c: k.rnd(), s: 0.85 + k.rnd() * 0.3 }));
  const R = f.range;
  const A = V();
  m.frustumCulled = false;
  m.name = "insects";
  k.group.add(m);
  const at = (o: (typeof me)[number], t: number, p: THREE.Vector3) => {
    const w = 0.16 * (0.8 + 0.4 * o.b);
    const a = t * w + o.a * 7;
    return p.set(
      f.at[0] + R[0] * (0.62 * sin(a) + 0.28 * sin(a * 2.7 + o.a) + 0.06 * sin(a * 11 + o.c * 9)),
      f.at[1] + R[1] * (0.5 * sin(a * 1.9 + o.c * 9) + 0.22 * sin(a * 9.1 + o.a) + 0.12 * sin(a * 23 + o.b * 5)),
      f.at[2] + R[2] * (0.62 * cos(a * 0.87 + o.a) + 0.28 * sin(a * 2.3 + o.c * 5) + 0.07 * cos(a * 12.7)),
    );
  };
  let there = 1;
  let last = 0;
  const place = (t: number) => {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    there += ((water.uNight.value > 0.45 || water.uRain.value > 0.3 ? 0 : 1) - there) * Math.min(1, dt * 0.8);
    m.visible = there > 0.02;
    for (const o of me) {
      at(o, t, P);
      at(o, t + 0.25, A).sub(P);
      const h = Math.hypot(A.x, A.z);
      const glide = sin(t * 0.7 * (1 + o.b) + o.a) > 0.72 ? 1 : 0;
      const f1 = t * b.beat * PI * 2 * o.s + o.a * 3;
      beat.setX(o.i, glide ? 0.28 : 0.35 + 0.95 * sin(f1));
      P.y += glide ? 0 : -L * 0.16 * sin(f1);
      Q.setFromEuler(
        E.set(0.75 * sin(t * 0.9 * (0.7 + o.c) + o.a * 3), Math.atan2(-A.z, A.x), 0.25 + Math.atan2(A.y, h + 0.01) * 0.5, "YZX"),
      );
      m.setMatrixAt(o.i, M.compose(P, Q, S.setScalar(L * o.s * there)));
    }
    m.instanceMatrix.needsUpdate = beat.needsUpdate = true;
  };
  place(0);
  k.ticks.push(place);
}

export interface Swarm {
  n: number;
  at: [number, number, number];
  range: [number, number, number];
  color?: string;
  size?: number;
}
/** A dancing cloud of midges or mayflies: each one rises and falls on the spot while the cloud wanders. */
export function swarm(k: AirKit, f: Swarm) {
  const p = new Float32Array(f.n * 3);
  const r = new Float32Array(f.n * 3);
  for (let i = 0; i < f.n; i++) {
    const a = k.rnd() * PI * 2;
    const c = k.rnd() * 2 - 1;
    const q = Math.cbrt(k.rnd());
    const s = Math.sqrt(1 - c * c);
    p.set([cos(a) * s * q * f.range[0], c * q * f.range[1], sin(a) * s * q * f.range[2]], i * 3);
    r.set([k.rnd(), k.rnd(), k.rnd()], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("aR", new THREE.BufferAttribute(r, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...water,
        uTime: k.time,
        uC: { value: new THREE.Color(f.color ?? "#2c261c") },
        uS: { value: f.size ?? 0.05 },
        uH: { value: 900 },
      },
      vertexShader:
        "attribute vec3 aR; uniform float uTime, uS, uH; void main(){ vec3 q = position; float t = uTime; q.y += .35*sin(t*(2.+aR.x*2.5)+aR.y*6.28); q.x += .22*sin(t*(1.1+aR.y*1.9)+aR.z*6.28)+.5*sin(t*.31); q.z += .22*cos(t*(1.3+aR.z*1.7)+aR.x*6.28); vec4 v = viewMatrix*modelMatrix*vec4(q,1.); gl_PointSize = max(1., uS*uH*projectionMatrix[1][1]*.5/-v.z*(.7+.6*aR.x)); gl_Position = projectionMatrix*v; }",
      fragmentShader:
        "uniform vec3 uC; uniform float uNight, uRain; void main(){ vec2 p = gl_PointCoord-.5; float a = smoothstep(.5,.2,length(p*vec2(1.,1.4)))*.8*(1.-uRain); if(a<.02) discard; gl_FragColor = vec4(uC*mix(1.,.15,uNight), a); }",
    }),
  );
  m.position.set(...f.at);
  m.frustumCulled = false;
  m.name = "insects";
  m.onBeforeRender = (r) => {
    (m.material.uniforms.uH as { value: number }).value = r.getDrawingBufferSize(new THREE.Vector2()).y;
  };
  k.group.add(m);
}
