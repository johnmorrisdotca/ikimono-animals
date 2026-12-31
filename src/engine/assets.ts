import * as THREE from "three";

let base = new URL("../assets/", import.meta.url).href;
/**
 * Says where the pictures and meshes are. Left alone, they come from the package's own `assets` folder. Call it before the first animal
 * loads.
 *
 * @param url - The folder's address, such as `/animals/`.
 * @example
 * ```ts
 * import { assetUrl, setAssetBase } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * setAssetBase("/animals/");
 * console.log(assetUrl("fish/manta.webp"));
 * ```
 */
export function setAssetBase(url: string) {
  base = url.endsWith("/") ? url : `${url}/`;
}
/**
 * The full address of one of the package's files.
 *
 * @param path - Such as `fish/manta.webp`.
 * @returns The address.
 * @example
 * ```ts
 * import { assetUrl, setAssetBase } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * setAssetBase("https://example.com/animals");
 * console.log(assetUrl("fish/manta.webp"));
 * ```
 */
export const assetUrl = (path: string) => base + path;

/**
 * Ways to load a file, for a page that loads its own things too and wants one loader for all. Paths are such as `fish/queen.webp`.
 *
 * @example
 * ```ts no-run
 * import { type Files, lendFiles } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * declare const mine: Files;
 * lendFiles(mine);
 * ```
 */
export interface Files {
  texture: typeof texture;
  json: typeof json;
  meshBytes: typeof meshBytes;
  scanGeometry: typeof scanGeometry;
}
let lent: Files | null = null;
/**
 * Lets the animals load their files with your functions. Call it before the first animal loads.
 *
 * @param f - Your functions.
 * @example
 * ```ts no-run
 * import { type Files, lendFiles } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * declare const mine: Files;
 * lendFiles(mine);
 * ```
 */
export function lendFiles(f: Files) {
  lent = f;
}

export interface ScanMesh {
  geometry: THREE.BufferGeometry;
  map: THREE.Texture;
  normalMap?: THREE.Texture;
  height: number;
}

/**
 * How many files were asked for and how many have arrived, for a loading screen. Set `change` to hear of each.
 *
 * @example
 * ```ts
 * import { arrivals } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * arrivals.change = () => console.log(`${arrivals.done} of ${arrivals.started}`);
 * console.log(arrivals.started);
 * ```
 */
