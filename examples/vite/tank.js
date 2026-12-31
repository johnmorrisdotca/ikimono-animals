import * as THREE from "three";
import { Tank } from "@johnmorrisdotca/ikimono-animals/three";

export async function start(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, canvas.clientWidth / canvas.clientHeight);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.position.set(0, 4, 20);
  scene.add(new THREE.HemisphereLight("#fff", "#467", 3));
  const tank = await Tank.open({ animals: { clownfish: 3 } });
  scene.add(tank.group);
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    tank.update((now - last) / 1000);
    last = now;
    renderer.render(scene, camera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    tank.dispose();
    renderer.dispose();
  };
}
