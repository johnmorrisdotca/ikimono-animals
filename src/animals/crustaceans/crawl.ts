import * as THREE from "three";
import type { Fish, MoveContext, World } from "../../engine/index.ts";

export interface Gait {
  /** crabs go sideways, everyone else forwards */
  sideways?: boolean;
  /** body lengths per second: strolling and fleeing */
  walk: number;
  run: number;
  /** reach of a leg, as in the model */
  stride: number;
  /** seconds of rest between walks */
  rest: [number, number];
  /** how it takes fright */
  fright: "run" | "hop" | "stay";
  /** where it settles: on rocks, on sand or on either */
  on?: "rock" | "sand";
  /** raises its claws now and then */
  waves?: boolean;
  /** hardly leaves its place */
  home?: boolean;
}
const Y = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3();
const Q = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const N = new THREE.Vector3();
/** A place where a homebody lives, such as the mouth of a burrow. Set by a habitat for its own world. */
export const homes = new WeakMap<World, Record<string, { x: number; z: number; yaw: number }>>();
/** Looking for the ground is the only costly part, so all crawlers share two looks per step. */
let looks = 2;
let stamp = -1;
const may = (t: number) => {
  if (t !== stamp) {
    stamp = t;
    looks = 2;
  }
  return looks-- > 0;
};
/** Keeps clear of the edges of the picture. */
const range = (w: World): [number, number] => {
  const m = (w.max.x - w.min.x) * 0.11;
  return [w.min.x + m, w.max.x - m];
};
/** Whether a boulder stands between a spot and the glass. */
const hidden = (w: World, p: THREE.Vector3) =>
  w.solids.some((o) => o.center.z > p.z && Math.hypot(o.center.x - p.x, o.center.y - p.y - 0.1 * (o.center.z - p.z)) < o.radius * 0.75);
const crowded = (c: MoveContext, me: Fish, x: number, y: number, z: number, room: number) => {
  for (const s of [...c.shoals, c.shoal])
    if (s.s.move)
      for (const o of s.fish) if (o !== me && Math.hypot(o.p.x - x, o.p.y - y, o.p.z - z) < (o.len + me.len) * room) return true;
  return false;
};

export function spawn(g: Gait) {
  return (f: Fish, c: MoveContext) => {
    const w = c.world;
    const r = c.rnd;
    const d = f.data;
    const [a, b] = range(w);
    const h = homes.get(w)?.[c.shoal.s.id];
    let best = -1e9;
    for (let i = 0; i < 14; i++) {
      const x = h ? h.x : a + (b - a) * r();
      const z = h ? h.z : w.min.z + (w.max.z - w.min.z) * (0.35 + 0.65 * r());
      const lean = h ? 0 : 0.08 + r() * 0.42;
      const l = w.land!(x, z, lean);
      let s = l.n.y > 0.25 ? 0 : -8;
      if (g.on) s += (g.on === "rock") === l.rock ? 3 : 0;
      if (l.p.y > w.max.y - f.len) s -= 9;
      if (l.p.z > w.max.z || l.p.z < w.min.z) s -= 5;
      s += l.n.z * 1.5 + ((l.p.z - w.min.z) / (w.max.z - w.min.z)) * 2 + r();
      if (crowded(c, f, l.p.x, l.p.y, l.p.z, 0.7)) s -= 6;
      if (hidden(w, l.p)) s -= 4;
      if (s > best) {
        best = s;
        f.p.copy(l.p);
        Object.assign(d, { x, z, lean, nx: l.n.x, ny: l.n.y, nz: l.n.z });
      }
      if (h) break;
    }
    Object.assign(d, {
      ax: f.p.x,
      ay: f.p.y,
      az: f.p.z,
      bx: f.p.x,
      by: f.p.y,
      bz: f.p.z,
      k: 1,
      steps: 0,
      wait: r() * g.rest[1],
      dir: r() * 6.28,
      seen: 0,
      hop: 0,
      wave: 0,
      yaw: h ? h.yaw : g.sideways ? -Math.PI / 2 + (r() - 0.5) * 1.2 : r() < 0.5 ? r() * -0.9 : Math.PI + r() * 0.9,
    });
    f.yaw = d.yaw;
    f.pitch = 0;
    f.v.set(0, 0, 0);
    f.q = new THREE.Quaternion();
    settle(f, 1);
  };
}
/** Turns the animal to the slope it stands on. */
function settle(f: Fish, k: number) {
  const d = f.data;
  N.set(d.nx, d.ny, d.nz).lerp(Y, 0.3).normalize();
  Q.setFromUnitVectors(Y, N).multiply(Q2.setFromAxisAngle(Y, f.yaw));
  f.q!.slerp(Q, k);
}

