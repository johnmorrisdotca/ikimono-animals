// What the seahorse and the sea dragon share.
import * as THREE from "three";
import { Frame } from "../shared/sculpt.ts";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const X = V();
export const Y1 = V();
export const F = new Frame();
/** Eye with a dark round pupil in a ring of colour. */
export const eye = (iris: string, ring = "vec3(.8,.7,.45)") =>
  `{ float r = length(vU); vec3 e = ${iris}*(.7+.5*n3(vec3(atan(vU.y,vU.x)*5.,r*9.,1.))); e = mix(e, ${ring}, smoothstep(.07,.02,abs(r-.46))*.7); e = mix(e, vec3(.004), smoothstep(.44,.38,r)); diffuseColor.rgb = mix(e, vColor.rgb*.5, smoothstep(.80,.92,r)); h = 0.; }`;
