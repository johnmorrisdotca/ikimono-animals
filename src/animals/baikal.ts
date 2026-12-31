import * as THREE from 'three';
import { BODIES, hex, registerSpecies } from '../engine/index.ts';
import { noise } from './shared/noise.ts';

// ---------- The Baikal seal: the only seal that lives in fresh water alone ----------
const S = BODIES.seal, ss = THREE.MathUtils.smoothstep; type RGB = ReturnType<typeof hex>;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// small and very round, with a short muzzle and huge dark eyes for hunting in deep water
BODIES.nerpa = { ...S, rough: .34, mottle: .05, eye: [.046, .015, .030, .0098],
  sections: [[0, -.002, -.018, .009], [.010, .010, -.026, .022], [.032, .032, -.034, .036], [.07, .049, -.043, .050], [.115, .052, -.053, .056], [.18, .072, -.080, .080], [.28, .102, -.110, .114], [.40, .112, -.118, .124], [.53, .096, -.100, .108], [.66, .066, -.068, .076], [.78, .039, -.039, .045], [.87, .022, -.020, .026], [.92, .010, -.010, .018], [.95, .002, -.002, .006]],
  paint: l => { const back = hex('#454c4a'), belly = hex('#a3a497'); let c = mix(belly, back, ss(l.v, -.75, .25)); const n = noise(l.p.x * 60, l.p.y * 60, l.p.z * 60); c = mix(c, hex('#8d938c'), ss(n, .5, .85) * .3); if (l.part) return mix(c, hex('#2f3433'), .65);
    const ey = Math.hypot((l.s - .046) / .020, (l.p.y - .015) / .017); if (l.s < .08) c = mix(c, hex('#262b2b'), (1 - ss(ey, .7, 1.25)) * .6); if (l.s < .013) c = mix(c, hex('#1a1c1c'), .85); return c; } };
registerSpecies({ id: 'nerpa', name: 'Baikal seal', latin: 'Pusa sibirica', group: 'Seals and otters', cm: 135, water: 'fresh', temp: [0, 16], diet: 'meat', temper: 'predator', speed: .5, zone: [.1, .92], shape: 'body', school: .15, mood: 'look' });
registerSpecies({ id: 'omul', name: 'Baikal omul', latin: 'Coregonus migratorius', group: 'Pond and river', cm: 38, water: 'fresh', temp: [0, 15], diet: 'plankton', temper: 'calm', speed: .75, zone: [.2, .8], shape: 'side', school: .85, wave: .6, mood: 'dart' });
