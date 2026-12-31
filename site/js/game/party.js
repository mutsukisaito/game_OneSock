// 仲間：左上の顔のならび、仲間に加わる場面、うしろをついて歩く動き
import { CAST, portrait } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { $ } from '../common/page.js';
import { burst, walks } from './effects.js';
import { chara, game } from './state.js';
import { say } from './talk.js';

// 左上に、仲間の顔と「おもいでボタン」をならべる
export const drawHud = () => {
  $('#party').replaceChildren(
    // 仲間の場所は3つ。いない場所は、あいた丸になる
    ...[0, 1, 2].map((i) => {
      const d = document.createElement('div'),
        a = game.party[i];
      d.className = 'btn4' + (a ? ' on' : '');
      if (a) {
        d.append(portrait(a.id));
        d.title = CAST[a.id].name;
      }
      return d;
    }),
  );
  $('#mem').replaceChildren(
    // おもいでボタン（色は css の .memo で決めている）
    ...game.memories.map((n) => {
      const d = document.createElement('div');
      d.className = 'memo ' + n.id;
      d.role = 'img';
      d.ariaLabel = d.title = n.name;
      return d;
    }),
  );
};

// a が仲間に加わる
export const join = async (a) => {
  game.party.push(a);
  game.trail.length = 0;
  drawHud();
  sfx('join');
  burst(a.x, 1.6, a.z);
  a.mood = 'happy';
  chara.hero.mood = 'happy';
  chara.hero.hop(7);
  a.hop(7);
  await say('', CAST[a.id].name + 'が なかまに なった！');
  a.mood = chara.hero.mood = 'idle';
};

// 仲間が、主人公の通った道をたどって歩く
export function updateParty(dt) {
  // 主人公が少し動くたびに、通った場所をおぼえる（新しい90個まで）
  const h = game.trail[0];
  if (!h || Math.hypot(h.x - chara.hero.x, h.z - chara.hero.z) > 0.12)
    game.trail.unshift({ x: chara.hero.x, z: chara.hero.z });
  game.trail.length = Math.min(game.trail.length, 90);
  game.party.forEach((a, i) => {
    // 物語の中で動いているときは、ついて歩かない
    if (game.holdParty || walks.some((w) => w.a === a) || game.bringing?.a === a) return;
    // 先を歩く仲間（カケル）は、主人公の少し前へ行く
    if (a === game.lead) {
      const dx = Math.min(game.gate + 1.5, chara.hero.x + 3) - a.x,
        dz = chara.hero.z * 0.6 + 0.2 - a.z,
        l = Math.hypot(dx, dz),
        s = Math.min(l, 9 * dt);
      a.moving = l > 0.15 ? 1 : 0;
      if (l > 0.15) {
        a.x += (dx / l) * s;
        a.z += (dz / l) * s;
        if (Math.abs(dx) > 0.1) a.dir = dx > 0 ? 1 : -1;
      } else if (game.mode === 'play' && !chara.hero.moving) a.dir = -1;
      return;
    }
    // 何番目の仲間かによって、少しずつ前の足あとを目指す
    const g = game.trail[Math.min(game.trail.length - 1, (i + 1) * 11)];
    if (!g) return;
    const dx = g.x - a.x,
      dz = g.z - a.z,
      l = Math.hypot(dx, dz),
      far = Math.hypot(chara.hero.x - a.x, chara.hero.z - a.z) > 1.5;
    a.moving = 0;
    if (l > 0.2 && far) {
      // 遠くはなれたら、走って追いつく
      const s = Math.min(l, (l > 3 ? 10 : 6.3) * dt);
      a.x += (dx / l) * s;
      a.z += (dz / l) * s;
      a.moving = 1;
      if (Math.abs(dx) > 0.06) a.dir = dx > 0 ? 1 : -1;
      a.back = dz < 0 && Math.abs(dz) > Math.abs(dx) * 1.2;
    } else {
      a.back = false;
      if (game.mode === 'play' && !chara.hero.moving) a.dir = chara.hero.x > a.x ? 1 : -1;
    }
  });
}
