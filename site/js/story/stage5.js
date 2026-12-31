// ステージ5「しょうねんの いえ」の物語
// scenes5 … 場面ごとの、せりふと動き。await は「終わるまで待つ」という意味
// stage5 … どこまで歩いたら、どの場面が始まるか
// （say や walk など、よく使うものの説明は stage1.js のはじめにある）
import { pairBattle } from '../battle/pair.js';
import { music, sfx } from '../common/audio.js';
import { levelIndex } from '../common/levels.js';
import { $, touch } from '../common/page.js';
import { setClear } from '../common/save.js';
import { actors, addActor } from '../game/actor.js';
import { setMode } from '../game/control.js';
import { burst, fade, wait, walk } from '../game/effects.js';
import { cameraAt } from '../game/loop.js';
import { drawHud } from '../game/party.js';
import { FUWA, KAKERU, MITO, MOKO, PICHA, chara, game } from '../game/state.js';
import { say } from '../game/talk.js';
import { PAFF, bring, meet, waitForHold, waitForTaps } from '../game/touch-scenes.js';
import { playEnding } from './ending.js';
import { STAGES, scenes } from './index.js';

export const scenes5 = {
  // 夜明け前の帰り道
  async road() {
    await wait(0.6);
    await say('aibo', 'よるが、もうすぐ おわるね。');
    await say('shima', 'あの おかの したが、ぼくたちの いえだよ。', 'happy');
    await say('moko', 'シマが ふたり いると、しましまが いっぱいだねえ。', 'happy');
    setMode('play');
  },

  // モコ：長押しで合図の光を送ると、川むこうから返ってくる
  async signal() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 11.8, 0.5);
    walk(chara.aibo, 10.2, 0.7, 6);
    walk(chara.fuwa, 8.6, 0.4, 6);
    await walk(chara.moko, 14.2, -1.6, 5);
    chara.moko.dir = 1;
    chara.hero.dir = 1;
    game.cameraGoal = { x: 13.4, z: -1.2, k: game.tall ? 1.15 : 1, y: 0.5 };
    await say('moko', '……あのね。かわの むこうに、ちいさな まどが あるの。');
    await say('moko', 'フカと、やくそくしてたの。まいごに なったら、よるの おわりに ひかろうって。');
    await say('moko', 'でも、ちゃんと ひかれるかな……。', 'sad');
    music('quiet');
    chara.moko.back = true;
    // gl … モコの光／far … 川むこうの、返事の光
    const gl = game.world.halo('#e6c2ff', 1, chara.moko.x, 1.4, chara.moko.z + 0.3, 0),
      far = game.world.far;
    for (let i = 0; i < 2; i++) {
      // c … 光のたまりぐあい（0〜1）。押している間ふえ、はなすとへる
      let c = 0,
        beat = 0;
      await waitForHold(
        chara.moko,
        touch ? 'がめんを ながおし して、ひかりを おくろう' : 'ながおし して、ひかりを おくろう',
        (dt, on) => {
          c = Math.max(0, Math.min(1, c + (on ? dt / 1.8 : -dt / 1.5)));
          gl.material.opacity = c * 0.95;
          gl.scale.setScalar(1 + c * 8);
          if (on && (beat -= dt) <= 0) {
            beat = 0.45;
            sfx('glow');
          }
          return c >= 1;
        },
      );
      burst(chara.moko.x, 1.6, chara.moko.z, 16, ['#e6c2ff', '#ffffff']);
      // 光が、ゆっくり消える
      let f = 1;
      await waitForHold(chara.moko, '……', (dt) => {
        f -= dt / 1.1;
        gl.material.opacity = Math.max(0, f);
        return f <= 0;
      });
      if (!i) {
        await wait(1);
        await say('fuwa', 'もう いちど。……こんどは、ゆっくりね。');
        chara.moko.back = true;
      }
    }
    await wait(1.3);
    // 川むこうの光が、点いたり消えたりする
    let f = 0;
    sfx('glow');
    await waitForHold(chara.moko, '……！', (dt) => {
      f += dt;
      far.material.opacity = Math.max(0, Math.sin(f * 3.2)) * 0.95;
      return f > 3.4;
    });
    far.material.opacity = 0.6;
    chara.moko.back = false;
    chara.moko.hop(8);
    await say('moko', '……フカだ！ フカが、ひかってる！', 'happy');
    chara.fuka = addActor('fuka', 21.5, -0.6);
    await walk(chara.fuka, 17.8, -0.6, 5);
    chara.fuka.dir = -1;
    game.cameraGoal = {
      x: game.tall ? 16 : 14.6,
      z: -1,
      k: game.tall ? 1.15 : 1.05,
      y: game.tall ? 0.5 : -0.6,
    };
    await say('fuka', 'モコ、みえたよ。いちばん ちいさくて、いちばん きれいな ひかり。', 'happy');
    await bring(chara.moko, chara.fuka);
    await meet(chara.moko, chara.fuka);
    music(STAGES[game.stageIndex].song);
    chara.moko.dir = -1;
    await say('moko', 'わたし、くらいの こわかったけど……みんなが いたから、ひかれたの。', 'happy');
    game.memories.push(MOKO);
    drawHud();
    sfx('join');
    await say('', '「モコの ボタン」を もらった！');
    far.material.opacity = 0;
    game.party.splice(game.party.indexOf(chara.moko), 1);
    drawHud();
    chara.moko.mood = chara.fuka.mood = 'happy';
    walk(chara.moko, 24.5, -1.4, 4.4);
    await walk(chara.fuka, 26, -1.4, 4.4);
    chara.moko.remove();
    chara.fuka.remove();
    gl.removeFromParent();
    gl.material.dispose();
    await wait(0.4);
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 39;
    game.step = 1;
    setMode('play');
  },

  // フワ：聞こえた足音と同じ数だけ返事をすると、片割れが近づいてくる（3回）
  async still() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 27.2, 0.5);
    walk(chara.aibo, 25.6, 0.7, 6);
    await walk(chara.fuwa, 29.4, -0.3, 3.4);
    chara.hero.dir = 1;
    chara.fuwa.dir = -1;
    game.cameraGoal = { x: 28.8, z: 0, k: game.tall ? 1.1 : 0.95, y: 0 };
    await say('fuwa', 'ねえ。ちょっと、とまって いい？');
    await say('shima', 'なにか きこえるの？');
    music('quiet');
    await say('fuwa', 'しーっ……。とおくで、ポフ、ポフって。');
    chara.fuwa.dir = 1;
    chara.powa = addActor('powa', 44, -0.3);
    chara.powa.dir = -1;
    // 相手の足音：床を鳴らして、文字でも見せる
    const call = async (n) => {
      await wait(0.35);
      $('#hint').textContent = '……';
      document.body.classList.add('bring');
      game.wish = { who: { x: Math.min(chara.powa.x, game.tall ? 33 : 37), z: -0.3 }, step: () => false };
      for (let i = 0; i < n; i++) {
        $('#hint').textContent = 'ポフ '.repeat(i + 1).trim();
        sfx('paff');
        chara.powa.hop(3);
        burst(chara.powa.x, 0.4, chara.powa.z, 4, ['#ffd0e4']);
        await wait(0.62);
      }
      await wait(0.5);
      game.wish = null;
      document.body.classList.remove('bring');
      await wait(0.25);
    };
    await say('fuwa', 'わたしも、おなじ かずだけ ならして みるね。いっしょに やって くれる？', 'happy');
    for (const [r, n] of [2, 4, 3].entries()) {
      for (let miss = 0; ; miss++) {
        await call(n);
        const m = await waitForTaps(chara.fuwa.x, PAFF);
        await wait(0.3);
        if (m === n) break;
        if (m)
          await say(
            'fuwa',
            miss
              ? `ポフが、${n}かい きこえたよ。`
              : 'あれ？ ちょっと ちがったかな。もう いちど、きいてみよう。',
          );
      }
      chara.fuwa.hop(5);
      await walk(chara.powa, [38, 34.4, 32.6][r], -0.3, 4);
      if (r < 2)
        await say(
          'fuwa',
          ['……きこえたみたい！ すこし、ちかくなった。', 'この ならしかた……。もしかして！'][r],
          'happy',
        );
    }
    await say('fuwa', '……やっぱり、ポワだ！', 'happy');
    walk(chara.fuwa, 30, -0.3, 2);
    await walk(chara.powa, 31.6, -0.3, 2.4);
    chara.powa.dir = -1;
    await meet(chara.fuwa, chara.powa);
    await say('powa', 'フワ〜。おへんじ、ちゃんと きこえたよ。', 'happy');
    await say('fuwa', 'うん。ゆっくり きいてたら、あえた。', 'happy');
    music(STAGES[game.stageIndex].song);
    chara.fuwa.dir = -1;
    await say('fuwa', 'シマ、シマ。いそぐ ひも、たまに とまってね。いい おとが するから。', 'happy');
    game.memories.push(FUWA);
    drawHud();
    sfx('join');
    await say('', '「フワの ボタン」を もらった！');
    game.party.splice(game.party.indexOf(chara.fuwa), 1);
    drawHud();
    chara.fuwa.mood = chara.powa.mood = 'happy';
    walk(chara.fuwa, 21.5, 1.8, 3.4);
    await walk(chara.powa, 23.2, 1.8, 3.4);
    chara.fuwa.remove();
    chara.powa.remove();
    await wait(0.4);
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 47;
    game.step = 2;
    setMode('play');
  },

  // みんなで ペアづくり（負けはない）
  async all() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 41.6, 0.5);
    await walk(chara.aibo, 40, 0.6, 5);
    chara.hero.dir = chara.aibo.dir = 1;
    game.cameraGoal = { x: game.tall ? 44.6 : 44.4, z: -0.4, k: game.tall ? 1.65 : 1.1, y: 0.3 };
    await say('shima', 'わあ。かたっぽが、こんなに……。');
    await say('aibo', 'みんな、まいごなんだ。まちも、まっくら。', 'sad');
    await say('shima', 'よし、ぼくたちで あいてを さがそう！', 'happy');
    await say('aibo', 'でも、ふたりじゃ あさまで かかるよ……。', 'sad');
    await wait(0.5);
    chara.boss = addActor('oyabun', 56, -0.9, 3.2);
    chara.chuta = addActor('chuta', 57.6, 1.3, 2.3);
    chara.wanda = addActor('wanda', 59, 0.1, 2.9);
    chara.nyan = addActor('nyan', 60.6, -1.5, 2.9);
    chara.count = addActor('count', 62, -1.9, 3.2);
    chara.count.float = true;
    chara.goro = addActor('goro', 63.4, 1.1, 2.2);
    sfx('join');
    walk(chara.boss, 44.4, -1.5, 9);
    walk(chara.chuta, 44, 1.5, 9);
    walk(chara.wanda, 46.2, 0.3, 9);
    walk(chara.nyan, 47.4, -1.8, 9);
    walk(chara.count, 49.6, -1.4, 9);
    await walk(chara.goro, 48.4, 1.3, 9);
    [chara.boss, chara.chuta, chara.wanda, chara.nyan, chara.count, chara.goro].forEach((a) => {
      a.dir = -1;
      a.hop(6);
    });
    await say('oyabun', 'がはは！ しわけなら、おれさまに まかせろ！', 'happy');
    await say('wanda', 'ぼくも、みつけるの とくい！', 'happy');
    await say('nyan', 'めが いいのは、だれだったかニャ？', 'happy');
    await say('count', 'ひとりも、ひとりぼっちに しない。……こんどは、ほんとうにね。', 'happy');
    await say('', 'みんなで かたっぽを そろえよう！ まけは ないから、あわてなくて だいじょうぶ。');
    actors.forEach((a) => {
      a.m.visible = a.sh.visible = false;
    });
    game.cameraGoal = { x: 45, z: 0, k: 0.8, y: game.tall ? -3.4 : -1.6 };
    const n = [10, 13, 16][levelIndex()];
    const r = await pairBattle({
      count: 9,
      pairs: 3,
      like: [0, 0.15, 0.35][levelIndex()],
      moko: 6,
      coop: {
        goal: n,
        last: { a: ['mitten', 0], b: ['rainboot', 10] },
        steps: [
          { at: 0, id: 'oyabun', text: 'おやぶん「よーく みろよ！」', act: 'glow' },
          { at: Math.round(n * 0.25), id: 'wanda', text: 'ワンダ「ここに あるよ！」', act: 'glow' },
          { at: Math.round(n * 0.5), id: 'nyan', text: 'ニャンゴロー「ならべたニャ」', act: 'line' },
          { at: Math.round(n * 0.75), id: 'count', text: 'はくしゃく「さわるだけで いい」', act: 'zip' },
        ],
      },
    });
    actors.forEach((a) => {
      a.m.visible = a.sh.visible = true;
    });
    game.stats.items += r.me;
    game.stats.best = Math.max(game.stats.best, r.best);
    game.world.lost.forEach((p) => {
      p.visible = false;
    });
    game.cameraGoal = { x: 45, z: -2, k: game.tall ? 1.5 : 1.25, y: 1.4 };
    actors.forEach((a) => {
      a.back = true;
    });
    music('quiet');
    await wait(1);
    for (let i = 1; i <= game.world.panes; i++) {
      game.world.light(i);
      if (i % 2) sfx(i % 4 === 1 ? 'tap' : 'glow');
      await wait(0.13);
    }
    game.flash = 0.3;
    await wait(1.4);
    actors.forEach((a) => {
      a.back = false;
      a.mood = 'happy';
    });
    music(STAGES[game.stageIndex].song);
    game.cameraGoal = { x: 44.7, z: -0.4, k: game.tall ? 1.7 : 1.1, y: 0.3 };
    await say('chuta', 'まちが、ひかってる……！', 'happy');
    await say('goro', 'ちがう ふたつも、ええ コンビに なったのう。', 'happy');
    await say('oyabun', 'ほれ、いけ。ひが のぼるまえに、かえるんだろ？', 'happy');
    chara.hero.dir = chara.aibo.dir = 1;
    await say('shima', 'みんな、ありがとう！', 'happy');
    [chara.boss, chara.chuta, chara.wanda, chara.nyan, chara.count, chara.goro].forEach((a) => {
      a.hop(7);
    });
    await wait(0.8);
    actors.forEach((a) => {
      a.mood = 'idle';
    });
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 63;
    game.step = 3;
    music('quiet');
    setMode('play');
  },

  // 家に帰り、ふたりで引き出しに入る。このあとエンディングへ
  async door() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.aibo, 58.2, -1.6, 3.4);
    await walk(chara.hero, 60, -1.6, 3.4);
    chara.hero.back = chara.aibo.back = true;
    game.cameraGoal = { x: 60.4, z: -2.6, k: game.tall ? 1.1 : 1.05, y: game.tall ? 0.7 : -0.7 };
    await wait(1.8);
    chara.hero.back = false;
    chara.hero.dir = -1;
    await say('shima', '……ただいま。', 'happy');
    chara.aibo.back = false;
    chara.aibo.dir = 1;
    await say('aibo', 'ただいま。', 'happy');
    await wait(0.5);
    await fade(1);
    const set = (a, x, z) => {
      a.x = x;
      a.z = z;
      a.moving = 0;
      a.dir = 1;
      a.back = false;
      a.mood = 'idle';
    };
    set(chara.hero, 82.6, 0.3);
    set(chara.aibo, 81.1, 0.3);
    game.cameraGoal = { x: 84.6, z: -0.6, k: game.tall ? 1.25 : 1, y: 0.2 };
    cameraAt.set(84.6, 0, -0.6);
    await wait(0.4);
    await fade(0);
    await wait(0.6);
    await say('aibo', 'ひきだし、あいたままだ。');
    await say('shima', '……ずっと、あけて まっててくれたんだね。', 'happy');
    const box = { id: 'shima', x: 86.7, z: -0.8, dir: 1 };
    await bring(chara.hero, box, chara.aibo, `${touch ? 'ゆびで ' : ''}ふたりを ひきだしへ つれていこう`);
    for (const [a, x] of [
      [chara.hero, 87.4],
      [chara.aibo, 86.4],
    ]) {
      a.moving = 0;
      a.vy = 9;
      sfx('tap');
      let t = 0;
      const x0 = a.x,
        z0 = a.z;
      await waitForHold(a, '', (dt) => {
        t = Math.min(1, t + dt / 0.6);
        a.x = x0 + (x - x0) * t;
        a.z = z0 + (-2.7 - z0) * t;
        return t >= 1;
      });
      a.sh.visible = false;
      await wait(0.25);
    }
    chara.hero.dir = -1;
    chara.aibo.dir = 1;
    game.cameraGoal = { x: 87, z: -2, k: game.tall ? 0.8 : 0.66, y: -0.2 };
    await wait(1.2);
    await say('shima', 'ねえ、シマ。');
    await say('aibo', 'なあに、シマ。');
    await say('shima', '……なんでもない。', 'happy');
    chara.hero.mood = chara.aibo.mood = 'happy';
    await wait(1.6);
    await fade(1);
    music('home');
    setClear(game.stageIndex);
    await playEnding();
    return scenes.end();
  },
};

