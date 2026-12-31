// ステージ4「はくしゃくの おやしき」：夜の洋館の中の3D背景
import * as T from 'three';
import { item } from '../art/sprites.js';

// 使っている道具（box 箱、cyl 円柱、panel 絵の板、halo 光、lamp 明かり など）の説明は tools.js にある
// 数字はたいてい、大きさのあとに 場所 (x 左右, y 高さ, z 奥行き)
export function buildManor(k) {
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
    beam,
    lamp,
    canvas,
    tex,
    rnd,
    glowTex,
  } = k;
  scene.background = new T.Color('#241f36');
  scene.fog = new T.Fog('#2c2540', 26, 60);
  scene.add(new T.HemisphereLight('#a9a0d6', '#5a4048', 1.35));
  k.sun.color.set('#b9c2f4');
  k.sun.intensity = 1.25;
  const gold = plain('#a98a58'),
    dark = plain('#3a2c3c'),
    wood = mat('wood');

  // ゆか（市松のタイル）と、じゅうたん
  const fl = canvas(64, 64, (g) => {
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        g.fillStyle = (x + y) % 2 ? '#5d5468' : '#6f6472';
        g.fillRect(x * 32, y * 32, 32, 32);
        g.fillStyle = 'rgba(255,240,230,.08)';
        g.fillRect(x * 32 + 1, y * 32 + 1, 30, 2);
        g.fillStyle = 'rgba(20,12,30,.3)';
        g.fillRect(x * 32, y * 32 + 31, 32, 1);
        g.fillRect(x * 32 + 31, y * 32, 1, 32);
      }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(20,12,30,.1)' : 'rgba(255,235,220,.06)';
      g.fillRect((rnd() * 64) | 0, (rnd() * 64) | 0, 3, 1);
    }
  });
  const ft = tex(fl, 1);
  ft.repeat.set(25.5, 3.4);
  const floor = put(
    new T.Mesh(new T.PlaneGeometry(102, 13.6), new T.MeshStandardMaterial({ map: ft, roughness: 0.7 })),
    37,
    0,
    0.8,
    0,
  );
  floor.rotation.x = -Math.PI / 2;
  const rug = canvas(48, 48, (g) => {
    g.fillStyle = '#7d4350';
    g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#b08a5c';
    g.fillRect(0, 2, 48, 2);
    g.fillRect(0, 44, 48, 2);
    g.fillStyle = '#6a3745';
    for (const [x, y] of [
      [12, 24],
      [36, 24],
    ])
      for (let i = 0; i < 7; i++) {
        g.fillRect(x - i, y - 6 + i, i * 2 + 1, 1);
        g.fillRect(x - i, y + 6 - i, i * 2 + 1, 1);
      }
    g.fillStyle = '#94595f';
    g.fillRect(23, 10, 2, 28);
  });
  const rt = tex(rug, 1);
  rt.repeat.set(26, 1);
  const rm = put(
    new T.Mesh(new T.PlaneGeometry(90, 3.4), new T.MeshStandardMaterial({ map: rt, roughness: 0.95 })),
    35,
    0.03,
    0.7,
    0,
  );
  rm.rotation.x = -Math.PI / 2;
  box(102, 6, 0.4, plain('#1c1830'), 37, -6.02, 7.7);

  // かべ：部屋ごとに色を変える
  const wall = (a, b, c, c2) => {
    const w = b - a,
      W = 64,
      m = tex(
        canvas(W, 110, (g, x, h) => {
          g.fillStyle = c;
          g.fillRect(0, 0, W, h);
          g.fillStyle = c2;
          for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 7, 78);
          g.fillStyle = 'rgba(255,230,200,.1)';
          for (let y = 6; y < 74; y += 16)
            for (let x = 3; x < W; x += 16) {
              g.fillRect(x, y, 1, 5);
              g.fillRect(x - 2, y + 2, 5, 1);
            }
          g.fillStyle = '#4a3440';
          g.fillRect(0, 78, W, 32);
          g.fillStyle = '#8a6a4e';
          g.fillRect(0, 77, W, 2);
          g.fillStyle = '#5c4250';
          for (let x = 2; x < W; x += 16) g.fillRect(x, 83, 12, 21);
          g.fillStyle = '#3a2836';
          for (let x = 4; x < W; x += 16) g.fillRect(x, 85, 8, 17);
        }),
        1,
      );
    m.repeat.set(w / 6.4, 1);
    const p = put(
      new T.Mesh(new T.PlaneGeometry(w, 11), new T.MeshStandardMaterial({ map: m, roughness: 0.95 })),
      (a + b) / 2,
      5.5,
      -6,
      0,
    );
    p.receiveShadow = true;
    box(w, 0.3, 0.3, gold, (a + b) / 2, 8.6, -5.9, 0);
  };
  wall(-14, 12, '#5a4a66', '#524360');
  wall(12, 32, '#5c4452', '#533d4b');
  wall(32, 45, '#48506a', '#414862');
  wall(45, 86, '#5e4660', '#553f58');
  for (const x of [-9.6, 12, 32, 45, 62, 73]) {
    box(0.9, 11, 0.9, plain('#4a3a50'), x, 0, -5.7);
    box(1.2, 0.5, 1.2, gold, x, 0, -5.7);
    box(1.2, 0.4, 1.2, gold, x, 7.9, -5.7);
  }

  // まど：月あかり
  const win = (x, moon) => {
    panel(
      2.8,
      5.2,
      canvas(42, 78, (g) => {
        g.fillStyle = '#3a2c3c';
        g.fillRect(0, 0, 42, 78);
        const s = g.createLinearGradient(0, 0, 0, 78);
        s.addColorStop(0, '#38456e');
        s.addColorStop(1, '#7a83ac');
        g.fillStyle = s;
        g.fillRect(4, 4, 34, 70);
        g.fillStyle = '#e9e6ff';
        for (let i = 0; i < 9; i++) g.fillRect((5 + rnd() * 31) | 0, (5 + rnd() * 40) | 0, 1, 1);
        if (moon) {
          g.fillStyle = '#fff6d8';
          g.beginPath();
          g.arc(25, 20, 7, 0, 7);
          g.fill();
        }
        g.fillStyle = '#3a2c3c';
        g.fillRect(20, 4, 2, 70);
        g.fillRect(4, 26, 34, 2);
        g.fillRect(4, 50, 34, 2);
      }),
      x,
      4.6,
      -5.85,
      0.8,
    );
    for (const s of [-1, 1])
      panel(
        1,
        6,
        canvas(15, 90, (g) => {
          for (let i = 0; i < 15; i++) {
            g.fillStyle = i % 4 < 2 ? '#6e3f4e' : '#5a3342';
            g.fillRect(i, 0, 1, 90);
          }
          g.fillStyle = '#b08a5c';
          g.fillRect(0, 58, 15, 3);
        }),
        x + s * 1.7,
        4.6,
        -5.7,
        0.1,
      );
    beam('#aab6ff', 1.3, 2.6, 7, x, 7, -5.4, 0.13);
  };
  win(-6.4);
  win(6.8, 1);
  win(20.4);
  win(34.6);
  win(43.4, 1);

  // しょくだいの明かり
  const candle = (x, y, z, i = 15) => {
    box(0.1, 0.7, 0.1, gold, x, y, z);
    for (const s of [-0.45, 0, 0.45]) {
      cyl(0.07, 0.07, 0.4, plain('#e8dcc8'), x + s, y + 0.7, z);
      const h = halo('#ffb35a', 1.1, x + s, y + 1.25, z + 0.1, 0.8);
      tickers.push((t) => {
        h.scale.setScalar(1 + Math.sin(t * 7 + x + s * 9) * 0.12);
      });
    }
    box(1, 0.08, 0.1, gold, x, y + 0.64, z);
    if (i) lamp('#ffab62', i, 10, x, y + 1.6, z + 1);
  };
  candle(-2.6, 3.4, -5.5, 24);
  candle(2.6, 3.4, -5.5, 0);
  candle(16.4, 4, -5.5, 24);
  candle(28.6, 4, -5.5, 24);
  candle(37.3, 3.8, -5.5, 20);
  candle(48, 4, -5.5, 0);
  candle(59.4, 4, -5.5, 26);

  // 玄関：とびら、伯爵の絵、のっぽの時計
  panel(
    3.8,
    6,
    canvas(57, 90, (g) => {
      g.fillStyle = '#a98a58';
      g.fillRect(0, 0, 57, 90);
      g.fillStyle = '#5a3a34';
      g.fillRect(3, 3, 51, 87);
      for (const x of [6, 31])
        for (const [y, h] of [
          [8, 34],
          [48, 34],
        ]) {
          g.fillStyle = '#6e4a3e';
          g.fillRect(x, y, 20, h);
          g.fillStyle = '#4a2e2c';
          g.fillRect(x + 3, y + 3, 14, h - 6);
        }
      g.fillStyle = '#2c1c22';
      g.fillRect(28, 3, 1, 87);
      g.fillStyle = '#d8b070';
      g.fillRect(24, 46, 3, 4);
      g.fillRect(30, 46, 3, 4);
    }),
    0,
    3,
    -5.8,
    0.15,
  );
  const portrait = (x, w, h, d) =>
    panel(
      w,
      h,
      canvas((w * 14) | 0, (h * 14) | 0, (g, W, H) => {
        g.fillStyle = '#a98a58';
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#7a5f40';
        g.fillRect(2, 2, W - 4, H - 4);
        g.fillStyle = '#3c3450';
        g.fillRect(4, 4, W - 8, H - 8);
        d(g, W, H);
      }),
      x,
      4.9,
      -5.8,
      0.3,
    );
  const boo = (g, x, y, s, hat = 1) => {
    g.fillStyle = '#d6cce2';
    g.beginPath();
    g.arc(x, y, 7 * s, Math.PI, 0);
    g.fill();
    g.fillRect(x - 7 * s, y, 14 * s, 9 * s);
    g.fillStyle = '#3c3450';
    g.fillRect(x - 7 * s, y + 7 * s, 3 * s, 2 * s);
    g.fillRect(x + 2 * s, y + 7 * s, 3 * s, 2 * s);
    g.fillStyle = '#2a2036';
    g.fillRect(x - 4 * s, y, 2 * s, 3 * s);
    g.fillRect(x + 2 * s, y, 2 * s, 3 * s);
    if (hat) {
      g.fillStyle = '#7a5a9a';
      g.fillRect(x - 6 * s, y - 8 * s, 12 * s, 2 * s);
      g.fillRect(x - 4 * s, y - 14 * s, 8 * s, 6 * s);
    }
  };
  portrait(10, 2.6, 3.2, (g, W, H) => boo(g, W / 2, H * 0.55, 1.2));
  box(1.4, 5, 0.9, wood, -3.9, 0, -5.2, 1);
  panel(
    1,
    1,
    canvas(20, 20, (g) => {
      g.fillStyle = '#a98a58';
      g.beginPath();
      g.arc(10, 10, 10, 0, 7);
      g.fill();
      g.fillStyle = '#efe2c4';
      g.beginPath();
      g.arc(10, 10, 8, 0, 7);
      g.fill();
      g.fillStyle = '#3a2836';
      g.fillRect(10, 4, 1, 7);
      g.fillRect(10, 10, 5, 1);
    }),
    -3.9,
    4,
    -4.72,
    0.4,
    { alpha: 1 },
  );
  const pen = put(new T.Mesh(new T.CircleGeometry(0.24, 12), gold), -3.9, 1.7, -4.7, 0);
  tickers.push((t) => {
    pen.position.x = -3.9 + Math.sin(t * 2.2) * 0.3;
  });
  // よろい
  for (const x of [4.4, 31]) {
    box(1.1, 0.5, 1.1, dark, x, 0, -4.8, 1);
    const st = plain('#8a8ca0', { metalness: 0.3, roughness: 0.5 });
    cyl(0.32, 0.4, 1.3, st, x, 0.5, -4.8);
    cyl(0.5, 0.36, 1.2, st, x, 1.8, -4.8);
    cyl(0.3, 0.34, 0.6, st, x, 3.05, -4.8);
    box(0.42, 0.08, 0.1, dark, x, 3.3, -4.5);
    box(0.12, 3.6, 0.12, wood, x + 0.7, 0.5, -4.5);
  }

  // 陳列室：1つずつ台にのった片方たち
  const show = (x, z, kd, i, h = 1.5) => {
    box(1.5, h, 1.2, plain('#4e3a4e'), x, 0, z, 1);
    box(1.7, 0.16, 1.4, gold, x, h, z);
    const p = panel(1.25, 1.25, item(kd, i), x, h + 0.82, z, 0.4, { alpha: 1, cast: 1 });
    const g = new T.Mesh(
      new T.BoxGeometry(1.45, 1.6, 1.05),
      new T.MeshStandardMaterial({
        color: '#cfdcff',
        transparent: true,
        opacity: 0.13,
        roughness: 0.1,
        depthWrite: false,
      }),
    );
    g.position.set(x, h + 0.96, z);
    scene.add(g);
    halo('#ffd9a0', 1.8, x, h + 0.9, z - 0.2, 0.28);
    return p;
  };
  const kept = [
    show(14.4, -4.7, 'sock', 9),
    show(18, -4.7, 'mitten', 14),
    show(23, -4.7, 'sneaker', 3),
    show(26, -4.7, 'rainboot', 20),
    show(47.4, -4.9, 'slipper', 12),
    show(50.6, -4.9, 'sock', 21),
    show(57.2, -4.9, 'mitten', 7),
  ];
  portrait(23.8, 3, 2.4, (g, W, H) => {
    boo(g, W * 0.5, H * 0.62, 0.8);
    g.fillStyle = '#6a5f86';
    g.fillRect(6, H - 9, W - 12, 3);
  });
  portrait(12.9 + 1.7, 1.8, 2.2, (g, W, H) => {
    const c = item('mitten', 5);
    g.drawImage(c, W / 2 - 9, H / 2 - 9, 18, 18);
  });

  // 声の聞こえる かべ（せり上がらず、奥へすべる）
  const slide = box(0.7, 6.4, 9.2, plain('#564a64'), 39, 0, -1.3);
  const trim = new T.Mesh(new T.BoxGeometry(0.82, 0.3, 9.3), gold);
  trim.position.y = 3.2;
  slide.add(trim);
  const cap = new T.Mesh(new T.BoxGeometry(0.8, 6.4, 0.25), gold);
  cap.position.z = 4.6;
  slide.add(cap);
  box(2, 1.5, 1.4, wood, 41.6, 0, -4.8, 1);
  halo('#8fa4ff', 4, 41.6, 3, -5, 0.2);

  // 大広間：シャンデリア、ふたつならんだ いす、大きな台
  box(6, 0.4, 3, plain('#5c4660'), 54, 0, -4.2);
  box(6.3, 0.12, 3.2, gold, 54, 0.38, -4.2);
  solids.push([50.8, 57.2, -6, -2.4]);
  for (const x of [53, 55.2]) {
    box(1.3, 0.9, 1.2, plain('#7d4350'), x, 0.5, -4.7);
    box(1.3, 2.4, 0.25, plain('#8a4d58'), x, 1.2, -5.3);
    box(1.5, 0.2, 0.35, gold, x, 3.6, -5.3);
  }
  portrait(54.1, 4.2, 3, (g, W, H) => {
    boo(g, W * 0.34, H * 0.6, 1.1);
    g.strokeStyle = '#7a6f96';
    g.setLineDash([2, 2]);
    g.strokeRect(W * 0.58, H * 0.32, 14, 20);
  });
  const ch = new T.Group();
  ch.position.set(53, 8.4, 0.4);
  const ring = new T.Mesh(new T.TorusGeometry(1.8, 0.1, 6, 24), gold);
  ring.rotation.x = Math.PI / 2;
  ch.add(ring);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283,
      s = new T.Sprite(
        new T.SpriteMaterial({
          map: glowTex,
          color: '#ffb765',
          blending: T.AdditiveBlending,
          depthWrite: false,
          opacity: 0.85,
        }),
      );
    s.position.set(Math.cos(a) * 1.8, 0.35, Math.sin(a) * 1.8);
    s.scale.setScalar(1.1);
    ch.add(s);
  }
  scene.add(ch);
  lamp('#ffb068', 46, 15, 53, 6, 1.4);
  tickers.push((t) => {
    ch.rotation.y = Math.sin(t * 0.4) * 0.2;
  });

  // バルコニーの大まど：遠くに、少年の家の明かり
  const view = canvas(170, 96, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 96);
    s.addColorStop(0, '#2f3a62');
    s.addColorStop(0.7, '#6b719c');
    s.addColorStop(1, '#8a86a8');
    g.fillStyle = s;
    g.fillRect(0, 0, 170, 96);
    g.fillStyle = '#f0ecff';
    for (let i = 0; i < 40; i++) g.fillRect((rnd() * 170) | 0, (rnd() * 55) | 0, 1, 1);
    for (let i = 0; i < 26; i++) {
      const x = i * 7 - 4,
        h = (12 + rnd() * 16) | 0;
      g.fillStyle = i % 2 ? '#3b3a5c' : '#45426a';
      g.fillRect(x, 96 - h, 9, h);
      if (rnd() < 0.4) {
        g.fillStyle = '#a98a70';
        g.fillRect(x + 3, 99 - h, 2, 2);
      }
    }
    g.fillStyle = '#4a4468';
    g.fillRect(92, 66, 22, 30);
    g.beginPath();
    g.moveTo(88, 67);
    g.lineTo(103, 54);
    g.lineTo(118, 67);
    g.fill();
    g.fillStyle = '#ffd88a';
    g.fillRect(99, 74, 8, 8);
    g.fillStyle = '#4a4468';
    g.fillRect(102, 74, 1, 8);
    g.fillRect(99, 77, 8, 1);
  });
  panel(8.4, 5.4, view, 62.2 + 4.2, 4.5, -5.7, 0.85);
  for (const x of [62.2, 64.3, 66.4, 68.5, 70.6]) box(0.16, 5.6, 0.2, dark, x, 1.7, -5.6);
  for (const y of [1.7, 4.4, 7.2]) box(8.6, 0.16, 0.2, dark, 66.4, y, -5.6);
  const home = halo('#ffd88a', 2.2, 67.5, 3.4, -5.3, 0.7);
  tickers.push((t) => {
    home.scale.setScalar(2.2 + Math.sin(t * 2) * 0.25);
  });

  // 手前のぼけ
  for (const [x, w, h] of [
    [-5, 1.4, 1],
    [9, 1.1, 1.3],
    [30, 1.6, 0.8],
    [59.4, 1.5, 1],
  ])
    box(w, h, 1, x % 2 ? dark : wood, x, 0, 6.6);
  return { slide, kept };
}
