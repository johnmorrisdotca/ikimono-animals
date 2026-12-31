import type * as THREE from "three";
import { BODIES, MAKERS, Shoal, hex, registerSpecies } from "../../engine/index.ts";

/** The giants: a megalodon, a long-necked plesiosaur and an ichthyosaur. Shapes use the sculptor in bodies.ts, markings are drawn per pixel. */
type V3 = [number, number, number];
const white: V3 = [1, 1, 1];
const blade = (edge: [number, number][], chord: number[], thick = 0.11) => ({
  part: 3,
  edge: edge.map(([x, y]) => [x, y, 0] as V3),
  chord,
  thick,
});
const c3 = (h: string) =>
  `vec3(${hex(h)
    .map((v) => v.toFixed(4))
    .join(",")})`;

BODIES.megalodon = {
  mode: 1,
  rough: 0.5,
  mottle: 0.1,
  eye: [0.074, 0.02, 0.058, 0.005],
  paint: () => white,
  sections: [
    [0, 0.01, -0.01, 0.012],
    [0.018, 0.028, -0.022, 0.032],
    [0.05, 0.054, -0.046, 0.056],
    [0.1, 0.08, -0.068, 0.076],
    [0.17, 0.104, -0.094, 0.097],
    [0.26, 0.121, -0.117, 0.11],
    [0.36, 0.123, -0.124, 0.111],
    [0.46, 0.111, -0.114, 0.1],
    [0.57, 0.088, -0.091, 0.078],
    [0.68, 0.062, -0.063, 0.052],
    [0.77, 0.04, -0.038, 0.034],
    [0.84, 0.026, -0.023, 0.026],
    [0.885, 0.02, -0.017, 0.026],
    [0.92, 0.015, -0.012, 0.014],
    [0.95, 0.004, -0.004, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.245, -0.062, 0.08],
        [0.195, -0.1, 0.135],
        [0.125, -0.14, 0.192],
        [0.055, -0.168, 0.235],
      ],
      chord: [0.13, 0.108, 0.066, 0.008],
      thick: 0.12,
    },
    {
      part: 3,
      pair: true,
      edge: [
        [-0.09, -0.086, 0.03],
        [-0.12, -0.11, 0.05],
        [-0.15, -0.124, 0.06],
      ],
      chord: [0.064, 0.042, 0.006],
      thick: 0.12,
    },
    blade(
      [
        [0.13, 0.11],
        [0.08, 0.16],
        [0.03, 0.205],
        [0.0, 0.228],
      ],
      [0.135, 0.094, 0.054, 0.01],
    ),
    blade(
      [
        [-0.235, 0.036],
        [-0.25, 0.06],
        [-0.264, 0.074],
      ],
      [0.034, 0.022, 0.004],
    ),
    blade(
      [
        [-0.262, -0.028],
        [-0.28, -0.05],
        [-0.294, -0.064],
      ],
      [0.034, 0.022, 0.004],
    ),
    blade(
      [
        [-0.385, 0.008],
        [-0.43, 0.064],
        [-0.476, 0.128],
        [-0.515, 0.18],
      ],
      [0.085, 0.066, 0.046, 0.006],
    ),
    blade(
      [
        [-0.385, -0.006],
        [-0.425, -0.056],
        [-0.46, -0.108],
        [-0.488, -0.148],
      ],
      [0.08, 0.058, 0.036, 0.006],
    ),
  ],
};

