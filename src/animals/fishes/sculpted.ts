import * as THREE from 'three';
import { BODIES, MAKERS, Shoal } from '../../engine/index.ts';

/**
 * Animals with no good free photograph, or whose shape a side view cannot tell: the great white, the hammerhead,
 * the sawfish and the ocean sunfish. Bodies use the sculptor in bodies.ts; markings that must stay crisp
 * (gill slits, teeth, the edge between back and belly) are drawn per pixel here.
 */
type V3 = [number, number, number];
const c3 = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const rgb = (h: string): V3 => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const white: V3 = [1, 1, 1];
/** Vertical blades: dorsal, anal and tail fins. */
const blade = (edge: [number, number][], chord: number[], thick = .11) => ({ part: 3, edge: edge.map(([x, y]) => [x, y, 0] as V3), chord, thick });

BODIES.greatwhite = { mode: 1, rough: .42, mottle: .05, eye: [.072, .014, .047, .0058], paint: () => white,
  sections: [[0, .006, -.005, .006], [.02, .018, -.013, .016], [.06, .040, -.032, .036], [.11, .061, -.051, .055], [.18, .083, -.076, .077], [.27, .097, -.095, .088], [.36, .100, -.101, .091], [.46, .092, -.094, .084], [.57, .074, -.076, .066], [.68, .052, -.052, .044], [.77, .033, -.031, .028], [.84, .022, -.019, .022], [.885, .017, -.014, .023], [.92, .013, -.010, .012], [.95, .004, -.004, .003]],
  fins: [{ part: 1, pair: true, edge: [[.245, -.052, .066], [.205, -.085, .112], [.145, -.118, .158], [.085, -.142, .190]], chord: [.105, .088, .054, .006], thick: .12 }, { part: 3, pair: true, edge: [[-.09, -.072, .025], [-.115, -.092, .040], [-.14, -.104, .048]], chord: [.055, .036, .006], thick: .12 },
    blade([[.14, .088], [.095, .135], [.05, .176], [.022, .196]], [.125, .086, .048, .008]), blade([[-.235, .050], [-.25, .062], [-.262, .069]], [.03, .02, .004]), blade([[-.265, -.042], [-.28, -.056], [-.292, -.063]], [.03, .02, .004]), blade([[-.385, .006], [-.425, .052], [-.468, .108], [-.505, .152]], [.075, .058, .040, .006]), blade([[-.385, -.004], [-.42, -.046], [-.45, -.090], [-.474, -.122]], [.07, .050, .031, .006])] };

BODIES.hammerhead = { mode: 1, rough: .42, mottle: .05, eye: [.075, .001, .02, .0001], paint: () => white,
  sections: [[.012, .004, -.006, .014], [.03, .011, -.013, .026], [.06, .018, -.021, .034], [.10, .032, -.031, .040], [.15, .049, -.045, .049], [.21, .066, -.061, .058], [.29, .078, -.074, .065], [.38, .081, -.077, .066], [.48, .074, -.070, .060], [.59, .058, -.056, .047], [.69, .040, -.038, .032], [.78, .025, -.023, .020], [.85, .017, -.014, .013], [.91, .011, -.009, .008], [.94, .003, -.003, .003]],
  fins: [{ part: 1, pair: true, edge: [[.265, -.042, .046], [.235, -.068, .080], [.19, -.092, .108], [.155, -.106, .124]], chord: [.080, .064, .040, .006], thick: .12 }, { part: 3, pair: true, edge: [[-.05, -.054, .02], [-.075, -.072, .034], [-.095, -.082, .042]], chord: [.055, .036, .006], thick: .12 },
    blade([[.20, .070], [.165, .118], [.125, .170], [.095, .208]], [.098, .074, .046, .008]), blade([[-.225, .038], [-.24, .052], [-.258, .058]], [.040, .024, .004]), blade([[-.21, -.036], [-.232, -.058], [-.25, -.068]], [.045, .030, .004]), blade([[-.37, .004], [-.415, .046], [-.468, .100], [-.515, .150]], [.080, .056, .040, .008]), blade([[-.37, -.004], [-.40, -.036], [-.425, -.064]], [.065, .040, .006])] };

