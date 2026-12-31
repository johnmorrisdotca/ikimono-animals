// The code the demo page offers to copy.
import { FLYERS } from "../src/air/list.ts";
import { PETS } from "../src/pets/list.ts";
import type { Language } from "./words.ts";

const NAME = "@johnmorrisdotca/ikimono-animals";
const PAGE = "https://johnmorrisdotca.github.io/ikimono-animals/";
const look = (id: string) =>
  scene(id)
    .replace("import { Tank }", "import { Pet }")
    .replace("camera.position.set(0, 4, 20)", "camera.position.set(0, 0, 3)")
    .replace(`const tank = await Tank.open({ animals: { ${id}: 3 } });`, `const tank = await Pet.open('${id}');`)
    .replaceAll("tank", "pet");
const air = (id: string) =>
  scene(id)
    .replace("import { Tank }", "import { Flyers }")
    .replace("camera.position.set(0, 4, 20)", "camera.position.set(0, 1, 14)")
    .replace(`const tank = await Tank.open({ animals: { ${id}: 3 } });`, `const tank = new Flyers('${id}');`)
    .replaceAll("tank", "flyers");
const scene = (id: string) => `import * as THREE from 'three';
import { Tank } from '${NAME}/three';

export async function start(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, canvas.clientWidth / canvas.clientHeight);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.position.set(0, 4, 20);
  scene.add(new THREE.HemisphereLight('#fff', '#467', 3));
  const tank = await Tank.open({ animals: { ${id}: 3 } });
  scene.add(tank.group);
  let last = performance.now();
  renderer.setAnimationLoop(now => { tank.update((now - last) / 1000); last = now; renderer.render(scene, camera); });
  return () => { renderer.setAnimationLoop(null); tank.dispose(); renderer.dispose(); };
}`;
/** The code for one tab, for one animal. */
export function snippet(kind: string, id: string, size: number, lang: Language) {
  const tall = Math.round(size * 0.75);
  const canvas = `width="${size}" height="${tall}"`;
  const file = `// tank.js\n${PETS.some((p) => p.id === id) ? look(id) : FLYERS.some((f) => f.id === id) ? air(id) : scene(id)}\n\n`;
  if (kind === "iframe")
    return `<iframe src="${PAGE}embed.html?animal=${id}&lang=${lang}" ${canvas} loading="lazy" title="Ikimono Animals" style="border:0"></iframe>`;
  if (kind === "react")
    return `${file}// Animal.jsx\nimport { useEffect, useRef } from 'react';\nimport { start } from './tank.js';\n\nexport function Animal() {\n  const canvas = useRef(null);\n  useEffect(() => { const stop = start(canvas.current); return () => { stop.then(end => end()); }; }, []);\n  return <canvas ref={canvas} ${canvas} />;\n}`;
  if (kind === "vue")
    return `${file}<!-- Animal.vue -->\n<script setup>\nimport { onBeforeUnmount, onMounted, ref } from 'vue';\nimport { start } from './tank.js';\n\nconst canvas = ref();\nlet stop;\nonMounted(() => { stop = start(canvas.value); });\nonBeforeUnmount(() => stop.then(end => end()));\n</script>\n\n<template><canvas ref="canvas" ${canvas} /></template>`;
  if (kind === "svelte")
    return `${file}<!-- Animal.svelte -->\n<script>\n  import { onMount } from 'svelte';\n  import { start } from './tank.js';\n\n  let canvas;\n  onMount(() => { const stop = start(canvas); return () => stop.then(end => end()); });\n</script>\n\n<canvas bind:this={canvas} ${canvas}></canvas>`;
  if (kind === "angular")
    return `${file}// animal.component.ts\nimport { Component, ElementRef, afterNextRender, inject, DestroyRef, viewChild } from '@angular/core';\nimport { start } from './tank.js';\n\n@Component({ selector: 'app-animal', template: '<canvas #canvas ${canvas}></canvas>' })\nexport class Animal {\n  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');\n  private gone = inject(DestroyRef);\n  constructor() { afterNextRender(() => { const stop = start(this.canvas().nativeElement); this.gone.onDestroy(() => stop.then(end => end())); }); }\n}`;
  return `${file}// main.js, for a page with <canvas ${canvas}></canvas>\nimport { start } from './tank.js';\n\nstart(document.querySelector('canvas'));`;
}
