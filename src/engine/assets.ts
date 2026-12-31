import * as THREE from "three";

let base = new URL("../assets/", import.meta.url).href;
/** Says where the pictures and meshes are, such as `/animals/`. Left alone, they come from the package's own `assets` folder. Call it before the first animal loads. */
export function setAssetBase(url: string) {
  base = url.endsWith("/") ? url : `${url}/`;
}
/** The full address of one of the package's files. */
export const assetUrl = (path: string) => base + path;

/** Ways to load a file, for a page that loads its own things too and wants one loader for all. Paths are such as `fish/queen.webp`. */
export interface Files {
  texture: typeof texture;
  json: typeof json;
  meshBytes: typeof meshBytes;
  scanGeometry: typeof scanGeometry;
}
let lent: Files | null = null;
/** Lets the animals load their files with your functions. Call it before the first animal loads. */
export function lendFiles(f: Files) {
  lent = f;
}

export interface ScanMesh {
  geometry: THREE.BufferGeometry;
  map: THREE.Texture;
  normalMap?: THREE.Texture;
  height: number;
}

/** How much of the current scene has arrived, for the loading screen. */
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
export let maxAnisotropy = 8;
/** The sharpest filtering your renderer offers, for animals seen at an angle. Call it before the first one loads. */
export const setAnisotropy = (n: number) => {
  maxAnisotropy = n;
};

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

/** Meshes travel as base64 inside JSON, so any plain web host can serve them. */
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

/** Compact scan format: header, index, int16 position, uint16 uv, int8 normal. */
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

export async function scan(name: string, withNormal = false): Promise<ScanMesh> {
  const [geometry, map, normalMap] = await Promise.all([
    scanGeometry(name),
    texture(`scenery/${name}.webp`),
    withNormal ? texture(`scenery/${name}_n.webp`, { srgb: false }) : Promise.resolve(undefined),
  ]);
  return { geometry, map, normalMap, height: geometry.boundingBox!.max.y };
}
