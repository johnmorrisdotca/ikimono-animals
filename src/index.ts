// The list of animals, with names, sourced facts and picture credits. Needs neither three.js nor a browser.
import { CATALOGUE } from "./catalogue.data.ts";

/**
 * A number or word from outside, with the page it was read on.
 *
 * @example
 * ```ts
 * import { animal, type Sourced } from "@johnmorrisdotca/ikimono-animals";
 *
 * const depth: Sourced<[number, number]> | undefined = animal("clownfish")?.facts.depth;
 * console.log(depth?.value, depth?.source);
 * ```
 */
export interface Sourced<T> {
  value: T;
  source: string;
}
/**
 * What a published length measures.
 *
 * @example
 * ```ts
 * import { animal, type Measure } from "@johnmorrisdotca/ikimono-animals";
 *
 * const measure: Measure | undefined = animal("greatwhite")?.facts.longest?.measure;
 * console.log(measure);
 * ```
 */
export type Measure = "total" | "standard" | "fork" | "carapace length" | "carapace width" | "width" | "body" | "shell" | "mantle";
/**
 * The sourced facts of one animal. What has no source is left out.
 *
 * @example
 * ```ts
 * import { animal, type Facts } from "@johnmorrisdotca/ikimono-animals";
 *
 * const facts: Facts = animal("greatwhite")!.facts;
 * console.log(facts.longest?.value, facts.status?.value);
 * ```
 */
export interface Facts {
  /** The longest one on record, in centimetres. */
  longest?: Sourced<number> & { measure?: Measure };
  /** From wing tip to wing tip, in centimetres. */
  wingspan?: Sourced<number>;
  /** Depths it lives at, in metres. */
  depth?: Sourced<[number, number]>;
  /** Water temperatures it lives in, in degrees C. */
  temperature?: Sourced<[number, number]>;
  /** The greatest age on record, in years. */
  oldest?: Sourced<number>;
  /** How threatened it is on the IUCN Red List, and the day that was read. */
  status?: Sourced<Status> & { read: string };
}
/**
 * How threatened an animal is, in the words of the IUCN Red List.
 *
 * @example
 * ```ts
 * import { ANIMALS, type Status } from "@johnmorrisdotca/ikimono-animals";
 *
 * const status: Status = "critically endangered";
 * console.log(ANIMALS.filter((one) => one.facts.status?.value === status).length);
 * ```
 */
export type Status = "least concern" | "near threatened" | "vulnerable" | "endangered" | "critically endangered" | "data deficient";
/**
 * Whose photograph or scan an animal is made from.
 *
 * @example
 * ```ts
 * import { animal, type Credit } from "@johnmorrisdotca/ikimono-animals";
 *
 * const credits: Credit[] = animal("clownfish")!.credits;
 * console.log(credits[0].by, credits[0].licence);
 * ```
 */
export interface Credit {
  by?: string;
  licence: "CC0-1.0" | "CC-BY-4.0";
  url: string;
  /** what was taken from it or changed */
  note?: string;
}
/**
 * One animal of the list: its names, its group, its facts and the credits for its picture.
 *
 * @example
 * ```ts
 * import { type Animal, animal } from "@johnmorrisdotca/ikimono-animals";
 *
 * const manta: Animal | undefined = animal("manta");
 * console.log(manta?.name.en, manta?.name.ja, manta?.latin);
 * ```
 */
export interface Animal {
  id: string;
  name: { en: string /** left out when no source gives one */; ja?: string };
  /** The page that gives the Japanese name. */
  nameSource?: string;
  latin: string;
  group: { en: string; ja: string };
  /** The water it lives in, or `none` for an animal of the land. */
  water: "salt" | "fresh" | "brackish" | "none";
  /** How much of the animal there is so far. Left out, it is whole. */
  part?: "head";
  facts: Facts;
  credits: Credit[];
}

/**
 * Every animal of the package.
 *
 * @example
 * ```ts
 * import { ANIMALS } from "@johnmorrisdotca/ikimono-animals";
 *
 * console.log(ANIMALS.length);
 * console.log(ANIMALS[0].name.en);
 * ```
 */
export const ANIMALS: readonly Animal[] = CATALOGUE;
const byId = new Map(ANIMALS.map((a) => [a.id, a]));
/**
 * One animal by its id.
 *
 * @param id - Such as `clownfish`.
 * @returns The animal, or `undefined` for an id the package does not have.
 * @example
 * ```ts
 * import { animal } from "@johnmorrisdotca/ikimono-animals";
 *
 * console.log(animal("greatwhite")?.name.en);
 * console.log(animal("dragon"));
 * ```
 */
export const animal = (id: string): Animal | undefined => byId.get(id);
const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/**
 * Finds animals by any part of an English, Japanese or Latin name, or of a group. Hiragana finds katakana.
 *
 * @param text - One or more words. Every word has to match.
 * @returns The animals found, in the order of the list. Every animal for an empty text.
 * @example
 * ```ts
 * import { search } from "@johnmorrisdotca/ikimono-animals";
 *
 * console.log(search("くじら").map((one) => one.name.en));
 * console.log(search("great shark").length);
 * ```
 */
export function search(text: string): Animal[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [...ANIMALS];
  return ANIMALS.filter((a) => {
    const all = plain([a.id, a.name.en, a.name.ja ?? "", a.latin, a.group.en, a.group.ja].join(" "));
    return words.every((w) => all.includes(w));
  });
}
