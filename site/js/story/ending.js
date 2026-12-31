// エンディング：みんなの その後を、1枚ずつの絵で見せる（タップで次へ）
import { sprite, item } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { $ } from '../common/page.js';
// 絵の大きさ（横240 × たて160 ドット）
const W = 240,
  H = 160;
// 毎回同じ順番で出る「でたらめな数」。絵が、いつも同じになる
let seed = 3;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// 絵を描く道具。g は「この紙に描く」という意味
// sky … 上の色 a から下の色 b への空と、floor 色の地面
const sky = (g, a, b, floor, y = 118) => {
  const cs = [a, b];
  for (let j = 0; j < y; j++)
    for (let i = 0; i < W; i++) {
      g.fillStyle = cs[j / y > ((((i + j * 2) % 4) + 0.5) / 4) * 0.7 + 0.15 ? 1 : 0];
      g.fillRect(i, j, 1, 1);
    }
  g.fillStyle = floor;
  g.fillRect(0, y, W, H - y);
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.fillRect(0, y, W, 2);
};
// キャラクター id を、足もとが (x, y) になるように置く（flip で左右を反対に、s は大きさ）
const put = (g, id, x, y, m = 'happy', flip, s = 1) => {
  const c = sprite(id, m),
    n = Math.round(80 * s * (c.width > 80 ? 1.15 : 1));
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.fillStyle = 'rgba(30,20,40,.25)';
  g.beginPath();
  g.ellipse(0, -2, n * 0.34, 4, 0, 0, 7);
  g.fill();
  g.drawImage(c, -n / 2, -n * 0.95, n, n);
  g.restore();
};
// 品物を置く（k 種類、i 柄の番号、n 大きさ）
const thing = (g, k, i, x, y, n = 30, flip) => {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(item(k, i), -n / 2, -n / 2, n, n);
  g.restore();
};
// 文字 t の書かれた、かんばん
const sign = (g, t, x, y, w) => {
  g.fillStyle = '#6a4c40';
  g.fillRect(x - w / 2 - 2, y - 11, w + 4, 22);
  g.fillStyle = '#f2dfba';
  g.fillRect(x - w / 2, y - 9, w, 18);
  g.fillStyle = '#4a3340';
  g.font = '12px DotGothic16, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, x, y + 1);
};
// 少年は、手と足だけを見せる
const SK = ['#f3c7a0', '#d99f7c', '#5a3340'];
// 上からのびる手
const hand = (g, x, y) => {
  const r = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x + a, y + b, w, h);
  };
  r(-13, -90, 28, 62, '#3c4a6a');
  r(-11, -90, 24, 60, '#7f96ba');
  for (let j = -86; j < -34; j += 10) r(-11, j, 24, 3, '#94a9c8');
  r(-14, -34, 30, 8, '#3c4a6a');
  r(-12, -33, 26, 6, '#a9bbd4');
  r(-15, -26, 32, 24, SK[2]);
  r(-13, -26, 28, 22, SK[0]);
  for (const [a, h] of [
    [-15, 15],
    [-7, 19],
    [1, 19],
    [9, 15],
  ]) {
    r(a, -6, 9, h, SK[2]);
    r(a + 2, -8, 5, h, SK[0]);
  }
  r(-21, -20, 8, 20, SK[2]);
  r(-19, -19, 6, 17, SK[0]);
  r(11, -24, 4, 18, SK[1]);
};
// 足を1本
const leg = (g, x, top, y, flip) => {
  g.fillStyle = SK[2];
  g.fillRect(x - 13, top, 26, y - top);
  g.fillStyle = SK[0];
  g.fillRect(x - 11, top, 22, y - top);
  g.fillStyle = SK[1];
  g.fillRect(x + (flip ? -11 : 6), top, 5, y - top);
};
// ズボン
const pants = (g, x, h) => {
  g.fillStyle = '#34405c';
  g.fillRect(x - 22, 0, 44, h);
  g.fillStyle = '#6078a0';
  g.fillRect(x - 20, 0, 40, h - 2);
  g.fillStyle = '#7890b4';
  g.fillRect(x - 20, h - 8, 40, 5);
};
// ふたりのシマをはいた、少年の足
const feet = (g, m) => {
  for (const [x, id] of [
    [84, 'shima'],
    [152, 'aibo'],
  ]) {
    leg(g, x - 9, 20, 72);
    pants(g, x - 9, 34);
    put(g, id, x, 142, m);
  }
};

