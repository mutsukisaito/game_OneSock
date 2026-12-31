// 3D背景の道具と、第1章「コインランドリーのうらろじ」の景色（第2章は park.js）、HD-2D風の描画（被写界深度・光のにじみ・色調整）
import * as THREE from 'three';
const T = THREE;
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PPU = 16; // 1ユニットあたりのドット数

function canvas(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; draw(g, w, h); return c;
}
export function tex(c, repeat) {
  const t = new T.CanvasTexture(c);
  t.magFilter = T.NearestFilter; t.minFilter = repeat ? T.NearestMipmapLinearFilter : T.NearestFilter; t.generateMipmaps = !!repeat;
  t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, v * k)) | 0)})`; };
const speckle = (g, w, h, base, amt = .12) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = shade(base, 1 + (rnd() - .5) * amt + (rnd() < .03 ? -.12 : 0)); g.fillRect(x, y, 1, 1); } };

const TX = {
  stone: () => canvas(64, 64, (g, w, h) => { speckle(g, w, h, '#5d5f66'); for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) {
    const x = i * 21 + (r % 2) * 10, y = r * 16; g.fillStyle = shade('#6d6c71', .82 + rnd() * .3); g.globalAlpha = .6; g.fillRect(x + 1, y + 1, 19, 14); g.globalAlpha = 1;
    g.fillStyle = '#3f414a'; g.fillRect(x, y, 21, 1); g.fillRect(x, y, 1, 16); g.fillStyle = '#86837f'; g.fillRect(x + 2, y + 1, 17, 1); } for (let i = 0; i < 150; i++) { g.fillStyle = rnd() < .5 ? '#494b54' : '#7f7d7c'; g.fillRect(rnd() * 64 | 0, rnd() * 64 | 0, 1 + rnd() * 2, 1); } }),
  brick: () => canvas(48, 48, (g, w, h) => { speckle(g, w, h, '#4b4344'); for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) {
    const x = i * 16 + (r % 2) * 8, y = r * 6; g.fillStyle = shade(rnd() < .15 ? '#7d6a68' : '#7a5b55', .8 + rnd() * .3); g.fillRect(x + 1, y + 1, 15, 5); g.fillStyle = 'rgba(255,230,210,.13)'; g.fillRect(x + 1, y + 1, 15, 1); } }),
  plaster: () => canvas(64, 64, (g, w, h) => { speckle(g, w, h, '#718084', .07); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(50,60,68,.18)'; g.fillRect(rnd() * 60 | 0, rnd() * 30 | 0, 1 + rnd() * 3, 10 + rnd() * 24); } }),
  wood: () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, '#7a6455', .1); for (let i = 0; i < 4; i++) { g.fillStyle = '#4a3b36'; g.fillRect(0, i * 8, 32, 1); g.fillStyle = 'rgba(255,225,190,.16)'; g.fillRect(0, i * 8 + 1, 32, 1); g.fillStyle = 'rgba(50,35,30,.35)'; g.fillRect(rnd() * 20 | 0, i * 8 + 4, 8 + rnd() * 6, 1); } }),
  card: () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, '#92785d', .06); g.fillStyle = '#b09a78'; g.fillRect(13, 0, 6, 32); g.fillStyle = 'rgba(60,40,30,.5)'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 31, 32, 1); g.fillRect(0, 0, 1, 32); g.fillRect(31, 0, 1, 32); }),
  metal: () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, '#5f7276', .05); for (let x = 0; x < 32; x += 4) { g.fillStyle = 'rgba(25,32,40,.4)'; g.fillRect(x, 0, 1, 32); g.fillStyle = 'rgba(220,235,235,.14)'; g.fillRect(x + 1, 0, 1, 32); } }),
  litter: () => canvas(64, 64, (g, w, h) => { speckle(g, w, h, '#6f6a55', .16); for (let i = 0; i < 420; i++) { g.fillStyle = ['#8a5a45', '#9c7048', '#7d5a48', '#a08254', '#5f6350', '#7b7a5c'][rnd() * 6 | 0]; g.fillRect(rnd() * 64 | 0, rnd() * 64 | 0, 2, 1 + rnd() * 2 | 0); } }),
  ...Object.fromEntries([['tile', '#5f6377', '#4a4d61', '#7a7d8e'], ['tile2', '#7a625f', '#5e4a4c', '#957a72']].map(([n, c, d, l]) => [n, () => canvas(64, 64, (g, w, h) => { speckle(g, w, h, c, .1); for (let r = 0; r < 4; r++) for (let i = -1; i < 5; i++) { const x = i * 16 + (r % 2) * 8, y = r * 16; g.fillStyle = shade(c, .9 + rnd() * .2); g.globalAlpha = .6; g.fillRect(x + 1, y + 1, 14, 13); g.globalAlpha = 1; g.fillStyle = d; g.fillRect(x, y, 1, 16); g.fillRect(x, y + 14, 16, 2); g.fillStyle = l; g.fillRect(x + 2, y + 1, 11, 1); } })])),
  slab: () => canvas(64, 64, (g, w, h) => { speckle(g, w, h, '#77747e', .1); g.fillStyle = '#5c5a66'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64); g.fillRect(32, 0, 1, 64); g.fillRect(0, 32, 64, 1); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(50,46,60,.2)'; g.fillRect(rnd() * 60 | 0, rnd() * 60 | 0, 2 + rnd() * 7, 1 + rnd() * 2); } }),
  bark: () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, '#5f4d47', .14); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#463835' : '#7a655a'; g.fillRect(rnd() * 32 | 0, rnd() * 26 | 0, 1, 3 + rnd() * 6); } }),
  ...Object.fromEntries([['fall', ['#95644a', '#aa7c50', '#7a5142', '#b3925f']], ['fall2', ['#a08150', '#b59a66', '#806843', '#8f7250']], ['fall3', ['#85564f', '#9b6a58', '#684642', '#a97d60']]].map(([n, c]) => [n, () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, c[0], .22); for (let i = 0; i < 110; i++) { g.fillStyle = c[rnd() * 4 | 0]; g.fillRect(rnd() * 32 | 0, rnd() * 32 | 0, 2, 2); } })])),
  leaf: () => canvas(32, 32, (g, w, h) => { speckle(g, w, h, '#4b5a52', .3); for (let i = 0; i < 90; i++) { g.fillStyle = ['#5e6d5a', '#6f7a60', '#3a4846', '#7d7358'][rnd() * 4 | 0]; g.fillRect(rnd() * 32 | 0, rnd() * 32 | 0, 2, 2); } }),
};

export function makeWorld(low, build = buildStreet) {
  seed = 7; const scene = new T.Scene();
  const mats = {}, solids = [], tickers = [];
  const mat = n => mats[n] ??= new T.MeshStandardMaterial({ map: tex(TX[n](), 1), roughness: .92 });
  const plain = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .85, ...o });
  const put = (m, x, y, z, cast = 1) => { m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; scene.add(m); return m; };
  const box = (w, h, d, m, x, y, z, solid) => {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, img = m.map?.image;
    if (img) for (let f = 0; f < 6; f++) { const [a, b] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h]; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a * PPU / img.width, uv.getY(i) * b * PPU / img.height); }
    if (solid) solids.push([x - w / 2 - .45, x + w / 2 + .45, z - d / 2 - .4, z + d / 2 + .4]);
    return put(new T.Mesh(g, m), x, y + h / 2, z);
  };
  const cyl = (r1, r2, h, m, x, y, z, solid, seg = 10) => { if (solid) solids.push([x - r2 - .4, x + r2 + .4, z - r2 - .35, z + r2 + .35]); return put(new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m), x, y + h / 2, z); };
  const panel = (w, h, c, x, y, z, glow = 0, o = {}) => { // 絵を貼った板
    const t = tex(c); const m = new T.MeshStandardMaterial({ map: t, roughness: .8, transparent: !!o.alpha, alphaTest: o.alpha ? .4 : 0, side: T.DoubleSide, ...(glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow } : {}) });
    return put(new T.Mesh(new T.PlaneGeometry(w, h, o.seg || 1, 1), m), x, y, z, o.cast);
  };
  const glowTex = tex(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  glowTex.magFilter = glowTex.minFilter = T.LinearFilter;
  const halo = (c, s, x, y, z, o = .5) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, blending: T.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); m.scale.setScalar(s); m.position.set(x, y, z); scene.add(m); return m; };
  const beamTex = tex(canvas(32, 64, g => { const d = g.createImageData(32, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const i = (y * 32 + x) * 4, e = Math.min(1, Math.min(x, 31 - x) / 9); d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * e * (1 - y / 63) ** 1.4; } g.putImageData(d, 0, 0); }));
  beamTex.magFilter = T.LinearFilter;
  const beam = (c, top, bot, h, x, y, z, o = .2) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-top, 0, 0, top, 0, 0, -bot, -h, 1.5, bot, -h, 1.5], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 2, 3, 1]);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: beamTex, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.set(x, y, z); scene.add(m); return m; };
  const lamp = (c, i, dist, x, y, z) => { const l = new T.PointLight(c, i, dist, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
  const text = (s, w, h, size, fg, bg, line) => canvas(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); } g.fillStyle = fg; g.font = `${size}px DotGothic16, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; s.split('\n').forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * size * 1.15 + 1)); });

  // 光
  const sun = new T.DirectionalLight('#c8cdf2', 1.7); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -12, near: 1, far: 50 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; scene.add(sun, sun.target);

  const extra = build({ glowTex, scene, solids, tickers, mat, plain, put, box, cyl, panel, halo, beam, lamp, text, canvas, tex, rnd, sun, low });

  // ただよう ほこり
  const n = low ? 60 : 150, dp = new Float32Array(n * 3); for (let i = 0; i < n; i++) dp.set([rnd() * 36 - 18, rnd() * 7, rnd() * 11 - 5], i * 3);
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const dust = new T.Points(dg, new T.PointsMaterial({ size: .16, map: glowTex, color: '#ffdca8', transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);

  return { ...extra, scene, sun, solids, halo, glowTex,
    update(t, fx) { tickers.forEach(f => f(t, fx)); sun.position.set(fx - 7, 17, 11); sun.target.position.set(fx, 0, -1); dust.position.x = fx;
      for (let i = 0; i < n; i++) { dp[i * 3 + 1] += .003; dp[i * 3] += Math.sin(t * .5 + i) * .003; if (dp[i * 3 + 1] > 7) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; } };
}

function buildStreet({ scene, solids, tickers, mat, plain, put, box, cyl, panel, halo, beam, lamp, text, sun, low }) {
  scene.background = new T.Color('#2c3244'); scene.fog = new T.Fog('#3a3f55', 22, 52); scene.add(new T.HemisphereLight('#9db2dc', '#6b5148', 1.25));
  // 地面
  const gm = mat('stone'); gm.map.repeat.set(100 * PPU / 64, 34 * PPU / 64);
  const ground = put(new T.Mesh(new T.PlaneGeometry(100, 34), gm), 28, 0, 2, 0); ground.rotation.x = -Math.PI / 2;
  box(92, .22, 1.3, plain('#74757a'), 28, 0, -5.4); // 縁石

  // コインランドリー
  box(21, 9, 4, mat('plaster'), -1.5, 0, -8); box(21.6, .6, 5, plain('#4c5a63'), -1.5, 9, -8);
  box(21, 1, .25, mat('brick'), -1.5, 0, -5.95);
  const wash = canvas(224, 72, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffdfa0'); s.addColorStop(1, '#d99a62'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const x = 6 + i * 27; g.fillStyle = '#c9bda8'; g.fillRect(x, 26, 24, 40); g.fillStyle = '#eee2c8'; g.fillRect(x, 26, 24, 7); g.fillStyle = '#7b6a63'; g.fillRect(x + 23, 26, 1, 40); g.fillStyle = ['#b85a50', '#5f8a8a', '#c49a4a'][i % 3]; g.fillRect(x + 3, 28, 4, 3); g.fillStyle = '#6a6260'; g.fillRect(x + 15, 28, 6, 3);
      g.fillStyle = '#8d8178'; g.beginPath(); g.arc(x + 12, 49, 10, 0, 7); g.fill(); g.fillStyle = '#4d5a66'; g.beginPath(); g.arc(x + 12, 49, 7.5, 0, 7); g.fill(); g.fillStyle = ['#9c6a6a', '#6d8794', '#a89066', '#76876f'][i % 4]; g.beginPath(); g.arc(x + 11, 51, 5, 0, 7); g.fill(); g.fillStyle = '#cfe0e0'; g.fillRect(x + 8, 43, 4, 2); }
    g.fillStyle = '#8a5f45'; g.fillRect(0, 66, w, 6); g.fillStyle = '#fff3cf'; for (let i = 0; i < 5; i++) g.fillRect(14 + i * 44, 5, 26, 3);
    g.fillStyle = '#39434c'; for (const x of [0, 55, 111, 167, 222]) g.fillRect(x, 0, 3, h); g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 19, w, 2); });
  panel(14, 4.5, wash, -3.6, 3.35, -5.93, .95);
  const door = canvas(48, 88, (g, w, h) => { g.fillStyle = '#39434c'; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffd894'); s.addColorStop(1, '#b97c52'); g.fillStyle = s; g.fillRect(4, 4, 40, 78); g.fillStyle = '#39434c'; g.fillRect(4, 50, 40, 3); g.fillStyle = '#6a4b3f'; g.fillRect(38, 40, 3, 10); });
  panel(3, 5.5, door, 5.9, 2.95, -5.92, .9);
  panel(11, 1.5, text('コインランドリー', 176, 24, 17, '#ffeec4', '#33525a', '#7ba0a0'), -3.6, 7, -5.8, .85);
  for (let i = 0; i < 14; i++) { const a = box(1.02, .12, 1.7, plain(i % 2 ? '#a39d92' : '#6b4f54'), -10.2 + i * 1.02 + .5, 5.75, -5.2); a.rotation.x = .32; }
  lamp('#ffb765', 60, 15, -4, 3.4, -3.4); lamp('#ffb765', 26, 11, 5.6, 3.2, -3.6);
  for (const x of [-9, -5.5, -2, 1.6]) beam('#ffc27a', 1.4, 2.4, 4.6, x, 5.3, -5.6, .15);
  halo('#ffb765', 11, -4, 3.5, -5, .22);

  // 自動販売機
  const vm = canvas(40, 72, (g, w, h) => { g.fillStyle = '#4b6d78'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfe6dd'; g.fillRect(4, 6, 32, 34); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { g.fillStyle = ['#a65a55', '#5f8e80', '#c0a05a', '#6a78a0'][(r + i) % 4]; g.fillRect(6 + i * 5, 9 + r * 11, 3, 7); } g.fillStyle = '#2f414b'; g.fillRect(5, 54, 30, 10); g.fillStyle = '#e8d9a0'; g.fillRect(28, 44, 7, 3); });
  box(2.5, 4.6, 1.8, plain('#46626c'), 9.5, .2, -4.9, 1); panel(2.4, 4.4, vm, 9.5, 2.45, -3.98, .75); lamp('#9fe0d8', 14, 8, 9.5, 2.6, -2.6);

  // れんが壁の通り
  box(20, 8, 3, mat('brick'), 20.5, 0, -7.8); box(20.4, .4, 3.4, plain('#57565e'), 20.5, 8, -7.8);
  for (const [x, w] of [[14.5, .9], [21, 1], [27, .75]]) { const win = canvas(28, 32, g => { g.fillStyle = '#373a45'; g.fillRect(0, 0, 28, 32); g.fillStyle = w > .8 ? '#e8b870' : '#5b6b80'; g.fillRect(3, 3, 22, 26); g.fillStyle = '#373a45'; g.fillRect(13, 3, 2, 26); g.fillRect(3, 15, 22, 2); }); panel(2.1, 2.4, win, x, 5.4, -6.27, w > .8 ? .8 : .25); box(2.5, .2, .5, plain('#6b6a70'), x, 4, -6.1); }
  for (const x of [11.6, 24.2]) { cyl(.17, .17, 8, plain('#59666b'), x, 0, -6); for (const y of [2, 5]) cyl(.25, .25, .22, plain('#7c878a'), x, y, -6); }
  box(2, 1.4, 1, mat('metal'), 18, 2.3, -5.8); box(1.8, 1.1, 1, mat('wood'), 12.9, .22, -5.3, 1);
  // 洗濯もの
  const cloth = (kind, c, d) => canvas(28, 30, g => { const b = (x, y, w, h, k = c) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; if (kind === 0) { b(6, 1, 16, 27); b(1, 2, 26, 9); b(11, 1, 6, 3, d); b(6, 25, 16, 2, d); b(6, 14, 16, 3, d); } else if (kind === 1) { b(5, 0, 18, 8); b(5, 5, 8, 24); b(15, 5, 8, 24); b(5, 0, 18, 2, d); b(12, 7, 1, 21, d); } else { b(3, 0, 22, 28); b(3, 4, 22, 2, d); b(3, 23, 22, 3, d); } });
  const line = (x0, x1, y, z) => { for (const x of [x0, x1]) cyl(.09, .12, y + .4, plain('#5a4c48'), x, 0, z); const l = cyl(.025, .025, x1 - x0, plain('#b9b3a8'), (x0 + x1) / 2, y - (x1 - x0) / 2, z); l.rotation.z = Math.PI / 2;
    const n = Math.floor((x1 - x0) / 1.9); for (let i = 0; i < n; i++) { const [c, d] = [['#8d9aa0', '#66757e'], ['#a38a80', '#7a6361'], ['#8e8aa0', '#66627b'], ['#a09a82', '#7b765f']][i % 4]; const p = panel(1.6, 1.75, cloth((i * 2) % 3, c, d), x0 + 1.1 + i * 1.9, y - .87, z, 0, { alpha: 1, cast: 1 }); p.geometry.translate(0, -.87, 0); p.position.y = y; p.userData.ph = i * .8; tickers.push(t => { p.rotation.x = Math.sin(t * 1.3 + p.userData.ph) * .12; }); } };
  line(13.4, 23.6, 3.9, -4.3);

  // 水たまり
  const puddle = (x, z, a, b) => { const m = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshStandardMaterial({ color: '#33465c', roughness: .12, metalness: .55, transparent: true, opacity: .85, emissive: '#2a3a52', emissiveIntensity: .5 })); m.rotation.x = -Math.PI / 2; m.scale.set(a, b, 1); put(m, x, .015, z, 0);
    const r = []; for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.RingGeometry(.93, 1, 32), new T.MeshBasicMaterial({ color: '#b9d4e0', transparent: true, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.position.set(x + (i - 1) * a * .4, .03, z + (i % 2 - .5) * b * .5); scene.add(q); r.push(q); } tickers.push(t => r.forEach((q, i) => { const k = (t * .4 + i * .37) % 1; q.scale.setScalar(.1 + k * b * .5); q.material.opacity = (1 - k) * .45; })); };
  puddle(17.4, 1.5, 2.6, 1.5); puddle(3.5, 3.4, 1.7, .8); puddle(38, 2.6, 2, 1); puddle(20.8, -2.2, 1, .5);

  // ごみばこ・木箱・段ボール
  const can = (x, z) => { cyl(.85, .72, 2, mat('metal'), x, 0, z, 1, 14); cyl(.95, .95, .2, plain('#7a8a8c'), x, 2, z, 0, 14); cyl(.2, .2, .2, plain('#7a8a8c'), x, 2.2, z); };
  can(25.5, -4.2); can(27.4, -4.4); box(1.7, 1.5, 1.6, mat('wood'), 29.8, .22, -4.8, 1); box(1.3, 1.1, 1.2, mat('wood'), 29.9, 1.72, -4.8);
  box(1.8, 1.5, 1.5, mat('card'), 11.7, 0, 4.6, 1); box(1.3, 1, 1.2, mat('card'), 11.5, 1.5, 4.7);
  const spill = (x, z, ry) => { const b = box(1.4, 1.1, 1.2, mat('card'), x, 0, z); b.rotation.y = ry; solids.push([x - 1.1, x + 1.1, z - 1, z + 1]); }; spill(27.5, 4.3, .4); spill(36.2, -4, -.3);
  // かたむいた洗濯かご（スタート地点）
  const bk = new T.Mesh(new T.CylinderGeometry(1.25, 1, 1.7, 16, 1, true), new T.MeshStandardMaterial({ map: tex(canvas(64, 32, (g) => { for (let y = 0; y < 32; y += 4) for (let x = 0; x < 64; x += 4) { g.fillStyle = (x / 4 + y / 4) % 2 ? '#a9977c' : '#6e5d4f'; g.fillRect(x, y, 4, 4); } })), side: T.DoubleSide, roughness: 1 })); bk.rotation.z = Math.PI / 2 - .12; bk.rotation.y = .35; put(bk, -3.4, 1.15, -1.6); solids.push([-4.9, -1.9, -3.2, -.2]);
  for (const [x, z, c] of [[-1.6, -1.5, '#8e95a0'], [-2, -.4, '#9b8580']]) { const h = put(new T.Mesh(new T.SphereGeometry(.55, 8, 5), plain(c)), x, .1, z); h.scale.set(1.3, .4, 1); }

  // 奥の建物と門
  box(16, 9.5, 3, mat('plaster'), 38.8, 0, -8); box(16.4, .5, 3.6, plain('#4f5560'), 38.8, 9.5, -8);
  const shut = box(6, 4.6, .3, mat('metal'), 37, .2, -6.4); shut.castShadow = false; box(6.6, .5, .8, plain('#5a5560'), 37, 4.8, -6.2);
  for (const [x, y] of [[43, 6], [34, 7]]) panel(2, 2.2, canvas(28, 32, g => { g.fillStyle = '#333845'; g.fillRect(0, 0, 28, 32); g.fillStyle = '#d9a86c'; g.fillRect(3, 3, 22, 26); g.fillStyle = '#333845'; g.fillRect(13, 3, 2, 26); }), x, y, -6.46, .75);
  const poster = canvas(48, 60, g => { g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, 48, 60); g.fillStyle = '#5a4a48'; g.font = '9px DotGothic16, sans-serif'; g.textAlign = 'center'; g.fillText('さがしています', 24, 12, 44); g.fillStyle = '#f7efdc'; g.fillRect(12, 17, 24, 27); for (let y = 0; y < 5; y++) { g.fillStyle = y % 2 ? '#e8dcc8' : '#b8505a'; g.fillRect(19, 20 + y * 3, 9, 3); } g.fillStyle = '#b8505a'; g.fillRect(19, 35, 16, 6); g.fillStyle = '#5a4a48'; g.fillRect(9, 49, 30, 1); g.fillRect(13, 53, 22, 1); });
  panel(1.9, 2.4, poster, 31.9, 2.5, -5.55, .12); box(.18, 3.6, .18, plain('#5a4c48'), 31, 0, -5.7); box(.18, 3.6, .18, plain('#5a4c48'), 32.8, 0, -5.7);
  // 街灯
  const post = x => { cyl(.1, .16, 6.4, plain('#3c4650'), x, 0, -4.6, 1); const a = box(.12, .12, 1.7, plain('#3c4650'), x, 6.3, -3.9); a.castShadow = false; cyl(.12, .5, .4, plain('#3c4650'), x, 5.95, -3.1); halo('#ffd9a0', 3.4, x, 5.85, -3.1, .75); beam('#ffd49a', .3, 2.7, 5.9, x, 5.9, -3.2, .2); lamp('#ffcf90', 46, 13, x, 5.4, -2.6); };
  post(12.4); post(33.6);
  // ネズミのひみつきち
  const cb = mat('card'); box(5.6, 4.2, 3, cb, 46.4, 0, -4.6, 1); box(2.2, 2.4, 2.4, cb, 43, 0, -4.6, 1); box(2, 3, 2.2, cb, 49.8, 0, -4.5, 1); box(2.6, 1.8, 2, cb, 46.4, 4.2, -4.6);
  const hole = canvas(40, 40, g => { g.fillStyle = '#ffc46a'; g.beginPath(); g.arc(20, 22, 17, Math.PI, 0); g.fill(); g.fillRect(3, 22, 34, 18); g.fillStyle = '#c9793e'; g.fillRect(3, 32, 34, 8); }); panel(2.3, 2.3, hole, 46.4, 1.15, -3.08, 1, { alpha: 1 });
  panel(4, 1, text('ひみつきち', 80, 20, 14, '#fff0c8', '#7a4a4e', '#c99a7a'), 46.4, 3.3, -3.05, .3); lamp('#ffac5e', 36, 11, 46.4, 2, -1.6);
  for (let i = 0; i < 15; i++) { const x = 41.6 + i * .7, y = 5.1 - Math.sin(i / 14 * Math.PI) * .9, c = ['#ffc36a', '#e88a7a', '#8fc7bd'][i % 3]; const b = put(new T.Mesh(new T.SphereGeometry(.09, 6, 5), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.4 })), x, y, -2.7, 0); const h = halo(c, .9, x, y, -2.7, .5); tickers.push(t => { h.material.opacity = .35 + .25 * Math.sin(t * 2 + i); }); }
  // 公園への門
  for (const z of [-4.4, 4.8]) box(1, 4.4, 1, mat('brick'), 55, 0, z, 1); box(.9, .5, 10, plain('#5b5a62'), 55, 4.4, .2);
  panel(3, .8, text('こうえん', 60, 16, 12, '#f0e4c4', '#4f6257', '#8b9c86'), 54, 3.6, -4.3, .3);
  const tree = (x, z, s) => { cyl(.28 * s, .4 * s, 3.4 * s, mat('wood'), x, 0, z); for (const [a, b, c, r] of [[0, 4.2, 0, 1.7], [-1.1, 3.6, .4, 1.2], [1.1, 3.8, -.2, 1.25], [.2, 5.2, 0, 1.15]]) { const m = put(new T.Mesh(new T.IcosahedronGeometry(r * s, 1), mat('leaf')), x + a * s, b * s, z + c * s); m.rotation.set(a, b, c); } };
  tree(58.5, -4, 1.3); tree(62, -1, 1.5); tree(59.5, 6.5, 1.2); tree(64, 4, 1.4); tree(51.8, -8, 1.3); lamp('#c9d8a0', 18, 12, 59, 4, 0);

  // 遠景：夕やみの空と町のかげ
  const sky = new T.Mesh(new T.PlaneGeometry(190, 46), new T.MeshBasicMaterial({ fog: false, map: tex(canvas(256, 128, (g, w, h) => { const cs = ['#39415f', '#4a4d6d', '#635a76', '#86697a', '#ad8078', '#c79a80']; for (let y = 0; y < h; y++) { const k = y / h * 5, i = Math.min(4, k | 0), f = k - i; for (let x = 0; x < w; x++) { g.fillStyle = cs[f > ((x + y * 2) % 4 + .5) / 4 ? i + 1 : i]; g.fillRect(x, y, 1, 1); } } g.fillStyle = '#d8d3cc'; for (let i = 0; i < 50; i++) g.fillRect(rnd() * w | 0, rnd() * 50 | 0, 1, 1); })) })); sky.position.set(28, 14, -30); scene.add(sky);
  for (let i = 0; i < 22; i++) { const w = 4 + rnd() * 4, h = 9 + rnd() * 8; const c = canvas(w * 5 | 0, h * 5 | 0, (g, W, H) => { g.fillStyle = i % 2 ? '#3b4159' : '#454863'; g.fillRect(0, 0, W, H); for (let y = 4; y < H - 4; y += 7) for (let x = 3; x < W - 4; x += 6) if (rnd() < .4) { g.fillStyle = rnd() < .7 ? '#c99a6c' : '#7f8fa4'; g.fillRect(x, y, 3, 3); } }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(c), fog: false })); m.position.set(-22 + i * 5 + rnd() * 2, h / 2 - 1, -18 - (i % 3) * 3); scene.add(m); }

  // 手前のぼけ
  for (const [x, w, h] of [[-9, 2, 1.1], [7.5, 1.3, .9], [21, 2.2, .8], [32, 1.4, 1.2], [42, 2, .7], [51, 1.6, 1]]) box(w, h, 1.2, x % 2 ? mat('card') : mat('wood'), x, 0, 7.4);
  const tuft = canvas(16, 12, g => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#7d8a68' : '#5b6a58'; const x = 1 + rnd() * 13 | 0, h = 4 + rnd() * 8 | 0; g.fillRect(x, 12 - h, 1, h); g.fillRect(x + (rnd() < .5 ? 1 : -1), 12 - h - 0, 1, 2); } });
  for (let i = 0; i < 46; i++) panel(1, .75, tuft, -10 + rnd() * 66, i % 2 ? .6 : .37, i % 2 ? -4.9 : 5.3 + rnd() * 3, 0, { alpha: 1 });
  for (const x of [6.8, 23, 40]) { const m = put(new T.Mesh(new T.CylinderGeometry(.9, .9, .04, 20), plain('#4c5057', { metalness: .3 })), x, .02, 1.2 - (x % 3)); m.castShadow = false; for (let i = -2; i < 3; i++) box(1.2 - Math.abs(i) * .15, .03, .1, plain('#6e7277'), x, .035, m.position.z + i * .28).castShadow = false; }

}

