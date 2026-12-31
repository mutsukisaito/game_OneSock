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

// 仲間 a を、(x, z) へ向けて1コマ分だけ進める。start は、歩き始めるのに必要な距離
// 追いついたコマですぐ「止まる」にすると、次のコマでまた歩き始め、絵がチラつく。
// そこで、最後に動いてから 0.12 秒たつまでは「歩いている」ことにする
const REST = 0.12;
const stepTo = (a, x, z, speed, start, dt) => {
  const dx = x - a.x,
    dz = z - a.z,
    l = Math.hypot(dx, dz);
  if (l > (a.walkUntil ? 0.001 : start)) {
    const s = Math.min(l, speed * dt);
    a.x += (dx / l) * s;
    a.z += (dz / l) * s;
    a.walkUntil = game.clock + REST;
    if (Math.abs(dx) > 0.02 && Math.abs(dx) > Math.abs(dz) * 0.2) a.dir = dx > 0 ? 1 : -1;
    a.goingUp = dz < 0 && Math.abs(dz) > Math.abs(dx) * 1.2;
  } else if (a.walkUntil && game.clock > a.walkUntil) a.walkUntil = 0;
  a.moving = a.walkUntil ? 1 : 0;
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
    if (game.holdParty || walks.some((w) => w.a === a) || game.bringing?.a === a) {
      if (a.walkUntil) a.walkUntil = a.moving = 0;
      return;
    }
    if (a === game.lead) {
      // 先を歩く仲間（カケル）は、主人公の少し前へ行く
      const x = Math.min(game.gate + 1.5, chara.hero.x + 3),
        z = chara.hero.z * 0.6 + 0.2;
      stepTo(a, x, z, 9, 0.15, dt);
      if (!a.moving && game.mode === 'play' && !chara.hero.moving) a.dir = -1;
      return;
    }
    // 何番目の仲間かによって、少しずつ前の足あとを目指す
    const g = game.trail[Math.min(game.trail.length - 1, (i + 1) * 11)];
    if (!g) return;
    const l = Math.hypot(g.x - a.x, g.z - a.z),
      far = Math.hypot(chara.hero.x - a.x, chara.hero.z - a.z) > 1.5;
    // 遠くはなれたら、走って追いつく。主人公のすぐそばなら、その場で止まる
    if (far) stepTo(a, g.x, g.z, l > 3 ? 10 : 6.3, 0.2, dt);
    else stepTo(a, a.x, a.z, 0, 0.2, dt);
    if (a.walkUntil) a.back = a.goingUp;
    else {
      a.back = false;
      if (game.mode === 'play' && !chara.hero.moving) a.dir = chara.hero.x > a.x ? 1 : -1;
    }
  });
}