BODIES.sawfish = { mode: 1, rough: .6, mottle: .14, eye: [.262, .017, .044, .0040], paint: () => white,
  sections: [[.205, .003, -.004, .020], [.225, .008, -.009, .034], [.26, .017, -.016, .056], [.31, .028, -.022, .076], [.37, .040, -.028, .086], [.44, .048, -.032, .082], [.52, .049, -.034, .068], [.61, .043, -.032, .052], [.70, .033, -.026, .038], [.79, .023, -.018, .026], [.87, .015, -.011, .017], [.93, .009, -.007, .010], [.96, .003, -.002, .003]],
  fins: [{ part: 1, pair: true, edge: [[.215, -.010, .058], [.165, -.016, .105], [.105, -.020, .145], [.06, -.022, .165]], chord: [.165, .125, .070, .008], thick: .10 }, { part: 3, pair: true, edge: [[-.035, -.016, .050], [-.07, -.022, .080], [-.095, -.026, .096]], chord: [.075, .048, .006], thick: .11 },
    blade([[-.02, .044], [-.055, .082], [-.092, .115], [-.115, .128]], [.085, .062, .034, .006]), blade([[-.235, .026], [-.265, .060], [-.297, .090], [-.318, .102]], [.080, .058, .030, .006]), blade([[-.37, .004], [-.415, .040], [-.46, .076], [-.50, .100]], [.085, .062, .042, .008]), blade([[-.375, -.003], [-.405, -.022], [-.44, -.034]], [.075, .050, .006])] };

BODIES.sunfish = { mode: 2, rough: .55, mottle: .10, eye: [.150, .032, .066, .0125], paint: () => white,
  sections: [[0, .012, -.018, .012], [.012, .048, -.054, .028], [.05, .112, -.116, .050], [.11, .170, -.172, .070], [.19, .216, -.220, .088], [.29, .246, -.250, .098], [.41, .268, -.272, .098], [.53, .262, -.266, .080], [.63, .240, -.244, .056], [.71, .214, -.218, .034], [.77, .190, -.194, .018], [.82, .160, -.162, .010], [.86, .118, -.120, .007], [.885, .064, -.064, .005], [.895, .012, -.012, .003]],
  fins: [{ part: 1, pair: true, edge: [[.165, -.022, .080], [.165, .020, .108], [.145, .058, .122], [.110, .078, .128]], chord: [.060, .090, .085, .025], thick: .06 },
    blade([[-.105, .225], [-.145, .315], [-.180, .400], [-.205, .470], [-.220, .505]], [.165, .118, .088, .055, .012], .10), blade([[-.105, -.228], [-.150, -.315], [-.190, -.395], [-.220, -.460], [-.236, -.494]], [.165, .118, .088, .055, .012], .10)] };

/** Adds plain geometry (vertex colours, no skinning) to a sculpted body. part 0 bends with the body; 4 keeps its own colour. */
function weld(geo: THREE.BufferGeometry, extra: { g: THREE.BufferGeometry; color: (p: THREE.Vector3) => V3; part?: number }[]) {
  const P = Array.from(geo.getAttribute('position').array), N = Array.from(geo.getAttribute('normal').array), C = Array.from(geo.getAttribute('color').array), F = Array.from(geo.getAttribute('aFin').array), I = Array.from(geo.index!.array), D: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i < N.length; i += 3) D.push(-N[i + 1]); // the sculptor's surface faces inwards
  for (const e of extra) { const b = P.length / 3, p = e.g.getAttribute('position'), n = e.g.getAttribute('normal'); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); P.push(v.x, v.y, v.z); N.push(n.getX(i), n.getY(i), n.getZ(i)); D.push(n.getY(i)); C.push(...e.color(v)); F.push(e.part ?? 0, 0, 0, 0); } if (e.g.index) for (const i of e.g.index.array) I.push(i + b); else for (let i = 0; i < p.count; i++) I.push(i + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aUp', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); return g;
}
/** The wide, flat head of a scalloped hammerhead: notched front edge, eyes at the tips. */
function hammer() {
  const n = 72, m = 28, P: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) { const u = Math.sin((i / n - .5) * Math.PI), a = Math.abs(u), z = u * .142;
    const front = .500 - .044 * a ** 2.2 - .0065 * Math.exp(-((u / .07) ** 2)) - .0045 * Math.exp(-(((a - .42) / .07) ** 2)), back = .405 - .010 * a + .020 * Math.exp(-(((a - .30) / .2) ** 2)) + .012 * a ** 6, round = Math.sqrt(Math.max(0, 1 - a ** 9)), mid = (front + back) / 2, half = (front - back) / 2 * (.30 + .70 * round), T = (.0165 - .006 * a + .0045 * Math.exp(-(((a - .95) / .10) ** 2))) * (i === 0 || i === n ? 0 : Math.min(1, round * 1.15));
    for (let j = 0; j <= m; j++) { const t = j / m * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); P.push(mid + half * x, -.001 + T * y * (1 - .30 * x) * (.75 + .25 * Math.abs(y)), z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const ball = (x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).translate(x, y, z);
/** The saw: a flat blade with teeth down both sides. */
function saw() {
  const L = .245, x0 = .275, blade = new THREE.BoxGeometry(L, .010, 1, 40, 2, 8), p = blade.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) / L + .5, w = .024 * (1 - .42 * t) * (t > .97 ? .75 : 1), q = p.getZ(i) * 2; p.setXYZ(i, x0 + t * L, p.getY(i) * (1 - .45 * t) * (1 - .55 * q * q), q * w); } blade.computeVertexNormals();
  const teeth: THREE.BufferGeometry[] = []; for (let k = 0; k < 21; k++) for (const s of [1, -1]) { const t = .10 + k / 20 * .87, w = .024 * (1 - .42 * t), l = .0135 * (.75 + .35 * t); teeth.push(new THREE.ConeGeometry(.0026, l, 6).scale(1.25, 1, .6).rotateX(s * Math.PI / 2).rotateY(s * -.10).translate(x0 + t * L, 0, s * (w + l * .42))); }
  return { blade, teeth };
}

