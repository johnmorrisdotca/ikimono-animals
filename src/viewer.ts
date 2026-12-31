// The 3D view inside `<ikimono-animal>`. It draws only while it is on screen and moving, or once when something changed.
import * as THREE from "three";
import { setAnisotropy, water } from "./engine/index.ts";
import { FLYERS, Flyers, PETS, Pet, SPECIES, Tank } from "./three.ts";
import type { View } from "./view.ts";

const UP = new THREE.Vector3(0, 1, 0);
const FOV = 35;
/** The most pixels a canvas may hold, and the most on one side. */
const MOST_PIXELS = 6e6;
const MOST_SIDE = 4096;
/** The most seconds one frame may move the animals on. */
const LONGEST_FRAME = 0.1;
/** How fast the camera follows the animal round, for each frame. */
const FOLLOW = 0.03;
const STEEPEST = (85 * Math.PI) / 180;
const RADIANS = Math.PI / 180;

/** Where the camera stands before anyone turns it. */
interface Stand {
  from: THREE.Vector3;
  /** Radians the camera may go round to either side. */
  reach: number;
}
/** What is in the view: one kind of animal, and how it moves on. */
interface Shown {
  group: THREE.Object3D;
  stand: Stand;
  surface: number;
  /** Whether it is in the air, not the water. */
  air?: boolean;
  update(seconds: number): void;
  /** The place the camera looks at, and the way it is heading. */
  heart(): { p: THREE.Vector3; yaw: number };
  startle(ray?: THREE.Ray): void;
  dispose(): void;
}

/** The light that comes from all around: teal in the water, plain in the air. */
function around(renderer: THREE.WebGLRenderer, colour: string): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const maker = new THREE.PMREMGenerator(renderer);
  room.background = new THREE.Color(colour);
  const target = maker.fromScene(room);
  maker.dispose();
  return target;
}

/** The middle of a group and how far it spreads, eased so that the camera never jumps. */
function follow(fish: { p: THREE.Vector3 }[]): { p: THREE.Vector3; spread: number; step(ease: number): void } {
  const mean = new THREE.Vector3();
  const middle = {
    p: new THREE.Vector3(),
    spread: 0,
    step(ease: number): void {
      mean.set(0, 0, 0);
      for (const one of fish) mean.addScaledVector(one.p, 1 / fish.length);
      const spread = Math.max(...fish.map((one) => one.p.distanceTo(mean)));
      middle.p.lerp(mean, ease);
      middle.spread += (spread - middle.spread) * ease;
    },
  };
  middle.step(1);
  return middle;
}

/** One animal alive on a canvas of its own. */
export class Viewer {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  private readonly around: Record<"water" | "air", THREE.WebGLRenderTarget>;
  private readonly box: HTMLElement;
  private readonly watchers: { disconnect(): void }[];
  private readonly away = new AbortController();
  private readonly sky = new THREE.HemisphereLight();
  private shown: Shown | undefined;
  private view: View = { yaw: 0, tilt: 0, zoom: 1, panX: 0, panY: 0 };
  /** The pointer, from -1 to 1 across and up, for a pet to watch. */
  private pointer: THREE.Vector2 | undefined;
  private playing = true;
  private seen = true;
  private frame = 0;
  private last = 0;
  private asked = 0;
  private way = 0;

  constructor(box: HTMLElement) {
    this.box = box;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = this.renderer.domElement;
    this.around = { water: around(this.renderer, "#5fa5bd"), air: around(this.renderer, "#a9a9a6") };
    const sun = new THREE.DirectionalLight("#ffffff", 3.2);
    sun.position.set(3, 10, 6);
    this.scene.add(sun, this.sky);
    setAnisotropy(this.renderer.capabilities.getMaxAnisotropy());
    const { signal } = this.away;
    box.addEventListener("pointermove", (event) => this.point(event), { signal });
    box.addEventListener("pointerleave", () => this.point(undefined), { signal });
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    const size = new ResizeObserver(() => this.fit());
    const sight = new IntersectionObserver((entries) => {
      this.seen = entries.at(-1)!.isIntersecting;
      this.last = 0;
      this.wake();
    });
    size.observe(box);
    sight.observe(box);
    this.watchers = [size, sight];
  }

