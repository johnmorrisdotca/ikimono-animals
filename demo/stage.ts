// The window that shows one animal alive. It draws only while it can be seen and is not paused.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { FLYERS, Flyers, PETS, Pet, SPECIES, Tank, setAnisotropy, water } from "../src/three.ts";

const UP = new THREE.Vector3(0, 1, 0);

export class Stage {
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  private readonly turn: OrbitControls;
  private tank: Tank | null = null;
  private pet: Pet | null = null;
  private flyers: Flyers | null = null;
  /** where the pointer is, for a pet to watch */
  private point: THREE.Vector3 | null = null;
  private seen = true;
  private frame = 0;
  private last = 0;
  private asked = 0;
  private readonly at = new THREE.Vector3();
  private way = 0;
  playing = true;
  readonly box: HTMLElement;
  constructor(box: HTMLElement) {
    this.box = box;
    const r = this.renderer;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    setAnisotropy(r.capabilities.getMaxAnisotropy());
    box.append(r.domElement);
    this.scene.background = new THREE.Color("#0f5670");
    const sun = new THREE.DirectionalLight("#ffffff", 3.2);
    const room = new THREE.Scene();
    sun.position.set(3, 10, 6);
    room.background = new THREE.Color("#5fa5bd");
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(room).texture;
    this.scene.add(sun, new THREE.HemisphereLight("#dff4ff", "#4a6a70", 1.8));
    this.turn = new OrbitControls(this.camera, r.domElement);
    this.turn.enablePan = false;
    this.turn.enableZoom = false;
    this.turn.addEventListener("change", () => this.wake());
    box.addEventListener("pointermove", (e) => {
      const b = box.getBoundingClientRect();
      this.point = new THREE.Vector3(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, 0.5);
    });
    box.addEventListener("pointerleave", () => {
      this.point = null;
    });
    new ResizeObserver(() => this.fit()).observe(box);
    new IntersectionObserver((e) => {
      this.seen = e[0].isIntersecting;
      this.wake();
    }).observe(box);
    document.addEventListener("visibilitychange", () => this.wake());
  }
  private fit() {
    const w = this.box.clientWidth;
    const h = this.box.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(6e6 / (w * h))));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake();
  }
  /** Asks for one more picture, unless one is already on its way. */
  wake() {
    if (!this.frame && this.seen && !document.hidden) this.frame = requestAnimationFrame((t) => this.draw(t));
  }
  private draw(t: number) {
    this.frame = 0;
    const f = this.tank?.shoals[0]?.fish[0];
    if (this.playing && this.tank) {
      this.tank.update(this.last ? Math.min(0.1, (t - this.last) / 1000) : 0);
    }
    if (this.playing && this.pet) {
      const eye = this.camera.position;
      this.pet.update(
        this.last ? Math.min(0.1, (t - this.last) / 1000) : 0,
        this.point
          ? this.point
              .clone()
              .unproject(this.camera)
              .sub(eye)
              .normalize()
              .multiplyScalar(eye.length() * 0.75)
              .add(eye)
          : undefined,
      );
    }
    if (this.playing && this.flyers) this.flyers.update(this.last ? Math.min(0.1, (t - this.last) / 1000) : 0, this.camera.position.y);
    if (f) {
      // stays beside the animal, at whatever angle the visitor turned it to
      const off = this.camera.position.clone().sub(this.at);
      const turn = Math.atan2(Math.sin(f.yaw - this.way), Math.cos(f.yaw - this.way)) * 0.03;
      this.way += turn;
      off.applyAxisAngle(UP, turn);
      this.at.copy(f.p);
      this.camera.position.copy(f.p).add(off);
      this.turn.target.copy(f.p);
      this.camera.lookAt(f.p);
    }
    this.renderer.render(this.scene, this.camera);
    this.last = this.playing ? t : 0;
    if (this.playing && (this.tank || this.pet || this.flyers)) this.wake();
  }
  /** Shows an animal. Resolves to false when another was asked for meanwhile. */
  async show(id: string) {
    const mine = ++this.asked;
    if (PETS.some((p) => p.id === id)) return this.showPet(id, mine);
    if (FLYERS.some((f) => f.id === id)) return this.showFlyers(id);
    const s = SPECIES[id];
    const many = s.school && s.cm < 100 ? 9 : 1;
    const tank = await Tank.open({
      animals: { [id]: many },
      size: many > 1 ? [9, 5, 5] : [12, 6, 8],
      unitsPerCm: (many > 1 ? 1.5 : 2.6) / s.cm,
    });
    if (mine !== this.asked) {
      tank.dispose();
      return false;
    }
    this.clear();
    this.reach(Infinity);
    this.tank = tank;
    this.scene.add(tank.group);
    const f = tank.shoals[0].fish[0];
    this.at.copy(f.p);
    this.way = f.yaw;
    this.camera.position.copy(f.p).add(new THREE.Vector3(0.6, 1, many > 1 ? 8.5 : 6).applyAxisAngle(UP, f.yaw));
    this.turn.target.copy(f.p);
    this.last = 0;
    this.wake();
    return true;
  }
  /** How far round the visitor may turn it. */
  private reach(side: number) {
    const c = this.turn;
    const all = side === Infinity;
    c.minAzimuthAngle = -side;
    c.maxAzimuthAngle = side;
    c.minPolarAngle = all ? 0 : 1.1;
    c.maxPolarAngle = all ? Math.PI : 2;
  }
  private clear() {
    this.tank?.dispose();
    this.pet?.dispose();
    this.flyers?.dispose();
    this.tank = this.pet = this.flyers = null;
  }
  /** A pet looks out of the window, and follows the pointer. */
  private async showPet(id: string, mine: number) {
    const kind = PETS.find((p) => p.id === id);
    const pet = await Pet.open(id, { unitsPerCm: 2 / (kind?.cm ?? 1) });
    const side = kind?.flat ? 0.7 : Infinity;
    if (mine !== this.asked) {
      pet.dispose();
      return false;
    }
    this.clear();
    this.pet = pet;
    this.scene.add(pet.group);
    this.at.set(0, 0, 0);
    this.camera.position.set(0, 0.3, 6.2);
    this.turn.target.set(0, 0, 0);
    this.reach(side);
    this.turn.update();
    this.last = 0;
    this.wake();
    return true;
  }
  /** Birds and insects circle in front of the window. */
  private showFlyers(id: string) {
    water.uSurfaceY.value = 0; // water striders stand on it
    const kind = FLYERS.find((f) => f.id === id);
    const small = id === "midges" || id === "waterstrider";
    const flyers = new Flyers(id, {
      n: id === "midges" ? 60 : 3,
      unitsPerCm: (id === "midges" ? 0.05 : small ? 1.2 : 1.5) / (kind?.cm ?? 1),
      range: id === "midges" ? [1.2, 0.8, 1] : [2, 0.6, 1.6],
    });
    this.clear();
    this.flyers = flyers;
    this.scene.add(flyers.group);
    this.reach(Infinity);
    this.at.set(0, 0, 0);
    this.camera.position.set(0, id === "waterstrider" ? 4 : 1.4, id === "waterstrider" ? 6 : 8.5);
    this.turn.target.set(0, 0, 0);
    this.turn.update();
    this.last = 0;
    this.wake();
    return true;
  }
  startle() {
    this.pet?.startle();
    this.flyers?.startle();
    const s = this.tank?.shoals[0];
    if (s) for (let i = 0; i < s.fish.length; i++) s.poke(i, this.camera.position);
    this.wake();
  }
  play(on: boolean) {
    this.playing = on;
    this.last = 0;
    this.wake();
  }
}
