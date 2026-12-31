import * as THREE from 'three';
import { BODIES, type Fish, type MoveContext, type World, registerSpecies, water } from '../engine/index.ts';
import { star, urchin } from './rock-life/shapes.ts';
import { type Sits, move as creep, spawn as settle } from './rock-life/place.ts';
import { blend, ss, tone, wrap } from './shared/tones.ts';
import { noise } from './shared/noise.ts';

// ---------- Weddell seal ----------
// Rounder than a harbour seal, with a small head and short flippers; dark above, splashed with silver below.
const S = BODIES.seal, DARK = tone('#3b4148'), PALE = tone('#c3c8c6'), MID = tone('#6d747a');
BODIES.weddell = { ...S, mottle: .08, eye: [.040, .013, .0245, .0062], sections: [[0, .002, -.013, .008], [.012, .011, -.020, .018], [.035, .026, -.027, .029], [.07, .036, -.034, .037], [.11, .040, -.044, .044], [.17, .062, -.070, .070], [.26, .096, -.104, .110], [.38, .114, -.120, .130], [.50, .108, -.112, .122], [.62, .082, -.084, .094], [.74, .050, -.050, .058], [.84, .028, -.026, .032], [.90, .013, -.012, .021], [.95, .002, -.002, .006]],
  fins: [{ ...S.fins[0], edge: [[.225, -.066, .072], [.205, -.088, .092], [.178, -.104, .104], [.158, -.110, .108]] }, S.fins[1]],
  paint: l => { const n = noise(l.p.x * 24, l.p.y * 34, l.p.z * 34), m = noise(l.p.x * 60 + 5, l.p.y * 74, l.p.z * 74), f = noise(l.p.x * 9 + 3, l.p.y * 12, l.p.z * 12); if (l.part) return blend(DARK, MID, .3 * m);
    let c = blend(PALE, DARK, ss(-.62, .18, l.v + (f - .5) * .7)); c = blend(c, PALE, ss(.60, .72, n * .6 + m * .4) * ss(.62, -.15, l.v) * .85); c = blend(c, DARK, ss(.62, .74, 1 - n * .55 - m * .45) * ss(.1, -.6, l.v) * .7);
    c = blend(c, PALE, ss(.030, .004, l.s) * .35); const mouth = -.010 + .012 * ss(.004, .045, l.s); return l.s < .048 ? blend(c, [.02, .02, .022], (1 - ss(.0006, .0022, Math.abs(l.p.y - mouth))) * .85) : c; } };

