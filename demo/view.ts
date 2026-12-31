// One animal at a time, for looking at it closely: view.html?a=clownfish&n=3
import * as THREE from "three";
import { SPECIES, Tank, setAssetBase } from "../src/three.ts";
setAssetBase("/assets/");
const q = new URLSearchParams(location.search);
const stock = Object.fromEntries(
  (q.get("a") ?? "clownfish")
    .split(",")
    .map((x) => x.split(":"))
    .map(([id, n]) => [id, Number(n ?? q.get("n") ?? 1)]),
);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight);
r.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(r.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0f5670");
const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 200);
const sun = new THREE.DirectionalLight("#fff", 3.2);
sun.position.set(3, 10, 6);
scene.add(sun, new THREE.HemisphereLight("#dff4ff", "#4a6a70", 1.8));
const env = new THREE.Scene();
env.background = new THREE.Color("#5fa5bd");
scene.environment = new THREE.PMREMGenerator(r).fromScene(env).texture;
const size: [number, number, number] = [10, 6, 5];
const w = window as unknown as Record<string, unknown>;
w.ids = Object.keys(SPECIES);
async function show(animals: Record<string, number>) {
  const tank = await Tank.open({
    animals,
    size,
    unitsPerCm: q.has("u") ? Number(q.get("u")) : 2.6 / Math.max(...Object.keys(animals).map((id) => SPECIES[id].cm)),
  });
  scene.add(tank.group);
  const f = tank.shoals[0].fish[0];
  if (Object.values(animals)[0] === 1) {
    cam.position.set(f.p.x + 0.6, f.p.y + 1, f.p.z + 5.4);
    cam.lookAt(f.p);
  } else {
    cam.position.set(0, 3.2, 15);
    cam.lookAt(0, 2.8, 0);
  }
  r.render(scene, cam);
  return tank;
}
let now = await show(stock);
w.show = async (a: Record<string, number>) => {
  now.dispose();
  now = await show(a);
};
w.ready = true;
