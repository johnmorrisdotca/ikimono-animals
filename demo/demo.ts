import "@johnmorrisdotca/kazoku-ui/embed-panel/define";
import "@johnmorrisdotca/kazoku-ui/view-controls/define";
import { ANIMALS, type Animal, animal } from "../src/index.ts";
import { type IkimonoAnimal, setAssetBase, type View } from "../src/element.ts";
import { type Background, type Choice, embedCode, readChoice, sceneCode, writeChoice } from "./code.ts";
import { creditsOf, factsOf, lengthOf, rowsOf } from "./facts.ts";
import { filterBar, kindOf, nameOf } from "./filters.ts";
import { type Language, type Word, WORDS } from "./words.ts";

declare const __VERSION__: string;
declare const familyLanguage: (options: { id: string; words: typeof WORDS; onChange: (lang: Language) => void }) => { lang: Language };

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const pressed = (group: string, value: string): void => {
  for (const button of byId(group).querySelectorAll<HTMLButtonElement>("button"))
    button.setAttribute("aria-pressed", String((button.dataset.value ?? "") === value));
};
const asset = (path: string): string => new URL(`assets/${path}`, document.baseURI).href;
setAssetBase(asset(""));

const ids = ANIMALS.map((one) => one.id);
// An animal has an address of its own, manta/, and every page of the site can be opened under one.
const inPath = (): string | undefined => location.pathname.split("/").findLast((part) => ids.includes(part));
let choice: Choice = { ...readChoice(location.search, ids), ...(inPath() && { id: inPath()! }) };
let lang: Language = "en";
const word = (key: Word): string => WORDS[lang][key];
const chosen = (): Animal => animal(choice.id)!;

// The living animal, and the family's controls to turn it.
const scene = byId<IkimonoAnimal>("scene");
const controls = byId("turn") as HTMLElement & { front(): void; fit(): void; state: View };
controls.addEventListener("kazoku-viewchange", (event) => scene.drive((event as CustomEvent<View>).detail));
scene.addEventListener("ikimono-show", () => (byId("no3d").hidden = true));
scene.addEventListener("ikimono-error", () => (byId("no3d").hidden = false));

const slider = byId<HTMLInputElement>("count");
const isPet = (): boolean => kindOf(chosen()) === "land";
function settings(): void {
  const { count, background } = choice;
  byId("play").textContent = word(scene.playing ? "pause" : "play");
  byId("many").hidden = isPet();
  slider.value = String(count ?? 1);
  byId("count-now").textContent = slider.value;
  pressed("grounds", background ?? "");
}
function keepAddress(): void {
  const address = new URL(`${choice.id}/`, document.baseURI);
  address.search = location.search;
  address.searchParams.delete("animal");
  writeChoice(address.searchParams, choice);
  history.replaceState(history.state, "", address);
}
/** Puts what was chosen on the element. An attribute that did not change starts nothing. */
function present(): void {
  const { id, count, background } = choice;
  const wanted = { animal: id, count: isPet() ? undefined : count, background, label: nameOf(chosen(), lang) };
  for (const [name, value] of Object.entries(wanted)) {
    if (value === undefined) scene.removeAttribute(name);
    else if (scene.getAttribute(name) !== String(value)) scene.setAttribute(name, String(value));
  }
  const kind = kindOf(chosen());
  const code = sceneCode(choice, kind === "land" ? "looks" : kind === "air" ? "flies" : "swims");
  byId("import").textContent = code;
  byId("copy").setAttribute("data-family-copy", code);
  settings();
}
const change = (next: Partial<Choice>): void => {
  choice = { ...choice, ...next };
  present();
  keepAddress();
};
byId("play").addEventListener("click", () => {
  if (scene.playing) scene.pause();
  else scene.play();
  settings();
});
byId("startle").addEventListener("click", () => {
  scene.startle();
  settings();
});
byId("reset").addEventListener("click", () => {
  controls.front();
  controls.fit();
  change({ count: undefined, background: undefined });
});
slider.addEventListener("input", () => change({ count: slider.value === "1" ? undefined : Number(slider.value) }));
for (const button of byId("grounds").querySelectorAll<HTMLButtonElement>("button"))
  button.addEventListener("click", () => change({ background: (button.dataset.value || undefined) as Background | undefined }));

