// 操作：キーボード、指（なぞって歩く・タップで移動・話しかける）
import { active } from '../battle/battle.js';
import { sfx, toggle } from '../common/audio.js';
import { $ } from '../common/page.js';
import { toGround, toScreen } from './screen.js';
import { chara, game } from './state.js';
import { bringPointer, countTap } from './touch-scenes.js';
import { STAGES, scenes } from '../story/index.js';

// いま押している方向キー（'u' 上、'd' 下、'l' 左、'r' 右）
export const keys = new Set();

// どのキーが、どの向きか（矢印と WASD）
const KEYS = {
  ArrowUp: 'u',
  w: 'u',
  ArrowDown: 'd',
  s: 'd',
  ArrowLeft: 'l',
  a: 'l',
  ArrowRight: 'r',
  d: 'r',
};

const keyToDirection = (e) => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];

// 遊び方を切りかえる。'title' スタート画面／'play' 歩ける／'scene' 物語の場面
export const setMode = (m) => {
  game.mode = m;
  document.body.classList.toggle('scene', m === 'scene');
  document.body.classList.toggle('title', m === 'title');
  keys.clear();
  game.stick = null;
  $('#stick').hidden = true;
  game.target = game.visiting = null;
  chara.hero.moving = 0;
};

// 話せる相手と、しらべられる場所
export const pointsOfInterest = () => [
  ...STAGES[game.stageIndex].chats().filter(Boolean),
  ...STAGES[game.stageIndex].spots,
];

// 光や相手をえらぶと、そばまで歩いてから内容をひらく
// （相手とは重ならないよう、少し手前で止まる）
const approach = (a) => {
  game.visiting = a;
  game.target = { x: a.talk ? a.x + (chara.hero.x < a.x ? -1.9 : 1.9) : a.x, z: a.talk ? a.z : a.z + 1.1 };
};

// 着いたので、話す・しらべる
const visit = async () => {
  const a = game.visiting;
  game.visiting = game.target = null;
  if (a.talk) chara.hero.dir = a.x > chara.hero.x ? 1 : -1;
  else chara.hero.back = true;
  setMode('scene');
  if (a.n) game.seen.add(a.n);
  await a.go();
  chara.hero.back = false;
  setMode('play');
};

// 歩けない場所か（ステージの外、柵や建物の中）
const blocked = (x, z) =>
  x < -9.5 ||
  x > game.gate ||
  z < -4.45 ||
  z > 5 ||
  game.solids.some((s) => x > s[0] && x < s[1] && z > s[2] && z < s[3]);

// 歩ける間、毎回の描き直しのたびに呼ばれる：移動、物語の始まり、近くの相手さがし
export function updatePlay(dt) {
  // 1. 進みたい向き (x, z) を決める：キー → 指でなぞる → タップした場所 の順に見る
  let x = 0,
    z = 0;
  if (keys.size) {
    x = keys.has('r') - keys.has('l');
    z = keys.has('d') - keys.has('u');
  } else if (game.stick?.on) {
    x = game.stick.dx;
    z = game.stick.dy;
  } else if (game.target) {
    x = game.target.x - chara.hero.x;
    z = game.target.z - chara.hero.z;
    // 2. その向きへ進む。左右と前後を別々に調べるので、壁ぞいにすべって歩ける
    const l = Math.hypot(x, z);
    if (l < 0.15) {
      game.target = null;
      x = z = 0;
    }
  }
  const l = Math.hypot(x, z);
  chara.hero.moving = 0;
  if (l > 0.08) {
    const sp = (6 * dt * Math.min(1, keys.size || game.target ? 1 : l * 1.2)) / l,
      nx = chara.hero.x + x * sp,
      nz = chara.hero.z + z * sp,
      ox = chara.hero.x,
      oz = chara.hero.z;
    if (!blocked(nx, chara.hero.z)) chara.hero.x = nx;
    if (!blocked(chara.hero.x, nz)) chara.hero.z = nz;
    if (Math.hypot(chara.hero.x - ox, chara.hero.z - oz) > 0.001) {
      chara.hero.moving = 1;
      if (Math.abs(x) > 0.1 * l) chara.hero.dir = x > 0 ? 1 : -1;
      chara.hero.back = z < 0 && Math.abs(z) > Math.abs(x) * 1.2;
    } else game.target = null;
  } else chara.hero.back = false;
  // 3. 決められた場所をこえたら、物語の場面を始める
  const on = STAGES[game.stageIndex].on.find(
    (e) => e[0] === game.step && (e[3] ? chara.hero.x < e[1] : chara.hero.x > e[1]),
  );
  if (on) {
    if (on[2] === 'end') game.step++;
    return scenes[on[2]]();
  }
  // 4. 話しかけに向かっていて、着いたら始める
  if (game.visiting) {
    const g = Math.hypot(game.visiting.x - chara.hero.x, game.visiting.z - chara.hero.z);
    if (!game.target && g < 5) return visit();
    if (!game.target) game.visiting = null;
  }
  // 5. いちばん近くの、話せる相手やしらべる場所をさがす
  game.nearby =
    pointsOfInterest()
      .map((s) => [Math.hypot(s.x - chara.hero.x, s.z - chara.hero.z), s])
      .filter((s) => s[0] < 7.5)
      .sort((a, b) => a[0] - b[0])[0]?.[1] || null;
}

