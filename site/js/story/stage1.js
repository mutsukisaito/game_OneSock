// ステージ1「コインランドリーの うらろじ」の物語
// scenes1 … 場面ごとの、せりふと動き。await は「終わるまで待つ」という意味
// stage1 … どこまで歩いたら、どの場面が始まるか
//
// 物語でよく使うもの（ステージ2〜5も同じ）
//   setMode('scene')          … 物語の場面にする（歩けなくなる）。'play' でもどす
//   say('shima', 'ことば', 'happy') … しゃべる。最後の 'happy' は表情
//   walk(chara.hero, x, z)    … その場所まで歩く。await を付けると、着くまで待つ
//   wait(0.5)                 … 0.5秒待つ
//   chara.○○.dir = -1        … 左を向く（1 で右）／.hop(7) はねる／.mood 表情
//   game.cameraGoal = { x, z, k, y } … カメラを向ける（k は遠さ、y は高さのずれ）。null で主人公にもどる
//   game.gate … ここまで歩ける／game.step … 物語が次の段階へ進む
//   game.tall ? A : B         … たて長の画面（スマホ）なら A、よこ長なら B
//
import { sfx } from '../common/audio.js';
import { touch } from '../common/page.js';
import { addActor } from '../game/actor.js';
import { setMode } from '../game/control.js';
import { sortDuel } from '../game/duel.js';
import { burst, wait, walk } from '../game/effects.js';
import { drawHud, join } from '../game/party.js';
import { PICHA, chara, game } from '../game/state.js';
import { say } from '../game/talk.js';

