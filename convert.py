# art-src/*.webp（緑背景・4ポーズ）→ art/*.png と site/art.js（ゲーム用データ）
import numpy as np, base64, io, os
from PIL import Image
CFG = {'shima': {}, 'picha': {}, 'mito': {}, 'kakeru': {}, 'moko': {}, 'nyan': {}, 'fuwa': {'lid': (3, 3, 'back')}, 'chuta': {'flip': 1}, 'goro': {'lid': (0, 1, 'back')}, 'aibo': {'lid': (3, 2, 'flat')}, 'count': {'cell': 5.75, 'size': 104, 'noblink': 1},
       'wanda': {'flip': 1, 'lid': (3, 1, 'top')}, 'oyabun': {'flip': 1, 'cell': 5.75, 'size': 104, 'noblink': 1}}
POSES = ['idle', 'back', 'happy', 'sad']
js = []; prev = Image.new('RGB', (4 * 208, len(CFG) * 208), (93, 95, 102))
def blink(a, back, up=2, side=1, how=''):  # up, side = まゆまで消すときの広さ
    #  # 黒目を見つけて、まぶたの線に置きかえる
    b = a.copy(); H, W = a.shape[:2]
    dark = (a[..., :3].astype(int).sum(2) < 45) & (a[..., 3] > 0); seen = np.zeros((H, W), bool); eyes = []
    for y in range(H):
        for x in range(W):
            if dark[y, x] and not seen[y, x]:
                st, c = [(y, x)], []; seen[y, x] = 1
                while st:
                    p, q = st.pop(); c.append((p, q))
                    for u, v in ((p+1,q),(p-1,q),(p,q+1),(p,q-1)):
                        if 0 <= u < H and 0 <= v < W and dark[u, v] and not seen[u, v]: seen[u, v] = 1; st.append((u, v))
                ys, xs = zip(*c); h = max(ys) - min(ys) + 1; w = max(xs) - min(xs) + 1
                if len(c) >= 14 and h >= 5 and 3 <= w <= 9: eyes.append((min(ys), max(ys), min(xs), max(xs)))
    for y0, y1, x0, x1 in eyes:
        ya, yb, xa, xb = y0 - up, y1 + 1, x0 - side, x1 + 1 + side
        if how == 'back':  # うしろ姿には顔がないので、同じ場所の色をもらう
            ok = (back[ya:yb, xa:xb, 3] > 0) & (back[ya:yb, xa:xb, :3].astype(int).sum(2) > 200) & (a[ya:yb, xa:xb, 3] > 0); b[ya:yb, xa:xb][ok] = back[ya:yb, xa:xb][ok]
        elif how == 'flat':  # 顔の地の色が1色のとき
            b[ya:yb, xa:xb] = a[y0 + 2, (min(e[3] for e in eyes) + max(e[2] for e in eyes)) // 2]
        elif how == 'top':  # 目のすぐ上の色を、下へのばす
            b[ya:yb, xa:xb] = a[ya - 1, xa:xb]
        else:
            for y in range(ya, yb): b[y, xa:xb] = a[y, xb + 1] if x0 < W * .48 else a[y, xa - 2]
        near = lambda y, x: (a[max(0, y - 3):y + 4, max(0, x - 3):x + 4, 3] == 0).any()  # 輪郭線は数えない
        assert not [1 for y in range(ya, yb) for x in range(xa, xb) if b[y, x, :3].astype(int).sum() < 200 and not near(y, x)], ('まばたき：目を消した所に黒い点が残っている', how, y0, x0)
        m = y0 + (y1 - y0) * 3 // 5; b[m:m + 2, x0 - 1:x1 + 2] = (20, 10, 24, 255)
    return b, eyes
for r, (n, c) in enumerate(CFG.items()):
    im = np.asarray(Image.open(f'art-src/{n}.webp').convert('RGB')).astype(int); cell = c.get('cell', 7.4); S = c.get('size', 80)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]; bg = (G > 110) & (G > 1.35 * np.maximum(R, B)); out = {}
    for k, p in enumerate(POSES):
        X = k * 500; a = im[:, X:X + 500]; m = ~bg[:, X:X + 500]
        ys = np.where(m.sum(1) > 6)[0]; xs = np.where(m.sum(0) > 6)[0]; cx = (xs[0] + xs[-1] + 1) / 2; bot = ys[-1] + 1
        o = np.zeros((S, S, 4), np.uint8); base = round(S * .95)
        for y in range(base):
            y0 = bot - (base - y) * cell; ya, yb = max(0, round(y0)), max(0, round(y0 + cell))
            if yb <= ya: continue
            for x in range(S):
                x0 = cx + (x - S / 2) * cell; xa, xb = max(0, round(x0)), min(500, max(0, round(x0 + cell)))
                if xb <= xa: continue
                mm = m[ya:yb, xa:xb]
                if mm.mean() < .5: continue
                v = a[ya:yb, xa:xb][mm]; l = v.sum(1); px = v[np.argsort(l)[len(l) // 2]].copy()
                if px[1] > max(px[0], px[2]) : px[1] = max(px[0], px[2])   # 緑かぶりを取る
                o[y, x] = (*px, 255)
        out[p] = o[:, ::-1] if c.get('flip') else o
    strip = Image.fromarray(np.concatenate([out[p] for p in POSES], 1)); q = strip.convert('RGB')
    s = np.dstack([np.asarray(q), np.asarray(strip)[..., 3]]); s[s[..., 3] == 0] = 0
    f = [s[:, i * S:(i + 1) * S] for i in range(4)]; bl, eyes = (f[0], []) if c.get('noblink') else blink(f[0], f[1], *c.get('lid', ())); print(n, 'eyes', [tuple(map(int, e)) for e in eyes])
    sheet = Image.fromarray(np.concatenate([*f, bl], 1).copy()); sheet.save(f'art/{n}.png', optimize=True)
    js.append(f"  {n}: '{'data:image/png;base64,' + base64.b64encode(open(f'art/{n}.png','rb').read()).decode()}',")
    for i, z in enumerate([f[0], f[1], f[2], bl]):
        t = Image.fromarray(z.copy()).resize((208, 208), 0); prev.paste(t, (i * 208, r * 208), t)
# 検査：まばたきで変わってよいのは目のまわりだけ。黒い点が増えていたら止める
for n, c in CFG.items():
    z = np.asarray(Image.open(f'art/{n}.png')).astype(int); S = z.shape[0]; f0, f4 = z[:, :S], z[:, 4 * S:]
    d0, d4 = [((f[..., :3].sum(2) < 200) & (f[..., 3] > 0)).sum() for f in (f0, f4)]; assert d4 <= d0, (n, 'まばたきの絵に黒い部分が増えている', d0, d4)
    assert (f0[..., 3] == f4[..., 3]).all(), (n, 'まばたきで形が変わっている')
open('site/art.js', 'w').write('// 生成画像を整形したキャラクター絵。横に「ふつう・うしろ・うれしい・かなしい・まばたき」の5コマ（convert.py が書き出す）\nexport const ART = {\n' + '\n'.join(js) + '\n};\n')
prev.save('/tmp/claude-0/s/151807146089/scratchpad/prev.png'); print(os.path.getsize('site/art.js'))
