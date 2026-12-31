/** Animals that live on land. So far each is only a head: whole bodies come later. */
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
export const PETS: readonly PetKind[] = [
  { id: "cat", name: "Cat", latin: "Felis catus", group: "Pets", cm: 10, part: "head", flat: true },
  { id: "tabbycat", name: "Tabby cat", latin: "Felis catus", group: "Pets", cm: 10, part: "head" },
  { id: "goldenretriever", name: "Golden retriever", latin: "Canis familiaris", group: "Pets", cm: 20, part: "head", flat: true },
];
