import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { NOISE } from '../engine/index.ts';
import type { Moving } from './pet.ts';

const plain = (color: string, roughness = .7, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...o });
function tube(points: [number, number, number][], r: number, seg = 120, closed = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), seg, r, 10, closed); }
/** Short fur on any shape: thin leaning hairs that take their colour from `color`. */
function fur(rnd: () => number, parent: THREE.Object3D, g: THREE.BufferGeometry, n: number, len: number, flow: THREE.Vector3, color: (p: THREE.Vector3) => THREE.Color) {
  const range = (a: number, b: number) => a + (b - a) * rnd();
  const base = g.index ? g.toNonIndexed() : g, s = new MeshSurfaceSampler(new THREE.Mesh(base)); (s as unknown as { randomFunction: () => number }).randomFunction = rnd; s.build(); const h = new THREE.ConeGeometry(.055, 1, 3, 2, true).translate(0, .5, 0), hp = h.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); hp.setZ(i, hp.getZ(i) + y * y * .25); }
  const m = new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide }), x = new THREE.InstancedMesh(h, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { s.sample(p, d); d.addScaledVector(flow, .9).add(new THREE.Vector3(range(-.25, .25), range(-.25, .25), range(-.25, .25))).normalize(); const l = len * range(.6, 1.2); M.compose(p, q.setFromUnitVectors(up, d), new THREE.Vector3(len * .75, l, len * .75)); x.setMatrixAt(i, M); x.setColorAt(i, color(p).multiplyScalar(range(.75, 1.2))); }
  x.castShadow = x.receiveShadow = true; x.frustumCulled = false; parent.add(x); return x;
}
/** Adds noise-based wear to a dry material. `c` is the colour, `vOP` the place on the object. */
function worn<T extends THREE.MeshStandardMaterial>(m: T, key: string, glsl: string): T { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP; ${NOISE}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 c = diffuseColor.rgb; float rough = roughnessFactor; ${glsl} diffuseColor.rgb = c; roughnessFactor = rough; }`); }; m.customProgramCacheKey = () => 'pet-' + key; return m; }
function eyeMaterial() { return worn(plain('#c98a1c', .08, { clearcoat: 1, clearcoatRoughness: .02 }), 'cateye', 'vec3 q = normalize(vOP); float r = length(q.xy), a = atan(q.y,q.x); c = mix(vec3(.62,.62,.10), vec3(.80,.42,.05), smoothstep(.2,.75,r))*(.7+.5*n3(vec3(a*9.,r*5.,1.))); float slit = length(q.xy*vec2(3.0,1.0)); c = mix(vec3(.004), c, smoothstep(.50,.56,slit)); c = mix(c, vec3(.02,.012,.008), smoothstep(.78,.86,r)); if(q.z < 0.) c = vec3(.02);'); }

/** A tabby shaped from scratch, with hairs you can see one by one: its head and, if asked, two paws that hold on to an edge. */
export function tabby(rnd: () => number, paws = false): Moving {
  const ticks: ((t: number) => void)[] = [], goal = new THREE.Vector3(0, -.2, .4), clamp = THREE.MathUtils.clamp; let start = -9, clock = 0;
  const C = new THREE.Group();
  const dark = new THREE.Color('#3b2613'), mid = new THREE.Color('#8f7350'), pale = new THREE.Color('#f0dcc0'), t = new THREE.Color();
  const tabby = (p: THREE.Vector3) => { const m = Math.abs(p.x) < .75 && p.y > 1.2 ? Math.sin(p.x * 13 + 1.57) : Math.sin(p.y * 6 + Math.abs(p.x) * 4); t.copy(mid).lerp(dark, THREE.MathUtils.smoothstep(m, .15, .7) * .75); return t.lerp(pale, THREE.MathUtils.smoothstep(p.z - p.y * .9, .8, 1.7) * .85); };
  const head = new THREE.SphereGeometry(1, 48, 36), hp = head.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const muz = Math.exp(-((x / .5) ** 2 + ((y + .38) / .34) ** 2)) * Math.max(0, z), eye = Math.exp(-(((Math.abs(x) - .4) / .2) ** 2 + ((y - .06) / .17) ** 2)) * Math.max(0, z); hp.setXYZ(i, x * 2.15, y * 1.75 + .5, z * 1.75 + muz * .75 - eye * .28); } head.computeVertexNormals();
  const skin = plain('#7a4c24', .9), H = new THREE.Group(); H.rotation.x = .1; H.position.y = -.62; C.add(H); H.add(new THREE.Mesh(head, skin)); fur(rnd, H, head, 22000, .24, new THREE.Vector3(0, .25, -.9), tabby);
  for (const s of [-1, 1]) { // ears
    const ear = new THREE.ConeGeometry(.86, 1.75, 28, 10, true, Math.PI * .5 + .0, Math.PI).translate(0, .87, 0).scale(1, 1, .55), e = new THREE.Group(); e.position.set(s * 1.28, 1.62, -.25); e.scale.setScalar(1.2); e.rotation.set(-.12, s * .35 + Math.PI, -s * .30); const inner = new THREE.Mesh(ear, plain('#b98272', .8, { side: THREE.DoubleSide })); e.add(inner); H.add(e); fur(rnd, e, ear, 3200, .15, new THREE.Vector3(0, 1.4, 0), p => t.copy(mid).lerp(dark, .25 + p.y * .25)); inner.castShadow = true;
    // eyes: amber, with a slit and a wet shine
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.40, 32, 24), eyeMaterial()); eye.position.set(s * .84, .66, 1.43); H.add(eye); ticks.push(time => { eye.rotation.set(clamp(Math.atan2(-goal.y, Math.max(.15, goal.z)), -.25, .45) - H.rotation.x + .03 * Math.sin(time * .33), clamp(Math.atan2(goal.x, Math.max(.15, goal.z)) - H.rotation.y, -.45, .45) + .03 * Math.sin(time * 1.13), 0); });
    // lids
    const lid = new THREE.Mesh(new THREE.SphereGeometry(.455, 28, 14, 0, 6.283, 0, 1.12), plain('#4a2f18', .8)); lid.position.copy(eye.position); lid.position.z -= .03; lid.rotation.set(-.08, 0, s * -.22); H.add(lid); ticks.push(time => { const b = time - start < .5 ? time - start : (time + 2) % 5.7; lid.rotation.x = -.08 + (b < .22 ? Math.sin(b / .22 * Math.PI) * 1.25 : 0); });
    // whiskers
    for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(tube([[s * .5, -.16 - i * .06, 2.25], [s * 1.9, .05 - i * .13, 2.5], [s * 3.5, .10 - i * .30, 2.15]], .012, 16), plain('#ffffff', .4)); H.add(w); }
    if (!paws) continue; // paws on the rim
    const paw = new THREE.SphereGeometry(1, 30, 22), pp = paw.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), toe = z > 0 ? .10 * Math.cos(x * 9.5) * z : 0; pp.setXYZ(i, x * .74, y * .50 + toe * .5, z * (z > 0 ? .85 + toe : 2.0)); } paw.computeVertexNormals(); const F = new THREE.Group(); F.position.set(s * 2.45, .92, 2.05); F.scale.setScalar(.8); F.rotation.set(.18, s * .10, 0); F.add(new THREE.Mesh(paw, plain('#a97a4c', .9))); C.add(F); fur(rnd, F, paw, 4500, .15, new THREE.Vector3(0, .1, .9), p => t.copy(p.z > .1 ? pale : mid).lerp(dark, p.z < 0 && Math.sin(p.z * 9) > .3 ? .5 : 0)); if (s > 0) ticks.push(time => { const b = (time + 4) % 11; F.position.y = .92 + (b < 1.6 ? Math.sin(b / 1.6 * Math.PI) * .5 : 0); F.position.z = 2.05 + (b < 1.6 ? Math.sin(b / 1.6 * Math.PI) * .7 : 0); });
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14).scale(1.2, .75, .7), plain('#c0786c', .45)); nose.position.set(0, .05, 2.46); H.add(nose); ticks.push(time => { const fright = Math.max(0, 1 - (time - start) / 1.6); H.rotation.y = clamp(Math.atan2(goal.x, Math.max(.15, goal.z)) * .5, -.35, .35) + .05 * Math.sin(time * .47); H.position.y = -.62 + .16 * Math.sin(time * .6) - fright * .45; });
  C.scale.setScalar(.1 / 4.3); const whole = new THREE.Group(); whole.add(C); // 4.3 wide as it was modelled
  return { head: whole, move(time, look) { goal.lerp(look, 1 - Math.exp(-clamp(time - clock, 0, .1) * 5)); clock = time; for (const f of ticks) f(time); }, startle(time) { start = time; } };
}
