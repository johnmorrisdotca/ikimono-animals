import * as THREE from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { NOISE } from "../engine/index.ts";
import type { Moving } from "./pet.ts";

const plain = (color: string, roughness = 0.7, o: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, ...o });
function tube(points: [number, number, number][], r: number, seg = 120, closed = false) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
    ),
    seg,
    r,
    10,
    closed,
  );
}
/** Short fur on any shape: thin leaning hairs that take their colour from `color`. */
function fur(
  rnd: () => number,
  parent: THREE.Object3D,
  g: THREE.BufferGeometry,
  n: number,
  len: number,
  flow: THREE.Vector3,
  color: (p: THREE.Vector3) => THREE.Color,
) {
  const range = (a: number, b: number) => a + (b - a) * rnd();
  const base = g.index ? g.toNonIndexed() : g;
  const s = new MeshSurfaceSampler(new THREE.Mesh(base));
  (s as unknown as { randomFunction: () => number }).randomFunction = rnd;
  s.build();
  const h = new THREE.ConeGeometry(0.055, 1, 3, 2, true).translate(0, 0.5, 0);
  const hp = h.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i);
    hp.setZ(i, hp.getZ(i) + y * y * 0.25);
  }
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide });
  const x = new THREE.InstancedMesh(h, m, n);
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const d = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    s.sample(p, d);
    d.addScaledVector(flow, 0.9)
      .add(new THREE.Vector3(range(-0.25, 0.25), range(-0.25, 0.25), range(-0.25, 0.25)))
      .normalize();
    const l = len * range(0.6, 1.2);
    M.compose(p, q.setFromUnitVectors(up, d), new THREE.Vector3(len * 0.75, l, len * 0.75));
    x.setMatrixAt(i, M);
    x.setColorAt(i, color(p).multiplyScalar(range(0.75, 1.2)));
  }
  x.castShadow = x.receiveShadow = true;
  x.frustumCulled = false;
  parent.add(x);
  return x;
}
/** Adds noise-based wear to a dry material. `c` is the colour, `vOP` the place on the object. */
function worn<T extends THREE.MeshStandardMaterial>(m: T, key: string, glsl: string): T {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOP = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vOP; ${NOISE}`)
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>\n{ vec3 c = diffuseColor.rgb; float rough = roughnessFactor; ${glsl} diffuseColor.rgb = c; roughnessFactor = rough; }`,
      );
  };
  m.customProgramCacheKey = () => `pet-${key}`;
  return m;
}
function eyeMaterial() {
  return worn(
    plain("#c98a1c", 0.08, { clearcoat: 1, clearcoatRoughness: 0.02 }),
    "cateye",
    "vec3 q = normalize(vOP); float r = length(q.xy), a = atan(q.y,q.x); c = mix(vec3(.62,.62,.10), vec3(.80,.42,.05), smoothstep(.2,.75,r))*(.7+.5*n3(vec3(a*9.,r*5.,1.))); float slit = length(q.xy*vec2(3.0,1.0)); c = mix(vec3(.004), c, smoothstep(.50,.56,slit)); c = mix(c, vec3(.02,.012,.008), smoothstep(.78,.86,r)); if(q.z < 0.) c = vec3(.02);",
  );
}

