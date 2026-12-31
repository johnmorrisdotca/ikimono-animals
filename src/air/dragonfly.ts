import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { patch } from "../engine/index.ts";
import type { AirKit } from "./kit.ts";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Red dragonflies that hover, dart and rest. */
export function dragonflies(k: AirKit, homes: [number, number, number][], size = 0.42) {
  const body = mergeGeometries(
    [
      new THREE.SphereGeometry(0.13, 12, 8).scale(0.8, 0.9, 1.1).translate(0.5, 0.02, 0),
      new THREE.SphereGeometry(0.17, 12, 8).scale(1.35, 1, 0.85).translate(0.24, 0.03, 0),
      new THREE.CylinderGeometry(0.045, 0.062, 1.25, 8, 8).rotateZ(Math.PI / 2).translate(-0.55, 0.03, 0),
    ].map((g) => (g.index ? g : g.setIndex([...Array(g.getAttribute("position").count).keys()]))),
  )!;
  const bm = patch(new THREE.MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 0.9 }), {
    key: "dragonfly",
    vertexHead: "varying vec3 vOP;",
    vertex: "vOP = position;",
    fragmentHead: "varying vec3 vOP;",
    color:
      "{ float s = smoothstep(.6,.95,abs(fract(vOP.x*7.)-.5)*2.); vec3 c = vOP.x > .42 ? vec3(.30,.05,.03) : mix(vec3(.75,.07,.04), vec3(.25,.02,.02), vOP.x < .05 ? s*.7 : .25); diffuseColor.rgb = c; }",
  });
  const w = new THREE.Shape();
  w.moveTo(0, 0);
  w.bezierCurveTo(0.15, 0.12, 0.9, 0.22, 1.18, 0.09);
  w.bezierCurveTo(1.28, 0.02, 1.2, -0.09, 1.0, -0.12);
  w.bezierCurveTo(0.6, -0.17, 0.2, -0.12, 0, 0);
  const wing = new THREE.ShapeGeometry(w, 10).rotateX(-Math.PI / 2);
  const wm = patch(
    new THREE.MeshPhysicalMaterial({
      color: "#e8f2f0",
      roughness: 0.12,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      iridescence: 1,
      envMapIntensity: 1.6,
    }),
    {
      key: "dragonwing",
      vertexHead: "varying vec3 vOP;",
      vertex: "vOP = position;",
      fragmentHead: "varying vec3 vOP;",
      color:
        "{ float v = smoothstep(.86,1.,abs(fract(vOP.x*9.+vOP.z*3.)-.5)*2.)+smoothstep(.8,1.,abs(fract(vOP.z*26.-vOP.x*2.)-.5)*2.); float mark = step(abs(vOP.x-1.04),.055)*step(.02,-vOP.z+.03); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.07,.04), clamp(v*.6+mark,0.,1.)); diffuseColor.a = clamp(diffuseColor.a+v*.25+mark*.6, 0., .95); }",
    },
  );
  for (const [i, h] of homes.entries()) {
    const G = new THREE.Group();
    G.add(new THREE.Mesh(body, bm));
    const W = [0, 1, 2, 3].map((j) => {
      const p = new THREE.Group();
      const m = new THREE.Mesh(wing, wm);
      m.renderOrder = 4;
      p.add(m);
      p.position.set(j < 2 ? 0.34 : 0.14, 0.12, 0);
      p.rotation.y = (j % 2 ? 1 : -1) * (Math.PI / 2 + (j < 2 ? 0.12 : -0.14));
      m.scale.set(j < 2 ? 1 : 0.94, 1, (j % 2 ? 1 : -1) * (j < 2 ? 1 : 1.4));
      G.add(p);
      return m;
    });
    G.scale.setScalar(size);
    k.group.add(G);
    G.children[0].castShadow = true;
    const at = V(...h);
    const to = at.clone();
    const v = V();
    let next = i * 1.7;
    let yaw = i * 1.9;
    let last = 0;
    G.position.copy(at);
    k.ticks.push((t: number) => {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      if (t > next) {
        next = t + k.range(1.2, 5);
        to.set(h[0] + k.range(-1.7, 1.7), h[1] + k.range(-0.5, 0.8), h[2] + k.range(-1.2, 0.8));
      }
      v.lerp(to.clone().sub(at).multiplyScalar(2.6), Math.min(1, dt * 4));
      at.addScaledVector(v, dt);
      if (v.length() > 0.5)
        yaw += Math.atan2(Math.sin(Math.atan2(-v.z, v.x) - yaw), Math.cos(Math.atan2(-v.z, v.x) - yaw)) * Math.min(1, dt * 5);
      G.position.set(at.x, at.y + 0.05 * Math.sin(t * 3.1 + i), at.z);
      G.rotation.set(0, yaw, -0.08 - v.length() * 0.05);
      W.forEach((m, j) => {
        m.rotation.x = (j % 2 ? 1 : -1) * 0.5 * Math.sin(t * 62 + (j < 2 ? 0 : 1.6));
      });
    });
  }
}
