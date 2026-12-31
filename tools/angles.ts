// Shows animals from six sides at once, to find holes and gaps: `pnpm angles`, then sheet(["greatwhite"]) in the console.
import * as THREE from "three";
import { FLYERS, Flyers, PETS, Pet, SPECIES, setAssetBase, Tank } from "../src/three.ts";

setAssetBase(new URL("assets/", document.baseURI).href);
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
const q = new URLSearchParams(location.search);
const W = Number(q.get("w") ?? 250);
const H = Math.round(W * 0.68);
r.toneMapping = THREE.ACESFilmicToneMapping;
r.setScissorTest(true);
document.body.append(r.domElement);
const scene = new THREE.Scene();
const sun = new THREE.DirectionalLight("#fff", 3);
const room = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(Number(q.get("view") ?? 24), W / H, 0.01, 200);
scene.background = new THREE.Color(`#${q.get("back") ?? "ff3bd0"}`);
sun.position.set(3, 10, 6);
room.background = new THREE.Color("#5fa5bd");
scene.environment = new THREE.PMREMGenerator(r).fromScene(room).texture;
scene.add(sun, new THREE.HemisphereLight("#dff4ff", "#4a6a70", 2));
// side, above and behind, behind, above, below, front: in the animal's own directions
const ALL = [
  [0, 0.1, 1],
  [-0.75, 0.75, 0.35],
  [-1, 0.12, 0.05],
  [-0.05, 1, 0.02],
  [-0.05, -1, 0.02],
  [1, 0.1, 0.35],
] as const;
const VIEWS = (q.get("only") ?? "012345").split("").map((n) => ALL[Number(n)]);
/** One animal, held still. Its head points towards f.yaw, and a pet looks along +z. */
async function one(id: string) {
  if (PETS.some((p) => p.id === id)) {
    const pet = await Pet.open(id, { unitsPerCm: 1.8 / (PETS.find((p) => p.id === id)?.cm ?? 1) });
    pet.update(1 / 30);
    return { f: { p: new THREE.Vector3(), q: undefined, yaw: -Math.PI / 2 }, group: pet.group, dispose: () => pet.dispose() };
  }
  const bird = FLYERS.find((f) => f.id === id);
  if (bird) {
    // one bird stands still, or flies with `?fly`
    const fly = new Flyers(id, {
      n: id === "midges" ? 60 : 1,
      unitsPerCm: (id === "midges" ? 0.05 : q.has("fly") ? 1.6 : 2) / bird.cm,
      range: [6, 1, 5],
      ...(!q.has("fly") &&
        bird.group === "Birds" && { spots: [[0, 0, 0, 0]] as [number, number, number, number][], how: "perch" as const }),
      ...(id === "midges" && { range: [1, 0.7, 1] as [number, number, number] }),
    });
    for (let i = 0; i < Number(q.get("t") ?? 40); i++) fly.update(1 / 30);
    const p = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const m = new THREE.Matrix4();
    const first = fly.group.children[0] as THREE.InstancedMesh;
    if (first.isInstancedMesh) {
      first.getMatrixAt(0, m);
      m.decompose(p, turn, new THREE.Vector3());
    } else {
      p.copy(first.position);
      turn.copy(first.quaternion);
    }
    if (fly.kind.group === "Birds" && !q.has("fly")) p.y += 0.5;
    return { f: { p, q: turn, yaw: 0 }, group: fly.group, dispose: () => fly.dispose() };
  }
  const tank = await Tank.open({ animals: { [id]: 1 }, size: [12, 8, 8], unitsPerCm: 3 / SPECIES[id].cm });
  return { f: tank.shoals[0].fish[0], group: tank.group, dispose: () => tank.dispose() };
}
async function sheet(ids: string[]) {
  const wrong: string[] = [];
  r.setSize(W * VIEWS.length, H * ids.length);
  for (const [row, id] of ids.entries())
    try {
      const { f, group, dispose } = await one(id);
      scene.add(group);
      const dir = new THREE.Vector3();
      for (const [i, v] of VIEWS.entries()) {
        dir
          .set(v[0], v[1], v[2])
          .normalize()
          .applyQuaternion(f.q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)));
        cam.position.copy(f.p).addScaledVector(dir, Math.abs(v[0]) === 1 ? 6.5 : 7.4);
        cam.lookAt(f.p);
        r.setViewport(i * W, (ids.length - 1 - row) * H, W, H);
        r.setScissor(i * W, (ids.length - 1 - row) * H, W, H);
        r.render(scene, cam);
      }
      const s = document.createElement("span");
      s.textContent = id;
      s.style.top = `${row * H + 4}px`;
      document.getElementById("names")?.append(s);
      dispose();
    } catch (e) {
      wrong.push(`${id}: ${String(e)}`);
    }
  return wrong;
}
/** Draws one animal for the list: on a clear ground, in plain light, cut to its outline. Used for the animals that are not made from a photograph. */
async function picture(id: string, from: [number, number, number], size = 900) {
  const { f, group, dispose } = await one(id);
  const plain = new THREE.Scene();
  const grey = new THREE.Scene();
  const eye = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
  const q = f.q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0));
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const side = new THREE.Vector3(...from).normalize().applyQuaternion(q);
  grey.background = new THREE.Color("#6d7074");
  plain.environment = new THREE.PMREMGenerator(r).fromScene(grey).texture;
  const key = new THREE.DirectionalLight("#fff", 3.2);
  key.position.copy(f.p).addScaledVector(up, 6).addScaledVector(side, 5);
  key.target.position.copy(f.p);
  plain.add(group, key, key.target, new THREE.HemisphereLight("#fff", "#887", 0.35));
  r.setSize(size, size);
  r.setViewport(0, 0, size, size);
  r.setScissor(0, 0, size, size);
  r.setClearColor("#000", 0);
  eye.up.copy(up);
  eye.position.copy(f.p).addScaledVector(side, 16);
  eye.lookAt(f.p);
  r.render(plain, eye);
  const out = r.domElement.toDataURL("image/png");
  dispose();
  return out;
}
Object.assign(window, { sheet, picture, ids: [...Object.keys(SPECIES), ...[...PETS, ...FLYERS].map((p) => p.id)], ready: true });