// ---- 描画の後処理
const quadV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(renderer) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); q.frustumCulled = false; sc.add(q);
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, ...o });
  const full = rt({ samples: 4 }); full.depthTexture = new T.DepthTexture(4, 4);
  const a = rt(), b = rt(), c = rt(), d = rt();
  const sm = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: quadV, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const blur = sm(`varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float th;vec3 f(vec2 o){vec3 c=min(texture2D(t,v+o*s).rgb,vec3(4.));return max(c-th,0.);}
    void main(){vec3 c=f(vec2(0.))*.204;c+=(f(vec2(1.4))+f(vec2(-1.4)))*.29;c+=(f(vec2(3.3))+f(vec2(-3.3)))*.094;c+=(f(vec2(5.2))+f(vec2(-5.2)))*.014;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, s: { value: new T.Vector2() }, th: { value: 0 } });
  const comp = sm(`varying vec2 v;uniform sampler2D t,bl,gl,z;uniform float n,f,focus,dof,flash;uniform vec2 px;
    float dist(vec2 u){float d=texture2D(z,u).x;return n*f/(f-d*(f-n));}
    void main(){float d=dist(v);float k=smoothstep(3.2,15.,abs(d-focus))+smoothstep(.3,.5,abs(v.y-.47))*.55;k=clamp(k,0.,1.)*dof;
    vec3 c=mix(texture2D(t,v).rgb,texture2D(bl,v).rgb,k);c+=texture2D(gl,v).rgb*.85;
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*mix(vec3(.93,.96,1.12),vec3(1.05,1.,.93),smoothstep(0.,.6,l)),.7);
    vec3 e=max(c-.72,0.);c=min(c,.72)+e/(1.+e*2.6);
    vec2 w=(v-.5)*vec2(1.,.9);c*=1.-dot(w,w)*.85;c+=flash;
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,
    { t: { value: full.texture }, bl: { value: b.texture }, gl: { value: d.texture }, z: { value: full.depthTexture }, n: { value: .5 }, f: { value: 90 }, focus: { value: 15 }, dof: { value: 1 }, flash: { value: 0 }, px: { value: new T.Vector2() } });
  let W = 1, H = 1;
  const pass = (m, to) => { q.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  const bl = (src, to, x, y, th = 0) => { blur.uniforms.t.value = src.texture; blur.uniforms.s.value.set(x, y); blur.uniforms.th.value = th; pass(blur, to); };
  return { comp, full,
    size(w, h, low) { W = w; H = h; full.samples = low ? 0 : 4; full.setSize(w, h); a.setSize(w >> 1, h >> 1); b.setSize(w >> 1, h >> 1); c.setSize(w >> 2, h >> 2); d.setSize(w >> 2, h >> 2); },
    render(scene, camera) {
      renderer.setRenderTarget(full); renderer.render(scene, camera);
      const r = H / 700; // 画面の高さに合わせた、ぼけの半径
      bl(full, a, 1.3 * r / W, 0); bl(a, b, 0, 1.3 * r / H); bl(b, a, 1.9 * r / W, 0); bl(a, b, 0, 1.9 * r / H);
      bl(full, c, 2.5 * r / W, 0, .8); bl(c, d, 0, 2.5 * r / H); bl(d, c, 5 * r / W, 0); bl(c, d, 0, 5 * r / H);
      comp.uniforms.n.value = camera.near; comp.uniforms.f.value = camera.far; pass(comp, null);
    } };
}
