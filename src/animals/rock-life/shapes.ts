import * as THREE from "three";
import type { Model } from "../../engine/index.ts";
import { Build, clamp, col, finish, FIX, rand, S, STAR, v3, WHITE } from "./build.ts";
export { scanStar, snail, clam, turban } from "./shells.ts";
export { urchin, anemone, cucumber, duster } from "./soft.ts";

// ---------- Sea stars ----------
export interface StarShape {
  arms: number;
  /** half width of an arm at its root, against its length */
  wide: number;
  /** 0 keeps the width, 1 comes to a point */
  taper: number;
  high: number;
  /** extra height in the middle */
  dome?: number;
  flex: number;
  look: keyof typeof SKIN;
  feet?: string;
}
const SKIN = {
  blue: `float m = n3(p*9.)*.6+n3(p*31.)*.4; vec3 c = mix(vec3(.012,.055,.34), vec3(.05,.22,.72), smoothstep(.25,.75,m)); c = mix(c, vec3(.16,.40,.86), .35*smoothstep(.7,1.,abs(vK.y))); float dots = 1.-smoothstep(.10,.32,mix(.27,cell(p*34.),far(34.))); c *= 1.-.28*dots; hh = dots*.5+n3(p*90.)*.35;`,
  bat: `float m = n3(p*5.+rnd1()*20.)*.6+n3(p*17.)*.4; vec3 a = mix(vec3(.62,.11,.03), vec3(.42,.06,.16), step(.62,rnd1())); vec3 c = mix(a*.55, a*1.35, smoothstep(.3,.7,m)); c = mix(c, vec3(.75,.50,.30), smoothstep(.60,.72,n3(p*7.+9.)*.7+n3(p*23.)*.3)*.7); float g = 1.-smoothstep(.12,.45,mix(.27,cell(p*46.),far(46.))); c *= .72+.5*g; hh = g*.9;`,
  ochre: `vec3 a = rnd1() < .55 ? vec3(.17,.035,.20) : rnd1() < .85 ? vec3(.62,.17,.02) : vec3(.20,.07,.04); float m = n3(p*8.)*.6+n3(p*27.)*.4; vec3 c = a*(.5+m); float net = smoothstep(.085,.02,abs(n3(p*15.)-.5)); float mid = smoothstep(.16,.05,abs(vK.y))*step(.1,vK.x); float bead = 1.-smoothstep(.16,.40,mix(.27,cell(p*44.),far(44.))); float w = clamp(max(net,mid)*1.2,0.,1.)*bead + far(44.)*bead*.20*step(.6,n3(p*31.)); c = mix(c, vec3(.86,.80,.72), clamp(w,0.,1.)*.92); hh = bead*(.35+w)+m*.3;`,
  sun: `vec3 a = rnd1() < .5 ? vec3(.46,.12,.035) : vec3(.27,.07,.20); float m = n3(p*9.)*.6+n3(p*33.)*.4; vec3 c = mix(a*.6, a*1.6, m); float tuft = 1.-smoothstep(.10,.42,mix(.27,cell(p*42.),far(42.))); c = mix(c, vec3(.72,.42,.36), tuft*.55); c = mix(c, vec3(.80,.62,.50), smoothstep(.72,1.,abs(vK.y))*.45); hh = tuft+n3(p*85.)*.4;`,
  cushion: `float m = n3(p*4.+rnd1()*9.)*.55+n3(p*13.)*.45; vec3 c = mix(vec3(.24,.13,.05), vec3(.58,.36,.12), smoothstep(.3,.65,m)); c = mix(c, vec3(.20,.24,.10), smoothstep(.55,.75,n3(p*6.+30.))*.7); float g = 1.-smoothstep(.10,.34,cell(p*17.)); float f = 1.-smoothstep(.1,.4,mix(.27,cell(p*52.),far(52.))); c = mix(c, vec3(.85,.52,.20), g*.75); c *= .75+.4*f; hh = g*1.1+f*.4;`,
};
/** A closed star, arm by arm: each arm is a strip that is cut off where it meets its neighbour. Underneath it carries rows of tube feet. */
function starGeometry(o: StarShape) {
  const b = new Build();
  const R = 0.5;
  const ns = o.arms > 9 ? 15 : 26;
  const nt = o.arms > 9 ? 7 : 13;
  const tn = Math.tan(Math.PI / o.arms);
  const tip = (s: number) => (s > 0.8 ? Math.max(0, 1 - ((s - 0.8) / 0.2) ** 2) ** 0.6 : 1);
  let joint = 0;
  for (let s = 0; s < 1; s += 0.01) if (o.wide * (1 - o.taper * s) * tip(s) > s * tn) joint = s;
  for (let i = 0; i < o.arms; i++) {
    const j = o.arms > 9 ? 0.86 + rand(i, 3) * 0.14 : 0.94 + rand(i, 3) * 0.08;
    const h = ((i + (rand(i, 1) - 0.5) * 0.1) / o.arms) * Math.PI * 2;
    const a0 = (i / o.arms) * Math.PI * 2;
    const at = (s: number, t: number, top: boolean) => {
      const w = o.wide * R * (1 - o.taper * s) * tip(s);
      const lim = s * R * tn;
      const hw = Math.min(w, lim);
      const q = w > 1e-5 ? (hw * t) / w : 0;
      const H = (o.high * (1 - 0.62 * s) + (o.dome ?? 0) * Math.max(0, 1 - s * s) ** 1.5) * tip(s);
      const e = S(s, joint + 0.02, 1);
      const an = a0 + (h - a0) * e;
      const L = s * R * (1 + (j - 1) * e);
      const y = top
        ? H * Math.max(0, 1 - q * q) ** 0.55
        : H * (0.1 + 0.34 * Math.exp(-((q / 0.16) ** 2)) * S(s, 0.02, 0.12)) * (1 - Math.abs(q) ** 6) * 0.8;
      const x = L;
      const z = hw * t;
      return { p: v3(x * Math.cos(an) - z * Math.sin(an), y, x * Math.sin(an) + z * Math.cos(an)), q };
    };
    for (const top of [true, false]) {
      const b0 = b.n;
      for (let s = 0; s < ns; s++)
        for (let t = 0; t < nt; t++) {
          const sv = (s / (ns - 1)) ** 1.1;
          const c = at(sv, (t / (nt - 1)) * 2 - 1, top);
          b.v(c.p, WHITE, [sv, c.q, i, top ? 1 : 0], c.p);
        }
      b.grid(b0, ns, nt, !top);
    }
    const foot = col(o.feet ?? "#e8d3a8");
    const nf = o.arms > 9 ? 4 : 16;
    for (let f = 0; f < nf; f++)
      for (const side of [-1, 1]) {
        const s = 0.13 + (f / nf) * 0.82;
        const w = o.wide * R * (1 - o.taper * s);
        const t = clamp(0.2 * side * Math.min(1, w / (s * R * tn)), -0.4, 0.4);
        const p = at(s, t, false).p;
        const l = 0.03 + rand(f + i * 31, side) * 0.014;
        const d = v3(rand(f, i) - 0.5, -1.6, rand(i, f) - 0.5).normalize();
        b.tube(
          [p.clone().setY(p.y + 0.006), p.clone().addScaledVector(d, l * 0.85), p.clone().addScaledVector(d, l)],
          (k) => (k < 0.3 ? 0.0075 : k < 0.8 ? 0.006 : 0.0105),
          () => foot,
          FIX,
          2,
          4,
        );
        for (let z = b.K.length - 15 * 4; z < b.K.length; z += 4) b.K[z + 3] = 2;
      }
  }
  return b.done();
}
export async function star(id: string, o: StarShape): Promise<Model> {
  const g = starGeometry(o);
  return {
    geometry: g,
    ...finish(
      id,
      new THREE.MeshPhysicalMaterial({
        roughness: 0.62,
        vertexColors: true,
        side: THREE.DoubleSide,
        clearcoat: 0.25,
        clearcoatRoughness: 0.45,
        envMapIntensity: 0.5,
      }),
      STAR,
      o.flex,
      {
        color: `{ vec3 p = vOP; if(vK.w > 1.5){ diffuseColor.rgb = vColor.rgb*(.75+.4*n3(p*60.)); hh = 0.; } else if(vK.w > .5){ ${SKIN[o.look]} diffuseColor.rgb = c*vTint; }
      else { ${SKIN[o.look]} vec3 pale = mix(vec3(.72,.52,.34), c*1.6+.12, .38); float gr = exp(-pow(vK.y/.15,2.))*smoothstep(.02,.1,vK.x); float bar = mix(.5,.5+.5*sin(vK.x*110.),far(60.)); diffuseColor.rgb = mix(pale*(.75+.35*n3(p*40.)), pale*.42, gr)*(1.-.16*bar*smoothstep(.10,.2,abs(vK.y))*smoothstep(.42,.3,abs(vK.y))); hh = bar*.3+n3(p*70.)*.5; } }`,
        normal: "normal = bump(normal, -vViewPosition, hh*.020*far(50.), 1.0);",
      },
    ),
  };
}
