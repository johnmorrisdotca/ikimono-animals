import type * as THREE from 'three';
import { BODIES, MAKERS, Shoal, hex, registerSpecies } from '../../engine/index.ts';

/** The giants: a megalodon, a long-necked plesiosaur and an ichthyosaur. Shapes use the sculptor in bodies.ts, markings are drawn per pixel. */
type V3 = [number, number, number]; const white: V3 = [1, 1, 1];
const blade = (edge: [number, number][], chord: number[], thick = .11) => ({ part: 3, edge: edge.map(([x, y]) => [x, y, 0] as V3), chord, thick });
const c3 = (h: string) => `vec3(${hex(h).map(v => v.toFixed(4)).join(',')})`;

BODIES.megalodon = { mode: 1, rough: .5, mottle: .10, eye: [.074, .020, .058, .0050], paint: () => white,
  sections: [[0, .010, -.010, .012], [.018, .028, -.022, .032], [.05, .054, -.046, .056], [.10, .080, -.068, .076], [.17, .104, -.094, .097], [.26, .121, -.117, .110], [.36, .123, -.124, .111], [.46, .111, -.114, .100], [.57, .088, -.091, .078], [.68, .062, -.063, .052], [.77, .040, -.038, .034], [.84, .026, -.023, .026], [.885, .020, -.017, .026], [.92, .015, -.012, .014], [.95, .004, -.004, .003]],
  fins: [{ part: 1, pair: true, edge: [[.245, -.062, .080], [.195, -.100, .135], [.125, -.140, .192], [.055, -.168, .235]], chord: [.130, .108, .066, .008], thick: .12 }, { part: 3, pair: true, edge: [[-.09, -.086, .030], [-.12, -.110, .050], [-.15, -.124, .060]], chord: [.064, .042, .006], thick: .12 },
    blade([[.13, .110], [.08, .160], [.03, .205], [.0, .228]], [.135, .094, .054, .010]), blade([[-.235, .036], [-.25, .060], [-.264, .074]], [.034, .022, .004]), blade([[-.262, -.028], [-.28, -.050], [-.294, -.064]], [.034, .022, .004]), blade([[-.385, .008], [-.43, .064], [-.476, .128], [-.515, .180]], [.085, .066, .046, .006]), blade([[-.385, -.006], [-.425, -.056], [-.46, -.108], [-.488, -.148]], [.08, .058, .036, .006])] };

BODIES.plesiosaur = { mode: 2, rough: .55, mottle: .14, eye: [.030, .008, .0135, .0032], paint: () => white,
  sections: [[0, .001, -.005, .004], [.010, .007, -.009, .009], [.026, .013, -.012, .014], [.045, .014, -.013, .0165], [.060, .011, -.012, .0135], [.085, .011, -.013, .012], [.15, .014, -.017, .0145], [.24, .019, -.023, .019], [.33, .026, -.031, .026], [.40, .037, -.044, .040], [.46, .056, -.064, .066], [.53, .073, -.082, .092], [.60, .078, -.086, .100], [.68, .069, -.074, .088], [.75, .049, -.052, .058], [.82, .030, -.032, .031], [.89, .017, -.018, .016], [.95, .008, -.009, .008], [1, .001, -.001, .002]],
  fins: [{ part: 1, pair: true, edge: [[.045, -.040, .066], [.030, -.055, .115], [-.005, -.066, .170], [-.055, -.072, .215], [-.090, -.074, .235]], chord: [.052, .064, .056, .038, .006], thick: .15 }, { part: 1, pair: true, edge: [[-.185, -.034, .056], [-.200, -.048, .098], [-.235, -.058, .145], [-.280, -.062, .180], [-.305, -.064, .195]], chord: [.048, .058, .050, .032, .006], thick: .15 }, blade([[-.40, .010], [-.435, .028], [-.465, .034]], [.075, .045, .006])] };

BODIES.ichthyosaur = { mode: 1, rough: .38, mottle: .08, eye: [.185, .018, .038, .0150], paint: () => white,
  sections: [[0, -.004, -.009, .003], [.03, .001, -.013, .007], [.08, .005, -.018, .010], [.12, .012, -.023, .016], [.155, .027, -.030, .028], [.19, .041, -.038, .038], [.23, .052, -.050, .048], [.30, .070, -.074, .066], [.39, .082, -.088, .078], [.49, .079, -.082, .074], [.60, .062, -.062, .056], [.71, .043, -.042, .036], [.80, .028, -.028, .022], [.88, .018, -.018, .013], [.94, .010, -.012, .007], [.97, .002, -.004, .002]],
  fins: [{ part: 1, pair: true, edge: [[.225, -.048, .046], [.200, -.080, .078], [.160, -.108, .106], [.120, -.124, .122]], chord: [.075, .078, .058, .010], thick: .13 }, { part: 1, pair: true, edge: [[-.125, -.044, .034], [-.145, -.064, .052], [-.170, -.080, .064]], chord: [.042, .036, .006], thick: .13 },
    blade([[.06, .074], [.02, .110], [-.02, .142], [-.045, .155]], [.115, .080, .044, .006]), blade([[-.385, .008], [-.420, .055], [-.462, .100], [-.495, .130]], [.080, .062, .042, .006]), blade([[-.390, -.008], [-.430, -.062], [-.475, -.112], [-.510, -.145]], [.085, .064, .042, .006])] };