// 1枚ずつの [ことば, 絵の描き方]。この順に見せる
const SLIDES = [
  [
    'あさ。ちいさな てが、ひきだしを あけた。',
    (g) => {
      sky(g, '#c2ccd2', '#d8d2c4', '#a88668', 104);
      g.fillStyle = '#7e5f48';
      g.fillRect(24, 104, 192, 56);
      g.fillStyle = '#5e4436';
      g.fillRect(32, 100, 176, 26);
      put(g, 'shima', 96, 140, 'happy');
      put(g, 'aibo', 150, 140, 'happy', 1);
      g.fillStyle = '#a88668';
      g.fillRect(24, 124, 192, 36);
      g.fillStyle = '#c4a283';
      g.fillRect(24, 124, 192, 3);
      g.fillStyle = '#e6cc92';
      g.fillRect(70, 140, 24, 5);
      g.fillRect(146, 140, 24, 5);
      hand(g, 122, 62);
    },
  ],
  [
    '「あった！ ふたつとも、ちゃんと ある！」',
    (g) => {
      sky(g, '#c2ccd2', '#e4dccb', '#b39378', 122);
      feet(g, 'back');
    },
  ],
  [
    'ピチャと ポチャは、あめの ひが まちどおしい。',
    (g) => {
      sky(g, '#7f93ac', '#a3b4c2', '#6f7f8c');
      g.fillStyle = '#c8d8e4';
      for (let i = 0; i < 60; i++) g.fillRect((rnd() * W) | 0, (rnd() * 130) | 0, 1, 5);
      g.fillStyle = '#93b4cc';
      g.beginPath();
      g.ellipse(120, 142, 84, 11, 0, 0, 7);
      g.fill();
      put(g, 'picha', 84, 140);
      put(g, 'pocha', 156, 134, 'happy', 1);
    },
  ],
  [
    'ミトと トンは、ことしも ゆきだるまを つくる。',
    (g) => {
      sky(g, '#8a9cba', '#c3cede', '#e4eaf0');
      g.fillStyle = '#fff';
      for (let i = 0; i < 60; i++) g.fillRect((rnd() * W) | 0, (rnd() * 120) | 0, 2, 2);
      g.fillStyle = '#b4c0d0';
      g.beginPath();
      g.arc(120, 114, 26, 0, 7);
      g.arc(120, 76, 18, 0, 7);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(118, 113, 25, 0, 7);
      g.arc(118, 75, 17, 0, 7);
      g.fill();
      g.fillStyle = '#3a3044';
      g.fillRect(111, 70, 3, 4);
      g.fillRect(123, 70, 3, 4);
      g.fillStyle = '#e08a4a';
      g.fillRect(117, 76, 9, 3);
      put(g, 'mito', 58, 146);
      put(g, 'ton', 184, 146, 'happy', 1);
    },
  ],
  [
    'カケルと ハシルは、はしって、とまって、パンを かぐ。',
    (g) => {
      sky(g, '#c98a7a', '#eebc8c', '#8a6a66');
      g.fillStyle = '#8a5a4c';
      g.fillRect(150, 26, 70, 92);
      g.fillStyle = '#ffd898';
      g.fillRect(160, 62, 50, 34);
      g.fillStyle = '#c98a50';
      for (const [x, y] of [
        [166, 84],
        [182, 84],
        [198, 84],
        [174, 74],
        [190, 74],
      ]) {
        g.beginPath();
        g.ellipse(x, y, 7, 5, 0, 0, 7);
        g.fill();
      }
      sign(g, 'パンや', 185, 44, 50);
      put(g, 'kakeru', 62, 146);
      put(g, 'hashiru', 122, 146);
    },
  ],
  [
    'モコと フカは、まどべの ちいさな あかり。',
    (g) => {
      sky(g, '#2c3560', '#4e5a8c', '#7a5f58', 124);
      g.fillStyle = '#f2f0ff';
      for (let i = 0; i < 40; i++) g.fillRect((rnd() * W) | 0, (rnd() * 90) | 0, 1, 1);
      g.fillStyle = '#a88a76';
      g.fillRect(0, 122, W, 7);
      const r = g.createRadialGradient(120, 104, 4, 120, 104, 84);
      r.addColorStop(0, 'rgba(232,196,255,.75)');
      r.addColorStop(1, 'rgba(232,196,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, W, H);
      put(g, 'moko', 88, 128);
      put(g, 'fuka', 152, 128, 'happy', 1);
    },
  ],
  [
    'フワと ポワは、きょうも ゆっくり、おはよう。',
    (g) => {
      sky(g, '#b9b4c0', '#e8d6c0', '#a88668', 112);
      g.fillStyle = '#7e95b0';
      g.fillRect(0, 74, 90, 48);
      g.fillStyle = '#c4d0dc';
      g.fillRect(0, 74, 90, 9);
      g.fillStyle = '#8a6a54';
      g.fillRect(84, 62, 9, 64);
      put(g, 'fuwa', 128, 146);
      put(g, 'powa', 192, 146, 'happy', 1);
    },
  ],
  [
    'おやぶんと チュウタは「かたっぽ そうだんじょ」を ひらいた。',
    (g) => {
      sky(g, '#5c607c', '#8a8094', '#6a5c60');
      sign(g, 'かたっぽ そうだんじょ', 120, 24, 142);
      g.fillStyle = '#7a5a48';
      g.fillRect(74, 108, 96, 34);
      g.fillStyle = '#96705a';
      g.fillRect(70, 104, 104, 7);
      thing(g, 'mitten', 7, 100, 92);
      thing(g, 'sock', 19, 128, 92);
      thing(g, 'sneaker', 3, 154, 94);
      put(g, 'oyabun', 40, 146);
      put(g, 'chuta', 200, 146, 'happy', 1);
    },
  ],
  [
    'ワンダは、みつけた くつを もちぬしに とどけている。',
    (g) => {
      sky(g, '#c8a07c', '#e4c49a', '#8c7a56');
      g.fillStyle = '#b06a44';
      for (let i = 0; i < 46; i++) g.fillRect((rnd() * W) | 0, (112 + rnd() * 46) | 0, 4, 3);
      put(g, 'wanda', 92, 146);
      thing(g, 'sneaker', 10, 158, 132, 34);
      thing(g, 'sneaker', 10, 192, 132, 34, 1);
    },
  ],
  [
    'ニャンゴローの やねは、せんたくものの とくとうせき。',
    (g) => {
      sky(g, '#7c90b8', '#c0c8d8', '#6c6470');
      g.fillStyle = '#e0dcd0';
      g.fillRect(0, 26, W, 1);
      [
        ['sock', 0],
        ['sock', 0],
        ['mitten', 14],
        ['mitten', 14],
        ['sock', 21],
        ['sock', 21],
      ].forEach(([k, i], j) => thing(g, k, i, 24 + j * 38 + (j % 2) * -6, 43, 32, j % 2));
      put(g, 'nyan', 120, 148);
    },
  ],
  [
    'はくしゃくと ゴロウは、ちがう ふたつの めいコンビ。',
    (g) => {
      sky(g, '#6a5c88', '#b48ca0', '#5c5064');
      g.fillStyle = '#4a3c58';
      g.beginPath();
      g.moveTo(0, 118);
      g.lineTo(60, 80);
      g.lineTo(120, 118);
      g.lineTo(190, 70);
      g.lineTo(240, 118);
      g.fill();
      put(g, 'count', 84, 134);
      put(g, 'goro', 164, 148, 'happy', 1);
      thing(g, 'mitten', 0, 118, 56, 26);
      thing(g, 'rainboot', 10, 138, 56, 26, 1);
      g.fillStyle = '#ff5f86';
      g.fillRect(126, 36, 4, 4);
      g.fillRect(131, 36, 4, 4);
      g.fillRect(127, 40, 7, 3);
      g.fillRect(129, 43, 3, 2);
    },
  ],
  [
    'そして、シマと シマは――',
    (g) => {
      sky(g, '#a8c4e0', '#f0d8b4', '#9c9480', 122);
      g.fillStyle = '#fff4d4';
      g.beginPath();
      g.arc(206, 40, 14, 0, 7);
      g.fill();
      feet(g, 'back');
    },
  ],
  [
    '「いってきます！」',
    (g) => {
      sky(g, '#a8c4e0', '#f0d8b4', '#9c9480', 122);
      g.fillStyle = '#fff4d4';
      g.beginPath();
      g.arc(206, 40, 14, 0, 7);
      g.fill();
      feet(g, 'happy');
    },
  ],
];
// エンディングを始める。1枚ごとに、タップか 6.5秒たつのを待つ
export async function playEnding() {
  const box = $('#ending'),
    c = $('#ending canvas'),
    p = $('#ending p'),
    g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  box.hidden = false;
  for (const [t, draw] of SLIDES) {
    seed = 3;
    g.clearRect(0, 0, W, H);
    draw(g);
    p.textContent = t;
    box.classList.remove('in');
    void box.offsetWidth;
    box.classList.add('in');
    await new Promise((r) => {
      // 出てすぐ（0.7秒以内）のタップは、数えない（読みとばしを防ぐ）
      const at = performance.now(),
        id = setTimeout(go, 6500);
      function go(e) {
        if (e?.type === 'keydown' && !['Enter', ' ', 'ArrowRight'].includes(e.key)) return;
        if (e && performance.now() - at < 700) return;
        clearTimeout(id);
        box.removeEventListener('pointerdown', go);
        removeEventListener('keydown', go);
        if (e) sfx('tap');
        r();
      }
      box.addEventListener('pointerdown', go);
      addEventListener('keydown', go);
    });
  }
  box.classList.remove('in');
  box.hidden = true;
}
