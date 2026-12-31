import * as THREE from "three";

const plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
plain.needsUpdate = true;
/**
 * The numbers that describe the water, as shader uniforms. Every animal is patched with them, so haze, colour loss and ripple light agree
 * across a scene. It starts as perfectly clear water; a scene with water of its own sets the values.
 *
 * @example
 * ```ts
 * import { water } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * water.uDensity.value = 0.03; // haze
 * water.uDeep.value.set("#0b3f55");
 * console.log(water.uDensity.value);
 * ```
 */
export const water = {
  uTime: { value: 0 },
  uCaustics: { value: plain as THREE.Texture | null },
  uShallow: { value: new THREE.Color(0.7, 0.85, 0.95) }, // water colour looking up
  uDeep: { value: new THREE.Color(0.1, 0.25, 0.35) }, // water colour looking down or far away
  uSunDir: { value: new THREE.Vector3(0.2, 1, 0.25).normalize() },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uDensity: { value: 0 },
  uAbsorb: { value: new THREE.Vector3() },
  uSurfaceY: { value: 1e4 },
  /** Streams of air: x, z, how far they stir the water, how strongly. Plants near them sway. */
  uAir: {
    value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)),
  },
  uGlassZ: { value: 1e4 }, // the window of a big tank; everything nearer than this is dry
  uCausticStrength: { value: 0 },
  uCausticScale: { value: 0.11 },
  uCurrent: { value: 1 },
  uGlow: { value: 0 }, // coral fluorescence, for night and blue light
  uRain: { value: 0 }, // rain on the open water, 0 to 1
  uNight: { value: 0 }, // how far the night has come, 0 to 1: butterflies stay away
  uFine: { value: 0 }, // a finer look: skin that hardly shines under water
  uPane: { value: 0 }, // rain on the windows of a room, 0 to 1
};

/**
 * GLSL for plants: `airSway(xz)` is how the nearest streams of air push them, in their own units.
 *
 * @example
 * ```ts
 * import { AIR_GLSL } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(AIR_GLSL.includes("vec2 airSway(vec2 p)"));
 * ```
 */
export const AIR_GLSL = /* glsl */ `uniform vec4 uAir[6]; vec2 airSway(vec2 p){ vec2 s = vec2(0.); for (int i = 0; i < 6; i++) { vec2 d = p-uAir[i].xy; float k = uAir[i].w*exp(-dot(d,d)/(uAir[i].z*uAir[i].z)); if (k > .01) s += k*(d/uAir[i].z*.6 + .4*vec2(sin(uTime*3.1+p.x*2.+p.y), cos(uTime*2.6+p.y*2.))); } return s; }`;

let shader = /* glsl */ `
uniform float uTime, uDensity, uSurfaceY, uGlassZ, uCausticStrength, uCausticScale, uCurrent, uGlow, uRain, uFine;
uniform vec3 uShallow, uDeep, uSunDir, uSunCol, uAbsorb;
uniform sampler2D uCaustics;
vec3 waterColor(vec3 d){
  float up = smoothstep(-0.55, 0.85, d.y);
  vec3 c = mix(uDeep, uShallow, up*up*0.75 + up*0.25);
  float s = max(dot(d, uSunDir), 0.0);
  return c + uSunCol*uShallow*(pow(s, 5.0)*0.35 + pow(s, 40.0)*0.5);
}
vec2 causticUv(vec3 p){ return (p.xz + uSunDir.xz/max(uSunDir.y,0.25)*(uSurfaceY-p.y))*uCausticScale; }
float causticAt(vec3 p, float lod){
  if(p.y > uSurfaceY || p.z > uGlassZ) return 1.0;
  float c = textureLod(uCaustics, causticUv(p), lod).r;
  return mix(1.0, c, uCausticStrength*(1.0-.6*uRain));
}
// Height of the water against the glass, for views that show both above and below.
float lap(vec2 p){ return .07*sin(p.x*.9+p.y*.5+uTime*1.1)+.045*sin(p.x*2.1-p.y*.8-uTime*1.6)+.02*sin(p.x*5.3+uTime*2.3); }
bool dryView(vec3 cam, vec3 v){ if(uGlassZ > 8.5e3 && uGlassZ < 9.5e3) return cam.y > uSurfaceY && v.y > -.004; if(cam.y < uSurfaceY || cam.z < uGlassZ || v.z > -.001) return false; vec3 e = cam + v*((uGlassZ-cam.z)/v.z); return e.y > uSurfaceY + lap(e.xz); }
vec3 applyWater(vec3 col, vec3 wp, vec3 cam){
  vec3 v = wp - cam; float d = length(v); v /= d;
  if(cam.z > uGlassZ){ if(wp.z > uGlassZ || dryView(cam, v)) return col; d *= (uGlassZ - wp.z)/(cam.z - wp.z); }
  else if(cam.y > uSurfaceY && uGlassZ > 5e3){ if(wp.y >= uSurfaceY) return col; d *= (uSurfaceY - wp.y)/(cam.y - wp.y); } // looking down into the water: only the wet part of the path counts
  float under = max(uSurfaceY - wp.y, 0.0);
  col *= exp(-uAbsorb*(d + under*0.6));
  float f = 1.0 - exp(-uDensity*d);
  return mix(col, waterColor(v), f);
}
`;

