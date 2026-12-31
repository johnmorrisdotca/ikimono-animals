import * as THREE from "three";
import { NOISE, SPECIES, patch, type Model } from "../engine/index.ts";

/**
 * The reef manta, sculpted, so that it can be seen from below as it is through a tall window: a pale belly with five
 * gill slits on each side, an open mouth between two rolled head fins, and wings that beat from the shoulder.
 * Shape and markings follow photographs of Mobula alfredi. Drawn for a wing span of 1, then scaled.
 */
const SPAN = 1.333;
const lerp = THREE.MathUtils.lerp;
type Curve = [number, number][];
const curve = (c: Curve, x: number) => {
  // smooth through the points
  const n = c.length - 1;
  if (x <= c[0][0]) return c[0][1];
  if (x >= c[n][0]) return c[n][1];
  let i = 0;
  while (x > c[i + 1][0]) i++;
  const s = (k: number) =>
    k <= 0 || k >= n
      ? (c[Math.min(n, Math.max(1, k))][1] - c[Math.min(n, Math.max(1, k)) - 1][1]) /
        (c[Math.min(n, Math.max(1, k))][0] - c[Math.min(n, Math.max(1, k)) - 1][0])
      : (c[k + 1][1] - c[k - 1][1]) / (c[k + 1][0] - c[k - 1][0]);
  const d = c[i + 1][0] - c[i][0];
  const t = (x - c[i][0]) / d;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * c[i][1] + (t3 - 2 * t2 + t) * d * s(i) + (3 * t2 - 2 * t3) * c[i + 1][1] + (t3 - t2) * d * s(i + 1);
};
const FRONT: Curve = [
  [0, 0.176],
  [0.05, 0.18],
  [0.085, 0.186],
  [0.105, 0.168],
  [0.14, 0.146],
  [0.2, 0.132],
  [0.28, 0.103],
  [0.36, 0.052],
  [0.43, -0.012],
  [0.48, -0.07],
  [0.5, -0.108],
];
const BACK: Curve = [
  [0, -0.232],
  [0.02, -0.228],
  [0.05, -0.206],
  [0.1, -0.168],
  [0.18, -0.122],
  [0.27, -0.09],
  [0.36, -0.08],
  [0.43, -0.088],
  [0.48, -0.106],
  [0.5, -0.116],
];
const TOP: Curve = [
  [0, 0.05],
  [0.05, 0.047],
  [0.1, 0.037],
  [0.16, 0.022],
  [0.24, 0.012],
  [0.34, 0.0065],
  [0.44, 0.003],
  [0.5, 0.0008],
];
const BELLY: Curve = [
  [0, 0.04],
  [0.05, 0.039],
  [0.09, 0.033],
  [0.14, 0.018],
  [0.22, 0.009],
  [0.34, 0.005],
  [0.44, 0.0025],
  [0.5, 0.0008],
];