/** A tabby shaped from scratch, with hairs you can see one by one: its head and, if asked, two paws that hold on to an edge. */
export function tabby(rnd: () => number, paws = false): Moving {
  const ticks: ((t: number) => void)[] = [];
  const goal = new THREE.Vector3(0, -0.2, 0.4);
  const clamp = THREE.MathUtils.clamp;
  let start = -9;
  let clock = 0;
  const C = new THREE.Group();
  const dark = new THREE.Color("#3b2613");
  const mid = new THREE.Color("#8f7350");
  const pale = new THREE.Color("#f0dcc0");
  const t = new THREE.Color();
  const tabby = (p: THREE.Vector3) => {
    const m = Math.abs(p.x) < 0.75 && p.y > 1.2 ? Math.sin(p.x * 13 + 1.57) : Math.sin(p.y * 6 + Math.abs(p.x) * 4);
    t.copy(mid).lerp(dark, THREE.MathUtils.smoothstep(m, 0.15, 0.7) * 0.75);
    return t.lerp(pale, THREE.MathUtils.smoothstep(p.z - p.y * 0.9, 0.8, 1.7) * 0.85);
  };
  const head = new THREE.SphereGeometry(1, 48, 36);
  const hp = head.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i);
    const y = hp.getY(i);
    const z = hp.getZ(i);
    const muz = Math.exp(-((x / 0.5) ** 2 + ((y + 0.38) / 0.34) ** 2)) * Math.max(0, z);
    const eye = Math.exp(-(((Math.abs(x) - 0.4) / 0.2) ** 2 + ((y - 0.06) / 0.17) ** 2)) * Math.max(0, z);
    hp.setXYZ(i, x * 2.15, y * 1.75 + 0.5, z * 1.75 + muz * 0.75 - eye * 0.28);
  }
  head.computeVertexNormals();
  const skin = plain("#7a4c24", 0.9);
  const H = new THREE.Group();
  H.rotation.x = 0.1;
  H.position.y = -0.62;
  C.add(H);
  H.add(new THREE.Mesh(head, skin));
  fur(rnd, H, head, 22000, 0.24, new THREE.Vector3(0, 0.25, -0.9), tabby);
  for (const s of [-1, 1]) {
    // ears
    const ear = new THREE.ConeGeometry(0.86, 1.75, 28, 10, true, Math.PI * 0.5 + 0.0, Math.PI).translate(0, 0.87, 0).scale(1, 1, 0.55);
    const e = new THREE.Group();
    e.position.set(s * 1.28, 1.62, -0.25);
    e.scale.setScalar(1.2);
    e.rotation.set(-0.12, s * 0.35 + Math.PI, -s * 0.3);
    const inner = new THREE.Mesh(ear, plain("#b98272", 0.8, { side: THREE.DoubleSide }));
    e.add(inner);
    H.add(e);
    fur(rnd, e, ear, 3200, 0.15, new THREE.Vector3(0, 1.4, 0), (p) => t.copy(mid).lerp(dark, 0.25 + p.y * 0.25));
    inner.castShadow = true;
    // eyes: amber, with a slit and a wet shine
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), eyeMaterial());
    eye.position.set(s * 0.84, 0.66, 1.43);
    H.add(eye);
    ticks.push((time) => {
      eye.rotation.set(
        clamp(Math.atan2(-goal.y, Math.max(0.15, goal.z)), -0.25, 0.45) - H.rotation.x + 0.03 * Math.sin(time * 0.33),
        clamp(Math.atan2(goal.x, Math.max(0.15, goal.z)) - H.rotation.y, -0.45, 0.45) + 0.03 * Math.sin(time * 1.13),
        0,
      );
    });
    // lids
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.455, 28, 14, 0, 6.283, 0, 1.12), plain("#4a2f18", 0.8));
    lid.position.copy(eye.position);
    lid.position.z -= 0.03;
    lid.rotation.set(-0.08, 0, s * -0.22);
    H.add(lid);
    ticks.push((time) => {
      const b = time - start < 0.5 ? time - start : (time + 2) % 5.7;
      lid.rotation.x = -0.08 + (b < 0.22 ? Math.sin((b / 0.22) * Math.PI) * 1.25 : 0);
    });
    // whiskers
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Mesh(
        tube(
          [
            [s * 0.5, -0.16 - i * 0.06, 2.25],
            [s * 1.9, 0.05 - i * 0.13, 2.5],
            [s * 3.5, 0.1 - i * 0.3, 2.15],
          ],
          0.012,
          16,
        ),
        plain("#ffffff", 0.4),
      );
      H.add(w);
    }
    if (!paws) continue; // paws on the rim
    const paw = new THREE.SphereGeometry(1, 30, 22);
    const pp = paw.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i);
      const y = pp.getY(i);
      const z = pp.getZ(i);
      const toe = z > 0 ? 0.1 * Math.cos(x * 9.5) * z : 0;
      pp.setXYZ(i, x * 0.74, y * 0.5 + toe * 0.5, z * (z > 0 ? 0.85 + toe : 2.0));
    }
    paw.computeVertexNormals();
    const F = new THREE.Group();
    F.position.set(s * 2.45, 0.92, 2.05);
    F.scale.setScalar(0.8);
    F.rotation.set(0.18, s * 0.1, 0);
    F.add(new THREE.Mesh(paw, plain("#a97a4c", 0.9)));
    C.add(F);
    fur(rnd, F, paw, 4500, 0.15, new THREE.Vector3(0, 0.1, 0.9), (p) =>
      t.copy(p.z > 0.1 ? pale : mid).lerp(dark, p.z < 0 && Math.sin(p.z * 9) > 0.3 ? 0.5 : 0),
    );
    if (s > 0)
      ticks.push((time) => {
        const b = (time + 4) % 11;
        F.position.y = 0.92 + (b < 1.6 ? Math.sin((b / 1.6) * Math.PI) * 0.5 : 0);
        F.position.z = 2.05 + (b < 1.6 ? Math.sin((b / 1.6) * Math.PI) * 0.7 : 0);
      });
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14).scale(1.2, 0.75, 0.7), plain("#c0786c", 0.45));
  nose.position.set(0, 0.05, 2.46);
  H.add(nose);
  ticks.push((time) => {
    const fright = Math.max(0, 1 - (time - start) / 1.6);
    H.rotation.y = clamp(Math.atan2(goal.x, Math.max(0.15, goal.z)) * 0.5, -0.35, 0.35) + 0.05 * Math.sin(time * 0.47);
    H.position.y = -0.62 + 0.16 * Math.sin(time * 0.6) - fright * 0.45;
  });
  C.scale.setScalar(0.1 / 4.3);
  const whole = new THREE.Group();
  whole.add(C); // 4.3 wide as it was modelled
  return {
    head: whole,
    move(time, look) {
      goal.lerp(look, 1 - Math.exp(-clamp(time - clock, 0, 0.1) * 5));
      clock = time;
      for (const f of ticks) f(time);
    },
    startle(time) {
      start = time;
    },
  };
}