export const scenes1 = {
  // かごから落ちたシマが、相棒をさがしに出る
  async intro() {
    await wait(0.5);
    await say('shima', 'うーん……。ここは、どこ？');
    chara.hero.dir = -1;
    await wait(0.35);
    chara.hero.dir = 1;
    await wait(0.35);
    await say('shima', 'せんたくかごから、おっこちちゃったんだ。');
    await say('shima', 'あれ？ ぼくの かたっぽが いない！', 'sad');
    await say('shima', 'ふたつ そろわないと、あの {子|こ}に はいて もらえない……。', 'sad');
    await say('shima', 'さがしに いこう。いっしょに おうちへ かえるんだ！', 'happy');
    await say(
      '',
      touch
        ? 'ゆびで なぞると あるくよ。いきたい ばしょを タップしても いいよ。'
        : 'やじるしキーか WASDで あるくよ。いきたい ばしょを クリックしても いいよ。',
    );
    setMode('play');
  },

  // ピチャに会い、いっしょに歩き始める
  async picha() {
    setMode('scene');
    await walk(chara.hero, 13.7, 0.4);
    chara.hero.dir = 1;
    await say('picha', 'ぴちゃ、ぴちゃ……。ひとりで {水|みず}たまりに はいっても、つまんないなあ。', 'sad');
    await say('shima', 'こんにちは。きみも、かたっぽなの？');
    await say(
      'picha',
      'わたしは ピチャ。ながぐつの {右|みぎ}っかわ。{左|ひだり}の ポチャと はぐれちゃったの。',
      'sad',
    );
    await say('shima', 'ぼくも おなじだよ。いっしょに さがそう！', 'happy');
    await say('picha', 'ほんと？ いくいく！', 'happy');
    await join(chara.picha);
    await say('', 'ピチャの ちから：バトルで {水|みず}の かべを つくって、あいての てを とめる。');
    game.step = 1;
    setMode('play');
  },

  // チュウタと最初の仕分け勝負。ミトが仲間になる
  async chuta() {
    setMode('scene');
    await walk(chara.hero, 25.4, 0.3);
    chara.hero.dir = 1;
    chara.chuta.hop(7);
    await say('chuta', 'チュチュッ！ ここは とおさないよ！');
    await say('chuta', 'かたっぽは みんな、おやぶんの コレクションに するんだ！');
    await say('mito', 'たすけて〜！ つかまっちゃったの！', 'sad');
    await say('shima', 'かたっぽは、ものじゃないよ。ともだちだよ！');
    await say('chuta', 'じゃあ しょうぶだ！ まんなかの かたっぽを、さきに カゴへ いれた ほうの かち！');
    await say(
      '',
      touch
        ? 'おなじ しゅるいの カゴを タップしてね。{左右|さゆう}に スワイプしても いいよ。あいての てが とどく まえに いれよう！'
        : 'おなじ しゅるいの カゴに、← → キーか クリックで いれてね。あいての てが とどく まえに いれよう！',
    );
    await sortDuel(chara.chuta, 'チュウタ', ['sock', 'mitten'], 30, 'chuta', 'へへーん、ぼくの かち！', {
      practice: 3,
    });
    await say('chuta', 'はやい……！ わかったよ、とおって いいよ。');
    chara.chuta.mood = 'happy';
    walk(chara.chuta, 29.6, 3.4, 4).then(() => {
      chara.chuta.dir = -1;
      chara.chuta.mood = 'idle';
    });
    await walk(chara.mito, 27.4, 0.3);
    chara.mito.dir = -1;
    await say('mito', 'ありがとう！ わたし、てぶくろの ミト。わたしの かたっぽも、どこかに いるの。');
    await say('shima', 'じゃあ、いっしょに いこう！', 'happy');
    await join(chara.mito);
    await say('', 'ミトの ちから：しわけの まちがいを 2かい まもって くれる。');
    game.gate = 45;
    game.step = 2;
    setMode('play');
  },

  // おやぶんとの勝負と、ピチャとポチャの再会
  async boss() {
    setMode('scene');
    await walk(chara.hero, 43.4, 0.4);
    chara.hero.dir = 1;
    chara.boss.hop(8);
    await say('oyabun', 'ようこそ、おれさまの ひみつきちへ！');
    await say('oyabun', 'かたっぽって、いいよなあ。ひとつずつ ぜんぶ ちがうんだ。だから あつめて いるのさ。');
    await say('picha', 'あっ！ あの {声|こえ}……。なかに ポチャが いる！');
    await say('shima', 'おねがい、かえして あげて！', 'sad');
    await say('oyabun', 'いいとも。おれさまに しわけで かてたら、な！');
    await say(
      '',
      'こんどは「ながぐつ」と「スニーカー」。ながれてくる かたっぽを つかんで、カゴへ はこぼう！',
    );
    await say('', 'つくえが あかく ひかったら、おやぶんの てが はやくなるよ。ピチャの かべで ふせごう！');
    await sortDuel(
      chara.boss,
      'おやぶん',
      ['rainboot', 'sneaker'],
      35,
      'oyabun',
      'がはは！ まだまだだな。なんどでも あいて するぞ！',
      {
        mode: 'flow',
        boss: true,
        practice: 2,
      },
    );
    await say('oyabun', 'まいった！ おまえたち、いい コンビだなあ。', 'sad');
    await say('oyabun', 'やくそくだ。おーい、でておいで！', 'happy');
    walk(chara.boss, 48.7, -1.9, 4).then(() => {
      chara.boss.dir = -1;
    });
    // 再会
    const pocha = addActor('pocha', 46.4, -2.6);
    game.cameraGoal = { x: 45, z: 1.4, k: game.tall ? 0.8 : 0.66, y: 0 };
    game.party.splice(game.party.indexOf(chara.picha), 1);
    await walk(pocha, 46.4, 1.6, 4);
    pocha.dir = -1;
    await say('pocha', '……ピチャ？');
    walk(chara.picha, 44.2, 1.6, 3);
    await wait(0.9);
    chara.picha.dir = 1;
    await say('picha', 'ポチャーーー！！', 'happy');
    chara.picha.mood = pocha.mood = 'happy';
    await Promise.all([walk(chara.picha, 44.7, 1.6, 7), walk(pocha, 46, 1.6, 7)]);
    chara.picha.dir = 1;
    pocha.dir = -1;
    sfx('meet');
    game.flash = 0.45;
    burst(45.35, 2, 1.8, 46);
    for (let i = 0; i < 3; i++) {
      chara.picha.hop(7);
      pocha.hop(7);
      await wait(0.72);
    }
    await say('pocha', 'ずっと まってたよ。もう はなれないからね。', 'happy');
    await say('picha', 'シマ、ありがとう。わたし、ポチャと おうちに かえるね。');
    await say('shima', 'よかったね……。すこし さみしいけど、すごく うれしい！', 'happy');
    await say('picha', 'これ、もっていって。わたしの おもいでボタン。はなれても、ともだちだよ。', 'happy');
    game.memories.push(PICHA);
    drawHud();
    sfx('join');
    burst(chara.hero.x, 1.8, chara.hero.z, 20, ['#ffcf1a', '#ffffff']);
    await say(
      '',
      '「ピチャの ボタン」を もらった！ これからも バトルで 1かい、{水|みず}の かべを つくれる。',
    );
    chara.picha.mood = pocha.mood = 'happy';
    walk(chara.picha, 32, 3.4, 5);
    walk(pocha, 33.6, 3.4, 5);
    game.cameraGoal = { x: 43, z: 1, k: 0.85, y: 0 };
    await wait(2.2);
    await say('mito', 'ばいばーい！ しあわせにね！', 'happy');
    await say(
      'oyabun',
      'そうだ。あかと しろの しましまの かたっぽなら、イヌが くわえて いったぞ。むこうの こうえんだ。',
    );
    await say('shima', 'ほんと！？ ミト、いこう！', 'happy');
    await say('mito', 'うん！', 'happy');
    chara.picha.remove();
    pocha.remove();
    game.trail.length = 0;
    drawHud();
    game.cameraGoal = null;
    game.gate = 60;
    game.step = 3;
    setMode('play');
  },
};

