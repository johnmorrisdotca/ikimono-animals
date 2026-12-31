// One animal for an iframe: embed.html?animal=clownfish&lang=ja. Drag to turn it.
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import { ANIMALS, animal } from "../src/index.ts";
import { setAssetBase } from "../src/three.ts";
import { Stage } from "./stage.ts";

setAssetBase(new URL("assets/", document.baseURI).href);
const q = new URLSearchParams(location.search);
const a = animal(q.get("animal") ?? "") ?? ANIMALS[0];
const box = document.getElementById("stage") as HTMLElement;
const name = document.getElementById("name") as HTMLElement;
if (q.get("lang") === "ja") document.documentElement.lang = "ja";
name.textContent = document.documentElement.lang === "ja" ? (a.name.ja ?? a.latin) : a.name.en;
box.setAttribute("aria-label", name.textContent);
const stage = new Stage(box);
if (matchMedia("(prefers-reduced-motion: reduce)").matches) stage.playing = false;
if (await stage.show(a.id)) box.dataset.shows = a.id;
