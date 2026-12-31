// The element: `<ikimono-animal animal="clownfish">` in any page. The picture first, then, once it is on screen and the browser can draw 3D, the living animal in
// its place. three.js is loaded only then. Importing this file defines the element; on a server it does nothing.
import { FLYERS } from "./air/list.ts";
import { CSS } from "./element/css.ts";
import { PETS } from "./pets/list.ts";
import type { View } from "./view.ts";
import type { Viewer } from "./viewer.ts";

export type { View };

/** The name of the element. */
const TAG = "ikimono-animal";
const FIRST = "clownfish";
/** How long a view out of sight keeps its 3D canvas. A browser allows only a few at a time. */
const RELEASE_MS = 30_000;
/** A press that moves less than this many pixels is a tap. */
const TAP = 6;
const KEY_STEP = 10;
const LEVEL: View = { yaw: 0, tilt: 0, zoom: 1, panX: 0, panY: 0 };

/** How to dress each element that is in a page now. */
const live = new Set<() => void>();
let base = new URL("./assets/", import.meta.url).href;
/**
 * Says where the pictures and meshes are, for every `<ikimono-animal>`. Left alone, they come from `assets/` beside this module, which works from a CDN. A
 * bundler moves the code, so copy the package's `dist/assets` to your public folder and name it here.
 *
 * @param url - The folder's address, such as `/animals/`.
 * @example
 * ```ts
 * import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";
 *
 * setAssetBase("/animals/");
 * ```
 */
export function setAssetBase(url: string): void {
  base = url.endsWith("/") ? url : `${url}/`;
  for (const dress of live) dress();
}

const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;
/** Water behind what swims, sky behind what flies, a room behind a pet. */
const groundOf = (id: string): string =>
  PETS.some((pet) => pet.id === id) ? "room" : FLYERS.some((flyer) => flyer.id === id) ? "sky" : "water";
const GROUNDS = ["water", "sky", "room", "none"];

/**
 * One living animal in a page. Its attributes are `animal` (an id, `clownfish` if left out), `count` (1 if left out), `background` (`water`, `sky`, `room`, `none` or a CSS
 * colour), `paused` and `label`. Drag it or use the arrow keys to look round it; tap the animal to startle it.
 *
 * It fires `ikimono-show` when the living animal is there and `ikimono-error` when it cannot be, both with `detail.animal`. The picture stays if there is no WebGL.
 *
 * @example
 * ```ts no-run
 * import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/element";
 *
 * const shark = new IkimonoAnimal();
 * shark.animal = "greatwhite";
 * document.body.append(shark);
 * ```
 */
export class IkimonoAnimal extends Base {
  /** The attributes the element follows. */
  static readonly observedAttributes = ["animal", "count", "background", "paused", "label", "lang"];
  private viewer: Viewer | undefined;
  private watch: IntersectionObserver | undefined;
  private away: AbortController | undefined;
  private release: ReturnType<typeof setTimeout> | undefined;
  private own: View = LEVEL;
  private driven: View | undefined;
  private wanted = 0;
  private readonly redress = (): void => this.dress();
  /** What the page or the visitor asked for. Left undefined, it moves unless the visitor prefers less motion. */
  private choice: boolean | undefined;

  /** The id of the animal. Setting it changes the attribute. */
  get animal(): string {
    return this.getAttribute("animal") || FIRST;
  }
  set animal(id: string) {
    this.setAttribute("animal", id);
  }
  /** Whether it is moving. */
  get playing(): boolean {
    return this.choice ?? !(this.hasAttribute("paused") || matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  connectedCallback(): void {
    if (!this.shadowRoot) {
      const style = document.createElement("style");
      const picture = document.createElement("img");
      const stage = document.createElement("div");
      style.textContent = CSS;
      picture.alt = "";
      picture.setAttribute("part", "picture");
      stage.className = "stage";
      stage.setAttribute("part", "stage");
      stage.append(picture);
      this.attachShadow({ mode: "open" }).append(style, stage);
    }
    this.away = new AbortController();
    if (!this.hasAttribute("tabindex")) this.tabIndex = 0;
    this.gestures(this.away.signal);
    this.watch = new IntersectionObserver((entries) => this.sight(entries.at(-1)!.isIntersecting));
    this.watch.observe(this);
    live.add(this.redress);
    this.dress();
  }
  disconnectedCallback(): void {
    live.delete(this.redress);
    this.away?.abort();
    this.watch?.disconnect();
    this.letGo();
  }
  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after || !this.shadowRoot || !this.isConnected) return;
    if (name === "paused") {
      this.choice = undefined;
      this.viewer?.play(this.playing);
      return;
    }
    this.dress();
    if ((name === "animal" || name === "count") && this.viewer) void this.show();
  }