export function move(g: Gait) {
  return (f: Fish, c: MoveContext) => {
    const d = f.data;
    const w = c.world;
    const r = c.rnd;
    const dt = c.dt;
    const L = f.len;
    if (d.k === undefined || !f.q) return false;
    const fright = f.react > 0 || f.scare > 0;
    if (!fright) d.seen = 0;
    else if (!d.seen) {
      d.seen = 1;
      if (g.fright === "run") {
        d.steps = 5 + Math.floor(r() * 4);
        d.wait = 0;
        d.dir = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.8;
      } else if (g.fright === "hop" && d.hop <= 0 && w.land) {
        // flick backwards
        const back = f.yaw + Math.PI + (r() - 0.5) * 0.5;
        const [a, b] = range(w);
        const x = THREE.MathUtils.clamp(d.x + Math.cos(back) * L * 1.6, a, b);
        const z = THREE.MathUtils.clamp(d.z - Math.sin(back) * L * 0.8, w.min.z, w.max.z);
        const l = w.land(x, z, d.lean);
        if (l.n.y > 0.1) {
          go(d, f, l, x, z);
          d.hop = 1;
          d.steps = 0;
          d.wait = 2;
        }
      }
    }
    const run = fright && g.fright === "run";
    const speed = L * (run ? g.run : g.walk) * (f.dying !== undefined ? 0 : 1);
    let moving = false;
    if (d.k < 1) {
      // between two footings
      const far = Math.max(L * 0.02, Math.hypot(d.bx - d.ax, d.by - d.ay, d.bz - d.az));
      const go = d.hop > 0 ? dt * 2.4 : (speed * dt) / far;
      d.k = Math.min(1, d.k + go);
      moving = d.hop <= 0;
      const e = d.hop > 0 ? 1 - (1 - d.k) * (1 - d.k) : d.k;
      f.p.set(d.ax + (d.bx - d.ax) * e, d.ay + (d.by - d.ay) * e, d.az + (d.bz - d.az) * e);
      if (d.hop > 0) {
        f.p.y += Math.sin(d.k * Math.PI) * L * 0.55;
        if (d.k >= 1) d.hop = 0;
      }
      if (moving) {
        const sgn = g.sideways ? d.sgn : 1;
        f.phase -= ((sgn * speed * dt) / L / (g.stride * 2)) * Math.PI;
      }
    }
    if (d.k >= 1) {
      if (d.steps > 0) {
        if (may(c.time) && w.land) {
          const step = L * 0.3;
          const x = d.x + Math.cos(d.dir) * step;
          const z = d.z - Math.sin(d.dir) * step * 0.8;
          const [a, b] = range(w);
          const l = x > a && x < b && z > w.min.z + 0.2 && z < w.max.z ? w.land(x, z, d.lean) : null;
          if (
            l &&
            l.n.y > (L > 1 ? 0.6 : 0.35) &&
            l.p.y < w.max.y - L * 0.5 &&
            l.p.distanceTo(f.p) < step * 2.4 &&
            !crowded(c, f, l.p.x, l.p.y, l.p.z, 0.42)
          ) {
            go(d, f, l, x, z);
            d.steps--;
            moving = true;
          } else {
            d.dir += Math.PI * (0.6 + r() * 0.8);
            d.steps -= 0.5;
          }
        } else moving = f.v.lengthSq() > 0;
        if (d.steps <= 0) {
          d.steps = 0;
          d.wait = g.rest[0] + (g.rest[1] - g.rest[0]) * r();
        }
      } else if ((d.wait -= dt) < 0) {
        d.wait = g.rest[0];
        let near = L * 5;
        let to = -1;
        for (const o of w.food) {
          if (o.eaten) continue;
          const q = o.p.distanceTo(f.p);
          if (q < L * 0.45) {
            o.eaten = true;
            break;
          }
          if (q < near) {
            near = q;
            to = Math.atan2(-(o.p.z - f.p.z), o.p.x - f.p.x);
          }
        }
        if (to !== -1) {
          d.dir = to;
          d.steps = 3;
        } else if (g.home ? r() < 0.15 : true) {
          d.dir = r() < 0.75 ? (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 1.3 : r() * 6.28;
          d.steps = 2 + Math.floor(r() * (g.home ? 2 : 7));
        }
        if (g.home && d.steps) {
          const back = homes.get(w)?.[c.shoal.s.id];
          if (back) {
            d.steps = 0;
            d.yaw = back.yaw + (r() - 0.5) * 0.9;
          }
        }
        if (g.waves && r() < 0.5) d.wave = 1;
      }
    }
    if (moving && d.hop <= 0) {
      // face the way it goes; a crab keeps its face to the glass
      const dx = d.bx - d.ax;
      const dz = d.bz - d.az;
      if (Math.hypot(dx, dz) > 1e-4) {
        if (g.sideways) {
          d.sgn = Math.abs(dx) > 0.3 * Math.abs(dz) ? -Math.sign(dx) || 1 : d.sgn || 1;
          d.yaw = Math.atan2(dx * d.sgn, dz * d.sgn);
        } else d.yaw = Math.atan2(-dz, dx);
      }
    }
    A.set(0, 0, 0);
    if (moving) A.set(1.9 * L, 0, 0);
    f.v.lerp(A, Math.min(1, dt * 9));
    if (!moving && f.v.length() < L * 0.05) f.v.set(0, 0, 0);
    const t = Math.atan2(Math.sin(d.yaw - f.yaw), Math.cos(d.yaw - f.yaw));
    f.yaw += t * Math.min(1, dt * (run ? 7 : 3));
    settle(f, Math.min(1, dt * 6));
    d.wave = Math.max(0, d.wave - dt * 0.35);
    f.bend = Math.sin(Math.min(1, d.wave) * Math.PI) * 0.8;
    f.pitch = 0;
    return true;
  };
}
function go(d: Record<string, number>, f: Fish, l: { p: THREE.Vector3; n: THREE.Vector3 }, x: number, z: number) {
  Object.assign(d, { ax: f.p.x, ay: f.p.y, az: f.p.z, bx: l.p.x, by: l.p.y, bz: l.p.z, nx: l.n.x, ny: l.n.y, nz: l.n.z, x, z, k: 0 });
}
