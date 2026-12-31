// What the page and the embed panel write for people to copy, and what the embed page reads from its address.
import { SITE } from "./words.ts";

export const BACKGROUNDS = ["water", "sky", "room", "none"] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** What the visitor chose for one animal. What is left out is the element's own default. */
export interface Choice {
  id: string;
  count?: number;
  background?: Background;
}

const NAME = "@johnmorrisdotca/ikimono-animals";
const FIRST = "clownfish";
export const MOST = 12;

export function readChoice(search: string, ids: readonly string[]): Choice {
  const query = new URLSearchParams(search);
  const id = query.get("animal") ?? "";
  const count = Number(query.get("count"));
  const background = query.get("background") as Background;
  return {
    id: ids.includes(id) ? id : FIRST,
    ...(Number.isInteger(count) && count >= 1 && count <= MOST && { count }),
    ...(BACKGROUNDS.includes(background) && { background }),
  };
}

export function writeChoice(query: URLSearchParams, { count, background }: Omit<Choice, "id">): void {
  for (const [key, value] of Object.entries({ count, background }))
    if (value === undefined) query.delete(key);
    else query.set(key, String(value));
}

const attributes = ({ id, count, background }: Choice): string =>
  `animal="${id}"${count ? ` count="${count}"` : ""}${background ? ` background="${background}"` : ""}`;
const boxOf = (size: number): [number, number] => [size, Math.round(size * 0.75)];

/** The import map a page without a bundler needs, for the major version `version` begins with. */
export const importMap = (version: string): string => {
  const cdn = "https://cdn.jsdelivr.net/npm";
  const map = {
    three: `${cdn}/three@0.188/build/three.module.js`,
    "three/addons/": `${cdn}/three@0.188/examples/jsm/`,
    "@johnmorrisdotca/tane": `${cdn}/@johnmorrisdotca/tane@1/dist/index.js`,
  };
  return `<script type="importmap">\n${JSON.stringify({ imports: map }, null, 2)}\n</script>\n<script type="module" src="${cdn}/${NAME}@${version.split(".")[0]}/dist/element.js"></script>`;
};

/** The code of one tab of the panel, for an animal `size` pixels wide. */
export function embedCode(kind: string, choice: Choice, size: number, version: string, address: string = SITE): string {
  const [width, height] = boxOf(size);
  const asked = attributes(choice);
  const css = `width: ${width}px; height: ${height}px`;
  const setup = `import { setAssetBase } from "${NAME}/element";\n\n// a copy of the package's dist/assets\nsetAssetBase("/animals/");`;
  const tag = `<ikimono-animal ${asked} style="${css}"></ikimono-animal>`;
  if (kind === "iframe") {
    const query = new URLSearchParams({ animal: choice.id });
    writeChoice(query, choice);
    return `<iframe src="${address}embed.html?${query.toString().replaceAll("&", "&amp;")}" title="${choice.id}"\n  width="${width}" height="${height + 40}" loading="lazy" style="border: 0"></iframe>`;
  }
  if (kind === "module") return `${setup}\n\ndocument.body.insertAdjacentHTML("beforeend", \`${tag}\`);`;
  if (kind === "react") {
    const props = `animal="${choice.id}"${choice.count ? ` count={${choice.count}}` : ""}${choice.background ? ` background="${choice.background}"` : ""}`;
    return `import { IkimonoAnimal } from "${NAME}/react";\n${setup}\n\nexport const Animal = () => <IkimonoAnimal ${props} style={{ width: ${width}, height: ${height} }} />;`;
  }
  if (kind === "vue") return `<script setup>\n${setup}\n</script>\n\n<template>\n  ${tag}\n</template>`;
  if (kind === "svelte") return `<script>\n${setup.replace(/^(?=.)/gm, "  ")}\n</script>\n\n${tag}`;
  if (kind === "angular")
    return `import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";\n${setup}\n\n@Component({\n  selector: "app-animal",\n  schemas: [CUSTOM_ELEMENTS_SCHEMA],\n  template: \`${tag}\`,\n})\nexport class Animal {}`;
  return `${importMap(version)}\n\n${tag}`;
}

/** The lines beside the picture: the tag, and the same animal in a three.js scene. */
export function sceneCode(choice: Choice, sort: "swims" | "flies" | "looks"): string {
  const count = choice.count ?? 3;
  const make = {
    swims: `import { Tank } from "${NAME}/three";\n\nconst tank = await Tank.open({ animals: { ${/^\w+$/.test(choice.id) ? choice.id : `"${choice.id}"`}: ${count} } });\nscene.add(tank.group);\n\n// in every frame\ntank.update(seconds);`,
    flies: `import { Flyers } from "${NAME}/three";\n\nconst flyers = new Flyers("${choice.id}", { n: ${count} });\nscene.add(flyers.group);\n\n// in every frame\nflyers.update(seconds);`,
    looks: `import { Pet } from "${NAME}/three";\n\nconst pet = await Pet.open("${choice.id}");\nscene.add(pet.group);\n\n// in every frame, with the place it watches\npet.update(seconds, watched);`,
  };
  return `<ikimono-animal ${attributes(choice)}></ikimono-animal>\n\n// or in your own three.js scene\n${make[sort]}`;
}
