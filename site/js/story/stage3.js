// ステージ3「ゆうやけの しょうてんがい」の物語
// scenes3 … 場面ごとの、せりふと動き。await は「終わるまで待つ」という意味
// stage3 … どこまで歩いたら、どの場面が始まるか
// （say や walk など、よく使うものの説明は stage1.js のはじめにある）
import { music, sfx } from '../common/audio.js';
import { addActor } from '../game/actor.js';
import { setMode } from '../game/control.js';
import { matchDuel } from '../game/duel.js';
import { burst, wait, walk } from '../game/effects.js';
import { drawHud, join } from '../game/party.js';
import { KAKERU, MITO, PICHA, chara, game } from '../game/state.js';
import { say } from '../game/talk.js';
import { bring, meet } from '../game/touch-scenes.js';
import { STAGES, scenes } from './index.js';

export const scenes3 = {
  // 屋根の上に着く
  async roofs() {
    await wait(0.5);
    game.lead = null;
    await walk(chara.kakeru, game.tall ? 3.4 : 5, 0.3, 9);
    chara.kakeru.dir = -1;
    chara.kakeru.hop(7);
    await say('kakeru', 'いちばんのり！ おーい、はやく はやく！', 'happy');
    await say('moko', 'はあ、はあ……。カケル、はやすぎるよお。', 'sad');
    await say('kakeru', 'とまってたら、ひが くれちゃうぞ！');
    chara.kakeru.dir = 1;
    await wait(0.4);
    await say('kakeru', '……あれ？ この やね、まえにも とおったような？ ま、いいか！ いくぞ！');
    game.lead = chara.kakeru;
    setMode('play');
  },

  // ひるね中のフワが仲間になる
  async fuwa() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.kakeru, 19.2, 0.6, 8).then(() => {
      chara.kakeru.dir = -1;
    });
    await walk(chara.hero, 14, 0.5);
    chara.hero.dir = 1;
    walk(chara.moko, 12.2, 0.7, 6);
    game.cameraGoal = { x: 16, z: 0.2, k: 1.1, y: 0 };
    await say('fuwa', 'すう……。すう……。');
    await say('kakeru', 'おーい！ こんな ところで ねてたら、おいてくぞ！');
    chara.fuwa.hop(4);
    await say('fuwa', 'ん〜……。ふわあ。わたし、フワ。スリッパだよ。');
    await say('shima', 'フワも、かたっぽなの？');
    await say('fuwa', 'そうだよ〜。でもね、いそがないの。とまると、いろんな おとが きこえるから。', 'happy');
    await say('kakeru', 'おと？');
    await say('fuwa', 'ほら。……しーっ。');
    music('quiet');
    await wait(2.2);
    await say('shima', '……パンを やく おと。とおくの でんしゃ。');
    await say('moko', 'だれかが、だれかを よんでる こえ……。');
    await say('kakeru', 'おれには、なんにも きこえないぞ。さきに いってる！');
    music(STAGES[game.stageIndex].song);
    walk(chara.kakeru, 24, 0.5, 10);
    await say('fuwa', 'ふふ。わたしも、いっしょに いって いい？', 'happy');
    await walk(chara.fuwa, 15.9, 0.5, 3);
    chara.fuwa.dir = -1;
    await join(chara.fuwa);
    await say('', 'フワの ちから：バトルで 8びょうかん、あいてを ねむくする。');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.step = 1;
    setMode('play');
  },

  // ニャンゴローと最初の勝負
  async nyan() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.kakeru, 23.8, 1, 8);
    await walk(chara.hero, 25.6, 0.4);
    chara.hero.dir = chara.kakeru.dir = 1;
    chara.nyan.dir = -1;
    chara.nyan.hop(6);
    game.cameraGoal = { x: 27, z: 0.2, k: 1.05, y: 0 };
    await say('nyan', 'おやおや。かたっぽが、ぞろぞろと。');
    await say('nyan', 'ぼくは ニャンゴロー。この あたりの やねは、ぜんぶ ぼくの さんぽみちニャ。');
    await say('shima', 'しましまの くつしたを、しらない？');
    await say(
      'nyan',
      'さあ、どうだったかニャ。ぼくと「あいてさがし」で あそんだら、おもいだすかも。',
      'happy',
    );
    await say('', 'カゴで まっている かたっぽと、いろも もようも おなじ ものを さがして、とどけよう！');
    await matchDuel(false, 'ふふん。まだまだ めが なれて ないニャ。');
    await say('nyan', 'へえ、いい めを してるニャ。……つづきは、ちょうちんの やねで。');
    game.cameraGoal = null;
    walk(chara.nyan, 51.6, -0.4, 12).then(() => {
      chara.nyan.dir = -1;
    });
    await wait(0.7);
    await say('kakeru', 'まてー！ おいかけるぞ！');
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 50;
    game.step = 2;
    setMode('play');
  },

  // カケルが、本当の気持ちを話す
  async truth() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 35.2, 0.4);
    chara.hero.dir = 1;
    walk(chara.moko, 33.4, 0.6, 6);
    walk(chara.fuwa, 31.7, 0.5, 6);
    await walk(chara.kakeru, 37.8, 0.4, 9);
    game.cameraGoal = { x: 35.6, z: 0.3, k: game.tall ? 1.2 : 1, y: 0 };
    chara.kakeru.dir = -1;
    await say('moko', 'カケルは、どうして いつも はしってるの？');
    chara.kakeru.dir = 1;
    await wait(1.1);
    await say('kakeru', '……まえに、ハシルと この やねを はしってたんだ。');
    await say('kakeru', 'ふりかえったら、うしろに いなかった。', 'sad');
    await wait(0.8);
    await say('kakeru', 'だから、とまると おもいだす。', 'sad');
    await say('fuwa', '……そっか。');
    await wait(0.5);
    chara.kakeru.hop(5);
    await say('kakeru', 'ほら、いくぞ！ ネコが まってる！', 'happy');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.step = 3;
    setMode('play');
  },

  // ちょうちんの屋根で、ニャンゴローと本気の勝負
  async lantern() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.kakeru, 46.6, 1, 8);
    walk(chara.moko, 45, 0.5, 6);
    walk(chara.fuwa, 43.4, 0.9, 6);
    await walk(chara.hero, 48.4, 0.4);
    chara.hero.dir = chara.kakeru.dir = 1;
    chara.nyan.dir = -1;
    chara.nyan.hop(7);
    game.cameraGoal = { x: 49.9, z: 0.2, k: 1.05, y: 0 };
    await say('nyan', 'ようこそ、ちょうちんの やねへ。きれいだろう？ ここの かたっぽは、あずかりものニャ。');
    await say('nyan', 'コレクションはくしゃくが、かって くれるのさ。');
    await say('shima', '……しましまの くつしたも？');
    await say('nyan', 'しりたければ、ほんきの しょうぶニャ！', 'happy');
    await say(
      '',
      'ニャンゴローの「いれかえ」に きをつけて！ まっている かたっぽの ばしょが いれかわるよ。あかく ひかったら、{水|みず}の かべか、フワの おひるねで ふせごう！',
    );
    await matchDuel(true, 'にゃはは。めが まわったかニャ？');
    await say('nyan', 'まけたニャ……。やくそくだ、はなすよ。', 'sad');
    await say(
      'nyan',
      'あかと しろの くつしたは、はくしゃくの ばしゃに のせた。ひが しずんだら、しゅっぱつ するニャ。',
      'sad',
    );
    await say('shima', 'ひが しずんだら……。もう すぐだ！');
    await say('nyan', 'やねの はしへ いそぐニャ。……ところで、そこの オレンジの くつ。', 'idle');
    await say(
      'nyan',
      'パンやの えんとつの よこに、きみに そっくりな こが いるニャ。ずうっと、あそこを うごかない。',
    );
    music('quiet');
    await wait(1);
    await say('kakeru', '……パンやの、えんとつ。');
    await say('kakeru', 'おれ、なんども とおった。', 'sad');
    await wait(0.8);
    await say('kakeru', 'シマ、おまえは さきに いけ。ばしゃが でちゃう。', 'sad');
    chara.kakeru.dir = -1;
    await wait(1);
    chara.hero.dir = -1;
    await walk(chara.hero, 47.6, 0.5, 4);
    await say('shima', 'いっしょに いこう。');
    game.lead = null;
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.step = 4;
    setMode('play');
  },

  // 道を引き返し、カケルとハシルが再会する
  async hashiru() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.moko, 29.4, 0.9, 6);
    walk(chara.fuwa, 31, 0.5, 6);
    walk(chara.hero, 27.6, 0.5);
    await walk(chara.kakeru, 26.2, -0.4, 4);
    chara.hero.dir = chara.moko.dir = chara.fuwa.dir = chara.kakeru.dir = -1;
    game.cameraGoal = { x: game.tall ? 25.3 : 25.4, z: -0.4, k: game.tall ? 1.1 : 0.8, y: 0 };
    await wait(0.6);
    chara.hashiru.mood = 'idle';
    await walk(chara.hashiru, 23.9, -5.4, 2.6);
    await wait(0.5);
    await walk(chara.hashiru, 23, -0.5, 3);
    chara.hashiru.dir = 1;
    await say('hashiru', '……カケル？');
    await say('kakeru', '…………。', 'sad');
    await say('kakeru', 'ごめん。おれ、おいて いった。', 'sad');
    await say('hashiru', 'ううん。「はぐれたら、うごかない」。ふたりで きめたでしょ。', 'happy');
    chara.hashiru.dir = 1;
    await bring(chara.kakeru, chara.hashiru);
    await meet(chara.kakeru, chara.hashiru);
    await say('kakeru', '……パンの、いい においが する。', 'happy');
    await say('hashiru', 'でしょ？ ずっと、いっしょに かぎたかったんだ。', 'happy');
    // 別れ
    chara.kakeru.dir = 1;
    await say('kakeru', 'シマ。ひが、しずんじゃうぞ。', 'sad');
    await say('shima', 'うん。', 'happy');
    await wait(0.7);
    await say('kakeru', '……これ、もってけ。', 'idle');
    game.memories.push(KAKERU);
    drawHud();
    sfx('join');
    burst(chara.hero.x, 1.8, chara.hero.z, 20, ['#ff9a3a', '#ffffff']);
    await say('', '「カケルの ボタン」を もらった！ これからも バトルで 1かい、みじかい ダッシュが できる。');
    await say('kakeru', 'とまって くれて、ありがとな！', 'happy');
    game.party.splice(game.party.indexOf(chara.kakeru), 1);
    drawHud();
    chara.kakeru.mood = chara.hashiru.mood = 'happy';
    walk(chara.kakeru, 8, 1.6, 6);
    walk(chara.hashiru, 9.6, 1.6, 6);
    await wait(3);
    chara.kakeru.remove();
    chara.hashiru.remove();
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 63.5;
    game.step = 5;
    setMode('play');
  },

  // 伯爵の馬車が、相棒を乗せて走り去る
  async cart() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.moko, 58.4, 0.8, 6);
    walk(chara.fuwa, 56.8, 0.4, 6);
    await walk(chara.hero, 60.4, -0.4);
    chara.hero.back = true;
    chara.moko.dir = chara.fuwa.dir = 1;
    const c = game.world.cart,
      a = addActor('aibo', 0, 0, 1.9);
    c.visible = true;
    let x = game.tall ? 56 : 54;
    const put = () => {
      c.position.set(x, -0.75, -9.2);
      a.x = x - 0.8;
      a.z = -9.05;
      a.y = 0.25;
      a.vy = 0;
    };
    game.cartStep = (dt) => {
      x += 1.5 * dt;
      game.world.roll(1.5 * dt);
      put();
    };
    put();
    a.sh.visible = false;
    game.cameraGoal = { x: 60.8, z: -2.4, k: 1, y: 0 };
    await wait(2.2);
    chara.hero.hop(6);
    chara.hero.back = false;
    await say('shima', '……！ いた！');
    chara.hero.back = true;
    chara.hero.hop(8);
    await say('shima', 'おーーーい！！', 'happy');
    a.dir = -1;
    await wait(0.6);
    a.dir = 1;
    await wait(0.5);
    a.dir = -1;
    a.mood = 'sad';
    await wait(2.2);
    game.cartStep = (dt) => {
      x += 5 * dt;
      game.world.roll(5 * dt);
      put();
    };
    await wait(2.8);
    game.cartStep = null;
    c.visible = false;
    a.remove();
    chara.hero.back = false;
    chara.hero.dir = -1;
    game.cameraGoal = { x: 59, z: 0.2, k: 1, y: 0 };
    await say('shima', '……いっちゃった。', 'sad');
    await wait(0.8);
    await say('moko', 'シマ……。', 'sad');
    await say('shima', 'でも、みえたよ。ぼくの こと、みてた。', 'happy');
    await say('fuwa', '……しーっ。ばしゃの おとが、まだ きこえる。おかの うえの、ふるい おやしきだよ。');
    chara.hero.dir = 1;
    music(STAGES[game.stageIndex].song);
    await say('shima', 'いこう。こんどは、ぼくの ばんだ！', 'happy');
    return scenes.end();
  },
};

