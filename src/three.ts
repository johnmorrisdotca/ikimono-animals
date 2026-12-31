// The animals as living 3D models. Needs three.js.
import './animals/index.ts';
export * from './engine/index.ts';
export { makeShoal } from './engine/shoal.ts';
export { Tank, type TankOptions } from './tank.ts';
export { Pet, type PetOptions } from './pets/pet.ts';
export { PETS, type PetKind } from './pets/list.ts';
export { type FlyerOptions, Flyers, type How, setNight } from './air/flyers.ts';
export { FLYERS, type FlyerKind } from './air/list.ts';
