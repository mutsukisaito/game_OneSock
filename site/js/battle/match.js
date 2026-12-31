// ステージ3のバトル：カゴで待っている片方と、色も模様も同じものをさがして届ける
// （s, o, L, u, dt など短い名前の意味は、battle.js のはじめを参照）
import { item, basket, paw, portrait, KINDS, lookDiff } from '../art/sprites.js';
import { copy, pause, clamp, setActive, active } from './battle.js';
import { sfx } from '../common/audio.js';
import { $, $$, calm } from '../common/page.js';
// ALL … 品物の種類ぜんぶ／SWAP … ボスの「いれかえ」が始まる時刻と、予告の長さ（秒）
const ALL = Object.keys(KINDS),
  SWAP = { first: 7, warn: 1.4 };
const CLEAR = 100; // 屋根に並ぶものどうしは、必ずこのドット数以上ちがう（全体は約800ドット）
// 2つが、種類も柄も同じか
const same = (a, b) => a.k === b.k && a.i === b.i;

// reach: 敵が1つ取るまでの秒数／baskets: カゴの数／count: 屋根にならぶ数／like: まぎらわしいものの割合
// every, swap: 「いれかえ」の間隔と、入れかわる速さ（秒）／hit: 敵が、カゴで待っているものをねらう割合／keep: 先に取られたとき敵の勢いが残る割合
// power: なかまの力 {id:'kakeru'|'fuwa', n, sec}
export function matchBattle({
  rival = 'nyan',
  rivalName = 'ニャンゴロー',
  time = 45,
  reach = 2.4,
  baskets = 3,
  count = 8,
  like = 0.35,
  every = 10,
  swap = 0.5,
  hit = 0.5,
  keep = 0.4,
  wall = null,
  power = null,
  guard = 0,
  moko = 0,
  boss = false,
  practice = 0,
}) {
  // ---- 画面の準備
  const el = $('#battle'),
    lane = $('.lane'),
    arm = $('#arm'),
    wb = $('#wall'),
    db = $('#dash'),
    mine = $$('.bk').slice(0, baskets),
    order = baskets > 2 ? [0, 2, 1] : [0, 1];
  el.hidden = false;
  el.className = 'ready dig match' + (baskets > 2 ? ' three' : '') + (practice ? ' practice' : '');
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
  $('#item').replaceChildren();
  arm.style.setProperty('--fur', '#ff7f5c');
  $('#paw').replaceChildren(paw('#ff7f5c'));
  wb.hidden = !wall;
  if (wall) {
    const f = $('#wallpic');
    f.replaceChildren();
    f.className = wall.id ? '' : 'btn';
    if (wall.id) f.append(portrait(wall.id));
  }
  db.hidden = !power;
  if (power) $('#dashpic').replaceChildren(portrait(power.id));
  // 勝負の状態（battle.js と同じもののほかに）
  // spots 品物を置く場所の一覧／want カゴごとの、待っている片方／dashes なかまの力の残り回数
  // dash なかまの力が続く残り時間／swaps いれかえた回数／glow モコが次に教えるまでの時間
  const s = {
    mode: 'match',
    spots: [],
    want: [],
    me: 0,
    them: 0,
    combo: 0,
    best: 0,
    miss: 0,
    el: 0,
    t: time,
    lock: 0,
    p: 0,
    arm: 0,
    ang: 0,
    guard,
    walls: wall?.n || 0,
    wall: 0,
    dashes: power?.n || 0,
    dash: 0,
    swaps: 0,
    warn: false,
    on: false,
    left: practice,
    target: null,
    held: null,
    glow: moko,
  };
  setActive(s);
  // cols・rows 品物のならび（よこ・たて）／z 品物の大きさ／take 敵が1つ取る秒数／hint キーボードで選ばれるもの
  let L = { w: 300, h: 200, x: 0, y: 0 },
    u = 4,
    cols = 3,
    rows = 3,
    z = 80,
    take = reach,
    hint = null;
  // 画面のまんなかに大きな文字を出す
  const say = (t, c, stay) => {
    const n = $('#shout');
    n.textContent = t;
    n.className = c;
    void n.offsetWidth;
    n.classList.add(stay ? 'stay' : 'pop');
  };
  // i 番目の場所の、まんなかの位置
  const cell = (i) => ({
    x: (((i % cols) + 0.5) * L.w) / cols,
    y: ((Math.floor(i / cols) + 0.5) * L.h) / rows,
  });
  // 遊ぶ場所の大きさを測る。はじめの1回だけ、画面の形に合わせてならびを決める
  const measure = () => {
    const r = lane.getBoundingClientRect();
    L = { w: r.width, h: r.height, x: r.left, y: r.top };
    u = arm.offsetWidth / 7 || 4;
    if (!s.spots.length) {
      [cols, rows] = r.width / r.height > 1.9 ? [5, 2] : [3, 3];
      s.spots = Array.from({ length: cols * rows }, (_, i) => ({ i, o: null }));
    }
    z = Math.min((L.w / cols) * 0.86, (L.h / rows) * 0.92);
  };
  addEventListener('resize', measure);

  // ---- 屋根にならぶもの o と、カゴで待つ片方 want
  // list … いまある品物ぜんぶ／rnd(n) … 0〜n-1 のどれか／pick … 1つえらぶ／wantOf … どのカゴが待っているか（なければ -1）
  const list = () => s.spots.map((p) => p.o).filter(Boolean),
    rnd = (n) => (Math.random() * n) | 0,
    pick = (a) => a[rnd(a.length)] || null,
    wantOf = (o) => s.want.findIndex((w) => w && same(w, o));
  // 次に出す品物の、種類と柄を決める
  const design = () => {
    // まぎらわしいもの：待っているものと、同じ種類で色ちがい・模様ちがい、または同じ柄で種類ちがい
    for (let n = 0; n < 60; n++) {
      const w = pick(s.want.filter(Boolean));
      let d = { k: pick(ALL), i: rnd(40) };
      if (w && Math.random() < like)
        d = Math.random() < 0.3 ? { k: pick(ALL), i: w.i } : { k: w.k, i: (w.i + 8 * (1 + rnd(4))) % 40 };
      if (![...list(), ...s.want.filter(Boolean)].some((o) => lookDiff(o.k, o.i, d.k, d.i) < CLEAR)) return d;
    }
    return null;
  };
  // 空いている場所に、新しい品物を出す
  const spawn = () => {
    const p = pick(s.spots.filter((p) => !p.o));
    const d = p && design();
    if (!d) return;
    const c = cell(p.i),
      o = {
        ...d,
        spot: p,
        x: c.x,
        y: c.y,
        hx: c.x,
        hy: c.y,
        r: (Math.random() - 0.5) * 0.24,
        age: 0,
        glow: 0,
        c: null,
      };
    o.c = copy(item(o.k, o.i), 'it');
    lane.append(o.c);
    p.o = o;
    place(o);
    if (!calm)
      o.c.animate(
        [
          { translate: '0 -40px', opacity: 0 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 240, easing: 'ease-out' },
      );
  };
  // 品物の絵を、いまの位置に動かす
  const place = (o) => {
    if (o !== s.held) {
      const c = cell(o.spot.i);
      o.hx = c.x;
      o.hy = c.y;
      o.x += (c.x - o.x) * 0.35;
      o.y += (c.y - o.y) * 0.35;
    }
    o.c.style.width = z + 'px';
    o.c.style.transform = `translate(${o.x - z / 2}px,${o.y - z / 2}px) rotate(${o === s.held ? 0 : o.r}rad)`;
    o.c.classList.toggle('glow', o.glow > 0);
  };
  // 品物を消す
  const drop = (o) => {
    o.c.remove();
    if (o.spot.o === o) o.spot.o = null;
    if (s.target === o) s.target = null;
    if (s.held === o) s.held = null;
  };
  // b 番目のカゴに、待っている片方の絵を出す
  const show = (b) => {
    const w = s.want[b],
      c = copy(item(w.k, w.i), 'sample');
    mine[b].querySelector('.pic').replaceChildren(c, copy(basket(), 'wicker'));
    mine[b].querySelector('b').textContent = '';
    mine[b].setAttribute('aria-label', KINDS[w.k] + 'が まっている カゴ');
    if (!calm)
      c.animate(
        [
          { scale: 0.3, opacity: 0 },
          { scale: 1, opacity: 1 },
        ],
        { duration: 200, easing: 'ease-out' },
      );
  };
  // 次に待つ片方は、いま屋根にあるものから選ぶ（必ず相手が見つかる）
  const ask = (b) => {
    s.want[b] = null;
    const free = list().filter((o) => o !== s.held && wantOf(o) < 0),
      o = pick(free.filter((o) => o !== s.target)) || pick(free);
    if (o) {
      s.want[b] = { k: o.k, i: o.i };
      show(b);
    }
  };
  // 品物が減ったら足す。相手のいなくなったカゴには、別の片方を待たせる
  const fill = () => {
    while (list().length < Math.min(count, s.spots.length)) {
      const n = list().length;
      spawn();
      if (list().length === n) break;
    }
    for (let b = 0; b < baskets; b++) if (!s.want[b] || !list().some((o) => same(o, s.want[b]))) ask(b);
  };
  // 品物が、カゴや敵（to）へ飛んでいく
  const fly = (o, to, small) => {
    const a = o.c.getBoundingClientRect(),
      b = to.getBoundingClientRect(),
      f = copy(o.c, 'fly');
    drop(o);
    Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: z + 'px', transform: '' });
    el.append(f);
    const dx = b.left + b.width / 2 - a.left - z / 2,
      dy = b.top + b.height * (small ? 0.5 : 0.3) - a.top - z / 2;
    f.animate(
      [
        { transform: 'none' },
        { transform: `translate(${dx * 0.6}px,${dy * 0.45 - 40}px) scale(.9)` },
        { transform: `translate(${dx}px,${dy}px) scale(.4)` },
      ],
      { duration: 250, easing: 'ease-in' },
    ).onfinish = () => {
      f.remove();
      to.classList.remove('hit');
      void to.offsetWidth;
      to.classList.add('hit');
    };
  };
  // ハートが、ふわっと飛ぶ
  const hearts = (b) => {
    if (calm) return;
    const r = mine[b].querySelector('.pic').getBoundingClientRect();
    for (let i = 0; i < 5; i++) {
      const h = document.createElement('i');
      h.className = 'heart';
      h.textContent = '♥';
      h.style.cssText = `left:${r.left + r.width * (0.3 + i * 0.1)}px;top:${r.top}px`;
      el.append(h);
      h.animate(
        [
          { transform: 'scale(.4)', opacity: 1 },
          { transform: `translate(${(i - 2) * 16}px,${-50 - (i % 2) * 20}px) scale(1.1)`, opacity: 0 },
        ],
        { duration: 620, easing: 'ease-out' },
      ).onfinish = () => h.remove();
    }
  };

  // 点数・残り時間・ボタンの表示を、いまの状態に合わせる
  const hud = () => {
    $('#me').textContent = s.me;
    $('#them').textContent = s.them;
    $('#clock').textContent = practice ? 'れんしゅう' : Math.ceil(s.t);
    $('#clock').classList.toggle('hurry', !practice && s.t < 6);
    $('#tug i').style.width = 50 + clamp((s.me - s.them) * 5, -46, 46) + '%';
    $('#shield').hidden = !s.guard;
    $('#shield').textContent = 'ミトの まもり ' + '●'.repeat(s.guard);
    const pips = (n, all) => '●'.repeat(n) + '○'.repeat(Math.max(0, all - n));
    if (wall) {
      $('#pips').textContent = pips(s.walls, wall.n);
      wb.disabled = !s.on || !s.walls || s.wall > 0 || !!practice;
      wb.setAttribute('aria-label', `みずの かべ。あと ${s.walls}かい`);
    }
    if (power) {
      $('#dpips').textContent = pips(s.dashes, power.n);
      db.disabled = !s.on || !s.dashes || s.dash > 0 || !!practice;
      db.setAttribute(
        'aria-label',
        `${power.id === 'fuwa' ? 'フワの おひるね' : 'カケルの ダッシュ'}。あと ${s.dashes}かい`,
      );
    }
  };
  // 待っていた相手に、正しくとどいた
  const score = (o, b) => {
    mine.forEach((b) => b.classList.remove('here'));
    if (s.target === o) s.p *= keep;
    fly(o, mine[b].querySelector('.pic'));
    hearts(b);
    mood('shima', 'happy');
    mood(rival, practice ? 'happy' : 'sad');
    calmDown();
    fill();
    if (s.on) ask(b);
    if (practice) {
      sfx('ok');
      if (--s.left > 0) say('そろった！', 'good');
      else {
        say('ばっちり！', 'good');
        s.on = false;
        s.finish();
      }
      return;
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
  };
  // 品物 o を、b 番目のカゴにわたす。相手がちがえば「まちがい」
  const deliver = (o, b) => {
    if (!s.on || s.lock > 0) return false;
    if (s.want[b] && same(o, s.want[b])) {
      score(o, b);
      return true;
    }
    o.c.classList.remove('shake');
    void o.c.offsetWidth;
    o.c.classList.add('shake');
    if (practice) {
      s.lock = 0.3;
      sfx('ng');
      const w = wantOf(o);
      say(w < 0 ? 'おなじ がらを さがそう' : 'あっちの カゴだよ', 'bad');
      mine.forEach((m, i) => m.classList.toggle('here', i === w));
      return false;
    }
    if (s.guard) {
      s.guard--;
      s.lock = 0.15;
      sfx('guard');
      say('ミトが まもった！', 'good');
      hud();
      return false;
    }
    s.combo = 0;
    s.miss++;
    s.lock = 0.6;
    sfx('ng');
    say('ちがう かたっぽ！', 'bad');
    return false;
  };

  // ---- なかまの力
  // ピチャの壁：しばらく、敵が取れなくなる
  s.useWall = () => {
    if (!s.on || practice || !s.walls || s.wall > 0) return;
    s.walls--;
    s.wall = wall.sec;
    s.p = 0;
    sfx('wall');
    say('みずの かべ！', 'good');
    el.classList.add('walled');
    hud();
  };
  // えらんだなかまの力（カケル：さわるだけでとどく／フワ：敵がねむくなる）
  s.useDash = () => {
    if (!s.on || practice || !s.dashes || s.dash > 0) return;
    s.dashes--;
    s.dash = power.sec;
    const nap = power.id === 'fuwa';
    sfx(nap ? 'sleep' : 'dash');
    say(nap ? 'フワ〜 ねむくなあれ' : 'カケル ダッシュ！', 'good');
    el.classList.add(nap ? 'napping' : 'dashing');
    hud();
  };

  // ---- 指の動き：さわったものが、そのまま指につく
  // x, y は、遊ぶ場所の中での位置
  const grab = (x, y) => {
    const o = list()
      .map((o) => [Math.hypot(o.hx - x, o.hy - y), o])
      .filter((a) => a[0] < z * 0.62)
      .sort((a, b) => a[0] - b[0])[0]?.[1];
    if (!o || s.lock > 0) return;
    if (s.dash > 0 && power.id === 'kakeru') {
      const b = wantOf(o);
      if (b >= 0) {
        score(o, b);
        return;
      }
    }
    s.held = o;
    if (s.target === o) s.target = null;
    o.c.classList.add('held');
    o.ox = o.x - x;
    o.oy = o.y - y;
    sfx('tap');
  };
  // cx, cy は画面全体での位置。L.x, L.y を引くと、遊ぶ場所の中の位置になる
  s.grab = (cx, cy) => {
    if (!s.on) return false;
    grab(cx - L.x, cy - L.y);
    return true;
  };
  // その場所は、何番目のカゴか（カゴの上でなければ -1）
  const side = (x, y) =>
    y < L.h * 0.97 ? -1 : order[clamp(Math.floor((x / L.w) * baskets), 0, baskets - 1)];
  // つかんでいれば運ぶ
  s.move = (cx, cy) => {
    const o = s.held;
    if (!s.on) return;
    const x = cx - L.x,
      y = cy - L.y;
    if (!o) {
      if (s.dash > 0 && power.id === 'kakeru') grab(x, y);
      return;
    }
    o.ox *= 0.85;
    o.oy *= 0.85;
    o.x = x + o.ox;
    o.y = y + o.oy;
    const k = side(o.x, o.y);
    mine.forEach((b, i) => b.classList.toggle('aim', i === k));
  };
  // 指をはなす。vx, vy は指の速さ
  s.release = (vx = 0, vy = 0) => {
    const o = s.held;
    if (!o) return;
    s.held = null;
    o.c.classList.remove('held');
    mine.forEach((b) => b.classList.remove('aim'));
    const line = L.h * 0.98,
      t = o.y >= line ? 0 : vy > 150 ? (line - o.y) / vy : 9,
      k = t <= 0.28 ? side(o.x + vx * t, Math.max(o.y, line)) : -1;
    if (k >= 0) deliver(o, k);
  };
  // キーボード：点線の付いた1つを、← ↓ → のカゴへ
  s.go = (k) => {
    if (s.on && hint && k < baskets) deliver(hint, k);
  };

  // ボスの「いれかえ」：待っている片方の場所が、ぐるっと入れかわる
  const doSwap = () => {
    const dir = Math.random() < 0.5 ? 1 : baskets - 1,
      seat = order,
      old = s.want.slice(),
      from = seat.map((_, i) => seat[(i + dir) % baskets]),
      pos = mine.map((m) => m.getBoundingClientRect().left);
    seat.forEach((b, i) => {
      s.want[b] = old[from[i]];
    });
    seat.forEach((b, i) => {
      show(b);
      if (!calm)
        mine[b]
          .querySelector('.pic')
          .animate(
            [
              { translate: pos[from[i]] - pos[b] + 'px 0' },
              { translate: (pos[from[i]] - pos[b]) / 2 + 'px -14px' },
              { translate: '0 0' },
            ],
            { duration: swap * 1000, easing: 'ease-in-out' },
          );
    });
    s.lock = Math.max(s.lock, swap * 0.7);
    sfx('turn');
    say('いれかえ！', 'bad');
  };

  // ---- 1秒に何十回も呼ばれ、品物・敵の手・時間を少しずつ進める
  s.update = (dt) => {
    if (s.wall > 0 && (s.wall -= dt) <= 0) el.classList.remove('walled');
    if (s.dash > 0 && (s.dash -= dt) <= 0) {
      el.classList.remove('dashing', 'napping');
      hud();
    }
    if (!hint || hint.spot.o !== hint || hint === s.held || wantOf(hint) < 0)
      hint = list().find((o) => o !== s.held && wantOf(o) >= 0) || null;
    for (const o of list()) {
      o.age += dt;
      if (o.glow > 0) o.glow -= dt;
      place(o);
      o.c.classList.toggle('next', !!s.keyed && o === hint);
    }
    // 敵が、次にねらうものを決める
    if (s.on && !practice && !s.target) {
      const c = list().filter((o) => o !== s.held && o.age > 0.4),
        w = c.filter((o) => wantOf(o) >= 0);
      s.target = pick(w.length && Math.random() < hit ? w : c);
    }
    // want … 手をどこまで伸ばしたいか（0〜1）。s.arm が、それになめらかに近づく
    const t = s.target,
      top = u * -6,
      dx = t ? t.hx - L.w / 2 : 0,
      dy = (t ? t.hy : L.h * 0.4) - z * 0.1 - top,
      blocked = s.wall > 0,
      nap = s.dash > 0 && power.id === 'fuwa';
    const want =
      !t || practice
        ? 0
        : s.warn
          ? 0.05
          : blocked
            ? 0.08 + Math.abs(Math.sin(s.wall * 7)) * 0.05
            : clamp((s.p - 0.12) / 0.88, 0, 1);
    s.arm += (want - s.arm) * Math.min(1, dt * (want < s.arm ? 11 : 24));
    s.ang += ((t ? Math.atan2(dx, dy) : 0) - s.ang) * Math.min(1, dt * 9);
    arm.style.height = 14 + s.arm * Math.max(20, Math.hypot(dx, dy) - 14 - u * 8) + 'px';
    arm.style.transform = `rotate(${-s.ang}rad)`;
    arm.classList.toggle('near', s.arm > 0.62);
    // ここから下は、勝負の最中だけ
    if (!s.on) return;
    s.lock -= dt;
    fill();
    if (practice) return;
    // 残り時間を減らす
    s.el += dt;
    s.t = Math.max(0, time - s.el);
    // モコの力：とどけられる品物とカゴを、ときどき光らせて教える
    if (moko && (s.glow -= dt) <= 0) {
      const o = pick(list().filter((o) => o !== s.held && wantOf(o) >= 0));
      if (o) {
        o.glow = 2.2;
        s.glow = moko;
        sfx('glow');
        const m = mine[wantOf(o)];
        m.classList.add('here');
        setTimeout(() => m.classList.remove('here'), 1400);
      }
    }
    // ボスの「いれかえ」。フワのおひるねか、壁で防げる
    if (boss) {
      const at = SWAP.first + s.swaps * every,
        w = !nap && s.el >= at - SWAP.warn && s.el < at;
      if (w && !s.warn) {
        sfx('warn');
        say('いれかえ くるぞ！', 'bad');
      }
      s.warn = w;
      el.classList.toggle('warn', w);
      if (s.el >= at) {
        s.swaps++;
        s.p = 0;
        if (nap) say('ぐう……ぐう……', 'good');
        else if (blocked) {
          say('かべで ふせいだ！', 'good');
          sfx('guard');
        } else doSwap();
      }
    }
    // 敵の手がとどいたら（s.p が 1 になったら）、取られる
    if (t && t.spot.o === t && !blocked && !s.warn && (s.p += (dt / take) * (nap ? 0.1 : 1)) >= 1) {
      fly(t, $('#riv'), true);
      s.p = 0;
      take = reach * (0.88 + Math.random() * 0.24);
      s.them++;
      sfx('grab');
      mood(rival, 'happy');
      calmDown();
    }
    // 最初の品物をならべる。始まるまでは見せない
    hud();
    if (s.t <= 0) {
      s.on = false;
      s.finish();
    }
  };
  hud();
  measure();
  for (let i = 0; i < count; i++) spawn();
  list().forEach((o) => {
    o.c.style.visibility = 'hidden';
  });
  for (let b = 0; b < baskets; b++) ask(b);
  // ---- 始まりの合図から、終わりまで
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
      el.classList.remove('warn', 'dashing', 'napping', 'walled');
      wb.disabled = db.disabled = true;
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
      list().forEach(drop);
      el.querySelectorAll('.heart').forEach((l) => l.remove());
      el.hidden = true;
      el.className = '';
      db.hidden = true;
      document.body.classList.remove('fighting');
      if (active() === s) setActive(null);
      done({ win, me: s.me, them: s.them, best: s.best, miss: s.miss });
    };
    // 始まりの合図
    if (practice) {
      say('まっている こと おなじ\nかたっぽを とどけよう！', 'num mini');
      await pause(2000);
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
    list().forEach((o) => {
      o.c.style.visibility = '';
    });
    s.on = true;
    hud();
  });
}
