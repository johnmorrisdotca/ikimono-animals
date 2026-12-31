import * as THREE from "three";
import { json, type Fish, type MoveContext, patch, registerSpecies, texture, water } from "../engine/index.ts";

interface Outline {
  ar: number;
  top: number[];
  bot: number[];
  w: number[];
}
/** A light fish body for shoals of hundreds: a rounded skin along the outline of the photograph, plus flat fins. */
async function slim(id: string): Promise<THREE.BufferGeometry> {
  const d = await json<Outline>(`fish/${id}.json`);
  const N = d.top.length;
  const cols = 15;
  const ring = 10;
  const P: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  let cy = 0;
  for (let i = 0; i < N; i++) cy += (d.top[i] + d.bot[i]) / 2 / N;
  const at = (a: number[], u: number) => {
    const k = u * (N - 1);
    const i = Math.min(N - 2, Math.floor(k));
    return a[i] + (a[i + 1] - a[i]) * (k - i);
  };
  for (let i = 0; i < cols; i++) {
    const u = i / (cols - 1);
    const t = at(d.top, u);
    const b = at(d.bot, u);
    const w = at(d.w, u);
    for (let j = 0; j <= ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const y = (t + b) / 2 - (Math.cos(a) * (b - t)) / 2;
      P.push(u - 0.5, (cy - y) * d.ar, Math.sin(a) * w * 0.46);
      U.push(u, y);
    }
  }
  for (let i = 0; i < cols - 1; i++)
    for (let j = 0; j < ring; j++) {
      const a = i * (ring + 1) + j;
      const b = a + ring + 1;
      I.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g0 = new THREE.BufferGeometry();
  g0.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g0.setIndex(I);
  g0.computeVertexNormals();
  const nor = Array.from(g0.getAttribute("normal").array);
  for (const top of [true, false]) {
    const o = P.length / 3;
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const e = top ? at(d.top, u) : at(d.bot, u);
      const far = top ? 0 : 1;
      for (const y of [e, far]) {
        P.push(u - 0.5, (cy - y) * d.ar, 0);
        U.push(u, y);
        nor.push(0, 0.3, 0.95);
      }
    }
    for (let i = 0; i < cols - 1; i++) {
      const a = o + i * 2;
      I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/** The ball drifts slowly and breathes in and out; every herring circles inside it. */
const ball = new THREE.Vector3();
const to = new THREE.Vector3();
const old = new THREE.Vector3();
const off = new THREE.Vector3();
function centre(c: MoveContext) {
  const m = c.world;
  const t = c.time;
  return ball.set(
    (m.min.x + m.max.x) / 2 + Math.sin(t * 0.043) * (m.max.x - m.min.x) * 0.13,
    (m.min.y + m.max.y) / 2 + 0.15 + Math.sin(t * 0.09) * 0.5,
    (m.min.z + m.max.z) / 2 + 0.6 + Math.sin(t * 0.057 + 1) * 1.1,
  );
}
function place(f: Fish, c: MoveContext) {
  const D = f.data;
  const n = c.shoal.fish.length;
  const S = f.len * Math.max(20, n) ** (1 / 3) * 0.96;
  const a = D.a;
  const tilt = D.v * Math.PI * 0.5;
  const breathe = 1 + 0.1 * Math.sin(c.time * 0.5 + D.a * 2) + 0.07 * Math.sin(c.time * 0.23 + D.v * 3);
  const R = S * D.r * breathe;
  to.copy(centre(c));
  to.x += Math.cos(a) * Math.cos(tilt) * R * 1.35;
  to.z += Math.sin(a) * Math.cos(tilt) * R * 0.95;
  to.y += Math.sin(tilt) * R * 0.82 + Math.sin(c.time * 0.8 + D.a * 3) * S * 0.05;
  // the ball opens around an orca and closes behind it
  for (const s of c.shoals)
    if (s.s.cm > 250)
      for (const o of s.fish) {
        off.copy(to).sub(o.p);
        const d = off.length();
        const r = o.len * 0.22;
        if (d < r) to.addScaledVector(off, ((r - d) / (d + 0.05)) * 0.85);
      }
  to.y = Math.min(to.y, water.uSurfaceY.value - f.len * 0.35);
  return to;
}
registerSpecies({
  id: "herring",
  name: "Atlantic herring",
  latin: "Clupea harengus",
  group: "Schooling fish",
  cm: 30,
  water: "salt",
  temp: [1, 18],
  diet: "plankton",
  temper: "calm",
  speed: 1.4,
  zone: [0.2, 0.9],
  shape: "side",
  school: 1.5,
  mood: "dart",
  most: 480,
  async model() {
    const [geometry, map] = await Promise.all([slim("herring"), texture("fish/herring.webp")]);
    const material = patch(
      new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.28,
        metalness: 0.25,
        side: THREE.DoubleSide,
        alphaTest: 0.35,
        envMapIntensity: 1.5,
      }),
      {
        key: "slimfish",
        vertexHead: "attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vTint; varying float vFl;",
        vertex:
          "vTint = aTint; vFl = fract(aSwim.x*.05); { float s = clamp(.5-transformed.x,0.,1.); transformed.z += aSwim.y*(.1+.9*s*s)*sin(4.2*s-aSwim.x); }",
        fragmentHead: "varying vec3 vTint; varying float vFl;",
        color: "diffuseColor.rgb *= vTint;",
        emissive:
          "{ float fl = pow(max(dot(normal, normalize((viewMatrix*vec4(uSunDir,0.)).xyz+vec3(0.,0.,1.1))),0.),14.); totalEmissiveRadiance += diffuseColor.rgb*(uShallow*.30 + uSunCol*fl*1.6); }",
      },
    );
    return { geometry, material };
  },
  spawn(f, c) {
    const D = f.data;
    const r = c.rnd;
    D.a = r() * 6.283;
    D.v = Math.asin(r() * 2 - 1) / (Math.PI / 2);
    D.r = (0.1 + 0.9 * r()) ** 0.42;
    D.w = (0.34 + r() * 0.1) * (1.25 - 0.35 * D.r);
    f.p.copy(place(f, c));
  },
  move(f, c) {
    const dt = c.dt;
    if (dt <= 0) return true;
    f.data.a += f.data.w * dt * (f.scare > 0 || f.react > 0 ? 2.6 : 1);
    if (f.data.a > 6.283) f.data.a -= 6.283;
    old.copy(f.p);
    f.p.lerp(place(f, c), Math.min(1, dt * 3.2));
    f.v.lerp(off.copy(f.p).sub(old).divideScalar(dt), Math.min(1, dt * 6));
    f.yaw = Math.atan2(-f.v.z, f.v.x);
    f.pitch = THREE.MathUtils.clamp(Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)), -0.7, 0.7);
    f.phase += dt * (7 + f.v.length() * 3);
    return true;
  },
});