export const arrivals = { started: 0, done: 0, change: null as (() => void) | null };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Fetches something and tries again on a weak connection. A file that stops moving for too long counts as failed. */
async function arrive<T>(get: () => Promise<T>): Promise<T> {
  arrivals.started++;
  try {
    for (let i = 0; ; i++)
      try {
        return await Promise.race([
          get(),
          wait(25000).then(() => {
            throw new Error("This file took too long to load");
          }),
        ]);
      } catch (e) {
        if (i === 2) throw e;
        await wait(500 * (i + 1));
      }
  } finally {
    arrivals.done++;
    arrivals.change?.();
  }
}
/** Loads each thing once, but forgets a failure, so it can be asked for again. */
function once<T>(cache: Map<string, Promise<T>>, key: string, get: () => Promise<T>) {
  let p = cache.get(key);
  if (!p) {
    p = get();
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return p;
}
const jsonCache = new Map<string, Promise<unknown>>();
/**
 * Loads one of the package's JSON files. A second request for the same file is answered from memory.
 *
 * @param path - Such as `fish/queen.json`.
 * @returns What the file holds.
 * @example
 * ```ts no-run
 * import { json } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const mesh = await json<Record<string, unknown>>("fish/queen.json");
 * console.log(Object.keys(mesh));
 * ```
 */
export const json = <T>(path: string): Promise<T> =>
  lent
    ? lent.json<T>(path)
    : (once(jsonCache, path, () =>
        arrive(() =>
          fetch(assetUrl(path)).then((r) => {
            if (!r.ok) throw new Error(`Could not load ${path}: ${r.status}`);
            return r.json();
          }),
        ),
      ) as Promise<T>);

const texLoader = new THREE.TextureLoader();
const texCache = new Map<string, Promise<THREE.Texture>>();
const geoCache = new Map<string, Promise<THREE.BufferGeometry>>();
/**
 * The filtering that `setAnisotropy` set, 8 to begin with.
 *
 * @example
 * ```ts
 * import { maxAnisotropy } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * console.log(maxAnisotropy);
 * ```
 */
export let maxAnisotropy = 8;
/**
 * Sets the sharpest filtering your renderer offers, for animals seen at an angle. Call it before the first one loads.
 *
 * @param n - What the renderer can do, up to 16.
 * @example
 * ```ts no-run
 * import { setAnisotropy } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * declare const renderer: import("three").WebGLRenderer;
 * setAnisotropy(renderer.capabilities.getMaxAnisotropy());
 * ```
 */
export const setAnisotropy = (n: number) => {
  maxAnisotropy = n;
};

/**
 * Loads a picture as a three.js texture, once for each set of options.
 *
 * @param path - Such as `fish/queen.webp`.
 * @param o - `srgb: false` for data such as normals, `repeat` to tile it, `flipY` to turn it over.
 * @returns The texture. It is shared, so do not dispose of it.
 * @example
 * ```ts no-run
 * import { texture } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const skin = await texture("fish/queen.webp");
 * console.log(skin.anisotropy);
 * ```
 */
export function texture(path: string, o: { srgb?: boolean; repeat?: boolean; flipY?: boolean } = {}): Promise<THREE.Texture> {
  if (lent) return lent.texture(path, o);
  const key = path + JSON.stringify(o);
  return once(texCache, key, () =>
    arrive(() => texLoader.loadAsync(assetUrl(path))).then((t) => {
      t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.flipY = o.flipY ?? false;
      t.anisotropy = maxAnisotropy;
      return t;
    }),
  );
}

/**
 * Loads the bytes of a scanned mesh. Meshes travel as base64 inside JSON, so any plain web host can serve them.
 *
 * @param name - The scan's name.
 * @returns The bytes.
 * @example
 * ```ts no-run
 * import { meshBytes } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const bytes = await meshBytes("../packs/exuma-pigs/pig");
 * console.log(bytes.byteLength);
 * ```
 */
export const meshBytes = (name: string): Promise<ArrayBuffer> =>
  lent
    ? lent.meshBytes(name)
    : arrive(() =>
        fetch(assetUrl(`scenery/${name}.mesh.json`)).then(async (r) => {
          if (!r.ok) throw new Error(`Could not load ${name}: ${r.status}`);
          const s = atob(((await r.json()) as { b: string }).b);
          const u = new Uint8Array(s.length);
          for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
          return u.buffer;
        }),
      );

/**
 * Loads the shape of a scan. The compact format holds a header, the index, the positions as int16, the texture places as uint16 and the
 * normals as int8.
 *
 * @param name - The scan's name.
 * @returns The geometry. It is shared, so do not dispose of it.
 * @example
 * ```ts no-run
 * import { scanGeometry } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const shape = await scanGeometry("../packs/exuma-pigs/pig");
 * console.log(shape.index?.count);
 * ```
 */
export function scanGeometry(name: string): Promise<THREE.BufferGeometry> {
  if (lent) return lent.scanGeometry(name);
  return once(geoCache, name, () =>
    meshBytes(name).then((b) => {
      const [n, ni, bytes] = new Uint32Array(b, 0, 4);
      const pad = (x: number) => x + ((4 - (x % 4)) % 4);
      let o = 16;
      const index = bytes === 2 ? new Uint16Array(b, o, ni) : new Uint32Array(b, o, ni);
      o += pad(index.byteLength);
      const pos = new Int16Array(b, o, n * 3);
      o += pad(pos.byteLength);
      const uv = new Uint16Array(b, o, n * 2);
      o += pad(uv.byteLength);
      const nor = new Int8Array(b, o, n * 3);
      const g = new THREE.BufferGeometry();
      g.setIndex(new THREE.BufferAttribute(index, 1));
      g.setAttribute(
        "position",
        new THREE.BufferAttribute(
          Float32Array.from(pos, (v) => v / 32000),
          3,
        ),
      );
      g.setAttribute(
        "normal",
        new THREE.BufferAttribute(
          Float32Array.from(nor, (v) => v / 127),
          3,
        ),
      );
      g.setAttribute(
        "uv",
        new THREE.BufferAttribute(
          Float32Array.from(uv, (v) => v / 65535),
          2,
        ),
      );
      g.computeBoundingBox();
      g.computeBoundingSphere();
      return g;
    }),
  );
}

/**
 * Loads a scan whole: its shape, its colours and, if asked, its normals.
 *
 * @param name - The scan's name.
 * @param withNormal - Whether it has a normal map to load too.
 * @returns The parts of the scan and its height.
 * @example
 * ```ts no-run
 * import { scan } from "@johnmorrisdotca/ikimono-animals/engine";
 *
 * const crab = await scan("../packs/crustaceans/crab", true);
 * console.log(crab.height);
 * ```
 */
export async function scan(name: string, withNormal = false): Promise<ScanMesh> {
  const [geometry, map, normalMap] = await Promise.all([
    scanGeometry(name),
    texture(`scenery/${name}.webp`),
    withNormal ? texture(`scenery/${name}_n.webp`, { srgb: false }) : Promise.resolve(undefined),
  ]);
  return { geometry, map, normalMap, height: geometry.boundingBox!.max.y };
}
