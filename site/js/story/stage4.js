// ステージ4「はくしゃくの おやしき」の物語
// scenes4 … 場面ごとの、せりふと動き。await は「終わるまで待つ」という意味
// stage4 … どこまで歩いたら、どの場面が始まるか
// （say や walk など、よく使うものの説明は stage1.js のはじめにある）
import { music, sfx } from '../common/audio.js';
import { addActor } from '../game/actor.js';
import { setMode } from '../game/control.js';
import { pairDuel } from '../game/duel.js';
import { burst, wait, walk } from '../game/effects.js';
import { drawHud, join } from '../game/party.js';
import { KAKERU, MITO, PICHA, chara, game } from '../game/state.js';
import { say } from '../game/talk.js';
import { knock, waitForTaps } from '../game/touch-scenes.js';
import { scenes } from './index.js';

export const scenes4 = {
  // 洋館に着く
  async manor() {
    await wait(0.6);
    await say('moko', 'おばけの おやしき……。く、くらいねえ。', 'sad');
    await say('fuwa', 'でも、とけいの おとは やさしいよ。こち、こち。', 'happy');
    await say('shima', 'このどこかに、ぼくの かたっぽが いる。いこう！');
    setMode('play');
  },

  // ゴロウが仲間になる
  async goro() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 13.6, 0.4);
    chara.hero.dir = 1;
    walk(chara.moko, 11.9, 0.8, 6);
    walk(chara.fuwa, 10.2, 0.4, 6);
    chara.goro.dir = -1;
    game.cameraGoal = { x: 15, z: 0.2, k: 1.05, y: 0 };
    await say(
      'goro',
      'おや、おきゃくさんとは めずらしい。わしは ゴロウ。この やしきに、もう なんねんも おる。',
    );
    await say('shima', 'ゴロウさんも、つかまってるの？');
    await say('goro', 'ほっほ。ちがう ちがう。かえる ところが ないだけじゃ。', 'happy');
    await say('goro', 'わしの かたほうは、むかし、とおい たびに でてな。……それきりじゃよ。');
    await wait(0.6);
    await say('shima', 'ぼくの かたっぽ、ここに きたはずなんだ。あかと しろの しましま！');
    await say('goro', 'ほう、しましま。それなら おくの ほうじゃ。どれ、あんない しよう。');
    await join(chara.goro);
    await say('', 'ゴロウの ちから：バトルで どすんと ふみならすと、おなじ がらが となりに ならぶ。');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.step = 1;
    setMode('play');
  },

  // 伯爵と最初の勝負
  async count() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 25.8, 0.4);
    chara.hero.dir = 1;
    walk(chara.moko, 24.1, 0.8, 6);
    walk(chara.fuwa, 22.4, 0.4, 6);
    walk(chara.goro, 20.8, 0.9, 6);
    chara.count.dir = -1;
    chara.count.hop(5);
    game.cameraGoal = { x: 27.2, z: 0.2, k: 1.05, y: 0 };
    await say(
      'count',
      'ようこそ、わたしの コレクションへ。どの こも、せかいに ひとつきり。うつくしいだろう？',
    );
    await say('shima', 'しましまの くつしたを かえして！');
    await say('count', 'かえす？ ……ふむ。きみも、ひとりぼっちの かたっぽ なのだね。');
    await say('count', 'ここに いれば、もう さびしくない。きみの ばしょも あけて あるよ。', 'happy');
    await say('shima', 'ぼくは、ひとりぼっちじゃない！');
    await say('', 'つくえの かたっぽを、おなじ がらの かたっぽに かさねて、ペアを つくろう！');
    await pairDuel(false, 'ほら、ここに いる ほうが いい。');
    await say('count', 'ペア……。そんなに いい ものかね。', 'sad');
    await wait(0.5);
    burst(chara.count.x, 1.8, chara.count.z, 20, ['#d9c4ff', '#ffffff']);
    chara.count.x = 54;
    chara.count.z = -0.6;
    await say('goro', 'はくしゃくは、わるい やつでは ないんじゃ。……ただ、な。');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 37.4;
    game.step = 2;
    setMode('play');
  },

  // かべごしの2人。遊ぶ人にだけ、両方が見える
  async voice() {
    setMode('scene');
    game.holdParty = true;
    chara.aibo = addActor('aibo', 42.4, 0.4);
    chara.aibo.dir = -1;
    walk(chara.moko, 34.9, 0.8, 6);
    walk(chara.fuwa, 33.2, 0.4, 6);
    walk(chara.goro, 31.6, 0.9, 6);
    await walk(chara.hero, 36.9, 0.4);
    chara.hero.dir = 1;
    game.cameraGoal = { x: 39, z: 0.2, k: game.tall ? 1.15 : 0.95, y: 0 };
    await say('shima', 'いきどまりだ……。', 'sad');
    music('quiet');
    await wait(1.2);
    await walk(chara.aibo, 40.6, 0.4, 2.4);
    chara.aibo.dir = -1;
    await knock(3, 39.6);
    await wait(0.5);
    await say('shima', '……いまの、なに？');
    await say('moko', 'かべの むこうに、だれか いる！');
    await knock(3, 39.6);
    // 同じ数（3回）たたけるまで、くり返す
    for (let miss = 0; ; miss++) {
      const n = await waitForTaps(38.4);
      if (n === 3) break;
      await wait(0.4);
      if (n)
        await say(
          'fuwa',
          miss
            ? 'トン、トン、トン。……3かい、きこえたよ。'
            : 'ちょっと ちがうみたい。もう いちど、きいてみて。……ほら。',
        );
      chara.aibo.hop(4);
      await knock(3, 39.6);
    }
    await wait(0.5);
    chara.aibo.mood = 'happy';
    chara.aibo.hop(7);
    await knock(3, 39.6);
    await say('aibo', '……シマ？');
    await wait(0.6);
    chara.hero.hop(8);
    await say('shima', 'シマ！！', 'happy');
    await wait(0.5);
    chara.count.x = 43.4;
    chara.count.z = -0.4;
    chara.count.dir = -1;
    burst(43.4, 1.8, 0, 16, ['#d9c4ff', '#ffffff']);
    await wait(0.7);
    chara.aibo.mood = 'sad';
    await say('count', 'だめだよ。そとは さむいし、また はぐれて しまう。', 'sad');
    await say('aibo', 'シマ、おくの ひろまだ！', 'sad');
    burst(42, 1.8, 0, 30, ['#d9c4ff', '#ffffff']);
    chara.aibo.x = 53.9;
    chara.aibo.z = -2;
    chara.aibo.dir = -1;
    chara.count.x = 52;
    chara.count.z = -0.4;
    await wait(0.9);
    await say('goro', 'シマよ。この かべは、うごくんじゃ。ふるい くつは、ふるい みちを しっておる。');
    await walk(chara.goro, 35.4, 1.4, 5);
    chara.goro.dir = 1;
    chara.goro.hop(8);
    await wait(0.65);
    sfx('stomp');
    const w = game.world.slide;
    let v = 0;
    // かべが、だんだん速く、おくへすべっていく
    game.cartStep = (dt) => {
      v += dt * 3;
      w.position.z -= v * dt;
    };
    await wait(2.3);
    game.cartStep = null;
    w.visible = false;
    await say('shima', 'ありがとう、ゴロウさん！ いこう！');
    music('manor');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 51;
    game.step = 3;
    setMode('play');
  },

  // 大広間で伯爵と本気の勝負。最後にシマと相棒がそろう
  async hall() {
    setMode('scene');
    game.holdParty = true;
    walk(chara.moko, 47.1, 0.9, 6);
    walk(chara.fuwa, 45.4, 0.4, 6);
    walk(chara.goro, 43.8, 0.9, 6);
    await walk(chara.hero, 48.9, 0.4);
    chara.hero.dir = 1;
    chara.count.dir = -1;
    game.cameraGoal = { x: 50.9, z: -0.2, k: game.tall ? 1.15 : 1.05, y: 0 };
    await say('aibo', 'シマ！', 'happy');
    chara.hero.hop(7);
    await say('count', 'どうして、いこうと するんだい。ここには、こんなに なかまが いるのに。', 'sad');
    await wait(0.6);
    await say('count', 'わたしは オバケ。はじめから ひとりで、ペアの あいても いない。', 'sad');
    await say(
      'count',
      'だから、ひとりぼっちを あつめた。ひとりぼっちが たくさん いれば、さびしくないと おもって。',
      'sad',
    );
    await wait(0.7);
    await say('shima', '……それでも、ぼくは むかえに きたんだ。');
    await say(
      '',
      'はくしゃくの「まっくら」に きをつけて！ くらく なったら、ゆびの ちかくが あかるく なるよ。{水|みず}の かべか、フワの おひるねで ふせげる。',
    );
    await pairDuel(true, 'いかないで おくれ……。');
    music('quiet');
    chara.count.x = 55.6;
    chara.count.z = -0.2;
    chara.count.dir = -1;
    chara.aibo.x = 51.8;
    chara.aibo.z = 0.2;
    chara.aibo.dir = -1;
    chara.hero.x = 50;
    chara.hero.z = 0.2;
    chara.hero.dir = 1;
    game.cameraGoal = { x: game.tall ? 52.5 : 52.2, z: 0.2, k: game.tall ? 1.25 : 0.9, y: 0 };
    chara.aibo.mood = chara.hero.mood = 'happy';
    await wait(1.2);
    await say('aibo', 'ばしゃから、きみが みえたよ。ちいさく てを ふってた。', 'happy');
    await say('shima', 'て、ないけどね。', 'happy');
    await wait(0.5);
    await say('aibo', 'うん。でも、みえたんだ。', 'happy');
    chara.aibo.dir = 1;
    chara.hero.mood = 'idle';
    await wait(0.8);
    await say('count', '……いいものだね。ペアって。', 'sad');
    await wait(0.6);
    await walk(chara.goro, 54.1, 0.4, 3);
    chara.goro.dir = 1;
    await say('goro', 'どれ。わしも かたほう、おまえさんも かたほう。くつと オバケで、ペアに ならんか。');
    await wait(0.9);
    chara.count.dir = -1;
    await say('count', '……くつと、オバケで？');
    await say('goro', 'おそろいで なくても、ペアは ペアじゃ。', 'happy');
    await wait(0.5);
    chara.goro.hop(6);
    chara.count.hop(6);
    await say('count', '……ふふ。ふふふ。へんな ペアだ。', 'happy');
    burst(54.9, 2, 0.3, 30, ['#d9c4ff', '#ffcf8a', '#ffffff']);
    sfx('meet');
    await wait(0.8);
    await say('count', 'きめた。この こたちの あいてを、ふたりで さがしに いくよ。', 'happy');
    game.party.splice(game.party.indexOf(chara.goro), 1);
    game.party.unshift(chara.aibo);
    drawHud();
    sfx('join');
    await say('', 'もう ひとりの シマが いっしょに あるく ことに なった！');
    await say('goro', 'きをつけてな。バルコニーから、いえの あかりが みえるはずじゃ。', 'happy');
    chara.aibo.mood = chara.hero.mood = 'idle';
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.gate = 68;
    game.step = 4;
    setMode('play');
  },

  // まどから、少年の家の明かりが見える
  async window() {
    setMode('scene');
    game.holdParty = true;
    await walk(chara.hero, 65.2, -1.6, 4);
    await walk(chara.aibo, 67, -1.6, 4);
    walk(chara.moko, 63.3, -0.9, 5);
    walk(chara.fuwa, 61.6, -0.6, 5);
    chara.hero.back = chara.aibo.back = true;
    chara.hero.dir = chara.aibo.dir = 1;
    game.cameraGoal = { x: 65.8, z: -2.4, k: game.tall ? 1.05 : 0.9, y: 0.6 };
    await wait(2.6);
    chara.hero.back = false;
    chara.hero.dir = 1;
    await say('shima', '……あの まどの あかり。');
    chara.aibo.back = false;
    chara.aibo.dir = -1;
    await say('aibo', 'うん。ぼくたちの いえだ。', 'happy');
    await wait(0.8);
    await say('shima', 'かえろう。ふたりで。', 'happy');
    await wait(0.4);
    return scenes.end();
  },
};

