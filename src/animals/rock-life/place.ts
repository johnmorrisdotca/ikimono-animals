import * as THREE from "three";
import type { Fish, Habitat, Kit, MoveContext, World } from "../../engine/index.ts";

type V3 = THREE.Vector3;
interface Spot {
  p: V3;
  n: V3;
}
interface Tank {
  kit: Kit;
  h: Habitat;
  world: World;
  coral: THREE.Sphere[];
  /** the front glass, or null in open water */
  glass: number | null;
  eye: V3;
  window: number;
  taken: THREE.Sphere[];
}
/** How an animal sits: `up` 0 clings to the rock, 1 stands upright; `glass` lets some climb the window; `flat` drapes over the rock; `creep` is its pace in body lengths per second. */
export interface Sits {
  up: number;
  glass?: boolean;
  flat?: boolean;
  creep: number;
  /** seconds between looks at the ground ahead */
  stride?: number;
  sand?: boolean;
  rock?: boolean;
}
interface State {
  a: V3;
  b: V3;
  qa: THREE.Quaternion;
  qb: THREE.Quaternion;
  ba: number;
  bb: number;
  t: number;
  T: number;
  home: V3;
  dir: V3;
  n: V3;
  onGlass: boolean;
  still: boolean;
}

let tank: Tank | null = null;
const states = new WeakMap<Fish, State>();
const ray = new THREE.Raycaster();
const Y = new THREE.Vector3(0, 1, 0);
const v = () => new THREE.Vector3();

/** Called when a habitat is ready, so the animals can see its rocks, coral and camera. */
export function enter(kit: Kit, h: Habitat, glassZ: number) {
  const coral: THREE.Sphere[] = [];
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = v();
  const p = v();
  kit.group.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isInstancedMesh || (m.material as THREE.Material).customProgramCacheKey?.() !== "coral") return;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M);
      M.decompose(p, q, s);
      coral.push(
        new THREE.Sphere(
          p.clone().add(
            v()
              .set(0, s.y * 0.32, 0)
              .applyQuaternion(q),
          ),
          s.x * 0.4,
        ),
      );
    }
  });
  tank = {
    kit,
    h,
    world: kit.world,
    coral,
    glass: h.look.over ? null : h.kind === "aquarium" && glassZ < 1e3 ? glassZ - 0.02 : h.kind === "tank" ? h.box.z[1] + 0.35 : null,
    eye: v().set(...h.camera.at),
    window: glassZ,
    taken: [],
  };
  return tank;
}
function floorNormal(w: World, x: number, z: number) {
  const e = 0.06;
  return v()
    .set(w.floor(x - e, z) - w.floor(x + e, z), 2 * e, w.floor(x, z - e) - w.floor(x, z + e))
    .normalize();
}
/** The first rock or sand along a line. */
function hit(t: Tank, o: V3, d: V3, far: number, step = 0.3): Spot | null {
  ray.set(o, d);
  ray.far = far;
  const h = ray.intersectObjects(t.kit.rocks, false)[0];
  const end = h ? h.distance : far;
  const p = v();
  let a = 0;
  for (let k = step; k < end + step; k += step) {
    const q = Math.min(k, end);
    p.copy(o).addScaledVector(d, q);
    if (p.y < t.world.floor(p.x, p.z)) {
      let lo = a;
      let hi = q;
      for (let i = 0; i < 9; i++) {
        const m = (lo + hi) / 2;
        p.copy(o).addScaledVector(d, m);
        p.y < t.world.floor(p.x, p.z) ? (hi = m) : (lo = m);
      }
      p.copy(o).addScaledVector(d, hi);
      if (h && hi > h.distance - 0.001) break;
      return { p: p.clone(), n: floorNormal(t.world, p.x, p.z) };
    }
    a = q;
  }
  return h ? { p: h.point.clone(), n: h.face!.normal.clone().transformDirection(h.object.matrixWorld) } : null;
}
/** Levels the animal over the bumps and measures how much the rock curves away under its arms. */
function settle(t: Tank, s: Spot, len: number, points: number): (Spot & { bend: number; rough: number }) | null {
  const R = len * 0.36;
  const t1 = v()
    .crossVectors(Math.abs(s.n.y) > 0.8 ? v().set(1, 0, 0) : Y, s.n)
    .normalize();
  const t2 = v().crossVectors(s.n, t1);
  const H: number[] = [];
  const D: V3[] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + 0.4;
    const d = v().addScaledVector(t1, Math.cos(a)).addScaledVector(t2, Math.sin(a));
    const o = s.p.clone().addScaledVector(d, R).addScaledVector(s.n, R);
    const h = hit(t, o, s.n.clone().negate(), R * 2.4, R * 0.3);
    H.push(h ? R - o.distanceTo(h.p) : -R);
    D.push(d);
  }
  const n = s.n.clone();
  let m = 0;
  H.forEach((h, i) => {
    n.addScaledVector(D[i], (-h * 2) / (points * R));
    m += h / points;
  });
  n.normalize();
  let rough = 0;
  H.forEach((h, i) => {
    let lin = 0;
    H.forEach((g, j) => {
      lin += (g * D[j].dot(D[i]) * 2) / points;
    });
    rough = Math.max(rough, Math.abs(h - m - lin));
  });
  return {
    p: s.p.clone().addScaledVector(n, Math.max(0, m * 0.35)),
    n,
    bend: THREE.MathUtils.clamp((m * len) / (R * R), -1.5, 0.8),
    rough: rough / len,
  };
}
const face = (up: V3, dir: V3) => {
  const x = dir.clone().addScaledVector(up, -dir.dot(up));
  if (x.lengthSq() < 1e-4) x.set(up.y, -up.x, 0);
  x.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, v().crossVectors(x, up)));
};
const free = (t: Tank, p: V3, r: number) => !t.coral.some((c) => c.center.distanceTo(p) < c.radius + r * 0.55);

