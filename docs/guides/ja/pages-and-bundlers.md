---
title: バンドラー、フレームワーク、iframe
section: how-to
order: 2
description: Vite、webpack、React、Vue、Svelte、Angular でタグを使う方法と、iframe で埋め込む方法です。
---

## バンドラーを使う

バンドラーはコードを別の場所にまとめるので、写真とメッシュの置き場所が必要です。公開用のフォルダーにコピーしてください。

```sh
cp -r node_modules/@johnmorrisdotca/ikimono-animals/dist/assets public/animals
```

最初の生き物を表示する前に、場所を一度だけ伝えます。

```js no-run
import { setAssetBase } from "@johnmorrisdotca/ikimono-animals/element";

setAssetBase("/animals/");
```

[Vite](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples/vite) と [webpack](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples/webpack) の動く例が、リポジトリにあります。

## React

```jsx
import { IkimonoAnimal } from "@johnmorrisdotca/ikimono-animals/react";

export const Shark = () => <IkimonoAnimal animal="greatwhite" style={{ width: 480, height: 320 }} />;
```

props はタグの属性と同じです。`ref` で要素を受け取れます。

## Vue

このタグがカスタム要素であることを Vue に伝えてから、テンプレートで使います。

```js no-check
import vue from "@vitejs/plugin-vue";

export default { plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("ikimono-") } } })] };
```

## Svelte と Angular

Svelte では特別な設定はいりません。Angular では、コンポーネントの `schemas` に `CUSTOM_ELEMENTS_SCHEMA` を加えます。どちらも[使用例](https://github.com/johnmorrisdotca/ikimono-animals/tree/main/examples)にあります。

## iframe で使う

スクリプトを動かせないサイトでは、埋め込み用のページを iframe で表示します。アドレスには `animal`、`count`、`background`、`paused`、`lang` を指定できます。

```html
<iframe src="https://johnmorrisdotca.github.io/ikimono-animals/embed.html?animal=greatwhite" title="Great white shark"
  width="480" height="400" loading="lazy" style="border: 0"></iframe>
```

## クレジット

CC BY 4.0 の写真から作った生き物がたくさんあります。表示するときは、作者の名前を書いてください。作者は `animal(id).credits` でわかります。埋め込み用のページには、出典へのリンクがあります。
