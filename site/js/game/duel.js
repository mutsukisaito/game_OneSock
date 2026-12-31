// バトルの始まりと終わり：難しさと仲間の力を決めて、js/battle/ のバトルを呼び出す
import { battle } from '../battle/battle.js';
import { digBattle } from '../battle/dig.js';
import { matchBattle } from '../battle/match.js';
import { pairBattle } from '../battle/pair.js';
import { music } from '../common/audio.js';
import { DIG, LEVELS, MATCH, PAIR, level, levelIndex, setLevel } from '../common/levels.js';
import { actors } from './actor.js';
import { wait } from './effects.js';
import { KAKERU, MITO, PICHA, chara, game, has } from './state.js';
import { ask, say } from './talk.js';
import { showLevel } from './title.js';
import { STAGES } from '../story/index.js';

// ピチャの壁。別れたあとは「おもいでボタン」で、短い壁を1回だけ使える
const wallPower = () =>
  game.party.includes(chara.picha) ? { n: 2, sec: 4, id: 'picha' } : has(PICHA) ? { n: 1, sec: 2.5 } : null;

// ミトの守り（まちがえても、この回数だけ助かる）
const guardPower = () => (game.party.includes(chara.mito) ? 2 : has(MITO) ? 1 : 0);

// 難しさの設定（levels.js）から、ベルトの動きにかかわるものだけを取り出す
const beltSettings = () => {
  const { cross, gap, belt, rush, tunnel, turns } = level();
  return { cross, gap, belt, rush, tunnel, turns };
};

// 勝つまでくり返す。負けるたびに、敵が少しおそくなる
// run(練習か, 手加減の倍率) が、バトルを1回行う
const duelUntilWin = async (rival, lose, run) => {
  let losses = 0;
  // はじめの1回だけ、練習をする
  for (let n = 0; ; n++) {
    chara.hero.face(rival);
    rival.face(chara.hero);
    game.cameraGoal = { x: (chara.hero.x + rival.x) / 2, z: 0, k: 0.8, y: game.tall ? -3.4 : -1.6 };
    music('battle');
    actors.forEach((a) => {
      a.m.visible = a.sh.visible = false;
    });
    if (!n) await run(true, 1);
    const r = await run(false, level().ease ** losses);
    actors.forEach((a) => {
      a.m.visible = a.sh.visible = true;
    });
    music(STAGES[game.stageIndex].song);
    game.cameraGoal = null;
    game.stats.best = Math.max(game.stats.best, r.best);
    game.stats.items += r.me;
    if (r.win) {
      game.stats.win++;
      chara.hero.mood = 'happy';
      chara.hero.hop(8);
      await wait(0.6);
      chara.hero.mood = 'idle';
      return;
    }
    // 負けたとき。難しさを下げるか、きく
    losses++;
    await say(rival.id, lose, 'happy');
    if (levelIndex() > 0) {
      const to = levelIndex() - 1;
      if ((await ask(`すこし やさしく する？`, [`「${LEVELS[to].name}」に する`, 'このままで いい'])) === 0) {
        setLevel(to);
        losses = 0;
        showLevel();
      }
    }
    await say('shima', 'まけないぞ。もういっかい！');
  }
};

// ステージ1：流れてくるものを、2つのカゴに仕分ける
// rival 敵／name 敵の名前／kinds 品物の種類／time 秒数／foe 難しさの表で見る名前（chuta か oyabun）
// lose 負けたときのせりふ／o そのほかの設定
export const sortDuel = (rival, name, kinds, time, foe, lose, o = {}) =>
  duelUntilWin(rival, lose, (first, ease) => {
    const base = { rival: rival.id, rivalName: name, kinds, wall: wallPower(), ...beltSettings() };
    return first
      ? battle({ ...base, turns: [], mode: o.mode, practice: o.practice })
      : battle({ ...base, time, rate: level()[foe] * ease, guard: guardPower(), ...o, practice: 0 });
  });

// ステージ2：落ち葉をはらって、中のものをカゴへ運ぶ
export const digDuel = (boss, lose) =>
  duelUntilWin(chara.wanda, lose, (first, ease) => {
    const d = DIG[level().id],
      base = {
        gap: d.gap,
        fake: d.fake,
        baskets: d.baskets,
        every: d.every,
        steal: d.steal,
        keep: d.keep,
        wall: wallPower(),
        dash: game.party.includes(chara.kakeru) ? { n: d.dash, sec: 5 } : null,
      };
    return digBattle(
      first
        ? { ...base, practice: boss ? 1 : 3 }
        : {
            ...base,
            reach: d.reach[boss ? 1 : 0] * ease,
            guard: guardPower(),
            boss,
            moko: game.party.includes(chara.moko) ? 4 : 0,
          },
    );
  });

// ステージ3：待っている相手と同じものをとどける
export const matchDuel = (boss, lose) =>
  duelUntilWin(chara.nyan, lose, async (first, ease) => {
    const { reach, ...d } = MATCH[level().id],
      base = { ...d, wall: wallPower() };
    if (first) return matchBattle({ ...base, reach: 9, practice: boss ? 1 : 3 });
    const id = ['kakeru', 'fuwa'][
      await ask('だれの ちからを つかう？', ['カケル（さわると とどく）', 'フワ（ねむくする）'])
    ];
    return matchBattle({
      ...base,
      reach: reach[boss ? 1 : 0] * ease,
      power: { id, n: level().id === 'hard' ? 1 : 2, sec: id === 'fuwa' ? 8 : 5 },
      guard: guardPower(),
      boss,
      moko: game.party.includes(chara.moko) ? 5 : 0,
    });
  });

// ステージ4：同じ柄をそろえて、ペアを作る
export const pairDuel = (boss, lose) =>
  duelUntilWin(chara.count, lose, async (first, ease) => {
    const { reach, ...d } = PAIR[level().id],
      base = { ...d, wall: wallPower() };
    if (first) return pairBattle({ ...base, reach: 9, practice: boss ? 1 : 3 });
    const id = ['fuwa', 'goro'][
      await ask('だれの ちからを つかう？', ['フワ（ねむくする）', 'ゴロウ（ペアを となりに）'])
    ];
    music('battle');
    return pairBattle({
      ...base,
      reach: reach[boss ? 1 : 0] * ease,
      power: { id, n: level().id === 'hard' ? 1 : 2, sec: 8 },
      guard: guardPower(),
      zip: has(KAKERU) ? 1 : 0,
      boss,
      moko: game.party.includes(chara.moko) ? 6 : 0,
      finale: boss && { music: () => music('quiet') },
    });
  });
