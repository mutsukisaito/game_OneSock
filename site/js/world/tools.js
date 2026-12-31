// 3Dの景色を作る道具（箱・円柱・絵を貼った板・光）。ステージごとの景色は street / park / roof / manor / home.js
import * as T from 'three';
// 短い名前の意味：g 絵を描く道具／w 幅／h 高さ／d 奥行き／m 材料（色や模様）／c 色または絵
// T は Three.js（3Dの絵を描くための、だれでも使える道具）
let seed = 7;
// 0〜1 の「でたらめな数」。いつも同じ順番で出るので、景色が毎回同じになる
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const PPU = 16; // 1ユニットあたりのドット数

// w × h ドットの紙を作り、draw で絵を描く
export function canvas(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  draw(g, w, h);
  return c;
}
// 絵を、3Dの物に貼れる「模様」に直す（repeat を付けると、くり返してならべる）
export function tex(c, repeat) {
  const t = new T.CanvasTexture(c);
  t.magFilter = T.NearestFilter;
  t.minFilter = repeat ? T.NearestMipmapLinearFilter : T.NearestFilter;
  t.generateMipmaps = !!repeat;
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
// shade … 色を k 倍の明るさにする／speckle … 少しざらざらした地の色でぬる
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, v * k)) | 0)})`;
};
const speckle = (g, w, h, base, amt = 0.12) => {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      g.fillStyle = shade(base, 1 + (rnd() - 0.5) * amt + (rnd() < 0.03 ? -0.12 : 0));
      g.fillRect(x, y, 1, 1);
    }
};

// 材料の模様。使うものだけ、その場で描く
// stone 石だたみ／brick れんが／plaster しっくいの壁／wood 木／card 段ボール／metal 金属
// litter 落ち葉の地面／tile かわら／slab 屋上の床／bark 木の皮／fall もみじ／leaf 木の葉
const TX = {
  stone: () =>
    canvas(64, 64, (g, w, h) => {
      speckle(g, w, h, '#5d5f66');
      for (let r = 0; r < 4; r++)
        for (let i = -1; i < 4; i++) {
          const x = i * 21 + (r % 2) * 10,
            y = r * 16;
          g.fillStyle = shade('#6d6c71', 0.82 + rnd() * 0.3);
          g.globalAlpha = 0.6;
          g.fillRect(x + 1, y + 1, 19, 14);
          g.globalAlpha = 1;
          g.fillStyle = '#3f414a';
          g.fillRect(x, y, 21, 1);
          g.fillRect(x, y, 1, 16);
          g.fillStyle = '#86837f';
          g.fillRect(x + 2, y + 1, 17, 1);
        }
      for (let i = 0; i < 150; i++) {
        g.fillStyle = rnd() < 0.5 ? '#494b54' : '#7f7d7c';
        g.fillRect((rnd() * 64) | 0, (rnd() * 64) | 0, 1 + rnd() * 2, 1);
      }
    }),
  brick: () =>
    canvas(48, 48, (g, w, h) => {
      speckle(g, w, h, '#4b4344');
      for (let r = 0; r < 8; r++)
        for (let i = -1; i < 4; i++) {
          const x = i * 16 + (r % 2) * 8,
            y = r * 6;
          g.fillStyle = shade(rnd() < 0.15 ? '#7d6a68' : '#7a5b55', 0.8 + rnd() * 0.3);
          g.fillRect(x + 1, y + 1, 15, 5);
          g.fillStyle = 'rgba(255,230,210,.13)';
          g.fillRect(x + 1, y + 1, 15, 1);
        }
    }),
  plaster: () =>
    canvas(64, 64, (g, w, h) => {
      speckle(g, w, h, '#718084', 0.07);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = 'rgba(50,60,68,.18)';
        g.fillRect((rnd() * 60) | 0, (rnd() * 30) | 0, 1 + rnd() * 3, 10 + rnd() * 24);
      }
    }),
  wood: () =>
    canvas(32, 32, (g, w, h) => {
      speckle(g, w, h, '#7a6455', 0.1);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#4a3b36';
        g.fillRect(0, i * 8, 32, 1);
        g.fillStyle = 'rgba(255,225,190,.16)';
        g.fillRect(0, i * 8 + 1, 32, 1);
        g.fillStyle = 'rgba(50,35,30,.35)';
        g.fillRect((rnd() * 20) | 0, i * 8 + 4, 8 + rnd() * 6, 1);
      }
    }),
  card: () =>
    canvas(32, 32, (g, w, h) => {
      speckle(g, w, h, '#92785d', 0.06);
      g.fillStyle = '#b09a78';
      g.fillRect(13, 0, 6, 32);
      g.fillStyle = 'rgba(60,40,30,.5)';
      g.fillRect(0, 0, 32, 1);
      g.fillRect(0, 31, 32, 1);
      g.fillRect(0, 0, 1, 32);
      g.fillRect(31, 0, 1, 32);
    }),
  metal: () =>
    canvas(32, 32, (g, w, h) => {
      speckle(g, w, h, '#5f7276', 0.05);
      for (let x = 0; x < 32; x += 4) {
        g.fillStyle = 'rgba(25,32,40,.4)';
        g.fillRect(x, 0, 1, 32);
        g.fillStyle = 'rgba(220,235,235,.14)';
        g.fillRect(x + 1, 0, 1, 32);
      }
    }),
  litter: () =>
    canvas(64, 64, (g, w, h) => {
      speckle(g, w, h, '#6f6a55', 0.16);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = ['#8a5a45', '#9c7048', '#7d5a48', '#a08254', '#5f6350', '#7b7a5c'][(rnd() * 6) | 0];
        g.fillRect((rnd() * 64) | 0, (rnd() * 64) | 0, 2, (1 + rnd() * 2) | 0);
      }
    }),
  ...Object.fromEntries(
    [
      ['tile', '#5f6377', '#4a4d61', '#7a7d8e'],
      ['tile2', '#7a625f', '#5e4a4c', '#957a72'],
    ].map(([n, c, d, l]) => [
      n,
      () =>
        canvas(64, 64, (g, w, h) => {
          speckle(g, w, h, c, 0.1);
          for (let r = 0; r < 4; r++)
            for (let i = -1; i < 5; i++) {
              const x = i * 16 + (r % 2) * 8,
                y = r * 16;
              g.fillStyle = shade(c, 0.9 + rnd() * 0.2);
              g.globalAlpha = 0.6;
              g.fillRect(x + 1, y + 1, 14, 13);
              g.globalAlpha = 1;
              g.fillStyle = d;
              g.fillRect(x, y, 1, 16);
              g.fillRect(x, y + 14, 16, 2);
              g.fillStyle = l;
              g.fillRect(x + 2, y + 1, 11, 1);
            }
        }),
    ]),
  ),
  slab: () =>
    canvas(64, 64, (g, w, h) => {
      speckle(g, w, h, '#77747e', 0.1);
      g.fillStyle = '#5c5a66';
      g.fillRect(0, 0, 64, 1);
      g.fillRect(0, 0, 1, 64);
      g.fillRect(32, 0, 1, 64);
      g.fillRect(0, 32, 64, 1);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = 'rgba(50,46,60,.2)';
        g.fillRect((rnd() * 60) | 0, (rnd() * 60) | 0, 2 + rnd() * 7, 1 + rnd() * 2);
      }
    }),
  bark: () =>
    canvas(32, 32, (g, w, h) => {
      speckle(g, w, h, '#5f4d47', 0.14);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = i % 2 ? '#463835' : '#7a655a';
        g.fillRect((rnd() * 32) | 0, (rnd() * 26) | 0, 1, 3 + rnd() * 6);
      }
    }),
  ...Object.fromEntries(
    [
      ['fall', ['#95644a', '#aa7c50', '#7a5142', '#b3925f']],
      ['fall2', ['#a08150', '#b59a66', '#806843', '#8f7250']],
      ['fall3', ['#85564f', '#9b6a58', '#684642', '#a97d60']],
    ].map(([n, c]) => [
      n,
      () =>
        canvas(32, 32, (g, w, h) => {
          speckle(g, w, h, c[0], 0.22);
          for (let i = 0; i < 110; i++) {
            g.fillStyle = c[(rnd() * 4) | 0];
            g.fillRect((rnd() * 32) | 0, (rnd() * 32) | 0, 2, 2);
          }
        }),
    ]),
  ),
  leaf: () =>
    canvas(32, 32, (g, w, h) => {
      speckle(g, w, h, '#4b5a52', 0.3);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = ['#5e6d5a', '#6f7a60', '#3a4846', '#7d7358'][(rnd() * 4) | 0];
        g.fillRect((rnd() * 32) | 0, (rnd() * 32) | 0, 2, 2);
      }
    }),
};

// 景色を1つ作る。low は軽くするか、build は中身を作る関数（buildStreet など）
export function makeWorld(low, build) {
  seed = 7;
  // mats 作った材料（使い回す）／solids 通りぬけられない場所／tickers 毎回動かすもの
  const scene = new T.Scene();
  const mats = {},
    solids = [],
    tickers = [];
  // mat … 模様のある材料／plain … 1色の材料
  const mat = (n) => (mats[n] ??= new T.MeshStandardMaterial({ map: tex(TX[n](), 1), roughness: 0.92 }));
  const plain = (c, o = {}) =>
    (mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }));
  // 作った物 m を、(x, y, z) に置く
  const put = (m, x, y, z, cast = 1) => {
    m.position.set(x, y, z);
    m.castShadow = !!cast;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  // 箱を置く。solid を付けると、通りぬけられなくなる
  const box = (w, h, d, m, x, y, z, solid) => {
    const g = new T.BoxGeometry(w, h, d),
      uv = g.attributes.uv,
      img = m.map?.image;
    if (img)
      for (let f = 0; f < 6; f++) {
        const [a, b] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h];
        for (let i = f * 4; i < f * 4 + 4; i++)
          uv.setXY(i, (uv.getX(i) * a * PPU) / img.width, (uv.getY(i) * b * PPU) / img.height);
      }
    if (solid) solids.push([x - w / 2 - 0.45, x + w / 2 + 0.45, z - d / 2 - 0.4, z + d / 2 + 0.4]);
    return put(new T.Mesh(g, m), x, y + h / 2, z);
  };
  // 円柱を置く（r1 上の太さ、r2 下の太さ、seg 角の数）
  const cyl = (r1, r2, h, m, x, y, z, solid, seg = 10) => {
    if (solid) solids.push([x - r2 - 0.4, x + r2 + 0.4, z - r2 - 0.35, z + r2 + 0.35]);
    return put(new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m), x, y + h / 2, z);
  };
  const panel = (w, h, c, x, y, z, glow = 0, o = {}) => {
    // 絵を貼った板
    const t = tex(c);
    const m = new T.MeshStandardMaterial({
      map: t,
      roughness: 0.8,
      transparent: !!o.alpha,
      alphaTest: o.alpha ? 0.4 : 0,
      side: T.DoubleSide,
      ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}),
    });
    return put(new T.Mesh(new T.PlaneGeometry(w, h, o.seg || 1, 1), m), x, y, z, o.cast);
  };
  // ぼんやりした丸い光の絵
  const glowTex = tex(
    canvas(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.3, 'rgba(255,255,255,.35)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }),
  );
  glowTex.magFilter = glowTex.minFilter = T.LinearFilter;
  // ぼんやりした光を置く（s 大きさ、o こさ）
  const halo = (c, s, x, y, z, o = 0.5) => {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: c,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: o,
        fog: false,
      }),
    );
    m.scale.setScalar(s);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  // ななめにさす光の絵
  const beamTex = tex(
    canvas(32, 64, (g) => {
      const d = g.createImageData(32, 64);
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 32; x++) {
          const i = (y * 32 + x) * 4,
            e = Math.min(1, Math.min(x, 31 - x) / 9);
          d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
          d.data[i + 3] = 255 * e * (1 - y / 63) ** 1.4;
        }
      g.putImageData(d, 0, 0);
    }),
  );
  beamTex.magFilter = T.LinearFilter;
  // ななめにさす光を置く（top 上の幅、bot 下の幅、h 長さ）
  const beam = (c, top, bot, h, x, y, z, o = 0.2) => {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([-top, 0, 0, top, 0, 0, -bot, -h, 1.5, bot, -h, 1.5], 3),
    );
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 2, 1, 2, 3, 1]);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        map: beamTex,
        color: c,
        transparent: true,
        opacity: o,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
      }),
    );
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  // まわりを照らす明かりを置く（i 強さ、dist とどく距離）
  const lamp = (c, i, dist, x, y, z) => {
    const l = new T.PointLight(c, i, dist, 1.6);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  // 文字の書かれた絵（かんばん用）
  const text = (s, w, h, size, fg, bg, line) =>
    canvas(w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      if (line) {
        g.strokeStyle = line;
        g.lineWidth = 2;
        g.strokeRect(2, 2, w - 4, h - 4);
      }
      g.fillStyle = fg;
      g.font = `${size}px DotGothic16, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      s.split('\n').forEach((t, i, a) =>
        g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * size * 1.15 + 1),
      );
    });

  // 光
  const sun = new T.DirectionalLight('#c8cdf2', 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  // ここで、ステージごとの中身を作る
  const extra = build({
    glowTex,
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
    sun,
    low,
  });

  // ただよう ほこり
  const n = low ? 60 : 150,
    dp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) dp.set([rnd() * 36 - 18, rnd() * 7, rnd() * 11 - 5], i * 3);
  const dg = new T.BufferGeometry();
  dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dust = new T.Points(
    dg,
    new T.PointsMaterial({
      size: 0.16,
      map: glowTex,
      color: '#ffdca8',
      transparent: true,
      opacity: 0.75,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);

  // update は毎回の描き直しで呼ばれ、光とほこりを動かす（t 時刻、fx カメラの左右の位置）
  return {
    ...extra,
    scene,
    sun,
    solids,
    halo,
    glowTex,
    update(t, fx) {
      tickers.forEach((f) => f(t, fx));
      sun.position.set(fx - 7, 17, 11);
      sun.target.position.set(fx, 0, -1);
      dust.position.x = fx;
      for (let i = 0; i < n; i++) {
        dp[i * 3 + 1] += 0.003;
        dp[i * 3] += Math.sin(t * 0.5 + i) * 0.003;
        if (dp[i * 3 + 1] > 7) dp[i * 3 + 1] = 0;
      }
      dg.attributes.position.needsUpdate = true;
    },
  };
}
