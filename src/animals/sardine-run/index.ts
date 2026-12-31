import * as THREE from 'three';
import { BODIES, hex, registerSpecies, water } from '../../engine/index.ts';
import type { Plume } from './ball.ts';

registerSpecies({ id: 'baitball', name: 'Sardine bait ball', latin: 'Sardinops sagax', group: 'Schooling fish', cm: 600, water: 'salt', temp: [12, 24], diet: 'plankton', temper: 'calm', speed: .1, zone: [.3, .8], shape: 'side', mood: 'dart', most: 1 });
registerSpecies({ id: 'bronzewhaler', name: 'Bronze whaler shark', latin: 'Carcharhinus brachyurus', group: 'Sharks', cm: 250, water: 'salt', temp: [12, 24], diet: 'meat', temper: 'predator', speed: .5, zone: [.2, .8], shape: 'side', wave: .62, mood: 'look' });

// ---------- Cape gannet ----------
const WHITE = hex('#f4f3ee'), INK = hex('#0d0f12'), GOLD = hex('#e2b254'), mix = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;
type RGB = [number, number, number]; const blend = (a: RGB, b: RGB, k: number): RGB => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
BODIES.gannet = { mode: 2, rough: .7, mottle: .04, eye: [.135, .010, .024, .0055], beak: { len: .115, r: .0135, color: '#a9bccb' },
  sections: [[.10, .006, -.010, .008], [.115, .020, -.020, .018], [.15, .030, -.026, .026], [.20, .028, -.028, .025], [.27, .032, -.034, .030], [.34, .050, -.056, .050], [.42, .066, -.074, .068], [.52, .068, -.076, .070], [.63, .056, -.060, .058], [.74, .036, -.036, .040], [.84, .018, -.016, .026], [.93, .008, -.007, .018], [1, .001, -.001, .004]],
  // wings half folded and swept back, the way a gannet flies under water
  fins: [{ part: 1, pair: true, edge: [[.17, .030, .045], [.20, .055, .15], [.16, .070, .25], [.02, .062, .33], [-.16, .045, .37], [-.34, .030, .385]], chord: [.17, .18, .17, .135, .08, .008], thick: .07 }, { part: 2, pair: true, edge: [[-.30, -.040, .020], [-.36, -.050, .030], [-.41, -.052, .038]], chord: [.05, .06, .03], thick: .15 }],
  paint: l => { if (l.part === 2) return INK; if (l.part === 1) { const e = l.p.x; return blend(WHITE, INK, Math.max(ss(l.t, .52, .60), ss(.02 - e, .06, .10) * ss(l.t, .10, .2))); }
    let c = blend(GOLD, WHITE, ss(l.s, .19, .29)); c = blend(c, INK, Math.max(1 - ss(l.s, .108, .122), ss(l.s, .86, .89))); const throat = Math.abs(l.p.z) < .006 && l.v < 0 && l.s < .24 ? .9 : 0; return blend(c, INK, throat); } };
export const plumes = new WeakMap<object, Plume>();
/** away: seconds until the next dive. state 0 waiting in the air, 1 diving, 2 chasing, 3 rising, 4 resting at the surface. */
registerSpecies({ id: 'gannet', name: 'Cape gannet', latin: 'Morus capensis', group: 'Birds', cm: 90, water: 'salt', temp: [10, 26], diet: 'meat', temper: 'predator', speed: 1, zone: [.6, 1], shape: 'body', most: 12,
  spawn(f, c) { f.data.away = 1 + c.rnd() * 9; f.data.state = 0; f.p.y = 60; },
  move(f, c) {
    const d = f.data, Y = water.uSurfaceY.value, r = c.rnd, dt = c.dt, w = c.world, plume = plumes.get(w); f.phase += dt * 4;
    if (d.state === 0) { d.away -= dt; f.p.y = 60; if (d.away > 0) return true; d.away = 0; d.state = 1; d.dir = r() < .5 ? 1 : -1; const tx = mix(w.min.x, w.max.x, .28 + r() * .44), tz = -4 + r() * 6, a = .85 + r() * .5, s = 13 + r() * 4; f.yaw = (d.dir > 0 ? 0 : Math.PI) + (r() - .5) * .9; f.pitch = -a; f.p.set(tx - Math.cos(f.yaw) * 1.4, Y + 3.4, tz + Math.sin(f.yaw) * 1.4); d.s = s; d.deep = Y - 2.5 - r() * 5; d.hit = 0; }
    if (f.react > 0 && d.state === 4) { d.state = 0; d.away = 4 + r() * 6; c.shoal.onSplash?.(f.p, f.len); return true; }
    const go = (s: number) => { const cp = Math.cos(f.pitch); f.v.set(Math.cos(f.yaw) * cp, Math.sin(f.pitch), -Math.sin(f.yaw) * cp).multiplyScalar(s); f.p.addScaledVector(f.v, dt); };
    if (d.state === 1) { // hits the water like a dart and drags a column of air down with it
      if (f.p.y < Y) { if (!d.hit) { d.hit = 1; c.shoal.onSplash?.(f.p, 1.6); if (plume) for (let i = 0; i < 90; i++) plume.add(f.p.x + (r() - .5) * .5, Y - r() * .8, f.p.z + (r() - .5) * .5, .06, r, 2.4); } d.s += (1.6 - d.s) * Math.min(1, dt * 1.35); if (plume) for (let i = 0; i < 16; i++) { const b = f.len * (.2 + r() * .4), q = r(); plume.add(f.p.x - Math.cos(f.yaw) * Math.cos(f.pitch) * b - f.v.x * dt * q + (r() - .5) * .34, f.p.y - Math.sin(f.pitch) * b - f.v.y * dt * q, f.p.z + Math.sin(f.yaw) * Math.cos(f.pitch) * b - f.v.z * dt * q + (r() - .5) * .22, .05, r, .7); } }
      go(d.s); if (d.s < 3 || f.p.y < d.deep) { d.state = 2; d.t = 1.2 + r() * 2.2; } }
    else if (d.state === 2) { d.t -= dt; d.s += (2.6 - d.s) * dt * 2; f.pitch += ((r() < .5 ? .1 : -.1) - f.pitch) * dt * 1.8; f.yaw += Math.sin(c.time * 1.3 + f.len * 90) * dt * 1.2; f.phase += dt * 5; go(d.s); if (plume && r() < .5) plume.add(f.p.x, f.p.y, f.p.z, .018, r, .3); if (d.t < 0 || f.react > 0) d.state = 3; }
    else if (d.state === 3) { d.s += (3 - d.s) * dt; f.pitch += (1.0 - f.pitch) * dt * 1.6; go(d.s); if (plume && r() < .5) plume.add(f.p.x, f.p.y, f.p.z, .02, r, .3); if (f.p.y > Y - f.len * .12) { d.state = 4; d.t = 3 + r() * 6; } }
    else { d.t -= dt; f.pitch += (.05 - f.pitch) * dt * 3; f.phase -= dt * 3.4; f.p.y += (Y + f.len * .02 + Math.sin(c.time * 1.4 + f.len * 50) * .06 - f.p.y) * dt * 3; f.p.x += Math.cos(f.yaw) * dt * .25; if (d.t < 0) { d.state = 0; d.away = 3 + r() * 9; } }
    return true;
  } });
