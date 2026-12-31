---
title: Getting started
section: tutorial
order: 1
description: Put a shark in a web page with one tag, then look up its facts.
---

Ikimono Animals has fish, sharks, whales, penguins, birds, insects and pets in 3D. Each moves in its own way. One tag puts an animal in any page, and a few lines put many in a three.js scene.

## One animal in a page

This page needs no build. The import map tells the browser where three.js is.

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.188/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.188/examples/jsm/",
    "@johnmorrisdotca/tane": "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/tane@1/dist/index.js"
  }
}
</script>
<script type="module" src="https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ikimono-animals@0/dist/element.js"></script>

<ikimono-animal animal="greatwhite" style="width: 480px; height: 320px"></ikimono-animal>
```

The picture shows first. When the element is on screen, three.js loads and the living animal takes the place of the picture. Drag it, use the arrow keys to turn it, or tap it to startle it.

## More of them, and another background

```html
<ikimono-animal animal="clownfish" count="6"></ikimono-animal>
<ikimono-animal animal="gull" count="4" background="sky"></ikimono-animal>
<ikimono-animal animal="cat" background="none"></ikimono-animal>
```

`animal` is an id, and the [demo](https://johnmorrisdotca.github.io/ikimono-animals/) shows them all. `count` is how many there are. `background` is `water`, `sky`, `room`, `none` or a CSS colour.

## The facts

The list of animals needs neither three.js nor a browser.

```js
import { animal, search } from "@johnmorrisdotca/ikimono-animals";

const shark = animal("greatwhite");
console.log(shark.name.en, shark.name.ja, shark.latin);
console.log(shark.facts.longest.value, shark.facts.longest.source);
console.log(search("ペンギン").map((one) => one.id));
```

Every figure has the page it was read on in `source`. An animal without a figure in a source has none here.

## Next

- [Bundlers, frameworks and iframes](./pages-and-bundlers.md)
- [Animals in your own three.js scene](./three-js-scenes.md)
