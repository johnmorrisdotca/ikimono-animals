// Snails, clams and the turban snail.
import * as THREE from "three";
import { type Model, scanGeometry, texture } from "../../engine/index.ts";
import { blend, Build, clamp, col, finish, FIX, FOOT, MANTLE, mixN, rand, S, SOFT, STAR, v3, type V3, VALVE, WHITE, Y } from "./build.ts";

// ---------- Museum scans, given back their living colours ----------
interface Living {
  lo: string;
  hi: string;
  from: number;
  to: number;
  /** how much of the scan's own hue stays */
  keep: number;
  rough: number;
  wet?: number;
}
async function scanned(
  id: string,
  g: THREE.BufferGeometry,
  tex: string,
  vertex: string,
  flex: number,
  l: Living,
  extra = "",
): Promise<Model> {
  const [map, normalMap] = await Promise.all([
    texture(`packs/rock-life/${tex}.webp`),
    texture(`packs/rock-life/${tex}_n.webp`, { srgb: false }),
  ]);
  return {
    geometry: g,
    ...finish(
      id,
      new THREE.MeshPhysicalMaterial({
        map,
        normalMap,
        vertexColors: true,
        roughness: l.rough,
        side: THREE.DoubleSide,
        clearcoat: l.wet ?? 0.2,
        clearcoatRoughness: 0.35,
        envMapIntensity: 0.55,
      }),
      vertex,
      flex,
      {
        uniforms: {
          uLo: { value: col(l.lo) },
          uHi: { value: col(l.hi) },
          uA: { value: l.from },
          uZ: { value: l.to },
          uKeep: { value: l.keep },
        },
        color: `if(vK.w > 3.5 && vK.w < 4.5){ vec3 c = vColor.rgb*(.7+.5*n3(vOP*46.)); c = mix(c, c*.3, smoothstep(.56,.68,n3(vOP*30.+7.))*.7); diffuseColor.rgb = c; hh = n3(vOP*70.); } else if(vK.w < 4.5 || vK.w > 5.5) { vec3 o = diffuseColor.rgb/max(vColor.rgb, vec3(.01)); float l = dot(o, vec3(.35,.5,.15)); vec3 c = mix(uLo, uHi, smoothstep(uA, uZ, sqrt(l))); c = mix(c, c*o/max(l,.02), uKeep); diffuseColor.rgb = c*vTint; hh = 0.; } ${extra}`,
        normal:
          "if(vK.w > 3.5 && vK.w < 5.5) normal = bump(normalize(vNormal)*(gl_FrontFacing?1.:-1.), -vViewPosition, hh*far(60.)*.02, 1.0);",
        emissive:
          "totalEmissiveRadiance += diffuseColor.rgb*(uShallow*(vK.w > 4.5 && vK.w < 5.5 ? .28 : .10) + uGlow*(vK.w > 4.5 && vK.w < 5.5 ? 1.6 : .2));",
      },
    ),
  };
}
const geo = (n: string) => scanGeometry(`../packs/rock-life/${n}`);
export async function scanStar(id: string, flex: number, l: Living) {
  const b = new Build();
  b.scan(await geo(id), new THREE.Matrix4(), 0);
  return scanned(id, b.done(0, 0), id, STAR, flex, l);
}
/** A creeping foot, two eye stalks and a siphon, so the shell has somebody at home. */
function snailBody(b: Build, len: number, wide: number, c: THREE.Color, x = 0) {
  const b0 = b.n;
  const n = 16;
  const m = 11;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const u = i / (n - 1);
      const t = (j / (m - 1)) * 2 - 1;
      const w = Math.sin(Math.PI * clamp(u * 0.96 + 0.02, 0, 1)) ** 0.5 * wide * (1 + 0.25 * u) * 0.5;
      const p = v3(
        x + (u - 0.5) * len,
        (1 - t * t) * 0.075 * Math.sin(Math.PI * clamp(u, 0.06, 0.97)) + 0.004,
        t * w * (1 + 0.05 * Math.sin(u * 50)),
      );
      b.v(p, blend(c, col("#efe2c8"), Math.abs(t) ** 5 * 0.7), [1, 0, 0, FOOT], p);
    }
  b.grid(b0, n, m, true);
  const f = x + len * 0.46;
  for (const s of [-1, 1])
    b.tube(
      [0, 0.4, 0.8, 1].map((k) => v3(f + k * 0.1, 0.035 + k * 0.035 + k * k * 0.02, s * (0.025 + k * 0.05))),
      (k) => 0.01 * (1 - k * 0.55),
      (k) => (k > 0.9 ? col("#111") : c),
      FOOT,
      0,
      5,
    );
  b.tube(
    [0, 0.3, 0.6, 1].map((k) => v3(f - 0.04 + k * 0.15, 0.07 + k * 0.1, 0.01)),
    (k) => 0.018 + 0.006 * k,
    (k) => blend(c, col("#3a2413"), Math.sin(k * 14) * 0.5 + 0.3),
    FOOT,
    0,
    7,
  );
}
export async function snail(id: string, l: Living, skin: string, body = 0.9): Promise<Model> {
  const b = new Build();
  const g = await geo(id);
  b.scan(g, new THREE.Matrix4().makeTranslation(0, 0.035, 0), 0);
  const n = b.n;
  snailBody(b, body, 0.3, col(skin), 0.04);
  return scanned(id, b.done(n), id, SOFT, 0, l);
}
/** Two halves of a scanned shell with a living mantle spread between them. */
export async function clam(): Promise<Model> {
  const g = await geo("clam");
  const b = new Build();
  const open = 0.4;
  const p = g.getAttribute("position");
  let inner = 1e9;
  for (let i = 0; i < p.count; i++) inner = Math.min(inner, p.getZ(i));
  const A = new THREE.Matrix4().makeRotationX(open).multiply(new THREE.Matrix4().makeTranslation(0, 0, -inner - 0.02));
  const Bm = new THREE.Matrix4().makeScale(1, 1, -1).multiply(A);
  b.scan(g, A, VALVE);
  b.scan(g, Bm, VALVE + 1, true);
  const N = 72;
  const M = 17;
  const top: V3[] = [];
  const q = v3();
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) - 0.5) * 0.74;
    let best = v3(x, -1, 0);
    for (let j = 0; j < p.count; j++) {
      q.fromBufferAttribute(p, j).applyMatrix4(A);
      if (Math.abs(q.x - x) < 0.014 && q.y > best.y) best = q.clone();
    }
    top.push(best);
  }
  const sm = top.map((_, i) => {
    const r = v3();
    let w = 0;
    for (let k = -4; k <= 4; k++) {
      const t = top[clamp(i + k, 0, N - 1)];
      if (t.y < 0) continue;
      r.add(t);
      w++;
    }
    return r.multiplyScalar(1 / Math.max(1, w));
  });
  const b0 = b.n;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const u = i / (N - 1);
      const t = (j / (M - 1)) * 2 - 1;
      const e = sm[i];
      const over = S(Math.abs(t), 0.72, 1);
      const end = Math.sin(Math.PI * u) ** 0.35;
      const fr = Math.sin(u * 58 + Math.sign(t)) * 0.016 * over;
      b.v(
        v3(
          (u - 0.5) * 0.76,
          e.y * (0.8 + 0.2 * end) + 0.045 + 0.03 * Math.cos(t * 1.4) * (1 - over) - over * 0.03 + fr,
          t * (Math.abs(e.z) + 0.055 * over) * (0.12 + 0.88 * end),
        ),
        WHITE,
        [u, t, 0, MANTLE],
      );
    }
  b.grid(b0, N, M, false);
  // the body closes the gap between the halves, from the mantle down to the hinge, and reaches just into the inside of each shell
  const inside = (x: number, y: number) => {
    let z = 9;
    for (const near of [0.03, 0.06]) {
      for (let j = 0; j < p.count; j++) {
        q.fromBufferAttribute(p, j).applyMatrix4(A);
        if (Math.abs(Math.abs(q.x) - x) < near && Math.abs(q.y - y) < near) z = Math.min(z, Math.abs(q.z));
      }
      if (z < 9) break;
    }
    return z < 9 ? z + 0.02 : 0.45 * y + 0.05;
  };
  const wide = Array.from({ length: 9 }, (_, i) => [mixN(0.27, 0.2, i / 8), mixN(sm[4].y + 0.03, 0.03, i / 8)]).map(([x, y]) => [
    x,
    y,
    inside(x, y),
  ]);
  for (const e of [0, 1]) {
    const b1 = b.n;
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < M; j++) {
        const t = (j / (M - 1)) * 2 - 1;
        const [x, y] = wide[i];
        const z = (wide[Math.max(0, i - 1)][2] + wide[i][2] + wide[Math.min(8, i + 1)][2]) / 3;
        b.v(v3((e ? 1 : -1) * (x + 0.05 * (1 - t * t)), y, t * z), WHITE, [e ? 0.97 : 0.03, t * 0.6, 0, MANTLE]);
      }
    b.grid(b1, 9, M, !!e);
  }
  return scanned(
    "giantclam",
    b.done(b0),
    "clam",
    SOFT,
    0,
    { lo: "#5e4a3c", hi: "#d9cdb8", from: 0.25, to: 0.95, keep: 0.25, rough: 0.7, wet: 0.05 },
    `else { float u = vK.x*30., t = vK.y; vec3 p = vec3(u, t*7., 2.+rnd1()*30.); float a = n3(p*.8)*.6+n3(p*2.3)*.4; vec3 base = rnd1() < .5 ? vec3(.02,.16,.42) : vec3(.05,.26,.20), hi = rnd1() < .5 ? vec3(.10,.72,.95) : vec3(.42,.80,.30); vec3 c = mix(base*.12, base*.9, smoothstep(.3,.7,a)); float sp = 1.-smoothstep(.16,.40,cell(p*vec3(1.1,1.5,1.))); c = mix(c, hi*.8, sp*.85*smoothstep(.15,.55,abs(t))); float ln = smoothstep(.10,.0,abs(n3(p*1.7+9.)-.5)); c = mix(c, hi*.5, ln*.35); c = mix(c, vec3(.02,.02,.05), smoothstep(.10,.03,abs(t))*smoothstep(.30,.34,vK.x)*smoothstep(.62,.58,vK.x)*.95); c = mix(c, hi*1.1, smoothstep(.9,.98,abs(t))*.6); diffuseColor.rgb = c; hh = sp*.8+a*.5; }`,
  );
}
// ---------- Soft and spiny animals, built from parts ----------
export async function soft(
  id: string,
  g: THREE.BufferGeometry,
  flex: number,
  o: { rough: number; wet?: number; mottle?: number; bump?: number; glow?: number; feather?: boolean },
): Promise<Model> {
  const cut = o.feather
    ? `if(vK.w > 2.5 && vK.w < 3.5){ float a = abs(vK.y); float f = fwidth(vK.x*46.); float s = abs(fract(vK.x*46. - a*1.6)-.5)*2.; float gap = mix(smoothstep(.40,.55,s), .35, smoothstep(.35,.9,f)); if(a > .13 && gap*(.35+a) > .42) discard; }`
    : undefined;
  return {
    geometry: g,
    ...finish(
      id,
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: o.rough,
        side: THREE.DoubleSide,
        clearcoat: o.wet ?? 0.3,
        clearcoatRoughness: 0.35,
        envMapIntensity: 0.6,
      }),
      SOFT,
      flex,
      {
        discard: cut,
        color: `${cut ?? ""} { float a = n3(vOP*13.)*.5+n3(vOP*41.)*.5; diffuseColor.rgb *= vTint*(1.+(a-.5)*${(o.mottle ?? 0.5).toFixed(2)}*2.); hh = n3(vOP*55.)*.6+n3(vOP*120.)*.4; }`,
        normal: `normal = bump(normal, -vViewPosition, hh*far(60.)*${(o.bump ?? 0.01).toFixed(4)}, 1.0);`,
        emissive: `totalEmissiveRadiance += diffuseColor.rgb*(uShallow*${(o.glow ?? 0.1).toFixed(2)} + uGlow*${((o.glow ?? 0.1) * 3).toFixed(2)});`,
      },
    ),
  };
}
/** A small black turban shell, wound turn by turn. */
export async function turban() {
  const b = new Build();
  const n = 110;
  const m = 15;
  const b0 = b.n;
  const g = 0.19;
  const turns = 3.6;
  const ax = v3(-0.32, 0.82, 0.1).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, ax);
  const dark = col("#241a2b");
  const worn = col("#a98f7c");
  for (let i = 0; i < n; i++) {
    const th = (i / (n - 1)) * turns * Math.PI * 2;
    const s = Math.exp(g * (th - turns * Math.PI * 2));
    const R = 0.235 * s;
    const r = 0.215 * s;
    const y = 0.34 * (1 - s) * 1.12;
    for (let j = 0; j < m; j++) {
      const a = (j / (m - 1)) * Math.PI * 2;
      const rib = 1 + 0.03 * Math.sin(th * 9 + a * 2);
      const d = R + Math.cos(a) * r * rib;
      const p = v3(Math.cos(th) * d, y + Math.sin(a) * r * 0.92 * rib, -Math.sin(th) * d)
        .applyQuaternion(q)
        .add(v3(-0.03, 0.2, 0));
      b.v(p, blend(dark, worn, S(1 - s, 0.45, 0.8) * 0.9 + (rand(i * 7 + (j % (m - 1))) > 0.93 ? 0.3 : 0)), [0, 0, 0, FIX]);
    }
  }
  b.grid(b0, n, m, true);
  snailBody(b, 0.78, 0.3, col("#1f1b1d"), 0.06);
  return soft("turbansnail", b.done(), 0, { rough: 0.42, wet: 0.35, mottle: 0.5, bump: 0.01 });
}
