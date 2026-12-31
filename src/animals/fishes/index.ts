import * as THREE from "three";
import { MAKERS, Shoal, type Species, registerSpecies } from "../../engine/index.ts";
import { after } from "./sculpted.ts";

/** Sharks, rays and tropical fresh water. Most are cut from photographs; see assets/credits.json. */
const S = (
  id: string,
  name: string,
  latin: string,
  group: string,
  cm: number,
  water: Species["water"],
  temp: [number, number],
  diet: Species["diet"],
  temper: Species["temper"],
  speed: number,
  zone: [number, number],
  x: Partial<Species> = {},
) => registerSpecies({ id, name, latin, group, cm, water, temp, diet, temper, speed, zone, shape: "side", ...x });

S("greatwhite", "Great white shark", "Carcharodon carcharias", "Sharks", 420, "salt", [12, 24], "meat", "predator", 0.3, [0.3, 0.85], {
  shape: "body",
  wave: 0.5,
  mood: "charge",
});
S("hammerhead", "Scalloped hammerhead", "Sphyrna lewini", "Sharks", 280, "salt", [19, 29], "meat", "predator", 0.36, [0.3, 0.85], {
  shape: "body",
  wave: 0.7,
  school: 0.4,
  mood: "look",
});
S("sandtiger", "Sand tiger shark", "Carcharias taurus", "Sharks", 260, "salt", [14, 26], "meat", "predator", 0.22, [0.15, 0.6], {
  wave: 0.6,
  mood: "look",
});
S("zebrashark", "Zebra shark", "Stegostoma tigrinum", "Sharks", 230, "salt", [22, 30], "meat", "calm", 0.24, [0.04, 0.4], {
  wave: 0.95,
  mood: "shiver",
});
S("nurseshark", "Nurse shark", "Ginglymostoma cirratum", "Sharks", 250, "salt", [20, 30], "meat", "calm", 0.24, [0.03, 0.35], {
  wave: 0.85,
  mood: "dart",
});
S("sawfish", "Largetooth sawfish", "Pristis pristis", "Sharks", 450, "salt", [22, 30], "meat", "predator", 0.16, [0.03, 0.22], {
  shape: "body",
  wave: 0.7,
  mood: "shiver",
});
S("stingray", "Southern stingray", "Hypanus americanus", "Rays and turtles", 230, "salt", [20, 30], "meat", "calm", 0.24, [0.03, 0.35], {
  shape: "plan",
  belly: "#ece8dc",
  mood: "dart",
});
S("sunfish", "Ocean sunfish", "Mola mola", "Giants", 220, "salt", [10, 24], "plankton", "calm", 0.16, [0.35, 0.95], {
  shape: "body",
  mood: "look",
});
S("balloonfish", "Porcupinefish", "Diodon holocanthus", "Reef fish", 28, "salt", [22, 29], "meat", "nippy", 0.35, [0.1, 0.5], {
  wave: 0.25,
  mood: "puff",
});
S("mandarin", "Mandarinfish", "Synchiropus splendidus", "Reef fish", 7, "salt", [24, 28], "plankton", "calm", 0.35, [0.04, 0.22], {
  wave: 0.35,
  mood: "flare",
});
S("neon", "Neon tetra", "Paracheirodon innesi", "Tropical rivers", 3.5, "fresh", [20, 27], "both", "calm", 1.0, [0.25, 0.75], {
  school: 1.2,
  wave: 0.5,
});
S("discus", "Discus, orange", "Symphysodon aequifasciatus", "Tropical rivers", 17, "fresh", [26, 30], "both", "calm", 0.3, [0.25, 0.75], {
  school: 0.4,
  wave: 0.15,
  mood: "flare",
});
S(
  "discusblue",
  "Discus, striped",
  "Symphysodon aequifasciatus",
  "Tropical rivers",
  18,
  "fresh",
  [26, 30],
  "both",
  "calm",
  0.3,
  [0.25, 0.75],
  { school: 0.4, wave: 0.15, mood: "flare" },
);
S(
  "piranha",
  "Red-bellied piranha",
  "Pygocentrus nattereri",
  "Tropical rivers",
  25,
  "fresh",
  [23, 28],
  "meat",
  "predator",
  0.5,
  [0.2, 0.75],
  { school: 0.8, wave: 0.4, mood: "charge" },
);
S("pacu", "Pacu", "Piaractus mesopotamicus", "Tropical rivers", 50, "fresh", [20, 30], "plants", "calm", 0.35, [0.2, 0.75], {
  school: 0.4,
  wave: 0.35,
});
S("tetra", "Serpae tetra", "Hyphessobrycon eques", "Tropical rivers", 4, "fresh", [22, 28], "both", "nippy", 1.0, [0.25, 0.75], {
  school: 1.1,
  wave: 0.5,
});
S("arapaima", "Arapaima", "Arapaima gigas", "Tropical rivers", 220, "fresh", [24, 30], "meat", "predator", 0.2, [0.35, 0.92], {
  wave: 0.7,
  mood: "dart",
});
S(
  "riverray",
  "White-blotched river stingray",
  "Potamotrygon leopoldi",
  "Tropical rivers",
  75,
  "fresh",
  [24, 29],
  "meat",
  "predator",
  0.26,
  [0.02, 0.25],
  { shape: "plan", belly: "#d8cfc0", mood: "dart" },
);
S(
  "betta",
  "Siamese fighting fish, blue",
  "Betta splendens",
  "Tropical rivers",
  6.5,
  "fresh",
  [24, 29],
  "meat",
  "fighter",
  0.4,
  [0.4, 0.95],
  { wave: 0.35, mood: "flare" },
);
S(
  "bettared",
  "Siamese fighting fish, red",
  "Betta splendens",
  "Tropical rivers",
  7.5,
  "fresh",
  [24, 29],
  "meat",
  "fighter",
  0.35,
  [0.4, 0.95],
  { wave: 0.35, mood: "flare" },
);
S(
  "turtle_slider",
  "Red-eared slider",
  "Trachemys scripta elegans",
  "Pond and river",
  28,
  "fresh",
  [10, 30],
  "both",
  "calm",
  0.35,
  [0.25, 0.95],
  { shape: "plan", belly: "#d9b43e", mood: "tuck" },
);

