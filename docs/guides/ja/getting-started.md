---
title: はじめに
section: tutorial
order: 1
description: タグ一つでサメをウェブページに置き、データを調べます。
---

Ikimono Animals（生き物）には、魚、サメ、クジラ、ペンギン、鳥、昆虫、ペットの3Dモデルが入っていて、それぞれの動き方で動きます。タグ一つでページに一匹置けます。three.js のシーンに何匹も入れるのも、数行で済みます。

## ページに一匹置く

このページにビルドはいりません。インポートマップで、three.js の場所をブラウザーに伝えます。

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

最初は写真が表示されます。要素が画面に入ると three.js を読み込み、写真が動く生き物に替わります。ドラッグや矢印キーで回せます。タップするとおどろきます。

## 数と背景を変える

```html
<ikimono-animal animal="clownfish" count="6"></ikimono-animal>
<ikimono-animal animal="gull" count="4" background="sky"></ikimono-animal>
<ikimono-animal animal="cat" background="none"></ikimono-animal>
```

`animal` には id を指定します。id は[デモ](https://johnmorrisdotca.github.io/ikimono-animals/?lang=ja)で確かめられます。`count` は数です。`background` には `water`、`sky`、`room`、`none` か、CSS の色を指定します。

## データを調べる

生き物の一覧は、three.js もブラウザーもなしで使えます。

```js
import { animal, search } from "@johnmorrisdotca/ikimono-animals";

const shark = animal("greatwhite");
console.log(shark.name.en, shark.name.ja, shark.latin);
console.log(shark.facts.longest.value, shark.facts.longest.source);
console.log(search("ペンギン").map((one) => one.id));
```

どの数字にも、出典のページが `source` に入っています。出典が見つからなかった数字は入れていません。

## 次に読むもの

- [バンドラー、フレームワーク、iframe](./pages-and-bundlers.md)
- [自分の three.js シーンに生き物を入れる](./three-js-scenes.md)