BODIES.plesiosaur = {
  mode: 2,
  rough: 0.55,
  mottle: 0.14,
  eye: [0.03, 0.008, 0.0135, 0.0032],
  paint: () => white,
  sections: [
    [0, 0.001, -0.005, 0.004],
    [0.01, 0.007, -0.009, 0.009],
    [0.026, 0.013, -0.012, 0.014],
    [0.045, 0.014, -0.013, 0.0165],
    [0.06, 0.011, -0.012, 0.0135],
    [0.085, 0.011, -0.013, 0.012],
    [0.15, 0.014, -0.017, 0.0145],
    [0.24, 0.019, -0.023, 0.019],
    [0.33, 0.026, -0.031, 0.026],
    [0.4, 0.037, -0.044, 0.04],
    [0.46, 0.056, -0.064, 0.066],
    [0.53, 0.073, -0.082, 0.092],
    [0.6, 0.078, -0.086, 0.1],
    [0.68, 0.069, -0.074, 0.088],
    [0.75, 0.049, -0.052, 0.058],
    [0.82, 0.03, -0.032, 0.031],
    [0.89, 0.017, -0.018, 0.016],
    [0.95, 0.008, -0.009, 0.008],
    [1, 0.001, -0.001, 0.002],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.045, -0.04, 0.066],
        [0.03, -0.055, 0.115],
        [-0.005, -0.066, 0.17],
        [-0.055, -0.072, 0.215],
        [-0.09, -0.074, 0.235],
      ],
      chord: [0.052, 0.064, 0.056, 0.038, 0.006],
      thick: 0.15,
    },
    {
      part: 1,
      pair: true,
      edge: [
        [-0.185, -0.034, 0.056],
        [-0.2, -0.048, 0.098],
        [-0.235, -0.058, 0.145],
        [-0.28, -0.062, 0.18],
        [-0.305, -0.064, 0.195],
      ],
      chord: [0.048, 0.058, 0.05, 0.032, 0.006],
      thick: 0.15,
    },
    blade(
      [
        [-0.4, 0.01],
        [-0.435, 0.028],
        [-0.465, 0.034],
      ],
      [0.075, 0.045, 0.006],
    ),
  ],
};

BODIES.ichthyosaur = {
  mode: 1,
  rough: 0.38,
  mottle: 0.08,
  eye: [0.185, 0.018, 0.038, 0.015],
  paint: () => white,
  sections: [
    [0, -0.004, -0.009, 0.003],
    [0.03, 0.001, -0.013, 0.007],
    [0.08, 0.005, -0.018, 0.01],
    [0.12, 0.012, -0.023, 0.016],
    [0.155, 0.027, -0.03, 0.028],
    [0.19, 0.041, -0.038, 0.038],
    [0.23, 0.052, -0.05, 0.048],
    [0.3, 0.07, -0.074, 0.066],
    [0.39, 0.082, -0.088, 0.078],
    [0.49, 0.079, -0.082, 0.074],
    [0.6, 0.062, -0.062, 0.056],
    [0.71, 0.043, -0.042, 0.036],
    [0.8, 0.028, -0.028, 0.022],
    [0.88, 0.018, -0.018, 0.013],
    [0.94, 0.01, -0.012, 0.007],
    [0.97, 0.002, -0.004, 0.002],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.225, -0.048, 0.046],
        [0.2, -0.08, 0.078],
        [0.16, -0.108, 0.106],
        [0.12, -0.124, 0.122],
      ],
      chord: [0.075, 0.078, 0.058, 0.01],
      thick: 0.13,
    },
    {
      part: 1,
      pair: true,
      edge: [
        [-0.125, -0.044, 0.034],
        [-0.145, -0.064, 0.052],
        [-0.17, -0.08, 0.064],
      ],
      chord: [0.042, 0.036, 0.006],
      thick: 0.13,
    },
    blade(
      [
        [0.06, 0.074],
        [0.02, 0.11],
        [-0.02, 0.142],
        [-0.045, 0.155],
      ],
      [0.115, 0.08, 0.044, 0.006],
    ),
    blade(
      [
        [-0.385, 0.008],
        [-0.42, 0.055],
        [-0.462, 0.1],
        [-0.495, 0.13],
      ],
      [0.08, 0.062, 0.042, 0.006],
    ),
    blade(
      [
        [-0.39, -0.008],
        [-0.43, -0.062],
        [-0.475, -0.112],
        [-0.51, -0.145],
      ],
      [0.085, 0.064, 0.042, 0.006],
    ),
  ],
};

