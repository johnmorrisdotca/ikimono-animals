// Meshes that stand out from the body: the hammer of a hammerhead and the saw of a sawfish.
import * as THREE from "three";

/**
 * Animals with no good free photograph, or whose shape a side view cannot tell: the great white, the hammerhead,
 * the sawfish and the ocean sunfish. Bodies use the sculptor in bodies.ts; markings that must stay crisp
 * (gill slits, teeth, the edge between back and belly) are drawn per pixel here.
 */
export type V3 = [number, number, number];
export const c3 = (h: string) => {
  const c = new THREE.Color(h);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};
export const rgb = (h: string): V3 => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
/** Adds plain geometry (vertex colours, no skinning) to a sculpted body. part 0 bends with the body; 4 keeps its own colour. */
export function weld(geo: THREE.BufferGeometry, extra: { g: THREE.BufferGeometry; color: (p: THREE.Vector3) => V3; part?: number }[]) {
  const P = Array.from(geo.getAttribute("position").array);
  const N = Array.from(geo.getAttribute("normal").array);
  const C = Array.from(geo.getAttribute("color").array);
  const F = Array.from(geo.getAttribute("aFin").array);
  const I = Array.from(geo.index!.array);
  const D: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < N.length; i += 3) D.push(-N[i + 1]); // the sculptor's surface faces inwards
  for (const e of extra) {
    const b = P.length / 3;
    const p = e.g.getAttribute("position");
    const n = e.g.getAttribute("normal");
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      P.push(v.x, v.y, v.z);
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      D.push(n.getY(i));
      C.push(...e.color(v));
      F.push(e.part ?? 0, 0, 0, 0);
    }
    if (e.g.index) for (const i of e.g.index.array) I.push(i + b);
    else for (let i = 0; i < p.count; i++) I.push(i + b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("aFin", new THREE.Float32BufferAttribute(F, 4));
  g.setAttribute("aUp", new THREE.Float32BufferAttribute(D, 1));
  g.setIndex(I);
  return g;
}
/** The wide, flat head of a scalloped hammerhead: notched front edge, eyes at the tips. */
export function hammer() {
  const n = 72;
  const m = 28;
  const P: number[] = [];
  const I: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = Math.sin((i / n - 0.5) * Math.PI);
    const a = Math.abs(u);
    const z = u * 0.142;
    const front = 0.5 - 0.044 * a ** 2.2 - 0.0065 * Math.exp(-((u / 0.07) ** 2)) - 0.0045 * Math.exp(-(((a - 0.42) / 0.07) ** 2));
    const back = 0.405 - 0.01 * a + 0.02 * Math.exp(-(((a - 0.3) / 0.2) ** 2)) + 0.012 * a ** 6;
    const round = Math.sqrt(Math.max(0, 1 - a ** 9));
    const mid = (front + back) / 2;
    const half = ((front - back) / 2) * (0.3 + 0.7 * round);
    const T = (0.0165 - 0.006 * a + 0.0045 * Math.exp(-(((a - 0.95) / 0.1) ** 2))) * (i === 0 || i === n ? 0 : Math.min(1, round * 1.15));
    for (let j = 0; j <= m; j++) {
      const t = (j / m) * Math.PI * 2;
      const x = Math.cos(t);
      const y = Math.sin(t);
      P.push(mid + half * x, -0.001 + T * y * (1 - 0.3 * x) * (0.75 + 0.25 * Math.abs(y)), z);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j;
      const b = a + m + 1;
      I.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
export const ball = (x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) =>
  new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).translate(x, y, z);
/** The saw: a flat blade with teeth down both sides. */
export function saw() {
  const L = 0.245;
  const x0 = 0.275;
  const blade = new THREE.BoxGeometry(L, 0.01, 1, 40, 2, 8);
  const p = blade.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / L + 0.5;
    const w = 0.024 * (1 - 0.42 * t) * (t > 0.97 ? 0.75 : 1);
    const q = p.getZ(i) * 2;
    p.setXYZ(i, x0 + t * L, p.getY(i) * (1 - 0.45 * t) * (1 - 0.55 * q * q), q * w);
  }
  blade.computeVertexNormals();
  const teeth: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 21; k++)
    for (const s of [1, -1]) {
      const t = 0.1 + (k / 20) * 0.87;
      const w = 0.024 * (1 - 0.42 * t);
      const l = 0.0135 * (0.75 + 0.35 * t);
      teeth.push(
        new THREE.ConeGeometry(0.0026, l, 6)
          .scale(1.25, 1, 0.6)
          .rotateX((s * Math.PI) / 2)
          .rotateY(s * -0.1)
          .translate(x0 + t * L, 0, s * (w + l * 0.42)),
      );
    }
  return { blade, teeth };
}
