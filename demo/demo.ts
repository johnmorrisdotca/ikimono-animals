import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import "@johnmorrisdotca/kazoku-ui/language-picker/define";
import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
import "@johnmorrisdotca/kazoku-ui/embed-panel/define";
import type { EmbedPanelElement } from "@johnmorrisdotca/kazoku-ui/embed-panel/element";
import { ANIMALS, type Animal, animal, search } from "../src/index.ts";
import { setAssetBase } from "../src/three.ts";
import { Stage } from "./stage.ts";
import { snippet } from "./snippets.ts";
import { type Language, say } from "./words.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const files = new URL("assets/", document.baseURI).href;
setAssetBase(files);
const lang = (): Language => (document.documentElement.lang.startsWith("ja") ? "ja" : "en");
const box = $<HTMLInputElement>("search");
const list = $("list");
const stage = new Stage($("stage"));
const panel = $<EmbedPanelElement>("use");
let group = "";
let now: Animal = animal(new URLSearchParams(location.search).get("animal") ?? "") ?? ANIMALS[0];
const nameOf = (a: Animal) => (lang() === "ja" ? (a.name.ja ?? a.latin) : a.name.en);
function link(href: string, text: string) {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  a.rel = "noopener";
  return a;
}
function button(text: string, press: () => void) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "fam-button";
  b.textContent = text;
  b.addEventListener("click", press);
  return b;
}

function drawList() {
  const L = lang();
  const found = search(box.value).filter((a) => !group || a.group.en === group);
  $("count").textContent = found.length ? say(L, "count", { n: found.length }) : say(L, "none");
  list.replaceChildren(
    ...found.map((a) => {
      const li = document.createElement("li");
      const b = button("", () => {
        void show(a);
      });
      const img = document.createElement("img");
      img.src = `${files}fish/${a.id}.webp`;
      img.alt = "";
      img.loading = "lazy";
      img.width = 84;
      img.height = 62;
      img.onerror = () => {
        img.hidden = true;
      };
      b.append(img, nameOf(a));
      b.dataset.id = a.id;
      if (a.id === now.id) b.setAttribute("aria-current", "true");
      li.append(b);
      return li;
    }),
  );
}
function drawGroups() {
  const L = lang();
  const all = [...new Map(ANIMALS.map((a) => [a.group.en, a.group])).values()].sort((a, b) => a[L].localeCompare(b[L], L));
  $("groups").replaceChildren(
    ...[{ en: "", ja: "" }, ...all].map((g) => {
      const b = button(g.en ? g[L] : say(L, "all"), () => {
        group = g.en;
        drawGroups();
        drawList();
      });
      b.setAttribute("aria-pressed", String(group === g.en));
      return b;
    }),
  );
}
function drawFacts() {
  const L = lang();
  const f = now.facts;
  const rows: [string, string, string?][] = [[say(L, "kind"), now.group[L]]];
  const cm = (n: number) => (n >= 100 ? `${+(n / 100).toFixed(2)} m` : `${n} cm`);
  if (f.longest)
    rows.push([say(L, "longest"), cm(f.longest.value) + (f.longest.measure ? ` (${say(L, f.longest.measure)})` : ""), f.longest.source]);
  if (f.wingspan) rows.push([say(L, "wingspan"), cm(f.wingspan.value), f.wingspan.source]);
  if (f.depth) rows.push([say(L, "depth"), `${f.depth.value.join(" – ")} m`, f.depth.source]);
  if (f.temperature) rows.push([say(L, "temperature"), `${f.temperature.value.join(" – ")} °C`, f.temperature.source]);
  if (f.oldest) rows.push([say(L, "oldest"), say(L, "years", { n: f.oldest.value }), f.oldest.source]);
  if (now.part) rows.push([say(L, "part"), say(L, now.part)]);
  if (f.status) rows.push([say(L, "status"), `${say(L, f.status.value)} (${f.status.read})`, f.status.source]);
  $("name").textContent = nameOf(now);
  $("latin").textContent = now.latin;
  $("stage").setAttribute("aria-label", nameOf(now));
  panel.update();
  $("facts").replaceChildren(
    ...rows.flatMap(([k, v, s]) => {
      const t = document.createElement("dt");
      const d = document.createElement("dd");
      t.textContent = k;
      d.append(v);
      if (s) d.append(" ", link(s, say(L, "source")));
      return [t, d];
    }),
  );
  const c = $("credit");
  c.replaceChildren();
  if (!now.credits.length) c.textContent = say(L, "drawn");
  else
    for (const x of now.credits)
      c.append(
        `${say(L, "picture")} `,
        link(x.url, new URL(x.url).hostname),
        x.by ? ` ${say(L, "by", { who: x.by })}` : "",
        ` (${x.licence}). `,
      );
}
function drawBar() {
  const L = lang();
  $("use-title").textContent = say(L, "use");
  $("groups").setAttribute("aria-label", say(L, "kind"));
  $("play").textContent = say(L, stage.playing ? "play" : "paused");
  $("startle").textContent = say(L, "startle");
  $("search-label").textContent = say(L, "search");
}
async function show(a: Animal) {
  now = a;
  const u = new URL(location.href);
  u.searchParams.set("animal", a.id);
  history.replaceState(null, "", u);
  for (const b of list.querySelectorAll("button")) b.toggleAttribute("aria-current", b.dataset.id === a.id);
  list.querySelector(`[data-id="${a.id}"]`)?.setAttribute("aria-current", "true");
  drawFacts();
  if (await stage.show(a.id)) $("stage").dataset.shows = a.id;
}
panel.generate = ({ kind, size }) => snippet(kind, now.id, size, lang());
panel.preview = () => {
  const p = document.createElement("img");
  p.src = `${files}fish/${now.id}.webp`;
  p.alt = nameOf(now);
  p.style.maxWidth = "100%";
  return p;
};
const draw = () => {
  drawGroups();
  drawList();
  drawFacts();
  drawBar();
};
box.addEventListener("input", drawList);
$("play").addEventListener("click", () => {
  stage.play(!stage.playing);
  drawBar();
});
$("startle").addEventListener("click", () => {
  if (!stage.playing) {
    stage.play(true);
    drawBar();
  }
  stage.startle();
});
new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
if (matchMedia("(prefers-reduced-motion: reduce)").matches) stage.playing = false;
draw();
void show(now);
