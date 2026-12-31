// 絵の道具：キャラクターは img/character/ の画像を読みこみ、くつした・てぶくろなどの品物はコードで描く
// 品物の絵の大きさ（40 × 40 ドット）
const N = 40;

// 形をなめらかに描いてから、ドットに直すための、4倍の下書き
const big = Object.assign(document.createElement('canvas'), { width: N * 4, height: N * 4 });
const bg = big.getContext('2d', { willReadFrequently: true });
// rgb … '#ff0000' のような色を [赤, 緑, 青] の数に直す／mix … 2つの色をまぜる（t は 0〜1）／O … 円の形
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const O = (x, y, rx, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

// 形 d の中に入っているドットに、しるしをつける
function mask(d) {
  bg.setTransform(4, 0, 0, 4, 0, 0);
  bg.clearRect(0, 0, N, N);
  bg.fill(new Path2D(d));
  const a = bg.getImageData(0, 0, N * 4, N * 4).data,
    m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) m[y * N + x] = a[((y * 4 + 2) * N * 4 + x * 4 + 2) * 4 + 3] > 127;
  return m;
}

// parts を順に重ねて、部位ごとに左上からの光と右下の影を付ける
function paint(parts) {
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }),
    g = c.getContext('2d');
  const all = new Uint8Array(N * N),
    at = (m, x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x];
  const px = (x, y, col) => {
    g.fillStyle = `rgb(${col.map(Math.round)})`;
    g.fillRect(x, y, 1, 1);
  };
  // 明るさの向き：右下を暗く、左上を明るくする
  for (const p of parts) {
    const m = mask(p.d);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        if (!at(m, x, y)) continue;
        all[y * N + x] = 1;
        let col = rgb(typeof p.c === 'function' ? p.c(x, y) : p.c);
        if (!p.flat) {
          if (!at(m, x + 1, y + 1)) col = mix(col, [58, 20, 72], 0.42);
          else if (!at(m, x + 3, y + 2)) col = mix(col, [84, 30, 100], 0.2);
          else if (!at(m, x - 1, y - 1)) col = mix(col, [255, 250, 220], 0.55);
          else if (!at(m, x - 2, y - 2)) col = mix(col, [255, 250, 220], 0.2);
        }
        px(x, y, col);
      }
  }
  // さいごに、外がわをこい色でふちどる
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (
        !at(all, x, y) &&
        (at(all, x + 1, y) || at(all, x - 1, y) || at(all, x, y + 1) || at(all, x, y - 1))
      )
        px(x, y, [44, 22, 48]);
  return c;
}

// 靴下は、かかとの曲がりに沿って模様が流れる
const along = (x, y) => {
  const cx = 24,
    cy = 23,
    R = 9;
  if (y <= cy) return y;
  if (x >= cx) return cy + R * 1.57 + x - cx;
  return cy + R * Math.atan2(y - cy, cx - x);
};
// 模様：plain 無地／stripe しましま／dot 水玉／check チェック／star 星
// (色1, 色2) を渡すと、「この場所 (x, y) は何色か」を答える関数になる
const pat = {
  plain: (a) => () => a,
  stripe:
    (a, b, w = 4) =>
    (x, y) =>
      Math.floor(along(x, y) / w) % 2 ? b : a,
  dot: (a, b) => (x, y) => {
    const r = Math.floor(y / 6),
      u = (x + (r % 2) * 4) % 8,
      v = y % 6;
    return u > 1 && u < 5 && v > 1 && v < 5 ? b : a;
  },
  check: (a, b) => (x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? a : b),
  star: (a, b) => (x, y) => {
    const r = Math.floor(y / 9),
      u = ((x + (r % 2) * 5) % 10) - 4,
      v = (y % 9) - 4;
    return Math.abs(u) + Math.abs(v) < 2 || (Math.abs(u) + Math.abs(v) === 2 && u * v === 0) ? b : a;
  },
};