/**
 * The shader code of the water, for materials of your own: `applyWater`, `waterColor` and `causticAt`. Ask for it when you make the
 * material.
 *
 * @returns The GLSL.
 * @example
 * ```ts
 * import { waterGlsl } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(waterGlsl().includes("vec3 applyWater"));
 * ```
 */
export const waterGlsl = () => shader;

/**
 * The pieces of GLSL that a material gets beside the water, and the key that tells its shader from others.
 *
 * @example
 * ```ts
 * import { type PatchOptions } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const glow: PatchOptions = { key: "glow", emissive: "totalEmissiveRadiance += vec3(.1, .4, .5);" };
 * console.log(glow.key);
 * ```
 */
export interface PatchOptions {
  /** GLSL inserted in the vertex shader after `transformed` is ready. */
  vertexHead?: string;
  vertex?: string;
  normalVertex?: string;
  fragmentHead?: string;
  color?: string;
  normal?: string;
  emissive?: string;
  alpha?: string;
  uniforms?: Record<string, THREE.IUniform>;
  key: string;
}

type Patch = <T extends THREE.Material>(mat: T, o: PatchOptions) => T;
let lent: Patch | null = null;
/**
 * For a scene that already has water of its own: the animals then use its shader code and its way to patch materials. The numbers stay in
 * `water`, so add yours there. Call it before the first animal is made.
 *
 * @param o - The GLSL of your water, and the function that patches a material with it.
 * @example
 * ```ts no-run
 * import { lendWater, type PatchOptions } from "@johnmorrisdotca/ikimono-animals/three";
 * import type { Material } from "three";
 *
 * declare const glsl: string;
 * declare function patch<T extends Material>(material: T, options: PatchOptions): T;
 * lendWater({ glsl, patch });
 * ```
 */
export function lendWater(o: { glsl: string; patch: Patch }) {
  shader = o.glsl;
  lent = o.patch;
}

/**
 * Adds the water, its ripple light and GLSL of your own to any built-in lit material.
 *
 * @param mat - The material. It is changed in place.
 * @param o - Your GLSL, and a key that no other shader has.
 * @returns The same material.
 * @example
 * ```ts
 * import { patch } from "@johnmorrisdotca/ikimono-animals/engine";
 * import { MeshStandardMaterial } from "three";
 *
 * const skin = patch(new MeshStandardMaterial(), { key: "my-skin", color: "diffuseColor.rgb *= .8;" });
 * console.log(skin.customProgramCacheKey());
 * ```
 */
export function patch<T extends THREE.Material>(mat: T, o: PatchOptions): T {
  if (lent) return lent(mat, o);
  const lit = (mat as unknown as THREE.MeshStandardMaterial).isMeshStandardMaterial;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, water, o.uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWP; uniform float uTime, uCurrent;\n${o.vertexHead ?? ""}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${o.normalVertex ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${o.vertex ?? ""}`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        { vec4 wp4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
        #endif
        vWP = (modelMatrix * wp4).xyz; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWP;\n${shader}\n${o.fragmentHead ?? ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${o.color ?? ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${o.normal ?? ""}`)
      .replace("#include <alphatest_fragment>", `${o.alpha ?? ""}\n#include <alphatest_fragment>`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${o.emissive ?? ""}`);
    if (lit) {
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          { float cz = causticAt(vWP, 0.0); reflectedLight.directDiffuse *= cz; reflectedLight.directSpecular *= cz;
            if(uFine > .5 && vWP.y < uSurfaceY && vWP.z < uGlassZ){ float gz = smoothstep(.02, .40, dot(normal, normalize(vViewPosition))); reflectedLight.directSpecular *= .55*gz; reflectedLight.indirectSpecular *= .5*(.25 + .75*gz);
            #ifdef USE_CLEARCOAT
              clearcoatSpecularDirect *= .5*gz; clearcoatSpecularIndirect *= .4*gz;
            #endif
            } }`,
        )
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>\n gl_FragColor.rgb = applyWater(gl_FragColor.rgb, vWP, cameraPosition);`,
        )
        .replace("#include <fog_fragment>", "");
    }
  };
  mat.customProgramCacheKey = () => o.key;
  if (/uTime|uCurrent/.test(o.vertex ?? "")) mat.userData.soft = true; // it sways, so animals may brush through it
  return mat;
}
