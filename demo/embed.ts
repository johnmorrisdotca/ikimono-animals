import { IkimonoAnimal, setAssetBase } from "../src/element.ts";
import { ANIMALS, animal } from "../src/index.ts";
import { readChoice } from "./code.ts";
import { creditsOf } from "./facts.ts";

setAssetBase(new URL("assets/", document.baseURI).href);
const query = new URLSearchParams(location.search);
const { id, count, background } = readChoice(
  location.search,
  ANIMALS.map((one) => one.id),
);
const lang = (query.get("lang") ?? navigator.language).toLowerCase().startsWith("ja") ? "ja" : "en";
const one = animal(id)!;
const { name } = one;
document.documentElement.lang = lang;
document.getElementById("name")!.textContent = name[lang] ?? name.en;
// the maker of the photograph, which CC BY asks for
if (one.credits.length) {
  const [{ text, link }] = creditsOf(one, lang);
  document
    .getElementById("credit")!
    .append(Object.assign(document.createElement("a"), { textContent: text, href: link!.href, target: "_blank", rel: "noopener" }));
}
const view = new IkimonoAnimal();
view.animal = id;
if (count) view.setAttribute("count", String(count));
if (background) view.setAttribute("background", background);
if (query.has("paused")) view.setAttribute("paused", "");
document.getElementById("place")!.replaceWith(view);
