import * as THREE from 'three';
import { NOISE, SPECIES, patch, type Model } from '../engine/index.ts';

/**
 * The whale shark, sculpted: a wide flat head with the mouth right at the front, ridges along the flanks and a tall
 * tail. Its rows of spots between pale bars are drawn per pixel, so they stay crisp however near it comes.
 */
type V3 = [number, number, number];
const lerp = THREE.MathUtils.lerp, RIDGES = [.42, .80, 1.18];
/** From the nose: distance, half width, top, underside. */
const BODY = [[0, .050, .014, -.016], [.006, .063, .022, -.026], [.02, .072, .029, -.035], [.05, .078, .037, -.043], [.12, .083, .051, -.054], [.20, .084, .062, -.061], [.30, .080, .068, -.065], [.40, .072, .066, -.061], [.50, .060, .057, -.052], [.60, .046, .045, -.040], [.70, .032, .032, -.027], [.78, .023, .021, -.018], [.83, .020, .016, -.014], [.88, .010, .013, -.012]];
function sculpt() {
  const P: number[] = [], K: number[] = [], S: number[] = [], I: number[] = [];
  const sheet = (cols: number, rows: number, flip: boolean, part: number, f: (u: number, v: number) => [...V3, number, number]) => { const b = P.length / 3; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const [x, y, z, s, t] = f(i / (cols - 1), j / (rows - 1)); P.push(x, y, z); K.push(part); S.push(s, t); }
    for (let i = 0; i < cols - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = b + i * rows + j, c = a + rows; if (flip) I.push(a, a + 1, c, c, a + 1, c + 1); else I.push(a, c, a + 1, c, c + 1, a + 1); } };
  const row = (s: number, k: number) => { let i = 0; while (i < BODY.length - 2 && s > BODY[i + 1][0]) i++; const a = BODY[Math.max(0, i - 1)], b = BODY[i], c = BODY[i + 1], d = BODY[Math.min(BODY.length - 1, i + 2)], h = c[0] - b[0], t = Math.min(1, Math.max(0, (s - b[0]) / h)), m0 = i ? (c[k] - a[k]) / (c[0] - a[0]) * h : (c[k] - b[k]), m1 = (d[k] - b[k]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1; };
  const flank = (u: number, v: number): [...V3, number, number] => { // v runs round the body, from the back down one side and up the other
    const s = .88 * Math.pow(u, 1.35), th = v * Math.PI * 2, a = th > Math.PI ? Math.PI * 2 - th : th, side = th > Math.PI ? -1 : 1, W = row(s, 1), y0 = Math.cos(a), z0 = Math.sin(a), flat = lerp(.72, .92, Math.min(1, s * 4));
    let r = 1; for (const q of RIDGES) r += .035 * Math.exp(-(((a - q) / .055) ** 2)) * THREE.MathUtils.smoothstep(s, .10, .26) * (1 - THREE.MathUtils.smoothstep(s, .74, .86));
    const y = Math.sign(y0) * Math.pow(Math.abs(y0), flat) * (y0 > 0 ? row(s, 2) : -row(s, 3)) * r, z = side * Math.pow(z0, .90) * W * r; return [.5 - s, y, z, s, a]; };
  sheet(64, 57, false, 0, flank); sheet(2, 57, true, 0, (u, v) => { const [x, y, z, s, a] = flank(0, v); return [x + .002 * u, y * (1 - u), z * (1 - u), s, a]; });
  const fin = (edge: V3[], chord: number[], thick: number, across: V3, low: number) => { const at = (u: number): [V3, number] => { const q = u * (edge.length - 1), i = Math.min(edge.length - 2, Math.floor(q)), t = q - i, c = (k: (n: number) => number) => { const g = (n: number) => k(Math.max(0, Math.min(edge.length - 1, n))); return .5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * t + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * t * t + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * t * t * t); }; return [[0, 1, 2].map(k => c(n => edge[n][k])) as V3, c(n => chord[n])]; };
    for (const d of [1, -1]) sheet(15, 13, d < 0, low, (u, v) => { const [e, c] = at(u), x = 1 - Math.cos(v * Math.PI / 2), h = d * thick * c * 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4); return [e[0] - x * c, e[1] + across[1] * h, e[2] + across[2] * h, .5 - e[0] + x * c, d]; }); };
  for (const s of [1, -1]) {
    fin([[.285, -.030, .062], [.245, -.047, .112], [.185, -.066, .156], [.115, -.082, .182]].map(([x, y, z]) => [x, y, z * s] as V3), [.098, .082, .052, .006], .13, [0, .95, .35 * s], 1);
    fin([[-.115, -.036, .024], [-.142, -.050, .044], [-.165, -.058, .055]].map(([x, y, z]) => [x, y, z * s] as V3), [.040, .026, .004], .12, [0, .8, .6 * s], 1);
  }
  const Z: V3 = [0, 0, 1]; fin([[.018, .050, 0], [-.024, .090, 0], [-.066, .121, 0], [-.096, .136, 0]], [.105, .076, .040, .006], .13, Z, 2); fin([[-.200, .024, 0], [-.228, .046, 0], [-.250, .056, 0]], [.042, .026, .004], .12, Z, 2); fin([[-.215, -.020, 0], [-.240, -.040, 0], [-.260, -.049, 0]], [.038, .023, .004], .12, Z, 2);
  fin([[-.335, .004, 0], [-.374, .052, 0], [-.424, .114, 0], [-.482, .174, 0]], [.078, .060, .040, .005], .12, Z, 2); fin([[-.335, -.002, 0], [-.368, -.034, 0], [-.398, -.066, 0], [-.418, -.090, 0]], [.074, .050, .027, .005], .12, Z, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aSkin', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeVertexNormals();
  const n = g.getAttribute('normal'); for (let i = 0; i < 64; i++) { const a = i * 57, b = a + 56, v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; // no seam along the back
}
const HEAD = /* glsl */`attribute vec4 aSwim; attribute vec3 aTint; attribute float aPart; attribute vec2 aSkin; varying vec3 vOP, vTint; varying float vPart; varying vec2 vSkin;
float swayAt(float s){ return aSwim.y*1.25*((.05 + s*s)*sin(4.1*s - aSwim.x) + .05*sin(aSwim.x + .6)) + aSwim.z*(s-.35)*abs(s-.35); }`;
const NORMAL = '{ float s = .5 - position.x, sl = (swayAt(s+.01) - swayAt(s-.01))/.02; objectNormal = normalize(vec3(objectNormal.x + sl*objectNormal.z, objectNormal.y, objectNormal.z - sl*objectNormal.x)); }';
const VERT = 'vOP = position; vTint = aTint; vPart = aPart; vSkin = aSkin; transformed.z += swayAt(.5 - position.x);';
const COLOR = /* glsl */`
  float wrel = 0.; { float s = vSkin.x, a = vSkin.y, fin = step(.5, vPart), n = n3(vOP*60.), big = n3(vOP*17. + 4.), fine = n3(vOP*330.);
    vec3 skin = mix(vec3(.052,.075,.092), vec3(.085,.112,.128), big)*(.82 + .36*n), pale = vec3(.70,.74,.74);
    float wob = (big - .5)*.006, sw = s + wob - .1725, head = 1. - step(0., sw), step1 = mix(.0230, .0115, head), col = sw/step1, cf = fract(col) - .5, ci = floor(col);
    float rows = mix(6.4, 13., head), r = a*rows + .5*mod(ci, 2.), rf = fract(r) - .5, ri = floor(r), h = h31(vec3(ci, ri, 3.7 + sign(vOP.z))), k = h31(vec3(ri, ci, 8.1));
    vec2 off = (vec2(h, k) - .5)*.34, d = vec2((cf - off.x)*step1*1.0, (rf - off.y)/rows*mix(.075, .070, head)); float size = mix(.0043, .0021, head)*(.55 + .65*k), aa = max(fwidth(s), .0002);
    float spot = smoothstep(size + aa, size - aa*.6 - .0006, length(d))*step(.12, h);
    float bar = smoothstep(.0021 + aa, .0006, abs(abs(cf) - .5)*step1)*.26*(1. - head)*(.55 + .7*n)*smoothstep(.86,.78,s); // pale bars between the columns
    vec2 g = vOP.xy*70. + vOP.z*20., gi = floor(g), gf = fract(g) - .5; float gh = h31(vec3(gi, 2.2)); float fs = smoothstep(.27, .17, length(gf - (vec2(gh, h31(vec3(gi, 5.))) - .5)*.4))*step(.42, gh);
    vec3 back = skin; back = mix(back, pale*.62, max(bar, spot*.9)); vec3 fc = mix(skin*.92, pale*.74, fs*.85);
    float edge = a + (big - .5)*.22 + (n - .5)*.10 + .20*smoothstep(.0,.10,.10-s), low = smoothstep(1.78, 2.02, edge); vec3 c = mix(back, pale*(.92 + .10*n), low);
    c = mix(c, fc, fin); if(vPart > .5 && vPart < 1.5) c = mix(c, pale*.9, step(vSkin.y, 0.)*.92*smoothstep(-.02,.02, .5 - s + .5));
    float gill = 0.; for(int i = 0; i < 5; i++){ float x = .176 + float(i)*.0135 + (a-1.5)*.006; gill = max(gill, smoothstep(.0013+aa, .0002, abs(s - x))*smoothstep(.95,1.10,a)*smoothstep(1.98,1.80,a)); } gill *= 1.-fin;
    float mouth = (1.-fin)*smoothstep(.0052, .0030, abs(vOP.y + .0035 + .10*s))*smoothstep(.046, .036, s)*smoothstep(.079,.070,abs(vOP.z)); vec2 eq = vec2(s - .047, vOP.y - .001); float eye = (1.-fin)*smoothstep(.0044+aa, .0036, length(eq))*step(.05, abs(vOP.z)), ring = (1.-fin)*smoothstep(.0076+aa,.0058,length(eq))*step(.05, abs(vOP.z));
    c *= 1. - .82*gill; c = mix(c, vec3(.010,.013,.016), mouth*.93); c = mix(c, skin*.55, ring*.7); c = mix(c, vec3(.006,.007,.009), eye);
    wrel = fine*.0009 + n*.0022 - gill*.004; diffuseColor.rgb = c*vTint; }`;
export async function whaleshark(): Promise<Model> {
  const material = patch(new THREE.MeshPhysicalMaterial({ roughness: .62, side: THREE.DoubleSide, clearcoat: .08, clearcoatRoughness: .5, envMapIntensity: .55 }), { key: 'whaleshark', vertexHead: HEAD, normalVertex: NORMAL, vertex: VERT, fragmentHead: `varying vec3 vOP, vTint; varying float vPart; varying vec2 vSkin; ${NOISE}`, color: COLOR, normal: 'normal = bump(normal, -vViewPosition, wrel*2., 1.0);', emissive: 'totalEmissiveRadiance += diffuseColor.rgb*uShallow*.09;' });
  return { geometry: sculpt(), material, depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: 'whalesharkd', vertexHead: HEAD, vertex: VERT }) };
}
SPECIES.whaleshark.model = whaleshark;