  /** Starts it moving. */
  play(): void {
    this.choice = true;
    this.viewer?.play(true);
  }
  /** Holds it still. Nothing is drawn while it is still. */
  pause(): void {
    this.choice = false;
    this.viewer?.play(false);
  }
  /** Startles every animal in the view, as a tap startles one. A view that is still starts moving. */
  startle(): void {
    if (!this.playing) this.play();
    this.viewer?.startle();
  }
  /**
   * Lets a page choose the view, as Kazoku UI's `<kazoku-view-controls>` reports it. The element's own drag and arrow keys then stand down.
   * `null` gives them back.
   */
  drive(view: View | null): void {
    this.driven = view ?? undefined;
    this.viewer?.look(this.driven ?? this.own);
  }

  /** The picture, the ground behind it and the name for a screen reader. */
  private dress(): void {
    const stage = this.shadowRoot!.querySelector<HTMLElement>(".stage")!;
    const picture = stage.querySelector("img")!;
    const { animal } = this;
    const asked = this.getAttribute("background") || groundOf(animal);
    const named = GROUNDS.includes(asked);
    stage.dataset.ground = named ? asked : "own";
    stage.style.background = named ? "" : asked;
    const address = `${base}fish/${encodeURIComponent(animal)}.webp`;
    if (picture.src !== address) picture.src = address;
    if (!this.hasAttribute("role")) this.setAttribute("role", "img");
    void this.name(animal);
  }
  private async name(id: string): Promise<void> {
    let label = this.getAttribute("label");
    if (!label) {
      const { animal } = await import("./index.ts");
      const found = animal(id);
      const japanese = (this.closest("[lang]") as HTMLElement | null)?.lang.toLowerCase().startsWith("ja");
      label = found ? (japanese && found.name.ja) || found.name.en : id;
    }
    if (id === this.animal) this.setAttribute("aria-label", label);
  }

  private sight(seen: boolean): void {
    clearTimeout(this.release);
    if (!seen) this.release = setTimeout(() => this.letGo(), RELEASE_MS);
    else if (!this.viewer) void this.show();
  }
  private letGo(): void {
    clearTimeout(this.release);
    this.wanted += 1;
    this.viewer?.dispose();
    this.viewer = undefined;
    this.state("picture");
  }
  private state(view: "picture" | "loading" | "3d"): void {
    this.dataset.view = view;
  }
  private tell(name: string, animal: string, message?: string): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: { animal, message } }));
  }

  private async show(): Promise<void> {
    this.wanted += 1;
    const mine = this.wanted;
    const { animal } = this;
    this.state("loading");
    try {
      const [{ Viewer }, engine] = await Promise.all([import("./viewer.ts"), import("./engine/assets.ts")]);
      if (mine !== this.wanted) return;
      engine.setAssetBase(base);
      const stage = this.shadowRoot!.querySelector<HTMLElement>(".stage")!;
      this.viewer ??= new Viewer(stage);
      const { viewer } = this;
      viewer.play(this.playing);
      viewer.look(this.driven ?? this.own);
      const count = Math.round(Number(this.getAttribute("count")));
      const there = await viewer.show(animal, count > 0 ? count : undefined);
      if (!there || mine !== this.wanted) return;
      stage.append(viewer.canvas);
      this.dataset.shows = animal;
      this.state("3d");
      this.tell("ikimono-show", animal);
    } catch (error) {
      if (mine !== this.wanted) return;
      this.letGo();
      this.tell("ikimono-error", animal, error instanceof Error ? error.message : String(error));
    }
  }

  private gestures(signal: AbortSignal): void {
    let from: { x: number; y: number; view: View; id: number; moved: boolean } | undefined;
    this.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button === 0) from = { x: event.clientX, y: event.clientY, view: this.own, id: event.pointerId, moved: false };
      },
      { signal },
    );
    this.addEventListener(
      "pointermove",
      (event) => {
        if (from?.id !== event.pointerId) return;
        const x = event.clientX - from.x;
        const y = event.clientY - from.y;
        if (!from.moved && Math.hypot(x, y) < TAP) return;
        if (!from.moved && !this.driven) this.setPointerCapture(event.pointerId);
        from.moved = true;
        this.turn({ yaw: from.view.yaw + x * 0.5, tilt: from.view.tilt - y * 0.4 });
      },
      { signal },
    );
    this.addEventListener(
      "pointerup",
      (event) => {
        if (from?.id === event.pointerId && !from.moved && this.playing) this.viewer?.startle(event.clientX, event.clientY);
        from = undefined;
      },
      { signal },
    );
    this.addEventListener("pointercancel", () => (from = undefined), { signal });
    this.addEventListener(
      "keydown",
      (event) => {
        const step = { ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] }[event.key];
        if (!step || this.driven) return;
        event.preventDefault();
        this.turn({ yaw: this.own.yaw + step[0], tilt: this.own.tilt + step[1] });
      },
      { signal },
    );
  }
  private turn(next: { yaw: number; tilt: number }): void {
    if (this.driven) return;
    this.own = { ...this.own, yaw: next.yaw, tilt: Math.max(-80, Math.min(80, next.tilt)) };
    this.viewer?.look(this.own);
  }
}

if (globalThis.customElements && !customElements.get(TAG)) customElements.define(TAG, IkimonoAnimal);

declare global {
  interface HTMLElementTagNameMap {
    "ikimono-animal": IkimonoAnimal;
  }
}