const HEAD = `float line(float d, float w){ return 1.-smoothstep(w*.45, w, abs(d)); }
float gills(vec3 p, float x0, float gap, float len, float y0, float slant){ float g=0.; for(int i=0;i<5;i++){ float fi=float(i); float d=p.x-(x0-fi*gap)-slant*(p.y-y0)-1.4*(p.y-y0)*(p.y-y0)/len*.25; g=max(g, line(d,.0023)*(.65+.35*smoothstep(-len,len*.4,p.y-y0))*smoothstep(len, len*.8, abs(p.y-y0)*(1.+fi*.05))); } return g; }`;
const shade = (back: string, belly: string) => `vec3 back=${c3(back)}, belly=${c3(belly)}; float nz=n3(p*24.)*.6+n3(p*70.)*.4;`;
/** Per-pixel markings. p is the point on the animal, up is how far the skin faces up. */
const SKIN: Record<string, string> = {
  greatwhite: `${shade('#4e585e', '#e9ebe6')} float ed = -.018 + .020*smoothstep(.36,.46,p.x) - .022*smoothstep(.1,-.2,p.x) + (nz-.5)*.018 + .003*sin(p.x*41.+nz*5.);
    float k = smoothstep(-.0035,.0035,p.y-ed); if(vPart>.5 && vPart<1.5) k = smoothstep(-.25,.25,up); else if(vPart>2.5) k = abs(p.z) > .015 ? smoothstep(-.3,.3,up) : 1.; vec3 c = mix(belly, back*(.80+.45*nz), k);
    if(vPart>.5 && vPart<1.5) c = mix(c, vec3(.03), (1.-k)*smoothstep(.150,.168,abs(p.z))); c *= 1.-.62*gills(p,.292,.0125,.040,-.012,-.06)*step(vPart,.5)*step(.04,abs(p.z));
    { float q=(.462-p.x)/.072; float my=-.0195-.0145*sin(clamp(q,0.,1.)*2.2); float in01=step(0.,q)*step(q,1.); float d=p.y-my; float open=.0062*sin(clamp(q,0.,1.)*3.1416); float th=abs(fract(q*13.)-.5)*2.; float m=in01*(1.-smoothstep(open,open+.0009,abs(d)))*step(vPart,.5); vec3 mc=mix(vec3(.10,.018,.018), vec3(.92,.91,.86), step(th*.0062, abs(d)-open*.12)*step(.12,q)*.96); c=mix(c,mc,m); c*=1.-.35*in01*line(abs(d)-open-.0016,.0016)*step(vPart,.5); }
    c *= 1.-.55*line(length((p.xy-vec2(.482,.007))*vec2(1.,1.3)),.0032)*step(vPart,.5); col=c;`,
  hammerhead: `${shade('#6a6a5e', '#eceae0')} float ed=-.012+(nz-.5)*.022; float k=smoothstep(-.014,.018,p.y-ed); if(p.x>.38) k=smoothstep(-.75,-.15,up+(nz-.5)*.2); if(vPart>.5&&vPart<1.5) k=smoothstep(-.3,.3,up); else if(vPart>2.5) k=abs(p.z)>.012?smoothstep(-.3,.3,up):1.; vec3 c=mix(belly,back*(.80+.42*nz),k);
    if(vPart>.5&&vPart<1.5) c=mix(c,vec3(.035),(1.-k)*smoothstep(.108,.120,abs(p.z))); if(vPart>2.5) c*=1.-.45*smoothstep(.13,.21,abs(p.y)); c*=1.-.6*gills(p,.315,.0115,.028,-.006,-.05)*step(vPart,.5)*step(.03,abs(p.z));
    { float q=length((vec2(p.x-.408,p.z))/vec2(.022,.034)); if(up<-.2&&p.x>.40) c=mix(c,vec3(.10,.03,.03),line(q-1.,.16)); } col=c;`,
  sawfish: `${shade('#77694c', '#e6e0cf')} float k=smoothstep(-.35,.10,up+(nz-.5)*.3); if(vPart>2.5&&abs(p.z)<.03) k=1.; vec3 c=mix(belly,back*(.66+.70*nz),k); c*=1.-.6*line(length((p.xz-vec2(.205,sign(p.z)*.040))/vec2(1.5,1.)),.0052)*step(.2,up)*step(vPart,.5); if(p.x>.285) c=mix(c,${c3('#8a7a58')}*(.75+.5*nz),.7); col=c;`,
  sunfish: `vec3 a=${c3('#8b949a')}, b=${c3('#e2e5e2')}, d=${c3('#3f4950')}; float n1=n3(p*vec3(9.,9.,5.)+3.), n2=n3(p*26.), n3b=n3(p*vec3(70.,70.,30.)); float mot=smoothstep(.42,.70,n1*.55+n2*.30+n3b*.15); vec3 c=mix(a,b,mot*.75); c=mix(c,d,smoothstep(.10,.24,p.y+.10*(n1-.5))*.62); c=mix(c,b,smoothstep(-.02,-.20,p.y+.08*(n2-.5))*.55); c*=.84+.32*n3b;
    if(vPart>.5&&vPart<1.5) c=a*.72*(.9+.25*sin(atan(p.y+.03,p.x-.2)*46.)); if(vPart>2.5) c=mix(c,d*(.8+.4*n2),smoothstep(.24,.34,abs(p.y))*.85); float cl=smoothstep(-.235,-.265,p.x-.012*sin(p.y*46.)); c=mix(c,d*.9*(.85+.3*sin(p.y*150.)*.5+.3*n2),cl*.7*step(vPart,.5)); c*=1.-.35*line(p.x+.250-.012*sin(p.y*46.),.006)*step(vPart,.5);
    { float q=length((p.xy-vec2(.494,-.003))/vec2(.016,.0085)); c=mix(c,vec3(.05,.03,.03),smoothstep(1.,.8,q)*step(vPart,.5)); c=mix(c,vec3(.75,.74,.68),line(q-1.2,.22)*.8*step(vPart,.5)); c*=1.-.75*line(length((p.xy-vec2(.215,.006))/vec2(.7,1.4)),.016)*step(vPart,.5); float e=length(p.xy-vec2(.350,.032)); c=mix(c,vec3(.82,.84,.80),line(e-.0170,.0042)*.55*step(vPart,.5)); } col=c;`,
};
class Sculpted extends Shoal {
  protected async build() {
    const o = await super.build(), id = this.s.id; let geo = o.geo;
    if (id === 'hammerhead') geo = weld(geo, [{ g: hammer(), color: () => white }, ...[1, -1].map(s => ({ g: ball(.446, .0005, s * .1405, .0060, 1.15, 1, .75), color: () => rgb('#0b0b0c'), part: 4 })), ...[1, -1].map(s => ({ g: ball(.446, .0005, s * .1395, .0074, 1.2, 1, .6), color: () => rgb('#b9b6a4'), part: 4 }))]);
    if (id === 'sawfish') { const s = saw(); geo = weld(geo, [{ g: s.blade, color: () => white }, ...s.teeth.map(g => ({ g, color: () => rgb('#ece4cc'), part: 4 }))]); }
    if (geo === o.geo) geo = weld(geo, []); o.geo.dispose();
    after(o.m, 'sculpt-' + id, s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = aUp;').replace('#include <common>', '#include <common>\nattribute float aUp; varying float vUp;');
      if (id === 'sunfish') s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${SCULL}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <map_fragment>', '#include <map_fragment>\n').replace('void main() {', `${HEAD}\nvoid main() {`).replace('#include <alphatest_fragment>', `if(vPart < 3.5){ vec3 p = vOP, col = vec3(1.); float up = vUp; ${SKIN[id]} diffuseColor.rgb = col*vTint*(1.+(bh-.5)*.12); }\n#include <alphatest_fragment>`); });
    if (id === 'sunfish') after(o.depth!, 'sculptd-sunfish', s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${SCULL}`); });
    return { ...o, geo };
  }
}
/** A sunfish rows with its two tall fins, both to the same side. */
const SCULL = `{ float r = max(abs(position.y)-.20, 0.); transformed.z += r*(.55+aSwim.y*3.)*sin(aSwim.x*.55 - r*3.2); }`;
/** Runs after the shader edits a material already has. */
export function after(m: THREE.Material, key: string, f: (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) => void) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); f(s); }; m.customProgramCacheKey = () => key; }
for (const id of ['greatwhite', 'hammerhead', 'sawfish', 'sunfish'] as const) MAKERS[id] = Sculpted;