const HEAD = `float pl(float d, float w){ return 1.-smoothstep(w*.45, w, abs(d)); }`;
/** A mouth from x0 (hinge) to x1 (tip) along y = a + b*q + c*q*q, with teeth. q runs 0 at the tip to 1 at the hinge. */
const mouth = (
  x0: number,
  x1: number,
  y: string,
  open: number,
  teeth: number,
  long: number,
) => `{ float q=(${x1.toFixed(4)}-p.x)/${(x1 - x0).toFixed(4)}; float in01=step(0.,q)*step(q,1.)*step(vPart,.5); float my=${y}; float d=p.y-my; float o=${open.toFixed(4)}*pow(sin(clamp(q*.96+.04,0.,1.)*3.1416),.6); float th=abs(fract(q*${teeth.toFixed(1)}+step(d,0.)*.5)-.5)*2.; float gum=${long.toFixed(4)}*(1.-q*.45);
  float in2=in01*(1.-smoothstep(o,o+.0008,abs(d))); c=mix(c, vec3(.07,.012,.014), in2); float tooth=in01*step(abs(d), o+gum*.25)*step(o-gum*(1.-th), abs(d)); c=mix(c, vec3(.88,.84,.70)*(.8+.3*nz), tooth*step(q,.94)); c*=1.-.35*in01*pl(abs(d)-o-gum*.35,.0022); }`;
