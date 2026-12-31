import { setAssetBase, Tank } from "@johnmorrisdotca/ikimono-animals/three";
import * as THREE from "three";

// a copy of the package's dist/assets
setAssetBase("/animals/");

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, canvas.width / canvas.height);
scene.background = new THREE.Color("#1f6f8b");
scene.add(new THREE.HemisphereLight("#dff4ff", "#4a6a70", 3));
camera.position.set(0, 4, 20);

const tank = await Tank.open({ animals: { clownfish: 3 } });
scene.add(tank.group);

let before = performance.now();
renderer.setAnimationLoop((now) => {
  tank.update((now - before) / 1000);
  before = now;
  renderer.render(scene, camera);
});