// 品物の形。d は「線をどう引くか」を書いた文字（SVG の path と同じ書き方）、c は色
const SHAPES = {
  sock: (f, a, b) => [
    { d: 'M8 8L24 8L24 21C24 25 28 25 31 26C36 28 37 32 35 36Q34 38 30 38L15 38C10 38 8 34 8 29Z', c: f },
    { d: 'M30 25.5C36 28 37 32 35 36Q34 38 30 38L28 38C31 34 32 30 30 25.5Z', c: a },
    { d: 'M7 3Q16 1 25 3L25 10Q16 12 7 10Z', c: (x) => (x % 3 ? a : b) },
  ],
  mitten: (f, a, b) => [
    { d: 'M26 19C29 13 35 12 36.5 16C37.5 20 33 26 26 29Z', c: a },
    { d: 'M7 29L7 15C7 6 12 2 18 2C25 2 29 7 29 15L29 29Z', c: f },
    { d: 'M6 28Q18 26 31 28L31 37Q18 39 6 37Z', c: (x) => (x % 3 ? b : a) },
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
// 品物の種類と、画面に出す名前
export const KINDS = {
  sock: 'くつした',
  mitten: 'てぶくろ',
  rainboot: 'ながぐつ',
  sneaker: 'スニーカー',
  slipper: 'スリッパ',
};

// よく使う色
const RED = '#f0263c',
  WHT = '#fffaf0',
  YEL = '#ffcf1a',
  BLU = '#1f7bf0';
// 登場人物の名前と、ふきだしに出す名前の色
export const CAST = {
  shima: { name: 'シマ', color: '#d3182e' },
  aibo: { name: 'シマ', color: '#c06a00' },
  picha: { name: 'ピチャ', color: '#a86a00' },
  pocha: { name: 'ポチャ', color: '#a86a00' },
  mito: { name: 'ミト', color: '#1257b8' },
  ton: { name: 'トン', color: '#1257b8' },
  kakeru: { name: 'カケル', color: '#c04a00' },
  hashiru: { name: 'ハシル', color: '#c04a00' },
  moko: { name: 'モコ', color: '#6b2fb3' },
  fuka: { name: 'フカ', color: '#6b2fb3' },
  fuwa: { name: 'フワ', color: '#c0246c' },
  powa: { name: 'ポワ', color: '#c0246c' },
  goro: { name: 'ゴロウ', color: '#8a4a14' },
  chuta: { name: 'チュウタ', color: '#3a55b0' },
  oyabun: { name: 'おやぶん', color: '#6a35ad' },
  wanda: { name: 'ワンダ', color: '#a85a00' },
  nyan: { name: 'ニャンゴロー', color: '#b8351f' },
  count: { name: 'はくしゃく', color: '#7a1fc0' },
};

// 一度作った絵をしまっておく場所（同じ絵を何度も描かないため）
const memo = new Map();
// キャラクターの絵。mood は idle ふつう／back うしろ／happy うれしい／sad かなしい／blink まばたき
export const sprite = (id, mood = 'idle') => memo.get(id + mood);
// 品物の色の組み合わせ8つ × 模様5つ ＝ 40通りの柄
const COLORS = [
  [RED, WHT],
  [BLU, WHT],
  [YEL, '#ff5a1f'],
  ['#19b36b', '#fff3a8'],
  ['#ff6fae', WHT],
  ['#8a4be0', '#ffd84a'],
  ['#ff8a1f', '#1f4fd0'],
  ['#17b5c9', WHT],
];
const PATS = ['plain', 'stripe', 'dot', 'check', 'star'];
// 品物の絵。kind は種類、i は柄の番号（0〜39）
export function item(kind, i) {
  const k = kind + i;
  if (!memo.has(k)) {
    const [a, b] = COLORS[i % 8],
      f = pat[PATS[((i % 8) * 3 + (i >> 3)) % 5]](a, b);
    memo.set(k, paint(SHAPES[kind](f, a, b)));
  }
  return memo.get(k);
}
// 2つの品の見た目が、何ドット違うか（見分けられるかの判定用）
const diffs = new Map(),
  dots = new Map(),
  dotsOf = (k, i) => {
    if (!dots.has(k + i)) dots.set(k + i, item(k, i).getContext('2d').getImageData(0, 0, N, N).data);
    return dots.get(k + i);
  };
export function lookDiff(k1, i1, k2, i2) {
  const key = [k1 + i1, k2 + i2].sort().join();
  if (diffs.has(key)) return diffs.get(key);
  const a = dotsOf(k1, i1),
    b = dotsOf(k2, i2);
  let n = 0;
  for (let p = 0; p < a.length; p += 4)
    if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 60) n++;
  diffs.set(key, n);
  return n;
}
// 敵の手の絵。fur は毛の色、pad は肉球の色
export const paw = (fur, pad = '#ff9db5') =>
  paint([
    { d: 'M12 2L28 2L28 20L12 20Z', c: fur },
    { d: O(20, 25, 14, 11), c: fur },
    { d: O(20, 27, 6, 4.5), c: pad },
    { d: O(10, 34, 3.4), c: pad },
    { d: O(20, 36, 3.2), c: pad },
    { d: O(30, 34, 3.4), c: pad },
  ]);
// 落ち葉の山（くすんだ色で、品物より目立たせない）
export function leaves(n) {
  const k = 'leaves' + n;
  if (memo.has(k)) return memo.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: 48, height: 32 }),
    g = c.getContext('2d');
  let r = 11 + n * 97;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const inside = (x, y) =>
    y > 31 - 27 * Math.sqrt(Math.max(0, 1 - ((x - 24) / 23.5) ** 2)) + Math.sin(x * 1.3 + n) * 1.6;
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 48; x++)
      if (inside(x, y)) {
        g.fillStyle = '#5a3a35';
        g.fillRect(x, y, 1, 1);
      }
  for (let i = 0; i < 190; i++) {
    const x = (rnd() * 46) | 0,
      y = (rnd() * 31) | 0;
    if (!inside(x, y) || !inside(x + 3, y)) continue;
    const cs = ['#a8663f', '#bd8748', '#8f4f3c', '#b39a5e', '#7a5a42'],
      a = cs[(rnd() * 5) | 0];
    g.fillStyle = a;
    g.fillRect(x, y, 4, 2);
    g.fillRect(x + 1, y - 1, 2, 4);
    g.fillStyle = '#ffffff2b';
    g.fillRect(x + 1, y - 1, 2, 1);
    g.fillStyle = '#3b243055';
    g.fillRect(x, y + 2, 3, 1);
  }
  memo.set(k, c);
  return c;
}
// カゴの絵
export function basket() {
  const c = Object.assign(document.createElement('canvas'), { width: 56, height: 30 }),
    g = c.getContext('2d');
  for (let y = 0; y < 30; y++) {
    const in_ = y < 6 ? 0 : ((y - 6) * 0.28) | 0;
    for (let x = in_; x < 56 - in_; x++) {
      const w = (Math.floor(x / 4) + Math.floor(y / 3)) % 2,
        e = x < in_ + 1 || x > 54 - in_ || y > 28 || !y;
      g.fillStyle = e
        ? '#4a2c2a'
        : y < 6
          ? x % 6 < 3
            ? '#e2b077'
            : '#c48a55'
          : y < 8
            ? '#6d4534'
            : w
              ? '#d09a62'
              : y % 3
                ? '#a87047'
                : '#8a5a3c';
      g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}
// 画像ファイルがある人
// 片割れは同じ絵を使うので、TWIN で「だれと同じ絵か」を決めている
const DRAWN = [
  'shima',
  'aibo',
  'picha',
  'mito',
  'kakeru',
  'moko',
  'fuwa',
  'goro',
  'chuta',
  'oyabun',
  'wanda',
  'nyan',
  'count',
];
const TWIN = { picha: 'pocha', mito: 'ton', kakeru: 'hashiru', moko: 'fuka', fuwa: 'powa' };
const POSES = ['idle', 'back', 'happy', 'sad', 'blink'];
// 画像を読みこみ、横に5つならんだ表情を1つずつに切り分けて memo にしまう
export async function loadArt() {
  await Promise.all(
    DRAWN.map(async (id) => {
      const image = new Image();
      image.src = `img/character/${id}.png`;
      await image.decode();
      const size = image.height;
      POSES.forEach((pose, i) => {
        const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
        c.getContext('2d').drawImage(image, -i * size, 0);
        memo.set(id + pose, c);
        if (TWIN[id]) memo.set(TWIN[id] + pose, c);
      });
    }),
  );
}
// 画面表示用に、ドットのまま写したキャンバスを作る
export function portrait(id, mood = 'idle') {
  const s = sprite(id, mood),
    c = Object.assign(document.createElement('canvas'), { width: s.width, height: s.height });
  c.getContext('2d').drawImage(s, 0, 0);
  return c;
}
// 会話用：頭から口元までを切り出した顔絵。[左, 上, 一辺] は絵の大きさに対する割合
const CROP = {
  mito: [0.12, 0.04, 0.62],
  ton: [0.12, 0.04, 0.62],
  kakeru: [0.08, 0.26, 0.74],
  hashiru: [0.08, 0.26, 0.74],
  fuwa: [0.22, 0.3, 0.68],
  powa: [0.22, 0.3, 0.68],
  nyan: [0.2, 0, 0.62],
  count: [0.2, 0.04, 0.6],
  wanda: [0.2, 0.02, 0.66],
  chuta: [0.24, 0.1, 0.66],
  oyabun: [0.2, 0, 0.6],
};
export function bust(id, mood = 'idle') {
  const s = sprite(id, mood),
    [x, y, k] = CROP[id] || [0.12, 0.03, 0.62],
    n = Math.round(s.width * k),
    c = Object.assign(document.createElement('canvas'), { width: n, height: n });
  c.getContext('2d').drawImage(s, -Math.round(s.width * x), -Math.round(s.height * y));
  return c;
}