/** p is the point on the skin, up how far it faces up, nz noise, col the result. */
const SKIN: Record<string, string> = {
  megalodon: `vec3 back=${c3("#4d4f4c")}, belly=${c3("#d9d5c8")}; float ed=-.030+.030*smoothstep(.34,.47,p.x)-.018*smoothstep(.1,-.2,p.x)+(nz-.5)*.034; float k=smoothstep(-.010,.012,p.y-ed); if(vPart>.5&&vPart<1.5) k=smoothstep(-.25,.25,up); else if(vPart>2.5) k=abs(p.z)>.018?smoothstep(-.3,.3,up):1.; float b2=smoothstep(.40,.72,n3(p*vec3(7.,11.,9.))*.6+nz*.4); vec3 c=mix(belly, back*(.66+.55*nz)*mix(1.,.72,b2), k);
    for(int i=0;i<5;i++){ float fi=float(i); c*=1.-.62*pl(p.x-(.292-fi*.0145)+.10*(p.y+.01)-.9*(p.y+.01)*(p.y+.01)*4.,.0034)*smoothstep(-.075,-.02,p.y)*smoothstep(.050,.020,p.y)*step(vPart,.5)*step(.05,abs(p.z)); }
    float scar=pl(p.y-.055+.35*(p.x-.05)+.004*sin(p.x*90.),.0022)*smoothstep(.0,.03,p.x)*smoothstep(.16,.10,p.x)*step(0.,p.z); c=mix(c,vec3(.62,.58,.54),scar*.7*step(vPart,.5)); c*=1.-.35*pl(fract(p.x*3.1+n3(p*5.)*.7)-.5,.02)*step(.6,n3(p*13.))*step(vPart,.5);
    ${mouth(0.395, 0.487, "-.0165-.030*sin(clamp(q,0.,1.)*1.9)", 0.0098, 13, 0.0092)} c*=1.-.6*pl(length((p.xy-vec2(.478,.012))*vec2(1.,1.3)),.0036)*step(vPart,.5);`,
  plesiosaur: `vec3 back=${c3("#3f5348")}, belly=${c3("#c9bf9c")}, spot=${c3("#1f2b28")}; float k=smoothstep(-.42,.22,up+(nz-.5)*.7); if(vPart>.5) k=mix(.35,1.,smoothstep(-.2,.3,up)); vec3 c=mix(belly,back*(.65+.65*nz),k); float bands=smoothstep(.30,.72,.5+.5*sin(p.x*62.+n3(p*9.)*3.4))*smoothstep(-.35,.45,up); c=mix(c,spot*(.7+.6*nz),bands*.72*step(vPart,.5)); c=mix(c,spot,smoothstep(.62,.74,n3(p*34.)*.6+n3(p*80.)*.4)*.55*k);
    if(vPart>.5&&vPart<1.5) c*=.78+.3*smoothstep(.3,.7,.5+.5*sin(p.x*260.+p.z*40.)); ${mouth(0.448, 0.4985, "-.0030-.0022*q+.0028*sin(q*4.)", 0.0011, 11, 0.0052)}`,
  ichthyosaur: `vec3 back=${c3("#26353f")}, belly=${c3("#d5cfc0")}; float ed=.004+(nz-.5)*.030+.006*sin(p.x*36.); float k=smoothstep(-.018,.020,p.y-ed); if(vPart>.5&&vPart<1.5) k=mix(.5,1.,smoothstep(-.25,.25,up)); else if(vPart>2.5) k=1.; vec3 c=mix(belly,back*(.72+.55*nz),k); c=mix(c,${c3("#8b8468")},pl(p.y-ed-.012,.018)*.45*step(vPart,.5));
    ${mouth(0.335, 0.497, "-.0050-.0050*q+.0010*sin(q*17.)", 0.0012, 34, 0.0034)} { float e=length(p.xy-vec2(.315,.018)); c=mix(c,vec3(.06,.07,.075),smoothstep(.0245,.0200,e)*step(vPart,.5)*step(.02,abs(p.z))); }`,
};
/** Movements the shared body shader does not have. */
const POSE: Record<string, string> = {
  megalodon: `{ float s=smoothstep(.36,.50,position.x)*smoothstep(-.004,-.05,position.y+.02); transformed.y -= s*aSwim.w*.030; }`,
  // a slow S through the neck, the head turning into every bend
  plesiosaur: `{ float n=smoothstep(.05,.50,position.x), n2=n*n; transformed.y += .045*n2 - .050*sin(n*3.1416) + .030*n*sin(aSwim.x*.21) - aSwim.w*.12*n2; transformed.z += -aSwim.z*.55*n2 + .055*n2*sin(aSwim.x*.17+n*1.8) + aSwim.w*.05*n2*sin(uTime*7.); }`,
  ichthyosaur: "",
};
const RING = new Set(["ichthyosaur"]);
class Giant extends Shoal {
  protected override async build() {
    const o = await super.build();
    const id = this.s.id;
    const edit = (m: THREE.Material, key: string, f: (s: { vertexShader: string; fragmentShader: string }) => void) => {
      const old = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        old.call(m, s, r);
        f(s);
      };
      m.customProgramCacheKey = () => key;
    };
    const pose = (s: { vertexShader: string }) => {
      s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `${POSE[id]}\n#include <project_vertex>`);
    };
    edit(o.m, `preh-${id}`, (s) => {
      pose(s);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvUp = -objectNormal.y;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace("void main() {", `${HEAD}\nvoid main() {`)
        .replace(
          "#include <alphatest_fragment>",
          `if(vPart < 3.5){ vec3 p = vOP; float up = vUp, nz = n3(p*26.)*.55+n3(p*75.)*.45; ${SKIN[id]} diffuseColor.rgb = c*vTint*(1.+(bh-.5)*.25); }${RING.has(id) ? " else { float e = length(vOP.xy-vec2(.315,.018)); diffuseColor.rgb = mix(vec3(.006), vec3(.42,.30,.10)*(.7+.6*n3(vOP*400.)), smoothstep(.0062,.0074,e)); }" : ""}\n#include <alphatest_fragment>`,
        );
    });
    if (o.depth) edit(o.depth, `prehd-${id}`, pose);
    return o;
  }
}
for (const id of ["megalodon", "plesiosaur", "ichthyosaur"]) MAKERS[id] = Giant;
const G = "Prehistoric sea";
registerSpecies({
  id: "megalodon",
  name: "Megalodon",
  latin: "Otodus megalodon",
  group: G,
  shape: "body",
  cm: 1600,
  water: "salt",
  temp: [12, 30],
  diet: "meat",
  temper: "predator",
  speed: 0.1,
  zone: [0.45, 0.8],
  wave: 0.5,
  mood: "charge",
  most: 2,
});
registerSpecies({
  id: "plesiosaur",
  name: "Elasmosaurus",
  latin: "Elasmosaurus platyurus",
  group: G,
  shape: "body",
  cm: 1050,
  water: "salt",
  temp: [10, 28],
  diet: "meat",
  temper: "predator",
  speed: 0.12,
  zone: [0.35, 0.85],
  mood: "look",
  most: 4,
});
registerSpecies({
  id: "ichthyosaur",
  name: "Ophthalmosaurus",
  latin: "Ophthalmosaurus icenicus",
  group: G,
  shape: "body",
  cm: 470,
  water: "salt",
  temp: [12, 30],
  diet: "meat",
  temper: "predator",
  speed: 0.42,
  zone: [0.35, 0.9],
  school: 0.6,
  mood: "dart",
  most: 12,
});
