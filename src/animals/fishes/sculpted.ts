import type * as THREE from "three";
import { BODIES, MAKERS, Shoal } from "../../engine/index.ts";
import { ball, c3, hammer, rgb, saw, type V3, weld } from "./blades.ts";

const white: V3 = [1, 1, 1];
/** Vertical blades: dorsal, anal and tail fins. */
export const blade = (edge: [number, number][], chord: number[], thick = 0.11) => ({
  part: 3,
  edge: edge.map(([x, y]) => [x, y, 0] as V3),
  chord,
  thick,
});
BODIES.greatwhite = {
  mode: 1,
  rough: 0.42,
  mottle: 0.05,
  eye: [0.072, 0.014, 0.047, 0.0058],
  paint: () => white,
  sections: [
    [0, 0.006, -0.005, 0.006],
    [0.02, 0.018, -0.013, 0.016],
    [0.06, 0.04, -0.032, 0.036],
    [0.11, 0.061, -0.051, 0.055],
    [0.18, 0.083, -0.076, 0.077],
    [0.27, 0.097, -0.095, 0.088],
    [0.36, 0.1, -0.101, 0.091],
    [0.46, 0.092, -0.094, 0.084],
    [0.57, 0.074, -0.076, 0.066],
    [0.68, 0.052, -0.052, 0.044],
    [0.77, 0.033, -0.031, 0.028],
    [0.84, 0.022, -0.019, 0.022],
    [0.885, 0.017, -0.014, 0.023],
    [0.92, 0.013, -0.01, 0.012],
    [0.95, 0.004, -0.004, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.245, -0.052, 0.066],
        [0.205, -0.085, 0.112],
        [0.145, -0.118, 0.158],
        [0.085, -0.142, 0.19],
      ],
      chord: [0.105, 0.088, 0.054, 0.006],
      thick: 0.12,
    },
    {
      part: 3,
      pair: true,
      edge: [
        [-0.09, -0.072, 0.025],
        [-0.115, -0.092, 0.04],
        [-0.14, -0.104, 0.048],
      ],
      chord: [0.055, 0.036, 0.006],
      thick: 0.12,
    },
    blade(
      [
        [0.14, 0.088],
        [0.095, 0.135],
        [0.05, 0.176],
        [0.022, 0.196],
      ],
      [0.125, 0.086, 0.048, 0.008],
    ),
    blade(
      [
        [-0.235, 0.05],
        [-0.25, 0.062],
        [-0.262, 0.069],
      ],
      [0.03, 0.02, 0.004],
    ),
    blade(
      [
        [-0.265, -0.042],
        [-0.28, -0.056],
        [-0.292, -0.063],
      ],
      [0.03, 0.02, 0.004],
    ),
    blade(
      [
        [-0.385, 0.006],
        [-0.425, 0.052],
        [-0.468, 0.108],
        [-0.505, 0.152],
      ],
      [0.075, 0.058, 0.04, 0.006],
    ),
    blade(
      [
        [-0.385, -0.004],
        [-0.42, -0.046],
        [-0.45, -0.09],
        [-0.474, -0.122],
      ],
      [0.07, 0.05, 0.031, 0.006],
    ),
  ],
};
BODIES.hammerhead = {
  mode: 1,
  rough: 0.42,
  mottle: 0.05,
  eye: [0.075, 0.001, 0.02, 0.0001],
  paint: () => white,
  sections: [
    [0.012, 0.004, -0.006, 0.014],
    [0.03, 0.011, -0.013, 0.026],
    [0.06, 0.018, -0.021, 0.034],
    [0.1, 0.032, -0.031, 0.04],
    [0.15, 0.049, -0.045, 0.049],
    [0.21, 0.066, -0.061, 0.058],
    [0.29, 0.078, -0.074, 0.065],
    [0.38, 0.081, -0.077, 0.066],
    [0.48, 0.074, -0.07, 0.06],
    [0.59, 0.058, -0.056, 0.047],
    [0.69, 0.04, -0.038, 0.032],
    [0.78, 0.025, -0.023, 0.02],
    [0.85, 0.017, -0.014, 0.013],
    [0.91, 0.011, -0.009, 0.008],
    [0.94, 0.003, -0.003, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.265, -0.042, 0.046],
        [0.235, -0.068, 0.08],
        [0.19, -0.092, 0.108],
        [0.155, -0.106, 0.124],
      ],
      chord: [0.08, 0.064, 0.04, 0.006],
      thick: 0.12,
    },
    {
      part: 3,
      pair: true,
      edge: [
        [-0.05, -0.054, 0.02],
        [-0.075, -0.072, 0.034],
        [-0.095, -0.082, 0.042],
      ],
      chord: [0.055, 0.036, 0.006],
      thick: 0.12,
    },
    blade(
      [
        [0.2, 0.07],
        [0.165, 0.118],
        [0.125, 0.17],
        [0.095, 0.208],
      ],
      [0.098, 0.074, 0.046, 0.008],
    ),
    blade(
      [
        [-0.225, 0.038],
        [-0.24, 0.052],
        [-0.258, 0.058],
      ],
      [0.04, 0.024, 0.004],
    ),
    blade(
      [
        [-0.21, -0.036],
        [-0.232, -0.058],
        [-0.25, -0.068],
      ],
      [0.045, 0.03, 0.004],
    ),
    blade(
      [
        [-0.37, 0.004],
        [-0.415, 0.046],
        [-0.468, 0.1],
        [-0.515, 0.15],
      ],
      [0.08, 0.056, 0.04, 0.008],
    ),
    blade(
      [
        [-0.37, -0.004],
        [-0.4, -0.036],
        [-0.425, -0.064],
      ],
      [0.065, 0.04, 0.006],
    ),
  ],
};
BODIES.sawfish = {
  mode: 1,
  rough: 0.6,
  mottle: 0.14,
  eye: [0.262, 0.017, 0.044, 0.004],
  paint: () => white,
  sections: [
    [0.205, 0.003, -0.004, 0.02],
    [0.225, 0.008, -0.009, 0.034],
    [0.26, 0.017, -0.016, 0.056],
    [0.31, 0.028, -0.022, 0.076],
    [0.37, 0.04, -0.028, 0.086],
    [0.44, 0.048, -0.032, 0.082],
    [0.52, 0.049, -0.034, 0.068],
    [0.61, 0.043, -0.032, 0.052],
    [0.7, 0.033, -0.026, 0.038],
    [0.79, 0.023, -0.018, 0.026],
    [0.87, 0.015, -0.011, 0.017],
    [0.93, 0.009, -0.007, 0.01],
    [0.96, 0.003, -0.002, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.215, -0.01, 0.058],
        [0.165, -0.016, 0.105],
        [0.105, -0.02, 0.145],
        [0.06, -0.022, 0.165],
      ],
      chord: [0.165, 0.125, 0.07, 0.008],
      thick: 0.1,
    },
    {
      part: 3,
      pair: true,
      edge: [
        [-0.035, -0.016, 0.05],
        [-0.07, -0.022, 0.08],
        [-0.095, -0.026, 0.096],
      ],
      chord: [0.075, 0.048, 0.006],
      thick: 0.11,
    },
    blade(
      [
        [-0.02, 0.044],
        [-0.055, 0.082],
        [-0.092, 0.115],
        [-0.115, 0.128],
      ],
      [0.085, 0.062, 0.034, 0.006],
    ),
    blade(
      [
        [-0.235, 0.026],
        [-0.265, 0.06],
        [-0.297, 0.09],
        [-0.318, 0.102],
      ],
      [0.08, 0.058, 0.03, 0.006],
    ),
    blade(
      [
        [-0.37, 0.004],
        [-0.415, 0.04],
        [-0.46, 0.076],
        [-0.5, 0.1],
      ],
      [0.085, 0.062, 0.042, 0.008],
    ),
    blade(
      [
        [-0.375, -0.003],
        [-0.405, -0.022],
        [-0.44, -0.034],
      ],
      [0.075, 0.05, 0.006],
    ),
  ],
};
BODIES.sunfish = {
  mode: 2,
  rough: 0.55,
  mottle: 0.1,
  eye: [0.15, 0.032, 0.066, 0.0125],
  paint: () => white,
  sections: [
    [0, 0.012, -0.018, 0.012],
    [0.012, 0.048, -0.054, 0.028],
    [0.05, 0.112, -0.116, 0.05],
    [0.11, 0.17, -0.172, 0.07],
    [0.19, 0.216, -0.22, 0.088],
    [0.29, 0.246, -0.25, 0.098],
    [0.41, 0.268, -0.272, 0.098],
    [0.53, 0.262, -0.266, 0.08],
    [0.63, 0.24, -0.244, 0.056],
    [0.71, 0.214, -0.218, 0.034],
    [0.77, 0.19, -0.194, 0.018],
    [0.82, 0.16, -0.162, 0.01],
    [0.86, 0.118, -0.12, 0.007],
    [0.885, 0.064, -0.064, 0.005],
    [0.895, 0.012, -0.012, 0.003],
  ],
  fins: [
    {
      part: 1,
      pair: true,
      edge: [
        [0.165, -0.022, 0.08],
        [0.165, 0.02, 0.108],
        [0.145, 0.058, 0.122],
        [0.11, 0.078, 0.128],
      ],
      chord: [0.06, 0.09, 0.085, 0.025],
      thick: 0.06,
    },
    blade(
      [
        [-0.105, 0.225],
        [-0.145, 0.315],
        [-0.18, 0.4],
        [-0.205, 0.47],
        [-0.22, 0.505],
      ],
      [0.165, 0.118, 0.088, 0.055, 0.012],
      0.1,
    ),
    blade(
      [
        [-0.105, -0.228],
        [-0.15, -0.315],
        [-0.19, -0.395],
        [-0.22, -0.46],
        [-0.236, -0.494],
      ],
      [0.165, 0.118, 0.088, 0.055, 0.012],
      0.1,
    ),
  ],
};
const HEAD = `float line(float d, float w){ return 1.-smoothstep(w*.45, w, abs(d)); }
float gills(vec3 p, float x0, float gap, float len, float y0, float slant){ float g=0.; for(int i=0;i<5;i++){ float fi=float(i); float d=p.x-(x0-fi*gap)-slant*(p.y-y0)-1.4*(p.y-y0)*(p.y-y0)/len*.25; g=max(g, line(d,.0023)*(.65+.35*smoothstep(-len,len*.4,p.y-y0))*smoothstep(len, len*.8, abs(p.y-y0)*(1.+fi*.05))); } return g; }`;
const shade = (back: string, belly: string) => `vec3 back=${c3(back)}, belly=${c3(belly)}; float nz=n3(p*24.)*.6+n3(p*70.)*.4;`;
/** Per-pixel markings. p is the point on the animal, up is how far the skin faces up. */
const SKIN: Record<string, string> = {
  greatwhite: `${shade("#4e585e", "#e9ebe6")} float ed = -.018 + .020*smoothstep(.36,.46,p.x) - .022*smoothstep(.1,-.2,p.x) + (nz-.5)*.018 + .003*sin(p.x*41.+nz*5.);
    float k = smoothstep(-.0035,.0035,p.y-ed); if(vPart>.5 && vPart<1.5) k = smoothstep(-.25,.25,up); else if(vPart>2.5) k = abs(p.z) > .015 ? smoothstep(-.3,.3,up) : 1.; vec3 c = mix(belly, back*(.80+.45*nz), k);
    if(vPart>.5 && vPart<1.5) c = mix(c, vec3(.03), (1.-k)*smoothstep(.150,.168,abs(p.z))); c *= 1.-.62*gills(p,.292,.0125,.040,-.012,-.06)*step(vPart,.5)*step(.04,abs(p.z));
    { float q=(.462-p.x)/.072; float my=-.0195-.0145*sin(clamp(q,0.,1.)*2.2); float in01=step(0.,q)*step(q,1.); float d=p.y-my; float open=.0062*sin(clamp(q,0.,1.)*3.1416); float th=abs(fract(q*13.)-.5)*2.; float m=in01*(1.-smoothstep(open,open+.0009,abs(d)))*step(vPart,.5); vec3 mc=mix(vec3(.10,.018,.018), vec3(.92,.91,.86), step(th*.0062, abs(d)-open*.12)*step(.12,q)*.96); c=mix(c,mc,m); c*=1.-.35*in01*line(abs(d)-open-.0016,.0016)*step(vPart,.5); }
    c *= 1.-.55*line(length((p.xy-vec2(.482,.007))*vec2(1.,1.3)),.0032)*step(vPart,.5); col=c;`,
  hammerhead: `${shade("#6a6a5e", "#eceae0")} float ed=-.012+(nz-.5)*.022; float k=smoothstep(-.014,.018,p.y-ed); if(p.x>.38) k=smoothstep(-.75,-.15,up+(nz-.5)*.2); if(vPart>.5&&vPart<1.5) k=smoothstep(-.3,.3,up); else if(vPart>2.5) k=abs(p.z)>.012?smoothstep(-.3,.3,up):1.; vec3 c=mix(belly,back*(.80+.42*nz),k);
    if(vPart>.5&&vPart<1.5) c=mix(c,vec3(.035),(1.-k)*smoothstep(.108,.120,abs(p.z))); if(vPart>2.5) c*=1.-.45*smoothstep(.13,.21,abs(p.y)); c*=1.-.6*gills(p,.315,.0115,.028,-.006,-.05)*step(vPart,.5)*step(.03,abs(p.z));
    { float q=length((vec2(p.x-.408,p.z))/vec2(.022,.034)); if(up<-.2&&p.x>.40) c=mix(c,vec3(.10,.03,.03),line(q-1.,.16)); } col=c;`,
  sawfish: `${shade("#77694c", "#e6e0cf")} float k=smoothstep(-.35,.10,up+(nz-.5)*.3); if(vPart>2.5&&abs(p.z)<.03) k=1.; vec3 c=mix(belly,back*(.66+.70*nz),k); c*=1.-.6*line(length((p.xz-vec2(.205,sign(p.z)*.040))/vec2(1.5,1.)),.0052)*step(.2,up)*step(vPart,.5); if(p.x>.285) c=mix(c,${c3("#8a7a58")}*(.75+.5*nz),.7); col=c;`,
  sunfish: `vec3 a=${c3("#8b949a")}, b=${c3("#e2e5e2")}, d=${c3("#3f4950")}; float n1=n3(p*vec3(9.,9.,5.)+3.), n2=n3(p*26.), n3b=n3(p*vec3(70.,70.,30.)); float mot=smoothstep(.42,.70,n1*.55+n2*.30+n3b*.15); vec3 c=mix(a,b,mot*.75); c=mix(c,d,smoothstep(.10,.24,p.y+.10*(n1-.5))*.62); c=mix(c,b,smoothstep(-.02,-.20,p.y+.08*(n2-.5))*.55); c*=.84+.32*n3b;
    if(vPart>.5&&vPart<1.5) c=a*.72*(.9+.25*sin(atan(p.y+.03,p.x-.2)*46.)); if(vPart>2.5) c=mix(c,d*(.8+.4*n2),smoothstep(.24,.34,abs(p.y))*.85); float cl=smoothstep(-.235,-.265,p.x-.012*sin(p.y*46.)); c=mix(c,d*.9*(.85+.3*sin(p.y*150.)*.5+.3*n2),cl*.7*step(vPart,.5)); c*=1.-.35*line(p.x+.250-.012*sin(p.y*46.),.006)*step(vPart,.5);
    { float q=length((p.xy-vec2(.494,-.003))/vec2(.016,.0085)); c=mix(c,vec3(.05,.03,.03),smoothstep(1.,.8,q)*step(vPart,.5)); c=mix(c,vec3(.75,.74,.68),line(q-1.2,.22)*.8*step(vPart,.5)); c*=1.-.75*line(length((p.xy-vec2(.215,.006))/vec2(.7,1.4)),.016)*step(vPart,.5); float e=length(p.xy-vec2(.350,.032)); c=mix(c,vec3(.82,.84,.80),line(e-.0170,.0042)*.55*step(vPart,.5)); } col=c;`,
};
class Sculpted extends Shoal {
  protected async build() {
    const o = await super.build();
    const id = this.s.id;
    let geo = o.geo;
    if (id === "hammerhead")
      geo = weld(geo, [
        { g: hammer(), color: () => white },
        ...[1, -1].map((s) => ({ g: ball(0.446, 0.0005, s * 0.1405, 0.006, 1.15, 1, 0.75), color: () => rgb("#0b0b0c"), part: 4 })),
        ...[1, -1].map((s) => ({ g: ball(0.446, 0.0005, s * 0.1395, 0.0074, 1.2, 1, 0.6), color: () => rgb("#b9b6a4"), part: 4 })),
      ]);
    if (id === "sawfish") {
      const s = saw();
      geo = weld(geo, [{ g: s.blade, color: () => white }, ...s.teeth.map((g) => ({ g, color: () => rgb("#ece4cc"), part: 4 }))]);
    }
    if (geo === o.geo) geo = weld(geo, []);
    o.geo.dispose();
    after(o.m, `sculpt-${id}`, (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvUp = aUp;")
        .replace("#include <common>", "#include <common>\nattribute float aUp; varying float vUp;");
      if (id === "sunfish") s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${SCULL}`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;")
        .replace("#include <map_fragment>", "#include <map_fragment>\n")
        .replace("void main() {", `${HEAD}\nvoid main() {`)
        .replace(
          "#include <alphatest_fragment>",
          `if(vPart < 3.5){ vec3 p = vOP, col = vec3(1.); float up = vUp; ${SKIN[id]} diffuseColor.rgb = col*vTint*(1.+(bh-.5)*.12); }\n#include <alphatest_fragment>`,
        );
    });
    if (id === "sunfish")
      after(o.depth!, "sculptd-sunfish", (s) => {
        s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${SCULL}`);
      });
    return { ...o, geo };
  }
}
/** A sunfish rows with its two tall fins, both to the same side. */
const SCULL = `{ float r = max(abs(position.y)-.20, 0.); transformed.z += r*(.55+aSwim.y*3.)*sin(aSwim.x*.55 - r*3.2); }`;
/** Runs after the shader edits a material already has. */
export function after(
  m: THREE.Material,
  key: string,
  f: (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) => void,
) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    f(s);
  };
  m.customProgramCacheKey = () => key;
}
for (const id of ["greatwhite", "hammerhead", "sawfish", "sunfish"] as const) MAKERS[id] = Sculpted;
