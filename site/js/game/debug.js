// 試験用の入口。tests/ の自動試験や、ブラウザの開発者ツールから katappo.○○ で使う
// 遊ぶ人の画面には、何も出ない
import { active } from '../battle/battle.js';
import { $ } from '../common/page.js';
import { actors, addActor } from './actor.js';
import { pointsOfInterest, setMode } from './control.js';
import { drawHud } from './party.js';
import { resizeScreen, toScreen } from './screen.js';
import { chara, game } from './state.js';

export function initDebug() {
  window.katappo = {
    // いまの状態をまとめて見る
    get s() {
      const { hero } = chara,
        { bringing } = game;
      return {
        x: hero.x,
        z: hero.z,
        mode: game.mode,
        ci: game.stageIndex,
        stage: game.step,
        party: game.party.map((a) => a.id),
        mem: game.memories.map((m) => m.name),
        q: game.quality,
        clock: game.clock,
        talk: !$('#talk').hidden,
        line: $('#line').textContent,
        act: !!game.nearby,
        tapping: game.tapping?.n ?? null,
        wish: game.wish && $('#hint').textContent,
        bring: bringing && {
          a: toScreen(bringing.a.x, 1, bringing.a.z),
          b: toScreen(bringing.b.x, 1, bringing.b.z),
        },
      };
    },
    // ステージ3・4の、n 番目の場面へとぶ
    skip4(n = 4) {
      const { kakeru, moko, fuwa, goro, hero, count } = chara,
        inManor = game.stageIndex === 3;
      game.step = n;
      game.lead = null;
      game.party = inManor ? [moko, fuwa, goro] : [kakeru, moko, fuwa];
      drawHud();
      hero.x = 47.6;
      game.gate = inManor ? [27, 27, 37.4, 51, 68][n] : 50;
      if (inManor && n > 2) {
        game.world.slide.visible = false;
        chara.aibo ||= addActor('aibo', 53.9, -2);
        count.x = 52;
      }
      game.trail.length = 0;
      if (game.mode !== 'play') setMode('play');
    },
    // ステージ5の、n 番目の場面へとぶ
    jump(n) {
      const { aibo, moko, fuwa, hero } = chara;
      game.step = n;
      game.party = [[aibo, moko, fuwa], [aibo, fuwa], [aibo], [aibo]][n];
      if (n) moko.m.visible = moko.sh.visible = false;
      if (n > 1) fuwa.m.visible = fuwa.sh.visible = false;
      drawHud();
      game.gate = [19, 39, 47, 63][n];
      hero.x = [2, 23, 37, 54][n];
      if (n === 3) {
        chara.boss = chara.wanda = chara.nyan = chara.count = { x: 46, z: 0 };
        game.world.light(99);
      }
      game.trail.length = 0;
    },
    // 主人公を、その場所へ動かす
    warp(x, z = 0) {
      chara.hero.x = x;
      chara.hero.z = z;
    },
    active,
    actors,
    // i 番目の「話せる相手・しらべられる場所」が、画面のどこにあるか
    at: (i) => {
      const a = pointsOfInterest().at(i);
      return toScreen(a.x, a.talk ? a.h * 0.5 : 1.7, a.z);
    },
    // 画質を n に決めて、自動で変わらないようにする
    quality(n) {
      game.quality = n;
      resizeScreen();
      game.fpsFrames = game.fpsTime = -1e9;
    },
  };
}
