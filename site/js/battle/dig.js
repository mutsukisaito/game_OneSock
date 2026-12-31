// ステージ2のバトル：落ち葉をはらって、出てきた片方を同じ種類のカゴへ運ぶ。敵も掘って取っていく
// （s, o, L, u, dt など短い名前の意味は、battle.js のはじめを参照）
import { item, basket, paw, portrait, leaves, KINDS } from '../art/sprites.js';
import { copy, pause, clamp, setActive, active } from './battle.js';
import { sfx } from '../common/audio.js';
import { $, $$, calm } from '../common/page.js';
const SHAKE = { first: 8, warn: 1.3 }; // ボスの「ぶるぶる」（秒）
// カゴに書く名前
const NAMES = { ...KINDS, sneaker: 'くつ' };

// reach: 敵が1つ取るまでの秒数／gap: 落ち葉の山が増える間隔／fake: 空っぽの山の割合／baskets: カゴの数
// wall: 壁 {n,sec,id}／dash: カケル {n,sec}／guard: ミトが守る回数／moko: 光って知らせる間隔（0 = なし）
// このほかの every・steal・keep は、common/levels.js の DIG の説明を参照
export function digBattle({
  rival = 'wanda',
  rivalName = 'ワンダ',
  time = 40,
  reach = 2,
  gap = 0.9,
  fake = 0.25,
  baskets = 3,
  wall = null,
  dash = null,
  guard = 0,
  moko = 0,
  boss = false,
  practice = 0,
  every = 11,
  steal = false,
  keep = 0.35,
}) {
  // ---- 画面の準備
  const el = $('#battle'),
    lane = $('.lane'),
    arm = $('#arm'),
    wb = $('#wall'),
    db = $('#dash'),
    kinds = ['sock', 'sneaker', 'mitten'].slice(0, baskets),
    mine = $$('.bk').slice(0, baskets);
  el.hidden = false;
  el.className = 'ready dig' + (baskets > 2 ? ' three' : '') + (practice ? ' practice' : '');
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
  // カゴに、見本の絵と名前を付ける
  mine.forEach((b, i) => {
    b.classList.remove('here', 'aim');
    b.querySelector('.pic').replaceChildren(copy(item(kinds[i], i), 'sample'), copy(basket(), 'wicker'));
    b.querySelector('b').textContent = NAMES[kinds[i]];
    b.setAttribute('aria-label', NAMES[kinds[i]] + 'のカゴ');
  });
  arm.style.setProperty('--fur', '#f7a823');
  $('#paw').replaceChildren(paw('#f7a823'));
  wb.hidden = !wall;
  if (wall) {
    const f = $('#wallpic');
    f.replaceChildren();
    f.className = wall.id ? '' : 'btn';
    if (wall.id) f.append(portrait(wall.id));
  }
  db.hidden = !dash;
  if (dash) $('#dashpic').replaceChildren(portrait('kakeru'));
  // 勝負の状態（battle.js と同じもののほかに）
  // spots 山を置く場所の一覧／dashes ダッシュの残り回数／dash ダッシュが続く残り時間
  // shakes・warn ボスの「ぶるぶる」／glow モコが次に教えるまでの時間
  const s = {
    mode: 'dig',
    spots: [],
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
    dashes: dash?.n || 0,
    dash: 0,
    shakes: 0,
    warn: false,
    on: false,
    left: practice,
    teach: false,
    target: null,
    held: null,
    glow: moko,
  };
  setActive(s);
  // cols・rows 山のならび（よこ・たて）／z 品物の大きさ／take 敵が1つ取る秒数／run 出した種類の記録
  let L = { w: 300, h: 200, x: 0, y: 0 },
    u = 4,
    cols = 3,
    rows = 3,
    z = 80,
    take = reach,
    run = [],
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
    y: ((Math.floor(i / cols) + 0.47) * L.h) / rows,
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
    z = Math.min((L.w / cols) * 0.86, (L.h / rows) * 0.86);
  };
  addEventListener('resize', measure);

  // ---- 落ち葉の山 o：{ k 種類（-1 = 空っぽ）, cover 葉の残り 1〜0, peek 端がのぞくか }
  // list … いまある山ぜんぶ／real … 中身のある山／open … 葉がなくなり、見えている品物
  const list = () => s.spots.map((p) => p.o).filter(Boolean),
    real = () => list().filter((o) => o.k >= 0),
    open = (o) => o.k >= 0 && o.cover <= 0;
  // 空いている場所に、新しい山を出す（only 空っぽにしない、bare 葉なし）
  const spawn = (only, bare) => {
    const free = s.spots.filter((p) => !p.o);
    if (!free.length) return null;
    const p = free[(Math.random() * free.length) | 0],
      fakes = list().filter((o) => o.k < 0).length;
    let k = (Math.random() * kinds.length) | 0;
    if (run[0] === k && run[1] === k) k = (k + 1) % kinds.length;
    run = [k, run[0]];
    if (!only && fakes < 2 && Math.random() < fake) k = -1;
    const o = {
      k,
      i: (Math.random() * 8) | 0,
      spot: p,
      cover: bare ? 0 : 1,
      peek: only || Math.random() < 0.65,
      ...cell(p.i),
      r: 0,
      age: 0,
      glow: 0,
      c: null,
      pile: copy(leaves(p.i % 3), 'pile'),
    };
    if (k >= 0) {
      o.c = copy(item(kinds[k], o.i), 'it');
      lane.append(o.c);
    }
    lane.append(o.pile);
    p.o = o;
    place(o);
    if (!calm)
      o.pile.animate(
        [
          { translate: '0 -50px', opacity: 0 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 260, easing: 'ease-in' },
      );
    return o;
  };
  // 山を消す
  const drop = (o) => {
    o.c?.remove();
    o.pile.remove();
    if (o.spot.o === o) o.spot.o = null;
    if (s.target === o) s.target = null;
    if (s.held === o) s.held = null;
  };
  // 品物と葉の絵を、いまの位置に動かす。up は、葉から顔を出す高さ
  const place = (o) => {
    if (o !== s.held) {
      const c = cell(o.spot.i),
        up = o.cover > 0 ? (o.peek || o.glow > 0 ? 0.3 : 0.05) * o.cover * z : 0;
      o.x += (c.x - o.x) * 0.35;
      o.y += (c.y - up - o.y) * 0.35;
      o.hx = c.x;
      o.hy = c.y;
    }
    if (o.c) {
      o.c.style.width = z + 'px';
      o.c.style.transform = `translate(${o.x - z / 2}px,${o.y - z / 2}px)`;
      o.c.style.visibility = o.cover > 0.55 && !o.peek && !(o.glow > 0) ? 'hidden' : '';
      o.c.classList.toggle('glow', o.glow > 0);
    }
    const w = z * 1.2 * (0.55 + 0.45 * Math.max(0, o.cover));
    o.pile.style.width = w + 'px';
    o.pile.style.visibility = o.cover > 0 ? '' : 'hidden';
    o.pile.style.transform = `translate(${o.hx - w / 2}px,${o.hy + z * 0.5 - w * 0.68}px)`;
    o.pile.classList.toggle('glow', o.glow > 0);
  };
  // 葉が n 枚、ぱっと散る
  const puff = (x, y, n) => {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const l = document.createElement('i'),
        a = Math.random() * 6.3,
        d = z * (0.5 + Math.random() * 0.7);
      l.className = 'leaf';
      l.style.cssText = `left:${x}px;top:${y}px;background:${['#b8703f', '#cf9a52', '#9a553e', '#c2a763'][i % 4]}`;
      lane.append(l);
      l.animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * 0.7 - 24}px) rotate(${a * 90}deg)`,
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: `translate(${Math.cos(a) * d * 1.3}px,${Math.sin(a) * d + 26}px) rotate(${a * 160}deg)`,
            opacity: 0,
          },
        ],
        { duration: 520 + Math.random() * 250, easing: 'ease-out' },
      ).onfinish = () => l.remove();
    }
  };
  // 葉を amt だけどける。なくなったとき、空っぽの山なら消す
  const brush = (o, amt) => {
    if (o.cover <= 0) return;
    o.cover -= amt;
    if (Math.random() < 0.5) puff(o.hx, o.hy, 1);
    if (o.cover <= 0) {
      puff(o.hx, o.hy, 7);
      sfx('leaf');
      if (o.k < 0) {
        drop(o);
        s.gap = Math.min(s.gap, 0.3);
      }
    }
  };
  // 品物が、カゴや敵（to）へ飛んでいく
  const fly = (o, to, small) => {
    const a = o.c.getBoundingClientRect(),
      b = to.getBoundingClientRect(),
      f = copy(o.c, 'fly');
    f.style.visibility = '';
    drop(o);
    Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: z + 'px' });
    el.append(f);
    const dx = b.left + b.width / 2 - a.left - z / 2,
      dy = b.top + b.height * (small ? 0.5 : 0.4) - a.top - z / 2,
      r = dx > 0 ? 1 : -1;
    f.animate(
      [
        { transform: 'none' },
        { transform: `translate(${dx * 0.6}px,${dy * 0.45 - 40}px) rotate(${130 * r}deg) scale(.85)` },
        { transform: `translate(${dx}px,${dy}px) rotate(${290 * r}deg) scale(.35)` },
      ],
      { duration: 270, easing: 'ease-in' },
    ).onfinish = () => {
      f.remove();
      to.classList.remove('hit');
      void to.offsetWidth;
      to.classList.add('hit');
    };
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
    if (dash) {
      $('#dpips').textContent = pips(s.dashes, dash.n);
      db.disabled = !s.on || !s.dashes || s.dash > 0 || (practice && !s.teach);
      db.setAttribute('aria-label', `カケルの ダッシュ。あと ${s.dashes}かい`);
    }
  };
  // 正しくカゴに入った
  const score = (o, side) => {
    mine.forEach((b) => b.classList.remove('here'));
    if (s.target === o) s.p *= keep;
    fly(o, mine[side].querySelector('.pic'));
    mood('shima', 'happy');
    mood(rival, practice ? 'happy' : 'sad');
    calmDown();
    if (practice) {
      sfx('ok');
      if (--s.left > 0) say('いいね！', 'good');
      else if (dash && !s.teach) teachDash();
      else if (s.left <= 0 && s.on) {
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
  // 品物 o を side 番目のカゴへ。ちがうカゴなら false
  const sortTo = (o, side) => {
    if (!s.on || s.lock > 0) return false;
    if (o.k === side) {
      score(o, side);
      return true;
    }
    o.c.classList.remove('shake');
    void o.c.offsetWidth;
    o.c.classList.add('shake');
    if (practice) {
      s.lock = 0.3;
      sfx('ng');
      say('あっちの カゴだよ', 'bad');
      mine.forEach((b, i) => b.classList.toggle('here', i === o.k));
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
    say('おしい！', 'bad');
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
  // カケルのダッシュ：しばらく、さわるだけで正しいカゴへ飛んでいく
  s.useDash = () => {
    if (!s.on || !s.dashes || s.dash > 0 || (practice && !s.teach)) return;
    s.dashes--;
    s.dash = dash.sec;
    sfx('dash');
    say(s.teach ? 'さわるだけで とんでいく！' : 'カケル ダッシュ！', 'good');
    el.classList.add('dashing');
    db.classList.remove('call');
    hud();
  };
  // 練習のさいごに、ダッシュの使い方を教える
  const teachDash = () => {
    s.teach = true;
    s.left = 3;
    list().forEach(drop);
    for (let i = 0; i < 3; i++) spawn(true, true);
    db.classList.add('call');
    hud();
    say('カケルを タップ！', 'num mini', true);
  };

  // ---- 指の動き：さわると葉が散り、中のものがそのまま指につく。空っぽなら、すべらせて次の山へ
  const pick = (x, y) => {
    const o = list()
      .map((o) => [Math.hypot(o.hx - x, o.hy - y), o])
      .filter((a) => a[0] < z * 0.68)
      .sort((a, b) => a[0] - b[0])[0]?.[1];
    if (!o || (s.teach && !s.dash)) return;
    if (o.cover > 0) brush(o, 1);
    if (o.k < 0 || s.lock > 0) return;
    if (s.dash > 0) {
      score(o, o.k);
      return;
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
    if (!s.on || (s.teach && !s.dash)) return false;
    pick(cx - L.x, cy - L.y);
    return true;
  };
  // 画面の左から順のカゴ番号（3つのとき、真ん中は3番目に追加したカゴ）
  const order = baskets > 2 ? [0, 2, 1] : [0, 1],
    side = (x, y) => (y < L.h * 0.93 ? -1 : order[clamp(Math.floor((x / L.w) * baskets), 0, baskets - 1)]);
  // つかんでいれば運ぶ。まだなら、すべらせた先の山をさわる
  s.move = (cx, cy) => {
    if (!s.on) return;
    const x = cx - L.x,
      y = cy - L.y,
      o = s.held;
    if (!o) {
      pick(x, y);
      return;
    }
    // つかんだ所のずれを、だんだん指に合わせる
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
    // カゴの上で離したら、その場所で決める。手前ではじいたときだけ、勢いの先がカゴの列にとどくかを見る
    const line = L.h * 0.94,
      t = o.y >= line ? 0 : vy > 150 ? (line - o.y) / vy : 9,
      k = t <= 0.28 ? side(o.x + vx * t, Math.max(o.y, line)) : -1;
    if (k >= 0) sortTo(o, k);
  };
  // キーボード：点線の付いた1つを、← ↓ → のカゴへ（中が見えていなければ、先に葉をどける）
  s.go = (k) => {
    const o = hint;
    if (!s.on || !o || k >= baskets || (s.teach && !s.dash)) return;
    const seen = o.cover <= 0 || o.peek || o.glow > 0;
    if (o.cover > 0) brush(o, 1);
    if (seen) sortTo(o, s.dash > 0 ? o.k : k);
  };

  // ---- 1秒に何十回も呼ばれ、山・敵の手・時間を少しずつ進める
  s.update = (dt) => {
    if (s.wall > 0 && (s.wall -= dt) <= 0) el.classList.remove('walled');
    if (s.dash > 0 && (s.dash -= dt) <= 0) {
      el.classList.remove('dashing');
      if (s.teach && s.on) {
        s.dashes = Math.max(1, s.dashes);
        db.classList.add('call');
      }
      hud();
    }
    if (!hint || hint.spot.o !== hint || hint === s.held)
      hint = real().sort((a, b) => a.cover - b.cover || b.age - a.age)[0] || null;
    for (const o of list()) {
      o.age += dt;
      if (o.glow > 0) o.glow -= dt;
      place(o);
      o.pile.classList.toggle('next', !!s.keyed && o === hint);
      o.c?.classList.toggle('next', !!s.keyed && o === hint && o.cover <= 0);
    }
    // 敵の手
    if (s.on && !practice && (!s.target || s.target === s.held)) {
      const c = real().filter((o) => o !== s.held && o.age > 0.45);
      const bare = steal ? c.filter(open) : [],
        from = bare.length ? bare : c;
      s.target = from[(Math.random() * from.length) | 0] || null;
    }
    // want … 手をどこまで伸ばしたいか（0〜1）。s.arm が、それになめらかに近づく
    const t = s.target,
      top = u * -6,
      dx = t ? t.hx - L.w / 2 : 0,
      dy = (t ? t.hy : L.h * 0.4) - z * 0.1 - top,
      blocked = s.wall > 0;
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
    // 時間が来たら、新しい山を足す
    if (!s.teach && (s.gap -= dt) <= 0) {
      s.gap = practice ? 0.5 : gap * (0.85 + Math.random() * 0.3);
      if (real().length < (practice ? 3 : s.spots.length - 2)) spawn(!!practice);
    }
    if (s.teach && s.dash > 0 && !real().length) for (let i = 0; i < 3; i++) spawn(true, true);
    if (practice) return;
    // 残り時間を減らす
    s.el += dt;
    s.t = Math.max(0, time - s.el);
    // モコの力：かくれている品物を、ときどき光らせて教える
    if (moko && (s.glow -= dt) <= 0) {
      const c = real().filter((o) => o.cover > 0.5 && !o.peek);
      if (c.length) {
        c[(Math.random() * c.length) | 0].glow = 2.6;
        s.glow = moko;
        sfx('glow');
      }
    }
    // ボスの「ぶるぶる」：予告のあと、品物がまた葉にかくれる。壁があれば防げる
    if (boss) {
      const at_ = SHAKE.first + s.shakes * every,
        w = s.el >= at_ - SHAKE.warn && s.el < at_;
      if (w && !s.warn) {
        sfx('warn');
        say('ぶるぶる くるぞ！', 'bad');
      }
      s.warn = w;
      el.classList.toggle('warn', w);
      if (s.el >= at_) {
        s.shakes++;
        s.p = 0;
        if (s.wall > 0) {
          say('かべで ふせいだ！', 'good');
          sfx('guard');
        } else {
          sfx('leaf');
          say('はっぱが まった！', 'bad');
          for (const o of list()) {
            if (o !== s.held) {
              o.cover = 1;
              o.peek = Math.random() < 0.35;
              o.glow = 0;
            }
            puff(o.hx, o.hy, 3);
          }
          el.classList.remove('gust');
          void el.offsetWidth;
          el.classList.add('gust');
        }
      }
    }
    // 敵の手がとどいたら（s.p が 1 になったら）、取られる
    if (t && t.spot.o === t && !blocked && !s.warn && (s.p += dt / take) >= 1) {
      puff(t.hx, t.hy, 4);
      fly(t, $('#riv'), true);
      s.p = 0;
      take = reach * (0.88 + Math.random() * 0.24);
      s.them++;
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
  hud();
  measure();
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
      el.classList.remove('warn', 'dashing', 'walled');
      wb.disabled = db.disabled = true;
      db.classList.remove('call');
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
      lane.querySelectorAll('.leaf').forEach((l) => l.remove());
      el.hidden = true;
      el.className = '';
      db.hidden = true;
      document.body.classList.remove('fighting');
      if (active() === s) setActive(null);
      done({ win, me: s.me, them: s.them, best: s.best, miss: s.miss });
    };
    // 始まりの合図
    if (practice) {
      say('はっぱを さわって\nカゴへ はこぼう！', 'num mini');
      await pause(1700);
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
    hud();
    for (let i = 0; i < (practice ? 3 : 5); i++) spawn(!!practice || i < 3);
    s.gap = gap;
  });
}
