import { BODIES, MAKERS, type Shoal, registerSpecies } from '../engine/index.ts';
import { noise } from './shared/noise.ts';
import { blend, ss, tone } from './shared/tones.ts';
import { Alligator } from './freshwater.ts';

// ---------- Yacare caiman ----------
/** Smaller than an alligator, olive brown with dark bands down the flanks and tail, and dark blotches along the jaw. */
class Caiman extends Alligator {
  protected override look() { const L = super.look(), at = 'diffuseColor.rgb = c; } else if(part > 3.5)'; return { ...L, back: .14, color: L.color!.replace(at, `if(!gum){ float up = smoothstep(-.045,.0,q.y); float pale = smoothstep(.10,.30,vColor.r); c = mix(c*vec3(6.4,4.7,3.0) + vec3(.030,.020,.006), c*1.05, pale); float band = smoothstep(.15,.55, sin((.5-q.x)*46.+n3(q*vec3(8.,8.,8.)+vS.z*5.)*2.6))*smoothstep(.20,.26,.5-q.x); c = mix(c, vec3(.030,.026,.018), band*.80*up); float jaw = smoothstep(.36,.38,q.x)*smoothstep(.62,.72,n3(vec3(q.x*62.,q.y*30.,vS.z*9.)))*smoothstep(.004,-.006,q.y); c = mix(c, vec3(.04,.034,.022), jaw*.85); } ${at}`) }; }
}
MAKERS.yacare = Caiman as unknown as typeof Shoal;
registerSpecies({ id: 'yacare', name: 'Yacare caiman', latin: 'Caiman yacare', shape: 'body', group: 'Pond and river', cm: 200, water: 'fresh', temp: [20, 34], diet: 'meat', temper: 'predator', speed: .16, zone: [.85, 1], most: 4 });

// ---------- Giant otter ----------
const O = BODIES.otter, COCOA = tone('#4a2a1a'), DEEP = tone('#25140c'), CREAM = tone('#e6cfa2');
BODIES.giantotter = { ...O, rough: .55, mottle: .12, eye: [.040, .015, .024, .0042],
  sections: [[0, .004, -.010, .009], [.008, .014, -.017, .019], [.030, .028, -.025, .030], [.06, .035, -.031, .036], [.10, .035, -.034, .036], [.16, .038, -.041, .040], [.24, .046, -.052, .050], [.34, .050, -.057, .054], [.44, .048, -.053, .053], [.53, .040, -.042, .046], [.60, .027, -.026, .038], [.68, .018, -.016, .034], [.78, .012, -.010, .034], [.88, .008, -.007, .029], [.95, .005, -.004, .018], [1, .001, -.001, .004]],
  fins: [{ part: 1, pair: true, edge: [[.25, -.032, .034], [.258, -.058, .048], [.262, -.080, .054], [.262, -.094, .054]], chord: [.036, .034, .042, .020], thick: .34 }, { part: 2, pair: true, edge: [[-.055, -.024, .036], [-.090, -.040, .060], [-.130, -.050, .080], [-.170, -.054, .090]], chord: [.050, .054, .066, .030], thick: .16 }],
  paint: l => { const n = noise(l.p.x * 60, l.p.y * 80, l.p.z * 80); let c = blend(COCOA, DEEP, n * .6 + (l.part ? .3 : 0)); if (l.part) return c;
    const patchy = noise(l.p.x * 34 + 3, 2, l.p.z * 46); c = blend(c, CREAM, ss(.205, .165, l.s + (patchy - .5) * .05) * ss(.012, .026, l.s) * ss(-.28, -.58, l.v + (patchy - .5) * .7)); // the throat patch, different in every otter
    return blend(c, [.02, .012, .01], l.s < .008 ? .9 : 0); } };
registerSpecies({ id: 'giantotter', name: 'Giant otter', latin: 'Pteronura brasiliensis', shape: 'body', group: 'Seals and otters', cm: 165, water: 'fresh', temp: [20, 32], diet: 'meat', temper: 'predator', speed: .75, zone: [.3, .98], school: .65, wave: .9, mood: 'look', most: 8 });

registerSpecies({ id: 'dorado', name: 'Golden dorado', latin: 'Salminus brasiliensis', shape: 'side', group: 'Pond and river', cm: 80, water: 'fresh', temp: [17, 31], diet: 'meat', temper: 'predator', speed: .6, zone: [.2, .8], school: .3, wave: .5, mood: 'charge', most: 12 });
registerSpecies({ id: 'motoro', name: 'Ocellate river stingray', latin: 'Potamotrygon motoro', shape: 'plan', group: 'Rays and turtles', cm: 80, water: 'fresh', temp: [21, 32], diet: 'meat', temper: 'calm', speed: .22, zone: [.02, .22], belly: '#e8dfcb', mood: 'roll', most: 8 });