export const stage1 = {
  name: 'コインランドリーの うらろじ',
  song: 'walk',
  msg: 'つづきは「おちばの こうえん」へ。',
  intro: 'intro',
  on: [
    [0, 12.8, 'picha'],
    [1, 24.6, 'chuta'],
    [2, 42.4, 'boss'],
    [3, 55.6, 'end'],
  ],
  cast() {
    game.gate = 26.6;
    chara.picha = addActor('picha', 16.2, 0.2);
    chara.picha.dir = -1;
    chara.chuta = addActor('chuta', 28.5, 0.2, 2.3);
    chara.chuta.dir = -1;
    chara.mito = addActor('mito', 30.6, -2.3);
    chara.mito.dir = -1;
    chara.boss = addActor('oyabun', 46.4, -1, 3.3);
    chara.boss.dir = -1;
  },
  chats: () => [
    game.step >= 2 && {
      x: chara.chuta.x,
      z: chara.chuta.z,
      h: 2.3,
      talk: 1,
      go: () =>
        say(
          'chuta',
          game.step < 3
            ? 'おやぶんは この さきだよ。カゴさばきが すごいんだ！'
            : 'おやぶんに かつなんて、すごいや！',
        ),
    },
    game.step >= 3 && {
      x: chara.boss.x,
      z: chara.boss.z,
      h: 3.3,
      talk: 1,
      go: () => say('oyabun', 'これからは、かたっぽが そろうのを てつだうコレクションに するかな！', 'happy'),
    },
  ],
  spots: [
    {
      x: 1.3,
      z: -4.2,
      n: 'wash',
      go: async () => {
        await say('shima', 'ごうん、ごうん。おおきな せんたくき。みんな ぐるぐる まわって、たのしそう。');
        await say('shima', 'ぼくたちも、いつも いっしょに まわって いたっけ。');
      },
    },
    {
      x: 9.5,
      z: -3.2,
      n: 'vend',
      go: async () => {
        await say('shima', 'ぴかぴかの じどうはんばいき。したの すきまに……10えんだまが ひとつ。');
        await say('shima', 'この 10えんも、ひとりぼっちなのかな。', 'sad');
      },
    },
    {
      x: 31.9,
      z: -4.6,
      n: 'post',
      go: async () => {
        await say('shima', 'かべがみに えが かいてある。「さがしています　あかと しろの くつした」……。');
        await say('shima', 'これ、ぼくたちだ！ あの {子|こ}が、さがして くれて いるんだ！', 'happy');
      },
    },
  ],
};
