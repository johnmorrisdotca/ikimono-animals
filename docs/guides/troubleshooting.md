---
title: Troubleshooting
section: troubleshooting
order: 5
description: A picture that stays still, a missing file, an animal that is too large or too small.
---

## Only the picture shows

The browser has no WebGL, or a file did not arrive. The element says why.

```js no-run
const view = document.querySelector("ikimono-animal");
view.addEventListener("ikimono-error", (event) => console.log(event.detail.animal, event.detail.message));
```

If the network panel shows 404 for a `.webp` or `.json` file, the pictures are not where the code looks. With a bundler, copy `dist/assets` and call `setAssetBase`, as in [Bundlers, frameworks and iframes](./pages-and-bundlers.md).

## "Failed to resolve module specifier three"

A page without a bundler needs the import map in [Getting started](./getting-started.md), and it has to come before the first module script.

## The animal does not move

Someone who asked their system for less motion sees a still animal. `paused` on the tag does the same. Call `play()` on the element to start it.

## An animal is too large or too small in my scene

Unless you set `unitsPerCm`, a `Tank` makes its longest animal a quarter as long as the space is wide, and the others to the same scale. Set it to the length of a centimetre in your scene if the animals stand beside things of a known size.

## An unknown id

`animal(id)` returns `undefined` for an id it does not have. `Tank.open` throws. The ids are in `ANIMALS`.
