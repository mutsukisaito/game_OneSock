// ステージ2「おちばの こうえん」の物語
// scenes2 … 場面ごとの、せりふと動き。await は「終わるまで待つ」という意味
// stage2 … どこまで歩いたら、どの場面が始まるか
// （say や walk など、よく使うものの説明は stage1.js のはじめにある）
import { music, sfx } from '../common/audio.js';
import { touch } from '../common/page.js';
import { addActor } from '../game/actor.js';
import { setMode } from '../game/control.js';
import { digDuel } from '../game/duel.js';
import { burst, wait, walk } from '../game/effects.js';
import { drawHud, join } from '../game/party.js';
import { MITO, PICHA, chara, game } from '../game/state.js';
import { say } from '../game/talk.js';
import { bring, meet } from '../game/touch-scenes.js';
import { STAGES } from './index.js';

export const scenes2 = {
  // 公園に着く
  async park() {
    await wait(0.6);
    await say('shima', 'わあ……。はっぱが いっぱい！', 'happy');
    await say('mito', 'ここが こうえんだね。おやぶんが いってた イヌさん、どこかな？');
    game.cameraGoal = { x: game.tall ? 3 : 4, z: 0, k: game.tall ? 1.15 : 1, y: 0 };
    await walk(chara.wanda, game.tall ? 5 : 7, 0.2, 7);
    chara.wanda.dir = -1;
    chara.wanda.hop(6);
    await say('wanda', 'くんくん……。わふっ！ この におい、しってるよ！', 'happy');
    await say('wanda', 'しましまの くつしたと おなじ におい！ おいで おいで！', 'happy');
    walk(chara.wanda, 28.6, 0.2, 11).then(() => {
      chara.wanda.dir = -1;
    });
    await wait(1.1);
    game.cameraGoal = null;
    await say('mito', 'いっちゃった……。');
    await say('shima', 'ぼくの かたっぽの ことだ！ ミト、おいかけよう！', 'happy');
    setMode('play');
  },

  // 走り回るカケルに会う
  async kakeru() {
    setMode('scene');
    await walk(chara.hero, 13.9, 0.4);
    chara.kakeru.moving = 0;
    await walk(chara.kakeru, 17, 0.3, 8);
    chara.kakeru.dir = -1;
    chara.hero.dir = 1;
    await say('kakeru', 'どいた どいたー！ おれは カケル。いそいでるんだ！');
    await say('shima', 'そんなに いそいで、どこへ いくの？');
    await say(
      'kakeru',
      '……わからない。でも、はしって いないと、かたっぽに おいつけない きが するんだ。',
      'sad',
    );
    await say('mito', 'ひとりで はしると、つかれちゃうよ。いっしょに いこう？');
    await say('kakeru', 'いっしょに？ ……へへっ、それも いいかもな！', 'happy');
    await join(chara.kakeru);
    await say(
      '',
      'カケルの ちから：バトルで ボタンを おすと 5びょうかん、さわるだけで ただしい カゴへ とんで いく。',
    );
    game.step = 1;
    setMode('play');
  },

  // ワンダと落ち葉の勝負
  async wanda() {
    setMode('scene');
    await walk(chara.hero, 25.6, 0.4);
    chara.hero.dir = 1;
    chara.wanda.dir = -1;
    game.cameraGoal = { x: 27, z: 0.2, k: 1.05, y: 0 };
    chara.wanda.hop(8);
    await say('wanda', 'わんわん！ まってたよ！ ぼく、ワンダ。ねえねえ、あそぼう！', 'happy');
    await say('shima', 'ワンダ、しましまの くつしたを しってるの？');
    await say(
      'wanda',
      'しってる！ でも、あそんで くれたら おしえる！ はっぱの なかの たからさがし しょうぶ だよ！',
      'happy',
    );
    await say('kakeru', 'はやさなら、まけないぜ！', 'happy');
    await say(
      '',
      touch
        ? 'はっぱを さわると、なかの ものが ゆびに くっつくよ。そのまま おなじ しゅるいの カゴへ はこぼう！'
        : 'はっぱを つかむと、なかの ものが くっついて くるよ。そのまま おなじ しゅるいの カゴへ はこぼう！ ← ↓ → キーでも いれられるよ。',
    );
    await digDuel(false, 'わーい、ぼくの かち！ もういっかい、もういっかい！');
    await say('wanda', 'わふーっ、たのしい！ つぎは ぼくの たからの やまで あそぼう！', 'happy');
    game.cameraGoal = null;
    walk(chara.wanda, 51.4, -0.4, 11).then(() => {
      chara.wanda.dir = -1;
    });
    await wait(0.8);
    await say('shima', 'あっ、まって！ ……また いっちゃった。');
    await say('kakeru', 'なかなか やるな。おれたちも いこうぜ！');
    game.gate = 50;
    game.step = 2;
    setMode('play');
  },

  // かくれていたモコが仲間になる
  async moko() {
    setMode('scene');
    await walk(chara.hero, 35.2, 0.2);
    chara.hero.dir = 1;
    await say('', 'くすん、くすん……。');
    await say('shima', 'はっぱの やまから、こえが する。');
    burst(38, 1.6, -2.4, 18, ['#c98a52', '#b86f4c', '#d1a862']);
    chara.moko.hop(6);
    await walk(chara.moko, 38, -1.2, 3);
    chara.moko.dir = -1;
    await say('moko', 'ひゃっ！ ……だれ？', 'sad');
    await say('shima', 'こわくないよ。ぼくは シマ。きみも、かたっぽなの？');
    await say('moko', 'わたし、モコ。かぜに とばされて、ひとりに なっちゃったの……。', 'sad');
    await say('moko', 'はっぱの なかなら、すこし あったかいから……。', 'sad');
    await say('mito', 'もう だいじょうぶ。みんなで いれば、もっと あったかいよ。', 'happy');
    await say('kakeru', 'おれたちも、かたっぽ どうしさ！', 'happy');
    await say('moko', '……うん。わたしも いく！', 'happy');
    await join(chara.moko);
    chara.hero.dir = 1;
    game.holdParty = true;
    game.cameraGoal = { x: chara.hero.x - 0.9, z: 0.4, k: game.tall ? 1.2 : 0.95, y: 0 };
    await Promise.all([
      walk(chara.mito, chara.hero.x - 1.9, 0.5, 7),
      walk(chara.kakeru, chara.hero.x - 3.7, 0.5, 8),
      walk(chara.moko, chara.hero.x + 1.9, 0.5, 4),
    ]);
    chara.mito.dir = chara.kakeru.dir = 1;
    chara.moko.dir = -1;
    [chara.hero, ...game.party].forEach((a, i) => wait(i * 0.12).then(() => a.hop(8)));
    await say('shima', 'これで 4にん！ なんだか ちからが わいて くるね！', 'happy');
    await say('', 'モコの ちから：バトルで かくれて いる ものが、ときどき ひかって みえる。');
    game.cameraGoal = null;
    game.holdParty = false;
    game.trail.length = 0;
    game.step = 3;
    setMode('play');
  },

  // ワンダの宝の山。ミトとトンの再会
  async treasure() {
    setMode('scene');
    await walk(chara.hero, 48.4, 0.4);
    chara.hero.dir = 1;
    chara.wanda.dir = -1;
    game.cameraGoal = { x: 49.9, z: 0.2, k: 1.05, y: 0 };
    chara.wanda.hop(8);
    await say('wanda', 'わん！ ここが ぼくの たからの やま！ ぜーんぶ、おちてた かたっぽだよ。', 'happy');
    await say('shima', 'こんなに たくさん……。');
    await say('wanda', 'ひとりぼっちで さみしそう だったから、あつめて あげたんだ。');
    await say('mito', '……！ いま、{声|こえ}が したの。トンの {声|こえ}！ わたしの かたっぽよ！');
    await say('shima', 'ワンダ、おねがい。ミトの かたっぽを かえして あげて！', 'sad');
    await say('wanda', 'いいよ！ でも、そのまえに ほんきの しょうぶ！', 'happy');
    await say(
      '',
      'ワンダが「ぶるぶる」すると、はっぱが まって かくれちゃう。あかく ひかったら、ピチャの ボタンで {水|みず}の かべを だそう！',
    );
    await digDuel(true, 'わーい！ まだまだ あそべるよ！');
    await say('wanda', 'まけちゃったー！ でも、いままでで いちばん たのしかった！', 'happy');
    await say('wanda', 'やくそくだよ。ほりほり……わんっ！', 'happy');
    chara.wanda.hop(8);
    // 再会
    const ton = addActor('ton', 51.6, -2.3);
    sfx('leaf');
    burst(51.6, 1.6, -2.2, 30, ['#c98a52', '#b86f4c', '#d1a862']);
    ton.hop(9);
    walk(chara.wanda, 55, -0.8, 6).then(() => {
      chara.wanda.dir = -1;
    });
    game.cameraGoal = { x: 50.2, z: 1.2, k: game.tall ? 0.82 : 0.68, y: 0 };
    game.party.splice(game.party.indexOf(chara.mito), 1);
    await wait(0.7);
    await walk(ton, 51.6, 1.6, 4);
    ton.dir = -1;
    music('quiet');
    await say('ton', 'ぷはっ！ まぶしい……。ここ、どこ？');
    walk(chara.mito, 49.4, 1.6, 3);
    await wait(0.8);
    chara.mito.dir = 1;
    await say('mito', '……トン？', 'sad');
    await say('ton', 'その {声|こえ}……。ミト！？');
    await say('mito', 'トン。……トン。', 'sad');
    await say('ton', 'ちゃんと、きて くれた。', 'sad');
    await walk(chara.mito, 48.9, 1.6, 4);
    chara.mito.dir = 1;
    await bring(chara.mito, ton);
    await meet(chara.mito, ton);
    music(STAGES[game.stageIndex].song);
    await say('ton', 'ミトと、トン。ふたり そろって……', 'happy');
    await say('mito', '「ミトン」！ ふふっ、やっと もとに もどれた。', 'happy');
    // 別れ
    chara.mito.dir = -1;
    await say('mito', 'シマ。あなたが たすけて くれたから、わたし、トンに あえたの。');
    await say('shima', 'ぼくこそ。ミトが いつも まもって くれたから、ここまで こられたんだ。', 'sad');
    await say('mito', 'なかないで。わたしの おもいでボタン、もっていって。', 'happy');
    await say('mito', 'まちがえても だいじょうぶ。いつでも わたしが ついてるからね。', 'happy');
    game.memories.push(MITO);
    drawHud();
    sfx('join');
    burst(chara.hero.x, 1.8, chara.hero.z, 20, ['#5aa0ff', '#ffffff']);
    await say(
      '',
      '「ミトの ボタン」を もらった！ これからも バトルで 1かい、しわけの まちがいを まもって くれる。',
    );
    await say('shima', 'ありがとう、ミト。しあわせにね！', 'happy');
    chara.mito.mood = ton.mood = 'happy';
    walk(chara.mito, 36, 3.4, 5);
    walk(ton, 37.6, 3.4, 5);
    game.cameraGoal = { x: 47.4, z: 1, k: 0.85, y: 0 };
    chara.hero.dir = -1;
    await wait(2.2);
    await say('moko', 'うえーん、よかったねえ……！', 'sad');
    await say('kakeru', 'な、ないてないぞ。はっぱが めに はいった だけだ！', 'sad');
    chara.mito.remove();
    ton.remove();
    game.trail.length = 0;
    drawHud();
    game.cameraGoal = null;
    chara.hero.dir = 1;
    await say('wanda', 'ぼく、これからは かたっぽを みつけたら、もうひとつも さがして あげる！', 'happy');
    await say('shima', 'ワンダ、しましまの くつしたは どこ？');
    await say(
      'wanda',
      'あっ、そうだ！ ネコの ニャンゴローが、しょうてんがいの やねの うえに もって いったよ。',
    );
    await say('shima', 'やねの うえ！？ よし、いこう！', 'happy');
    await say('kakeru', 'はしるぞー！', 'happy');
    await say('moko', 'ま、まって〜！');
    game.gate = 63;
    game.step = 4;
    setMode('play');
  },
};

