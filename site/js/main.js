// ゲームの入口。index.html から最初に読みこまれる
// 読む順番のおすすめ：このファイル → game/loop.js（くり返し）→ story/stage1.js（物語）
import { loadArt } from './art/sprites.js';
import { $ } from './common/page.js';
import { initControl } from './game/control.js';
import { initDebug } from './game/debug.js';
import { startLoop } from './game/loop.js';
import { initScreen } from './game/screen.js';
import { initTitle } from './game/title.js';

async function boot() {
  // 看板の文字に使う書体を待つ（2.5秒たっても来なければ、先へ進む）
  const font = document.fonts
    .load(
      '16px DotGothic16',
      'コインランドリーひみつきちさがしていますおちばこうえんしょうてんがいワンダずっとまってる→ほんやおふろパンくすりはなもちゃまよいものひろばそうだんじょ',
    )
    .catch(() => {});
  await Promise.race([font, new Promise((r) => setTimeout(r, 2500))]);
  await loadArt(); // キャラクターの絵

  initScreen(); // 3Dの画面
  initControl(); // キーボードと指の操作
  initTitle(); // スタート画面
  startLoop(); // ここから、くり返し描き始める
  initDebug(); // 試験用の入口
}

// うまく始められなかったときは、わかる言葉で知らせる
boot().catch((e) => {
  console.error(e);
  $('#play').textContent = 'ひょうじ できませんでした';
  $('#chap').textContent = 'この きかいでは 3Dの えが うごかないみたい。べつの ブラウザで ためしてね。';
});