// The chooser: its cards scroll inside their own block, and the page stays where it is.
const grid = byId("cards");
const cards = [...grid.querySelectorAll<HTMLButtonElement>("button")];
const cardById = new Map(cards.map((card) => [card.dataset.value!, card]));
let visible = cards;
// The block's top edge always falls between two rows. Near the end of the list, room is added below so that it still can.
const bringIntoView = (): void => {
  const card = cardById.get(choice.id)!;
  if (card.hidden || !grid.clientHeight) return;
  grid.style.paddingBottom = "";
  const edge = visible[0].offsetTop;
  const least = card.offsetTop + card.offsetHeight + edge - grid.clientHeight;
  const top = least <= 0 ? 0 : (visible.find((one) => one.offsetTop - edge >= least) ?? card).offsetTop - edge;
  const room = grid.scrollHeight - grid.clientHeight;
  if (top > room) grid.style.paddingBottom = `${edge + top - room}px`;
  grid.scrollTop = top;
};
new ResizeObserver(bringIntoView).observe(grid);

function facts(): void {
  const one = chosen();
  const figures = factsOf(one, lang);
  const longest = one.facts.longest?.value;
  byId("facts-name").textContent = nameOf(one, lang);
  byId("summary").textContent = [one.latin, one.group[lang], longest && lengthOf(longest)].filter(Boolean).join(" · ");
  byId("facts").replaceChildren(
    ...rowsOf([
      { label: word("latin"), text: one.latin },
      { label: word("group"), text: one.group[lang] },
      ...(one.part ? [{ label: word("part"), text: word(one.part) }] : []),
      ...(figures.length ? figures : [{ label: word("longest"), text: word("noFacts") }]),
      ...creditsOf(one, lang),
    ]),
  );
}
function choose(id: string): void {
  choice = { ...choice, id };
  for (const card of cards) card.setAttribute("aria-pressed", String(card.dataset.value === id));
  bringIntoView();
  present();
  facts();
}
for (const card of cards)
  card.addEventListener("click", () => {
    choose(card.dataset.value!);
    keepAddress();
  });

const bar = filterBar((results) => {
  visible = results.map((one) => cardById.get(one.id)!);
  const shown = new Set(visible);
  for (const card of cards) card.hidden = !shown.has(card);
  grid.append(...visible);
  grid.style.paddingBottom = "";
  grid.scrollTop = 0;
  grid.closest("aside")!.hidden = !results.length;
  bringIntoView();
});
addEventListener(
  "popstate",
  () => {
    choice = { ...readChoice(location.search, ids), id: inPath() ?? choice.id };
    bar.restore();
    choose(choice.id);
  },
  true,
);
document.addEventListener("family-tab", (event) => {
  if ((event as CustomEvent<{ tab: string }>).detail.tab === "browse" && !inPath()) keepAddress();
});

function sources(): void {
  byId("source-cards").replaceChildren(
    ...ANIMALS.map((one) => {
      const card = Object.assign(document.createElement("article"), { className: "fam-panel" });
      const list = document.createElement("dl");
      list.append(...rowsOf([...creditsOf(one, lang), ...factsOf(one, lang)]));
      card.append(Object.assign(document.createElement("h3"), { textContent: nameOf(one, lang) }), list);
      return card;
    }),
  );
}

// The embed panel on the "use" tab.
interface Context {
  kind: string;
  size: number;
  preview: boolean;
}
type Credits = (string | { text: string; href: string })[];
const panel = byId("panel") as HTMLElement & {
  items: { id: string; label: string }[];
  value: string;
  openHref: string;
  credits: () => Credits;
  generate: (context: Context) => string;
  preview: (context: Context) => Node;
  update(): void;
};
const picked = (): Choice => (panel.value && panel.value !== choice.id ? { id: panel.value } : choice);
panel.generate = ({ kind, size, preview }) => embedCode(kind, picked(), size, __VERSION__, preview ? "" : undefined);
panel.preview = ({ size }) =>
  Object.assign(new Image(size, Math.round(size * 0.75)), { src: asset(`fish/${picked().id}.webp`), alt: "", className: "preview" });
panel.credits = () =>
  creditsOf(animal(picked().id)!, lang).flatMap(({ text, link }) => [
    text,
    ...(link ? [" · ", { text: link.text, href: link.href }] : []),
    " ",
  ]);
panel.addEventListener("kazoku-embedchange", () => {
  panel.openHref = `embed.html?animal=${picked().id}`;
});

function words(next: Language): void {
  lang = next;
  for (const card of cards) card.querySelector(".card-name")!.textContent = nameOf(animal(card.dataset.value!)!, lang);
  bar.language(lang);
  panel.items = ANIMALS.map((one) => ({ id: one.id, label: nameOf(one, lang) }));
  choose(choice.id);
  sources();
}
words(familyLanguage({ id: "ikimono-animals", words: WORDS, onChange: words }).lang);
panel.value = choice.id;
panel.openHref = `embed.html?animal=${choice.id}`;