const SIDE_ANCHOR = "transformed.y *= 1.0 + aFin*aSwim.w*0.28;";
/** Blows up into a ball and raises its spines, then lets the water out again. */
const PUFF = /* glsl */ `
vec3 puff(vec3 p, float w){ vec3 c = vec3(.055, .0, 0.); vec3 d = normalize((p-c)*vec3(1.,1.45,1.5)+vec3(0.,0.,1e-5)); float t = w*smoothstep(-.35,-.10,p.x)*(1.-.35*smoothstep(.40,.50,p.x)); return mix(p, c + d*vec3(.335,.265,.255), t); }`;
class Puffer extends Shoal {
  protected async build() {
    const o = await super.build();
    const g = o.geo;
    const P = Array.from(g.getAttribute("position").array);
    const N = Array.from(g.getAttribute("normal").array);
    const U = Array.from(g.getAttribute("uv").array);
    const F = Array.from(g.getAttribute("aFin").array);
    const C = Array.from(g.getAttribute("aPec").array);
    const I = Array.from(g.index!.array);
    const n0 = P.length / 3;
    const A: number[] = new Array(n0 * 4).fill(0);
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const t1 = new THREE.Vector3();
    const t2 = new THREE.Vector3();
    const done: THREE.Vector3[] = [];
    // spines evenly over the skin, measured where they will stand once it is round
    for (let i = 0; i < n0; i++) {
      if (F[i] > 0.5) continue;
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      if (v.x < -0.22 || v.x > 0.4) continue;
      n.copy(v)
        .sub(t1.set(0.055, 0, 0))
        .multiply(t2.set(1, 1.45, 1.5))
        .normalize();
      if (n.x > 0.86 || done.some((q) => q.distanceTo(n) < 0.205)) continue;
      done.push(n.clone());
      t1.set(0, 1, 0).cross(n).normalize();
      t2.copy(n).cross(t1);
      const b = P.length / 3;
      for (let k = 0; k < 6; k++) {
        const a = (k / 5) * 6.2832;
        const tip = k === 5;
        P.push(v.x, v.y, v.z);
        N.push(...(tip ? n : t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a))).toArray());
        U.push(0.385, 0.6);
        F.push(0);
        C.push(0, 0, 0);
        if (tip) A.push(n.x * 0.115, n.y * 0.115, n.z * 0.115, 1);
        else {
          const r = 0.0085;
          const q = t1
            .clone()
            .multiplyScalar(Math.cos(a) * r)
            .addScaledVector(t2, Math.sin(a) * r)
            .addScaledVector(n, -0.004);
          A.push(q.x, q.y, q.z, 1);
        }
      }
      for (let k = 0; k < 5; k++) I.push(b + k, b + ((k + 1) % 5), b + 5);
    }
    const geo = new THREE.BufferGeometry();
    for (const [k, a, s] of [
      ["position", P, 3],
      ["normal", N, 3],
      ["uv", U, 2],
      ["aFin", F, 1],
      ["aPec", C, 3],
      ["aSpine", A, 4],
    ] as const)
      geo.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    geo.setIndex(I);
    g.dispose();
    const edit = (s: { vertexShader: string }) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nattribute vec4 aSpine; varying float vSpine; ${PUFF}`)
        .replace(
          "#include <beginnormal_vertex>",
          "#include <beginnormal_vertex>\nif(aFin < .5 && aSpine.w < .5) objectNormal = normalize(mix(objectNormal, (position-vec3(.055,0.,0.))*vec3(1.,1.45,1.5)*4., aSwim.w*smoothstep(-.35,-.10,position.x)));",
        )
        .replace(
          SIDE_ANCHOR,
          `vSpine = aSpine.w; if(aFin < .5) transformed = puff(position, aSwim.w) + aSpine.xyz*smoothstep(.15,1.,aSwim.w); else { vec3 q = puff(vec3(position.x, sign(position.y)*.17, 0.), aSwim.w); transformed.y += (q.y - sign(position.y)*.17)*smoothstep(-.35,-.12,position.x); }`,
        );
    };
    after(o.m, "fishpuff", (s) => {
      edit(s);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vSpine;")
        .replace("#include <alphatest_fragment>", "if(vSpine > .5) diffuseColor = vec4(.80,.74,.60,1.);\n#include <alphatest_fragment>");
    });
    after(o.depth!, "fishpuffd", edit);
    return { ...o, geo };
  }
}
/** Long fins that trail and ripple like cloth. */
class Flowing extends Shoal {
  protected async build() {
    const o = await super.build();
    const edit = (s: { vertexShader: string }) => {
      s.vertexShader = s.vertexShader.replace(
        SIDE_ANCHOR,
        `${SIDE_ANCHOR} { float r = aFin*smoothstep(.0,.30,max(-.24-position.x, abs(position.y)-.13)); transformed.z += r*(.055*sin(aSwim.x*.62 + position.x*8. - position.y*6.) + .03*sin(aSwim.x*.97 + position.y*13.)); transformed.x -= r*.03*sin(aSwim.x*.62+position.y*5.); }`,
      );
    };
    after(o.m, "fishflow", edit);
    after(o.depth!, "fishflowd", edit);
    return o;
  }
}
/** Blue that shines by itself: the stripe of a tetra throws back far more light than the rest of the fish. */
class Shining extends Shoal {
  protected async build() {
    const o = await super.build();
    after(o.m, "fishshine", (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n{ float k = smoothstep(.10,.45,diffuseColor.b-diffuseColor.r); totalEmissiveRadiance += vec3(.10,.62,1.)*k*diffuseColor.b*1.25; }",
      );
    });
    return o;
  }
}
MAKERS.balloonfish = Puffer;
MAKERS.betta = MAKERS.bettared = Flowing;
MAKERS.neon = Shining;
