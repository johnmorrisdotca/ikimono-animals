import * as THREE from "three";
import { type Fish, type Model, type MoveContext, NOISE, type World, patch, registerSpecies } from "../engine/index.ts";

const V = THREE.Vector3;
const TAU = Math.PI * 2;
const { lerp, clamp, smoothstep: S } = THREE.MathUtils;
const col = (c: string) => new THREE.Color(c);
const v3 = (x = 0, y = 0, z = 0) => new V(x, y, z);
const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp(k, 0, 1));
type Paint = THREE.Color | ((u: number, a: number) => THREE.Color);
/** Small animals modelled from balls and tubes, coloured point by point. About one unit long, head towards +x. */
class Clay {
  private P: number[] = [];
  private C: number[] = [];
  private I: number[] = [];
  private v(p: THREE.Vector3, c: THREE.Color) {
    this.P.push(p.x, p.y, p.z);
    this.C.push(c.r, c.g, c.b);
  }
  /** A tube along points; `r` gives [height, width] at 0 to 1. */
  tube(pts: THREE.Vector3[], r: (u: number, a: number) => number | [number, number], paint: Paint, n = 24, m = 14, up = v3(0, 1, 0)) {
    const c = new THREE.CatmullRomCurve3(pts);
    const b = this.P.length / 3;
    const T = v3();
    const X = v3();
    const Y = v3();
    const p = v3();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const end = Math.min(u, 1 - u) / 0.07;
      const shut = end >= 1 ? 1 : Math.max(0.02, Math.sqrt(1 - (1 - end) ** 2));
      c.getPoint(u, p);
      c.getTangent(u, T);
      X.crossVectors(T, up);
      if (X.lengthSq() < 1e-6) X.set(0, 0, 1);
      X.normalize();
      Y.crossVectors(X, T);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU;
        const q = r(u, a);
        const [h, w] = typeof q === "number" ? [q, q] : q;
        this.v(
          p
            .clone()
            .addScaledVector(Y, Math.sin(a) * h * shut)
            .addScaledVector(X, Math.cos(a) * w * shut),
          typeof paint === "function" ? paint(u, a) : paint,
        );
        if (i < n) {
          const o = b + i * m + j;
          const k = b + i * m + ((j + 1) % m);
          this.I.push(o, k, o + m, k, k + m, o + m);
        }
      }
    }
    return this;
  }
  ball(at: [number, number, number], r: [number, number, number], paint: Paint, turn = 0, n = 14) {
    const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), turn);
    const b = this.P.length / 3;
    const m = n * 2;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < m; j++) {
        const e = (i / n) * Math.PI;
        const a = (j / m) * TAU;
        this.v(
          v3(Math.cos(e) * r[0], Math.sin(e) * Math.sin(a) * r[1], Math.sin(e) * Math.cos(a) * r[2])
            .applyQuaternion(q)
            .add(v3(...at)),
          typeof paint === "function" ? paint(i / n, a) : paint,
        );
        if (i < n) {
          const o = b + i * m + j;
          const k = b + i * m + ((j + 1) % m);
          this.I.push(o, o + m, k, k, o + m, k + m);
        }
      }
    return this;
  }
  /** A sheet from a function of 0 to 1 both ways. */
  sheet(n: number, m: number, f: (u: number, w: number) => THREE.Vector3, paint: (u: number, w: number) => THREE.Color) {
    const b = this.P.length / 3;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        this.v(f(i / n, j / m), paint(i / n, j / m));
        if (i < n && j < m) {
          const o = b + i * (m + 1) + j;
          this.I.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2);
        }
      }
    return this;
  }
  done(key: string, vertex: string, o: THREE.MeshPhysicalMaterialParameters, color = ""): Model {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    g.computeVertexNormals();
    const vertexHead = "attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vSP;";
    const body = `vSP = position; ${vertex}`;
    return {
      geometry: g,
      material: patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.6, ...o }), {
        key: `foodlife${key}`,
        vertexHead,
        vertex: body,
        fragmentHead: `varying vec3 vSP; ${NOISE}`,
        color,
      }),
      depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
        key: `foodlifed${key}`,
        vertexHead,
        vertex: body,
      }),
    };
  }
}
/** What a scene offers its small guests: the rim of a dish, and paths over leaves. */
export interface Perch {
  rim?: { r: number; y: number };
  paths?: { p: THREE.Vector3; n: THREE.Vector3 }[][];
  /** where on the rim each sits at first, in radians */
  start?: Record<string, number[]>;
  grow?: Record<string, number>;
}
const perches = new WeakMap<World, Perch>();
export const offer = (w: World, p: Perch) => {
  perches.set(w, p);
};
const X = v3();
const Y = v3();
const Z = v3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const stand = (f: Fish, up: THREE.Vector3, dir: THREE.Vector3, k: number) => {
  Y.copy(up).normalize();
  X.copy(dir).addScaledVector(Y, -dir.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  f.q ??= Q.clone();
  f.q.slerp(Q, k);
  f.yaw = Math.atan2(-X.z, X.x);
};
const size = (f: Fish, c: MoveContext) => {
  const g = perches.get(c.world)?.grow?.[c.shoal.s.id];
  if (g && !f.data.big) {
    f.data.big = 1;
    f.len *= g;
  }
};
/** Round the rim: a snail creeps along it, a frog sits and now and then hops on. */
const onRim = (hop: boolean) => (f: Fish, c: MoveContext) => {
  size(f, c);
  const rim = perches.get(c.world)?.rim;
  const d = f.data;
  const i = Math.max(0, c.shoal.fish.indexOf(f));
  if (!rim) {
    const l = c.world.land!(f.p.x, f.p.z, 0);
    f.p.copy(l.p);
    stand(f, l.n, X.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).clone(), 1);
    return true;
  }
  if (d.a === undefined) {
    d.a = perches.get(c.world)?.start?.[c.shoal.s.id]?.[i] ?? c.rnd() * TAU;
    d.way = i % 2 ? -1 : 1;
    d.k = 1;
    d.from = d.to = d.a;
    d.wait = 9 + c.rnd() * 12;
    d.turn = 0;
  }
  f.phase += c.dt;
  if (hop) {
    d.wait -= c.dt * (f.react > 0 || f.scare > 0 ? 12 : 1);
    if (d.k >= 1 && d.wait < 0) {
      d.k = 0;
      d.from = d.a;
      d.to = d.a + ((c.rnd() < 0.5 ? -1 : 1) * f.len * (1.2 + c.rnd())) / rim.r;
      d.wait = 12 + c.rnd() * 22;
      d.turn = (c.rnd() - 0.5) * 1.4;
    }
    if (d.k < 1) {
      d.k = Math.min(1, d.k + c.dt * 2.4);
      d.a = lerp(d.from, d.to, d.k);
    }
  } else if (!(f.react > 0)) d.a += (d.way * c.dt * f.len * 0.035) / rim.r;
  const lift = hop ? Math.sin(d.k * Math.PI) * f.len * 0.8 : 0;
  f.p.set(Math.cos(d.a) * rim.r, rim.y + lift, Math.sin(d.a) * rim.r);
  f.bend = hop ? Math.sin(d.k * Math.PI) : f.react > 0 ? 1 : 0;
  const t = hop ? Math.atan2(-f.p.z, -f.p.x) + d.turn : 0;
  stand(
    f,
    Y.set(0, 1, 0).clone(),
    hop ? X.set(Math.cos(t), 0, Math.sin(t)).clone() : X.set(-Math.sin(d.a) * d.way, 0, Math.cos(d.a) * d.way).clone(),
    Math.min(1, c.dt * 6 + (c.time < 1 ? 1 : 0)),
  );
  f.v.set(0, 0, 0);
  return true;
};
/** Slowly up and down a leaf. */
const onLeaf = (f: Fish, c: MoveContext) => {
  size(f, c);
  const L = perches.get(c.world)?.paths;
  const d = f.data;
  const i = Math.max(0, c.shoal.fish.indexOf(f));
  f.phase += c.dt;
  if (!L?.length) {
    const l = c.world.land!(f.p.x, f.p.z, 0.2);
    f.p.copy(l.p);
    stand(f, l.n, X.set(1, 0, 0).clone(), 1);
    return true;
  }
  const p = L[i % L.length];
  const n = p.length - 1;
  if (d.u === undefined) {
    d.u = 0.15 + ((i * 0.37) % 1) * 0.7;
    d.way = i % 2 ? -1 : 1;
  }
  if (!(f.react > 0)) d.u += (d.way * c.dt * f.len * 0.02) / Math.max(0.1, p[0].p.distanceTo(p[n].p));
  if (d.u > 0.97) d.way = -1;
  if (d.u < 0.03) d.way = 1;
  d.u = clamp(d.u, 0, 1);
  const k = Math.min(n - 1, Math.floor(d.u * n));
  const e = d.u * n - k;
  const a = p[k];
  const b = p[k + 1];
  f.p.lerpVectors(a.p, b.p, e);
  stand(f, a.n.clone().lerp(b.n, e), b.p.clone().sub(a.p).multiplyScalar(d.way), Math.min(1, c.dt * 1.2 + (c.time < 1 ? 1 : 0)));
  f.bend = f.react > 0 ? 1 : 0;
  f.v.set(0, 0, 0);
  return true;
};