export const stage2 = {
  name: 'おちばの こうえん',
  song: 'park',
  msg: 'つづきは「ゆうやけの しょうてんがい」へ。',
  intro: 'park',
  on: [
    [0, 13, 'kakeru'],
    [1, 24.8, 'wanda'],
    [2, 34.4, 'moko'],
    [3, 47.2, 'treasure'],
    [4, 60, 'end'],
  ],
  cast() {
    game.gate = 27;
    chara.mito = addActor('mito', -1.7, 0.8);
    game.party = [chara.mito];
    game.memories = [PICHA];
    chara.kakeru = addActor('kakeru', 17.5, 0.3);
    chara.wanda = addActor('wanda', 20, 0.2, 3.1);
    chara.moko = addActor('moko', 38, -3.3);
    chara.picha = null;
  },
  tick() {
    if (game.step === 0) {
      chara.kakeru.x = 17.6 + Math.sin(game.clock * 1.7) * 2.4;
      chara.kakeru.dir = Math.cos(game.clock * 1.7) > 0 ? 1 : -1;
      chara.kakeru.moving = 1;
    }
  },
  chats: () => [
    game.step >= 4 && {
      x: chara.wanda.x,
      z: chara.wanda.z,
      h: 3.1,
      talk: 1,
      go: () => say('wanda', 'また あそぼうね！ こんどは もっと はっぱを あつめて おくよ！', 'happy'),
    },
  ],
  spots: [
    {
      x: 8.6,
      z: -3.3,
      n: 'bench',
      go: async () => {
        await say('shima', 'ベンチの うえに、むぎわらぼうしが ひとつ。だれかの わすれものだ。');
        await say('shima', 'きっと いまごろ、さがして いるよね。……ぼくの こともかな。');
      },
    },
    {
      x: 20.6,
      z: -4.5,
      n: 'pond',
      go: async () => {
        await say('shima', 'いけに、はっぱが ぷかぷか ういてる。');
        await say('shima', 'のぞきこんだら、ぼくが ふたり！ ……なあんだ、みずに うつった ぼくだった。', 'sad');
      },
    },
    {
      x: 40.4,
      z: -4,
      n: 'board',
      go: async () => {
        await say('shima', 'また はりがみだ！ こんどは くつしたが ふたつ、ならんで かいて ある。');
        await say('shima', '「ずっと まってる」って。……うん。ぜったい ふたりで かえるからね！', 'happy');
      },
    },
  ],
};