const HEAD = `float pl(float d, float w){ return 1.-smoothstep(w*.45, w, abs(d)); }`;
/** A mouth from x0 (hinge) to x1 (tip) along y = a + b*q + c*q*q, with teeth. q runs 0 at the tip to 1 at the hinge. */
const mouth = (x0: number, x1: number, y: string, open: number, teeth: number, long: number) => `{ float q=(${x1.toFixed(4)}-p.x)/${(x1 - x0).toFixed(4)}; float in01=step(0.,q)*step(q,1.)*step(vPart,.5); float my=${y}; float d=p.y-my; float o=${open.toFixed(4)}*pow(sin(clamp(q*.96+.04,0.,1.)*3.1416),.6); float th=abs(fract(q*${teeth.toFixed(1)}+step(d,0.)*.5)-.5)*2.; float gum=${long.toFixed(4)}*(1.-q*.45);
  float in2=in01*(1.-smoothstep(o,o+.0008,abs(d))); c=mix(c, vec3(.07,.012,.014), in2); float tooth=in01*step(abs(d), o+gum*.25)*step(o-gum*(1.-th), abs(d)); c=mix(c, vec3(.88,.84,.70)*(.8+.3*nz), tooth*step(q,.94)); c*=1.-.35*in01*pl(abs(d)-o-gum*.35,.0022); }`;
