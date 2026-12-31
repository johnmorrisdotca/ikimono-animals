// The list of animals, with names, sourced facts and picture credits. Needs neither three.js nor a browser.
import { CATALOGUE } from "./catalogue.data.ts";

/** A number or word from outside, with the page it was read on. */
export interface Sourced<T> {
  value: T;
  source: string;
}
/** What a published length measures. */
export type Measure = "total" | "standard" | "fork" | "carapace length" | "carapace width" | "width" | "body" | "shell" | "mantle";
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
export type Status = "least concern" | "near threatened" | "vulnerable" | "endangered" | "critically endangered" | "data deficient";
/** Whose photograph or scan an animal is made from. */
export interface Credit {
  by?: string;
  licence: "CC0-1.0" | "CC-BY-4.0";
  url: string;
  /** what was taken from it or changed */
  note?: string;
}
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

/** Every animal of the package. */
export const ANIMALS: readonly Animal[] = CATALOGUE;
const byId = new Map(ANIMALS.map((a) => [a.id, a]));
/** One animal by its id, such as `clownfish`. */
export const animal = (id: string): Animal | undefined => byId.get(id);
const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** Finds animals by any part of an English, Japanese or Latin name, or of a group. Hiragana finds katakana. */
export function search(text: string): Animal[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [...ANIMALS];
  return ANIMALS.filter((a) => {
    const all = plain([a.id, a.name.en, a.name.ja ?? "", a.latin, a.group.en, a.group.ja].join(" "));
    return words.every((w) => all.includes(w));
  });
}
