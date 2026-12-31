/**
 * GLSL for the grain of a skin: `h31` and `n3` are smooth noise, `cell` draws cells and `bump` turns a height into a normal.
 *
 * @example
 * ```ts
 * import { NOISE } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(NOISE.includes("float n3(vec3 p)"));
 * ```
 */
export const NOISE = /* glsl */ `
float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float cell(vec3 p){ vec3 i=floor(p), f=fract(p); float d=1.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 o=vec3(h31(i+g),h31(i+g+17.),h31(i+g+43.)); vec3 r=g+o*.8-f; d=min(d,dot(r,r)); } return sqrt(d); }
vec3 bump(vec3 n, vec3 vp, float h, float k){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k; return normalize(abs(det)*n-g); }`;
/**
 * The height of the picture in pixels, as a uniform. Set it, so that points such as midges keep their size on every screen.
 *
 * @example
 * ```ts
 * import { PIXELS } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * PIXELS.value = 1440;
 * console.log(PIXELS.value);
 * ```
 */
export const PIXELS = { value: 1000 };