export const stage3 = {
  name: 'ゆうやけの しょうてんがい',
  song: 'roof',
  msg: 'つづきは「はくしゃくの おやしき」へ。',
  intro: 'roofs',
  on: [
    [0, 12.4, 'fuwa'],
    [1, 24.8, 'nyan'],
    [2, 34.2, 'truth'],
    [3, 47.2, 'lantern'],
    [4, 28.4, 'hashiru', 'back'],
    [5, 59.4, 'cart'],
  ],
  cast() {
    game.gate = 27;
    chara.kakeru = addActor('kakeru', -1.7, 0.7);
    chara.moko = addActor('moko', -3.2, 0.9);
    game.party = [chara.kakeru, chara.moko];
    game.memories = [PICHA, MITO];
    chara.fuwa = addActor('fuwa', 17, -1.2);
    chara.fuwa.y = 0.4;
    chara.nyan = addActor('nyan', 28.6, 0.2, 3);
    chara.hashiru = addActor('hashiru', 21.7, -5.5);
    chara.hashiru.dir = 1;
    chara.picha = chara.mito = null;
  },
  // えんとつの かげの ハシル：ふだんは出たり入ったり。カケルが近いと かくれ、通りすぎると見送る
  tick(dt) {
    if (game.step > 4 || game.mode === 'title' || (game.step === 4 && game.mode !== 'play')) return;
    const h = chara.hashiru,
      near = Math.abs(chara.kakeru.x - 22) < 3;
    if (near) h.miss = 4.2;
    else h.miss = Math.max(0, (h.miss || 0) - dt);
    const c = game.clock % 7.5,
      out = !near && (h.miss > 0 || c < 3.2),
      to = out ? 23.7 : 21.7,
      dx = to - h.x,
      s = Math.min(Math.abs(dx), (out ? 2.6 : 3.4) * dt);
    h.x += Math.sign(dx) * s;
    h.moving = Math.abs(dx) > 0.04 ? 1 : 0;
    h.mood = h.miss > 0 && out ? 'sad' : 'idle';
    h.dir = h.moving ? Math.sign(dx) : h.miss > 0 ? (chara.kakeru.x > h.x ? 1 : -1) : c < 1.9 ? 1 : -1;
    if (out && !h.moving && h.miss > 0 && !h.called) {
      h.called = 1;
      h.hop(6);
    }
    if (near) h.called = 0;
  },
  chats: () => [
    game.step >= 4 && {
      x: chara.nyan.x,
      z: chara.nyan.z,
      h: 3,
      talk: 1,
      go: () =>
        say(
          'nyan',
          game.step < 5
            ? 'えんとつは、ひだりニャ。……いそがなくて いいのかニャ？'
            : 'きみは、ばかだニャ。……いい ばかだニャ。',
          game.step < 5 ? 'idle' : 'happy',
        ),
    },
  ],
  spots: [
    {
      x: 8.6,
      z: -3.3,
      n: 'cock',
      go: async () => {
        await say('shima', 'やねの うえの、かざみどり。くるくる まわって、いちばん とおくを みてる。');
        await say('shima', 'ねえ、ぼくの かたっぽ、みえる？');
      },
    },
    {
      x: 20.6,
      z: -2.9,
      n: 'chimney',
      go: async () => {
        await say('shima', 'パンやさんの えんとつだ。いい におい！', 'happy');
        if (game.step < 4) {
          await say('shima', '……あれ？ うしろに、だれか いた ような。');
          if (game.party.includes(chara.kakeru)) await say('kakeru', 'シマー！ おいてくぞー！');
        } else if (game.step > 4) await say('shima', 'ここで、ずっと まってたんだね。');
      },
    },
    {
      x: 40.4,
      z: -3.6,
      n: 'scope',
      go: async () => {
        await say('shima', 'ぼうえんきょうだ。……とおくに、あかりの ついた まどが ひとつ。');
        await say('shima', 'まどべに、くつしたが ひとつも ない せんたくばさみが、ふたつ ならんでる。');
      },
    },
  ],
};