const first = new WeakMap<Fish, [MoveContext, Sits]>();
/** Finds a proper place once the whole habitat is known. */
export function again(f: Fish) {
  const x = first.get(f);
  if (x) spawn(f, ...x);
}
export function spawn(f: Fish, c: MoveContext, s: Sits) {
  if (!first.has(f)) f.len *= THREE.MathUtils.clamp(0.034 / c.world.unitsPerCm, 1, 1.5); // small life would vanish in the widest scenes
  first.set(f, [c, s]);
  const r = c.rnd;
  const dir = v()
    .set(r() - 0.5, (r() - 0.5) * 0.4, r() - 0.5)
    .normalize();
  const t = tank?.world === c.world ? tank : null;
  const st = (p: V3, n: V3, bend: number, onGlass = false, still = false) => {
    const up =
      s.up > 0
        ? n
            .clone()
            .lerp(v().set(0, 1, 0.12).normalize(), s.up)
            .normalize()
        : n;
    const q = face(up, dir);
    f.p.copy(p);
    f.q = q.clone();
    f.v.set(0, 0, 0);
    f.bend = bend;
    states.set(f, {
      a: p.clone(),
      b: p.clone(),
      qa: q.clone(),
      qb: q.clone(),
      ba: bend,
      bb: bend,
      t: 0,
      T: r() * 6,
      home: p.clone(),
      dir,
      n: n.clone(),
      onGlass,
      still,
    });
  };
  if (!t) {
    const l = c.world.land!(
      THREE.MathUtils.lerp(c.world.min.x, c.world.max.x, r()),
      THREE.MathUtils.lerp(c.world.min.z, c.world.max.z, r()),
      -0.4,
    );
    st(l.p, l.n, 0, false, true);
    return;
  }
  const i = c.shoal.fish.indexOf(f);
  const idx = i < 0 ? c.shoal.fish.length : i;
  if (s.glass && t.glass !== null && idx % 3 === 1) {
    // on the window, low down or towards the sides
    f.len = Math.min(f.len, t.h.kind === "tank" ? 1.15 : 9) * (0.75 + r() * 0.3);
    const d = t.eye.z - t.glass;
    const hh = d * Math.tan((t.h.camera.fov * Math.PI) / 360);
    const hw = Math.min(hh * 1.7, c.world.half ?? 1e3, t.h.kind === "aquarium" ? c.world.max.x - 6 : 1e3);
    const g = v();
    for (let k = 0; k < 14; k++) {
      const side = r() < 0.5 ? -1 : 1;
      const x = r() < 0.55 ? side * hw * (0.55 + r() * 0.3) : side * hw * r() * 0.55;
      const low = Math.abs(x) < hw * 0.5;
      g.set(
        t.h.camera.look[0] + x,
        t.eye.y + (t.h.camera.look[1] - t.eye.y) * 0.3 + hh * (low ? -0.62 - r() * 0.12 : -0.55 + r() * 0.95),
        t.glass,
      );
      if (g.y > c.world.floor(g.x, g.z) + f.len * 0.4 && !t.taken.some((o) => o.center.distanceTo(g) < o.radius + f.len * 0.6)) break;
    }
    dir.z = 0;
    st(g, v().set(0, 0, -1), 0, true);
    t.taken.push(new THREE.Sphere(g, f.len * 0.5));
    return;
  }
  const tan = Math.tan((t.h.camera.fov * Math.PI) / 360);
  const look = v()
    .set(...t.h.camera.look)
    .sub(t.eye)
    .normalize();
  const right = v().crossVectors(look, Y).normalize();
  const upv = v().crossVectors(right, look);
  const deep = t.eye.distanceTo(v().set(...t.h.camera.look));
  const big = t.h.kind !== "aquarium" && f.len / deep > 0.1;
  if (big) f.len = Math.min(f.len, deep * 0.15);
  let best: { s: Spot; bend: number; score: number } | null = null;
  // something big is a young one, and leaves the middle of the picture free
  for (let k = 0; k < 34 && !(best && best.score > 0.55 && k > 4); k++) {
    const narrow = c.world.narrow ?? 1;
    const x0 = r() * 2 - 1;
    const across = big ? Math.sign(x0 || 1) * (0.62 + Math.abs(x0) * 0.24) : x0 * 0.92;
    const d = look
      .clone()
      .addScaledVector(right, ((across * tan * 16) / 9) * narrow)
      .addScaledVector(upv, (r() * 1.55 - 0.97) * tan)
      .normalize();
    const h = hit(t, t.eye, d, 90, 0.5);
    if (!h || h.n.y < -0.15 || h.p.x < c.world.min.x - 1 || h.p.x > c.world.max.x + 1 || h.p.y > t.h.look.surfaceY - f.len * 0.3) continue;
    if (t.window < 1e3) {
      const y = t.eye.y + (d.y * (t.window - t.eye.z)) / d.z;
      if (h.p.z > t.window - 0.4 || y < 0.45) continue;
    } // only what the visitors can see
    const far = h.p.distanceTo(t.eye);
    const rock = h.p.y > c.world.floor(h.p.x, h.p.z) + 0.05;
    if (big && k < 28 && far < deep * 0.95) continue;
    if (far > t.eye.distanceTo(v().set(...t.h.camera.look)) * 1.75) continue;
    if (s.sand && rock && h.n.y < 0.8) continue;
    if (s.rock && !rock && r() < 0.8) continue;
    if (!free(t, h.p, f.len) || t.taken.some((o) => o.center.distanceTo(h.p) < o.radius + f.len * 0.45)) continue;
    const q = v();
    if (
      t.coral.some((o) => {
        q.copy(o.center).sub(t.eye);
        const a = q.dot(d);
        return a > 0 && a < far - f.len * 0.3 && q.addScaledVector(d, -a).length() < o.radius * 0.85;
      })
    )
      continue;
    const e = settle(t, h, f.len, 5);
    if (!e || e.rough > 0.3) continue;
    const size = f.len / far;
    if (size > 0.19 && k < 28) continue;
    const score = (1 - e.rough * 2.2) * (0.35 + 0.65 * Math.max(0, -e.n.dot(d))) * Math.min(1, 0.55 + size * 6);
    if (!best || score > best.score) best = { s: e, bend: s.flat ? e.bend : 0, score };
  }
  if (best) {
    st(best.s.p, best.s.n, best.bend);
    t.taken.push(new THREE.Sphere(best.s.p.clone(), f.len * 0.4));
  } else {
    const l = c.world.land!(THREE.MathUtils.lerp(c.world.min.x, c.world.max.x, r()), c.world.max.z - r() * 2, -0.4);
    st(l.p, l.n, 0, false, true);
  }
}
export function move(f: Fish, c: MoveContext, s: Sits) {
  const m = states.get(f);
  if (!m) {
    spawn(f, c, s);
    return true;
  }
  f.phase += c.dt * (1 + f.scare);
  if (f.react > 0 || !s.creep || m.still) return true;
  m.t += c.dt;
  const t = tank?.world === c.world ? tank : null;
  if (m.t >= m.T) {
    const T = s.stride ?? 20;
    m.a.copy(m.b);
    m.qa.copy(m.qb);
    m.ba = m.bb;
    m.t = 0;
    m.T = T * (0.8 + c.rnd() * 0.4);
    const go = s.creep * f.len * m.T;
    m.dir.applyAxisAngle(m.n, (c.rnd() - 0.5) * 1.1);
    if (m.b.distanceTo(m.home) > f.len * 2.2) m.dir.copy(m.home).sub(m.b).normalize();
    if (m.onGlass) {
      m.b.addScaledVector(m.dir.setZ(0).normalize(), go);
      m.qb.multiply(new THREE.Quaternion().setFromAxisAngle(Y, (c.rnd() - 0.5) * 0.25));
    } else if (t) {
      const d = m.dir.clone().addScaledVector(m.n, -m.dir.dot(m.n)).normalize();
      const o = m.b
        .clone()
        .addScaledVector(d, go)
        .addScaledVector(m.n, f.len * 0.5);
      const h = hit(t, o, m.n.clone().negate(), f.len * 1.2, f.len * 0.2);
      const e = h && h.n.y > -0.1 && free(t, h.p, f.len) ? settle(t, h, f.len, 3) : null;
      if (e && e.rough < 0.25 && e.n.dot(m.n) > 0.6) {
        m.dir.copy(d);
        m.b.copy(e.p);
        m.n.copy(e.n);
        m.bb = s.flat ? e.bend : 0;
        const up = s.up > 0 ? e.n.clone().lerp(Y, s.up).normalize() : e.n;
        if (s.flat) {
          const x = v().set(1, 0, 0).applyQuaternion(m.qa);
          m.qb.copy(face(up, x));
        } else m.qb.copy(face(up, d));
      } else {
        m.dir.negate().applyAxisAngle(m.n, (c.rnd() - 0.5) * 1.5);
        m.T = 3;
        if (!s.flat) m.qb.copy(face(m.n, m.dir));
      }
    }
  }
  const k = Math.min(1, m.t / m.T);
  f.p.lerpVectors(m.a, m.b, k);
  f.q!.slerpQuaternions(m.qa, m.qb, Math.min(1, k * (s.flat ? 1 : 2.5)));
  f.bend = THREE.MathUtils.lerp(m.ba, m.bb, k);
  return true;
}
