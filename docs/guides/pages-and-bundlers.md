---
title: Bundlers, frameworks and iframes
section: how-to
order: 2
description: Use the tag with Vite, webpack, React, Vue, Svelte or Angular, or frame the embed page.
---

## With a bundler

A bundler moves the code, so the pictures and meshes need a place of their own. Copy them to your public folder.

```sh
cp -r node_modules/@johnmorrisdotca/ikimono-animals/dist/assets public/animals
```

Then say where they are, once, before the first animal shows.

```js no-run
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

setAssetBase("/animals/");
```

Working projects for [Vite](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples/vite) and [webpack](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples/webpack) are in the repository.

## React

```jsx
import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/react";

export const Shark = () => <IkimonoAnimal animal="greatwhite" style={{ width: 480, height: 320 }} />;
```

Its props are the attributes of the tag, and `ref` gives the element.

## Vue

Tell Vue that the tag is a custom element, then use it in a template.

```js no-check
import vue from "@vitejs/plugin-vue";

export default { plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("ikimono-") } } })] };
```

## Svelte and Angular

Svelte needs nothing special. In Angular, add `CUSTOM_ELEMENTS_SCHEMA` to the component's `schemas`. Both are in the [examples](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples).

## In an iframe

For a site that cannot run a script, frame the embed page. Its address takes `animal`, `count`, `background`, `paused` and `lang`.

```html
<iframe src="https://johnmorrisdotca.github.io/ikimono-animals/embed.html?animal=greatwhite" title="Great white shark"
  width="480" height="400" loading="lazy" style="border: 0"></iframe>
```

## Credits

Many animals are made from photographs under CC BY 4.0. If you show one, name its maker. `animal(id).credits` lists them, and the embed page links to the notice.