// 指をはなしたとき。なぞっていなければ「タップ」として、行き先や話しかける相手を決める
const pointerUp = (e) => {
  if (game.wish) game.wish.press = false;
  if (game.bringing) game.bringing.on = false;
  if (!game.stick || e.pointerId !== game.stick.id) return;
  if (!game.stick.on && e.type === 'pointerup' && game.mode === 'play') {
    const hit = pointsOfInterest()
      .map((a) => {
        const p = toScreen(a.x, a.talk ? a.h * 0.5 : 1.7, a.z);
        return [Math.hypot(p.x - game.stick.x, p.y - game.stick.y), a];
      })
      .sort((a, b) => a[0] - b[0])[0];
    if (hit[0] < (hit[1].talk ? 62 : 54)) {
      sfx('tap');
      approach(hit[1]);
      game.stick = null;
      $('#stick').hidden = true;
      return;
    }
    game.visiting = null;
    const p = toGround(game.stick.x, game.stick.y);
    if (p) game.target = { x: p.x, z: Math.max(-4.4, Math.min(4.9, p.z)) };
  }
  game.stick = null;
  $('#stick').hidden = true;
};

// 操作の受けつけを始める。最初に1回だけ呼ぶ
export function initControl() {
  // ---- 物語の中でさわる場面（Enter とスペースでもできる）
  addEventListener('keydown', (e) => {
    if (game.wish && !e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      game.wish.press = true;
      game.wish.hit++;
    }
  });
  addEventListener('keyup', () => {
    if (game.wish) game.wish.press = false;
  });
  addEventListener('keydown', (e) => {
    if (game.tapping && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      if (!e.repeat) countTap();
    }
  });

  // ---- 会話と、歩くキー
  addEventListener('keydown', (e) => {
    if (active()) return; // バトル中は、バトルの操作にまかせる
    if (e.key === 'Enter' || e.key === ' ') {
      if (game.nextLine) {
        e.preventDefault();
        if (!e.repeat) game.nextLine();
      } else if (game.mode === 'play' && game.nearby) {
        e.preventDefault();
        if (!e.repeat) approach(game.nearby);
      }
      return;
    }
    const direction = keyToDirection(e);
    if (direction && game.bringing) {
      e.preventDefault();
      keys.add(direction);
      return;
    }
    if (direction && game.mode === 'play') {
      e.preventDefault();
      keys.add(direction);
      game.target = game.visiting = null;
    }
  });
  addEventListener('keyup', (e) => {
    keys.delete(keyToDirection(e));
  });
  // 別の画面に移ったら、押しっぱなしをなくす
  addEventListener('blur', () => {
    keys.clear();
    game.stick = null;
    $('#stick').hidden = true;
  });

  // ---- 指・マウス
  $('#talk').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.nextLine?.();
  });
  $('#view').addEventListener('pointerdown', (e) => {
    if (game.wish) {
      game.wish.press = true;
      game.wish.hit++;
      return;
    }
    if (game.tapping) {
      countTap();
      return;
    }
    if (game.bringing) {
      game.bringing.on = true;
      bringPointer(e);
      return;
    }
    if (game.mode === 'play' && !game.stick)
      game.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: 0 };
  });
  addEventListener('pointermove', (e) => {
    const { bringing, stick } = game;
    if (bringing?.on) {
      bringPointer(e);
      return;
    }
    if (!stick || e.pointerId !== stick.id) return;
    const dx = e.clientX - stick.x,
      dy = e.clientY - stick.y,
      distance = Math.hypot(dx, dy);
    // 12ドットより大きく動いたら「なぞって歩く」とみなし、丸い目印を出す
    if (distance > 12 && !stick.on) {
      stick.on = 1;
      game.target = game.visiting = null;
      const s = $('#stick');
      s.hidden = false;
      s.style.left = stick.x + 'px';
      s.style.top = stick.y + 'px';
    }
    if (stick.on) {
      const m = Math.min(1, distance / 46) / (distance || 1);
      stick.dx = dx * m;
      stick.dy = dy * m;
      $('#stick i').style.translate = `${stick.dx * 36}px ${stick.dy * 36}px`;
    }
  });
  addEventListener('pointerup', pointerUp);
  addEventListener('pointercancel', pointerUp);

  // ---- 右上の、音のボタン
  $('#mute').onclick = () => {
    const muted = toggle(),
      button = $('#mute');
    button.setAttribute('aria-pressed', muted);
    button.setAttribute('aria-label', muted ? 'おとを だす' : 'おとを けす');
    button.blur();
  };
}