export interface Hole { x: number; z: number; r: number; busy: Fish | null }
export const holes = new WeakMap<World, Hole>();
/** Every few minutes a Weddell seal must breathe: it swims to the hole in the ice, hangs upright in it, then drops away again. */
function breathe(f: Fish, c: MoveContext) {
  const h = holes.get(c.world), d = f.data, Y = water.uSurfaceY.value, dt = c.dt; if (!h) return false; if (d.air === undefined) d.air = 3 + c.shoal.fish.indexOf(f) * 16 + c.rnd() * 5; d.air -= dt;
  if (!d.up) { if (d.air < 0 && !h.busy) { h.busy = f; d.up = 1; d.t = 0; } else return false; }
  if (h.busy !== f) { d.up = 0; return false; }
  const ease = (to: number, k: number) => 1 - Math.exp(-k * dt * to), top = Y - f.len * .47;
  if (d.up === 1) { d.t += dt; const dx = h.x - f.p.x, dz = h.z - f.p.z, far = Math.hypot(dx, dz), near = ss(f.len * 1.5, f.len * .25, far), y = THREE.MathUtils.lerp(Y - f.len * 1.35, top, near), sp = f.len * (.10 + .26 * ss(0, f.len * 1.2, far)); // glide in below, then tip upright
    if (far > f.len * .3) f.yaw = wrap(f.yaw + THREE.MathUtils.clamp(wrap(Math.atan2(-dz, dx) - f.yaw), -1, 1) * dt * 1.4); f.bend += (0 - f.bend) * ease(1, 2); f.pitch += (THREE.MathUtils.lerp(THREE.MathUtils.clamp((y - f.p.y) / f.len * .8, -.5, .7), 1.38, near) - f.pitch) * ease(1, 1.3);
    const go = Math.min(1, sp / Math.max(far, .01) * dt); f.p.x += dx * go; f.p.z += dz * go; f.p.y += THREE.MathUtils.clamp(y - f.p.y, -1, 1) * dt * f.len * .28; f.v.set(dx, 0, dz).normalize().multiplyScalar(sp); f.phase += dt * 3.2; if (far < f.len * .08 && Math.abs(f.p.y - top) < f.len * .08 || d.t > 40) { d.up = 2; d.t = 9 + c.rnd() * 7; } return true; }
  if (d.up === 2) { d.t -= dt; f.pitch += (1.40 + .05 * Math.sin(c.time * .8) - f.pitch) * ease(1, 1); f.yaw += Math.sin(c.time * .31) * dt * .10; f.p.x += (h.x - f.p.x) * ease(1, 1); f.p.z += (h.z - f.p.z) * ease(1, 1); f.p.y += (top + f.len * .022 * Math.sin(c.time * 1.5) - f.p.y) * ease(1, 2); f.v.set(0, 0, 0); f.phase += dt * 1.1; if (d.t < 0 || f.react > 0) { d.up = 3; d.t = 0; f.react = 0; f.mood = ''; } return true; }
  d.t += dt; f.pitch += (-.75 - f.pitch) * ease(1, .9); f.p.y -= dt * f.len * .30 * Math.min(1, d.t); f.p.x += Math.cos(f.yaw) * Math.max(0, Math.cos(f.pitch) - .3) * dt * f.len * .3; f.p.z -= Math.sin(f.yaw) * Math.max(0, Math.cos(f.pitch) - .3) * dt * f.len * .3; f.phase += dt * 3; if (d.t > 3.6) { d.up = 0; d.air = 45 + c.rnd() * 40; h.busy = null; f.next = 0; f.v.set(Math.cos(f.yaw), -.4, -Math.sin(f.yaw)).multiplyScalar(f.cruise); } return true;
}
registerSpecies({ id: 'weddell', name: 'Weddell seal', latin: 'Leptonychotes weddellii', group: 'Seals and otters', cm: 290, water: 'salt', temp: [-2, 4], diet: 'meat', temper: 'calm', speed: .22, zone: [.12, .82], shape: 'body', wave: .5, mood: 'roll', most: 8, move: breathe });

// ---------- Life on the bottom ----------
/** Sea stars and urchins that sit on the ground here, as in rock-life. */
export const sitters = new Set<string>();
const FLAT: Sits = { up: 0, flat: true, creep: .006 }, SPINY: Sits = { up: .2, creep: .004, stride: 30 }, bottom = (id: string, sits: Sits) => { sitters.add(id); return { spawn: (f: Fish, c: MoveContext) => settle(f, c, sits), move: (f: Fish, c: MoveContext) => creep(f, c, sits) }; };
registerSpecies({ id: 'antarcticstar', name: 'Antarctic sea star', latin: 'Odontaster validus', group: 'On the rocks and sand', cm: 14, water: 'salt', temp: [-2, 4], diet: 'both', temper: 'calm', speed: .006, zone: [0, 0], shape: 'side', mood: 'tuck', most: 40, model: () => star('antarcticstar', { arms: 5, wide: .50, taper: .62, high: .085, dome: .03, flex: .8, look: 'bat' }), ...bottom('antarcticstar', FLAT) });
registerSpecies({ id: 'antarcticurchin', name: 'Antarctic sea urchin', latin: 'Sterechinus neumayeri', group: 'On the rocks and sand', cm: 9, water: 'salt', temp: [-2, 4], diet: 'both', temper: 'calm', speed: .004, zone: [0, 0], shape: 'side', mood: 'tuck', most: 30, model: () => urchin('antarcticurchin', { spines: 260, len: .22, test: .30, thick: .012, body: '#3a1a26', base: '#5a2434', tip: '#b87a86' }), ...bottom('antarcticurchin', SPINY) });