/** p is the point on the skin, up how far it faces up, nz noise, col the result. */
const SKIN: Record<string, string> = {
  megalodon: `vec3 back=${c3('#4d4f4c')}, belly=${c3('#d9d5c8')}; float ed=-.030+.030*smoothstep(.34,.47,p.x)-.018*smoothstep(.1,-.2,p.x)+(nz-.5)*.034; float k=smoothstep(-.010,.012,p.y-ed); if(vPart>.5&&vPart<1.5) k=smoothstep(-.25,.25,up); else if(vPart>2.5) k=abs(p.z)>.018?smoothstep(-.3,.3,up):1.; float b2=smoothstep(.40,.72,n3(p*vec3(7.,11.,9.))*.6+nz*.4); vec3 c=mix(belly, back*(.66+.55*nz)*mix(1.,.72,b2), k);
    for(int i=0;i<5;i++){ float fi=float(i); c*=1.-.62*pl(p.x-(.292-fi*.0145)+.10*(p.y+.01)-.9*(p.y+.01)*(p.y+.01)*4.,.0034)*smoothstep(-.075,-.02,p.y)*smoothstep(.050,.020,p.y)*step(vPart,.5)*step(.05,abs(p.z)); }
    float scar=pl(p.y-.055+.35*(p.x-.05)+.004*sin(p.x*90.),.0022)*smoothstep(.0,.03,p.x)*smoothstep(.16,.10,p.x)*step(0.,p.z); c=mix(c,vec3(.62,.58,.54),scar*.7*step(vPart,.5)); c*=1.-.35*pl(fract(p.x*3.1+n3(p*5.)*.7)-.5,.02)*step(.6,n3(p*13.))*step(vPart,.5);
    ${mouth(.395, .487, '-.0165-.030*sin(clamp(q,0.,1.)*1.9)', .0098, 13, .0092)} c*=1.-.6*pl(length((p.xy-vec2(.478,.012))*vec2(1.,1.3)),.0036)*step(vPart,.5);`,
  plesiosaur: `vec3 back=${c3('#3f5348')}, belly=${c3('#c9bf9c')}, spot=${c3('#1f2b28')}; float k=smoothstep(-.42,.22,up+(nz-.5)*.7); if(vPart>.5) k=mix(.35,1.,smoothstep(-.2,.3,up)); vec3 c=mix(belly,back*(.65+.65*nz),k); float bands=smoothstep(.30,.72,.5+.5*sin(p.x*62.+n3(p*9.)*3.4))*smoothstep(-.35,.45,up); c=mix(c,spot*(.7+.6*nz),bands*.72*step(vPart,.5)); c=mix(c,spot,smoothstep(.62,.74,n3(p*34.)*.6+n3(p*80.)*.4)*.55*k);
    if(vPart>.5&&vPart<1.5) c*=.78+.3*smoothstep(.3,.7,.5+.5*sin(p.x*260.+p.z*40.)); ${mouth(.448, .4985, '-.0030-.0022*q+.0028*sin(q*4.)', .0011, 11, .0052)}`,
  ichthyosaur: `vec3 back=${c3('#26353f')}, belly=${c3('#d5cfc0')}; float ed=.004+(nz-.5)*.030+.006*sin(p.x*36.); float k=smoothstep(-.018,.020,p.y-ed); if(vPart>.5&&vPart<1.5) k=mix(.5,1.,smoothstep(-.25,.25,up)); else if(vPart>2.5) k=1.; vec3 c=mix(belly,back*(.72+.55*nz),k); c=mix(c,${c3('#8b8468')},pl(p.y-ed-.012,.018)*.45*step(vPart,.5));
    ${mouth(.335, .497, '-.0050-.0050*q+.0010*sin(q*17.)', .0012, 34, .0034)} { float e=length(p.xy-vec2(.315,.018)); c=mix(c,vec3(.06,.07,.075),smoothstep(.0245,.0200,e)*step(vPart,.5)*step(.02,abs(p.z))); }`,
};
/** Movements the shared body shader does not have. */
const POSE: Record<string, string> = {
  megalodon: `{ float s=smoothstep(.36,.50,position.x)*smoothstep(-.004,-.05,position.y+.02); transformed.y -= s*aSwim.w*.030; }`,
  // a slow S through the neck, the head turning into every bend
  plesiosaur: `{ float n=smoothstep(.05,.50,position.x), n2=n*n; transformed.y += .045*n2 - .050*sin(n*3.1416) + .030*n*sin(aSwim.x*.21) - aSwim.w*.12*n2; transformed.z += -aSwim.z*.55*n2 + .055*n2*sin(aSwim.x*.17+n*1.8) + aSwim.w*.05*n2*sin(uTime*7.); }`,
  ichthyosaur: '',
};
const RING = new Set(['ichthyosaur']);
class Giant extends Shoal {
  protected override async build() {
    const o = await super.build(), id = this.s.id, edit = (m: THREE.Material, key: string, f: (s: { vertexShader: string; fragmentShader: string }) => void) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); f(s); }; m.customProgramCacheKey = () => key; };
    const pose = (s: { vertexShader: string }) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `${POSE[id]}\n#include <project_vertex>`); };
    edit(o.m, 'preh-' + id, s => { pose(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = -objectNormal.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('void main() {', `${HEAD}\nvoid main() {`).replace('#include <alphatest_fragment>', `if(vPart < 3.5){ vec3 p = vOP; float up = vUp, nz = n3(p*26.)*.55+n3(p*75.)*.45; ${SKIN[id]} diffuseColor.rgb = c*vTint*(1.+(bh-.5)*.25); }${RING.has(id) ? ' else { float e = length(vOP.xy-vec2(.315,.018)); diffuseColor.rgb = mix(vec3(.006), vec3(.42,.30,.10)*(.7+.6*n3(vOP*400.)), smoothstep(.0062,.0074,e)); }' : ''}\n#include <alphatest_fragment>`); });
    if (o.depth) edit(o.depth, 'prehd-' + id, pose); return o;
  }
}
for (const id of ['megalodon', 'plesiosaur', 'ichthyosaur']) MAKERS[id] = Giant;
const G = 'Prehistoric sea';
registerSpecies({ id: 'megalodon', name: 'Megalodon', latin: 'Otodus megalodon', group: G, shape: 'body', cm: 1600, water: 'salt', temp: [12, 30], diet: 'meat', temper: 'predator', speed: .10, zone: [.45, .8], wave: .5, mood: 'charge', most: 2 });
registerSpecies({ id: 'plesiosaur', name: 'Elasmosaurus', latin: 'Elasmosaurus platyurus', group: G, shape: 'body', cm: 1050, water: 'salt', temp: [10, 28], diet: 'meat', temper: 'predator', speed: .12, zone: [.35, .85], mood: 'look', most: 4 });
registerSpecies({ id: 'ichthyosaur', name: 'Ophthalmosaurus', latin: 'Ophthalmosaurus icenicus', group: G, shape: 'body', cm: 470, water: 'salt', temp: [12, 30], diet: 'meat', temper: 'predator', speed: .42, zone: [.35, .9], school: .6, mood: 'dart', most: 12 });
