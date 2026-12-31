// ステージ4のバトル「ペアづくり」：机にならぶ片方を、同じ柄の相手に重ねてそろえる
// （s, o, L, u, dt など短い名前の意味は、battle.js のはじめを参照）
import { item, paw, portrait, KINDS, lookDiff } from '../art/sprites.js';
import { copy, pause, clamp, setActive, active } from './battle.js';
import { sfx } from '../common/audio.js';
import { $, calm } from '../common/page.js';
// ALL … 品物の種類ぜんぶ／DARK … 「まっくら」が始まる時刻と予告の長さ（秒）
// CLEAR … 別の柄とみなすドット数／ZIP … カケルのボタンに必要なれんぞくの数と、続く秒数
const ALL = Object.keys(KINDS),
  DARK = { first: 7, warn: 1.4 },
  CLEAR = 100,
  ZIP = { need: 4, sec: 3 };
// 2つが、種類も柄も同じか
const same = (a, b) => a.k === b.k && a.i === b.i;

// reach: 敵が1つ取るまでの秒数／count: 机にならぶ数／pairs: いつも用意しておく組の数／like: まぎらわしいものの割合
// every, dark: 「まっくら」の間隔と、続く秒数／hit: 敵が、そろう組をねらう割合／keep: 先に取られたとき敵の勢いが残る割合
// coop: 負けのない「みんなで」。{goal: そろえる組の数, steps:[{at, id, text, act}], last:{a:[種類,番号], b:[種類,番号]}}
// power: {id:'fuwa'|'goro', n, sec}／zip: カケルのボタン（4れんぞくで1回、さわるだけで そろう）／finale: 勝ったあと、さいごの1組をそろえる
export function pairBattle({
  rival = 'count',
  rivalName = 'はくしゃく',
  time = 45,
  reach = 3,
  count = 9,
  pairs = 3,
  like = 0.35,
  every = 11,
  dark = 4,
  hit = 0.5,
  keep = 0.4,
  wall = null,
  power = null,
  guard = 0,
  moko = 0,
  zip = 0,
  boss = false,
  practice = 0,
  finale = false,
  coop = null,
}) {
  if (coop) rival = coop.steps[0].id;
  // ---- 画面の準備
  const el = $('#battle'),
    lane = $('.lane'),
    arm = $('#arm'),
    wb = $('#wall'),
    db = $('#dash');
  el.hidden = false;
  el.className = 'ready dig pair' + (practice ? ' practice' : '') + (coop ? ' coop' : '');
  document.body.classList.add('fighting');
  // 「まっくら」のときにかぶせる、暗い幕
  const night = document.createElement('div');
  night.id = 'night';
  lane.append(night);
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
  arm.style.setProperty('--fur', '#efe4ff');
  $('#paw').replaceChildren(paw('#efe4ff', '#d3bdf2'));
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
  // spots 品物を置く場所の一覧／dashes なかまの力の残り回数／nap フワのおひるねの残り時間
  // zips・zip カケルのボタンの残り回数と、残り時間／nights・night まっくらの回数と、残り時間
  // glow モコが次に教えるまでの時間
  const s = {
    mode: 'pair',
    spots: [],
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
    nap: 0,
    zips: zip,
    zip: 0,
    nights: 0,
    warn: false,
    night: 0,
    on: false,
    left: practice,
    target: null,
    held: null,
    glow: moko,
    last: null,
  };
  setActive(s);
  // cols・rows 品物のならび（よこ・たて）／z 品物の大きさ／take 敵が1つ取る秒数
  // light 指で照らしている場所／opts キーボードで選ぶ、4つの品物
  let L = { w: 300, h: 200, x: 0, y: 0 },
    u = 4,
    cols = 3,
    rows = 4,
    z = 80,
    take = reach,
    light = { x: 0, y: 0 },
    opts = [];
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
      [cols, rows] = r.width / r.height > 1.5 ? [6, 2] : [3, 4];
      s.spots = Array.from({ length: cols * rows }, (_, i) => ({ i, o: null }));
      light = { x: L.w / 2, y: L.h * 0.6 };
    }
    z = Math.min((L.w / cols) * 0.84, (L.h / rows) * 0.9);
  };
  addEventListener('resize', measure);

  // ---- 机にならぶもの
  // list … いまある品物ぜんぶ／rnd(n) … 0〜n-1 のどれか／pick … 1つえらぶ
  // mate … 同じ柄の相手／sets … いま そろう組の数
  const list = () => s.spots.map((p) => p.o).filter(Boolean),
    rnd = (n) => (Math.random() * n) | 0,
    pick = (a) => a[rnd(a.length)] || null,
    mate = (o) => list().find((p) => p !== o && same(p, o)) || null,
    sets = () => list().filter((o) => mate(o)).length / 2;
  // 次に出す品物の、種類と柄を決める
  const design = () => {
    // まぎらわしいもの：机にあるものと、同じ種類で模様ちがい、または同じ柄で種類ちがい
    for (let n = 0; n < 60; n++) {
      const w = pick(list());
      let d = { k: pick(ALL), i: rnd(40) };
      if (w && Math.random() < like)
        d = Math.random() < 0.3 ? { k: pick(ALL), i: w.i } : { k: w.k, i: (w.i + 8 * (1 + rnd(4))) % 40 };
      if (!list().some((o) => lookDiff(o.k, o.i, d.k, d.i) < CLEAR)) return d;
    }
    return null;
  };
  // o からなるべく遠い、空いている場所
  const far = (o) => {
    const f = s.spots.filter((p) => !p.o);
    if (!o) return pick(f);
    const c = cell(o.spot.i);
    return f.sort(
      (a, b) =>
        Math.hypot(cell(b.i).x - c.x, cell(b.i).y - c.y) - Math.hypot(cell(a.i).x - c.x, cell(a.i).y - c.y),
    )[rnd(Math.min(3, f.length))];
  };
  // 新しい品物を出す。twin を渡すと、それと同じ柄の相手を出す
  const spawn = (twin) => {
    const d = twin || design(),
      p = d && far(twin);
    if (!p) return false;
    const c = cell(p.i),
      o = {
        k: d.k,
        i: d.i,
        spot: p,
        x: c.x,
        y: c.y,
        hx: c.x,
        hy: c.y,
        r: (Math.random() - 0.5) * 0.22,
        flip: twin ? !twin.flip : Math.random() < 0.5,
        age: 0,
        glow: 0,
      };
    o.c = copy(item(o.k, o.i), 'it');
    o.c.style.scale = o.flip ? '-1 1' : '';
    lane.append(o.c);
    p.o = o;
    place(o);
    if (!calm)
      o.c.animate(
        [
          { translate: '0 -34px', opacity: 0 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 240, easing: 'ease-out' },
      );
    return true;
  };
  // 品物の絵を、いまの位置に動かす
  const place = (o) => {
    if (o !== s.held) {
      const c = cell(o.spot.i);
      o.hx = c.x;
      o.hy = c.y;
      o.x += (c.x - o.x) * 0.3;
      o.y += (c.y - o.y) * 0.3;
    }
    o.c.style.width = z + 'px';
    o.c.style.transform = `translate(${(o.x - z / 2) * (o.flip ? -1 : 1)}px,${o.y - z / 2}px) rotate(${o === s.held ? 0 : o.r}rad)`;
    o.c.classList.toggle('glow', o.glow > 0);
  };
  // 品物を消す
  const drop = (o) => {
    o.c.remove();
    if (o.spot.o === o) o.spot.o = null;
    if (s.target === o) s.target = null;
    if (s.held === o) s.held = null;
    if (s.last === o) s.last = null;
  };
  // いつも pairs 組は そろうように、まず相手のいないものの片割れを足す
  const fill = () => {
    for (let n = 0; n < 24 && list().length < Math.min(count, s.spots.length); n++) {
      const alone = list().filter((o) => !mate(o) && o !== s.held);
      if (sets() < pairs && (alone.length > 1 || list().length >= count - (pairs - sets()))) {
        if (!spawn(pick(alone) || pick(list().filter((o) => !mate(o))))) break;
      } else if (!spawn()) break;
    }
    if (!sets()) {
      const o = list()
        .filter((o) => o !== s.held && o !== s.target)
        .sort((a, b) => a.age - b.age)[0];
      if (o && list().length > 1) {
        drop(o);
        const w = pick(list());
        if (w) spawn(w);
      }
    }
  };
  // 動きを見せるためだけの、写しの絵
  const ghost = (o) => {
    const f = copy(o.c, 'fly');
    Object.assign(f.style, {
      left: L.x + o.x - z / 2 + 'px',
      top: L.y + o.y - z / 2 + 'px',
      width: z + 'px',
      transform: '',
      scale: o.flip ? '-1 1' : '',
    });
    el.append(f);
    return f;
  };
  // ハートが、ふわっと飛ぶ
  const hearts = (x, y) => {
    if (calm) return;
    for (let i = 0; i < 6; i++) {
      const h = document.createElement('i');
      h.className = 'heart';
      h.textContent = '♥';
      h.style.cssText = `left:${L.x + x - 10}px;top:${L.y + y - 14}px`;
      el.append(h);
      h.animate(
        [
          { transform: 'scale(.4)', opacity: 1 },
          { transform: `translate(${(i - 2.5) * 22}px,${-56 - (i % 2) * 24}px) scale(1.2)`, opacity: 0 },
        ],
        { duration: 680, easing: 'ease-out' },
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
    if (coop) {
      $('#clock').textContent = s.me < coop.goal ? `あと ${coop.goal - s.me}くみ` : 'できた！';
      $('#tug i').style.width = (s.me / coop.goal) * 100 + '%';
    }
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
      db.disabled = !s.on || !s.dashes || s.nap > 0 || !!practice;
      db.setAttribute(
        'aria-label',
        `${power.id === 'fuwa' ? 'フワの おひるね' : 'ゴロウの どすん'}。あと ${s.dashes}かい`,
      );
    }
  };
  // 2つが くっついて、ハートになって消える
  const join = (o, m) => {
    if (s.target === o || s.target === m) s.p *= keep;
    const x = m.x,
      y = m.y,
      side = o.x <= m.x ? -1 : 1;
    o.y = m.y;
    const a = ghost(o),
      b = ghost(m),
      dx = m.x - o.x;
    drop(o);
    drop(m);
    a.animate(
      [
        { translate: '0 0' },
        { translate: `${dx + side * z * 0.3}px 0`, offset: 0.35 },
        { translate: `${dx + side * z * 0.24}px -14px`, offset: 0.7 },
        { translate: `${dx + side * z * 0.2}px -40px`, opacity: 0 },
      ],
      { duration: 480, easing: 'ease-out' },
    ).onfinish = () => a.remove();
    b.animate(
      [
        { translate: '0 0' },
        { translate: `${-side * z * 0.3}px 0`, offset: 0.35 },
        { translate: `${-side * z * 0.24}px -14px`, offset: 0.7 },
        { translate: `${-side * z * 0.2}px -40px`, opacity: 0 },
      ],
      { duration: 480, easing: 'ease-out' },
    ).onfinish = () => b.remove();
    hearts(x, y);
    mood('shima', 'happy');
    mood(rival, practice || coop ? 'happy' : 'sad');
    calmDown();
    fill();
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
    if (coop) {
      hud();
      sfx('ok');
      if (s.me >= coop.goal) {
        s.on = false;
        s.finish();
        return;
      }
      const st = coop.steps.find((q) => q.at === s.me);
      if (st) help(st);
      return;
    }
    if (s.zips && s.combo >= ZIP.need && !(s.zip > 0)) {
      s.zips--;
      s.zip = ZIP.sec;
      el.classList.add('dashing');
      sfx('dash');
      say('カケルの ボタン！\nさわるだけで そろう', 'good mini');
    } else if (s.combo % 5 === 0) {
      s.me++;
      sfx('combo');
      say(s.combo + 'れんぞく！ ＋1', 'good');
    } else sfx('ok');
    hud();
  };
  // o を m に重ねた。同じ柄ならそろい、ちがえば「まちがい」
  const tryJoin = (o, m) => {
    if (!s.on || s.lock > 0) return;
    if (same(o, m)) {
      join(o, m);
      return;
    }
    for (const q of [o, m]) {
      q.c.classList.remove('shake');
      void q.c.offsetWidth;
      q.c.classList.add('shake');
    }
    if (practice || coop) {
      s.lock = 0.3;
      sfx('ng');
      say('おなじ がらを さがそう', 'bad');
      const t = mate(o);
      if (t) t.glow = 2;
      return;
    }
    if (s.guard) {
      s.guard--;
      s.lock = 0.15;
      sfx('guard');
      say('ミトが まもった！', 'good');
      hud();
      return;
    }
    s.combo = 0;
    s.miss++;
    s.lock = 0.6;
    sfx('ng');
    say('ちがう かたっぽ！', 'bad');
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
  // えらんだなかまの力（フワ：敵がねむくなる／ゴロウ：同じ柄をとなりにならべる）
  s.useDash = () => {
    if (!s.on || practice || !s.dashes || s.nap > 0) return;
    s.dashes--;
    if (power.id === 'fuwa') {
      s.nap = power.sec;
      sfx('sleep');
      say('フワ〜 ねむくなあれ', 'good');
      el.classList.add('napping');
    } else lineUp('ゴロウの どすん！');
    hud();
  };
  const lineUp = (t) => {
    // ゴロウ：どすんと ふみならすと、同じ柄どうしが となりに ならぶ
    sfx('stomp');
    say(t, 'good mini');
    el.classList.remove('gust');
    void el.offsetWidth;
    el.classList.add('gust');
    s.p = 0;
    s.held = null;
    const seen = new Set(),
      line = [];
    for (const o of list()) {
      if (seen.has(o)) continue;
      const m = mate(o);
      if (m && !seen.has(m)) {
        seen.add(o).add(m);
        line.push([o, m]);
      }
    }
    const rest = list().filter((o) => !seen.has(o));
    s.spots.forEach((p) => {
      p.o = null;
    });
    const put = (o, i) => {
        s.spots[i].o = o;
        o.spot = s.spots[i];
        o.age = 0;
      },
      free = (i) => s.spots[i] && !s.spots[i].o;
    let i = 0;
    for (const [a, b] of line) {
      while (i < s.spots.length && !(free(i) && free(i + 1) && i % cols < cols - 1)) i++;
      if (i < s.spots.length) {
        put(a, i);
        put(b, i + 1);
        i += 2;
      } else rest.push(a, b);
    }
    rest.forEach((o) =>
      put(
        o,
        s.spots.findIndex((p) => !p.o),
      ),
    );
  };
  // みんなで：旅で出会った みんなが、順番に 手伝いに来る
  const help = (st) => {
    rival = st.id;
    mood(rival, 'happy');
    if (!calm)
      $('#riv').animate(
        [
          { translate: '0 -60px', opacity: 0 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 380, easing: 'ease-out' },
      );
    if (st.act === 'line') lineUp(st.text);
    else {
      say(st.text, 'good mini');
      sfx('join');
      if (st.act === 'zip') {
        s.zip = 5;
        el.classList.add('dashing');
      } else
        list()
          .filter(mate)
          .forEach((o) => {
            o.glow = 3.5;
          });
    }
  };

  // ---- 指の動き：さわったものを、相手のところまで はこぶ
  // (x, y) の近くにある品物（not は数えない、r は近さ）
  const at = (x, y, not, r) =>
    list()
      .filter((o) => o !== not)
      .map((o) => [Math.hypot(o.hx - x, o.hy - y), o])
      .filter((a) => a[0] < z * r)
      .sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  // x, y は、遊ぶ場所の中での位置
  const grab = (x, y) => {
    const o = at(x, y, null, 0.62);
    if (!o || s.lock > 0) return;
    if (s.zip > 0) {
      const m = mate(o);
      if (m) {
        join(o, m);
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
    if (s.fin) return s.fin.grab(cx - L.x, cy - L.y);
    if (!s.on) return false;
    light = { x: cx - L.x, y: cy - L.y };
    grab(light.x, light.y);
    return true;
  };
  // つかんでいれば運ぶ
  s.move = (cx, cy) => {
    const x = cx - L.x,
      y = cy - L.y,
      o = s.held;
    if (s.fin) {
      s.fin.move(x, y);
      return;
    }
    if (!s.on) return;
    light = { x, y };
    if (!o) {
      if (s.zip > 0) grab(x, y);
      return;
    }
    o.ox *= 0.85;
    o.oy *= 0.85;
    o.x = x + o.ox;
    o.y = y + o.oy;
    const m = at(o.x, o.y, o, 0.6);
    for (const q of list()) q.c.classList.toggle('aim', q === m);
  };
  // 指をはなす。vx, vy は指の速さ
  s.release = (vx = 0, vy = 0) => {
    if (s.fin) {
      s.fin.up();
      return;
    }
    const o = s.held;
    if (!o) return;
    s.held = null;
    o.c.classList.remove('held');
    list().forEach((q) => q.c.classList.remove('aim'));
    const m = at(o.x, o.y, o, 0.6) || at(o.x + vx * 0.09, o.y + vy * 0.09, o, 0.5);
    if (m) tryJoin(o, m);
  };
  // キーボード：点線の1つと同じものを、← ↓ → の印が付いた3つから選ぶ
  const tags = ['←', '→', '↓'].map((t) => {
    const e = document.createElement('b');
    e.className = 'keytag';
    e.textContent = t;
    e.hidden = true;
    lane.append(e);
    return e;
  });
  // 点線の1つと、選ぶ3つを決める（1つは必ず同じ柄）
  const quiz = () => {
    const o = opts[0],
      ok = opts.length === 4 && opts.every((q) => q.spot.o === q) && opts.slice(1).some((q) => same(q, o));
    if (ok) return;
    const a = list().find((o) => mate(o));
    opts = [];
    if (!a) return;
    const m = mate(a),
      c = [
        m,
        ...list()
          .filter((q) => q !== a && q !== m)
          .sort(() => Math.random() - 0.5)
          .slice(0, 2),
      ].sort(() => Math.random() - 0.5);
    opts = [a, ...c];
  };
  s.go = (k) => {
    if (s.fin) {
      s.fin.key();
      return;
    }
    if (s.on && opts[0] && opts[k + 1]) tryJoin(opts[0], opts[k + 1]);
  };

  // ---- 1秒に何十回も呼ばれ、品物・敵の手・時間を少しずつ進める
  s.update = (dt) => {
    if (s.fin) {
      s.fin.update(dt);
      return;
    }
    if (s.wall > 0 && (s.wall -= dt) <= 0) el.classList.remove('walled');
    if (s.nap > 0 && (s.nap -= dt) <= 0) {
      el.classList.remove('napping');
      hud();
    }
    if (s.zip > 0 && (s.zip -= dt) <= 0) el.classList.remove('dashing');
    if (s.night > 0 && (s.night -= dt) <= 0) el.classList.remove('night');
    night.style.background = `radial-gradient(circle ${z * 2}px at ${light.x + L.x}px ${light.y + L.y}px,transparent 55%,#120c26a6 100%)`;
    if (s.keyed) quiz();
    tags.forEach((e, i) => {
      const o = s.keyed && s.on && opts[i + 1];
      e.hidden = !o;
      if (o) e.style.transform = `translate(${o.x - z * 0.5}px,${o.y - z * 0.5}px)`;
    });
    for (const o of list()) {
      o.age += dt;
      if (o.glow > 0) o.glow -= dt;
      place(o);
      o.c.classList.toggle('next', !!s.keyed && o === opts[0]);
    }
    // 敵が、次にねらうものを決める
    if (s.on && !practice && !coop && !s.target) {
      const c = list().filter((o) => o !== s.held && o.age > 0.4),
        w = c.filter(mate);
      s.target = pick(w.length && Math.random() < hit ? w : c);
    }
    // want … 手をどこまで伸ばしたいか（0〜1）。s.arm が、それになめらかに近づく
    const t = s.target,
      top = u * -6,
      dx = t ? t.hx - L.w / 2 : 0,
      dy = (t ? t.hy : L.h * 0.4) - z * 0.1 - top,
      blocked = s.wall > 0,
      nap = s.nap > 0;
    const want =
      !t || practice
        ? 0
        : s.warn
          ? 0.05
          : blocked
            ? 0.06 + Math.abs(Math.sin(s.wall * 7)) * 0.04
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
    // 残り時間を減らす（みんなで そろえるときは、時間がない）
    s.el += dt;
    if (!coop) s.t = Math.max(0, time - s.el);
    // モコの力：そろう1組を、ときどき光らせて教える
    if (moko && (s.glow -= dt) <= 0) {
      const o = pick(list().filter((o) => o !== s.held && mate(o) && mate(o) !== s.held));
      if (o) {
        o.glow = mate(o).glow = 2;
        s.glow = s.night > 0 ? moko * 0.5 : moko;
        sfx('glow');
      }
    }
    // ボスの「まっくら」。フワのおひるねか、壁で防げる
    if (boss) {
      const go = DARK.first + s.nights * every,
        w = !nap && s.el >= go - DARK.warn && s.el < go;
      if (w && !s.warn) {
        sfx('warn');
        say('まっくら くるぞ！', 'bad');
      }
      s.warn = w;
      el.classList.toggle('warn', w);
      if (s.el >= go) {
        s.nights++;
        s.p = 0;
        if (nap) say('ぐう……ぐう……', 'good');
        else if (blocked) {
          say('かべで ふせいだ！', 'good');
          sfx('guard');
        } else {
          s.night = dark;
          s.glow = Math.min(s.glow, 0.8);
          el.classList.add('night');
          sfx('turn');
          say('ゆびで てらそう', 'good mini');
        }
      }
    }
    // 敵の手がとどいたら（s.p が 1 になったら）、取られる
    if (t && t.spot.o === t && !blocked && !s.warn && (s.p += (dt / take) * (nap ? 0.1 : 1)) >= 1) {
      const f = ghost(t),
        r = $('#riv').getBoundingClientRect();
      f.animate(
        [
          { translate: '0 0' },
          {
            translate: `${r.left + r.width / 2 - L.x - t.x}px ${r.top + r.height * 0.55 - L.y - t.y}px`,
            opacity: 0.3,
          },
        ],
        { duration: 300, easing: 'ease-in' },
      ).onfinish = () => f.remove();
      drop(t);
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

  // ---- さいごの ひとくみ：シマと 相棒を、指で くっつける（負けはない）
  const lastPair = (o = null) =>
    new Promise((done) => {
      list().forEach(drop);
      el.classList.add('fin');
      arm.style.height = '0px';
      // w … 絵の大きさ／mk … 絵を1つ置く
      const w = Math.min(L.w * 0.42, L.h * 0.5),
        mk = (id, x, y, d) => {
          const c = copy(
            o ? item(...o[id === 'shima' ? 'a' : 'b']) : portrait(id, id === 'shima' ? 'happy' : 'idle'),
            'it two',
          );
          c.style.width = w + 'px';
          lane.append(c);
          return { id, c, x, y, d };
        };
      // a … 左の絵／b … 右の絵／draw … いまの位置に描く
      const a = mk('shima', L.w * 0.22, L.h * 0.78, 1),
        b = mk('aibo', L.w * 0.78, L.h * 0.4, -1),
        draw = (q) => {
          q.c.style.scale = q.d < 0 ? '-1 1' : '';
          q.c.style.transform = `translate3d(${Math.round((q.x - w / 2) * q.d)}px,${Math.round(q.y - w / 2)}px,0)`;
        };
      let h = null,
        t = 0,
        end = false;
      music?.();
      // 近づいたら、くっついて終わり
      const near = () => {
        if (end || Math.hypot(a.x - b.x, a.y - b.y) > w * 0.7) return;
        end = true;
        h = null;
        const mx = clamp((a.x + b.x) / 2, w, L.w - w),
          my = Math.max(L.h * 0.5, (a.y + b.y) / 2);
        a.to = [mx - w * 0.32, my];
        b.to = [mx + w * 0.32, my];
        if (!o)
          for (const [q, id] of [
            [a, 'shima'],
            [b, 'aibo'],
          ])
            (q.c.getContext('2d').clearRect(0, 0, 999, 999),
              q.c.getContext('2d').drawImage(portrait(id, 'happy'), 0, 0));
        a.d = 1;
        b.d = -1;
        sfx('meet');
        hearts(mx, my);
        setTimeout(() => hearts(mx, my - 10), 500);
        setTimeout(() => hearts(mx, my), 1000);
        say(o ? 'ちがっても ペア！' : 'シマシマ！', o ? 'good mini' : 'good big', !!o);
        setTimeout(() => {
          a.c.remove();
          b.c.remove();
          done();
        }, 2600);
      };
      // この間だけ、指やキーの動きはこちらへ来る
      s.fin = {
        grab(x, y) {
          if (end) return false;
          h = [a, b].sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
          if (Math.hypot(h.x - x, h.y - y) > w * 0.8) h = null;
          else sfx('tap');
          return true;
        },
        move(x, y) {
          if (h && !end) {
            h.x = clamp(x, w * 0.3, L.w - w * 0.3);
            h.y = clamp(y, w * 0.3, L.h - w * 0.3);
            near();
          }
        },
        up() {
          h = null;
        },
        key() {
          a.x += (b.x - a.x) * 0.3;
          a.y += (b.y - a.y) * 0.3;
          near();
        },
        update(dt) {
          t += dt;
          for (const q of [a, b])
            if (q.to) {
              q.x += (q.to[0] - q.x) * Math.min(1, dt * 7);
              q.y += (q.to[1] - q.y) * Math.min(1, dt * 7);
            }
          draw(a);
          draw(b);
          if (!end) {
            const k = Math.round(Math.sin(t * 3) * 3);
            a.c.style.translate = `0 ${k}px`;
            b.c.style.translate = `0 ${-k}px`;
          }
        },
      };
      draw(a);
      draw(b);
      say(o ? 'あいての いない ふたつ。\n……くっつけて みる？' : 'さいごの ひとくみ', 'good mini', true);
    });
  const music = finale?.music;

  // 最初の品物をならべる。始まるまでは見せない
  hud();
  measure();
  fill();
  list().forEach((o) => {
    o.c.style.visibility = 'hidden';
  });
  // ---- 始まりの合図から、終わりまで
  return new Promise(async (done) => {
    // 勝負が終わったとき。結果を見せて、画面をかたづける
    s.finish = async () => {
      clearTimeout(moodT);
      const win = coop || s.me > s.them;
      if (s.held) {
        s.held.c.classList.remove('held');
        s.held = null;
      }
      list().forEach((q) => q.c.classList.remove('aim', 'next'));
      tags.forEach((e) => {
        e.hidden = true;
      });
      s.night = 0;
      el.classList.remove('warn', 'dashing', 'napping', 'walled', 'night', 'gust');
      wb.disabled = db.disabled = true;
      // 練習が終わったとき
      if (practice) {
        await pause(900);
        say('れんしゅう おわり！', 'good');
        sfx('join');
        await pause(1200);
      } else if (coop) {
        sfx('win');
        say('みんな そろった！', 'good mini');
        await pause(1700);
        await lastPair(coop.last);
      } else {
        if (win && finale) {
          say('そこまで！', 'num mini');
          mood(rival, 'sad');
          await pause(1300);
          await lastPair();
        }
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
      night.remove();
      tags.forEach((e) => e.remove());
      el.querySelectorAll('.heart,.fly').forEach((l) => l.remove());
      el.hidden = true;
      el.className = '';
      db.hidden = true;
      document.body.classList.remove('fighting');
      if (active() === s) setActive(null);
      done({ win, me: s.me, them: s.them, best: s.best, miss: s.miss });
    };
    // 始まりの合図
    if (practice) {
      say('おなじ かたっぽに\nかさねて そろえよう！', 'num mini');
      await pause(2000);
    } else if (coop) {
      say('みんなで そろえよう！', 'num mini');
      sfx('go');
      await pause(1500);
      help(coop.steps[0]);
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