export const stage4 = {
  name: 'はくしゃくの おやしき',
  song: 'manor',
  msg: 'つづきは さいごの ステージ「しょうねんの いえ」へ。',
  intro: 'manor',
  on: [
    [0, 12.4, 'goro'],
    [1, 24.6, 'count'],
    [2, 36, 'voice'],
    [3, 47.6, 'hall'],
    [4, 63.6, 'window'],
  ],
  cast() {
    game.gate = 27;
    chara.moko = addActor('moko', -1.8, 0.8);
    chara.fuwa = addActor('fuwa', -3.4, 0.5);
    game.party = [chara.moko, chara.fuwa];
    game.memories = [PICHA, MITO, KAKERU];
    chara.goro = addActor('goro', 16.4, 0.3, 2.2);
    chara.goro.dir = -1;
    chara.count = addActor('count', 28.6, -0.2, 3.4);
    chara.count.dir = -1;
    chara.count.float = true;
    chara.kakeru = chara.picha = chara.mito = chara.aibo = null;
    game.world.slide.visible = true;
    game.world.slide.position.z = -1.3;
  },
  chats: () => [
    game.step >= 4 && {
      x: chara.count.x,
      z: chara.count.z,
      h: 3.4,
      talk: 1,
      go: () =>
        say('count', 'まずは、この みずたまの こから はじめよう。あいては、どこに いるのかな。', 'happy'),
    },
    game.step >= 4 && {
      x: chara.goro.x,
      z: chara.goro.z,
      h: 2.2,
      talk: 1,
      go: () =>
        say('goro', 'わしの かたほうも、どこかで だれかと ペアに なって おるかも しれんのう。', 'happy'),
    },
  ],
  spots: [
    {
      x: 9.8,
      z: -3.8,
      n: 'portrait',
      go: async () => {
        await say('shima', 'はくしゃくの えだ。……となりが、ひとりぶん あいてる。');
      },
    },
    {
      x: 20.4,
      z: -3.8,
      n: 'case',
      go: async () => {
        await say('shima', 'ガラスの なかの かたっぽ。ほこり ひとつ ついてない。');
        if (game.party.includes(chara.goro))
          await say(
            'goro',
            'まいばん、はくしゃくが ひとりずつ みがいて おるんじゃ。「おやすみ」と いいながらな。',
          );
      },
    },
    {
      x: 58.8,
      z: -3.8,
      n: 'chairs',
      go: async () => {
        await say('shima', 'おおきな いすが、ふたつ。かたほうだけ、ぴかぴかの まま。');
        if (game.step > 3) await say('aibo', 'もう、ゴロウさんが すわれるね。', 'happy');
      },
    },
  ],
};
