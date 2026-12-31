// 取り合いバトル。敵の手がとどく前に、同じ種類の自分のカゴへ入れる
//  ・center：まんなかに1つずつ出る（タップ／スワイプ／← →）
//  ・flow  ：横に流れてくるものを、つかんで運ぶ（← → は光っている先頭の1つを入れる）
//
// このファイルを読むときの、短い名前の意味（dig.js・match.js・pair.js も同じ）
//   s   … この勝負の「いまの状態」をまとめた入れ物（点数・残り時間など）
//   o   … アイテム1つ。o.x, o.y 位置／o.k 種類／o.i 柄の番号／o.c 画面に出ている絵
//   L   … 遊ぶ場所の大きさと位置（w 幅、h 高さ、x 左、y 上）
//   u   … 画面の大きさに合わせた「1目もり」の長さ
//   dt  … 前に動かしてからの秒数。「速さ × dt」だけ動かすと、どの機械でも同じ速さになる
//   el  … バトル画面全体／mine 自分のカゴ／arm 敵のうで／wb 壁のボタン／db ダッシュのボタン
//
import { item, basket, paw, portrait, KINDS } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { $, $$, calm } from '../common/page.js';
// 絵をもう1枚写す。cls は、css で見た目を決めるための名前
export const copy = (c, cls) => {
  const d = Object.assign(document.createElement('canvas'), {
    width: c.width,
    height: c.height,
    className: cls || '',
  });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
// pause … ミリ秒だけ待つ（1000 = 1秒）／clamp … 数を a〜b の間におさめる
export const pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FAST = { first: 7, every: 12, warn: 1.2, len: 5 }; // ボスの高速モード（秒）
// いま行っている勝負。勝負をしていないときは null
let S = null;
export const active = () => S,
  setActive = (s) => {
    S = s;
  };

{
  // 水の壁のドット模様
  // { } だけのかたまりは、読みこんだときに1回だけ動く
  const c = Object.assign(document.createElement('canvas'), { width: 32, height: 18 }),
    g = c.getContext('2d');
  for (let x = 0; x < 32; x++) {
    const h = 3 + Math.round(Math.sin((x / 32) * Math.PI * 4) * 2);
    for (let y = h; y < 18; y++) {
      g.fillStyle =
        y === h ? '#ffffff' : y < h + 3 ? '#a9ecff' : (x + y * 2) % 11 < 2 ? '#8adcff' : '#39a8f0';
      g.fillRect(x, y, 1, 1);
    }
  }
  $('#dam').style.backgroundImage = `url(${c.toDataURL()})`;
}

// cross／gap／belt：流れる速さ（common/levels.js を参照）
// rate: 手がとどくまでの秒数／wall: ピチャの壁 {n:回数, sec:秒, id:絵}／guard: ミトが守る回数／boss: 高速モードあり
// バトルを始める。終わると { win 勝ったか, me 自分の点, them 敵の点, … } を返す
export function battle({
  rival,
  rivalName,
  kinds,
  time = 30,
  rate = 3,
  guard = 0,
  wall = null,
  practice = 0,
  mode = 'center',
  boss = false,
  cross = 7,
  gap = 1.4,
  belt: beltUp = 1,
  rush = 2,
  tunnel = 0,
  turns = [],
}) {
  // ---- 画面の準備
  const el = $('#battle'),
    mine = $$('.bk').slice(0, 2),
    theirs = $$('.eb'),
    slot = $('#item'),
    lane = $('.lane'),
    arm = $('#arm'),
    flow = mode === 'flow',
    wb = $('#wall');
  $('#dash').hidden = true;
  el.style.setProperty('--tun', tunnel * 100 + '%');
  el.hidden = false;
  el.className = (tunnel ? 'tunnel ' : '') + 'ready ' + mode + (practice ? ' practice' : '');
  document.body.classList.add('fighting');
  // シマや敵の表情を変える。calmDown は、少したってから ふつうの顔にもどす
  const mood = (id, m) => $(id === 'shima' ? '#you' : '#riv').replaceChildren(portrait(id, m));
  let moodT = 0;
  const calmDown = () => {
    clearTimeout(moodT);
    moodT = setTimeout(() => {
      mood('shima', 'back');
      mood(rival, 'idle');
    }, 520);
  };
  mood('shima', 'back');
  mood(rival, 'idle');
  $('#rivName').textContent = rivalName;
  // カゴに、見本の絵と名前を付ける
  mine.forEach((b, i) => {
    b.classList.remove('here', 'aim');
    b.querySelector('.pic').replaceChildren(
      copy(item(kinds[i], i ? 1 : 0), 'sample'),
      copy(basket(), 'wicker'),
    );
    b.querySelector('b').textContent = KINDS[kinds[i]];
    b.setAttribute('aria-label', KINDS[kinds[i]] + 'のカゴ');
  });
  theirs.forEach((b, i) =>
    b.replaceChildren(copy(item(kinds[i], i ? 1 : 0), 'sample'), copy(basket(), 'wicker')),
  );
  // 敵のうでの色
  const fur = rival === 'chuta' ? '#5f86e8' : '#a63df0';
  arm.style.setProperty('--fur', fur);
  $('#paw').replaceChildren(paw(fur));
  slot.replaceChildren();
  wb.hidden = !wall;
  if (wall) {
    const f = $('#wallpic');
    f.replaceChildren();
    f.className = wall.id ? '' : 'btn';
    if (wall.id) f.append(portrait(wall.id));
  }
  // 勝負の状態。me 自分の点／them 敵の点／combo れんぞくの数／miss まちがえた数
  // t 残り時間／el たった時間／lock まちがえたあと動けない時間／gap 次のアイテムまでの時間
  // p 敵の手がどれだけ近づいたか（0〜1、1で取られる）／guard ミトの守りの残り／walls 壁の残り回数
  // wall 壁が続く残り時間／held いまつかんでいるもの／target 敵がねらっているもの
  const s = (S = {
    mode,
    items: [],
    me: 0,
    them: 0,
    combo: 0,
    best: 0,
    miss: 0,
    el: 0,
    t: time,
    lock: 0,
    gap: 0,
    p: 0,
    arm: 0,
    ang: 0,
    guard,
    walls: wall?.n || 0,
    wall: 0,
    fast: 0,
    warn: 0,
    on: false,
    left: practice,
    target: null,
    held: null,
    teach: false,
    dir: 1,
    turned: 0,
    get cur() {
      return flow ? s.next() : s.items[0] || null;
    },
  });
  let run = 0,
    last = -1,
    reach = rate,
    L = { w: 300, h: 200, x: 0, y: 0 },
    u = 4;
  // 画面のまんなかに大きな文字を出す（c は見た目の名前、stay を付けると出したまま）
  const say = (t, c, stay) => {
    const n = $('#shout');
    n.textContent = t;
    n.className = c;
    void n.offsetWidth;
    n.classList.add(stay ? 'stay' : 'pop');
  };
  // 遊ぶ場所の大きさを測る。画面の向きが変わったときにも、測り直す
  const measure = () => {
    const r = lane.getBoundingClientRect();
    L = { w: r.width, h: r.height, x: r.left, y: r.top };
    u = slot.getBoundingClientRect().width / 32 || 4;
  };
  addEventListener('resize', measure);
  // size … アイテムの大きさ／beltY … アイテムがならぶ高さ
  const size = () => u * (flow ? 25 : 32),
    beltY = () => (flow ? L.h * 0.5 : L.h * 0.96 - u * 16);
  // アイテムの絵を、いまの位置 (o.x, o.y) に動かす
  const place = (o) => {
    const z = size();
    o.c.style.width = z + 'px';
    o.c.style.transform = `translate(${o.x - z / 2}px,${o.y - z / 2}px) rotate(${o.r || 0}deg)`;
  };

  // ---- アイテム
  // 新しいアイテムを出す。同じ種類が4つ続かないようにしている
  const spawn = () => {
    let k = (Math.random() * 2) | 0;
    run = k === last ? run + 1 : 0;
    if (run > 2) {
      k = 1 - k;
      run = 0;
    }
    last = k;
    const o = {
      k,
      i: (Math.random() * 8) | 0,
      x: flow ? (s.dir > 0 ? -size() / 2 : L.w + size() / 2) : L.w / 2,
      y: beltY(),
      r: 0,
    };
    o.c = copy(item(kinds[k], o.i), 'it');
    lane.append(o.c);
    place(o);
    s.items.push(o);
    if (!flow && !calm)
      o.c.animate([{ scale: 0.3, opacity: 0 }, { scale: 1.15, opacity: 1, offset: 0.7 }, { scale: 1 }], {
        duration: 220,
      });
  };
  // アイテムを消す
  const drop = (o) => {
    o.c.remove();
    s.items.splice(s.items.indexOf(o), 1);
    if (s.target === o) s.target = null;
    if (s.held === o) s.held = null;
  };
  // アイテムが、くるくる回りながらカゴ（to）へ飛んでいく
  const fly = (o, to) => {
    const a = o.c.getBoundingClientRect(),
      b = to.getBoundingClientRect(),
      f = copy(o.c, 'fly');
    drop(o);
    Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px' });
    el.append(f);
    const dx = b.left + b.width / 2 - a.left - a.width / 2,
      dy = b.top + b.height * 0.4 - a.top - a.height / 2,
      r = dx > 0 ? 1 : -1;
    f.animate(
      [
        { transform: 'none' },
        { transform: `translate(${dx * 0.6}px,${dy * 0.45 - 40}px) rotate(${130 * r}deg) scale(.85)` },
        { transform: `translate(${dx}px,${dy}px) rotate(${290 * r}deg) scale(.4)` },
      ],
      { duration: 270, easing: 'ease-in' },
    ).onfinish = () => {
      f.remove();
      to.classList.remove('hit');
      void to.offsetWidth;
      to.classList.add('hit');
    };
  };
  // トンネルから出てきたものだけ、つかめる。敵がねらえるのも同じ範囲
  const out = (o) =>
    !tunnel || (o.x > L.w * tunnel + size() * 0.1 && o.x < L.w * (1 - tunnel) - size() * 0.1);
  s.out = out;
  // キーボードで選ばれる、いちばん先頭のアイテム
  s.next = () =>
    s.items
      .filter((o) => o !== s.held && out(o) && o.x > size() * 0.3 && o.x < L.w - size() * 0.3)
      .sort((a, b) => (b.x - a.x) * s.dir)[0] || null;

  // 点数・残り時間・ボタンの表示を、いまの状態に合わせる
  const hud = () => {
    $('#me').textContent = s.me;
    $('#them').textContent = s.them;
    $('#clock').textContent = practice ? 'れんしゅう' : Math.ceil(s.t);
    $('#clock').classList.toggle('hurry', !practice && s.t < 6);
    $('#tug i').style.width = 50 + clamp((s.me - s.them) * 6, -46, 46) + '%';
    $('#shield').hidden = !s.guard;
    $('#shield').textContent = 'ミトの まもり ' + '●'.repeat(s.guard);
    if (wall) {
      $('#pips').textContent = '●'.repeat(s.walls) + '○'.repeat(Math.max(0, wall.n - s.walls));
      wb.disabled = !s.on || !s.walls || s.wall > 0;
      wb.setAttribute('aria-label', `みずの かべ。あと ${s.walls}かい`);
    }
  };

  // ---- 仕分ける。もどり値：カゴに入ったか
  const sortTo = (o, side) => {
    if (!s.on || s.lock > 0 || !o || s.teach) return false;
    // 種類がちがうカゴに入れたとき
    if (o.k !== side) {
      o.c.classList.remove('shake');
      void o.c.offsetWidth;
      o.c.classList.add('shake');
      if (practice) {
        s.lock = 0.4;
        sfx('ng');
        say('あっちの カゴだよ', 'bad');
        mine.forEach((b, i) => b.classList.toggle('here', i === o.k));
        return false;
      }
      if (s.guard) {
        s.guard--;
        s.lock = 0.2;
        if (!flow) s.p = 0;
        sfx('guard');
        say('ミトが まもった！', 'good');
        hud();
        return false;
      }
      s.combo = 0;
      s.miss++;
      s.lock = 0.6;
      sfx('ng');
      say('おしい！', 'bad');
      return false;
    }
    // ここからは、正しいカゴに入れたとき
    if (s.target === o) s.p = flow ? s.p * 0.4 : 0;
    mine.forEach((b) => b.classList.remove('here'));
    fly(o, mine[side].querySelector('.pic'));
    if (!flow) s.gap = 0.3;
    mood('shima', 'happy');
    mood(rival, practice ? 'happy' : 'sad');
    calmDown();
    if (practice) {
      sfx('ok');
      s.left--;
      say(s.left ? 'いいね！' : 'ばっちり！', 'good');
      if (!s.left) wall && !flow ? teachWall() : ((s.on = false), s.finish());
      return true;
    }
    s.me++;
    s.combo++;
    s.best = Math.max(s.best, s.combo);
    // 5れんぞくごとに、おまけで1点
    if (s.combo % 5 === 0) {
      s.me++;
      sfx('combo');
      say(s.combo + 'れんぞく！ ＋1', 'good');
    } else sfx('ok');
    hud();
    return true;
  };
  s.go = (side) => sortTo(s.cur, side);

  // ---- ピチャの水の壁
  s.useWall = () => {
    if (!s.on || !s.walls || s.wall > 0) return;
    s.walls--;
    s.wall = wall.sec;
    s.p = 0;
    sfx('wall');
    say('みずの かべ！', 'good');
    el.classList.add('walled');
    wb.classList.remove('call');
    if (s.teach) {
      s.teach = false;
      s.on = false;
      setTimeout(() => s.finish(), 1500);
    }
    hud();
  };
  // 練習のさいごに、壁の使い方を教える
  const teachWall = () => {
    s.on = false;
    setTimeout(() => {
      if (S !== s) return;
      el.classList.add('teach');
      s.teach = true;
      s.on = true;
      spawn();
      wb.classList.add('call');
      hud();
      say('てが きた！\nピチャを タップ！', 'num mini', true);
    }, 1000);
  };

  // ---- つかんで運ぶ
  // 指でさわった場所に、いちばん近いアイテムをつかむ
  s.grab = (x, y) => {
    if (!flow || !s.on || s.lock > 0) return false;
    const o = s.items
      .filter(out)
      .map((o) => [Math.hypot(o.x + L.x - x, o.y + L.y - y), o])
      .sort((a, b) => a[0] - b[0])[0];
    if (!o || o[0] > size() * 0.85) return false;
    s.held = o[1];
    if (s.target === s.held) s.target = null;
    s.held.c.classList.add('held');
    s.held.ox = o[1].x + L.x - x;
    s.held.oy = o[1].y + L.y - y;
    sfx('tap');
    return true;
  };
  // その場所は、どちらのカゴか（0 左、1 右、-1 どちらでもない）
  const side = (x, y) =>
    y < L.h * 0.5 + size() * 0.62 || Math.abs(x - L.w / 2) < L.w * 0.05 ? -1 : x < L.w / 2 ? 0 : 1;
  // つかんだまま動かす
  s.move = (x, y) => {
    const o = s.held;
    if (!o) return;
    o.x = x + o.ox - L.x;
    o.y = y + o.oy - L.y;
    o.r = 0;
    const k = side(o.x, o.y);
    mine.forEach((b, i) => b.classList.toggle('aim', i === k));
  };
  // 指をはなす。vx, vy は指の速さ（はじくと、その先のカゴにとどく）
  s.release = (vx = 0, vy = 0) => {
    const o = s.held;
    if (!o) return;
    s.held = null;
    o.c.classList.remove('held');
    mine.forEach((b) => b.classList.remove('aim'));
    const k = side(o.x + vx * 0.14, o.y + vy * 0.14);
    if (k >= 0 && sortTo(o, k)) return;
    const m = L.w * tunnel + size() * 0.55;
    o.x = clamp(o.x, m, L.w - m);
  };

  // ---- 1秒に何十回も呼ばれ、流れ・敵の手・時間を少しずつ進める
  s.update = (dt) => {
    if (s.wall > 0 && (s.wall -= dt) <= 0) el.classList.remove('walled');
    // 流れ
    if (flow) {
      const v = ((L.w + size()) / cross) * (s.fast ? beltUp : 1);
      for (const o of [...s.items]) {
        if (o === s.held) {
          place(o);
          continue;
        }
        if (s.on) o.x += v * dt * s.dir;
        o.y += (beltY() - o.y) * Math.min(1, dt * 14);
        if (s.dir > 0 ? o.x > L.w + size() / 2 : o.x < -size() / 2) {
          drop(o);
          continue;
        }
        place(o);
      }
      if (s.on) belt = (belt + v * dt * s.dir) % 48;
      $('#belt').style.backgroundPositionX = belt + 'px';
      const n = s.next();
      for (const o of s.items) o.c.classList.toggle('next', keyed && o === n);
    } else
      for (const o of s.items) {
        o.x = L.w / 2 + (o.dx || 0);
        o.y = beltY();
        o.r = (o.dx || 0) * 0.1;
        place(o);
      }
    // 敵の手：少しためてから伸びる。壁があると はね返される
    const hunting = !practice || s.teach;
    if (hunting && s.on && (!s.target || s.target === s.held))
      s.target = flow
        ? s.items
            .filter((o) => o !== s.held && (tunnel ? out(o) : o.x > L.w * 0.14 && o.x < L.w * 0.72))
            .sort(() => Math.random() - 0.5)[0] || null
        : s.items[0] || null;
    // want … 手をどこまで伸ばしたいか（0〜1）。s.arm が、それになめらかに近づく
    const t = s.target,
      top = u * -6,
      dx = t ? t.x - L.w / 2 : 0,
      dy = (t ? t.y : beltY()) - size() * 0.2 - top,
      blocked = s.wall > 0;
    const want =
      t && hunting
        ? blocked
          ? 0.1 + Math.abs(Math.sin(s.wall * 7)) * 0.08
          : clamp((s.p - 0.12) / 0.88, 0, 1)
        : 0;
    s.arm += (want - s.arm) * Math.min(1, dt * (want < s.arm ? 11 : 24));
    s.ang += ((t ? Math.atan2(dx, dy) : 0) - s.ang) * Math.min(1, dt * 9);
    arm.style.height = 14 + s.arm * Math.max(20, Math.hypot(dx, dy) - 14 - u * 8) + 'px';
    arm.style.transform = `rotate(${-s.ang}rad)`;
    arm.classList.toggle('near', s.arm > 0.62);
    // ここから下は、勝負の最中だけ
    if (!s.on) return;
    s.lock -= dt;
    // 時間が来たら、次のアイテムを出す
    if (flow) {
      if ((s.gap -= dt * (s.fast ? beltUp : 1)) <= 0) {
        s.gap = gap * (0.9 + Math.random() * 0.2);
        spawn();
      }
    } else if (!s.items.length && (s.gap -= dt) <= 0) {
      spawn();
      s.p = 0;
      reach = rate * (0.88 + Math.random() * 0.24);
    }
    if (s.teach) {
      s.p = Math.min(0.62, s.p + dt / 1.6);
      return;
    }
    if (practice) return;
    // 残り時間を減らす
    s.el += dt;
    s.t = Math.max(0, time - s.el);
    // 「むずかしい」だけ：決まった時刻に、ベルトが逆まわりになる
    if (flow && s.turned < turns.length && s.el >= turns[s.turned]) {
      s.turned++;
      s.dir *= -1;
      s.gap = Math.min(s.gap, 0.25);
      sfx('turn');
      say(s.dir > 0 ? 'ぎゃくまわり！ →' : '← ぎゃくまわり！', 'num mini');
    }
    // おやぶんの「高速モード」：くり返し、予告（w）→ 高速（f）となる
    if (boss) {
      const c = (s.el - FAST.first) % FAST.every,
        w = s.el >= FAST.first && c < FAST.warn,
        f = s.el >= FAST.first && c >= FAST.warn && c < FAST.warn + FAST.len;
      if (w && !s.warn) {
        sfx('warn');
        say('はやくなるぞ！', 'bad');
      }
      s.warn = w;
      s.fast = f;
      el.classList.toggle('warn', w);
      el.classList.toggle('fast', f);
    }
    // 敵の手がとどいたら（s.p が 1 になったら）、取られる
    if (s.target && !blocked && (s.p += (dt * (s.fast ? rush : 1)) / reach) >= 1) {
      const o = s.target;
      fly(o, theirs[o.k]);
      s.gap = flow ? s.gap : 0.45;
      s.p = 0;
      reach = rate * (0.88 + Math.random() * 0.24);
      s.them++;
      if (!flow) {
        s.combo = 0;
        s.lock = 0;
        mood('shima', 'sad');
        say('とられた！', 'bad');
      }
      sfx('grab');
      mood(rival, 'happy');
      calmDown();
    }
    hud();
    if (s.t <= 0) {
      s.on = false;
      s.finish();
    }
  };
  // ---- 始まりの合図から、終わりまで
  let belt = 0;
  hud();
  measure();
  return new Promise(async (done) => {
    // 勝負が終わったとき。結果を見せて、画面をかたづける
    s.finish = async () => {
      clearTimeout(moodT);
      const win = s.me > s.them;
      if (s.held) {
        s.held.c.classList.remove('held');
        s.held = null;
      }
      mine.forEach((b) => b.classList.remove('aim', 'here'));
      el.classList.remove('warn', 'fast');
      wb.disabled = true;
      // 練習が終わったとき
      if (practice) {
        await pause(900);
        say('れんしゅう おわり！', 'good');
        sfx('join');
        await pause(1200);
      } else {
        sfx(win ? 'win' : 'lose');
        mood('shima', win ? 'happy' : 'sad');
        mood(rival, win ? 'sad' : 'happy');
        say(
          win ? 'かち！' : s.me === s.them ? 'ひきわけ！' : 'もう ちょっと！',
          win ? 'good big' : 'bad big',
        );
        await pause(1900);
      }
      removeEventListener('resize', measure);
      [...s.items].forEach(drop);
      el.hidden = true;
      el.className = '';
      document.body.classList.remove('fighting');
      S = null;
      done({ win, me: s.me, them: s.them, best: s.best, miss: s.miss });
    };
    // 始まりの合図
    if (practice) {
      say(flow ? 'つかんで カゴへ！' : 'まずは れんしゅう！', 'num mini');
      await pause(1300);
    } else {
      say('よーい…', 'num');
      await pause(1000);
      for (const n of ['3', '2', '1']) {
        say(n, 'num');
        sfx('count');
        await pause(700);
      }
      say('ドン！', 'num');
      sfx('go');
    }
    el.classList.remove('ready');
    measure();
    s.on = true;
    s.gap = 0.12;
    hud();
    if (flow) {
      spawn();
      s.items[0].x = L.w * 0.3;
      spawn();
      s.gap = gap;
      s.items[1].x = 0;
    }
  });
}

// ---- 操作
// 4つのバトルで共通。S（いまの勝負）の grab・move・release などを呼ぶ
// keyed … キーボードで遊んでいるか／d … いま画面をさわっている指の情報
let keyed = false,
  d = null;
$$('.bk').forEach((b, i) => {
  b.addEventListener('pointerdown', (e) => {
    if (S?.mode === 'center') {
      e.stopPropagation();
      S.go(i);
    }
  });
  b.addEventListener('click', (e) => {
    if (!e.detail && S) {
      keyed = S.keyed = true;
      S.go(i);
    }
  });
});
$('#wall').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  S?.useWall();
});
$('#wall').addEventListener('click', (e) => {
  if (!e.detail) S?.useWall();
});
$('#dash').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  S?.useDash?.();
});
$('#dash').addEventListener('click', (e) => {
  if (!e.detail) S?.useDash?.();
});
// 指が画面にふれた
$('#battle').addEventListener('pointerdown', (e) => {
  if (d || !S) return;
  keyed = S.keyed = false;
  d = {
    x: e.clientX,
    id: e.pointerId,
    hold: S.grab(e.clientX, e.clientY),
    lx: e.clientX,
    ly: e.clientY,
    t: e.timeStamp,
    vx: 0,
    vy: 0,
  };
});
// 指が動いた。流れるバトルでは運び、まんなかのバトルではスワイプになる
addEventListener('pointermove', (e) => {
  if (!d || !S || e.pointerId !== d.id) return;
  if (S.mode !== 'center') {
    if (!d.hold) return;
    const k = Math.max(0.004, (e.timeStamp - d.t) / 1000);
    d.vx = d.vx * 0.5 + ((e.clientX - d.lx) / k) * 0.5;
    d.vy = d.vy * 0.5 + ((e.clientY - d.ly) / k) * 0.5;
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.t = e.timeStamp;
    S.move(e.clientX, e.clientY);
    return;
  }
  if (!S.on) return;
  const dx = e.clientX - d.x,
    o = S.cur;
  if (S.lock <= 0 && o) o.dx = dx;
  if (Math.abs(dx) > 60) {
    d = null;
    if (!S.go(dx > 0 ? 1 : 0) && S?.cur) S.cur.dx = 0;
  }
});
// 指がはなれた
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, (e) => {
    if (!d || e.pointerId !== d.id) return;
    const q = d,
      dx = e.clientX - d.x;
    d = null;
    if (!S) return;
    if (S.mode !== 'center') {
      if (q.hold) {
        const still = e.timeStamp - q.t > 90 || n === 'pointercancel';
        S.release(still ? 0 : clamp(q.vx, -1500, 1500), still ? 0 : clamp(q.vy, -1500, 1500));
      }
      return;
    }
    if (S.cur) S.cur.dx = 0;
    if (n === 'pointerup' && Math.abs(dx) > 26) S.go(dx > 0 ? 1 : 0);
  });
// キーボード：← → ↓ でカゴを選ぶ、スペースで壁、Enter でなかまの力
addEventListener('keydown', (e) => {
  if (!S) return;
  const k =
    /dig|match|pair/.test(S.mode) && /^(ArrowDown|s)$/i.test(e.key)
      ? 2
      : { ArrowLeft: 0, a: 0, A: 0, ArrowRight: 1, d: 1, D: 1 }[e.key];
  if (k != null) {
    e.preventDefault();
    if (!e.repeat) {
      keyed = S.keyed = true;
      S.go(k);
    }
  } else if ((e.key === ' ' || e.key === 'ArrowDown') && !e.repeat) {
    e.preventDefault();
    S.useWall();
  } else if (e.key === 'Enter' && S.useDash) {
    e.preventDefault();
    if (!e.repeat) S.useDash();
  }
});
