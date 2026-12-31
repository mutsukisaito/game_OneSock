// ステージ3「ゆうやけの しょうてんがい」：商店街の屋根の上の3D背景
import * as T from 'three';
import { item } from '../art/sprites.js';

// 使っている道具（box 箱、cyl 円柱、panel 絵の板、halo 光、lamp 明かり など）の説明は tools.js にある
// 数字はたいてい、大きさのあとに 場所 (x 左右, y 高さ, z 奥行き)
export function buildRoof(k) {
  const {
    scene,
    solids,
    tickers,
    mat,
    plain,
    put,
    box,
    cyl,
    panel,
    halo,
    lamp,
    text,
    canvas,
    tex,
    rnd,
    low,
    glowTex,
  } = k;
  scene.background = new T.Color('#5a4660');
  scene.fog = new T.Fog('#7a5a68', 26, 62);
  scene.add(new T.HemisphereLight('#e0b4b4', '#4c4560', 1.5));
  k.sun.color.set('#ffb98a');
  k.sun.intensity = 2.1;
  const iron = plain('#4a4f5c'),
    rust = plain('#7d5a50'),
    wood = mat('wood');

  // 足もとの屋根：建物ごとに、かわらの色がちがう
  for (const [a, b, m] of [
    [-14, 10.4, 'tile'],
    [10.4, 31.2, 'tile2'],
    [31.2, 45.6, 'slab'],
    [45.6, 70, 'tile'],
  ]) {
    const w = b - a,
      t = mat(m).map.clone();
    t.needsUpdate = true;
    t.repeat.set(w / 4, 13.4 / 4);
    const g = put(
      new T.Mesh(new T.PlaneGeometry(w, 13.4), new T.MeshStandardMaterial({ map: t, roughness: 0.9 })),
      (a + b) / 2,
      0,
      0.5,
      0,
    );
    g.rotation.x = -Math.PI / 2;
    box(w - 0.1, 0.5, 0.5, plain(m === 'slab' ? '#74727c' : '#5d5a6a'), (a + b) / 2, 0, -5.9);
    box(w, 7, 0.4, plain('#4d4656'), (a + b) / 2, -7.05, 7.2);
    box(w - 0.1, 0.28, 0.5, plain('#6a6675'), (a + b) / 2, 0, 7);
  }
  for (const x of [10.4, 31.2, 45.6]) {
    box(0.36, 0.1, 12.6, plain('#6f6470'), x, 0, 0.6);
  }

  // 屋根のむこう：谷になった通りと、お店の正面
  const road = put(new T.Mesh(new T.PlaneGeometry(110, 14), plain('#4b4452')), 28, -6.5, -12, 0);
  road.rotation.x = -Math.PI / 2;
  const shop = (x, w, h, c, sign, sc) => {
    const W = (w * 10) | 0,
      H = ((h + 6.5) * 10) | 0;
    const f = canvas(W, H, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < (W * H) / 26; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(20,14,30,.12)' : 'rgba(255,230,210,.07)';
        g.fillRect((rnd() * W) | 0, (rnd() * H) | 0, 2, 1);
      }
      g.fillStyle = 'rgba(20,14,30,.35)';
      g.fillRect(0, 0, W, 3);
      for (let y = 12; y < H - 14; y += 24)
        for (let x = 7; x < W - 14; x += 20) {
          g.fillStyle = '#3a3442';
          g.fillRect(x - 1, y - 1, 14, 16);
          g.fillStyle = rnd() < 0.55 ? ['#e6ad6e', '#d99a68', '#edc48a'][(rnd() * 3) | 0] : '#6a6478';
          g.fillRect(x, y, 12, 14);
          g.fillStyle = '#3a3442';
          g.fillRect(x + 5, y, 2, 14);
        }
    });
    const p = panel(w, h + 6.5, f, x, (h - 6.5) / 2, -13.5 - rnd(), 0.45);
    p.castShadow = false;
    box(w + 0.3, 0.4, 1, plain('#544c5c'), x, h, -13.9, 0).castShadow = false;
    if (sign)
      panel(
        Math.min(w - 1, sign.length * 1.25 + 0.8),
        1.35,
        text(sign, sign.length * 15 + 12, 20, 13, '#fff0d0', sc, '#caa58c'),
        x,
        Math.min(h - 1.2, 3.6),
        -12.9,
        0.75,
      );
  };
  const cs = ['#7d646c', '#6b6478', '#86706a', '#736a76', '#80655f'];
  [
    [-10, 8, 5],
    [-1.6, 8, 7.4, 'ほんや', '#4f6257'],
    [6.6, 7.6, 5.4, 'やおや', '#7a5a3e'],
    [14.6, 7.6, 8, 'おふろや', '#4a5f78'],
    [22.6, 7.6, 5.8, 'パンや', '#8a5a40'],
    [30.4, 7.4, 7.6, 'くすり', '#5a7068'],
    [38.2, 7.6, 5.2, 'はなや', '#80505e'],
    [45.8, 7, 7, 'おもちゃ', '#5d5684'],
  ].forEach(([x, w, h, s, c], i) => shop(x, w, h, cs[i % 5], s, c));
  for (let i = 0; i < 9; i++) halo('#ffb070', 5, -8 + i * 7, -3.4, -10.5, 0.28);
  for (const x of [2, 20, 38]) lamp('#ffb070', 26, 14, x, -1, -8);

  // 階段の小屋（入口）と、はしご
  box(4, 4, 3, mat('plaster'), -5.4, 0, -4.2, 1);
  box(4.5, 0.3, 3.5, plain('#5a5464'), -5.4, 4, -4.2);
  panel(
    1.7,
    2.7,
    canvas(26, 40, (g) => {
      g.fillStyle = '#4c4450';
      g.fillRect(0, 0, 26, 40);
      g.fillStyle = '#e0a468';
      g.fillRect(4, 4, 18, 14);
      g.fillStyle = '#c9a070';
      g.fillRect(19, 22, 3, 3);
    }),
    -5.2,
    1.35,
    -2.68,
    0.4,
  );
  panel(3.6, 0.85, text('しょうてんがい', 88, 20, 11, '#fff0c8', '#8a4f52', '#d1a080'), -1, 2.4, -5.5, 0.45);
  for (const x of [-2.5, 0.5]) box(0.14, 2.2, 0.14, iron, x, 0, -5.56);

  // 風見鶏
  box(2.2, 1.5, 1.6, mat('brick'), 8.6, 0, -4.8, 1);
  for (const s of [-1, 1]) {
    const r = box(1.6, 0.14, 2, rust, 8.6 + s * 0.55, 1.75, -4.8);
    r.rotation.z = -s * 0.62;
  }
  cyl(0.05, 0.05, 1.5, iron, 8.6, 2.2, -4.8);
  const cock = panel(
    1.5,
    1.2,
    canvas(30, 24, (g) => {
      g.fillStyle = '#c98a5a';
      for (const [x, y, w, h] of [
        [4, 4, 6, 12],
        [8, 9, 13, 8],
        [1, 6, 4, 3],
        [19, 3, 7, 10],
        [12, 17, 4, 5],
      ])
        g.fillRect(x, y, w, h);
      g.fillStyle = '#b0605a';
      g.fillRect(5, 1, 5, 4);
      g.fillRect(4, 9, 2, 3);
      g.fillStyle = '#3a2c38';
      g.fillRect(6, 6, 2, 2);
    }),
    8.6,
    4.1,
    -4.8,
    0.2,
    { alpha: 1, cast: 1 },
  );
  tickers.push((t) => {
    cock.rotation.y = Math.sin(t * 0.5) * 0.8 + Math.sin(t * 1.7) * 0.15;
  });

  // 給水タンクとアンテナ、室外機
  const tank = (x, z) => {
    for (const [a, b] of [
      [-0.8, -0.6],
      [0.8, -0.6],
      [-0.8, 0.6],
      [0.8, 0.6],
    ])
      box(0.14, 1.5, 0.14, iron, x + a, 0, z + b);
    cyl(1.2, 1.2, 2, wood, x, 1.5, z, 0, 14);
    cyl(0.1, 1.35, 0.8, rust, x, 3.5, z, 0, 14);
    solids.push([x - 1.6, x + 1.6, z - 1.4, z + 1.2]);
  };
  tank(12.6, -4.6);
  tank(44, -4.6);
  const antenna = (x, z) => {
    cyl(0.05, 0.06, 4.4, iron, x, 0, z);
    for (const [y, w] of [
      [4.2, 1.6],
      [3.8, 1.2],
      [3.4, 0.9],
    ])
      box(w, 0.05, 0.05, iron, x, y, z);
  };
  antenna(5.2, -5.4);
  antenna(27.2, -5.4);
  antenna(36.8, -5.4);
  for (const [x, z] of [
    [30, -4.9],
    [42, 6.2],
  ]) {
    box(1.6, 1.2, 0.9, plain('#8a8790'), x, 0, z, z < 0);
    cyl(0.42, 0.42, 0.04, iron, x, 0.6, z + 0.46).rotation.x = Math.PI / 2;
  }

  // ほしてある ふとん（フワの ひるね場所）
  for (const x of [15.2, 18.6]) box(0.12, 1.7, 0.12, iron, x, 0, -3.4);
  box(3.6, 0.1, 0.1, iron, 16.9, 1.65, -3.4);
  panel(
    2.9,
    1.7,
    canvas(44, 26, (g) => {
      for (let y = 0; y < 26; y++)
        for (let x = 0; x < 44; x++) {
          g.fillStyle = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 ? '#a88f90' : '#c2aca4';
          g.fillRect(x, y, 1, 1);
        }
    }),
    16.9,
    0.95,
    -3.32,
    0.1,
    { cast: 1 },
  );
  const mat_ = box(3.2, 0.34, 2, plain('#b89c94'), 17, 0, -1.4);
  mat_.receiveShadow = true;
  box(3.2, 0.1, 0.9, plain('#9a7c86'), 17, 0.32, -1);

  // パンやの えんとつと けむり（ハシルは、このかげで待っている）
  box(2, 4, 1.7, mat('brick'), 21.6, 0, -4.3, 1);
  box(2.3, 0.4, 2, plain('#6a5a5c'), 21.6, 4, -4.3);
  cyl(0.5, 0.55, 0.7, rust, 21.6, 4.4, -4.3);
  panel(1.5, 1, text('パン', 32, 20, 14, '#fff0d0', '#8a5a40', '#d8ac80'), 21.6, 2.6, -3.42, 0.4);
  lamp('#ffb070', 16, 8, 22.4, 2.4, -2.4);
  for (let i = 0; i < 7; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: glowTex, color: '#cdb8b4', transparent: true, depthWrite: false }),
    );
    scene.add(s);
    tickers.push((t) => {
      const q = (t * 0.12 + i / 7) % 1;
      s.position.set(21.6 + q * 1.8 + Math.sin(t + i) * 0.2, 5.2 + q * 4.4, -4.3);
      s.scale.setScalar(1 + q * 2.6);
      s.material.opacity = 0.34 * Math.sin(q * Math.PI);
    });
  }

  // せんたくもの
  const cloth = (c, d) =>
    canvas(28, 30, (g) => {
      g.fillStyle = c;
      g.fillRect(4, 0, 20, 28);
      g.fillStyle = d;
      g.fillRect(4, 4, 20, 3);
      g.fillRect(4, 20, 20, 3);
    });
  for (const x of [32.6, 38.4]) cyl(0.07, 0.09, 3.8, iron, x, 0, -5);
  box(5.8, 0.04, 0.04, plain('#b9b3a8'), 35.5, 3.6, -5);
  for (let i = 0; i < 3; i++) {
    const p = panel(
      1.4,
      1.7,
      cloth(['#9a8f9c', '#a8918a', '#8b97a0'][i], ['#776c80', '#806a6a', '#68757f'][i]),
      34 + i * 1.6,
      3.6,
      -5,
      0,
      { alpha: 1, cast: 1 },
    );
    p.geometry.translate(0, -0.85, 0);
    tickers.push((t) => {
      p.rotation.x = Math.sin(t * 1.4 + i) * 0.16;
    });
  }
  // 天窓：下のお店の明かり
  const sky2 = box(3, 0.5, 2, iron, 35.2, 0, 4.9);
  sky2.castShadow = false;
  box(2.7, 0.06, 1.7, plain('#ffd49a', { emissive: '#ffb870', emissiveIntensity: 0.9 }), 35.2, 0.5, 4.9);
  halo('#ffb870', 5, 35.2, 1, 4.9, 0.3);

  // 望遠鏡
  for (const a of [0, 2.1, 4.2]) {
    const l = cyl(0.05, 0.05, 1.9, wood, 40.4 + Math.cos(a) * 0.4, 0, -4.7 + Math.sin(a) * 0.4);
    l.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * -0.22);
  }
  const tube = cyl(0.2, 0.3, 1.9, plain('#8a6a4a'), 40.4, 1.4, -4.9);
  tube.rotation.x = -1.15;

  // ニャンゴローの屋根：つるした片方たちと、ちょうちん
  for (const x of [47.4, 56]) box(0.2, 5.4, 0.2, wood, x, 0, -4.9);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = 48 + i * 0.95,
      y = 5 - Math.sin((i / (n - 1)) * Math.PI) * 0.7,
      c = ['#ffb36a', '#e8887a', '#f0cc88'][i % 3];
    const b = put(
      new T.Mesh(
        new T.SphereGeometry(0.2, 8, 6),
        new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 }),
      ),
      x,
      y,
      -4.8,
      0,
    );
    const h = halo(c, 1.3, x, y, -4.7, 0.4);
    tickers.push((t) => {
      h.material.opacity = 0.32 + 0.14 * Math.sin(t * 2 + i);
    });
  }
  box(8.6, 0.05, 0.05, plain('#b9b3a8'), 51.7, 3.5, -4.6);
  [
    ['sock', 9],
    ['rainboot', 4],
    ['mitten', 6],
    ['sneaker', 17],
    ['sock', 22],
    ['slipper', 3],
    ['mitten', 12],
  ].forEach(([kd, i], j) => {
    const p = panel(1.15, 1.15, item(kd, i), 48.3 + j * 1.15, 3.5, -4.5, 0.3, { alpha: 1, cast: 1 });
    p.geometry.translate(0, -0.6, 0);
    tickers.push((t) => {
      p.rotation.z = Math.sin(t * 1.2 + j) * 0.09;
    });
  });
  cyl(1.3, 1.4, 0.5, plain('#7a5474'), 53.6, 0, -2.6, 0, 16);
  cyl(1, 1.2, 0.16, plain('#a07a8e'), 53.6, 0.5, -2.6, 0, 16);
  lamp('#ffb070', 34, 12, 51.4, 3.4, -2.2);

  // 屋根のはし：丘へつづく道と、遠くの洋館
  for (let x = 58; x < 69; x += 1.6) box(0.12, 1.1, 0.12, iron, x, 0, -5.5);
  box(11, 0.1, 0.1, iron, 63, 1.05, -5.5);
  const hill = put(new T.Mesh(new T.PlaneGeometry(60, 9), plain('#5f5560')), 76, -2.4, -13, 0);
  hill.rotation.x = -1.35;
  const way = put(new T.Mesh(new T.PlaneGeometry(60, 1.8), plain('#8a7670')), 76, -1.5, -10.4, 0);
  way.rotation.x = -1.35;
  const manor = canvas(90, 70, (g) => {
    g.fillStyle = '#4a3c58';
    g.beginPath();
    g.moveTo(0, 70);
    g.quadraticCurveTo(45, 34, 90, 70);
    g.fill();
    for (const [x, y, w, h] of [
      [28, 26, 34, 28],
      [22, 18, 10, 36],
      [58, 14, 10, 40],
      [42, 16, 8, 12],
    ])
      g.fillRect(x, y, w, h);
    for (const [x, y, w] of [
      [20, 18, 14],
      [56, 14, 14],
      [40, 16, 12],
    ]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w / 2, y - 12);
      g.lineTo(x + w, y);
      g.fill();
    }
    g.fillStyle = '#e8b06a';
    for (const [x, y] of [
      [26, 26],
      [61, 22],
      [34, 34],
      [42, 34],
      [50, 34],
      [45, 20],
    ])
      g.fillRect(x, y, 3, 5);
  });
  const mt = new T.Mesh(
    new T.PlaneGeometry(9, 7),
    new T.MeshBasicMaterial({ map: tex(manor), alphaTest: 0.5, fog: false }),
  );
  mt.position.set(66, 2.5, -20);
  scene.add(mt);

  // 伯爵の馬車（物語で走り出す）。荷台に、シマの相棒が乗る
  const cart = new T.Group(),
    dk = plain('#54406a'),
    gold = plain('#c9a060');
  const add = (g, m, x, y, z) => {
    const q = new T.Mesh(g, m);
    q.position.set(x, y, z);
    q.castShadow = true;
    cart.add(q);
    return q;
  };
  add(new T.BoxGeometry(2.6, 1.9, 1.5), dk, 2.2, 1.7, 0);
  add(new T.BoxGeometry(2.9, 0.2, 1.8), gold, 2.2, 2.75, 0);
  add(
    new T.BoxGeometry(1, 0.8, 0.1),
    plain('#ffce8a', { emissive: '#ffb060', emissiveIntensity: 1.2 }),
    2.2,
    1.9,
    0.76,
  );
  add(new T.BoxGeometry(3, 0.25, 1.5), dk, -0.7, 0.85, 0);
  add(new T.BoxGeometry(0.12, 0.8, 1.5), gold, -2.2, 1.2, 0);
  const wheels = [-1.6, 0.6, 2.9].map((x) => {
    const w = add(new T.TorusGeometry(0.55, 0.1, 6, 16), gold, x, 0.55, 0.85);
    for (const r of [0, 1.05, 2.1]) {
      const s = new T.Mesh(new T.BoxGeometry(1.05, 0.07, 0.07), gold);
      s.rotation.z = r;
      w.add(s);
    }
    return w;
  });
  const lt = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffc27a',
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.8,
    }),
  );
  lt.position.set(3.7, 2.1, 0.4);
  lt.scale.setScalar(1.6);
  cart.add(lt);
  cart.visible = false;
  scene.add(cart);

  // 遠景：夕やけ
  const sky = new T.Mesh(
    new T.PlaneGeometry(200, 60),
    new T.MeshBasicMaterial({
      fog: false,
      map: tex(
        canvas(1000, 300, (g, w, h) => {
          const c = ['#4c4470', '#6d5080', '#a0607c', '#cf7d74', '#e59f76', '#efc08a'];
          for (let y = 0; y < h; y++) {
            const q = (y / h) * 5,
              i = Math.min(4, q | 0),
              f = q - i;
            for (let x = 0; x < w; x++) {
              g.fillStyle = c[f > (((x + y * 2) % 4) + 0.5) / 4 ? i + 1 : i];
              g.fillRect(x, y, 1, 1);
            }
          }
          g.fillStyle = 'rgba(255,214,180,.3)';
          for (let i = 0; i < 22; i++) {
            const y = (95 + rnd() * 130) | 0,
              x = (rnd() * w) | 0,
              l = (40 + rnd() * 110) | 0;
            g.fillRect(x, y, l, 4);
            g.fillRect(x + 14, y + 4, (l * 0.6) | 0, 3);
          }
        }),
      ),
    }),
  );
  sky.position.set(28, 12, -34);
  scene.add(sky);
  halo('#ffdca0', 30, 66, 5, -31, 0.75);
  halo('#fff0c8', 9, 66, 5, -30.5, 0.9);
  for (let i = 0; i < 18; i++) {
    const w = 5 + rnd() * 4,
      h = (10 + rnd() * 7) * (i > 14 ? 0.8 - (i - 14) * 0.11 : 1),
      c = canvas((w * 5) | 0, (h * 5) | 0, (g, W, H) => {
        g.fillStyle = ['#66496c', '#5a4468', '#74506c'][i % 3];
        g.fillRect(0, 0, W, H);
        g.fillRect(W * 0.3, 0, W * 0.2, H);
        for (let y = 5; y < H - 4; y += 7)
          for (let x = 3; x < W - 4; x += 6)
            if (rnd() < 0.3) {
              g.fillStyle = '#d99a72';
              g.fillRect(x, y, 3, 3);
            }
      });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(c), fog: false }));
    m.position.set(-28 + i * 4.8 + rnd() * 2, h / 2 - 4.5, -21 - (i % 3) * 2);
    scene.add(m);
  }

  // 手前のぼけ
  for (const [x, w, h] of [
    [-6, 1.6, 1.1],
    [9, 1.2, 0.8],
    [24.6, 1.8, 0.9],
    [49.6, 1.5, 0.9],
    [60, 1.4, 1],
  ])
    box(w, h, 1, x % 2 ? mat('card') : wood, x, 0, 6.4);
  // カラス
  for (let i = 0; i < (low ? 3 : 5); i++) {
    const b = new T.Mesh(
      new T.PlaneGeometry(0.7, 0.3),
      new T.MeshBasicMaterial({
        fog: false,
        transparent: true,
        alphaTest: 0.4,
        map: tex(
          canvas(14, 6, (g) => {
            g.fillStyle = '#4a3450';
            g.fillRect(0, 1, 5, 2);
            g.fillRect(9, 1, 5, 2);
            g.fillRect(5, 2, 4, 3);
          }),
        ),
      }),
    );
    scene.add(b);
    tickers.push((t, fx) => {
      b.position.set(fx - 20 + ((t * 1.1 + i * 9.5) % 44), 9 + i * 0.7 + Math.sin(t + i), -17);
      b.scale.y = Math.abs(Math.sin(t * 5 + i * 2)) + 0.35;
    });
  }
  return {
    cart,
    roll: (d) =>
      wheels.forEach((w) => {
        w.rotation.z -= d / 0.55;
      }),
  };
}
