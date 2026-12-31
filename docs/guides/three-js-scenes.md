---
title: Animals in your own three.js scene
section: how-to
order: 3
description: Add swimmers, birds and pets to a scene, let people touch and feed them, and add an animal of your own.
---

## A tank

`Tank` is a space that animals swim in. It has no walls or water of its own.

```js no-run
import * as THREE from "three";
import { Tank } from "@johnmorrisdotca/ikimono-animals/three";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
scene.background = new THREE.Color("#1f6f8b");
scene.add(new THREE.HemisphereLight("#dff4ff", "#4a6a70", 2), new THREE.DirectionalLight("#ffffff", 3));
camera.position.set(0, 3, 14);
camera.lookAt(0, 3, 0);

const tank = await Tank.open({ animals: { clownfish: 6, bluetang: 3, manta: 1 }, size: [12, 6, 8] });
scene.add(tank.group);

let before = performance.now();
renderer.setAnimationLoop((now) => {
  tank.update(Math.min(0.1, (now - before) / 1000));
  before = now;
  renderer.render(scene, camera);
});
```

`size` is the width, height and depth of the space, standing on y = 0. `unitsPerCm` is how long a centimetre is in your scene. `around` takes solid things to swim around, and `floor` gives the height of the ground at a place.

## Touch and food

```js no-run
import * as THREE from "three";
import { Tank } from "@johnmorrisdotca/ikimono-animals/three";

const camera = new THREE.PerspectiveCamera();
const tank = await Tank.open({ animals: { clownfish: 6 } });
const ray = new THREE.Raycaster();

addEventListener("pointerdown", (event) => {
  const place = new THREE.Vector2((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
  ray.setFromCamera(place, camera);
  tank.touch(ray.ray);
});
tank.feed(new THREE.Vector3(0, 5, 0));
```

`touch` startles the animal under the pointer and returns it. `feed` drops a bite of food, which the hungry ones swim to.

## Birds, insects and pets

```js no-run
import * as THREE from "three";
import { Flyers, Pet } from "@johnmorrisdotca/ikimono-animals/three";

const scene = new THREE.Scene();
const gulls = new Flyers("gull", { n: 6, how: "soar", at: [0, 20, -40] });
const cat = await Pet.open("cat", { unitsPerCm: 0.05 });
scene.add(gulls.group, cat.group);

// in every frame
gulls.update(1 / 60);
cat.update(1 / 60, new THREE.Vector3(2, 1, 10));
```

Birds can `soar`, `pass`, `flit`, `stand`, `float` or `perch`. The pets are heads only so far, and they look at the place you give them.

## The water

The animals are drawn as in clear water until you say otherwise.

```js no-run
import { water } from "@johnmorrisdotca/ikimono-animals/three";

water.uDensity.value = 0.03; // haze
water.uDeep.value.set("#0b3f55");
```

If your scene has water of its own, `lendWater` makes the animals use its shader.

## An animal of your own

```js no-run
import * as THREE from "three";
import { registerSpecies, SPECIES, Tank } from "@johnmorrisdotca/ikimono-animals/three";

registerSpecies({
  ...SPECIES.manta,
  id: "paperfish",
  name: "Paper fish",
  cm: 30,
  model: async () => ({ geometry: new THREE.ConeGeometry(0.2, 1).rotateZ(-Math.PI / 2), material: new THREE.MeshStandardMaterial({ color: "#f2a13b" }) }),
});
const tank = await Tank.open({ animals: { paperfish: 12 } });
```

A shape is about one unit long, its head towards +x and its back towards +y. The parts that the package's own animals are built from are in `@johnmorrisdotca/ikimono-animals/engine`. They may change in any version before 1.0.
