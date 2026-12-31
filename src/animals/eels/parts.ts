// What the eels share.
import * as THREE from "three";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const X = V();
export const Y1 = V();
export const UP = V(0, 1, 0);
export const eye = (iris: string, pupil: number) =>
  `{ float r = length(vU); vec3 e = ${iris}*(.75+.45*n3(vec3(atan(vU.y,vU.x)*4.,r*8.,1.))); e = mix(e, vec3(.003), smoothstep(${(pupil + 0.05).toFixed(2)},${(pupil - 0.04).toFixed(2)},r)); diffuseColor.rgb = mix(e, vColor.rgb*.45, smoothstep(.82,.93,r)); h = 0.; }`;
