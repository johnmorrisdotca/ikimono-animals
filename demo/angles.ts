// Shows animals from six sides at once, to find holes and gaps: angles.html, then sheet(['greatwhite']) in the console.
import * as THREE from 'three';
import { SPECIES, setAssetBase, Tank } from '../src/three.ts';

setAssetBase(new URL('assets/', document.baseURI).href);
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), q = new URLSearchParams(location.search), W = Number(q.get('w') ?? 250), H = Math.round(W * .68); r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true); document.body.append(r.domElement);
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff', 3), room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(Number(q.get('view') ?? 24), W / H, .01, 200); scene.background = new THREE.Color(`#${q.get('back') ?? 'ff3bd0'}`); sun.position.set(3, 10, 6); room.background = new THREE.Color('#5fa5bd'); scene.environment = new THREE.PMREMGenerator(r).fromScene(room).texture; scene.add(sun, new THREE.HemisphereLight('#dff4ff', '#4a6a70', 2));
// side, above and behind, behind, above, below, front: in the animal's own directions
const ALL = [[0, .1, 1], [-.75, .75, .35], [-1, .12, .05], [-.05, 1, .02], [-.05, -1, .02], [1, .1, .35]] as const, VIEWS = (q.get('only') ?? '012345').split('').map(n => ALL[Number(n)]);
async function sheet(ids: string[]) {
  const wrong: string[] = []; r.setSize(W * VIEWS.length, H * ids.length);
  for (const [row, id] of ids.entries()) try {
    const tank = await Tank.open({ animals: { [id]: 1 }, size: [12, 8, 8], unitsPerCm: 3 / SPECIES[id].cm }); scene.add(tank.group); const f = tank.shoals[0].fish[0], dir = new THREE.Vector3();
    for (const [i, v] of VIEWS.entries()) {
      dir.set(v[0], v[1], v[2]).normalize().applyQuaternion(f.q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0))); cam.position.copy(f.p).addScaledVector(dir, Math.abs(v[0]) === 1 ? 6.5 : 7.4); cam.lookAt(f.p);
      r.setViewport(i * W, (ids.length - 1 - row) * H, W, H); r.setScissor(i * W, (ids.length - 1 - row) * H, W, H); r.render(scene, cam);
    }
    const s = document.createElement('span'); s.textContent = id; s.style.top = `${row * H + 4}px`; document.getElementById('names')?.append(s); tank.dispose();
  } catch (e) { wrong.push(`${id}: ${String(e)}`); }
  return wrong;
}
/** Draws one animal for the list: on a clear ground, in plain light, cut to its outline. Used for the animals that are not made from a photograph. */
async function picture(id: string, from: [number, number, number], size = 900) {
  const tank = await Tank.open({ animals: { [id]: 1 }, size: [12, 8, 8], unitsPerCm: 3 / SPECIES[id].cm }), f = tank.shoals[0].fish[0], plain = new THREE.Scene(), grey = new THREE.Scene(), eye = new THREE.PerspectiveCamera(22, 1, .1, 60), q = f.q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), side = new THREE.Vector3(...from).normalize().applyQuaternion(q);
  grey.background = new THREE.Color('#6d7074'); plain.environment = new THREE.PMREMGenerator(r).fromScene(grey).texture; const key = new THREE.DirectionalLight('#fff', 3.2); key.position.copy(f.p).addScaledVector(up, 6).addScaledVector(side, 5); key.target.position.copy(f.p); plain.add(tank.group, key, key.target, new THREE.HemisphereLight('#fff', '#887', .35));
  r.setSize(size, size); r.setViewport(0, 0, size, size); r.setScissor(0, 0, size, size); r.setClearColor('#000', 0); eye.up.copy(up); eye.position.copy(f.p).addScaledVector(side, 16); eye.lookAt(f.p); r.render(plain, eye); const out = r.domElement.toDataURL('image/png'); tank.dispose(); return out;
}
Object.assign(window, { sheet, picture, ids: Object.keys(SPECIES), ready: true });
