<p align="center"><a href="https://johnmorrisdotca.github.io/ikimono-animals/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/thumbnail-dark.png"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/thumbnail.png" alt="Animals beside each other on a plain ground: a great white shark, a manta ray, a gull, a turtle, a clownfish, a blue tang, a betta, a penguin, a crab and a cat" width="1200"></picture></a></p>

# Ikimono Animals <sub>生き物</sub> — animals in 3D that move

**Animals in 3D that swim, fly and look at you. / 泳ぎ、飛び、こちらを見る、3Dの生き物です。**

244 fish, sharks, whales, penguins, octopuses, crabs, birds, insects and pets, each with its own way of moving. One tag puts an animal in any page, and a few lines put many in a three.js scene. Every animal has its name in English and Japanese, facts with their sources and the credit for its picture.

魚、サメ、クジラ、ペンギン、タコ、カニ、鳥、昆虫、ペットなど244種類の生き物が、それぞれの動き方で動きます。タグ一つでページに置けます。three.js のシーンに何匹も入れるのも、数行で済みます。英語と日本語の名前、出典つきのデータ、写真のクレジットも入っています。

[![CI](https://github.com/johnmorrisdotca/ikimono-animals/actions/workflows/ci.yml/badge.svg)](https://github.com/johnmorrisdotca/ikimono-animals/actions/workflows/ci.yml)
[![licence](https://img.shields.io/badge/licence-MIT-2f5d4a)](LICENSE)
![dependencies](https://img.shields.io/badge/dependencies-1-2f5d4a)
![TypeScript](https://img.shields.io/badge/TypeScript-types%20included-2f5d4a)

[Play the demo →](https://johnmorrisdotca.github.io/ikimono-animals/) · [Documentation](https://johnmorrisdotca.github.io/ikimono-animals/docs/) · [Getting started](docs/guides/getting-started.md) · [API reference](https://johnmorrisdotca.github.io/ikimono-animals/api.html)

<p align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/hero-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/hero-desk-light.webp" alt="The demo on a desk: a great white shark swims in 3D, with a search, kinds and cards to choose an animal beside it" width="640"></picture>
<em>On a desk: choose an animal, turn it, or startle it.</em>
</p>
<p align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/hero-phone-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/hero-phone-light.webp" alt="The demo on a phone, with the search and the kinds above a great white shark in 3D" width="260"></picture>
<em>On a phone, the search comes first and the shark is under it.</em>
</p>

## In 30 seconds / 30秒で始める

This page needs no build. Save it as an HTML file and open it.

ビルドはいりません。HTML ファイルに保存して開いてください。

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

In a project of your own, with three.js:

three.js を使う自分のプロジェクトでは、次のように使います。

```sh
npm install @johnmorrisdotca/ikimono-animals three
```

```js no-run
import { Tank } from "@johnmorrisdotca/ikimono-animals/three";
import * as THREE from "three";

const scene = new THREE.Scene();
const tank = await Tank.open({ animals: { clownfish: 6, manta: 1 } });
scene.add(tank.group);
tank.update(1 / 60); // in every frame, with the seconds since the last one
```

## Who it is for / こんな人に

- **Websites**: a living animal beside an article, with one tag. / **ウェブサイトを作る人**：記事の横に、タグ一つで動く生き物を置けます。
- **Teachers**: real sizes, depths and Red List status, each with the page it came from. / **先生**：大きさ、すむ深さ、レッドリストの区分を、出典つきで見せられます。
- **three.js scenes**: animals that steer around your rocks and wrecks. / **three.js で作る人**：岩や沈没船をよけて泳ぐ生き物を入れられます。
- **Games and screensavers**: many animals of one kind in one draw call. / **ゲームやスクリーンセーバーを作る人**：同じ種類なら、何匹でも一度に描けます。

## Features / できること

- [One tag](#use-it-in-your-project--プロジェクトで使う) for any page, with a picture until the 3D is ready. / どのページでも使えるタグ。3Dの準備ができるまでは写真を表示します。
- A [tank](#in-threejs--threejs-で使う) for three.js: swimmers that keep clear of each other, join their own kind, eat and rest at night. / three.js 用の水槽。互いによけ合い、群れを作り、えさを食べ、夜は休みます。
- [Birds, insects and pets](#birds-insects-and-pets--鳥昆虫ペット) for the air and the room. / 空や部屋に置ける鳥、昆虫、ペット。
- [Names and facts](#names-and-facts--名前とデータ) that work without three.js or a browser. / three.js もブラウザーもなしで使える名前とデータ。
- Animals of [your own](docs/guides/three-js-scenes.md), beside the ones here. / 自作の生き物も一緒に泳がせられます。
- Nothing is drawn while nothing moves or while it is off screen. / 動いていないときや画面の外にあるときは、描画しません。

### What's in it / 入っているもの

| Group / なかま | Animals / 種類 | Some of them / 例 |
| --- | --- | --- |
| Reef fish / サンゴ礁の魚 | 27 | Clownfish, Blue tang, Yellow tang |
| Schooling fish / 群れをつくる魚 | 11 | Blue-green chromis, Sea goldie, Pacific sardine |
| Cool water / 冷たい海 | 5 | Garibaldi, California sheephead, Blue maomao |
| Giants / 大きな魚 | 6 | Napoleon wrasse, Giant grouper, Yellowfin tuna |
| Sharks / サメ | 11 | Grey reef shark, Blacktip reef shark, Leopard shark |
| Rays and turtles / エイとウミガメ | 7 | Reef manta ray, Spotted eagle ray, Green sea turtle |
| Pond and river / 池と川 | 33 | Goldfish, Koi, ochiba, Koi, red |
| Whales and dolphins / クジラとイルカ | 10 | Orca, Bottlenose dolphin, Humpback whale |
| Seals, otters and manatees / アザラシ・ラッコ・マナティー | 8 | California sea lion, Harbour seal, Sea otter |
| Penguins / ペンギン | 5 | Emperor penguin, Gentoo penguin, Humboldt penguin |
| On the rocks and sand / 岩と砂の生き物 | 23 | Antarctic sea star, Antarctic sea urchin, Blue sea star |
| Pond life / 池の生き物 | 6 | Red swamp crayfish, Ramshorn snail, Northern leopard frog |
| Octopus and relatives / タコとその仲間 | 2 | Giant Pacific octopus, Common cuttlefish |
| Crabs, shrimp and lobsters / カニ・エビ・イセエビ | 12 | Red reef crab, Green shore crab, Sally Lightfoot crab |
| Deep sea / 深海 | 8 | Humpback anglerfish, Sloane's viperfish, Spotted lanternfish |
| Unusual fish / 変わった魚 | 5 | Green moray eel, Spotted garden eel, Yellow seahorse |
| Tropical rivers / 熱帯の川 | 10 | Neon tetra, Discus, orange, Discus, striped |
| Jellyfish / クラゲ | 7 | Moon jelly, Pacific sea nettle, Lion's mane jellyfish |
| African lakes / アフリカの湖 | 6 | Zebra mbuna, Cobalt zebra mbuna, Red zebra mbuna (gold form) |
| Reptiles / は虫類 | 1 | Marine iguana |
| Partners / 助け合う生き物 | 4 | Cleaner wrasse, Remora, Pilot fish |
| Surprise guests / めずらしいお客さま | 1 | Swimming pig |
| Prehistoric sea / 太古の海 | 5 | Megalodon, Elasmosaurus, Ophthalmosaurus |
| Birds / 鳥 | 22 | Cape gannet, Herring gull, Common tern |
| Pets / ペット | 3 | Cat, Tabby cat, Golden retriever |
| Insects / 昆虫 | 6 | Blue morpho, Striped tiger butterfly, Cloudless sulphur |

The [demo](https://johnmorrisdotca.github.io/ikimono-animals/) shows every one, and `ANIMALS` lists them.

[デモ](https://johnmorrisdotca.github.io/ikimono-animals/?lang=ja)ですべて見られます。一覧は `ANIMALS` にあります。

<table>
<tr>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/reef-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/reef-desk-light.webp" alt="Seven blue tangs in 3D, swimming in different directions" width="420"></picture><br><em>Blue tangs, seven at once.</em></td>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/penguins-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/penguins-desk-light.webp" alt="Three emperor penguins under water, in 3D" width="420"></picture><br><em>Emperor penguins under water.</em></td>
</tr>
<tr>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/orca-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/orca-desk-light.webp" alt="An orca in 3D, seen from its side" width="420"></picture><br><em>An orca turns in the water.</em></td>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/octopus-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/octopus-desk-light.webp" alt="A red octopus in 3D with its arms spread" width="420"></picture><br><em>An octopus, arms spread.</em></td>
</tr>
<tr>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/gulls-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/gulls-desk-light.webp" alt="Three gulls in the air, in 3D, against a pale sky" width="420"></picture><br><em>Gulls, against the sky.</em></td>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/cat-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/cat-desk-light.webp" alt="The head of a grey and white cat, looking out of the picture" width="420"></picture><br><em>A cat, which looks where you point.</em></td>
</tr>
<tr>
<td colspan="2"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/embed-desk-dark.webp"><img src="https://raw.githubusercontent.com/johnmorrisdotca/ikimono-animals/main/docs/images/embed-desk-light.webp" alt="The panel that writes the code to put an animal in your own page, with a preview" width="640"></picture><br><em>Pick an animal and copy the code for your page.</em></td>
</tr>
</table>

## Use it in your project / プロジェクトで使う

### Install / インストール

```sh
npm install @johnmorrisdotca/ikimono-animals three
pnpm add @johnmorrisdotca/ikimono-animals three
yarn add @johnmorrisdotca/ikimono-animals three
```

### Install under another name / 別の名前でインストールする

```sh
npm install animals@npm:@johnmorrisdotca/ikimono-animals
```

```ts no-check
import { animal } from "animals";
```

### With a bundler / バンドラーを使う

A bundler moves the code, so copy the pictures to your public folder and say where they are.

バンドラーはコードを別の場所にまとめるので、写真を公開用のフォルダーにコピーして、場所を指定します。

```sh
cp -r node_modules/@johnmorrisdotca/ikimono-animals/dist/assets public/animals
```

```js no-run
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

setAssetBase("/animals/");
```

### React, Vue, Svelte and Angular / React、Vue、Svelte、Angular

```jsx
import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/react";

export const Shark = () => <IkimonoAnimal animal="greatwhite" style={{ width: 480, height: 320 }} />;
```

```vue
<script setup>
import "@johnmorrisdotca/ikimono-animals/element";
</script>

<template>
  <ikimono-animal animal="greatwhite" style="width: 480px; height: 320px"></ikimono-animal>
</template>
```

```svelte
<script>
  import "@johnmorrisdotca/ikimono-animals/element";
</script>

<ikimono-animal animal="greatwhite" style="width: 480px; height: 320px"></ikimono-animal>
```

In Vue, tell the compiler that `ikimono-` tags are custom elements. In Angular, add `CUSTOM_ELEMENTS_SCHEMA`. All of these run from [examples/](examples).

Vue では、`ikimono-` で始まるタグがカスタム要素であることをコンパイラーに伝えます。Angular では `CUSTOM_ELEMENTS_SCHEMA` を加えます。どの例も [examples/](examples) にあります。

### In three.js / three.js で使う

```js no-run
import { Tank } from "@johnmorrisdotca/ikimono-animals/three";
import * as THREE from "three";

const tank = await Tank.open({
  animals: { clownfish: 6, bluetang: 3 },
  size: [12, 6, 8], // width, height and depth, standing on y = 0
  seed: "reef", // the same seed swims the same way
});
tank.feed(new THREE.Vector3(0, 5, 0));
tank.world.rest = 1; // night: most of them settle low
```

[Animals in your own three.js scene](docs/guides/three-js-scenes.md) shows a whole page, with touch, food and rocks to swim around.

触る、えさをやる、岩をよけて泳がせる例は、[自分の three.js シーンに生き物を入れる](docs/guides/ja/three-js-scenes.md)にあります。

### Birds, insects and pets / 鳥、昆虫、ペット

```js no-run
import { Flyers, Pet } from "@johnmorrisdotca/ikimono-animals/three";
import * as THREE from "three";

const gulls = new Flyers("gull", { n: 6, how: "soar", at: [0, 20, -40] });
const cat = await Pet.open("cat", { unitsPerCm: 1 });
gulls.update(1 / 60);
cat.update(1 / 60, new THREE.Vector3(5, 0, 20)); // the place it watches
```

### In an iframe / iframe で使う

```html
<iframe src="https://johnmorrisdotca.github.io/ikimono-animals/embed.html?animal=greatwhite" title="Great white shark"
  width="480" height="400" loading="lazy" style="border: 0"></iframe>
```

The address takes `animal`, `count`, `background`, `paused` and `lang`.

アドレスには `animal`、`count`、`background`、`paused`、`lang` を指定できます。

## Examples / 使用例

### Names and facts / 名前とデータ

```js
import { animal } from "@johnmorrisdotca/ikimono-animals";

const shark = animal("greatwhite");
console.log(shark.name.en, shark.name.ja);
console.log(shark.facts.longest.value, shark.facts.longest.source);
```

### Search in three languages / 3つの言語で検索する

```js
import { search } from "@johnmorrisdotca/ikimono-animals";

console.log(search("penguin").length, search("くじら").length, search("Carcharodon").length);
```

### The credit beside a picture / 写真に添えるクレジット

```js
import { animal } from "@johnmorrisdotca/ikimono-animals";

for (const { by, licence, url } of animal("clownfish").credits) console.log(by, licence, url);
```

### The most threatened / 絶滅のおそれが高い生き物

```js
import { ANIMALS } from "@johnmorrisdotca/ikimono-animals";

for (const one of ANIMALS) if (one.facts.status?.value === "critically endangered") console.log(one.name.en);
```

### Another animal, by its id / id で別の生き物にする

```js no-run
document.querySelector("ikimono-animal").animal = "manta";
```

### A school that a button startles / ボタンで群れをおどろかせる

```html
<ikimono-animal animal="bluetang" count="7" style="height: 320px"></ikimono-animal>
<button type="button" onclick="document.querySelector('ikimono-animal').startle()">Startle</button>
```

## API

The [full reference](https://johnmorrisdotca.github.io/ikimono-animals/api.html) is made from the types. / [全 API の一覧](https://johnmorrisdotca.github.io/ikimono-animals/api.html)は型定義から作っています。

| Import / 読み込み元 | What it has / 内容 |
| --- | --- |
| `@johnmorrisdotca/ikimono-animals` | `ANIMALS`, `animal(id)`, `search(text)`. No three.js, no browser. / three.js もブラウザーも不要 |
| `…/element` | `<ikimono-animal>`, `setAssetBase(url)` |
| `…/react` | `<IkimonoAnimal>` |
| `…/three` | `Tank`, `Flyers`, `Pet`, `SPECIES`, `registerSpecies`, `water`, `lendWater`, `lendFiles` |
| `…/engine` | The parts that the animals are built from. It may change before 1.0. / 生き物を作る部品。1.0までは変わることがあります |
| `…/animals.json` | The list as JSON. / 一覧の JSON |

The element's attributes are `animal`, `count`, `background`, `paused` and `label`. Its methods are `play()`, `pause()`, `startle()` and `drive(view)`. It fires `ikimono-show` and `ikimono-error`.

要素の属性は `animal`、`count`、`background`、`paused`、`label` です。メソッドは `play()`、`pause()`、`startle()`、`drive(view)`、イベントは `ikimono-show` と `ikimono-error` です。

## Theming / 見た目の調整

`background` is `water`, `sky`, `room`, `none` or a CSS colour. For a gradient or a picture of your own, set `--ikimono-ground`. The parts `stage` and `picture` take styles too.

`background` には `water`、`sky`、`room`、`none` か CSS の色を指定します。グラデーションや画像を使うときは `--ikimono-ground` に指定してください。`stage` と `picture` は `::part()` でスタイルを変えられます。

```css
ikimono-animal {
  --ikimono-ground: linear-gradient(#123, #456);
  border-radius: 16px;
}
```

## Limits / できないこと

- The pets are heads only, for now. / ペットは今のところ頭だけです。
- The birds are simple shapes, made to be seen from some way off. / 鳥は、少し離れて見るための簡単な形です。
- Fish made from a photograph have the same markings on both sides. / 写真から作った魚は、左右の模様が同じです。
- 43 animals have no Japanese name here, because no source gave one. / 出典が見つからず、日本語の名前がない生き物が43種類あります。
- The pictures and meshes are about 12 MB in all. A page loads only those of the animals it shows. / 写真とメッシュは全部で約12MBです。ページが読み込むのは、表示する生き物の分だけです。

## Accessibility / アクセシビリティ

The element has `role="img"` and the animal's name as its label, in the language of the page. The arrow keys turn it. It stays still for visitors who prefer less motion, until they start it. The picture stays when 3D is not available.

要素には `role="img"` と、ページの言語に合わせた生き物の名前が付きます。矢印キーで回せます。動きを減らす設定の人には、再生するまで止まったまま表示します。3Dが使えないときは、写真を表示します。

## Browser support / 対応ブラウザー

Current Chrome, Edge, Firefox and Safari, on a computer or a phone, with WebGL 2. The names and facts run in Node 22 or later.

WebGL 2 に対応した、パソコンやスマートフォンの現行の Chrome、Edge、Firefox、Safari で動きます。名前とデータは Node 22 以降でも使えます。

## Languages / 言語

Names, groups, the demo and the guides are in English and Japanese. Add `?lang=ja` to an address for Japanese.

名前、なかま、デモ、ガイドは英語と日本語です。アドレスに `?lang=ja` を付けると日本語になります。

## Roadmap / 今後の予定

Whole bodies for the pets, more animals, and closer shapes for the birds.

ペットの全身、新しい生き物、近くで見られる鳥の形を加える予定です。

## Architecture / 構成

`src/engine/` has the swimming, the steering and the water. `src/animals/` has the animals that need a shape or a way of moving of their own, `src/air/` the birds and insects, `src/pets/` the pets. `src/element.ts` is the tag, which loads the rest when it is on screen. `data/` has the facts and credits, and `demo/` is the page.

`src/engine/` は泳ぎ、進路、水を受け持ちます。`src/animals/` には独自の形や動きのある生き物、`src/air/` には鳥と昆虫、`src/pets/` にはペットがあります。`src/element.ts` がタグで、画面に入ると残りを読み込みます。`data/` はデータとクレジット、`demo/` はデモのページです。

<a name="the-name"></a>

## The name / 名前

生き物 (*ikimono*) is Japanese for a living thing.

「生き物」は、動物や虫など、生きているもののことです。

## Where it comes from, and where it is used / 由来と使われている場所

Many animals are cut from photographs that people shared on iNaturalist, under CC0 or CC BY 4.0. A few are 3D scans by the Smithsonian Institution, under CC0. The others were shaped for this package. [CREDITS.md](CREDITS.md) names every maker. Lengths, depths and temperatures were read from FishBase, SeaLifeBase and WoRMS, and Red List statuses and Japanese names from Wikidata. This project is not affiliated with any of them.

生き物の多くは、iNaturalist で CC0 か CC BY 4.0 として公開された写真を切り抜いて作りました。スミソニアン協会の CC0 の3Dスキャンから作ったものもあります。残りは、このパッケージのために形を作りました。作者は [CREDITS.md](CREDITS.md) にすべて書いています。長さ、深さ、水温は FishBase、SeaLifeBase、WoRMS から、レッドリストの区分と日本語の名前は Wikidata から取りました。どの団体とも提携していません。

### Used by / 利用例

Nothing yet. / まだありません。

### The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Ikimono Animals is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Ikimono Animals は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

| Name / 名前 | Description / 説明 | Version | Downloads<br>last month |
| :-- | :-- | :-- | --: |
| **Drawings / 図とイラスト** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/chizu.webp" width="40" align="middle" alt=""> **[Chizu](https://github.com/johnmorrisdotca/chizu)** 地図 | Maps of the world and its regions<br>世界と各地域の地図 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/chizu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/chizu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/dougu-sports.webp" width="40" align="middle" alt=""> **[Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports)** 道具 | Sports emblems and gear as SVG<br>SVG のスポーツのエンブレムと用具 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dougu-sports-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dougu-sports-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/fuda-cards.webp" width="40" align="middle" alt=""> **[Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards)** 札 | Frames for collectible cards<br>コレクション用のカード枠 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/fuda-cards-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/fuda-cards-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/fune-ships.webp" width="40" align="middle" alt=""> **[Fune Ships](https://github.com/johnmorrisdotca/fune-ships)** 船 | Real ships in 3D<br>3Dの本物の船 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/fune-ships-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/fune-ships-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hako-devices.webp" width="40" align="middle" alt=""> **[Hako Devices](https://github.com/johnmorrisdotca/hako-devices)** 箱 | Computer, phone and console drawings<br>コンピューター、携帯電話、ゲーム機の図 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hako-devices-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hako-devices-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hata.webp" width="40" align="middle" alt=""> **[Hata](https://github.com/johnmorrisdotca/hata)** 旗 | Flags as SVG<br>SVG の旗 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hata-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hata-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hito-people.webp" width="40" align="middle" alt=""> **[Hito People](https://github.com/johnmorrisdotca/hito-people)** 人 | Moving 3D people, crowds, swimmers and divers. Not on npm yet.<br>動く3Dの人、群衆、泳ぐ人、ダイバー。npm ではまだ公開していません。 |  |  |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/ikimono-animals.webp" width="40" align="middle" alt=""> **[Ikimono Animals](https://github.com/johnmorrisdotca/ikimono-animals)** 生き物 | Animals in 3D that move. Not on npm yet.<br>3Dで動く生き物。npm ではまだ公開していません。 |  |  |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kamon-crests.webp" width="40" align="middle" alt=""> **[Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests)** 家紋 | Japanese family crests as SVG<br>日本の家紋を SVG で | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kamon-crests-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kamon-crests-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/koyomi-calendars.webp" width="40" align="middle" alt=""> **[Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars)** 暦 | Calendar icons and calendars as SVG<br>SVG のカレンダーアイコンと月間カレンダー | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/koyomi-calendars-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/koyomi-calendars-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kyogijo-stadiums.webp" width="40" align="middle" alt=""> **[Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums)** 競技場 | Sports venues drawn to scale<br>縮尺どおりに描いた競技場 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kyogijo-stadiums-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kyogijo-stadiums-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/senshu-jerseys.webp" width="40" align="middle" alt=""> **[Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys)** 選手 | Sports jerseys and kits as SVG<br>SVG のスポーツ用ジャージとユニフォーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/senshu-jerseys-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/senshu-jerseys-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/taisen-brackets.webp" width="40" align="middle" alt=""> **[Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets)** 対戦 | Tournament brackets as SVG<br>SVG のトーナメント表 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/taisen-brackets-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/taisen-brackets-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tatemono-towers.webp" width="40" align="middle" alt=""> **[Tatemono Towers](https://github.com/johnmorrisdotca/tatemono-towers)** 建物 | Towers and buildings drawn to scale<br>縮尺どおりに描いた塔や建物 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tatemono-towers-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tatemono-towers-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tsumiki-bricks.webp" width="40" align="middle" alt=""> **[Tsumiki Bricks](https://github.com/johnmorrisdotca/tsumiki-bricks)** 積み木 | Animals, houses and pictures in toy bricks. Not on npm yet.<br>おもちゃのブロックの動物、家、絵。npm ではまだ公開していません。 |  |  |
| **Games / ゲーム** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/domino.webp" width="40" align="middle" alt=""> **[Domino](https://github.com/johnmorrisdotca/domino)** ドミノ | Dominoes and Mexican Train<br>ドミノとメキシカントレイン | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/domino-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/domino-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/gunjin.webp" width="40" align="middle" alt=""> **[Gunjin](https://github.com/johnmorrisdotca/gunjin)** 軍人 | Hidden-rank strategy games<br>駒の階級を隠して遊ぶ戦略ゲーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/gunjin-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/gunjin-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hitotsu.webp" width="40" align="middle" alt=""> **[Hitotsu](https://github.com/johnmorrisdotca/hitotsu)** 一つ | A coloured-card shedding game<br>色つきのカードを出し切るゲーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hitotsu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hitotsu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/houseki.webp" width="40" align="middle" alt=""> **[Houseki](https://github.com/johnmorrisdotca/houseki)** 宝石 | Gem matching puzzles<br>宝石をそろえるパズル | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/houseki-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/houseki-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/jarajara.webp" width="40" align="middle" alt=""> **[Jarajara](https://github.com/johnmorrisdotca/jarajara)** ジャラジャラ | Mahjong tiles as SVG<br>SVG の麻雀牌 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jarajara-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jarajara-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/jirai.webp" width="40" align="middle" alt=""> **[Jirai](https://github.com/johnmorrisdotca/jirai)** 地雷 | Minesweeper with no guessing<br>当てずっぽうに頼らず解けるマインスイーパー | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jirai-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jirai-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/karakuri.webp" width="40" align="middle" alt=""> **[Karakuri](https://github.com/johnmorrisdotca/karakuri)** からくり | Eight hyper-casual puzzles<br>手軽に遊べる8種類のパズル | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/karakuri-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/karakuri-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kazu.webp" width="40" align="middle" alt=""> **[Kazu](https://github.com/johnmorrisdotca/kazu)** 数 | Sudoku and other number puzzles<br>ナンプレなどの数字パズル | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kazu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kazu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/korokoro.webp" width="40" align="middle" alt=""> **[Korokoro](https://github.com/johnmorrisdotca/korokoro)** コロコロ | Dice and their odds<br>ダイスと出目の確率 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/korokoro-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/korokoro-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kumimoji.webp" width="40" align="middle" alt=""> **[Kumimoji](https://github.com/johnmorrisdotca/kumimoji)** 組み文字 | A fast crossword tile game<br>文字タイルをクロスワードのように並べて速さを競うゲーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kumimoji-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kumimoji-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kyuubu.webp" width="40" align="middle" alt=""> **[Kyuubu](https://github.com/johnmorrisdotca/kyuubu)** キューブ | A cube puzzle, 2×2 to 7×7<br>回して遊ぶキューブパズル（2×2〜7×7） | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kyuubu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kyuubu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/meikyuu.webp" width="40" align="middle" alt=""> **[Meikyuu](https://github.com/johnmorrisdotca/meikyuu)** 迷宮 | Mazes on grids of many shapes<br>さまざまな形のマスで作る迷路 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/meikyuu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/meikyuu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/narabe.webp" width="40" align="middle" alt=""> **[Narabe](https://github.com/johnmorrisdotca/narabe)** 並べ | Abstract board games on one engine<br>一つのエンジンで動くアブストラクトゲーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/narabe-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/narabe-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/sugoroku.webp" width="40" align="middle" alt=""> **[Sugoroku](https://github.com/johnmorrisdotca/sugoroku)** 双六 | Backgammon and its variants<br>バックギャモンとその派生ルール | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/sugoroku-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/sugoroku-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/suido.webp" width="40" align="middle" alt=""> **[Suido](https://github.com/johnmorrisdotca/suido)** 水道 | A pipe puzzle<br>パイプをつなぐパズル | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/suido-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/suido-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tenka.webp" width="40" align="middle" alt=""> **[Tenka](https://github.com/johnmorrisdotca/tenka)** 天下 | A conquest game on a real map<br>実際の地図で遊ぶ征服ゲーム | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tenka-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tenka-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tobiishi.webp" width="40" align="middle" alt=""> **[Tobiishi](https://github.com/johnmorrisdotca/tobiishi)** 飛び石 | Peg solitaire<br>ペグ・ソリティア | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tobiishi-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tobiishi-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/toranpu.webp" width="40" align="middle" alt=""> **[Toranpu](https://github.com/johnmorrisdotca/toranpu)** トランプ | Playing cards and solitaire<br>トランプとソリティア | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/toranpu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/toranpu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tsunagi.webp" width="40" align="middle" alt=""> **[Tsunagi](https://github.com/johnmorrisdotca/tsunagi)** 繋ぎ | A connect-the-pairs puzzle<br>線をつなぐ論理パズル | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tsunagi-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tsunagi-d.svg) |
| **Look-ups / 辞典・データ** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/bushu.webp" width="40" align="middle" alt=""> **[Bushu](https://github.com/johnmorrisdotca/bushu)** 部首 | Find a kanji by its parts<br>漢字を部品から探す | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/bushu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/bushu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/darekana.webp" width="40" align="middle" alt=""> **[Darekana](https://github.com/johnmorrisdotca/darekana)** 誰かな | Japanese family names looked up<br>日本の名字を調べる | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/darekana-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/darekana-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/jisho.webp" width="40" align="middle" alt=""> **[Jisho](https://github.com/johnmorrisdotca/jisho)** 辞書 | Japanese words and kanji<br>日本語の単語と漢字 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jisho-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/jisho-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kinshu.webp" width="40" align="middle" alt=""> **[Kinshu](https://github.com/johnmorrisdotca/kinshu)** 金種 | Currencies, cash and exchange rates<br>通貨、現金、為替レート | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kinshu-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kinshu-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kotoba.webp" width="40" align="middle" alt=""> **[Kotoba](https://github.com/johnmorrisdotca/kotoba)** 言葉 | Word lists and word-game rules<br>単語リストとことば遊びのルール | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kotoba-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kotoba-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kuni.webp" width="40" align="middle" alt=""> **[Kuni](https://github.com/johnmorrisdotca/kuni)** 国 | Countries and their regions<br>世界の国と行政区画 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kuni-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kuni-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/meigen-sports.webp" width="40" align="middle" alt=""> **[Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports)** 名言 | Sports quotations and history<br>スポーツの名言と歴史 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/meigen-sports-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/meigen-sports-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/nanori.webp" width="40" align="middle" alt=""> **[Nanori](https://github.com/johnmorrisdotca/nanori)** 名乗り | Japanese names for test data<br>テストデータ用の日本人の名前 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/nanori-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/nanori-d.svg) |
| **Text tools / テキストツール** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/address-plus.webp" width="40" align="middle" alt=""> **[Address Plus](https://github.com/johnmorrisdotca/address-plus)** アドレスプラス | Address parsing and formatting<br>住所の解析と整形 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/address-plus-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/address-plus-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/dokokana.webp" width="40" align="middle" alt=""> **[Dokokana](https://github.com/johnmorrisdotca/dokokana)** どこかな | Japanese name search<br>日本人の名前の検索 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dokokana-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dokokana-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hikidashi.webp" width="40" align="middle" alt=""> **[Hikidashi](https://github.com/johnmorrisdotca/hikidashi)** 引き出し | Tools for Japanese text<br>日本語の文章に使える小さなツール | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hikidashi-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hikidashi-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kirimoji.webp" width="40" align="middle" alt=""> **[Kirimoji](https://github.com/johnmorrisdotca/kirimoji)** 切り文字 | A Japanese word splitter, with readings<br>日本語の文章の分かち書きと読み | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kirimoji-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kirimoji-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/korasiku.webp" width="40" align="middle" alt=""> **[Korasiku](https://github.com/johnmorrisdotca/korasiku)** コラシック | Many terms found in a text at once<br>文章の中の多くの語をまとめて検索 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/korasiku-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/korasiku-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/ludishtein.webp" width="40" align="middle" alt=""> **[Ludishtein](https://github.com/johnmorrisdotca/ludishtein)** ルーディシュタイン | The closest word in a list<br>いちばん近い単語の検索 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/ludishtein-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/ludishtein-d.svg) |
| **Developer tools / 開発ツール** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/rest-in-pieces.webp" width="40" align="middle" alt=""> **[REST in Pieces](https://github.com/spxis/rest-in-pieces)** レスト・イン・ピーシーズ | Seeded test data and REST APIs<br>シード値で再現できるテストデータと REST API | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/rest-in-pieces-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/rest-in-pieces-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/sumilabu-client.webp" width="40" align="middle" alt=""> **[SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client)** スミラブ・クライアント | A ticket and telemetry client<br>チケットとテレメトリーのクライアント | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/sumilabu-client-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/sumilabu-client-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/tane.webp" width="40" align="middle" alt=""> **[Tane](https://github.com/johnmorrisdotca/tane)** 種 | Seeded random numbers<br>シード値で再現できる乱数 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tane-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/tane-d.svg) |
| **Fonts / フォント** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/asanova.webp" width="40" align="middle" alt=""> **[Asanova](https://github.com/johnmorrisdotca/asanova)** アサノヴァ | A single-case Latin and kana display font<br>欧文大文字とかなの見出し用書体 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/asanova-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/asanova-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/dotastra.webp" width="40" align="middle" alt=""> **[Dotastra](https://github.com/johnmorrisdotca/dotastra)** ドタストラ | An alphabet of bars and dots<br>棒と点だけのアルファベットのフォント | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dotastra-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/dotastra-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/kamon-font.webp" width="40" align="middle" alt=""> **[Kamon Font](https://github.com/johnmorrisdotca/kamon-font)** 家紋フォント | Japanese family crests as a font<br>日本の家紋を収録したフォント | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kamon-font-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/kamon-font-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/michroma-jp.webp" width="40" align="middle" alt=""> **[Microma JP](https://github.com/johnmorrisdotca/michroma-jp)** ミクロマ | A wide Latin and kana display font<br>横長の欧文・かなの見出し用書体 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/michroma-jp-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/michroma-jp-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/moji-editor.webp" width="40" align="middle" alt=""> **[Moji Editor](https://github.com/johnmorrisdotca/moji-editor)** 文字エディター | An open-source glyph editor<br>フォントの字形を描くオープンソースのエディター | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/moji-editor-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/moji-editor-d.svg) |
| **Space Program X** | | | |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/chikyu-earth.webp" width="40" align="middle" alt=""> **[Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth)** 地球 | A line-drawn globe<br>線画の地球儀 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/chikyu-earth-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/chikyu-earth-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/hoshi-stars.webp" width="40" align="middle" alt=""> **[Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars)** 星 | Stars, constellations and sky maps<br>恒星、星座、星図 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hoshi-stars-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/hoshi-stars-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/uchusen-rockets.webp" width="40" align="middle" alt=""> **[Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets)** 宇宙船 | Rocket drawings and 3D views<br>ロケットの図と3D表示 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/uchusen-rockets-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/uchusen-rockets-d.svg) |
| <img src="https://johnmorrisdotca.github.io/kazoku-ui/cards/wakusei-planets.webp" width="40" align="middle" alt=""> **[Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets)** 惑星 | The Sun, planets and moons<br>太陽、惑星、衛星 | ![version](https://johnmorrisdotca.github.io/kazoku-ui/numbers/wakusei-planets-v.svg) | ![downloads](https://johnmorrisdotca.github.io/kazoku-ui/numbers/wakusei-planets-d.svg) |

**This package is Ikimono Animals.** All the demos share one header and footer and link to each other.

**このパッケージは Ikimono Animals です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Development / 開発

```sh
pnpm install
pnpm check
pnpm test:demo
pnpm site && pnpm preview
pnpm pictures
```

`pnpm check` runs lint, types, every example, the tests with their coverage floor, the guides and this README. `pnpm test:demo` opens the demo in a browser, and checks that it draws nothing when nothing moves. `pnpm pictures` retakes the pictures above.

`pnpm check` は、lint、型チェック、すべての使用例、テストとカバレッジの下限、ガイド、この README を確かめます。`pnpm test:demo` はデモをブラウザーで開き、何も動いていないときに描き直さないことも確かめます。`pnpm pictures` は上の画像を撮り直します。

## Contributing / 貢献

Open an issue. A new animal names the photograph or scan it is made from and the page of every figure. [CONTRIBUTING.md](CONTRIBUTING.md) has the rules.

問題や提案は issue へどうぞ。新しい生き物には、もとになった写真やスキャンと、すべての数字の出典を書いてください。決まりは [CONTRIBUTING.md](CONTRIBUTING.md)（英語）にあります。

## Changes / 変更履歴

See [CHANGELOG.md](CHANGELOG.md).

[CHANGELOG.md](CHANGELOG.md) を見てください。

## Licence / ライセンス

The code and the shapes made here are [MIT](LICENSE). Photographs and scans are CC0 or CC BY 4.0. If you show an animal under CC BY, name its maker: [NOTICE.md](NOTICE.md) says how.

コードと、ここで作った形は [MIT](LICENSE) です。写真とスキャンは CC0 か CC BY 4.0 です。CC BY の生き物を表示するときは、作者の名前を書いてください。書き方は [NOTICE.md](NOTICE.md) にあります。
