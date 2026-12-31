/**
 * The animals as living 3D models for a three.js scene: `Tank` for what swims, `Pet` for a pet and `Flyers` for birds and insects.
 *
 * @packageDocumentation
 */
import "./animals/index.ts";

export { type FlyerOptions, Flyers, type How, setNight } from "./air/flyers.ts";
export { FLYERS, type FlyerKind } from "./air/list.ts";
export { assetUrl, type Files, lendFiles, setAnisotropy, setAssetBase } from "./engine/assets.ts";
export { registerSpecies, SPECIES, type Species } from "./engine/species.ts";
export { lendWater, type PatchOptions, water } from "./engine/water.ts";
export { PETS, type PetKind } from "./pets/list.ts";
export { Pet, type PetOptions } from "./pets/pet.ts";
export { Tank, type TankOptions } from "./tank.ts";
