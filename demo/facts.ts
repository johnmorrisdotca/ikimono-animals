// The facts of one animal and what it is made from, as lines for a list. Each figure links to the page it was read on.
import type { Animal, Credit, Sourced } from "../src/index.ts";
import { type Language, type Word, WORDS } from "./words.ts";

export interface Line {
  label: string;
  text: string;
  /** The page it comes from, and the words of the link. */
  link?: { href: string; text: string };
  note?: string;
}

const LICENCES: Record<Credit["licence"], string> = { "CC0-1.0": "CC0", "CC-BY-4.0": "CC BY 4.0" };
/** Lengths of two metres and more in metres, the rest in centimetres. */
export const lengthOf = (cm: number): string => (cm >= 200 ? `${Math.round(cm) / 100} m` : `${cm} cm`);

export function factsOf(one: Animal, lang: Language): Line[] {
  const word = (key: Word): string => WORDS[lang][key];
  const lines: Line[] = [];
  const add = <T>(label: Word, fact: Sourced<T> | undefined, text: (value: T) => string): void => {
    if (fact) lines.push({ label: word(label), text: text(fact.value), link: { href: fact.source, text: word("source") } });
  };
  const { longest, wingspan, depth, temperature, oldest, status } = one.facts;
  add("longest", longest, (cm) => (longest!.measure ? `${lengthOf(cm)} (${word(longest!.measure)})` : lengthOf(cm)));
  add("wingspan", wingspan, lengthOf);
  add("depth", depth, ([from, to]) => `${from}–${to} m`);
  add("temperature", temperature, ([from, to]) => `${from}–${to} °C`);
  add("oldest", oldest, (years) => word("years").replace("{n}", String(years)));
  add("status", status, (value) => word(value));
  return lines;
}

export function creditsOf(one: Animal, lang: Language): Line[] {
  const word = (key: Word): string => WORDS[lang][key];
  if (!one.credits.length) return [{ label: word("madeFrom"), text: word("drawn") }];
  return one.credits.map(({ by, licence, url, note }) => ({
    label: word("madeFrom"),
    text: by ? `${word("by").replace("{who}", () => by)}, ${LICENCES[licence]}` : LICENCES[licence],
    link: { href: url, text: word("source") },
    note,
  }));
}

/** The lines as rows of a `<dl>`. */
export function rowsOf(lines: Line[]): HTMLElement[] {
  return lines.map(({ label, text, link, note }) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const value = document.createElement("dd");
    term.textContent = label;
    value.append(text);
    if (link) {
      const source = Object.assign(document.createElement("a"), { href: link.href, textContent: link.text });
      value.append(" · ", source);
    }
    if (note) value.append(Object.assign(document.createElement("small"), { textContent: note, lang: "en" }));
    row.append(term, value);
    return row;
  });
}