function sculpt() {
  const P: number[] = [];
  const K: number[] = [];
  const I: number[] = [];
  const sheet = (cols: number, rows: number, flip: boolean, f: (i: number, j: number) => [number, number, number, number]) => {
    const b = P.length / 3;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const [x, y, z, k] = f(i / (cols - 1), j / (rows - 1));
        P.push(x, y, z);
        K.push(k);
      }
    for (let i = 0; i < cols - 1; i++)
      for (let j = 0; j < rows - 1; j++) {
        const a = b + i * rows + j;
        const c = a + rows;
        flip ? I.push(a, c, a + 1, c, c + 1, a + 1) : I.push(a, a + 1, c, c, a + 1, c + 1);
      }
  };
  const lip = (z: number) => THREE.MathUtils.smoothstep(0.088 - Math.abs(z), 0, 0.022); // the mouth is open between the head fins
  const wing =
    (top: boolean) =>
    (u: number, v: number): [number, number, number, number] => {
      const e = u * 2 - 1;
      const z = Math.sign(e) * 0.5 * Math.abs(e) ** 1.12;
      const a = Math.abs(z);
      const c = 1 - Math.cos((v * Math.PI) / 2);
      const x = lerp(curve(FRONT, a), curve(BACK, a), c);
      const h = curve(top ? TOP : BELLY, a);
      const body = Math.max(0, Math.sin(Math.PI * c ** 0.62)) ** 0.72;
      const m = lip(z);
      const gape = m * Math.max(0, 1 - c * 4.2) ** 2;
      return [x + (top ? 0 : -0.012 * m * (1 - c)), (top ? 1 : -1) * (h * body + gape * (top ? 0.012 : 0.024)), z, top ? 0 : 1];
    };
  sheet(85, 25, false, wing(true));
  sheet(85, 25, true, wing(false));
  for (const top of [true, false])
    sheet(25, 6, top, (u, v) => {
      const z = (u - 0.5) * 0.172;
      const [x, y] = wing(top)((Math.sign(z) * (Math.abs(z) / 0.5) ** (1 / 1.12) + 1) / 2, 0);
      return [x - v * 0.085, y + (top ? 1 : -1) * (Math.sin(v * Math.PI * 0.5) * 0.014 * lip(z)), z * (1 - v * 0.12), 2];
    }); // the inside of the mouth
  for (const s of [1, -1])
    sheet(15, 13, s < 0, (u, v) => {
      // a head fin: a paddle rolled into a horn, pointing ahead, down and slightly inwards
      const w = v * Math.PI * 2;
      const r = Math.sin(Math.PI * Math.min(1, 0.28 + u * 0.72)) ** 0.55 * lerp(1, 0.62, u);
      const x = 0.14 + u * 0.15;
      return [
        x,
        0.004 - 0.034 * u * u - 0.006 * u + Math.sin(w) * 0.0235 * r,
        s * (0.094 + 0.012 * Math.sin(u * 2.6) - 0.02 * u * u + Math.cos(w) * 0.0085 * r),
        3,
      ];
    });
  sheet(22, 7, false, (u, v) => {
    const w = v * Math.PI * 2;
    const r = lerp(0.0052, 0.0009, u ** 0.6);
    return [-0.222 - u * 0.4, 0.004 + Math.sin(w) * r, Math.cos(w) * r, 4];
  });
  for (const s of [1, -1])
    sheet(9, 5, s < 0, (u, v) => {
      const c = 0.034 * Math.sqrt(1 - u * u * 0.96);
      return [-0.186 - u * 0.022 - v * c, 0.012 + u * 0.02, s * 0.0022 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (1 - u), 0];
    }); // the small fin on its back
  for (const s of [1, -1]) sheet(7, 5, s < 0, (u, v) => [-0.196 - u * 0.055, -0.006, s * (0.012 + v * 0.03 * (1 - u * 0.55)), 1]); // pelvic fins
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      P.map((x) => x * SPAN),
      3,
    ),
  );
  g.setAttribute("aPart", new THREE.Float32BufferAttribute(K, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

const HEAD = /* glsl */ `attribute vec4 aSwim; attribute vec3 aTint; attribute float aPart; varying vec3 vOP, vTint; varying float vPart;
vec3 mbeat(vec3 p){ float r = abs(p.z)/.6665, w = pow(r, 1.75), ph = aSwim.x*.5, lag = r*1.25 - p.x*1.7;
  float up = w*(.055 + .225*sin(ph - lag) + .045*sin(2.*(ph - lag) + .6)); vec3 q = p; q.y += up; q.z -= sign(p.z)*up*up*.75/max(.35, r); q.x -= w*.055*cos(ph - lag);
  q.y += .012*sin(ph + 1.9)*(1. - r); if(aPart > 3.5){ float t = max(-.29 - p.x, 0.); q.y += t*t*.10*sin(ph*.8 - t*3.) - t*t*.05; q.z += t*t*(.22*sin(aSwim.x*.31 + aTint.x*40.)) - aSwim.z*t*1.1; }
  float s = max(.05 - p.x, 0.); q.z += aSwim.z*.35*s*s; return q; }`;
const NORMAL = /* glsl */ `{ float e = .012; vec3 a = abs(objectNormal.y) > .8 ? vec3(1.,0.,0.) : vec3(0.,1.,0.), t = normalize(cross(objectNormal, a)), b = cross(objectNormal, t), o = mbeat(position); objectNormal = normalize(cross(mbeat(position + t*e) - o, mbeat(position + b*e) - o)); }`;
const VERT = "vOP = position/1.333; vTint = aTint; vPart = aPart; transformed = mbeat(position);";
const COLOR = /* glsl */ `
  vec3 mq = vOP; float mz = abs(mq.z), mn = n3(mq*34. + vTint.x*90.), mf = n3(mq*210.), mslit = 0., mfold = 0.;
  { float back = smoothstep(.55, .45, vPart), id = vTint.x*173.;
    // the back: slate, almost black, with a pale mark over each shoulder
    float sh = smoothstep(.030, .0, abs(mq.x - .085 - (mz - .10)*.55 + (mn-.5)*.030))*smoothstep(.035,.075,mz)*smoothstep(.215,.13,mz); vec3 dark = vec3(.030,.036,.045)*(.75 + .6*mn) + vec3(.012)*mf; dark = mix(dark, vec3(.34,.37,.39), sh*.62);
    // the belly: white, smoky towards the back edge and the wing tips
    vec3 pale = vec3(.86,.87,.86)*(.93 + .10*mn); float edge = smoothstep(.10, .0, mq.x + .232 - mz*.42 - .015*mn)*smoothstep(.05,.16,mz), tip = smoothstep(.31, .47, mz + (mn-.5)*.05);
    pale = mix(pale, vec3(.17,.19,.215), clamp(edge*.72 + tip*.55, 0., .86));
    for(int i = 0; i < 5; i++){ float f = float(i), x = .098 - f*.0275 - pow(abs(mz - .064)*13., 2.)*.0085 - (mz-.064)*.10, d = mq.x - x, a = smoothstep(.026, .036, mz - f*.0015)*smoothstep(.108 - f*.005, .097 - f*.005, mz);
      mslit = max(mslit, a*(.62*smoothstep(-.0135, -.001, d) + .38*smoothstep(-.0045, -.0012, d))*smoothstep(.0014, -.0006, d)); mfold += a*smoothstep(-.024, -.002, d)*smoothstep(.0045, -.001, d); }
    pale *= mix(.60, 1.06, smoothstep(-.20, .13, mq.x + mz*.30))*(1. - .22*smoothstep(.10,.0,mz)*smoothstep(.02,-.16,mq.x)); // lighter ahead, where the thin wings let the sun through
    pale *= 1. - .87*mslit; vec2 cell = mq.xz*vec2(46.,46.) + id; float sp = 0.; for(int a = -1; a <= 1; a++) for(int b = -1; b <= 1; b++){ vec2 c = floor(cell) + vec2(a,b); float h = n3(vec3(c*7.31, 1.7)), k = n3(vec3(c*5.17, 9.2)); vec2 o = c + .5 + .6*(vec2(h,k) - .5); sp = max(sp, step(.63, h)*smoothstep(.10 + .32*k, .02 + .26*k, length((cell - o)*vec2(.8,1.15)))); }
    pale = mix(pale, vec3(.055,.06,.07), sp*smoothstep(.05,-.02,mq.x)*smoothstep(-.20,-.14,mq.x)*smoothstep(.17,.09,mz)*.88);
    float inside = step(1.5, vPart)*step(vPart, 2.5), horn = step(2.5, vPart)*step(vPart, 3.5), tail = step(3.5, vPart);
    vec3 c = mix(pale, dark, back); c = mix(c, vec3(.035,.04,.045)*(1. + .8*mn), inside); c = mix(c, mix(dark*1.2, pale*.85, smoothstep(.004, -.010, mq.y + (mn - .5)*.012)), horn); c = mix(c, vec3(.028,.032,.04), tail);
    diffuseColor.rgb = c; }`;

async function manta(): Promise<Model> {
  const material = patch(
    new THREE.MeshPhysicalMaterial({
      roughness: 0.56,
      side: THREE.DoubleSide,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.6,
    }),
    {
      key: "manta",
      vertexHead: HEAD,
      normalVertex: NORMAL,
      vertex: VERT,
      fragmentHead: `varying vec3 vOP, vTint; varying float vPart; ${NOISE}`,
      color: COLOR,
      normal: "normal = bump(normal, -vViewPosition, mfold*.012 + mn*.004, 1.0);",
      emissive: "totalEmissiveRadiance += diffuseColor.rgb*uShallow*(.05 + .09*step(.5,vPart)*step(vPart,1.5));",
    },
  );
  return {
    geometry: sculpt(),
    material,
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: "mantad", vertexHead: HEAD, vertex: VERT }),
  };
}
SPECIES.manta.model = manta;
