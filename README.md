# かたっぽの旅

片方だけになった しましまの くつした「シマ」が、相棒を探して旅に出る、子ども向け（6歳〜）のブラウザRPGです。スマホとPCで遊べます。

## 遊ぶ・手元で動かす
組み立て（ビルド）は不要です。`site/` を簡単なサーバーで開きます。

```
npm start        # http://localhost:8000
```

Three.js と文字の書体はネットから読み込むため、インターネット接続が必要です。記録は遊ぶ人のブラウザの中だけに残り、どこにも送りません。

## 書類
| 知りたいこと | 書類 |
|---|---|
| いまの状態、残っていること、続きの始め方 | [docs/handover.md](docs/handover.md) |
| 遊び・物語・バトルの仕様 | [docs/spec.md](docs/spec.md) |
| 決めた理由、やめた案、失敗からの教訓 | [docs/decisions.md](docs/decisions.md) |
| キャラクターの絵を頼むときの文章 | [docs/character-prompts.md](docs/character-prompts.md) |
| Claude が最初に読む案内 | [CLAUDE.md](CLAUDE.md) |

## ファイル
遊ぶのに必要なものは、すべて `site/` の中です。種類ごとにフォルダを分けています。

```
site/
├── index.html        画面の骨組み。ここから css と js を読みこむ
├── img/              画像
│   ├── icon.png      タブやホーム画面のアイコン
│   ├── og.png        X などに URL を貼ったときに出る絵
│   └── character/    キャラクターの絵（1人1枚、横に5つの表情）
├── css/              見た目（色・大きさ・配置・動き）
└── js/               動き
    ├── main.js       入口。最初に読みこまれる
    ├── common/       どこでも使う道具：音・難しさの数値・記録
    ├── art/          絵を読みこむ、品物のドット絵を描く
    ├── world/        ステージごとの3Dの景色
    ├── battle/       4種類のバトル
    ├── game/         移動・会話・仲間・カメラなど、ゲームの土台
    └── story/        ステージごとの物語とせりふ、エンディング
```

### 直したいときに見る場所
| 直したいこと | ファイル |
|---|---|
| せりふ・物語の流れ | `site/js/story/stage1.js` 〜 `stage5.js` |
| 難しさ（敵の速さ・数） | `site/js/common/levels.js` |
| バトルの動き | `site/js/battle/` の `battle.js`（1）`dig.js`（2）`match.js`（3）`pair.js`（4） |
| 景色 | `site/js/world/` の `street.js` `park.js` `roof.js` `manor.js` `home.js` |
| 音楽・効果音 | `site/js/common/audio.js` |
| エンディングの絵とことば | `site/js/story/ending.js` |
| 色・文字の大きさ・ボタン | `site/css/`（画面ごとに1ファイル） |
| キャラクターの絵 | `art-src/` の元の絵を差しかえて `python3 convert.py` |

css は `index.html` に書いた順に読みこまれ、あとに書いたものが優先されます。並び順は変えないでください。

### そのほか
| 場所 | 中身 |
|---|---|
| `art-src/` | キャラクターの元の絵 |
| `convert.py` | 元の絵から `site/img/character/` を作る |
| `docs/` | 仕様書と引き継ぎの書類 |
| `tests/` | 自動の試験 |

## 公開
GitHub Pages で公開しています：https://mutsukisaito.github.io/game_OneSock/ 。リポジトリは公開（Public）です。手順といまの状態は [docs/handover.md](docs/handover.md) にあります。

## 自動の試験
`tests/` に、ゲームを自動で遊んで確かめる道具があります（Playwright が必要）。はじめに一度 `npm install` をします。`tests` フォルダで動かします。撮った画面は `tests/` に残ります。同時に動かすときは、`PORT` をずらしてください。

| 確かめること | 例 |
|---|---|
| ステージ1の通し | `PORT=9000 node st1.js phone 0` |
| ステージ2〜4の通し（1=ステージ2） | `PORT=9000 node s4.js phone 1 warp` |
| ステージ5（始めから次の場面まで） | `OK=1 PORT=9000 node s5.js phone 0 1` |
| バトル（ステージ1〜3） | `PORT=9000 node b.js phone dig` |
| バトル（ステージ4） | `PORT=9000 node p.js phone boss 1500 1 fuwa` |
| 「しらべる」場所 | `PORT=9000 node sp.js 2` |
| かべをたたく場面 | `PORT=9000 node kn.js phone` |
| 歩く仲間がチラつかないか（1秒60回、ステージ3） | `PORT=9000 node fl.js 60 3` |
| ステージの開き方 | `PORT=9000 node lk.js` |
| タップで青く光る部品がないか | `PORT=9000 node tap.js` |

見た目（css）だけを直したときは、`OLD=直す前のsiteフォルダ PORT=9000 node css.js` で、変わった所を一覧にできます。

## 記録（コミット）の書き方
何を変えたかが、日本語でわかるように書きます。例：「ステージ2の敵の手を少しおそくした」
