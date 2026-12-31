// ステージ1「コインランドリーの うらろじ」の3Dの景色
import * as T from 'three';
import { PPU, canvas, rnd, tex } from './tools.js';

// 使っている道具（box 箱、cyl 円柱、panel 絵の板、halo 光、lamp 明かり など）の説明は tools.js にある
// 数字はたいてい、大きさのあとに 場所 (x 左右, y 高さ, z 奥行き)
export function buildStreet({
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
  sun,
  low,
}) {
  scene.background = new T.Color('#2c3244');
  scene.fog = new T.Fog('#3a3f55', 22, 52);
  scene.add(new T.HemisphereLight('#9db2dc', '#6b5148', 1.25));
  // 地面
  const gm = mat('stone');
  gm.map.repeat.set((100 * PPU) / 64, (34 * PPU) / 64);
  const ground = put(new T.Mesh(new T.PlaneGeometry(100, 34), gm), 28, 0, 2, 0);
  ground.rotation.x = -Math.PI / 2;
  box(92, 0.22, 1.3, plain('#74757a'), 28, 0, -5.4); // 縁石

  // コインランドリー
  box(21, 9, 4, mat('plaster'), -1.5, 0, -8);
  box(21.6, 0.6, 5, plain('#4c5a63'), -1.5, 9, -8);
  box(21, 1, 0.25, mat('brick'), -1.5, 0, -5.95);
  const wash = canvas(224, 72, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#ffdfa0');
    s.addColorStop(1, '#d99a62');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = 6 + i * 27;
      g.fillStyle = '#c9bda8';
      g.fillRect(x, 26, 24, 40);
      g.fillStyle = '#eee2c8';
      g.fillRect(x, 26, 24, 7);
      g.fillStyle = '#7b6a63';
      g.fillRect(x + 23, 26, 1, 40);
      g.fillStyle = ['#b85a50', '#5f8a8a', '#c49a4a'][i % 3];
      g.fillRect(x + 3, 28, 4, 3);
      g.fillStyle = '#6a6260';
      g.fillRect(x + 15, 28, 6, 3);
      g.fillStyle = '#8d8178';
      g.beginPath();
      g.arc(x + 12, 49, 10, 0, 7);
      g.fill();
      g.fillStyle = '#4d5a66';
      g.beginPath();
      g.arc(x + 12, 49, 7.5, 0, 7);
      g.fill();
      g.fillStyle = ['#9c6a6a', '#6d8794', '#a89066', '#76876f'][i % 4];
      g.beginPath();
      g.arc(x + 11, 51, 5, 0, 7);
      g.fill();
      g.fillStyle = '#cfe0e0';
      g.fillRect(x + 8, 43, 4, 2);
    }
    g.fillStyle = '#8a5f45';
    g.fillRect(0, 66, w, 6);
    g.fillStyle = '#fff3cf';
    for (let i = 0; i < 5; i++) g.fillRect(14 + i * 44, 5, 26, 3);
    g.fillStyle = '#39434c';
    for (const x of [0, 55, 111, 167, 222]) g.fillRect(x, 0, 3, h);
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, h - 2, w, 2);
    g.fillRect(0, 19, w, 2);
  });
  panel(14, 4.5, wash, -3.6, 3.35, -5.93, 0.95);
  const door = canvas(48, 88, (g, w, h) => {
    g.fillStyle = '#39434c';
    g.fillRect(0, 0, w, h);
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#ffd894');
    s.addColorStop(1, '#b97c52');
    g.fillStyle = s;
    g.fillRect(4, 4, 40, 78);
    g.fillStyle = '#39434c';
    g.fillRect(4, 50, 40, 3);
    g.fillStyle = '#6a4b3f';
    g.fillRect(38, 40, 3, 10);
  });
  panel(3, 5.5, door, 5.9, 2.95, -5.92, 0.9);
  panel(11, 1.5, text('コインランドリー', 176, 24, 17, '#ffeec4', '#33525a', '#7ba0a0'), -3.6, 7, -5.8, 0.85);
  for (let i = 0; i < 14; i++) {
    const a = box(1.02, 0.12, 1.7, plain(i % 2 ? '#a39d92' : '#6b4f54'), -10.2 + i * 1.02 + 0.5, 5.75, -5.2);
    a.rotation.x = 0.32;
  }
  lamp('#ffb765', 60, 15, -4, 3.4, -3.4);
  lamp('#ffb765', 26, 11, 5.6, 3.2, -3.6);
  for (const x of [-9, -5.5, -2, 1.6]) beam('#ffc27a', 1.4, 2.4, 4.6, x, 5.3, -5.6, 0.15);
  halo('#ffb765', 11, -4, 3.5, -5, 0.22);

  // 自動販売機
  const vm = canvas(40, 72, (g, w, h) => {
    g.fillStyle = '#4b6d78';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#cfe6dd';
    g.fillRect(4, 6, 32, 34);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ['#a65a55', '#5f8e80', '#c0a05a', '#6a78a0'][(r + i) % 4];
        g.fillRect(6 + i * 5, 9 + r * 11, 3, 7);
      }
    g.fillStyle = '#2f414b';
    g.fillRect(5, 54, 30, 10);
    g.fillStyle = '#e8d9a0';
    g.fillRect(28, 44, 7, 3);
  });
  box(2.5, 4.6, 1.8, plain('#46626c'), 9.5, 0.2, -4.9, 1);
  panel(2.4, 4.4, vm, 9.5, 2.45, -3.98, 0.75);
  lamp('#9fe0d8', 14, 8, 9.5, 2.6, -2.6);

  // れんが壁の通り
  box(20, 8, 3, mat('brick'), 20.5, 0, -7.8);
  box(20.4, 0.4, 3.4, plain('#57565e'), 20.5, 8, -7.8);
  for (const [x, w] of [
    [14.5, 0.9],
    [21, 1],
    [27, 0.75],
  ]) {
    const win = canvas(28, 32, (g) => {
      g.fillStyle = '#373a45';
      g.fillRect(0, 0, 28, 32);
      g.fillStyle = w > 0.8 ? '#e8b870' : '#5b6b80';
      g.fillRect(3, 3, 22, 26);
      g.fillStyle = '#373a45';
      g.fillRect(13, 3, 2, 26);
      g.fillRect(3, 15, 22, 2);
    });
    panel(2.1, 2.4, win, x, 5.4, -6.27, w > 0.8 ? 0.8 : 0.25);
    box(2.5, 0.2, 0.5, plain('#6b6a70'), x, 4, -6.1);
  }
  for (const x of [11.6, 24.2]) {
    cyl(0.17, 0.17, 8, plain('#59666b'), x, 0, -6);
    for (const y of [2, 5]) cyl(0.25, 0.25, 0.22, plain('#7c878a'), x, y, -6);
  }
  box(2, 1.4, 1, mat('metal'), 18, 2.3, -5.8);
  box(1.8, 1.1, 1, mat('wood'), 12.9, 0.22, -5.3, 1);
  // 洗濯もの
  const cloth = (kind, c, d) =>
    canvas(28, 30, (g) => {
      const b = (x, y, w, h, k = c) => {
        g.fillStyle = k;
        g.fillRect(x, y, w, h);
      };
      if (kind === 0) {
        b(6, 1, 16, 27);
        b(1, 2, 26, 9);
        b(11, 1, 6, 3, d);
        b(6, 25, 16, 2, d);
        b(6, 14, 16, 3, d);
      } else if (kind === 1) {
        b(5, 0, 18, 8);
        b(5, 5, 8, 24);
        b(15, 5, 8, 24);
        b(5, 0, 18, 2, d);
        b(12, 7, 1, 21, d);
      } else {
        b(3, 0, 22, 28);
        b(3, 4, 22, 2, d);
        b(3, 23, 22, 3, d);
      }
    });
  const line = (x0, x1, y, z) => {
    for (const x of [x0, x1]) cyl(0.09, 0.12, y + 0.4, plain('#5a4c48'), x, 0, z);
    const l = cyl(0.025, 0.025, x1 - x0, plain('#b9b3a8'), (x0 + x1) / 2, y - (x1 - x0) / 2, z);
    l.rotation.z = Math.PI / 2;
    const n = Math.floor((x1 - x0) / 1.9);
    for (let i = 0; i < n; i++) {
      const [c, d] = [
        ['#8d9aa0', '#66757e'],
        ['#a38a80', '#7a6361'],
        ['#8e8aa0', '#66627b'],
        ['#a09a82', '#7b765f'],
      ][i % 4];
      const p = panel(1.6, 1.75, cloth((i * 2) % 3, c, d), x0 + 1.1 + i * 1.9, y - 0.87, z, 0, {
        alpha: 1,
        cast: 1,
      });
      p.geometry.translate(0, -0.87, 0);
      p.position.y = y;
      p.userData.ph = i * 0.8;
      tickers.push((t) => {
        p.rotation.x = Math.sin(t * 1.3 + p.userData.ph) * 0.12;
      });
    }
  };
  line(13.4, 23.6, 3.9, -4.3);

  // 水たまり
  const puddle = (x, z, a, b) => {
    const m = new T.Mesh(
      new T.CircleGeometry(1, 28),
      new T.MeshStandardMaterial({
        color: '#33465c',
        roughness: 0.12,
        metalness: 0.55,
        transparent: true,
        opacity: 0.85,
        emissive: '#2a3a52',
        emissiveIntensity: 0.5,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.scale.set(a, b, 1);
    put(m, x, 0.015, z, 0);
    const r = [];
    for (let i = 0; i < 3; i++) {
      const q = new T.Mesh(
        new T.RingGeometry(0.93, 1, 32),
        new T.MeshBasicMaterial({ color: '#b9d4e0', transparent: true, depthWrite: false }),
      );
      q.rotation.x = -Math.PI / 2;
      q.position.set(x + (i - 1) * a * 0.4, 0.03, z + ((i % 2) - 0.5) * b * 0.5);
      scene.add(q);
      r.push(q);
    }
    tickers.push((t) =>
      r.forEach((q, i) => {
        const k = (t * 0.4 + i * 0.37) % 1;
        q.scale.setScalar(0.1 + k * b * 0.5);
        q.material.opacity = (1 - k) * 0.45;
      }),
    );
  };
  puddle(17.4, 1.5, 2.6, 1.5);
  puddle(3.5, 3.4, 1.7, 0.8);
  puddle(38, 2.6, 2, 1);
  puddle(20.8, -2.2, 1, 0.5);

  // ごみばこ・木箱・段ボール
  const can = (x, z) => {
    cyl(0.85, 0.72, 2, mat('metal'), x, 0, z, 1, 14);
    cyl(0.95, 0.95, 0.2, plain('#7a8a8c'), x, 2, z, 0, 14);
    cyl(0.2, 0.2, 0.2, plain('#7a8a8c'), x, 2.2, z);
  };
  can(25.5, -4.2);
  can(27.4, -4.4);
  box(1.7, 1.5, 1.6, mat('wood'), 29.8, 0.22, -4.8, 1);
  box(1.3, 1.1, 1.2, mat('wood'), 29.9, 1.72, -4.8);
  box(1.8, 1.5, 1.5, mat('card'), 11.7, 0, 4.6, 1);
  box(1.3, 1, 1.2, mat('card'), 11.5, 1.5, 4.7);
  const spill = (x, z, ry) => {
    const b = box(1.4, 1.1, 1.2, mat('card'), x, 0, z);
    b.rotation.y = ry;
    solids.push([x - 1.1, x + 1.1, z - 1, z + 1]);
  };
  spill(27.5, 4.3, 0.4);
  spill(36.2, -4, -0.3);
  // かたむいた洗濯かご（スタート地点）
  const bk = new T.Mesh(
    new T.CylinderGeometry(1.25, 1, 1.7, 16, 1, true),
    new T.MeshStandardMaterial({
      map: tex(
        canvas(64, 32, (g) => {
          for (let y = 0; y < 32; y += 4)
            for (let x = 0; x < 64; x += 4) {
              g.fillStyle = (x / 4 + y / 4) % 2 ? '#a9977c' : '#6e5d4f';
              g.fillRect(x, y, 4, 4);
            }
        }),
      ),
      side: T.DoubleSide,
      roughness: 1,
    }),
  );
  bk.rotation.z = Math.PI / 2 - 0.12;
  bk.rotation.y = 0.35;
  put(bk, -3.4, 1.15, -1.6);
  solids.push([-4.9, -1.9, -3.2, -0.2]);
  for (const [x, z, c] of [
    [-1.6, -1.5, '#8e95a0'],
    [-2, -0.4, '#9b8580'],
  ]) {
    const h = put(new T.Mesh(new T.SphereGeometry(0.55, 8, 5), plain(c)), x, 0.1, z);
    h.scale.set(1.3, 0.4, 1);
  }

  // 奥の建物と門
  box(16, 9.5, 3, mat('plaster'), 38.8, 0, -8);
  box(16.4, 0.5, 3.6, plain('#4f5560'), 38.8, 9.5, -8);
  const shut = box(6, 4.6, 0.3, mat('metal'), 37, 0.2, -6.4);
  shut.castShadow = false;
  box(6.6, 0.5, 0.8, plain('#5a5560'), 37, 4.8, -6.2);
  for (const [x, y] of [
    [43, 6],
    [34, 7],
  ])
    panel(
      2,
      2.2,
      canvas(28, 32, (g) => {
        g.fillStyle = '#333845';
        g.fillRect(0, 0, 28, 32);
        g.fillStyle = '#d9a86c';
        g.fillRect(3, 3, 22, 26);
        g.fillStyle = '#333845';
        g.fillRect(13, 3, 2, 26);
      }),
      x,
      y,
      -6.46,
      0.75,
    );
  const poster = canvas(48, 60, (g) => {
    g.fillStyle = '#d8ccb0';
    g.fillRect(0, 0, 48, 60);
    g.fillStyle = '#5a4a48';
    g.font = '9px DotGothic16, sans-serif';
    g.textAlign = 'center';
    g.fillText('さがしています', 24, 12, 44);
    g.fillStyle = '#f7efdc';
    g.fillRect(12, 17, 24, 27);
    for (let y = 0; y < 5; y++) {
      g.fillStyle = y % 2 ? '#e8dcc8' : '#b8505a';
      g.fillRect(19, 20 + y * 3, 9, 3);
    }
    g.fillStyle = '#b8505a';
    g.fillRect(19, 35, 16, 6);
    g.fillStyle = '#5a4a48';
    g.fillRect(9, 49, 30, 1);
    g.fillRect(13, 53, 22, 1);
  });
  panel(1.9, 2.4, poster, 31.9, 2.5, -5.55, 0.12);
  box(0.18, 3.6, 0.18, plain('#5a4c48'), 31, 0, -5.7);
  box(0.18, 3.6, 0.18, plain('#5a4c48'), 32.8, 0, -5.7);
  // 街灯
  const post = (x) => {
    cyl(0.1, 0.16, 6.4, plain('#3c4650'), x, 0, -4.6, 1);
    const a = box(0.12, 0.12, 1.7, plain('#3c4650'), x, 6.3, -3.9);
    a.castShadow = false;
    cyl(0.12, 0.5, 0.4, plain('#3c4650'), x, 5.95, -3.1);
    halo('#ffd9a0', 3.4, x, 5.85, -3.1, 0.75);
    beam('#ffd49a', 0.3, 2.7, 5.9, x, 5.9, -3.2, 0.2);
    lamp('#ffcf90', 46, 13, x, 5.4, -2.6);
  };
  post(12.4);
  post(33.6);
  // ネズミのひみつきち
  const cb = mat('card');
  box(5.6, 4.2, 3, cb, 46.4, 0, -4.6, 1);
  box(2.2, 2.4, 2.4, cb, 43, 0, -4.6, 1);
  box(2, 3, 2.2, cb, 49.8, 0, -4.5, 1);
  box(2.6, 1.8, 2, cb, 46.4, 4.2, -4.6);
  const hole = canvas(40, 40, (g) => {
    g.fillStyle = '#ffc46a';
    g.beginPath();
    g.arc(20, 22, 17, Math.PI, 0);
    g.fill();
    g.fillRect(3, 22, 34, 18);
    g.fillStyle = '#c9793e';
    g.fillRect(3, 32, 34, 8);
  });
  panel(2.3, 2.3, hole, 46.4, 1.15, -3.08, 1, { alpha: 1 });
  panel(4, 1, text('ひみつきち', 80, 20, 14, '#fff0c8', '#7a4a4e', '#c99a7a'), 46.4, 3.3, -3.05, 0.3);
  lamp('#ffac5e', 36, 11, 46.4, 2, -1.6);
  for (let i = 0; i < 15; i++) {
    const x = 41.6 + i * 0.7,
      y = 5.1 - Math.sin((i / 14) * Math.PI) * 0.9,
      c = ['#ffc36a', '#e88a7a', '#8fc7bd'][i % 3];
    const b = put(
      new T.Mesh(
        new T.SphereGeometry(0.09, 6, 5),
        new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.4 }),
      ),
      x,
      y,
      -2.7,
      0,
    );
    const h = halo(c, 0.9, x, y, -2.7, 0.5);
    tickers.push((t) => {
      h.material.opacity = 0.35 + 0.25 * Math.sin(t * 2 + i);
    });
  }
  // 公園への門
  for (const z of [-4.4, 4.8]) box(1, 4.4, 1, mat('brick'), 55, 0, z, 1);
  box(0.9, 0.5, 10, plain('#5b5a62'), 55, 4.4, 0.2);
  panel(3, 0.8, text('こうえん', 60, 16, 12, '#f0e4c4', '#4f6257', '#8b9c86'), 54, 3.6, -4.3, 0.3);
  const tree = (x, z, s) => {
    cyl(0.28 * s, 0.4 * s, 3.4 * s, mat('wood'), x, 0, z);
    for (const [a, b, c, r] of [
      [0, 4.2, 0, 1.7],
      [-1.1, 3.6, 0.4, 1.2],
      [1.1, 3.8, -0.2, 1.25],
      [0.2, 5.2, 0, 1.15],
    ]) {
      const m = put(
        new T.Mesh(new T.IcosahedronGeometry(r * s, 1), mat('leaf')),
        x + a * s,
        b * s,
        z + c * s,
      );
      m.rotation.set(a, b, c);
    }
  };
  tree(58.5, -4, 1.3);
  tree(62, -1, 1.5);
  tree(59.5, 6.5, 1.2);
  tree(64, 4, 1.4);
  tree(51.8, -8, 1.3);
  lamp('#c9d8a0', 18, 12, 59, 4, 0);

  // 遠景：夕やみの空と町のかげ
  const sky = new T.Mesh(
    new T.PlaneGeometry(190, 46),
    new T.MeshBasicMaterial({
      fog: false,
      map: tex(
        canvas(256, 128, (g, w, h) => {
          const cs = ['#39415f', '#4a4d6d', '#635a76', '#86697a', '#ad8078', '#c79a80'];
          for (let y = 0; y < h; y++) {
            const k = (y / h) * 5,
              i = Math.min(4, k | 0),
              f = k - i;
            for (let x = 0; x < w; x++) {
              g.fillStyle = cs[f > (((x + y * 2) % 4) + 0.5) / 4 ? i + 1 : i];
              g.fillRect(x, y, 1, 1);
            }
          }
          g.fillStyle = '#d8d3cc';
          for (let i = 0; i < 50; i++) g.fillRect((rnd() * w) | 0, (rnd() * 50) | 0, 1, 1);
        }),
      ),
    }),
  );
  sky.position.set(28, 14, -30);
  scene.add(sky);
  for (let i = 0; i < 22; i++) {
    const w = 4 + rnd() * 4,
      h = 9 + rnd() * 8;
    const c = canvas((w * 5) | 0, (h * 5) | 0, (g, W, H) => {
      g.fillStyle = i % 2 ? '#3b4159' : '#454863';
      g.fillRect(0, 0, W, H);
      for (let y = 4; y < H - 4; y += 7)
        for (let x = 3; x < W - 4; x += 6)
          if (rnd() < 0.4) {
            g.fillStyle = rnd() < 0.7 ? '#c99a6c' : '#7f8fa4';
            g.fillRect(x, y, 3, 3);
          }
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(c), fog: false }));
    m.position.set(-22 + i * 5 + rnd() * 2, h / 2 - 1, -18 - (i % 3) * 3);
    scene.add(m);
  }

  // 手前のぼけ
  for (const [x, w, h] of [
    [-9, 2, 1.1],
    [7.5, 1.3, 0.9],
    [21, 2.2, 0.8],
    [32, 1.4, 1.2],
    [42, 2, 0.7],
    [51, 1.6, 1],
  ])
    box(w, h, 1.2, x % 2 ? mat('card') : mat('wood'), x, 0, 7.4);
  const tuft = canvas(16, 12, (g) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#7d8a68' : '#5b6a58';
      const x = (1 + rnd() * 13) | 0,
        h = (4 + rnd() * 8) | 0;
      g.fillRect(x, 12 - h, 1, h);
      g.fillRect(x + (rnd() < 0.5 ? 1 : -1), 12 - h - 0, 1, 2);
    }
  });
  for (let i = 0; i < 46; i++)
    panel(1, 0.75, tuft, -10 + rnd() * 66, i % 2 ? 0.6 : 0.37, i % 2 ? -4.9 : 5.3 + rnd() * 3, 0, {
      alpha: 1,
    });
  for (const x of [6.8, 23, 40]) {
    const m = put(
      new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.04, 20), plain('#4c5057', { metalness: 0.3 })),
      x,
      0.02,
      1.2 - (x % 3),
    );
    m.castShadow = false;
    for (let i = -2; i < 3; i++)
      box(
        1.2 - Math.abs(i) * 0.15,
        0.03,
        0.1,
        plain('#6e7277'),
        x,
        0.035,
        m.position.z + i * 0.28,
      ).castShadow = false;
  }
}
