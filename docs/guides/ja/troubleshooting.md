---
title: トラブルシューティング
section: troubleshooting
order: 5
description: 写真のまま動かない、ファイルが見つからない、生き物が大きすぎる、小さすぎるときの直し方です。
---

## 写真しか表示されない

ブラウザーで WebGL が使えないか、ファイルが届いていません。理由は要素のイベントでわかります。

```js no-run
const view = document.querySelector("ikimono-animal");
view.addEventListener("ikimono-error", (event) => console.log(event.detail.animal, event.detail.message));
```

ネットワークの記録で `.webp` や `.json` が404になっているときは、写真の場所が違います。バンドラーを使うときは `dist/assets` をコピーして `setAssetBase` を呼んでください。くわしくは[バンドラー、フレームワーク、iframe](./pages-and-bundlers.md)にあります。

## 「Failed to resolve module specifier three」と出る

バンドラーを使わないページには、[はじめに](./getting-started.md)にあるインポートマップが必要です。最初のモジュールスクリプトより前に書いてください。

## 生き物が動かない

端末で動きを減らす設定にしていると、止まったまま表示されます。タグに `paused` があるときも同じです。要素の `play()` を呼ぶと動きます。

## シーンの中で大きすぎる、小さすぎる

`unitsPerCm` を指定しなければ、いちばん長い生き物が範囲の幅の4分の1になり、ほかの生き物も同じ縮尺になります。大きさの決まったものと並べるときは、シーンの中での1cmの長さを指定してください。

## 知らない id

`animal(id)` は、ない id には `undefined` を返します。`Tank.open` はエラーになります。id は `ANIMALS` にあります。
