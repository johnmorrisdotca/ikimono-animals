<h1 align="center">Ikimono Animals <sub>生き物</sub></h1>

<p align="center"><strong>244 living animals in 3D for three.js: fish, sharks, whales, penguins, jellyfish, crabs, birds, insects and pets.</strong><br>
Each swims like its kind, answers a touch, and brings its name in English and Japanese, its sourced facts and the credit for its picture.</p>

<p align="center" lang="ja"><strong>three.jsで動く201種類の生き物。魚、サメ、クジラ、ペンギン、クラゲ、カニ、鳥、虫、ペットなど。</strong><br>
それぞれの泳ぎ方で動き、触ると反応します。英語と日本語の名前、出典つきの事実、写真のクレジットも入っています。</p>

<p align="center"><a href="https://johnmorrisdotca.github.io/ikimono-animals/"><strong>Open the demo →</strong></a> · <a href="https://johnmorrisdotca.github.io/ikimono-animals/?lang=ja"><strong>デモを開く →</strong></a></p>

<p align="center"><img alt="The demo: a great white shark swims beside its facts and the list of animals." src="docs/images/demo.jpg" width="820"></p>

## One minute / 1分で試す

```sh
npm install @johnmorrisdotca/ikimono-animals three
```

```js
import * as THREE from 'three';
import { Tank } from '@johnmorrisdotca/ikimono-animals/three';

const tank = await Tank.open({ animals: { clownfish: 6, manta: 1 } });
scene.add(tank.group);

// in every frame, with the seconds since the last one
tank.update(seconds);
```

A whole page is in [examples/vite](examples/vite). Another way to start: open the [demo](https://johnmorrisdotca.github.io/ikimono-animals/), choose an animal and copy the code for React, Vue, Svelte, Angular or an iframe.

ページ全体の例は [examples/vite](examples/vite) にあります。[デモ](https://johnmorrisdotca.github.io/ikimono-animals/?lang=ja)で生き物を選び、React、Vue、Svelte、Angular、iframe用のコードをコピーすることもできます。

## The tank / 水槽

`Tank.open` takes:

| Option | Meaning | 意味 |
| --- | --- | --- |
| `animals` | which and how many: `{ clownfish: 6 }` | 種類と数 |
| `size` | width, height and depth of the swimming space, standing on y = 0 | 泳ぐ範囲の幅、高さ、奥行き（y = 0 が底） |
| `unitsPerCm` | how long a centimetre is in your scene | シーンでの1 cmの長さ |
| `seed` | the same seed swims the same way | 同じ値なら同じ泳ぎ |
| `around` | solid things to swim around | よけて泳ぐもの |
| `floor` | height of the ground at a place | 場所ごとの底の高さ |
| `surface` | where the water ends, for animals that breathe air or leap | 水面の高さ |

`tank.touch(ray)` finds the animal under a pointer and startles it. `tank.feed(place)` drops food. `tank.dispose()` gives everything back. Fast animals take their turns a little outside the space.

`tank.touch(ray)` はポインターの下の生き物を見つけて驚かせ、`tank.feed(place)` はえさを落とし、`tank.dispose()` は後片付けをします。速い生き物は、範囲の少し外で向きを変えます。

`around` takes the rocks or anything else solid in your scene. The animals then swim around it. For night, set `tank.world.rest` from 0 to 1: day animals settle low, and night hunters wake.

`around` に岩などを渡すと、生き物はそれをよけて泳ぎます。`tank.world.rest` を0から1にすると夜になり、昼の生き物は休み、夜の生き物が動き出します。

## Pets / ペット

A cat, a tabby cat and a golden retriever that look at things. So far each is only a head. The cat and the golden retriever are made from photographs, to be seen from in front.

ネコ、トラネコ、ゴールデン・レトリバー。今は頭だけです。ネコとゴールデン・レトリバーは写真から作ったので、正面から見てください。

```js
import { Pet } from '@johnmorrisdotca/ikimono-animals/three';

const cat = await Pet.open('cat', { unitsPerCm: 1 }); // a large number makes a giant
scene.add(cat.group); // it faces +z

// in every frame; the second value is the place it watches
cat.update(seconds, fish.position);
```

## Birds and insects / 鳥と虫

21 birds, three butterflies, water striders, dragonflies and midges. The birds are simple shapes, made to be seen from a distance.

鳥21種類、チョウ3種類、アメンボ、トンボ、ユスリカ。鳥は遠くから見るための簡単な形です。

```js
import { Flyers } from '@johnmorrisdotca/ikimono-animals/three';

const gulls = new Flyers('gull', { n: 6, how: 'soar', at: [0, 20, -40], range: [25, 4, 15], unitsPerCm: .02 });
scene.add(gulls.group);
gulls.update(seconds); // in every frame
```

A bird can `soar`, `pass`, `flit`, `stand`, `float` or `perch`. Insects have ways of their own. / 鳥の動きは `soar`（舞う）、`pass`（横切る）、`flit`（飛び回る）、`stand`（立つ）、`float`（浮かぶ）、`perch`（とまる）から選べます。虫はそれぞれの動きをします。

## Names and facts / 名前と事実

This part needs neither three.js nor a browser. / three.jsもブラウザーも不要です。

```js
import { animal, search } from '@johnmorrisdotca/ikimono-animals';

animal('greatwhite').facts.longest; // { value: 640, measure: 'total', source: 'https://www.fishbase.se/…' }
search('くじら'); // reads English, Japanese and Latin
```

Every figure names the page it was read on. What has no source is left out. The same list is in `animals.json`.

数字にはすべて出典のページがあります。出典のないものは載せていません。同じ一覧が `animals.json` にもあります。

## Pictures / 画像ファイル

Pictures and meshes are in the package's `dist/assets`. If your page serves them from somewhere else, say so before the first animal loads:

画像と形のデータは `dist/assets` にあります。別の場所から配信するときは、最初の生き物を読み込む前に指定します。

```js
import { setAssetBase } from '@johnmorrisdotca/ikimono-animals/three';

setAssetBase('/animals/');
```

## Your own water / 自分の水

A scene that already has water can lend it, so haze, ripple light and night agree everywhere. / 水のあるシーンでは、その水のシェーダーを生き物にも使えます。

```js
import { lendFiles, lendWater, water } from '@johnmorrisdotca/ikimono-animals/three';

lendWater({ glsl: MY_WATER_GLSL, patch: myPatch }); // before the first animal is made
water.uDensity.value = .03; // the numbers are shared
lendFiles({ texture, json, meshBytes, scanGeometry }); // your own loaders, if you want one for everything
```

## Licence / ライセンス

The code is [MIT](LICENSE). Photographs and scans are CC0 or CC BY 4.0: [CREDITS.md](CREDITS.md) names each maker, and [NOTICE.md](NOTICE.md) says what to credit.

コードは[MIT](LICENSE)です。写真とスキャンはCC0またはCC BY 4.0です。作者は[CREDITS.md](CREDITS.md)、表示の方法は[NOTICE.md](NOTICE.md)をご覧ください。
