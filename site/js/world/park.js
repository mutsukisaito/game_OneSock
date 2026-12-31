// ステージ2「おちばの こうえん」の3D背景。道具（箱・円柱・板・光）は tools.js のものを使う
import * as T from 'three';
import { leaves, item } from '../art/sprites.js';
const FALL = ['#8a5a45', '#9c7048', '#7d5a48', '#a08254', '#86604e'];

// 使っている道具（box 箱、cyl 円柱、panel 絵の板、halo 光、lamp 明かり など）の説明は tools.js にある
// 数字はたいてい、大きさのあとに 場所 (x 左右, y 高さ, z 奥行き)
export function buildPark(k) {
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
    text,
    canvas,
    tex,
    rnd,
    low,
  } = k;
  scene.background = new T.Color('#4a4350');
  scene.fog = new T.Fog('#6a5a5c', 24, 56);
  scene.add(new T.HemisphereLight('#d9b9a8', '#66524b', 1.75));
  k.sun.color.set('#ffcf9e');
  k.sun.intensity = 2;

  // 地面：落ち葉まじりの草地と、土の小道
  const gm = mat('litter');
  gm.map.repeat.set(100, 34).multiplyScalar(16 / 64);
  put(new T.Mesh(new T.PlaneGeometry(100, 34), gm), 28, 0, 2, 0).rotation.x = -Math.PI / 2;
  const path = canvas(256, 64, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const a = 5 + Math.sin((x / 256) * 6.283 * 3) * 2 + rnd() * 3,
        b = 5 + Math.sin((x / 256) * 6.283 * 2 + 2) * 2 + rnd() * 3;
      for (let y = a | 0; y < h - b; y++) {
        const n = rnd();
        g.fillStyle = n < 0.06 ? '#6f6259' : n < 0.12 ? '#a3917b' : n < 0.5 ? '#8a7a69' : '#847464';
        g.fillRect(x, y, 1, 1);
      }
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = FALL[i % 5];
      g.fillRect((rnd() * w) | 0, (8 + rnd() * 46) | 0, 2, 1 + rnd() * 2);
    }
  });
  const pt = tex(path, 1);
  pt.repeat.set(6, 1);
  const pm = put(
    new T.Mesh(
      new T.PlaneGeometry(96, 5.4),
      new T.MeshStandardMaterial({ map: pt, alphaTest: 0.5, roughness: 1 }),
    ),
    28,
    0.015,
    0.5,
    0,
  );
  pm.rotation.x = -Math.PI / 2;

  // 木：くすんだ紅葉
  const tree = (x, z, s, m = 'fall') => {
    cyl(0.24 * s, 0.42 * s, 3.6 * s, mat('bark'), x, 0, z, z > -7 && z < 5.4, 8);
    const b = cyl(0.09 * s, 0.14 * s, 1.6 * s, mat('bark'), x + 0.5 * s, 2.5 * s, z, 0, 6);
    b.rotation.z = -0.7;
    for (const [a, h, c, r] of [
      [0, 4.6, 0, 1.75],
      [-1.3, 3.9, 0.4, 1.2],
      [1.35, 4, -0.2, 1.25],
      [0.3, 5.8, 0, 1.2],
    ]) {
      const q = put(new T.Mesh(new T.IcosahedronGeometry(r * s, 1), mat(m)), x + a * s, h * s, z + c * s);
      q.rotation.set(a, h, c);
    }
  };
  const near = [
    [-6.5, -5.6, 1.1, 'fall2'],
    [3.4, -6.4, 1.25],
    [15.4, -6.6, 1.15, 'fall3'],
    [16.8, -8.6, 1.3],
    [26.6, -6.8, 1.2, 'fall2'],
    [37.6, -7.4, 1.2],
    [44.6, -7.2, 1.3, 'fall3'],
    [57.6, -8, 1.15, 'fall2'],
    [66.6, -5, 1.3],
    [68, 4, 1.4, 'fall3'],
  ];
  near.forEach((a) => tree(...a));
  for (let i = 0; i < (low ? 9 : 14); i++)
    tree(
      -12 + i * (low ? 9 : 5.8) + rnd() * 2,
      -11.5 - (i % 3) * 2,
      1.35 + rnd() * 0.5,
      ['fall', 'fall2', 'fall3'][i % 3],
    );
  // 木もれ日
  for (const [x, o] of [
    [1, 0.16],
    [6, 0.2],
    [11.4, 0.14],
    [18.4, 0.18],
    [25, 0.14],
    [33.5, 0.2],
    [39, 0.15],
    [47.5, 0.18],
    [55, 0.16],
  ]) {
    const b = beam('#ffd9a0', 0.5, 2.2, 9, x, 9, -3.6, o);
    b.rotation.z = -0.22;
    tickers.push((t) => {
      b.material.opacity = o * (0.75 + 0.25 * Math.sin(t * 0.7 + x));
    });
  }

  // 低い柵
  const rail = plain('#6a574c');
  for (const [a, b] of [
    [-3, 5],
    [15.5, 26],
    [38.5, 45],
  ]) {
    for (let x = a; x <= b; x += 1.75) box(0.2, 1.1, 0.2, rail, x, 0, -5.5);
    for (const y of [0.45, 0.85]) box(b - a, 0.12, 0.1, rail, (a + b) / 2, y, -5.5);
  }

  // 入口の門
  box(1, 3.6, 1, mat('brick'), -3.4, 0, -4.9, 1);
  panel(3.8, 0.9, text('おちばこうえん', 80, 18, 11, '#f0e4c4', '#4f6257', '#8b9c86'), -0.6, 2.9, -5.3, 0.3);
  for (const x of [-2.2, 1]) box(0.16, 2.6, 0.16, rail, x, 0, -5.36);

  // ベンチと、わすれもののぼうし
  const wood = mat('wood'),
    iron = plain('#48505a');
  for (const [y, z] of [
    [0.95, -4.7],
    [0.95, -4.3],
    [1.5, -5],
    [1.95, -5.05],
  ])
    box(3.6, 0.14, z < -4.9 ? 0.12 : 0.34, wood, 8, y, z);
  for (const x of [6.6, 9.4]) {
    box(0.16, 0.95, 1, iron, x, 0, -4.5);
    box(0.14, 1.3, 0.14, iron, x, 0.9, -5.08);
  }
  solids.push([5.8, 10.2, -5.6, -3.7]);
  cyl(0.62, 0.66, 0.08, plain('#c2a878'), 8.7, 1.09, -4.5, 0, 14);
  cyl(0.3, 0.36, 0.34, plain('#c2a878'), 8.7, 1.15, -4.5, 0, 14);
  cyl(0.37, 0.37, 0.1, plain('#8a4f52'), 8.7, 1.17, -4.5, 0, 14);

  // 池：葉がゆっくり流れる
  const pond = new T.Mesh(
    new T.CircleGeometry(1, 36),
    new T.MeshStandardMaterial({
      color: '#4a5c66',
      roughness: 0.12,
      metalness: 0.5,
      emissive: '#5a5058',
      emissiveIntensity: 0.45,
    }),
  );
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(5.2, 2, 1);
  put(pond, 21, 0.03, -8, 0);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.283,
      s = put(
        new T.Mesh(new T.IcosahedronGeometry(0.42 + rnd() * 0.2, 0), plain(i % 2 ? '#7a7672' : '#69676a')),
        21 + Math.cos(a) * 5.4,
        0.05,
        -8 + Math.sin(a) * 2.15,
      );
    s.scale.y = 0.55;
  }
  for (let i = 0; i < 7; i++) {
    const l = new T.Mesh(new T.PlaneGeometry(0.34, 0.22), new T.MeshBasicMaterial({ color: FALL[i % 5] }));
    l.rotation.x = -Math.PI / 2;
    scene.add(l);
    tickers.push((t) => {
      const a = t * 0.06 + i * 0.9;
      l.position.set(21 + Math.cos(a) * (1.4 + i * 0.42), 0.06, -8 + Math.sin(a) * (0.5 + i * 0.15));
      l.rotation.z = a * 2;
    });
  }
  for (let i = 0; i < 2; i++) {
    const q = new T.Mesh(
      new T.RingGeometry(0.94, 1, 32),
      new T.MeshBasicMaterial({ color: '#e8cdb8', transparent: true, depthWrite: false }),
    );
    q.rotation.x = -Math.PI / 2;
    q.position.set(19.4 + i * 3, 0.05, -7.8 - i * 0.5);
    scene.add(q);
    tickers.push((t) => {
      const r = (t * 0.3 + i * 0.5) % 1;
      q.scale.set(0.1 + r * 1.4, 0.1 + r * 0.6, 1);
      q.material.opacity = (1 - r) * 0.4;
    });
  }

  // すべり台とブランコ
  const teal = plain('#5f7f80'),
    rose = plain('#96605c');
  for (const x of [28.4, 30]) for (const z of [-6.6, -5]) box(0.18, 4.2, 0.18, iron, x, 0, z);
  box(1.8, 0.16, 1.8, teal, 29.2, 2.7, -5.8);
  box(1.9, 0.5, 0.1, rose, 29.2, 3.5, -5);
  box(2.1, 0.2, 2.1, rose, 29.2, 4.2, -5.8);
  const sl = box(4.4, 0.14, 1.3, teal, 32, 1.35, -5.8);
  sl.rotation.z = -0.62;
  for (const z of [-6.5, -5.1]) {
    const e = box(4.4, 0.4, 0.12, rose, 32, 1.35, z);
    e.rotation.z = -0.62;
  }
  for (let i = 0; i < 5; i++) box(0.1, 0.1, 1.3, iron, 28.2 - (4 - i) * 0.14, 0.4 + i * 0.5, -5.8);
  solids.push([27.6, 34, -7, -4.6]);
  for (const x of [47.4 - 6.6, 47.4 - 3])
    for (const s of [-1, 1]) {
      const p = cyl(0.08, 0.08, 4.2, iron, x, 0, -8 + s * 0.7);
      p.rotation.x = -s * 0.17;
    }
  const bar = cyl(0.07, 0.07, 3.8, iron, 42.6, 2.1, -8);
  bar.rotation.z = Math.PI / 2;
  for (const x of [41.7, 43.4]) {
    const g = new T.Group();
    g.position.set(x, 4, -8);
    for (const d of [-0.35, 0.35]) {
      const r = new T.Mesh(new T.BoxGeometry(0.05, 2.9, 0.05), iron);
      r.position.set(d, -1.45, 0);
      g.add(r);
    }
    const s = new T.Mesh(new T.BoxGeometry(1, 0.1, 0.4), rose);
    s.position.y = -2.9;
    s.castShadow = true;
    g.add(s);
    scene.add(g);
    tickers.push((t) => {
      g.rotation.x = Math.sin(t * 1.1 + x) * 0.16;
    });
  }

  // はりがみのある掲示板
  for (const x of [39.1, 41.7]) box(0.18, 3.4, 0.18, rail, x, 0, -5.1);
  box(3, 2, 0.14, wood, 40.4, 1.4, -5.1);
  box(3.4, 0.18, 0.7, rose, 40.4, 3.4, -5.1);
  const poster = canvas(56, 60, (g) => {
    g.fillStyle = '#ddd0b4';
    g.fillRect(0, 0, 56, 60);
    g.fillStyle = '#5a4a48';
    g.font = '9px DotGothic16, sans-serif';
    g.textAlign = 'center';
    g.fillText('さがしています', 28, 12, 52);
    g.fillStyle = '#f7efdc';
    g.fillRect(6, 17, 44, 30);
    for (const x of [10, 30]) {
      for (let y = 0; y < 5; y++) {
        g.fillStyle = y % 2 ? '#e8dcc8' : '#b8505a';
        g.fillRect(x, 20 + y * 4, 8, 4);
      }
      g.fillStyle = '#b8505a';
      g.fillRect(x, 38, 15, 6);
    }
    g.fillStyle = '#5a4a48';
    g.font = '8px DotGothic16, sans-serif';
    g.fillText('ずっと まってる', 28, 56, 52);
  });
  panel(1.6, 1.72, poster, 40.4, 2.4, -5.01, 0.15);

  // 街灯
  const post = (x) => {
    cyl(0.1, 0.16, 5.6, plain('#3c4650'), x, 0, -4.9, 1);
    cyl(0.34, 0.34, 0.7, plain('#ffe2b0', { emissive: '#ffcf90', emissiveIntensity: 1.6 }), x, 5.5, -4.9);
    cyl(0.05, 0.46, 0.3, plain('#3c4650'), x, 6.2, -4.9);
    halo('#ffd9a0', 3.2, x, 5.9, -4.7, 0.6);
    lamp('#ffcf90', 34, 13, x, 5, -3.4);
  };
  post(11.6);
  post(34.6);
  post(55.6);

  // 落ち葉の山（会話の場所の後ろと、道のわき）
  const pile = (x, z, s, i = 0) => {
    const p = panel(3 * s, 2 * s, leaves(i % 3), x, 0.95 * s, z, 0.12, { alpha: 1, cast: 1 });
    const q = panel(2.5 * s, 1.5 * s, leaves((i + 1) % 3), x + 0.7 * s, 0.7 * s, z + 0.35, 0.12, {
      alpha: 1,
      cast: 1,
    });
    return [p, q];
  };
  pile(5, 6.3, 0.7, 0);
  pile(18.8, -3.9, 0.8, 1);
  pile(24.4, 6.4, 0.8, 2);
  pile(37.6, -2.9, 1.25, 0);
  pile(46, 6.6, 0.7, 1);
  pile(31, 6.6, 0.75, 0);
  solids.push([36, 40, -3.6, -2.1]);
  // ワンダの宝の山と犬小屋
  pile(51.6, -3.7, 2, 2);
  pile(49, -3.3, 1.2, 0);
  pile(54, -3.2, 1.1, 1);
  solids.push([47.4, 55.6, -5.4, -2.5]);
  [
    ['sock', 1, 49.8, 2.6, 0.3],
    ['sneaker', 6, 51.2, 3.9, -0.3],
    ['mitten', 4, 52.7, 3.2, 0.4],
    ['rainboot', 3, 50.7, 1.6, -0.2],
    ['slipper', 5, 53.6, 1.9, 0.2],
    ['sock', 7, 52, 1.7, -0.5],
  ].forEach(([n, i, x, y, r]) => {
    const p = panel(1.2, 1.2, item(n, i), x, y, -3.05, 0.35, { alpha: 1, cast: 1 });
    p.rotation.z = r;
  });
  box(3, 2.2, 2.4, mat('wood'), 58.6, 0, -4, 1);
  for (const s of [-1, 1]) {
    const r = box(2.3, 0.2, 2.9, plain('#8a4f4c'), 58.6 + s * 0.85, 2.75, -4);
    r.rotation.z = -s * 0.62;
  }
  panel(
    1.5,
    1.6,
    canvas(24, 26, (g) => {
      g.fillStyle = '#2c2430';
      g.beginPath();
      g.arc(12, 12, 10, Math.PI, 0);
      g.fill();
      g.fillRect(2, 12, 20, 14);
    }),
    58.6,
    0.82,
    -2.77,
    0,
    { alpha: 1 },
  );
  panel(1.7, 0.5, text('ワンダ', 40, 12, 10, '#fff0c8', '#7a4a4e'), 58.6, 2, -2.76, 0.3);

  // 出口：商店街へ
  for (const x of [59.9, 64.3]) box(0.3, 4.2, 0.3, plain('#5d6470'), x, 0, -4.9, 1);
  panel(
    4.7,
    1.15,
    text('しょうてんがい →', 96, 22, 11, '#fff0c8', '#8a4f52', '#d1a080'),
    62.1,
    3.7,
    -4.7,
    0.6,
  );
  lamp('#ffb98a', 14, 12, 63, 3, -1.5);

  // 遠景：夕やけと、並木・町のかげ
  const sky = new T.Mesh(
    new T.PlaneGeometry(190, 46),
    new T.MeshBasicMaterial({
      fog: false,
      map: tex(
        canvas(256, 128, (g, w, h) => {
          const cs = ['#565070', '#75617a', '#99727a', '#bd8a78', '#d6a681', '#dbb892'];
          for (let y = 0; y < h; y++) {
            const q = (y / h) * 5,
              i = Math.min(4, q | 0),
              f = q - i;
            for (let x = 0; x < w; x++) {
              g.fillStyle = cs[f > (((x + y * 2) % 4) + 0.5) / 4 ? i + 1 : i];
              g.fillRect(x, y, 1, 1);
            }
          }
        }),
      ),
    }),
  );
  sky.position.set(28, 14, -30);
  scene.add(sky);
  halo('#ffd0a0', 26, 34, 9, -28, 0.5);
  for (let i = 0; i < 26; i++) {
    const w = 7 + rnd() * 3,
      h = 12 + rnd() * 4,
      c = canvas((w * 5) | 0, (h * 5) | 0, (g, W, H) => {
        g.fillStyle = ['#7a5f64', '#6b5560', '#86686a'][i % 3];
        const r = W * 0.27;
        for (const [x, y] of [
          [0.5, r],
          [0.3, r * 1.7],
          [0.7, r * 1.6],
          [0.5, r * 2.3],
          [0.32, r * 2.6],
          [0.68, r * 2.7],
        ]) {
          g.beginPath();
          g.arc(W * x, y + 1, r, 0, 7);
          g.fill();
        }
        g.fillRect(0, r * 2.4, W, H);
      });
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex(c), alphaTest: 0.5, fog: false }),
    );
    m.position.set(-28 + i * 4.6 + rnd() * 2, h / 2 - 5.4, -18 - (i % 3) * 1.6);
    scene.add(m);
  }

  // 手前のぼけ：落ち葉と低い茂み
  for (const x of [-7, 9.6, 21.5, 39.4, 52.8]) {
    const b = put(new T.Mesh(new T.IcosahedronGeometry(1.1, 1), mat(x % 2 ? 'leaf' : 'fall2')), x, 0.3, 7.8);
    b.scale.set(1.5, 0.8, 1);
  }
  const tuft = canvas(16, 12, (g) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#968a66' : '#77735a';
      const x = (1 + rnd() * 13) | 0,
        h = (4 + rnd() * 8) | 0;
      g.fillRect(x, 12 - h, 1, h);
    }
  });
  for (let i = 0; i < 44; i++)
    panel(1, 0.75, tuft, -10 + rnd() * 76, 0.37, i % 2 ? -5.1 - rnd() : 5.4 + rnd() * 3, 0, { alpha: 1 });

  // 舞い落ちる葉。カメラの前だけに降らせる
  const n = low ? 34 : 70,
    geo = new T.PlaneGeometry(0.26, 0.18),
    im = new T.InstancedMesh(
      geo,
      new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: '#5a3a28', emissiveIntensity: 0.5 }),
      n,
    ),
    o = new T.Object3D(),
    c = new T.Color(),
    L = [];
  for (let i = 0; i < n; i++) {
    L.push([rnd() * 34, rnd() * 9, rnd() * 11 - 5.5, 0.5 + rnd() * 0.6, rnd() * 6]);
    im.setColorAt(i, c.set(['#c98a52', '#b86f4c', '#d1a862', '#a9654f'][i % 4]));
  }
  im.frustumCulled = false;
  scene.add(im);
  tickers.push((t, fx) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, s, p] = L[i],
        wx = x + t * 0.35 * s + Math.sin(t * s + p) * 0.8;
      o.position.set(fx - 17 + ((((wx - fx) % 34) + 34) % 34), 9 - ((t * s * 0.9 + y) % 9), z);
      o.rotation.set(t * s * 1.4 + p, t * s + p, Math.sin(t + p));
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}
