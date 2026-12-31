// 物語の中で、遊ぶ人が画面をさわって進める場面
//   waitForHold … 長押し（モコの光）
//   waitForTaps … 聞こえた数だけタップ（かべをたたく・ポフの返事）
//   bring       … 指で相手のところへ連れていく（再会）
import { CAST } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { $, touch } from '../common/page.js';
import { keys } from './control.js';
import { burst, wait } from './effects.js';
import { toGround } from './screen.js';
import { chara, game } from './state.js';

// ---- 長押し
// who のところに text を出し、step が「終わった」と言うまで待つ
export const waitForHold = (who, text, step) =>
  new Promise((done) => {
    game.wish = { who, step, press: false, hit: 0, done };
    document.body.classList.add('bring');
    $('#hint').textContent = text;
  });

// step(たった秒数, 押しているか, 状態) を、毎回の描き直しで呼ぶ
export const updateHold = (dt) => {
  const w = game.wish;
  if (w.step(dt, w.press, w)) {
    game.wish = null;
    document.body.classList.remove('bring');
    w.done();
  }
};

// ---- 同じ数だけタップ
// sound 音の名前／word 画面に出す文字／ask お願いの文／who たたくキャラクター
const WALL = { who: () => chara.hero, sound: 'knock', word: 'トン', ask: 'かべを たたこう' };

export const PAFF = { who: () => chara.fuwa, sound: 'paff', word: 'ポフ', ask: 'へんじを しよう' };

// たたいた数を数えて返す
export const waitForTaps = (x, how = WALL) =>
  new Promise((done) => {
    game.tapping = { x, how, n: 0, at: game.clock, done };
    document.body.classList.add('bring');
    $('#hint').textContent = `おなじ かずだけ ${touch ? 'タップ' : 'クリック'} して、${how.ask}`;
  });

// 1回タップされた
export const countTap = () => {
  const p = game.tapping;
  if (p.n && game.clock - p.at < 0.06) return;
  p.n++;
  p.at = game.clock;
  $('#hint').textContent = `${p.how.word} `.repeat(Math.min(p.n, 6)).trim();
  sfx(p.how.sound);
  const a = p.how.who();
  a.dir = 1;
  a.hop(2.5);
  burst(p.x, p.how === WALL ? 1.6 : 0.5, a.z, 5, ['#fff3cf']);
};

// 1.3秒 手が止まったら、数え終わる
export const updateTaps = () => {
  const p = game.tapping,
    w = game.clock - p.at;
  if (w > (p.n ? 1.3 : 7)) {
    game.tapping = null;
    document.body.classList.remove('bring');
    p.done(p.n);
  }
};

// 相手が n 回たたく。x は音のする場所
export const knock = async (n, x) => {
  for (let i = 0; i < n; i++) {
    sfx('knock');
    burst(x, 1.6, 0.2, 3, ['#fff3cf']);
    await wait(0.42);
  }
};

// ---- 指で連れていく
export const bring = (a, b, mate, text) =>
  new Promise((done) => {
    game.bringing = { a, b, mate, to: null, on: false, done, t: 0 };
    document.body.classList.add('bring');
    $('#hint').textContent = text || `${touch ? 'ゆびで ' : ''}${CAST[a.id].name}を はこんで あげよう`;
  });

// さわった場所を、連れていく先としておぼえる
export const bringPointer = (e) => {
  const p = toGround(e.clientX, e.clientY);
  if (p) game.bringing.to = p;
};

export const updateBring = (dt) => {
  const { a, b, to } = game.bringing,
    kx = keys.has('r') - keys.has('l');
  let x = 0;
  game.bringing.t += dt;
  a.moving = 0;
  if (kx) x = kx * 4 * dt;
  else if (to && game.bringing.on) x = Math.max(-7 * dt, Math.min(7 * dt, to.x - a.x));
  if (Math.abs(x) > 0.002) {
    a.x += x;
    a.dir = x > 0 ? 1 : -1;
    a.moving = 1;
  }
  a.z += (b.z - a.z) * Math.min(1, dt * 3);
  const s = b.x > a.x ? 1 : -1;
  a.x = Math.max(b.x - 5.5, Math.min(b.x + 5.5, a.x));
  if (game.bringing.mate) {
    const m = game.bringing.mate;
    m.x = a.x - s * 1.5;
    m.z = a.z;
    m.dir = a.dir;
    m.moving = a.moving;
  }
  if (Math.abs(b.x - a.x) < 1.45) {
    const d = game.bringing.done;
    a.x = b.x - s * 1.3;
    a.moving = 0;
    if (game.bringing.mate) game.bringing.mate.moving = 0;
    a.dir = s;
    b.dir = -s;
    game.bringing = null;
    keys.clear();
    document.body.classList.remove('bring');
    d();
  }
};

// 再会したふたりが、よろこんではねる
export const meet = async (a, b) => {
  a.mood = b.mood = 'happy';
  sfx('meet');
  game.flash = 0.45;
  burst((a.x + b.x) / 2, 2, a.z + 0.2, 46);
  for (let i = 0; i < 3; i++) {
    a.hop(7);
    b.hop(7);
    await wait(0.72);
  }
};