/** A sea slug that looks like a lettuce leaf and lives on sunlight. */
const slug = async () => {
  const g = col("#5d8a34");
  const pale = col("#cfe08a");
  const edge = col("#f6f2d8");
  const rust = col("#d9803a");
  const b = new Clay();
  const spot = (x: number, y: number) => (Math.sin(x * 61) * Math.sin(y * 47 + x * 19) > 0.72 ? 1 : 0);
  b.tube(
    [v3(-0.5, 0.035, 0), v3(-0.25, 0.06, 0), v3(0.1, 0.075, 0), v3(0.34, 0.08, 0), v3(0.46, 0.085, 0), v3(0.5, 0.08, 0)],
    (u) => {
      const k = Math.sin(Math.PI * clamp(u * 0.96 + 0.03, 0, 1)) ** 0.55;
      return [0.062 * k, 0.088 * k];
    },
    (u, a) => mix(mix(g, pale, 0.25 + 0.3 * Math.sin(a)), edge, spot(u, a) * 0.7),
    40,
    18,
  );
  for (let r = 0; r < 7; r++) {
    const z0 = (r - 3) * 0.03;
    const h = 0.17 - Math.abs(r - 3) * 0.012;
    const ph = r * 1.9;
    b.sheet(
      90,
      6,
      (u, w) => {
        const x = lerp(-0.47, 0.27, u);
        const k = Math.sin(Math.PI * clamp(u * 0.94 + 0.03, 0, 1)) ** 0.5;
        const q = w * w;
        return v3(
          x + Math.cos(u * 48 + ph) * 0.022 * q,
          0.085 + h * w * k,
          z0 * (1 + w * 1.5) + (Math.sin(u * 46 + ph) * 0.045 + Math.sin(u * 21 + ph * 2) * 0.03) * q,
        );
      },
      (u, w) => {
        const e = S(w, 0.84, 0.97);
        return mix(mix(mix(g, pale, w * 0.75), edge, spot(u * 2, w * 3) * 0.6), w > 0.95 ? rust : edge, e);
      },
    );
  }
  for (const s of [1, -1])
    b.tube(
      [v3(0.36, 0.12, s * 0.035), v3(0.42, 0.19, s * 0.055), v3(0.47, 0.25, s * 0.075)],
      (u) => 0.022 * (1 - u * 0.35),
      (u) => mix(g, edge, u),
      8,
      10,
    );
  return b.done(
    "slug",
    "{ float e = smoothstep(.10,.26,position.y)*step(position.x,.30); transformed.z += e*.018*sin(uTime*1.1+position.x*22.+aSwim.x); transformed.y *= 1.-.25*aSwim.z*e; transformed.x += .012*sin(uTime*.9+position.x*7.); }",
    { roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: "#3d5a18", emissiveIntensity: 0.25 },
    "diffuseColor.rgb *= .85+.3*n3(vSP*70.);",
  );
};
const gardensnail = async () => {
  const b = new Clay();
  const skin = col("#a08a66");
  const dark = col("#5a4a34");
  const sand = col("#b98a48");
  const brown = col("#4a2510");
  b.tube(
    [v3(-0.5, 0.015, 0), v3(-0.3, 0.04, 0), v3(0, 0.06, 0), v3(0.28, 0.075, 0), v3(0.42, 0.12, 0), v3(0.49, 0.13, 0)],
    (u, a) => {
      const k = Math.sin(Math.PI * clamp(u * 0.97 + 0.02, 0, 1)) ** 0.6;
      return [Math.sin(a) < 0 ? 0.045 * k : 0.068 * k, 0.092 * k];
    },
    (u, a) => mix(dark, skin, 0.5 + 0.4 * Math.sin(u * 90) * Math.sin(a * 9)),
    44,
    18,
  );
  for (const s of [1, -1]) {
    b.tube([v3(0.42, 0.16, s * 0.03), v3(0.5, 0.26, s * 0.06), v3(0.55, 0.36, s * 0.085)], (u) => 0.015 * (1 - 0.4 * u), skin, 10, 8).ball(
      [0.555, 0.372, s * 0.087],
      [0.017, 0.017, 0.017],
      col("#17120d"),
      0,
      6,
    );
    b.tube([v3(0.47, 0.1, s * 0.03), v3(0.53, 0.075, s * 0.045)], (u) => 0.01 * (1 - 0.3 * u), skin, 5, 7);
  }
  const T = 3.4 * TAU;
  const w = (p: number) => Math.exp((p - T) * 0.135);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 110; i++) {
    const p = (i / 110) * T;
    const R = w(p);
    const a = -p + T - 0.55;
    pts.push(v3(-0.09 + Math.cos(a) * R * 0.165, 0.255 + Math.sin(a) * R * 0.165, (1 - R) * 0.15 - 0.02));
  }
  b.tube(
    pts,
    (u) => {
      const R = w(u * T);
      return [R * 0.148, R * 0.135];
    },
    (u, a) => {
      const band = [0.5, 1.5, 2.6, 5.4].some((q) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < 0.22) ? 1 : 0;
      const str = 0.5 + 0.5 * Math.sin(u * T * 9 + Math.sin(a * 3));
      return mix(sand, brown, band * (0.55 + 0.45 * str) + str * 0.18);
    },
    220,
    22,
    v3(0, 0, 1),
  );
  return b.done(
    "snail",
    "{ float h = smoothstep(.30,.55,position.x); transformed.x -= h*.16*aSwim.z; transformed.y += h*(.012*sin(uTime*.8+aSwim.x)-.06*aSwim.z); transformed.z += h*.03*sin(uTime*.5+aSwim.x+position.y*6.); }",
    { roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 },
    "diffuseColor.rgb *= .84+.3*n3(vSP*60.);",
  );
};
const treefrog = async () => {
  const b = new Clay();
  const g = col("#6cb52c");
  const top = col("#83cc3a");
  const belly = col("#eef0d2");
  const line = col("#3a2a18");
  const coat = (_u: number, a: number) => {
    const s = Math.sin(a);
    return s < -0.35 ? belly : s < -0.12 ? mix(line, g, 0.15) : mix(g, top, s);
  };
  b.tube(
    [v3(-0.44, 0.13, 0), v3(-0.28, 0.2, 0), v3(-0.05, 0.29, 0), v3(0.16, 0.37, 0), v3(0.34, 0.41, 0), v3(0.46, 0.405, 0)],
    (u) => {
      const k = Math.sin(Math.PI * clamp(u * 0.92 + 0.05, 0, 1)) ** 0.5;
      return [0.15 * k * (1 - 0.28 * u), 0.185 * k * (1 - 0.12 * u)];
    },
    coat,
    40,
    28,
  );
  for (const s of [1, -1]) {
    b.ball([0.27, 0.495, s * 0.115], [0.062, 0.058, 0.048], top, 0, 10).ball(
      [0.283, 0.502, s * 0.135],
      [0.05, 0.046, 0.04],
      (u, a) => (Math.abs(Math.sin(a)) < 0.45 && u > 0.12 && u < 0.88 ? col("#0b0a08") : col("#d9a83a")),
      0,
      12,
    );
    b.tube(
      [v3(0.17, 0.27, s * 0.13), v3(0.12, 0.16, s * 0.24), v3(0.24, 0.045, s * 0.24), v3(0.29, 0.02, s * 0.25)],
      (u) => 0.042 * (1 - u * 0.4),
      (_u, a) => (Math.sin(a) < -0.5 ? belly : g),
      14,
      12,
    );
    b.tube(
      [
        v3(-0.34, 0.13, s * 0.11),
        v3(-0.12, 0.19, s * 0.27),
        v3(0.04, 0.15, s * 0.3),
        v3(-0.12, 0.085, s * 0.29),
        v3(-0.36, 0.055, s * 0.23),
        v3(-0.26, 0.025, s * 0.28),
        v3(-0.08, 0.02, s * 0.33),
      ],
      (u) => (u < 0.45 ? lerp(0.08, 0.058, u / 0.45) : lerp(0.05, 0.022, (u - 0.45) / 0.55)),
      (_u, a) => (Math.sin(a) < -0.6 ? belly : g),
      40,
      14,
    );
    for (let i = 0; i < 4; i++)
      for (const [x, z, l] of [
        [0.29, 0.25, 0.085],
        [-0.08, 0.33, 0.12],
      ] as const) {
        const a = (i - 1.5) * 0.5;
        const e = v3(x + Math.cos(a) * l, 0.012, s * (z + Math.sin(a) * l + 0.02));
        b.tube([v3(x, 0.02, s * z), e], () => 0.0105, g, 4, 7).ball([e.x, 0.013, e.z], [0.021, 0.012, 0.021], top, 0, 6);
      }
  }
  return b.done(
    "frog",
    "{ float th = smoothstep(.36,.26,position.y)*smoothstep(.02,.20,position.x)*smoothstep(.14,.04,abs(position.z)); transformed.xy += vec2(.35,-.94)*th*.022*(.5+.5*sin(uTime*9.+aSwim.x))*step(.2,position.y); float leg = smoothstep(.05,-.10,position.x)*smoothstep(.16,.06,position.y); transformed.x -= aSwim.z*leg*.5; }",
    { roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.8 },
    "diffuseColor.rgb *= .90+.18*n3(vSP*80.);",
  );
};

const base = { diet: "plants", temper: "calm", speed: 0.02, shape: "side", mood: "tuck", most: 12 } as const;
registerSpecies({
  id: "lettuceslug",
  name: "Lettuce sea slug",
  latin: "Elysia crispata",
  group: "On the rocks and sand",
  cm: 5,
  water: "salt",
  temp: [20, 29],
  zone: [0, 0],
  ...base,
  model: slug,
  move: onLeaf,
});
registerSpecies({
  id: "gardensnail",
  name: "Garden snail",
  latin: "Cornu aspersum",
  group: "Pond life",
  cm: 6,
  water: "fresh",
  dry: true,
  temp: [5, 30],
  zone: [1, 1],
  ...base,
  model: gardensnail,
  move: onRim(false),
});
registerSpecies({
  id: "treefrog",
  name: "European tree frog",
  latin: "Hyla arborea",
  group: "Pond life",
  cm: 4.5,
  water: "fresh",
  dry: true,
  temp: [8, 30],
  zone: [1, 1],
  ...base,
  diet: "meat",
  model: treefrog,
  move: onRim(true),
});
export { Clay, col, mix, v3 as vec };
