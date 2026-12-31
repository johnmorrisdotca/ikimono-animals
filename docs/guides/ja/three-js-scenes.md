---
title: 自分の three.js シーンに生き物を入れる
section: how-to
order: 3
description: 泳ぐ生き物、鳥、ペットをシーンに加え、触ったり、えさをやったりできるようにします。自作の生き物も加えられます。
---

## 水槽

`Tank` は、生き物が泳ぐ範囲です。壁や水はありません。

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

`size` は範囲の幅、高さ、奥行きで、底は y = 0 です。`unitsPerCm` は、シーンの中での1cmの長さです。`around` には、よけて泳ぐものを渡します。`floor` は、場所ごとの底の高さを返す関数です。

## 触る、えさをやる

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

`touch` は、ポインターの下の生き物をおどろかせ、その生き物を返します。`feed` でえさを落とすと、おなかのすいた生き物が食べに来ます。

## 鳥、昆虫、ペット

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

鳥の動きは `soar`、`pass`、`flit`、`stand`、`float`、`perch` から選べます。ペットは今のところ頭だけで、渡した位置のほうを見ます。

## 水

何も指定しなければ、澄んだ水の中にいるように描きます。

```js no-run
import { water } from "@johnmorrisdotca/ikimono-animals/three";

water.uDensity.value = 0.03; // haze
water.uDeep.value.set("#0b3f55");
```

シーンに独自の水があるときは、`lendWater` で生き物にもそのシェーダーを使わせることができます。

## 自作の生き物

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

形の長さは約1で、頭を+x、背中を+yに向けます。このパッケージの生き物を作っている部品は `@johnmorrisdotca/ikimono-animals/engine` にあります。1.0までは、どのバージョンでも変わることがあります。