  private point(event: PointerEvent | undefined): void {
    this.pointer = event && this.placeOf(event.clientX, event.clientY);
  }
  private placeOf(x: number, y: number): THREE.Vector2 {
    const { left, top, width, height } = this.box.getBoundingClientRect();
    return new THREE.Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2);
  }

  private fit(): void {
    const { clientWidth: width, clientHeight: height } = this.box;
    if (!width || !height) return;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height)), MOST_SIDE / Math.max(width, height)),
    );
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.wake();
  }

  /** Asks for one more picture, unless one is already on its way. */
  wake(): void {
    if (!this.frame && this.seen && !document.hidden) this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number): void {
    this.frame = 0;
    const { shown } = this;
    if (!shown || !this.box.clientWidth) return;
    water.uSurfaceY.value = shown.surface;
    if (this.playing) {
      if (this.last) shown.update(Math.min(LONGEST_FRAME, (time - this.last) / 1000));
      this.last = time;
    }
    const { p, yaw } = shown.heart();
    this.way += Math.atan2(Math.sin(yaw - this.way), Math.cos(yaw - this.way)) * (this.playing ? FOLLOW : 0);
    this.stand(p, shown.stand);
    this.renderer.render(this.scene, this.camera);
    if (this.playing) this.wake();
  }

  /** Puts the camera beside the animal, turned, tipped, zoomed and moved as the view asks. */
  private stand(at: THREE.Vector3, { from, reach }: Stand): void {
    const { yaw, tilt, zoom, panX, panY } = this.view;
    const { clientWidth: width, clientHeight: height } = this.box;
    const away = from.length() * Math.max(1, 1 / this.camera.aspect);
    const side = THREE.MathUtils.clamp(-yaw * RADIANS, -reach, reach) + Math.atan2(from.x, from.z);
    const high = THREE.MathUtils.clamp(Math.asin(from.y / from.length()) - tilt * RADIANS, -STEEPEST, STEEPEST);
    this.camera.position
      .set(Math.sin(side) * Math.cos(high), Math.sin(high), Math.cos(side) * Math.cos(high))
      .applyAxisAngle(UP, this.way)
      .multiplyScalar(away)
      .add(at);
    this.camera.lookAt(at);
    this.camera.zoom = zoom;
    this.camera.setViewOffset(width, height, -panX, -panY, width, height);
  }

  /** Shows an animal. Resolves to false when another was asked for meanwhile. */
  async show(id: string, count?: number): Promise<boolean> {
    this.asked += 1;
    const mine = this.asked;
    const next = await this.make(id, count);
    if (mine !== this.asked) {
      next.dispose();
      return false;
    }
    this.shown?.dispose();
    this.shown = next;
    this.scene.add(next.group);
    this.scene.environment = this.around[next.air ? "air" : "water"].texture;
    this.sky.color.set(next.air ? "#ffffff" : "#dff4ff");
    this.sky.groundColor.set(next.air ? "#6b6862" : "#4a6a70");
    this.sky.intensity = next.air ? 1 : 1.8;
    this.way = next.heart().yaw;
    this.last = 0;
    this.wake();
    return true;
  }

  private make(id: string, count?: number): Promise<Shown> {
    if (PETS.some((pet) => pet.id === id)) return this.pet(id);
    if (FLYERS.some((flyer) => flyer.id === id)) return Promise.resolve(this.flyers(id, count));
    return this.swimmers(id, count);
  }

  private async swimmers(id: string, count?: number): Promise<Shown> {
    const kind = Object.hasOwn(SPECIES, id) ? SPECIES[id] : undefined;
    if (!kind) throw new Error(`There is no animal called "${id}"`);
    const several = count ?? 1;
    const size: [number, number, number] = several > 1 ? [7, 3.6, 4] : [12, 6, 8];
    const tank = await Tank.open({ animals: { [id]: several }, size, unitsPerCm: (several > 1 ? 1.5 : 2.6) / kind.cm });
    const shoal = tank.shoals[0];
    const first = shoal.fish[0];
    const middle = follow(shoal.fish);
    const from = new THREE.Vector3(0.6, 1, 6);
    const stepBack = (): void => void (several > 1 && from.setLength(THREE.MathUtils.clamp(2.6 + middle.spread * 1.9, 4.2, 9)));
    if (several > 1) from.set(0.1, 0.16, 1);
    stepBack();
    return {
      group: tank.group,
      stand: { from, reach: Infinity },
      surface: size[1] * 1.04,
      update: (seconds) => {
        tank.update(seconds);
        middle.step(Math.min(1, seconds * 2));
        stepBack();
      },
      heart: () => (several > 1 ? { p: middle.p, yaw: 0 } : first),
      startle: (ray) => {
        if (ray) tank.touch(ray);
        else for (let i = 0; i < shoal.fish.length; i++) shoal.poke(i, this.camera.position);
      },
      dispose: () => tank.dispose(),
    };
  }

  private async pet(id: string): Promise<Shown> {
    const kind = PETS.find((one) => one.id === id)!;
    const pet = await Pet.open(id, { unitsPerCm: 2 / kind.cm });
    const p = new THREE.Vector3();
    return {
      group: pet.group,
      // a head made from a photograph is seen from in front
      stand: { from: new THREE.Vector3(0, 0.3, 6.2), reach: kind.flat ? 0.7 : Infinity },
      surface: 1e4,
      air: true,
      update: (seconds) => pet.update(seconds, this.watched()),
      heart: () => ({ p, yaw: 0 }),
      startle: () => pet.startle(),
      dispose: () => pet.dispose(),
    };
  }
  /** The place under the pointer, some way in front of the head. */
  private watched(): THREE.Vector3 | undefined {
    if (!this.pointer) return undefined;
    const eye = this.camera.position;
    const ahead = new THREE.Vector3(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera).sub(eye).normalize();
    return ahead.multiplyScalar(eye.length() * 0.75).add(eye);
  }

  private flyers(id: string, count?: number): Shown {
    const kind = FLYERS.find((one) => one.id === id)!;
    const cloud = id === "midges";
    const strider = id === "waterstrider";
    const flyers = new Flyers(id, {
      n: (count ?? 1) * (cloud ? 60 : 1),
      unitsPerCm: (cloud ? 0.05 : strider ? 1.2 : 1.5) / kind.cm,
      range: cloud ? [1.2, 0.8, 1] : (count ?? 1) > 1 ? [2, 0.6, 1.6] : [0.6, 0.2, 0.5],
    });
    const p = new THREE.Vector3();
    return {
      group: flyers.group,
      stand: { from: strider ? new THREE.Vector3(0, 4, 6) : new THREE.Vector3(0, 1.2, 6.8), reach: Infinity },
      air: true,
      surface: 0, // water striders stand on it
      update: (seconds) => flyers.update(seconds, this.camera.position.y),
      heart: () => ({ p, yaw: 0 }),
      startle: () => flyers.startle(),
      dispose: () => flyers.dispose(),
    };
  }

  /** Turns, tips, zooms and moves the view. */
  look(view: View): void {
    this.view = view;
    this.wake();
  }
  /** Startles every animal, or only the one at a point of the page. */
  startle(x?: number, y?: number): void {
    let ray: THREE.Ray | undefined;
    if (x !== undefined && y !== undefined) {
      const caster = new THREE.Raycaster();
      caster.setFromCamera(this.placeOf(x, y), this.camera);
      ray = caster.ray;
    }
    this.shown?.startle(ray);
    this.wake();
  }
  play(on: boolean): void {
    this.playing = on;
    this.last = 0;
    this.wake();
  }
  dispose(): void {
    this.asked += 1;
    cancelAnimationFrame(this.frame);
    this.frame = -1; // nothing is drawn after this
    this.away.abort();
    for (const watcher of this.watchers) watcher.disconnect();
    this.shown?.dispose();
    for (const target of Object.values(this.around)) target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
