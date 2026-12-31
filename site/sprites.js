// art.js に絵があるキャラはその絵を使い、ないキャラと仕分けの品物はコードで描く
import { ART } from './art.js';
export const N = 40;

const big = Object.assign(document.createElement('canvas'), { width: N * 4, height: N * 4 });
const bg = big.getContext('2d', { willReadFrequently: true });
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const O = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

function mask(d) {
  bg.setTransform(4, 0, 0, 4, 0, 0);
  bg.clearRect(0, 0, N, N);
  bg.fill(new Path2D(d));
  const a = bg.getImageData(0, 0, N * 4, N * 4).data, m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[y * N + x] = a[((y * 4 + 2) * N * 4 + x * 4 + 2) * 4 + 3] > 127;
  return m;
}

// parts を順に重ねて、部位ごとに左上からの光と右下の影を付ける
function paint(parts, extra) {
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d');
  const all = new Uint8Array(N * N), at = (m, x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x];
  const px = (x, y, col) => { g.fillStyle = `rgb(${col.map(Math.round)})`; g.fillRect(x, y, 1, 1); };
  for (const p of parts) {
    const m = mask(p.d);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!at(m, x, y)) continue;
      all[y * N + x] = 1;
      let col = rgb(typeof p.c === 'function' ? p.c(x, y) : p.c);
      if (!p.flat) {
        if (!at(m, x + 1, y + 1)) col = mix(col, [58, 20, 72], .42);
        else if (!at(m, x + 3, y + 2)) col = mix(col, [84, 30, 100], .2);
        else if (!at(m, x - 1, y - 1)) col = mix(col, [255, 250, 220], .55);
        else if (!at(m, x - 2, y - 2)) col = mix(col, [255, 250, 220], .2);
      }
      px(x, y, col);
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    if (!at(all, x, y) && (at(all, x + 1, y) || at(all, x - 1, y) || at(all, x, y + 1) || at(all, x, y - 1))) px(x, y, [44, 22, 48]);
  extra?.((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); });
  return c;
}

