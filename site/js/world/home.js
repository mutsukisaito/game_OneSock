// ステージ5「しょうねんの いえ」：夜明け前の町から、朝の少年の部屋まで（右へ進むほど空が明るくなる）
import * as T from 'three';
import { item } from '../art/sprites.js';

// 使っている道具（box 箱、cyl 円柱、panel 絵の板、halo 光、lamp 明かり など）の説明は tools.js にある
// 数字はたいてい、大きさのあとに 場所 (x 左右, y 高さ, z 奥行き)
export function buildHome(k) {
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
  } = k;
  scene.background = new T.Color('#2c3454');
  scene.fog = new T.Fog('#3a4266', 38, 92);
  const hemi = new T.HemisphereLight('#9fb0e0', '#5a5060', 1.2);
  scene.add(hemi);
  const wood = mat('wood'),
    stone = plain('#7c7884'),
    white = plain('#b9b4b8');

  // ---- 空：夜の絵の上に、朝の絵をだんだん重ねる
  const skyC = (cs, stars) =>
    tex(
      canvas(320, 120, (g, w, h) => {
        for (let y = 0; y < h; y++) {
          const q = (y / h) * (cs.length - 1),
            i = Math.min(cs.length - 2, q | 0),
            f = q - i;
          for (let x = 0; x < w; x++) {
            g.fillStyle = cs[f > (((x + y * 2) % 4) + 0.5) / 4 ? i + 1 : i];
            g.fillRect(x, y, 1, 1);
          }
        }
        if (stars) {
          g.fillStyle = '#eef0ff';
          for (let i = 0; i < 90; i++) g.fillRect((rnd() * w) | 0, (rnd() * h * 0.7) | 0, 1, 1);
        } else {
          g.fillStyle = 'rgba(255,240,220,.4)';
          for (let i = 0; i < 14; i++) {
            const x = (rnd() * w) | 0,
              y = (30 + rnd() * 50) | 0,
              l = (16 + rnd() * 40) | 0;
            g.fillRect(x, y, l, 2);
            g.fillRect(x + 6, y + 2, (l * 0.6) | 0, 1);
          }
        }
      }),
    );
  const sky = (cs, z, stars) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(190, 60),
      new T.MeshBasicMaterial({ map: skyC(cs, stars), fog: false, transparent: !stars, depthWrite: false }),
    );
    m.position.set(30, 12, z);
    m.renderOrder = stars ? -9 : -8;
    scene.add(m);
    return m;
  };
  sky(['#1f2748', '#2c3766', '#465089', '#6a6a9c'], -40, 1);
  const dawn = sky(['#6f86b8', '#a4a6c4', '#dcb8b4', '#f2c9a0', '#f8dcae'], -39.5);
  const sun = halo('#ffe6b0', 26, 62, 1, -36, 0);
  const A = {
      bg: new T.Color('#2c3454'),
      fog: new T.Color('#3a4266'),
      sun: new T.Color('#aebcf0'),
      sky: new T.Color('#9fb0e0'),
    },
    B = {
      bg: new T.Color('#c9b4b4'),
      fog: new T.Color('#c4a8a6'),
      sun: new T.Color('#ffd9a8'),
      sky: new T.Color('#e8d8d0'),
    };
  let glow = 0;
  tickers.push((t, fx) => {
    const d = fx > 74 ? 1 : Math.max(0, Math.min(1, (fx - 6) / 54));
    glow = d;
    dawn.material.opacity = d;
    sun.material.opacity = d * 0.8;
    scene.background.lerpColors(A.bg, B.bg, d);
    scene.fog.color.lerpColors(A.fog, B.fog, d);
    k.sun.color.lerpColors(A.sun, B.sun, d);
    k.sun.intensity = 1.3 + d * 0.9;
    hemi.color.lerpColors(A.sky, B.sky, d);
    hemi.intensity = 1.15 + d * 0.45;
  });

  // ---- 道
  const gm = mat('stone').map.clone();
  gm.needsUpdate = true;
  gm.repeat.set(24, 3.2);
  const road = put(
    new T.Mesh(new T.PlaneGeometry(88, 13.4), new T.MeshStandardMaterial({ map: gm, roughness: 0.92 })),
    30,
    0,
    0.7,
    0,
  );
  road.rotation.x = -Math.PI / 2;
  box(88, 0.22, 0.5, stone, 30, 0, -5.9);
  box(88, 6, 0.4, plain('#3a3a4c'), 30, -6.02, 7.6);
  const grass = put(new T.Mesh(new T.PlaneGeometry(88, 22), plain('#4c5a58')), 30, -0.3, -17, 0);
  grass.rotation.x = -Math.PI / 2;

  // ---- 家なみ。まどは、みんなで そろえた分だけ ともる
  const windows = [],
    winT = canvas(12, 14, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 12, 14);
      g.fillStyle = '#6a6672';
      g.fillRect(5, 0, 2, 14);
      g.fillRect(0, 6, 12, 1);
    }),
    wt = tex(winT);
  const house = (x, z, w, h, c, r, lit = 0) => {
    box(w, h, 3, plain(c), x, 0, z).castShadow = z > -8;
    const s = new T.Shape(
        [
          [-w / 2 - 0.4, 0],
          [w / 2 + 0.4, 0],
          [0, w * 0.42],
        ].map((p) => new T.Vector2(...p)),
      ),
      g = new T.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false });
    const m = put(new T.Mesh(g, plain(r)), x, h, z - 1.8, z > -8);
    m.receiveShadow = false;
    for (let y = 1.7; y < h - 0.6; y += 2.1)
      for (const q of w > 5 ? [-0.3, 0, 0.3] : [-0.24, 0.24]) {
        const wm = new T.Mesh(
          new T.PlaneGeometry(1.05, 1.2),
          new T.MeshBasicMaterial({ map: wt, color: '#5c628a' }),
        );
        wm.position.set(x + w * q, y, z + 1.53);
        box(1.3, 0.1, 0.2, white, x + w * q, y - 0.72, z + 1.55).castShadow = false;
        scene.add(wm);
        const o = { m: wm, x: x + w * q, y, z: z + 1.7, on: false };
        o.h = halo('#ffc878', 2.6, o.x, o.y, o.z, 0);
        if (lit && rnd() < lit) o.on = true;
        windows.push(o);
      }
    return m;
  };
  const hs = [
    ['#77707e', '#5c4e5e'],
    ['#807480', '#4f5a70'],
    ['#6f7480', '#6a4f56'],
    ['#85786f', '#565068'],
  ];
  [
    [-11, 5.6, 5],
    [-4.4, 5, 4],
    [2, 5.6, 5.4],
    [22, 5, 4.2],
    [28.4, 5.8, 5.6],
    [35.2, 5, 4],
    [41.4, 6, 6],
    [48.4, 5.6, 4.6],
    [54.4, 4.6, 5.4],
  ].forEach(([x, w, h], i) => house(x, -9, w, h, ...hs[i % 4]));
  for (let i = 0; i < 13; i++)
    house(-20 + i * 7.4 + rnd() * 2, -19 - (i % 2) * 3, 5 + rnd() * 2, 5 + rnd() * 3, '#5d6080', '#4a4d6c');
  const lit = (o) => {
    o.m.material.color.set(o.on ? '#ffd890' : '#5c628a');
    o.h.material.opacity = o.on ? 0.3 : 0;
  };
  // 広場から見えるまどを、近い順に
  const near = windows
      .filter((o) => o.x > 33 && o.x < 58 && o.z > -10)
      .sort((a, b) => Math.abs(a.x - 45) - Math.abs(b.x - 45)),
    light = (n) => {
      near.forEach((o, i) => {
        o.on = i < n;
        lit(o);
      });
    };
  windows.forEach(lit);

  // ---- 街灯・木・さく
  const lampPost = (x) => {
    cyl(0.09, 0.13, 4.4, plain('#4a4c60'), x, 0, -5.2);
    box(0.5, 0.55, 0.5, plain('#ffdc9a', { emissive: '#ffc470', emissiveIntensity: 1.3 }), x, 4.4, -5.2);
    box(0.7, 0.12, 0.7, plain('#4a4c60'), x, 4.95, -5.2);
    const h = halo('#ffcb80', 4, x, 4.6, -5, 0.5),
      l = lamp('#ffc078', 20, 9, x, 4, -4.2);
    tickers.push(() => {
      l.intensity = 20 * (1 - glow * 0.8);
      h.material.opacity = 0.5 * (1 - glow * 0.8);
    });
  };
  [-2, 21, 32.6, 51.6].forEach(lampPost);
  const tree = (x, z, s = 1) => {
    cyl(0.2 * s, 0.3 * s, 2 * s, wood, x, 0, z, z > -6);
    for (const [a, b, r] of [
      [0, 2.8, 1.3],
      [-0.8, 2.3, 0.9],
      [0.8, 2.4, 1],
    ])
      put(
        new T.Mesh(new T.IcosahedronGeometry(r * s, 1), plain('#5d7466', { flatShading: true })),
        x + a * s,
        b * s,
        z,
      );
  };
  tree(5.4, -5, 1);
  tree(25.6, -5.1, 1.1);
  tree(37.8, -5.2, 0.9);
  tree(56.4, -5, 1.1);
  tree(66, -5.6, 1.2);

  // ---- 川と橋（モコの場面）：川むこうに、小さな まど
  const river = put(
    new T.Mesh(new T.PlaneGeometry(12, 26), plain('#46587e', { roughness: 0.25, metalness: 0.2 })),
    13.5,
    -0.2,
    -18,
    0,
  );
  river.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const s = new T.Mesh(
      new T.PlaneGeometry(1.4 + rnd() * 2, 0.05),
      new T.MeshBasicMaterial({ color: '#b9c6ea', transparent: true, opacity: 0.4 }),
    );
    s.position.set(9 + rnd() * 9, -0.1, -8 - i * 1.6);
    s.rotation.x = -0.4;
    scene.add(s);
    const x0 = s.position.x;
    tickers.push((t) => {
      s.position.x = x0 + Math.sin(t * 0.6 + i) * 0.7;
    });
  }
  for (let x = 8; x <= 19; x += 1.1) box(0.14, 1.1, 0.14, white, x, 0, -5.3);
  box(11.6, 0.16, 0.22, white, 13.5, 1.1, -5.3);
  for (const x of [7.7, 19.3]) {
    box(0.7, 1.7, 0.7, stone, x, 0, -5.3);
    box(0.9, 0.16, 0.9, white, x, 1.7, -5.3);
  }
  const far = halo('#e2b8ff', 7, 15.4, 4.4, -16.6, 0),
    core = halo('#ffffff', 1.8, 15.4, 4.4, -16.5, 0),
    wave = halo('#c79aff', 4, 15.4, 0.3, -13, 0);
  wave.scale.y *= 0.35;
  tickers.push(() => {
    core.material.opacity = far.material.opacity;
    wave.material.opacity = far.material.opacity * 0.6;
  }); // 光・まんなか・水にうつる光

  // ---- ベンチ（フワの場面）
  box(3, 0.16, 0.9, wood, 28.8, 0.7, -4.3);
  box(3, 0.7, 0.12, wood, 28.8, 1, -4.75);
  for (const x of [27.6, 30]) box(0.14, 0.7, 0.7, plain('#4a4c60'), x, 0, -4.3);
  solids.push([27, 30.6, -5.2, -3.6]);

  // ---- 広場：時計台とふんすい
  box(2, 6.4, 1.6, mat('plaster'), 45, 0, -5.3, 1);
  box(2.4, 0.3, 2, plain('#565068'), 45, 6.4, -5.3);
  const roof = put(new T.Mesh(new T.ConeGeometry(1.6, 1.8, 4), plain('#5c4e5e')), 45, 7.6, -5.3);
  roof.rotation.y = Math.PI / 4;
  panel(
    1.4,
    1.4,
    canvas(21, 21, (g) => {
      g.fillStyle = '#8a7a70';
      g.beginPath();
      g.arc(10.5, 10.5, 10.5, 0, 7);
      g.fill();
      g.fillStyle = '#f4e6c8';
      g.beginPath();
      g.arc(10.5, 10.5, 8.5, 0, 7);
      g.fill();
      g.fillStyle = '#3e3648';
      g.fillRect(10, 10, 1, 6);
      g.fillRect(10, 4, 1, 7);
    }),
    45,
    5,
    -4.46,
    0.5,
    { alpha: 1 },
  );
  panel(
    2.6,
    0.8,
    text('まよいもの ひろば', 118, 22, 12, '#fff0c8', '#5d6078', '#b0a890'),
    41.4,
    2.3,
    -5.2,
    0.35,
  );
  for (const x of [40.4, 42.4]) box(0.12, 2, 0.12, plain('#4a4c60'), x, 0, -5.25);
  const lost = [
    ['mitten', 7],
    ['sneaker', 10],
    ['sock', 19],
    ['rainboot', 2],
    ['slipper', 14],
    ['sock', 5],
  ].map(([kd, i], j) => {
    const x = 39.2 + j * 2.35 + (j > 2 ? 1.4 : 0),
      p = panel(1.1, 1.1, item(kd, i), x, 0.55, -3.4 + (j % 2) * 0.5, 0.35, { alpha: 1, cast: 1 });
    tickers.push((t) => {
      p.position.y = 0.55 + Math.abs(Math.sin(t * 1.8 + j)) * 0.08;
    });
    return p;
  });

  // ---- 少年の家
  box(7, 5.6, 3, plain('#8a7f86'), 62, 0, -8);
  {
    const s = new T.Shape(
      [
        [-4.1, 0],
        [4.1, 0],
        [0, 3.4],
      ].map((p) => new T.Vector2(...p)),
    );
    put(
      new T.Mesh(new T.ExtrudeGeometry(s, { depth: 3.8, bevelEnabled: false }), plain('#5f5c7c')),
      62,
      5.6,
      -9.8,
    );
  }
  panel(
    1.8,
    2.9,
    canvas(27, 43, (g) => {
      g.fillStyle = '#c4b5a6';
      g.fillRect(0, 0, 27, 43);
      g.fillStyle = '#7a5648';
      g.fillRect(2, 2, 23, 41);
      g.fillStyle = '#93695a';
      g.fillRect(5, 6, 17, 14);
      g.fillRect(5, 24, 17, 14);
      g.fillStyle = '#ecc880';
      g.fillRect(20, 22, 3, 3);
    }),
    60.4,
    1.45,
    -6.45,
    0.3,
  );
  box(2.4, 0.2, 1.2, stone, 60.4, 0, -6);
  panel(
    1.5,
    1.6,
    canvas(24, 26, (g) => {
      g.fillStyle = '#c4b5a6';
      g.fillRect(0, 0, 24, 26);
      g.fillStyle = '#ffd890';
      g.fillRect(2, 2, 20, 22);
      g.fillStyle = '#c4b5a6';
      g.fillRect(11, 2, 2, 22);
      g.fillRect(2, 12, 20, 2);
    }),
    63.6,
    4.2,
    -6.45,
    1.2,
  );
  halo('#ffd27c', 5, 63.6, 4.2, -6.2, 0.55);
  lamp('#ffc880', 22, 9, 61, 3, -4);
  panel(
    1.7,
    1.7,
    canvas(26, 26, (g) => {
      g.fillStyle = '#c4b5a6';
      g.fillRect(0, 0, 26, 26);
      g.fillStyle = '#5c628a';
      g.fillRect(2, 2, 22, 22);
      g.fillStyle = '#c4b5a6';
      g.fillRect(12, 2, 2, 22);
    }),
    63.6,
    1.8,
    -6.45,
    0.3,
  );
  for (let x = 57; x < 68; x += 0.8)
    if (x < 59.2 || x > 61.6) {
      box(0.5, 1.1, 0.1, white, x, 0, -4.9);
    }

  // ---- 少年の部屋（x = 74〜98）
  const R = 86;
  const fl = put(
    new T.Mesh(
      new T.PlaneGeometry(34, 13.4),
      new T.MeshStandardMaterial({
        map: (() => {
          const m = mat('wood').map.clone();
          m.needsUpdate = true;
          m.repeat.set(9, 3.4);
          return m;
        })(),
        color: '#d8c4b0',
        roughness: 0.85,
      }),
    ),
    R,
    0.012,
    0.7,
    0,
  );
  fl.rotation.x = -Math.PI / 2;
  const wp = tex(
    canvas(32, 32, (g) => {
      g.fillStyle = '#a7b0b4';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#9aa4aa';
      g.fillRect(0, 0, 8, 32);
      g.fillRect(16, 0, 8, 32);
      g.fillStyle = '#c4c6c2';
      for (const [x, y] of [
        [4, 6],
        [20, 22],
      ]) {
        g.fillRect(x - 1, y, 3, 1);
        g.fillRect(x, y - 1, 1, 3);
      }
    }),
    1,
  );
  wp.repeat.set(16, 5);
  const wl = put(
    new T.Mesh(new T.PlaneGeometry(34, 11), new T.MeshStandardMaterial({ map: wp, roughness: 0.95 })),
    R,
    5.5,
    -5.7,
    0,
  );
  box(34, 0.5, 0.2, white, R, 0, -5.6);
  box(34, 6, 0.4, plain('#6a5c58'), R, -6.0, 7.55);
  panel(
    4,
    3.8,
    canvas(60, 57, (g) => {
      g.fillStyle = '#d6cfc4';
      g.fillRect(0, 0, 60, 57);
      const s = g.createLinearGradient(0, 0, 0, 57);
      s.addColorStop(0, '#a8c0dc');
      s.addColorStop(1, '#ffe2b4');
      g.fillStyle = s;
      g.fillRect(3, 3, 54, 51);
      g.fillStyle = '#fff6dc';
      g.beginPath();
      g.arc(42, 38, 7, 0, 7);
      g.fill();
      g.fillStyle = '#8c8ea6';
      for (const [x, h] of [
        [3, 12],
        [12, 18],
        [22, 10],
        [30, 15],
        [46, 11],
      ])
        g.fillRect(x, 54 - h, 9, h);
      g.fillStyle = '#d6cfc4';
      g.fillRect(29, 3, 2, 51);
      g.fillRect(3, 27, 54, 2);
    }),
    81.4,
    5,
    -5.5,
    0.75,
  );
  for (const s of [-1, 1])
    panel(
      1.1,
      4.6,
      canvas(16, 60, (g) => {
        for (let i = 0; i < 16; i++) {
          g.fillStyle = i % 4 < 2 ? '#8fa0b4' : '#7d8ea4';
          g.fillRect(i, 0, 1, 60);
        }
      }),
      81.4 + s * 2.3,
      4.8,
      -5.4,
      0.2,
    );
  beam('#fff0c4', 1.8, 3.6, 7, 82, 6.8, -5, 0.26);
  lamp('#ffe0a8', 40, 16, 83, 5, -1);
  // ベッドの足もと、たんす、おもちゃ
  box(5, 0.9, 3, wood, 77.2, 0, -3.8, 1);
  box(4.8, 0.5, 2.9, plain('#8ea2ba'), 77.2, 0.9, -3.8);
  box(4.9, 0.3, 1.3, plain('#c9b088'), 77.2, 1.36, -3.4);
  box(0.3, 2.4, 3.1, wood, 79.8, 0, -3.8);
  const cab = plain('#a88668'),
    cab2 = plain('#8e6e54');
  box(4.4, 3.6, 1.6, cab, 87.6, 0, -4.7, 1);
  box(4.7, 0.2, 1.9, cab2, 87.6, 3.6, -4.7);
  for (const y of [2.5, 1.45]) {
    box(4, 0.9, 0.1, cab2, 87.6, y, -3.86);
    for (const x of [86.6, 88.6]) box(0.4, 0.12, 0.12, plain('#d9bd84'), x, y + 0.4, -3.78);
  }
  // あけっぱなしの、くつしたの引き出し
  box(4, 0.12, 2, cab2, 87.6, 0.2, -2.9);
  for (const x of [85.65, 89.55]) box(0.12, 0.9, 2, cab2, x, 0.2, -2.9);
  box(4.1, 1, 0.14, cab, 87.6, 0.15, -1.85);
  for (const x of [86.6, 88.6]) box(0.4, 0.12, 0.14, plain('#d9bd84'), x, 0.6, -1.74);
  solids.push([85, 90.2, -6, -1.5]);
  [
    ['sock', 12],
    ['mitten', 4],
    ['sock', 27],
  ].forEach(([kd, i], j) =>
    panel(0.9, 0.9, item(kd, i), 88.4 + j * 0.42, 0.85, -3.4 + j * 0.1, 0.2, { alpha: 1 }),
  );
  box(1, 1.2, 1, plain('#b08a7a'), 92.4, 0, -4.6);
  put(new T.Mesh(new T.SphereGeometry(0.55, 12, 10), plain('#9aa8c0')), 93.6, 0.55, -3.4);
  box(2.4, 0.16, 1, plain('#a88668'), 93, 4.4, -5.2);
  [
    ['#a0626a', 0.9],
    ['#6f86a0', 1.1],
    ['#b59a68', 0.8],
    ['#73907e', 1],
  ].forEach(([c, h], i) => box(0.24, h, 0.7, plain(c), 92.2 + i * 0.3, 4.56, -5.2));
  const rug = put(new T.Mesh(new T.CircleGeometry(3.2, 28), plain('#b79a92')), 84, 0.03, 0.9, 0);
  rug.rotation.x = -Math.PI / 2;
  const rug2 = put(new T.Mesh(new T.RingGeometry(2.5, 2.8, 28), plain('#d6c4b0')), 84, 0.04, 0.9, 0);
  rug2.rotation.x = -Math.PI / 2;
  return { light, panes: near.length, far, lost };
}
