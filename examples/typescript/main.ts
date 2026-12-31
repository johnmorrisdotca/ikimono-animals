import { type Animal, animal, type Sourced } from "@johnmorrisdotca/ikimono-animals";
import type { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/element";
import { Tank, type TankOptions } from "@johnmorrisdotca/ikimono-animals/three";

const depthOf = (one: Animal): Sourced<[number, number]> | undefined => one.facts.depth;
const reef: TankOptions = { animals: { clownfish: 6, bluetang: 3 }, seed: "reef" };

export const depth = depthOf(animal("clownfish")!)?.value[1];
export const open = (): Promise<Tank> => Tank.open(reef);
export const pauseAll = (): void => {
  for (const view of document.querySelectorAll<IkimonoAnimal>("ikimono-animal")) view.pause();
};
