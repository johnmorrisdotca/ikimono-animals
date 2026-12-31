import * as THREE from 'three';
import { BODIES, hex, registerSpecies } from '../engine/index.ts';

// The Galápagos penguin is the smallest of its family: a thin white line round the face and two dark bands on the chest.
const base = BODIES.humboldt, K = hex('#2b2927'), W = hex('#e9e6dc'), ss = THREE.MathUtils.smoothstep;
BODIES.galapenguin = { ...base, paint: l => { let c = base.paint(l); const mixTo = (t: typeof K, k: number) => { c = [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k]; };
  if (!l.part && l.s > .20 && l.v < .15) { mixTo(W, .8 * ss(l.s, .20, .22)); mixTo(K, Math.max(ss(l.s, .222, .232) * (1 - ss(l.s, .252, .262)), ss(l.s, .295, .305) * (1 - ss(l.s, .322, .332)), ss(l.v, -.42, -.36) * (1 - ss(l.v, -.20, -.14)) * ss(l.s, .30, .33) * (1 - ss(l.s, .74, .80)))); } if (!l.part && l.v > .05) mixTo(K, .35); return c; } };
registerSpecies({ id: 'galapenguin', name: 'Galápagos penguin', latin: 'Spheniscus mendiculus', group: 'Penguins', cm: 50, water: 'salt', temp: [14, 28], diet: 'meat', temper: 'calm', speed: 1, zone: [.35, .98], shape: 'body', school: .6, leap: .8, mood: 'look' });
