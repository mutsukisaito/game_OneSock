# かたっぽの旅

片方だけになった しましまの くつした「シマ」が、相棒を探して旅に出る、子ども向け（6歳〜）のブラウザRPGです。スマホとPCで遊べます。

## 遊ぶ・手元で動かす
組み立て（ビルド）は不要です。`site/` を簡単なサーバーで開きます。

```
npm start        # http://localhost:8000
```

Three.js と文字の書体はネットから読み込むため、インターネット接続が必要です。記録は遊ぶ人のブラウザの中だけに残り、どこにも送りません。

## ステージ
1. コインランドリーの うらろじ
2. おちばの こうえん
3. ゆうやけの しょうてんがい
4. はくしゃくの おやしき
5. しょうねんの いえ

## ファイル
| 場所 | 中身 |
|---|---|
| `site/main.js` | 物語・移動・会話・章の進み方 |
| `site/world.js` `park.js` `roof.js` `manor.js` `home.js` | 各章の景色 |
| `site/battle.js` `dig.js` `match.js` `pair.js` | 4種類のバトル |
| `site/levels.js` | 難しさの数値 |
| `site/ending.js` | エンディングの絵 |
| `site/sprites.js` `art.js` | キャラクターと持ち物の絵 |
| `site/audio.js` | 音楽と効果音 |
| `art-src/` → `convert.py` → `art/` と `site/art.js` | 元の絵からゲーム用の絵を作る |
| `character-prompts.md` | キャラクターの絵を頼むときの文章 |

## 公開
いまは非公開です。公開するときは、GitHubの Settings → Pages → Source を「GitHub Actions」にしてから、Actions → 「Webで公開」→ Run workflow を押します（無料プランでは、リポジトリを Public にする必要があります）。

## 自動の試験
`tests/` に、ゲームを自動で遊んで確かめる道具があります（Playwright が必要）。例：`cd tests && PORT=9000 node s5.js phone 0 1`（最終章の始めから次の場面まで）。撮った画面は `tests/` に残ります。
