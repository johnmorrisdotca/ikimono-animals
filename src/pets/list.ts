/**
 * An animal that lives on land. So far each is only a head: whole bodies come later.
 *
 * @example
 * ```ts
 * import { PETS, type PetKind } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * const cat: PetKind = PETS[0];
 * console.log(cat.name, cat.part);
 * ```
 */
export interface PetKind {
  id: string;
  name: string;
  latin: string;
  group: string;
  /** width of the head it is drawn at, in centimetres */
  cm: number;
  /** how much of the animal there is */
  part: "head";
  /** made from a photograph, to be seen from in front */
  flat?: boolean;
}
/**
 * The pets that `Pet.open` can make.
 *
 * @example
 * ```ts
 * import { PETS } from "@johnmorrisdotca/ikimono-animals/three";
 *
 * console.log(PETS.map((one) => one.id));
 * ```
 */
export const PETS: readonly PetKind[] = [
  { id: "cat", name: "Cat", latin: "Felis catus", group: "Pets", cm: 10, part: "head", flat: true },
  { id: "tabbycat", name: "Tabby cat", latin: "Felis catus", group: "Pets", cm: 10, part: "head" },
  { id: "goldenretriever", name: "Golden retriever", latin: "Canis familiaris", group: "Pets", cm: 20, part: "head", flat: true },
];
