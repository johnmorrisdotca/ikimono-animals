// Giant tube worms and Pompeii worms.
import * as THREE from "three";
import { type Fish, type Model, type MoveContext, registerSpecies } from "../../engine/index.ts";
import { Bag, blend, col, lerp, perches, rand, S, sessile, Y } from "./parts.ts";

// ---------- Giant tube worm: one "animal" is a whole thicket ----------
const LOW = -0.2;
function tubeworm(): Model {
  const b = new Bag();
  const N = 34;
  const white = col("#e6e2d2");
  const stain = col("#6e4a24");
  const deep = col("#6d0306");
  const red = col("#c2150f");
  const pale = col("#f0c6b4");
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + rand(i) * 0.7;
    const q = Math.sqrt((i + 0.5) / N);
    const R = 0.27 * q;
    const base = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R * 0.8);
    const len = (0.22 + 0.24 * rand(i + 40)) * (1.12 - q * 0.35);
    const lean = 0.1 + 0.55 * q * rand(i + 9);
    const w = 0.0082 + 0.0036 * rand(i + 3);
    const seed = rand(i + 77);
    const top = base
      .clone()
      .add(
        new THREE.Vector3(Math.cos(a) * lean * len + (rand(i + 5) - 0.5) * 0.1, len, Math.sin(a) * lean * len + (rand(i + 6) - 0.5) * 0.1),
      );
    const mid = base
      .clone()
      .lerp(top, 0.5)
      .add(new THREE.Vector3((rand(i + 7) - 0.5) * 0.11, -0.01, (rand(i + 8) - 0.5) * 0.11));
    const curve = new THREE.QuadraticBezierCurve3(base.clone().setY(-0.06), mid, top);
    const dir = curve.getTangent(1).normalize();
    const p = new THREE.Vector3();
    const t1 = new THREE.Vector3();
    const t2 = new THREE.Vector3();
    const o = new THREE.Vector3();
    b.grid(8, 6, (u, v) => {
      curve.getPoint(u, p);
      curve.getTangent(u, o).normalize();
      t1.set(0, 0, 1).cross(o).normalize();
      t2.copy(o).cross(t1);
      const f = v * 6.28318;
      const r = w * (0.78 + 0.3 * u + 0.035 * Math.sin(u * 23 + i));
      o.copy(p)
        .addScaledVector(t1, Math.cos(f) * r)
        .addScaledVector(t2, Math.sin(f) * r);
      b.add(o, blend(stain, white, S(u + (rand(i + 2) - 0.5) * 0.25, 0.06, 0.5)), [0, u, seed, u * u], top, dir);
    });
    // the plume: hundreds of fine gills in two thick leaves around a pale core
    t1.set(Math.cos(a * 3), 0, Math.sin(a * 3));
    t1.addScaledVector(dir, -t1.dot(dir)).normalize();
    t2.copy(dir).cross(t1);
    const H = 0.1 + 0.06 * rand(i + 12);
    b.grid(8, 16, (u, v) => {
      const f = v * 6.28318;
      const fringe = 1 + 0.26 * Math.cos(v * 50.27 + u * 2) * u * (0.6 + 0.8 * rand(i * 31 + (Math.round(v * 16) % 16)));
      const pr = w * (0.6 + 1.45 * Math.sin(Math.PI * Math.min(1, 0.02 + u ** 1.3 * 0.955)) ** 0.9 * (0.85 + 0.3 * rand(i + 31)));
      const cleft = 1 - 0.45 * Math.abs(Math.sin(f)) ** 12 * u;
      o.copy(top)
        .addScaledVector(dir, u * H - 0.004 - 0.01 * u * Math.abs(Math.cos(f)) * u)
        .addScaledVector(t1, Math.cos(f) * pr * 1.25 * fringe * cleft)
        .addScaledVector(t2, Math.sin(f) * pr * 0.55 * fringe);
      b.add(
        o,
        u > 0.97 ? blend(red, pale, 0.55) : blend(deep, red, S(u, 0.02, 0.55) * (0.45 + (0.55 * (fringe - 0.8)) / 0.4)),
        [1, u, seed, 1],
        top,
        dir,
      );
    });
  }
  return sessile(
    b.done([0, LOW, 0]),
    "riftia",
    0.115,
    LOW,
    0.55,
    `{ float f = n3(vWP*11.), g = n3(vWP*34.); if(vK.x < .5){ float ring = sin(vK.y*95. + f*2.); bh = ring*.0004 + g*.0012; diffuseColor.rgb *= vTint*(.60+.36*f+.16*g)*(.975+.025*ring); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40,.24,.10), smoothstep(.60,.80,f)*.55*(1.-vK.y)); } else { float hair = n3(vec3(vOP.xz*420., vOP.y*70.)), gill = n3(vec3(vOP.xz*170., vOP.y*36.+5.)); bh = hair*.0011 + gill*.0012; float rim = pow(1.-abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.); diffuseColor.rgb *= .45 + .75*hair*.6 + .5*gill; diffuseColor.rgb += vec3(.34,.045,.030)*rim*(.4+.6*vK.y); } }`,
    "if(vK.x > .5) totalEmissiveRadiance += diffuseColor.rgb*.06;",
  );
}
const rooted = (id: string, sink: number) => ({
  spawn(f: Fish, c: MoveContext) {
    const at = perches.get(c.world)?.[id];
    const i = c.shoal.fish.indexOf(f);
    const k = i < 0 ? c.shoal.fish.length : i;
    const s = at?.[k];
    let p: THREE.Vector3;
    let n: THREE.Vector3;
    if (s) {
      p = s.p;
      n = s.n;
      f.len = c.shoal.s.cm * c.world.unitsPerCm * s.size;
    } else {
      const l = c.world.land!(
        lerp(c.world.min.x, c.world.max.x, 0.08 + c.rnd() * 0.84),
        lerp(c.world.min.z, c.world.max.z, 0.2 + c.rnd() * 0.5),
        0.25,
      );
      p = l.p;
      n = l.n;
      if (c.world.unitsPerCm * c.shoal.s.cm > 8) f.len *= 0.6;
    }
    f.yaw = c.rnd() * 6.28;
    f.pitch = 0;
    f.v.set(0, 0, 0);
    f.q = new THREE.Quaternion().setFromUnitVectors(Y, n).multiply(new THREE.Quaternion().setFromAxisAngle(Y, f.yaw));
    f.p.copy(p).addScaledVector(n, sink * f.len);
    f.bend = 0;
    f.data.hold = 0;
    f.data.set = 1;
  },
  /** In like a flash, out again slowly. */
  move(f: Fish, c: MoveContext) {
    if (!f.data.set) return false;
    const d = f.data;
    f.v.set(0, 0, 0);
    if (f.react > 0) d.hold = Math.max(d.hold, 5.5 + c.rnd());
    else if (f.scare > 0) d.hold = Math.max(d.hold, 2.2);
    d.hold = Math.max(0, d.hold - c.dt);
    const want = d.hold > 0 ? 1 : 0;
    f.bend += (want - f.bend) * Math.min(1, c.dt * (want ? 9 : 0.55));
    return true;
  },
});
registerSpecies({
  id: "tubeworm",
  name: "Giant tube worms",
  latin: "Riftia pachyptila",
  group: "On the rocks and sand",
  cm: 150,
  water: "salt",
  temp: [2, 30],
  diet: "both",
  temper: "calm",
  speed: 0,
  zone: [0, 0],
  shape: "side",
  mood: "tuck",
  most: 24,
  model: async () => tubeworm(),
  ...rooted("tubeworm", -LOW - 0.01),
});
// ---------- Pompeii worm: lives in a paper tube on the hot chimney wall ----------
function pompeii(): Model {
  const b = new Bag();
  const paper = col("#d8cdb2");
  const rust = col("#94795a");
  const skin = col("#e2857a");
  const fleece = col("#b9bcbc");
  const gill = col("#c01a18");
  const o = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    // its own tube, and the empty ones of its neighbours
    const a = i * 2.2;
    const r = i ? 0.15 + 0.07 * rand(i) : 0;
    const B = new THREE.Vector3(Math.cos(a) * r, -0.1, Math.sin(a) * r);
    const d = new THREE.Vector3((i ? 0.14 : 0.08) * Math.cos(a), 1, 0.14 * Math.sin(a)).normalize();
    const h = i ? 0.2 + 0.18 * rand(i + 4) : 0.34;
    b.grid(4, 10, (u, v) => {
      const f = v * 6.28318;
      const w = (0.074 + 0.02 * u) * (1 + 0.12 * Math.sin(f * 3 + i) * u);
      o.copy(B).addScaledVector(d, u * h);
      o.x += Math.cos(f) * w;
      o.z += Math.sin(f) * w;
      b.add(o, blend(rust, paper, u), [0, u, rand(i), 0]);
    });
  }
  const top = new THREE.Vector3(0.02, 0.2, 0);
  const dir = new THREE.Vector3(0.2, 1, 0.1).normalize();
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    top,
    new THREE.Vector3(0.08, 0.42, 0.05),
    new THREE.Vector3(0.2, 0.6, 0.12),
  ]);
  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  const t = new THREE.Vector3();
  const p = new THREE.Vector3();
  b.grid(18, 9, (u, v) => {
    c.getPoint(u, p);
    c.getTangent(u, t).normalize();
    t1.set(0, 0, 1).cross(t).normalize();
    t2.copy(t).cross(t1);
    const f = v * 6.28318;
    const back = Math.max(0, Math.cos(f - 0.6));
    const w = 0.05 * (1 + 0.07 * Math.sin(u * 75)) * (u > 0.94 ? Math.sqrt(Math.max(0.02, 1 - ((u - 0.94) / 0.06) ** 2)) : 1);
    o.copy(p)
      .addScaledVector(t1, -Math.cos(f) * w)
      .addScaledVector(t2, Math.sin(f) * w);
    b.add(o, blend(skin, fleece, back * 0.7), [1, u, 0.2, 0], top, dir);
  });
  for (let i = 0; i < 60; i++) {
    const u = 0.3 + 0.58 * rand(i);
    const f = 0.6 + (rand(i + 200) - 0.5) * 2.4;
    const L = 0.055 + 0.05 * rand(i + 300);
    c.getPoint(u, p);
    c.getTangent(u, t).normalize();
    t1.set(0, 0, 1).cross(t).normalize();
    t2.copy(t).cross(t1);
    const n = t1.clone().multiplyScalar(-Math.cos(f)).addScaledVector(t2, Math.sin(f));
    const side = n.clone().cross(t);
    b.grid(2, 1, (x, y) => {
      o.copy(p)
        .addScaledVector(n, 0.044 + x * L * 0.8)
        .addScaledVector(t, -x * x * L * 0.9)
        .addScaledVector(side, (y - 0.5) * 0.012 * (1 - x * 0.8));
      b.add(o, blend(fleece, [0.85, 0.86, 0.84], x), [2, x, 0.2, 0], top, dir);
    });
  } // the bacteria it wears like a fleece
  for (let i = 0; i < 4; i++) {
    c.getPoint(0.93, p);
    const a = i * 1.57 + 0.4;
    const d = new THREE.Vector3(0.5 + 0.5 * Math.cos(a), 0.75, 0.3 + 0.7 * Math.sin(a)).normalize();
    for (let j = 0; j < 14; j++) {
      const u = j / 13;
      for (const s of [-1, 1])
        b.grid(2, 1, (x, y) => {
          o.copy(p).addScaledVector(d, 0.02 + u * 0.15);
          o.x += s * x * 0.04 * (1 - u * 0.6) * Math.sin(a + 0.6);
          o.z += s * x * 0.04 * (1 - u * 0.6) * Math.cos(a + 0.6);
          o.y += x * 0.018 + (y - 0.5) * 0.01;
          b.add(o, gill, [2, x, 0.2, 0], top, dir);
        });
    }
  }
  return sessile(
    b.done([0, -0.2, 0]),
    "alvinella",
    0.42,
    -0.2,
    0,
    `{ float f = n3(vOP*30.), g = n3(vOP*60.); bh = (f*.7+g*.3)*.008; diffuseColor.rgb *= vTint*(.70+.4*f+.2*g); }`,
    "",
    0.75,
  );
}
registerSpecies({
  id: "pompeiiworm",
  name: "Pompeii worm",
  latin: "Alvinella pompejana",
  group: "On the rocks and sand",
  cm: 13,
  water: "salt",
  temp: [2, 80],
  diet: "both",
  temper: "calm",
  speed: 0,
  zone: [0, 0],
  shape: "side",
  mood: "tuck",
  most: 40,
  model: async () => pompeii(),
  ...rooted("pompeiiworm", 0.22),
});