// 靴下は、かかとの曲がりに沿って模様が流れる
const along = (x, y) => {
  const cx = 24, cy = 23, R = 9;
  if (y <= cy) return y;
  if (x >= cx) return cy + R * 1.57 + x - cx;
  return cy + R * Math.atan2(y - cy, cx - x);
};
const pat = {
  plain: a => () => a,
  stripe: (a, b, w = 4) => (x, y) => Math.floor(along(x, y) / w) % 2 ? b : a,
  dot: (a, b) => (x, y) => { const r = Math.floor(y / 6), u = (x + (r % 2) * 4) % 8, v = y % 6; return u > 1 && u < 5 && v > 1 && v < 5 ? b : a; },
  check: (a, b) => (x, y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? a : b,
  star: (a, b) => (x, y) => { const r = Math.floor(y / 9), u = (x + (r % 2) * 5) % 10 - 4, v = y % 9 - 4; return Math.abs(u) + Math.abs(v) < 2 || (Math.abs(u) + Math.abs(v) === 2 && u * v === 0) ? b : a; },
};

const SHAPES = {
  sock: (f, a, b) => [
    { d: 'M8 8L24 8L24 21C24 25 28 25 31 26C36 28 37 32 35 36Q34 38 30 38L15 38C10 38 8 34 8 29Z', c: f },
    { d: 'M30 25.5C36 28 37 32 35 36Q34 38 30 38L28 38C31 34 32 30 30 25.5Z', c: a },
    { d: 'M7 3Q16 1 25 3L25 10Q16 12 7 10Z', c: (x) => x % 3 ? a : b },
  ],
  mitten: (f, a, b) => [
    { d: 'M26 19C29 13 35 12 36.5 16C37.5 20 33 26 26 29Z', c: a },
    { d: 'M7 29L7 15C7 6 12 2 18 2C25 2 29 7 29 15L29 29Z', c: f },
    { d: 'M6 28Q18 26 31 28L31 37Q18 39 6 37Z', c: (x) => x % 3 ? b : a },
  ],
  rainboot: (f, a, b) => [
    { d: 'M8 5L25 5L25 21C27 25 34 24 36 30L36.5 35L8 35Z', c: f },
    { d: 'M7 2L26 2L26 7L7 7Z', c: b },
    { d: 'M7 33L37 33L37 38L24 38L23 36L18 36L17 38L7 38Z', c: b },
  ],
  sneaker: (f, a, b) => [
    { d: 'M5 14C9 12 13 13 16 17C20 21 27 22 33 25C37 27 37 30 37 34L4 34C3 26 4 19 5 14Z', c: f },
    { d: 'M29 23.5C36 25 38 29 37 34L27 34C31 31 31 27 29 23.5Z', c: b },
    { d: 'M3 32L38 32L37.5 36Q37 38 34 38L6 38Q3 38 3 35Z', c: '#fff6e8' },
    { d: 'M17 19L20 16L22 18L19 21ZM21 21.5L24 18.5L26 20.5L23 23.5Z', c: '#fff6e8', flat: 1 },
  ],
  slipper: (f, a, b) => [
    { d: 'M2 31C3 26 10 26 18 29L36 32L36 36L4 36Q2 35 2 31Z', c: b },
    { d: 'M13 35C12 23 19 17 27 18C35 19 39 27 38 35Z', c: f },
    { d: O(25, 22, 4, 3), c: '#fff6e8' },
    { d: 'M2 34L38 34L38 37Q38 38 36 38L4 38Q2 38 2 36Z', c: '#8a5a44' },
  ],
};
export const KINDS = { sock: 'くつした', mitten: 'てぶくろ', rainboot: 'ながぐつ', sneaker: 'スニーカー', slipper: 'スリッパ' };

const face = (ex, ey, gap, mood) => p => {
  const k = '#2a1330';
  for (const x of [ex, ex + gap]) {
    if (mood === 'blink') p(x - 1, ey + 2, 3, 1, k);
    else if (mood === 'happy') { p(x, ey + 1, 2, 1, k); p(x - 1, ey + 2, 1, 1, k); p(x + 2, ey + 2, 1, 1, k); }
    else { p(x - 1, ey - 1, 4, 6, '#ffffff'); p(x, ey, 2, 4, k); p(x, ey, 1, 1, '#ffffff'); }
  }
  p(ex - 3, ey + 5, 2, 1, '#ff7d9c'); p(ex + gap + 3, ey + 5, 2, 1, '#ff7d9c');
  const mx = ex + gap / 2 | 0;
  if (mood === 'happy') { p(mx - 1, ey + 5, 4, 1, k); p(mx, ey + 6, 2, 1, '#e0304f'); }
  else p(mx, ey + 5, 2, 1, k);
};

const mouse = boss => {
  const fur = boss ? '#8e5bd0' : '#5f86e8', lite = boss ? '#e6ccff' : '#d5e6ff', pink = '#ff9db5';
  return [
    { d: 'M28 35C36 36 39 30 36 24L34.5 25C36 30 34 33 28 32Z', c: pink },
    ...(boss ? [{ d: 'M8 38C6 30 10 21 20 21C30 21 34 30 32 38Z', c: (x) => x % 6 < 1 ? '#c01f3f' : '#ec3350' }] : []),
    { d: 'M11 37C8 28 12 21 20 21C28 21 32 28 29 37Z', c: fur },
    { d: 'M15 36C13 30 15 26 20 26C25 26 27 30 25 36Z', c: lite },
    { d: O(9, 9, 6), c: fur }, { d: O(31, 9, 6), c: fur },
    { d: O(9, 9.5, 3), c: pink, flat: 1 }, { d: O(31, 9.5, 3), c: pink, flat: 1 },
    { d: O(20, 16, 10.5, 9), c: fur }, { d: O(20, 20.5, 6, 4), c: lite },
    { d: 'M10 36L18 36L18 38.5L10 38.5ZM22 36L30 36L30 38.5L22 38.5Z', c: pink },
    boss ? { d: 'M11 9L11 1L15.5 5L20 0L24.5 5L29 1L29 9Q20 11 11 9Z', c: '#ffc928' }
         : { d: 'M12 10C11 3 20 0 27 2C33 3 35 9 32 12C30 10 28 9 27 10Q19 8 12 10Z', c: (x) => x % 6 < 3 ? '#ff8a1f' : '#fff0c8' },
  ];
};
const mouseFace = (mood, boss) => p => {
  const k = '#2a1330';
  for (const x of [14, 24]) mood === 'happy' || mood === 'blink' ? p(x - 1, 15, 4, 1, k) : (p(x, 13, 2, 4, k), p(x, 13, 1, 1, '#fff'));
  p(19, 18, 3, 2, '#e0304f'); p(18, 22, 5, 1, k); p(19, 23, 1, 2, '#fff'); p(21, 23, 1, 2, '#fff');
  if (boss) { p(13, 11, 4, 1, k); p(24, 11, 4, 1, k); p(20, 5, 2, 2, '#ec3350'); }
};

const RED = '#f0263c', WHT = '#fffaf0', YEL = '#ffcf1a', BLU = '#1f7bf0';
export const CAST = {
  shima: { name: 'シマ', color: '#d3182e', make: m => paint(SHAPES.sock(pat.stripe(RED, WHT, 5), RED, WHT), m && face(12, 14, 7, m)) },
  picha: { name: 'ピチャ', color: '#a86a00', make: m => paint(SHAPES.rainboot(pat.plain(YEL), YEL, '#ff8a00'), p => { p(22, 9, 1, 10, '#fff7c0'); m && face(12, 12, 7, m)(p); }) },
  pocha: { name: 'ポチャ', color: '#a86a00', make: m => paint(SHAPES.rainboot(pat.plain(YEL), YEL, '#ff8a00'), p => { p(22, 9, 1, 10, '#fff7c0'); m && face(12, 12, 7, m)(p); }) },
  mito: { name: 'ミト', color: '#1257b8', make: m => paint(SHAPES.mitten(pat.star(BLU, YEL), BLU, WHT), m && face(13, 13, 8, m)) },
  aibo: { name: 'シマ', color: '#c06a00' }, ton: { name: 'トン', color: '#1257b8' },
  chuta: { name: 'チュウタ', color: '#3a55b0', make: m => paint(mouse(0), m && mouseFace(m, 0)) },
  kakeru: { name: 'カケル', color: '#c04a00' }, hashiru: { name: 'ハシル', color: '#c04a00' }, moko: { name: 'モコ', color: '#6b2fb3' }, fuwa: { name: 'フワ', color: '#c0246c' }, wanda: { name: 'ワンダ', color: '#a85a00' }, nyan: { name: 'ニャンゴロー', color: '#b8351f' },
  fuka: { name: 'フカ', color: '#6b2fb3' }, powa: { name: 'ポワ', color: '#c0246c' }, goro: { name: 'ゴロウ', color: '#8a4a14' }, count: { name: 'はくしゃく', color: '#7a1fc0' },
  oyabun: { name: 'おやぶん', color: '#6a35ad', make: m => paint(mouse(1), m && mouseFace(m, 1)) },
};

const memo = new Map();
export function sprite(id, mood = 'idle') {
  const k = id + mood;
  if (!memo.has(k)) memo.set(k, CAST[id].make(mood === 'back' ? null : mood));
  return memo.get(k);
}
const COLORS = [[RED, WHT], [BLU, WHT], [YEL, '#ff5a1f'], ['#19b36b', '#fff3a8'], ['#ff6fae', WHT], ['#8a4be0', '#ffd84a'], ['#ff8a1f', '#1f4fd0'], ['#17b5c9', WHT]];
const PATS = ['plain', 'stripe', 'dot', 'check', 'star'];
export function item(kind, i) {
  const k = kind + i;
  if (!memo.has(k)) { const [a, b] = COLORS[i % 8], f = pat[PATS[(i % 8 * 3 + (i >> 3)) % 5]](a, b); memo.set(k, paint(SHAPES[kind](f, a, b))); }
  return memo.get(k);
}
// 2つの品の見た目が、何ドット違うか（見分けられるかの判定用）
const diffs = new Map(), dots = new Map(), dotsOf = (k, i) => { if (!dots.has(k + i)) dots.set(k + i, item(k, i).getContext('2d').getImageData(0, 0, N, N).data); return dots.get(k + i); };
export function lookDiff(k1, i1, k2, i2) {
  const key = [k1 + i1, k2 + i2].sort().join(); if (diffs.has(key)) return diffs.get(key);
  const a = dotsOf(k1, i1), b = dotsOf(k2, i2); let n = 0;
  for (let p = 0; p < a.length; p += 4) if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 60) n++;
  diffs.set(key, n); return n;
}
export const paw = (fur, pad = '#ff9db5') => paint([{ d: 'M12 2L28 2L28 20L12 20Z', c: fur }, { d: O(20, 25, 14, 11), c: fur }, { d: O(20, 27, 6, 4.5), c: pad }, { d: O(10, 34, 3.4), c: pad }, { d: O(20, 36, 3.2), c: pad }, { d: O(30, 34, 3.4), c: pad }]);
// 落ち葉の山（くすんだ色で、品物より目立たせない）
export function leaves(n) {
  const k = 'leaves' + n; if (memo.has(k)) return memo.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: 48, height: 32 }), g = c.getContext('2d'); let r = 11 + n * 97; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  const inside = (x, y) => y > 31 - 27 * Math.sqrt(Math.max(0, 1 - ((x - 24) / 23.5) ** 2)) + Math.sin(x * 1.3 + n) * 1.6;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) if (inside(x, y)) { g.fillStyle = '#5a3a35'; g.fillRect(x, y, 1, 1); }
  for (let i = 0; i < 190; i++) { const x = rnd() * 46 | 0, y = rnd() * 31 | 0; if (!inside(x, y) || !inside(x + 3, y)) continue; const cs = ['#a8663f', '#bd8748', '#8f4f3c', '#b39a5e', '#7a5a42'], a = cs[rnd() * 5 | 0]; g.fillStyle = a; g.fillRect(x, y, 4, 2); g.fillRect(x + 1, y - 1, 2, 4); g.fillStyle = '#ffffff2b'; g.fillRect(x + 1, y - 1, 2, 1); g.fillStyle = '#3b243055'; g.fillRect(x, y + 2, 3, 1); }
  memo.set(k, c); return c;
}
export function basket() {
  const c = Object.assign(document.createElement('canvas'), { width: 56, height: 30 }), g = c.getContext('2d');
  for (let y = 0; y < 30; y++) { const in_ = y < 6 ? 0 : (y - 6) * .28 | 0; for (let x = in_; x < 56 - in_; x++) {
    const w = (Math.floor(x / 4) + Math.floor(y / 3)) % 2, e = x < in_ + 1 || x > 54 - in_ || y > 28 || !y;
    g.fillStyle = e ? '#4a2c2a' : y < 6 ? (x % 6 < 3 ? '#e2b077' : '#c48a55') : y < 8 ? '#6d4534' : w ? '#d09a62' : (y % 3 ? '#a87047' : '#8a5a3c');
    g.fillRect(x, y, 1, 1); } }
  return c;
}
// art.js のシートを5コマに切り分けて登録する
export async function loadArt() {
  await Promise.all(Object.entries(ART).map(async ([id, url]) => {
    const im = new Image(); im.src = url; await im.decode(); const n = im.height;
    ['idle', 'back', 'happy', 'sad', 'blink'].forEach((m, i) => {
      const c = Object.assign(document.createElement('canvas'), { width: n, height: n }); c.getContext('2d').drawImage(im, -i * n, 0);
      memo.set(id + m, c); const pair = { picha: 'pocha', mito: 'ton', kakeru: 'hashiru', moko: 'fuka', fuwa: 'powa' }[id]; if (pair) memo.set(pair + m, c);
    });
  }));
}
// 画面表示用に、ドットのまま写したキャンバスを作る
export function portrait(id, mood = 'idle') {
  const s = sprite(id, mood), c = Object.assign(document.createElement('canvas'), { width: s.width, height: s.height });
  c.getContext('2d').drawImage(s, 0, 0); return c;
}
// 会話用：頭から口元までを切り出した顔絵。[左, 上, 一辺] は絵の大きさに対する割合
const CROP = { mito: [.12, .04, .62], ton: [.12, .04, .62], kakeru: [.08, .26, .74], hashiru: [.08, .26, .74], fuwa: [.22, .3, .68], powa: [.22, .3, .68], nyan: [.2, 0, .62], count: [.2, .04, .6], wanda: [.2, .02, .66], chuta: [.24, .1, .66], oyabun: [.2, 0, .6] };
export function bust(id, mood = 'idle') {
  const s = sprite(id, mood), [x, y, k] = CROP[id] || [.12, .03, .62], n = Math.round(s.width * k), c = Object.assign(document.createElement('canvas'), { width: n, height: n });
  c.getContext('2d').drawImage(s, -Math.round(s.width * x), -Math.round(s.height * y)); return c;
}
