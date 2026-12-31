// The animals of one kind in one tank: their mesh, their places, and how each is drawn.
import * as THREE from "three";
import { texture } from "./assets.ts";
import { awakeOf, settles } from "./awake.ts";
import { BODIES, bodyGeometry, thinBody } from "./bodies.ts";
import { acc, CALM, E, type Fish, M, MOOD_TIME, moodOf, Q, SC, tmp, type World, wrap } from "./fish.ts";
import { plan, planGeometry, side, sideGeometry, smoothBack } from "./flat-meshes.ts";
import { lane } from "./lane.ts";
import { bodyMaterials, materials, suppleness } from "./materials.ts";
import type { Shoal } from "./shoal.ts";
import { type MoveContext, type Species, SPECIES } from "./species.ts";
import { fits } from "./steer.ts";
import { water } from "./water.ts";
import { mulberry32 } from "@johnmorrisdotca/tane";

/** All the animals of one species. They share one draw call; each has its own mind. */
/** The animals of one kind in one tank: their mesh, and where each of them is. Shoal makes them swim. */
export abstract class Group {
  mesh!: THREE.InstancedMesh;
  readonly fish: Fish[] = [];
  protected swim!: THREE.InstancedBufferAttribute;
  protected tint!: THREE.InstancedBufferAttribute;
  protected r: () => number;
  readonly s: Species;
  protected world: World;
  protected leader = new THREE.Vector3();
  protected leaderT = 0;
  protected beat = 0;
  readonly cap: number;
  /** Sculpted animals only: how their spine is bent. */
  protected flex?: THREE.InstancedBufferAttribute;
  protected supple = { wave: 1, turn: 0, neck: 0, until: 0.2 };
  protected step = 0;
  constructor(id: string, count: number, world: World, seed: number, cap = Math.max(count, 24)) {
    this.s = SPECIES[id];
    this.wakes = awakeOf(this.s);
    this.low = settles(this.s);
    this.world = world;
    this.cap = cap;
    this.r = mulberry32(seed);
    this.newLeader();
    this.set(count);
  }
  /** 0 wide awake to 1 at rest: day animals settle low at night, and night hunters lie low by day. */
  get sleepy() {
    const n = this.world.rest;
    const a = this.wakes;
    return n === undefined || a === "any" ? 0 : a === "day" ? n : (1 - n) * 0.7;
  }
  protected wakes: "day" | "night" | "any" = "any";
  protected low = true;
  protected newLeader() {
    this.spot(this.leader, 6);
    this.leaderT = 8 + this.r() * 12;
  }
  protected spot(o: THREE.Vector3, len: number) {
    const w = this.world;
    const r = this.r;
    const h = w.max.y - w.min.y;
    const z = this.s.zone;
    const L = lane(w, len);
    for (let i = 0; i < 12; i++) {
      o.set(L[0] + (L[1] - L[0]) * r(), 0, w.min.z + (w.max.z - w.min.z) * r());
      const f = w.floor(o.x, o.z);
      o.y = Math.max(f + len * 0.3, w.min.y + h * (z[0] + (z[1] - z[0]) * r() * (1 - (this.low ? 0.65 * this.sleepy : 0))));
      if (w.field ? fits(w.field, o, len) && !this.near(o, len * 0.35) : !this.near(o, len * 0.35)) break;
    }
    return o;
  }
  /** Whether a rounded obstacle that is not on the map is this close. */
  protected near(p: THREE.Vector3, gap: number) {
    const w = this.world;
    for (const s of w.solids) if (!w.field?.known.has(s) && s.center.distanceTo(p) < s.radius + gap) return true;
    return false;
  }
  /** Moves animals that woke up inside something, once the scene is mapped. */
  unstick() {
    const w = this.world.field;
    if (w && !this.s.move)
      for (const f of this.fish)
        if (!fits(w, f.p, f.len)) {
          this.spot(f.p, f.len);
          f.next = 0;
        }
  }
  /** Brings animals back into view after the screen has turned or folded. */
  gather() {
    for (const f of this.fish) {
      const [a, b] = lane(this.world, f.len);
      const e = f.len * 0.5;
      if (f.p.x < a - e || f.p.x > b + e) {
        f.p.x = Math.min(b + e, Math.max(a - e, f.p.x));
        f.next = 0;
      }
    }
  }
  set(n: number) {
    n = Math.min(n, this.cap);
    while (this.fish.length > n) this.fish.pop();
    while (this.fish.length < n) {
      const r = this.r;
      const len = this.s.cm * this.world.unitsPerCm * (0.82 + r() * 0.3);
      const p = this.spot(new THREE.Vector3(), len);
      if (this.s.school) p.lerp(this.leader, 0.55);
      const yaw = r() < 0.5 ? r() * 0.5 : Math.PI + r() * 0.5;
      const cruise = Math.min(this.s.speed * len * (0.8 + r() * 0.4), CALM * (this.world.max.x - this.world.min.x) * (0.85 + r() * 0.3)); // a big animal in a small tank takes its time
      this.fish.push({
        data: {},
        p,
        v: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(cruise),
        target: this.spot(new THREE.Vector3(), len),
        yaw,
        pitch: 0,
        bend: 0,
        phase: r() * 6.28,
        len,
        next: r() * 8,
        burst: r() * 60,
        cruise,
        hungry: 0,
        scare: 0,
        react: 0,
        mood: "",
        air: (3 + r() * 14) / (this.s.leap ?? 1),
        flying: false,
        float: this.s.floats && r() < 0.7 ? 1 : 0,
      });
      this.s.spawn?.(this.fish[this.fish.length - 1], this.context(0, []));
    }
    if (this.mesh) this.mesh.count = n;
  }
  /** The mesh and materials for one animal. A class in MAKERS may replace this. */
  protected async build(): Promise<{ geo: THREE.BufferGeometry; m: THREE.Material; depth?: THREE.Material }> {
    const s = this.s;
    const size = s.cm * this.world.unitsPerCm;
    const body = s.shape === "body";
    const own = await s.model?.();
    const map = body || own ? null : await texture(`fish/${s.id}.webp`);
    const geo = own
      ? own.geometry
      : body
        ? bodyGeometry(s.id)
        : s.shape === "side"
          ? sideGeometry(
              smoothBack(await side(s.id)),
              !!s.pec,
              size > 0.8 || this.cap < 25 ? (size < 3 && this.fish.length > 18 ? (size < 1.6 && this.fish.length > 40 ? 0 : 1) : 2) : 0,
            )
          : planGeometry(await plan(s.id), map!);
    const { m, depth } = own
      ? { m: own.material, depth: own.depth }
      : body
        ? bodyMaterials(s.id)
        : materials(
            s,
            map!,
            s.shape === "plan" ? (s.belly ? s.belly : s.id === "manta" ? "#dfe5e6" : s.id === "eagleray" ? "#e4e6e2" : "#d9cf9f") : null,
          );
    return { geo, m, depth };
  }
  async load() {
    const s = this.s;
    const { geo, m, depth } = await this.build();
    if (BODIES[s.id] && geo.index && geo.getAttribute("aFin")?.itemSize === 4 && (s.cm * this.world.unitsPerCm < 8 || this.fish.length > 6))
      thinBody(geo, s.id);
    const n = this.cap;
    this.swim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) {
      const b = 0.9 + this.r() * 0.2;
      this.tint.setXYZ(i, b * (1 + (this.r() - 0.5) * 0.06), b, b * (1 + (this.r() - 0.5) * 0.06));
    }
    geo.setAttribute("aSwim", this.swim);
    geo.setAttribute("aTint", this.tint);
    if (s.shape === "body" && !s.model) {
      this.supple = suppleness(s.id);
      geo.setAttribute("aFlex", (this.flex = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)));
    }
    this.mesh = new THREE.InstancedMesh(geo, m, n);
    if (depth) this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = this.fish.length;
    this.mesh.name = s.id;
    this.update(0, []);
    return this;
  }
  /** Whether the water ahead is open, so nothing breaches through ice or rock. */
  protected clear(solids: THREE.Sphere[], f: Fish, Y: number) {
    const w = this.world.field;
    if (w?.any)
      for (let k = 0; k <= 8; k++) {
        const x = f.p.x + Math.cos(f.yaw) * f.len * k * 0.55;
        const z = f.p.z - Math.sin(f.yaw) * f.len * k * 0.25;
        for (const y of [Math.min(f.p.y, Y - f.len * 0.3), Y, Y + f.len * 0.8]) if (w.at(x, y, z) < f.len * 0.42) return false;
      }
    for (let k = 0; k <= 4; k++) {
      const x = f.p.x + Math.cos(f.yaw) * f.len * k * 1.1;
      const z = f.p.z - Math.sin(f.yaw) * f.len * k * 0.5;
      for (const o of solids)
        if (o.center.y + o.radius > Y - f.len * 0.5 && Math.hypot(o.center.x - x, o.center.z - z) < o.radius * 1.1 + f.len * 0.6)
          return false;
    }
    return true;
  }
  protected context(dt: number, shoals: Shoal[]): MoveContext {
    return { dt, time: water.uTime.value, world: this.world, rnd: this.r, shoal: this as unknown as Shoal, shoals };
  }
  abstract update(dt: number, others: Shoal[]): void;
  /** Bends a sculpted animal into its turns, points its head where it is going, and lets it glide between strokes. Returns the glide, 0 to 1. */
  protected curl(i: number, f: Fish) {
    const d = f.data;
    const x = this.supple;
    const dt = this.step;
    const T = water.uTime.value;
    const sd = f.len * 97;
    const C = THREE.MathUtils.clamp;
    const k = Math.min(1, (dt * 3) / Math.max(1, Math.sqrt(f.len)));
    const live = f.dying === undefined ? 1 : Math.max(0, 1 - f.dying);
    const yr = dt > 0 ? C(wrap(f.yaw - (d.fy ?? f.yaw)) / dt, -3, 3) : 0;
    const pr = dt > 0 ? C((f.pitch - (d.fp ?? f.pitch)) / dt, -2, 2) : 0;
    d.fy = f.yaw;
    d.fp = f.pitch;
    const back = this.s.floats && Math.abs(f.roll ?? 0) > 1.6;
    const dx = f.target.x - f.p.x;
    const dy = f.target.y - f.p.y;
    const dz = f.target.z - f.p.z;
    const near = Math.hypot(dx, dy, dz) < f.len * 0.5 ? 0 : 1;
    const idle = Math.sin(T * 0.47 + sd) * Math.sin(T * 0.81 + sd * 1.7);
    const go = (key: string, to: number, q = k) => (d[key] = (d[key] ?? 0) + (to * live - (d[key] ?? 0)) * q);
    const ax = go("fx", back ? 0.35 * idle : C(yr * 1.25, -1.15, 1.15) * x.turn);
    const ay = go("fz", back ? -0.75 : C(pr * 1.7, -0.7, 0.7) * Math.min(1.2, x.turn));
    const hx = go(
      "hx",
      x.neck * C((f.flying || back ? 0 : near * wrap(Math.atan2(-dz, dx) - f.yaw) * 0.5) + idle * (back ? 0.9 : 0.38), -0.7, 0.7),
      k * 0.8,
    );
    const hy = go(
      "hy",
      back
        ? -0.45
        : x.neck *
            C(
              (f.flying ? -0.25 : near * (Math.atan2(dy, Math.hypot(dx, dz)) - f.pitch) * 0.5) + 0.16 * Math.sin(T * 0.39 + sd * 2.3),
              -0.5,
              0.5,
            ),
      k * 0.8,
    );
    this.flex!.setXYZW(i, ax, ay, hx, hy);
    const rush = f.v.length() / Math.max(1e-4, f.cruise) - 1;
    const e = THREE.MathUtils.smoothstep(
      Math.sin((T * 1.5) / Math.max(0.8, Math.sqrt(f.len)) + sd) + 0.35 + rush * 0.9 + Math.abs(yr) * 0.3,
      -0.3,
      0.35,
    );
    return go("gl", f.flying ? 1 : (1 - e) * 0.9, Math.min(1, dt * 4));
  }
  /** Air squeezed from a penguin's feathers. */
  onTrail?: (p: THREE.Vector3, size: number) => void;
  /** Tells the scene where an animal broke the surface. */
  onSplash?: (p: THREE.Vector3, size: number) => void;
  protected place(i: number, f: Fish, rate: number, extra: number) {
    if (!this.mesh) return;
    const s = this.s;
    const amp =
      (f.dying === undefined ? 1 : Math.max(0, 1 - f.dying)) *
      Math.min(0.12, 0.035 + (f.v.length() / f.len) * 0.045) *
      (0.6 + (s.wave ?? 0.5) * 0.7);
    const T = MOOD_TIME[f.mood];
    const re = f.react > 0 ? Math.sin(Math.min(1, (T - f.react) / T) * Math.PI) : 0;
    const spin =
      f.mood === "roll"
        ? THREE.MathUtils.smootherstep((T - f.react) / T, 0, 1) * Math.PI * 2
        : f.mood === "shiver"
          ? Math.sin(f.react * 26) * 0.1 * re
          : 0;
    const glide = this.flex ? this.curl(i, f) : 0;
    const hold = f.mood === "tuck" || f.mood === "flare" || f.mood === "puff";
    this.swim.setXYZW(
      i,
      f.phase,
      amp * (f.mood === "tuck" ? 1 - re * 0.9 : 1) * (1 - glide * 0.8),
      f.bend,
      hold ? Math.min(1, re * 1.8) : -glide,
    );
    E.set(
      s.shape === "plan"
        ? rate * -0.55 + Math.cos(f.yaw) * 0.42 + spin
        : rate * (s.shape === "body" ? -0.4 : -0.1) + spin + extra + (f.roll ?? 0),
      f.yaw,
      f.pitch,
      "YZX",
    );
    if (f.q) Q.copy(f.q);
    else Q.setFromEuler(E);
    SC.setScalar(f.len * (f.dying === undefined ? 1 : THREE.MathUtils.clamp((16 - f.dying) / 3, 0.001, 1)));
    M.compose(f.p, Q, SC);
    this.mesh.setMatrixAt(i, M);
  }
  /** The animal under a ray from the viewer, with how near the viewer it is. */
  pick(ray: THREE.Ray): { i: number; d: number } | null {
    let best: { i: number; d: number } | null = null;
    this.fish.forEach((f, i) => {
      for (const k of [-0.32, 0, 0.32]) {
        tmp
          .set(Math.cos(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), -Math.sin(f.yaw) * Math.cos(f.pitch))
          .multiplyScalar(f.len * k)
          .add(f.p);
        const d = tmp.sub(ray.origin).dot(ray.direction);
        if (d < 0) continue;
        const off = ray.at(d, acc).distanceTo(tmp.add(ray.origin));
        if (off < Math.max(f.len * 0.24, d * 0.022) && (!best || d < best.d)) best = { i, d };
      }
    });
    return best;
  }
  poke(i: number, eye: THREE.Vector3) {
    const f = this.fish[i];
    const away = f.p.x > eye.x ? 1 : -1;
    const w = this.world;
    f.mood = moodOf(this.s);
    f.react = MOOD_TIME[f.mood];
    f.next = f.react;
    f.burst = 9;
    if (f.mood === "dart") {
      f.scare = 1.3;
      f.target.set(f.p.x + away * f.len * 9, f.p.y + (this.r() - 0.4) * f.len * 4, f.p.z - f.len * 5);
    } else if (f.mood === "look") f.target.set(eye.x + (f.p.x - eye.x) * 0.25, (f.p.y + eye.y) / 2, w.max.z - f.len * 0.3);
    else if (f.mood === "charge")
      f.target
        .copy(f.p)
        .lerp(eye, 0.3)
        .setZ(Math.min(w.max.z, f.p.z + f.len * 7));
    else if (f.mood === "tuck") f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 2, f.p.y - f.len * 0.8, f.p.z);
    else f.target.set(f.p.x + Math.cos(f.yaw) * f.len * 3, f.p.y + f.len * 0.2, f.p.z - f.len * 0.5);
    if (this.s.school) this.startle(f.p, f.len * 5);
    return f;
  }
  /** The animals' state as plain data, for keeping displays in line. */
  save() {
    return {
      fish: this.fish.map((f) =>
        structuredClone({ ...f, p: f.p.toArray(), v: f.v.toArray(), target: f.target.toArray(), q: f.q?.toArray() }),
      ),
      leader: this.leader.toArray(),
      leaderT: this.leaderT,
      beat: this.beat,
    };
  }
  restore(d: ReturnType<Shoal["save"]>) {
    this.set(d.fish.length);
    d.fish.forEach((x, i) => {
      const f = this.fish[i];
      if (!f) return;
      const { p, v, target, q, ...rest } = x;
      Object.assign(f, rest);
      f.p.fromArray(p);
      f.v.fromArray(v);
      f.target.fromArray(target);
      if (q) (f.q ??= new THREE.Quaternion()).fromArray(q);
    });
    this.leader.fromArray(d.leader);
    this.leaderT = d.leaderT;
    this.beat = d.beat ?? this.beat;
  }
  reseed(seed: number) {
    this.r = mulberry32(seed);
  }
  startle(p: THREE.Vector3, radius: number) {
    for (const f of this.fish)
      if (f.p.distanceTo(p) < radius && f.len < 5) {
        f.scare = 0.7 + this.r() * 0.5;
        f.target
          .copy(f.p)
          .sub(p)
          .setLength(radius * 1.6)
          .add(f.p);
        f.next = 2;
      }
  }
  /** Takes one animal out of the tank. */
  remove(f: Fish) {
    const i = this.fish.indexOf(f);
    if (i >= 0) this.fish.splice(i, 1);
    if (this.mesh) this.mesh.count = this.fish.length;
  }
  dispose() {
    if (!this.mesh) return;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