export const stage5 = {
  name: 'しょうねんの いえ',
  song: 'home',
  last: true,
  msg: 'あそんでくれて、ありがとう。きみの かたっぽも、きっと どこかで まっています。',
  intro: 'road',
  on: [
    [0, 11, 'signal'],
    [1, 26.4, 'still'],
    [2, 40.4, 'all'],
    [3, 57.6, 'door'],
  ],
  cast() {
    game.gate = 19;
    chara.aibo = addActor('aibo', -1.6, 0.7);
    chara.moko = addActor('moko', -3.1, 0.4);
    chara.fuwa = addActor('fuwa', -4.6, 0.8);
    game.party = [chara.aibo, chara.moko, chara.fuwa];
    game.memories = [PICHA, MITO, KAKERU];
    chara.kakeru = chara.picha = chara.mito = null;
    game.world.light(0);
    game.world.far.material.opacity = 0;
    game.world.lost.forEach((p) => {
      p.visible = true;
    });
  },
  chats: () =>
    game.step === 3
      ? [
          [chara.boss, 'oyabun', 'かたっぽが いたら、いつでも つれてこい！'],
          [chara.wanda, 'wanda', 'また あそぼうね！'],
          [chara.nyan, 'nyan', 'やねの うえから、みてるニャ。'],
          [chara.count, 'count', 'さあ、つぎの まちへ いこうか、ゴロウ。'],
        ].map(([a, id, t]) => ({ x: a.x, z: a.z, h: 3, talk: 1, go: () => say(id, t, 'happy') }))
      : [],
  spots: [
    {
      x: 3.4,
      z: -4,
      n: 'town',
      go: async () => {
        await say('shima', 'まちは、まだ ねてる。まどが みんな まっくら。');
      },
    },
    {
      x: 28.8,
      z: -3.2,
      n: 'bench',
      go: async () => {
        await say('shima', 'ベンチだ。ふたりで すわるのに、ちょうど いい おおきさ。', 'happy');
      },
    },
    {
      x: 52,
      z: -3.8,
      n: 'lamp',
      go: async () => {
        await say('shima', 'がいとうの あかりが、うすく なってきた。');
        await say('aibo', 'あさが、くるんだね。', 'happy');
      },
    },
  ],
};
