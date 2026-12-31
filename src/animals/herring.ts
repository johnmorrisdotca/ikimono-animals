import * as THREE from 'three';
import { json, type Fish, type MoveContext, patch, registerSpecies, texture, water } from '../engine/index.ts';

interface Outline { ar: number; top: number[]; bot: number[]; w: number[] }
/** A light fish body for shoals of hundreds: a rounded skin along the outline of the photograph, plus flat fins. */
async function slim(id: string): Promise<THREE.BufferGeometry> {
  const d = await json<Outline>(`fish/${id}.json`), N = d.top.length, cols = 15, ring = 10, P: number[] = [], U: number[] = [], I: number[] = []; let cy = 0; for (let i = 0; i < N; i++) cy += (d.top[i] + d.bot[i]) / 2 / N;
  const at = (a: number[], u: number) => { const k = u * (N - 1), i = Math.min(N - 2, Math.floor(k)); return a[i] + (a[i + 1] - a[i]) * (k - i); };
  for (let i = 0; i < cols; i++) { const u = i / (cols - 1), t = at(d.top, u), b = at(d.bot, u), w = at(d.w, u); for (let j = 0; j <= ring; j++) { const a = j / ring * Math.PI * 2, y = (t + b) / 2 - Math.cos(a) * (b - t) / 2; P.push(u - .5, (cy - y) * d.ar, Math.sin(a) * w * .46); U.push(u, y); } }
  for (let i = 0; i < cols - 1; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setIndex(I); g0.computeVertexNormals(); const nor = Array.from(g0.getAttribute('normal').array);
  for (const top of [true, false]) { const o = P.length / 3; for (let i = 0; i < cols; i++) { const u = i / (cols - 1), e = top ? at(d.top, u) : at(d.bot, u), far = top ? 0 : 1; for (const y of [e, far]) { P.push(u - .5, (cy - y) * d.ar, 0); U.push(u, y); nor.push(0, .3, .95); } } for (let i = 0; i < cols - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/** The ball drifts slowly and breathes in and out; every herring circles inside it. */
const ball = new THREE.Vector3(); const to = new THREE.Vector3(), old = new THREE.Vector3(), off = new THREE.Vector3();
function centre(c: MoveContext) { const m = c.world, t = c.time; return ball.set((m.min.x + m.max.x) / 2 + Math.sin(t * .043) * (m.max.x - m.min.x) * .13, (m.min.y + m.max.y) / 2 + .15 + Math.sin(t * .09) * .5, (m.min.z + m.max.z) / 2 + .6 + Math.sin(t * .057 + 1) * 1.1); }
function place(f: Fish, c: MoveContext) {
  const D = f.data, n = c.shoal.fish.length, S = f.len * Math.max(20, n) ** (1 / 3) * .96, a = D.a, tilt = D.v * Math.PI * .5, breathe = 1 + .10 * Math.sin(c.time * .5 + D.a * 2) + .07 * Math.sin(c.time * .23 + D.v * 3), R = S * D.r * breathe;
  to.copy(centre(c)); to.x += Math.cos(a) * Math.cos(tilt) * R * 1.35; to.z += Math.sin(a) * Math.cos(tilt) * R * .95; to.y += Math.sin(tilt) * R * .82 + Math.sin(c.time * .8 + D.a * 3) * S * .05;
  // the ball opens around an orca and closes behind it
  for (const s of c.shoals) if (s.s.cm > 250) for (const o of s.fish) { off.copy(to).sub(o.p); const d = off.length(), r = o.len * .22; if (d < r) to.addScaledVector(off, (r - d) / (d + .05) * .85); }
  to.y = Math.min(to.y, water.uSurfaceY.value - f.len * .35); return to;
}
registerSpecies({
  id: 'herring', name: 'Atlantic herring', latin: 'Clupea harengus', group: 'Schooling fish', cm: 30, water: 'salt', temp: [1, 18], diet: 'plankton', temper: 'calm', speed: 1.4, zone: [.2, .9], shape: 'side', school: 1.5, mood: 'dart', most: 480,
  async model() {
    const [geometry, map] = await Promise.all([slim('herring'), texture('fish/herring.webp')]);
    const material = patch(new THREE.MeshPhysicalMaterial({ map, roughness: .28, metalness: .25, side: THREE.DoubleSide, alphaTest: .35, envMapIntensity: 1.5 }), { key: 'slimfish', vertexHead: 'attribute vec4 aSwim; attribute vec3 aTint; varying vec3 vTint; varying float vFl;',
      vertex: 'vTint = aTint; vFl = fract(aSwim.x*.05); { float s = clamp(.5-transformed.x,0.,1.); transformed.z += aSwim.y*(.1+.9*s*s)*sin(4.2*s-aSwim.x); }', fragmentHead: 'varying vec3 vTint; varying float vFl;', color: 'diffuseColor.rgb *= vTint;',
      emissive: '{ float fl = pow(max(dot(normal, normalize((viewMatrix*vec4(uSunDir,0.)).xyz+vec3(0.,0.,1.1))),0.),14.); totalEmissiveRadiance += diffuseColor.rgb*(uShallow*.30 + uSunCol*fl*1.6); }' });
    return { geometry, material };
  },
  spawn(f, c) { const D = f.data, r = c.rnd; D.a = r() * 6.283; D.v = Math.asin(r() * 2 - 1) / (Math.PI / 2); D.r = (.10 + .90 * r()) ** .42; D.w = (.34 + r() * .10) * (1.25 - .35 * D.r); f.p.copy(place(f, c)); },
  move(f, c) {
    const dt = c.dt; if (dt <= 0) return true; f.data.a += f.data.w * dt * (f.scare > 0 || f.react > 0 ? 2.6 : 1); if (f.data.a > 6.283) f.data.a -= 6.283; old.copy(f.p); f.p.lerp(place(f, c), Math.min(1, dt * 3.2)); f.v.lerp(off.copy(f.p).sub(old).divideScalar(dt), Math.min(1, dt * 6));
    f.yaw = Math.atan2(-f.v.z, f.v.x); f.pitch = THREE.MathUtils.clamp(Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)), -.7, .7); f.phase += dt * (7 + f.v.length() * 3); return true;
  },
});
