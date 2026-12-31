/**
 * What the animals are built with, for making one of your own: shapes, movement, water and file loading.
 *
 * @packageDocumentation
 */
export {
  arrivals,
  assetUrl,
  type Files,
  lendFiles,
  json,
  maxAnisotropy,
  meshBytes,
  scan,
  scanGeometry,
  setAnisotropy,
  setAssetBase,
  texture,
} from "./assets.ts";
export { BODIES, type Body, bodyGeometry, fluke, hex, thinBody } from "./bodies.ts";
export { NOISE, PIXELS } from "./noise.ts";
export { type Fish, type Food, MAKERS, makeShoal, type Mood, Shoal, type World, suppleness, warm } from "./shoal.ts";
export { awakeOf } from "./awake.ts";
export { Field } from "./steer.ts";
export {
  type Model,
  type MoveContext,
  type Shape,
  type WaterType,
  SPECIES,
  SPECIES_LIST,
  type Species,
  registerSpecies,
} from "./species.ts";
export { AIR_GLSL, type PatchOptions, lendWater, patch, water, waterGlsl } from "./water.ts";
export type { Habitat, Kit } from "./habitat.ts";
