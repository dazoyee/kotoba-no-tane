# コントリビューションガイド

「ことばのたね」を手元で動かし、変更して公開するまでの手順です。
遊び方は [README.md](README.md) にあります。

## 開発環境の構築

- Node.js（公開時に使う版は [deploy.yml](.github/workflows/deploy.yml) の `node-version` で決めています）
- 手元で配信するための簡易サーバー（下の例では Python 3）

```sh
npm install
```

アプリ本体は素の HTML / CSS / JavaScript で、依存パッケージは公開用のファイルを作るためだけに使います。
読み上げは Web Speech API、記録の保存は localStorage を使い、サーバーもデータベースも持ちません。

## ビルドと動作確認

```sh
npm run build
python3 -m http.server 8000 -d dist
# http://localhost:8000/ を開く
```

- 見た目や動きだけを確かめるなら、ビルドせずにリポジトリの直下を配信しても動きます。
- Service Worker は `https://` か `localhost` でのみ動きます。オフラインでの動作と自動更新は、`dist/` を配信して確かめてください。

自動テストは無いので、変更後は次を画面で確かめます。

- ホーム → クイズ → ずかん → 設定 が一通り動く
- ブラウザのコンソールにエラーが出ていない
- 足した絵やことばが表示され、読み上げが自然に聞こえる

## ファイル構成

```
index.html              画面の土台
css/style.css           見た目
js/app.js               画面・音声・クイズの処理
js/words.js             ことばデータ
manifest.webmanifest    PWA の設定
img/words/              ことばの絵（<ID>.svg）
img/extra/              「いろ」の例にだけ使う絵
img/ui/                 お花・星・芽など、画面の飾りの絵
icons/                  アイコン（icon.svg が元データ）
tools/make-icons.cjs    icon.svg から PNG を作るスクリプト
tools/build.js          公開用の dist/ と Service Worker（オフライン対応・自動更新）を作るスクリプト
```

公開するファイルやフォルダを増やしたときは、`tools/build.js` の一覧に足してください。

`tools/make-icons.cjs` は Playwright を使いますが、`package.json` の依存には含めていません。
アイコンを作り直すときは、Playwright を使える環境で `node tools/make-icons.cjs` を実行します。

## ことばを追加・変更する

`js/words.js` を編集します。

```js
w('inu', 'いぬ', 'わんわん！', '犬'),
// ID,   表示,   ひとこと,     読み上げ用の表記（省略可）
```

- 絵は `img/words/<ID>.svg` を表示します。ことばを足すときは同じ名前で絵も足してください（`viewBox="0 0 200 200"`、背景は透明、文字なし）
- 「いろ」は `c('aka', 'あか', '#E53935', 'りんごの いろ', '赤', ['words/ringo', 'words/ichigo', 'words/tomato'])` の形で、最後がその色のものの絵（`img/` からのパス）です
- 絵の動きは `js/app.js` の `MOTION`（なかまごと）と `WORD_MOTION`（ことばごと）で変えられます
- 読み上げ用の表記は、短い語（「め」「て」「は」など）を正しく読ませるために漢字で指定しています。読み方がおかしい語があれば、ここをひらがな／漢字に変えて調整してください
- 「ひとこと」は助詞の「は」「へ」を避けると読みまちがいが起きにくくなります

## コーディング規約

- パスはすべて相対指定にする。GitHub Pages ではサブディレクトリの下で配信されるため。
- 外部の CDN や API に実行時に依存しない。オフラインで動かし、記録を端末の外へ出さないため。
- 絵は SVG のイラストで描き、絵文字・写真・外部の素材は使わない。

## コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/ja/) に従い、概要は日本語で書きます。

```
feat: 新しい版を自動で取り込み、ホームで切り替える
```

## ブランチと公開の流れ

1. `main` の上で直接コミットする
2. 遊びの内容や見た目を変えたときは、`js/app.js` の `VERSION`（設定画面に出す版）を上げる
3. 上の「ビルドと動作確認」を通す
4. `main` に push すると、GitHub Actions がビルドして GitHub Pages に公開する

push がそのまま公開になるので、確認は push の前に済ませてください。

外部からの変更は、fork して PR を出してください。PR ではビルドが自動で走らないので、出す前に手元で確認してください。

フォークして自分の GitHub Pages で公開するときは、リポジトリの **Settings** → **Pages** で **Source** を「GitHub Actions」にします。

## 更新のしくみ

Service Worker は、公開するファイルの中身から [Workbox](https://developer.chrome.com/docs/workbox) がビルドのたびに作ります。
ファイルを変えて公開すれば端末側も入れ替わるので、キャッシュの番号を手で上げる必要はありません。
