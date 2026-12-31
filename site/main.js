import * as THREE from 'three';
import { makeWorld, makePost, tex } from './world.js';
import { buildPark } from './park.js';
import { buildRoof } from './roof.js';
import { buildManor } from './manor.js';
import { buildHome } from './home.js';
import { playEnding } from './ending.js';
import { last, cleared, setLast, setClear } from './save.js';
import { sprite, portrait, bust, CAST, loadArt } from './sprites.js';
import { battle, active } from './battle.js';
import { digBattle } from './dig.js';
import { matchBattle } from './match.js';
import { pairBattle } from './pair.js';
import { LEVELS, DIG, MATCH, PAIR, level, levelIndex, setLevel } from './levels.js';
import { start as audioOn, music, sfx, toggle } from './audio.js';
const T = THREE, $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

async function boot() {
  const font = document.fonts.load('16px DotGothic16', 'コインランドリーひみつきちさがしていますおちばこうえんしょうてんがいワンダずっとまってる→ほんやおふろパンくすりはなもちゃまよいものひろばそうだんじょ').catch(() => {});
  await Promise.race([font, new Promise(r => setTimeout(r, 2500))]);
  await loadArt();
  const renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  let ci = 0, world, scene, solids, lights; const worlds = [], builds = [undefined, buildPark, buildRoof, buildManor, buildHome], enter = i => { world = worlds[i] ??= makeWorld(touch, builds[i]); ({ scene, solids } = world); }; enter(0); // 景色は、はじめて入るときに作る
  const post = makePost(renderer), cam = new T.PerspectiveCamera(30, 1, .5, 90);

  // ---- 画面サイズと画質の自動調整
  let q = touch ? 1 : 2, port = 0;
  const size = () => { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [.8, 1.25, 2][q]); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.size(Math.max(8, w * pr | 0), Math.max(8, h * pr | 0), q < 2); post.comp.uniforms.dof.value = q ? 1 : .6; cam.aspect = w / h; port = Math.max(0, Math.min(1, 1.25 - w / h)); cam.updateProjectionMatrix(); };
  size(); let resized = false; addEventListener('resize', () => { resized = true; }); // 大きさの変更は、描く直前にまとめて行う（白くとぶのを防ぐ）

  // ---- キャラクター
  const PITCH = -.2, texs = new Map(), blob = new T.MeshBasicMaterial({ map: world.glowTex, color: '#0c0a18', transparent: true, opacity: .75, depthWrite: false });
  // 絵のふちが動くたびにチラつかないよう、ドットを3倍に写してから、なめらかに縮める
  const smooth = c => { const b = Object.assign(document.createElement('canvas'), { width: c.width * 3, height: c.height * 3 }), g = b.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, b.width, b.height); const t = new T.CanvasTexture(b); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  const spTex = (id, m) => { const k = id + m; if (!texs.has(k)) texs.set(k, smooth(sprite(id, m))); return texs.get(k); };
  class Actor {
    constructor(id, x, z, s = 2.1) {
      this.id = id; this.x = x; this.z = z; this.y = 0; this.vy = 0; this.s = s; this.dir = 1; this.mood = 'idle'; this.back = false; this.ph = Math.random() * 6; this.moving = 0; this.spin = 0;
      this.mat = new T.MeshLambertMaterial({ alphaTest: .5, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .66 });
      const g = new T.PlaneGeometry(1, 1); g.translate(0, .45, 0); this.m = new T.Mesh(g, this.mat); this.m.castShadow = true;
      this.sh = new T.Mesh(new T.PlaneGeometry(1, 1), blob); this.sh.rotation.x = -Math.PI / 2; this.sh.scale.set(s * 1.15, s * .6, 1); scene.add(this.m, this.sh); this.show('idle');
    }
    show(m) { const t = spTex(this.id, m); if (this.mat.map !== t) { if (!this.mat.map) this.mat.needsUpdate = true; this.mat.map = this.mat.emissiveMap = t; } }
    hop(v = 5) { if (this.y <= .01) this.vy = v; }
    face(o) { this.dir = o.x >= this.x ? 1 : -1; this.back = false; }
    update(dt, t) {
      this.vy -= 22 * dt; this.y += this.vy * dt; if (this.y < 0) { this.y = 0; this.vy = 0; }
      const w = this.moving ? Math.abs(Math.sin(t * 9 + this.ph)) : 0, br = Math.sin(t * 2.4 + this.ph) * .018, blink = (t + this.ph) % 3.6 < .13;
      this.show(this.back ? 'back' : this.mood !== 'idle' ? this.mood : blink ? 'blink' : 'idle');
      const sq = this.moving ? .94 + w * .1 : 1 + br + Math.min(.14, Math.abs(this.vy) * .02);
      const fly = this.float ? .5 + Math.sin(t * 1.9 + this.ph) * .14 : 0; this.m.scale.set(this.s * (2 - sq) * this.dir, this.s * sq, 1); this.m.position.set(this.x, this.y + (fly || w * .32) + .02, this.z);
      this.m.rotation.set(PITCH, 0, this.spin + (this.moving ? Math.sin(t * 9 + this.ph) * .07 : 0)); this.sh.position.set(this.x, .04, this.z + .05);
    }
    remove() { this.m.removeFromParent(); this.sh.removeFromParent(); actors.splice(actors.indexOf(this), 1); }
  }
  // 重なったキャラクターの前後：はっきり追いこすまで順番を変えず、奥行きにも必ずすきまを空ける（同じ奥行きだとチラつく）
  let layer = []; const LEAN = Math.tan(-PITCH), GAP = .06, TURN = .15;
  const sortDepth = () => {
    layer = layer.filter(a => actors.includes(a)); actors.forEach(a => layer.includes(a) || layer.push(a));
    for (let i = 1; i < layer.length; i++) for (let j = i; j > 0 && layer[j - 1].z > layer[j].z + TURN; j--) [layer[j - 1], layer[j]] = [layer[j], layer[j - 1]];
    layer.forEach((a, i) => { let d = a.z; for (let j = 0; j < i; j++) if (Math.abs(layer[j].x - a.x) < 3.2) d = Math.max(d, layer[j].d + GAP); a.d = d; a.m.position.z = d - a.m.position.y * LEAN; });
  };
  const actors = [], add = (...a) => { const n = new Actor(...a); actors.push(n); return n; };

  // ---- 状態
  let hero, party, trail, mode, stage, gate, target, picha, mito, chuta, boss, kakeru, moko, wanda, fuwa, nyan, hashiru, goro, count, aibo, fuka, powa, lead, clock = 0, best, mem, camTo, seen, stats, token = 0;
  const setMode = m => { mode = m; document.body.classList.toggle('scene', m === 'scene'); document.body.classList.toggle('title', m === 'title'); keys.clear(); stick = null; $('#stick').hidden = true; target = goTo = null; hero.moving = 0; };
  const hud = () => {
    $('#party').replaceChildren(...[0, 1, 2].map(i => { const d = document.createElement('div'), a = party[i]; d.className = 'btn4' + (a ? ' on' : ''); if (a) { d.append(portrait(a.id)); d.title = CAST[a.id].name; } return d; }));
    $('#mem').replaceChildren(...mem.map(n => { const d = document.createElement('div'); d.className = 'memo ' + n.id; d.role = 'img'; d.ariaLabel = d.title = n.name; return d; }));
  };
  const PICHA = { id: 'picha', name: 'ピチャの ボタン' }, MITO = { id: 'mito', name: 'ミトの ボタン' }, KAKERU = { id: 'kakeru', name: 'カケルの ボタン' }, MOKO = { id: 'moko', name: 'モコの ボタン' }, FUWA = { id: 'fuwa', name: 'フワの ボタン' }, has = m => mem.includes(m);
  function reset(i = ci) {
    while (actors.length) actors[0].remove();
    walks.length = 0; ci = i; enter(i); lights = world.lights ??= CH[i].spots.map(p => world.halo('#ffe08a', 1.3, p.x, 1.4, p.z, .9));
    party = []; trail = []; mem = []; seen = new Set(); stats = { win: 0, best: 0, items: 0 }; stage = 0; camTo = null; act = goTo = lead = null; pose = false; bringing = tapping = wish = null; document.body.classList.remove('bring');
    hero = add('shima', 0, .4); CH[i].cast(); if (party.length) for (let n = 0; n < 46; n++) trail.push({ x: -n * .135, z: .4 + Math.sin(n * .3) * .25 }); hud();
  }

  // ---- ことば  {漢字|よみ} でふりがな
  let adv = null, talker = null, idle = 0;
  function say(id, text, mood = 'idle') {
    const box = $('#talk'), tag = box.querySelector('.box'), who = CAST[id], a = actors.find(x => x.id === id); box.hidden = false; talker = a; tag.className = 'box ' + (who ? 'speech' : 'narr'); $('#more').hidden = true;
    $('#who').textContent = who?.name || ''; $('#who').style.color = who?.color || ''; $('#face').replaceChildren();
    if (who) { $('#face').append(bust(id, mood)); $('#face').style.setProperty('--c', who.color); }
    if (a) { a.mood = mood; a.hop(4); }
    const bits = []; for (const m of text.matchAll(/\{(.+?)\|(.+?)\}|([\s\S])/g)) { const s = document.createElement('span'); if (m[1]) { const r = document.createElement('ruby'), rt = document.createElement('rt'); rt.textContent = m[2]; r.append(m[1], rt); s.append(r); } else s.textContent = m[3]; bits.push(s); }
    $('#line').replaceChildren(...bits);
    return new Promise(done => {
      let i = 0; const iv = setInterval(() => { if (i < bits.length) { bits[i++].classList.add('on'); if (i % 3 === 1) sfx('talk'); } else { clearInterval(iv); $('#more').hidden = false; } }, 32);
      adv = () => { if (i < bits.length) { while (i < bits.length) bits[i++].classList.add('on'); return; } clearInterval(iv); adv = null; sfx('tap'); box.hidden = true; if (a) a.mood = 'idle'; done(); };
    });
  }
  // えらぶボタン付きの説明
  function ask(text, labels) {
    const box = $('#talk'), c = $('#choice'); box.hidden = false; talker = null; box.querySelector('.box').className = 'box narr asking'; $('#more').hidden = true; $('#line').textContent = text;
    return new Promise(done => c.replaceChildren(...labels.map((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { sfx('ok'); c.replaceChildren(); box.hidden = true; done(i); }; return b; })));
  }
  const showLevel = () => document.querySelectorAll('#levels button').forEach((b, i) => b.setAttribute('aria-checked', i === levelIndex()));
  const waits = [], wait = s => new Promise(r => waits.push([clock + s, r]));
  const walks = [], walk = (a, x, z, sp = 5) => new Promise(r => { a.moving = 1; walks.push({ a, x, z, sp, r }); });
  const fade = async on => { $('#fade').classList.toggle('on', on); await wait(.65); };

  // ---- 光のつぶ
  const sparks = [];
  const burst = (x, y, z, n = 26, cs = ['#ffd84a', '#ff7d9c', '#ffffff']) => { for (let i = 0; i < n; i++) { const h = world.halo(cs[i % cs.length], .5, x, y, z + .4, 1), a = Math.random() * 6.3, v = 2 + Math.random() * 4; sparks.push({ h, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2.5, l: 1.1 + Math.random() * .7 }); } };

  // ---- なかま
  const join = async a => { party.push(a); trail.length = 0; hud(); sfx('join'); burst(a.x, 1.6, a.z); a.mood = 'happy'; hero.mood = 'happy'; hero.hop(7); a.hop(7); await say('', CAST[a.id].name + 'が なかまに なった！'); a.mood = hero.mood = 'idle'; };
  // ピチャの壁。別れたあとは「おもいでボタン」で、短い壁を1回だけ使える
  const wallOf = () => party.includes(picha) ? { n: 2, sec: 4, id: 'picha' } : has(PICHA) ? { n: 1, sec: 2.5 } : null, guardOf = () => party.includes(mito) ? 2 : has(MITO) ? 1 : 0;
  const belt = () => { const { cross, gap, belt, rush, tunnel, turns } = level(); return { cross, gap, belt, rush, tunnel, turns }; };
  // 勝つまでくり返す。run(練習か, 手加減の倍率) がバトルを1回行う
  const bout = async (rival, lose, run) => {
    let losses = 0;
    for (let n = 0; ; n++) {
      hero.face(rival); rival.face(hero); camTo = { x: (hero.x + rival.x) / 2, z: 0, k: .8, y: port ? -3.4 : -1.6 }; music('battle'); actors.forEach(a => { a.m.visible = a.sh.visible = false; });
      if (!n) await run(true, 1);
      const r = await run(false, level().ease ** losses);
      actors.forEach(a => { a.m.visible = a.sh.visible = true; }); music(CH[ci].song); camTo = null; stats.best = Math.max(stats.best, r.best); stats.items += r.me; if (r.win) { stats.win++; hero.mood = 'happy'; hero.hop(8); await wait(.6); hero.mood = 'idle'; return; }
      losses++; await say(rival.id, lose, 'happy');
      if (levelIndex() > 0) { const to = levelIndex() - 1; if (await ask(`すこし やさしく する？`, [`「${LEVELS[to].name}」に する`, 'このままで いい']) === 0) { setLevel(to); losses = 0; showLevel(); } } await say('shima', 'まけないぞ。もういっかい！');
    }
  };
  const fight = (rival, name, kinds, time, foe, lose, o = {}) => bout(rival, lose, (first, ease) => { const base = { rival: rival.id, rivalName: name, kinds, wall: wallOf(), ...belt() };
    return first ? battle({ ...base, turns: [], mode: o.mode, practice: o.practice }) : battle({ ...base, time, rate: level()[foe] * ease, guard: guardOf(), ...o, practice: 0 }); });
  const dig = (boss, lose) => bout(wanda, lose, (first, ease) => { const d = DIG[level().id], base = { gap: d.gap, fake: d.fake, baskets: d.baskets, every: d.every, steal: d.steal, keep: d.keep, wall: wallOf(), dash: party.includes(kakeru) ? { n: d.dash, sec: 5 } : null };
    return digBattle(first ? { ...base, practice: boss ? 1 : 3 } : { ...base, reach: d.reach[boss ? 1 : 0] * ease, guard: guardOf(), boss, moko: party.includes(moko) ? 4 : 0 }); });

  const match = (boss, lose) => bout(nyan, lose, async (first, ease) => { const { reach, ...d } = MATCH[level().id], base = { ...d, wall: wallOf() }; if (first) return matchBattle({ ...base, reach: 9, practice: boss ? 1 : 3 });
    const id = ['kakeru', 'fuwa'][await ask('だれの ちからを つかう？', ['カケル（さわると とどく）', 'フワ（ねむくする）'])]; return matchBattle({ ...base, reach: reach[boss ? 1 : 0] * ease, power: { id, n: level().id === 'hard' ? 1 : 2, sec: id === 'fuwa' ? 8 : 5 }, guard: guardOf(), boss, moko: party.includes(moko) ? 5 : 0 }); });
  const pairs = (boss, lose) => bout(count, lose, async (first, ease) => { const { reach, ...d } = PAIR[level().id], base = { ...d, wall: wallOf() }; if (first) return pairBattle({ ...base, reach: 9, practice: boss ? 1 : 3 });
    const id = ['fuwa', 'goro'][await ask('だれの ちからを つかう？', ['フワ（ねむくする）', 'ゴロウ（ペアを となりに）'])]; music('battle'); return pairBattle({ ...base, reach: reach[boss ? 1 : 0] * ease, power: { id, n: level().id === 'hard' ? 1 : 2, sec: 8 }, guard: guardOf(), zip: has(KAKERU) ? 1 : 0, boss, moko: party.includes(moko) ? 6 : 0, finale: boss && { music: () => music('quiet') } }); });
  // 長押し・なにもしないで待つ、などの操作。step(dt, 押しているか) が true を返したら終わり
  let wish = null;
  const doWish = (who, text, step) => new Promise(done => { wish = { who, step, press: false, hit: 0, done }; document.body.classList.add('bring'); $('#hint').textContent = text; });
  const wishStep = dt => { const w = wish; if (w.step(dt, w.press, w)) { wish = null; document.body.classList.remove('bring'); w.done(); } };
  addEventListener('keydown', e => { if (wish && !e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); wish.press = true; wish.hit++; } }); addEventListener('keyup', () => { if (wish) wish.press = false; });
  // 遊ぶ人が かべを たたく。手が止まったら、たたいた回数を返す（ずっと たたかなければ 0）
  let tapping = null;
  const WALL = { who: () => hero, sound: 'knock', word: 'トン', ask: 'かべを たたこう' }, PAFF = { who: () => fuwa, sound: 'paff', word: 'ポフ', ask: 'へんじを しよう' };
  const taps = (x, how = WALL) => new Promise(done => { tapping = { x, how, n: 0, at: clock, done }; document.body.classList.add('bring'); $('#hint').textContent = `おなじ かずだけ ${touch ? 'タップ' : 'クリック'} して、${how.ask}`; });
  const tapWall = () => { const p = tapping; if (p.n && clock - p.at < .06) return; p.n++; p.at = clock; $('#hint').textContent = `${p.how.word} `.repeat(Math.min(p.n, 6)).trim(); sfx(p.how.sound); const a = p.how.who(); a.dir = 1; a.hop(2.5); burst(p.x, p.how === WALL ? 1.6 : .5, a.z, 5, ['#fff3cf']); };
  const tapStep = () => { const p = tapping, w = clock - p.at; if (w > (p.n ? 1.3 : 7)) { tapping = null; document.body.classList.remove('bring'); p.done(p.n); } };
  addEventListener('keydown', e => { if (tapping && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) tapWall(); } });
  const knock = async (n, x) => { for (let i = 0; i < n; i++) { sfx('knock'); burst(x, 1.6, .2, 3, ['#fff3cf']); await wait(.42); } };
  // 遊ぶ人の指で a を b のそばへ連れていく
  let bringing = null;
  const bring = (a, b, mate, text) => new Promise(done => { bringing = { a, b, mate, to: null, on: false, done, t: 0 }; document.body.classList.add('bring'); $('#hint').textContent = text || `${touch ? 'ゆびで ' : ''}${CAST[a.id].name}を はこんで あげよう`; });
  const bringTo = e => { ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const p = ray.ray.intersectPlane(floor, new T.Vector3()); if (p) bringing.to = p; };
  const bringStep = dt => {
    const { a, b, to } = bringing, kx = keys.has('r') - keys.has('l'); let x = 0; bringing.t += dt; a.moving = 0;
    if (kx) x = kx * 4 * dt; else if (to && bringing.on) x = Math.max(-7 * dt, Math.min(7 * dt, to.x - a.x));
    if (Math.abs(x) > .002) { a.x += x; a.dir = x > 0 ? 1 : -1; a.moving = 1; } a.z += (b.z - a.z) * Math.min(1, dt * 3); const s = b.x > a.x ? 1 : -1; a.x = Math.max(b.x - 5.5, Math.min(b.x + 5.5, a.x)); if (bringing.mate) { const m = bringing.mate; m.x = a.x - s * 1.5; m.z = a.z; m.dir = a.dir; m.moving = a.moving; }
    if (Math.abs(b.x - a.x) < 1.45) { const d = bringing.done; a.x = b.x - s * 1.3; a.moving = 0; if (bringing.mate) bringing.mate.moving = 0; a.dir = s; b.dir = -s; bringing = null; keys.clear(); document.body.classList.remove('bring'); d(); }
  };
  const meet = async (a, b) => { a.mood = b.mood = 'happy'; sfx('meet'); flash = .45; burst((a.x + b.x) / 2, 2, a.z + .2, 46); for (let i = 0; i < 3; i++) { a.hop(7); b.hop(7); await wait(.72); } };

  // ---- ものがたり
  const scenes = {
    async intro() {
      await wait(.5);
      await say('shima', 'うーん……。ここは、どこ？'); hero.dir = -1; await wait(.35); hero.dir = 1; await wait(.35);
      await say('shima', 'せんたくかごから、おっこちちゃったんだ。');
      await say('shima', 'あれ？ ぼくの かたっぽが いない！', 'sad'); await say('shima', 'ふたつ そろわないと、あの {子|こ}に はいて もらえない……。', 'sad');
      await say('shima', 'さがしに いこう。いっしょに おうちへ かえるんだ！', 'happy');
      await say('', touch ? 'ゆびで なぞると あるくよ。いきたい ばしょを タップしても いいよ。' : 'やじるしキーか WASDで あるくよ。いきたい ばしょを クリックしても いいよ。'); setMode('play');
    },
    async picha() {
      setMode('scene'); await walk(hero, 13.7, .4); hero.dir = 1;
      await say('picha', 'ぴちゃ、ぴちゃ……。ひとりで {水|みず}たまりに はいっても、つまんないなあ。', 'sad');
      await say('shima', 'こんにちは。きみも、かたっぽなの？');
      await say('picha', 'わたしは ピチャ。ながぐつの {右|みぎ}っかわ。{左|ひだり}の ポチャと はぐれちゃったの。', 'sad');
      await say('shima', 'ぼくも おなじだよ。いっしょに さがそう！', 'happy');
      await say('picha', 'ほんと？ いくいく！', 'happy'); await join(picha);
      await say('', 'ピチャの ちから：バトルで {水|みず}の かべを つくって、あいての てを とめる。'); stage = 1; setMode('play');
    },
    async chuta() {
      setMode('scene'); await walk(hero, 25.4, .3); hero.dir = 1; chuta.hop(7);
      await say('chuta', 'チュチュッ！ ここは とおさないよ！'); await say('chuta', 'かたっぽは みんな、おやぶんの コレクションに するんだ！');
      await say('mito', 'たすけて〜！ つかまっちゃったの！', 'sad'); await say('shima', 'かたっぽは、ものじゃないよ。ともだちだよ！');
      await say('chuta', 'じゃあ しょうぶだ！ まんなかの かたっぽを、さきに カゴへ いれた ほうの かち！');
      await say('', touch ? 'おなじ しゅるいの カゴを タップしてね。{左右|さゆう}に スワイプしても いいよ。あいての てが とどく まえに いれよう！' : 'おなじ しゅるいの カゴに、← → キーか クリックで いれてね。あいての てが とどく まえに いれよう！');
      await fight(chuta, 'チュウタ', ['sock', 'mitten'], 30, 'chuta', 'へへーん、ぼくの かち！', { practice: 3 });
      await say('chuta', 'はやい……！ わかったよ、とおって いいよ。'); chuta.mood = 'happy'; walk(chuta, 29.6, 3.4, 4).then(() => { chuta.dir = -1; chuta.mood = 'idle'; });
      await walk(mito, 27.4, .3); mito.dir = -1; await say('mito', 'ありがとう！ わたし、てぶくろの ミト。わたしの かたっぽも、どこかに いるの。');
      await say('shima', 'じゃあ、いっしょに いこう！', 'happy'); await join(mito);
      await say('', 'ミトの ちから：しわけの まちがいを 2かい まもって くれる。'); gate = 45; stage = 2; setMode('play');
    },
    async boss() {
      setMode('scene'); await walk(hero, 43.4, .4); hero.dir = 1; boss.hop(8);
      await say('oyabun', 'ようこそ、おれさまの ひみつきちへ！'); await say('oyabun', 'かたっぽって、いいよなあ。ひとつずつ ぜんぶ ちがうんだ。だから あつめて いるのさ。');
      await say('picha', 'あっ！ あの {声|こえ}……。なかに ポチャが いる！'); await say('shima', 'おねがい、かえして あげて！', 'sad');
      await say('oyabun', 'いいとも。おれさまに しわけで かてたら、な！'); await say('', 'こんどは「ながぐつ」と「スニーカー」。ながれてくる かたっぽを つかんで、カゴへ はこぼう！'); await say('', 'つくえが あかく ひかったら、おやぶんの てが はやくなるよ。ピチャの かべで ふせごう！');
      await fight(boss, 'おやぶん', ['rainboot', 'sneaker'], 35, 'oyabun', 'がはは！ まだまだだな。なんどでも あいて するぞ！', { mode: 'flow', boss: true, practice: 2 });
      await say('oyabun', 'まいった！ おまえたち、いい コンビだなあ。', 'sad'); await say('oyabun', 'やくそくだ。おーい、でておいで！', 'happy'); walk(boss, 48.7, -1.9, 4).then(() => { boss.dir = -1; });
      // 再会
      const pocha = add('pocha', 46.4, -2.6); camTo = { x: 45, z: 1.4, k: port ? .8 : .66, y: 0 }; party.splice(party.indexOf(picha), 1); await walk(pocha, 46.4, 1.6, 4); pocha.dir = -1;
      await say('pocha', '……ピチャ？'); walk(picha, 44.2, 1.6, 3); await wait(.9); picha.dir = 1; await say('picha', 'ポチャーーー！！', 'happy');
      picha.mood = pocha.mood = 'happy'; await Promise.all([walk(picha, 44.7, 1.6, 7), walk(pocha, 46, 1.6, 7)]); picha.dir = 1; pocha.dir = -1; sfx('meet'); flash = .45; burst(45.35, 2, 1.8, 46); for (let i = 0; i < 3; i++) { picha.hop(7); pocha.hop(7); await wait(.72); }
      await say('pocha', 'ずっと まってたよ。もう はなれないからね。', 'happy'); await say('picha', 'シマ、ありがとう。わたし、ポチャと おうちに かえるね。');
      await say('shima', 'よかったね……。すこし さみしいけど、すごく うれしい！', 'happy'); await say('picha', 'これ、もっていって。わたしの おもいでボタン。はなれても、ともだちだよ。', 'happy');
      mem.push(PICHA); hud(); sfx('join'); burst(hero.x, 1.8, hero.z, 20, ['#ffcf1a', '#ffffff']); await say('', '「ピチャの ボタン」を もらった！ これからも バトルで 1かい、{水|みず}の かべを つくれる。');
      picha.mood = pocha.mood = 'happy'; walk(picha, 32, 3.4, 5); walk(pocha, 33.6, 3.4, 5); camTo = { x: 43, z: 1, k: .85, y: 0 }; await wait(2.2);
      await say('mito', 'ばいばーい！ しあわせにね！', 'happy'); await say('oyabun', 'そうだ。あかと しろの しましまの かたっぽなら、イヌが くわえて いったぞ。むこうの こうえんだ。');
      await say('shima', 'ほんと！？ ミト、いこう！', 'happy'); await say('mito', 'うん！', 'happy'); picha.remove(); pocha.remove(); trail.length = 0; hud(); camTo = null; gate = 60; stage = 3; setMode('play');
    },
    // ---- 第2章
    async park() {
      await wait(.6); await say('shima', 'わあ……。はっぱが いっぱい！', 'happy'); await say('mito', 'ここが こうえんだね。おやぶんが いってた イヌさん、どこかな？');
      camTo = { x: port ? 3 : 4, z: 0, k: port ? 1.15 : 1, y: 0 }; await walk(wanda, port ? 5 : 7, .2, 7); wanda.dir = -1; wanda.hop(6);
      await say('wanda', 'くんくん……。わふっ！ この におい、しってるよ！', 'happy'); await say('wanda', 'しましまの くつしたと おなじ におい！ おいで おいで！', 'happy');
      walk(wanda, 28.6, .2, 11).then(() => { wanda.dir = -1; }); await wait(1.1); camTo = null; await say('mito', 'いっちゃった……。'); await say('shima', 'ぼくの かたっぽの ことだ！ ミト、おいかけよう！', 'happy'); setMode('play');
    },
    async kakeru() {
      setMode('scene'); await walk(hero, 13.9, .4); kakeru.moving = 0; await walk(kakeru, 17, .3, 8); kakeru.dir = -1; hero.dir = 1;
      await say('kakeru', 'どいた どいたー！ おれは カケル。いそいでるんだ！'); await say('shima', 'そんなに いそいで、どこへ いくの？');
      await say('kakeru', '……わからない。でも、はしって いないと、かたっぽに おいつけない きが するんだ。', 'sad'); await say('mito', 'ひとりで はしると、つかれちゃうよ。いっしょに いこう？');
      await say('kakeru', 'いっしょに？ ……へへっ、それも いいかもな！', 'happy'); await join(kakeru);
      await say('', 'カケルの ちから：バトルで ボタンを おすと 5びょうかん、さわるだけで ただしい カゴへ とんで いく。'); stage = 1; setMode('play');
    },
    async wanda() {
      setMode('scene'); await walk(hero, 25.6, .4); hero.dir = 1; wanda.dir = -1; camTo = { x: 27, z: .2, k: 1.05, y: 0 }; wanda.hop(8);
      await say('wanda', 'わんわん！ まってたよ！ ぼく、ワンダ。ねえねえ、あそぼう！', 'happy'); await say('shima', 'ワンダ、しましまの くつしたを しってるの？');
      await say('wanda', 'しってる！ でも、あそんで くれたら おしえる！ はっぱの なかの たからさがし しょうぶ だよ！', 'happy'); await say('kakeru', 'はやさなら、まけないぜ！', 'happy');
      await say('', touch ? 'はっぱを さわると、なかの ものが ゆびに くっつくよ。そのまま おなじ しゅるいの カゴへ はこぼう！' : 'はっぱを つかむと、なかの ものが くっついて くるよ。そのまま おなじ しゅるいの カゴへ はこぼう！ ← ↓ → キーでも いれられるよ。');
      await dig(false, 'わーい、ぼくの かち！ もういっかい、もういっかい！');
      await say('wanda', 'わふーっ、たのしい！ つぎは ぼくの たからの やまで あそぼう！', 'happy'); camTo = null; walk(wanda, 51.4, -.4, 11).then(() => { wanda.dir = -1; }); await wait(.8);
      await say('shima', 'あっ、まって！ ……また いっちゃった。'); await say('kakeru', 'なかなか やるな。おれたちも いこうぜ！'); gate = 50; stage = 2; setMode('play');
    },
    async moko() {
      setMode('scene'); await walk(hero, 35.2, .2); hero.dir = 1; await say('', 'くすん、くすん……。'); await say('shima', 'はっぱの やまから、こえが する。');
      burst(38, 1.6, -2.4, 18, ['#c98a52', '#b86f4c', '#d1a862']); moko.hop(6); await walk(moko, 38, -1.2, 3); moko.dir = -1; await say('moko', 'ひゃっ！ ……だれ？', 'sad');
      await say('shima', 'こわくないよ。ぼくは シマ。きみも、かたっぽなの？'); await say('moko', 'わたし、モコ。かぜに とばされて、ひとりに なっちゃったの……。', 'sad'); await say('moko', 'はっぱの なかなら、すこし あったかいから……。', 'sad');
      await say('mito', 'もう だいじょうぶ。みんなで いれば、もっと あったかいよ。', 'happy'); await say('kakeru', 'おれたちも、かたっぽ どうしさ！', 'happy'); await say('moko', '……うん。わたしも いく！', 'happy'); await join(moko);
      hero.dir = 1; pose = true; camTo = { x: hero.x - .9, z: .4, k: port ? 1.2 : .95, y: 0 }; await Promise.all([walk(mito, hero.x - 1.9, .5, 7), walk(kakeru, hero.x - 3.7, .5, 8), walk(moko, hero.x + 1.9, .5, 4)]); mito.dir = kakeru.dir = 1; moko.dir = -1;
      [hero, ...party].forEach((a, i) => wait(i * .12).then(() => a.hop(8))); await say('shima', 'これで 4にん！ なんだか ちからが わいて くるね！', 'happy'); await say('', 'モコの ちから：バトルで かくれて いる ものが、ときどき ひかって みえる。'); camTo = null; pose = false; trail.length = 0; stage = 3; setMode('play');
    },
    async treasure() {
      setMode('scene'); await walk(hero, 48.4, .4); hero.dir = 1; wanda.dir = -1; camTo = { x: 49.9, z: .2, k: 1.05, y: 0 }; wanda.hop(8);
      await say('wanda', 'わん！ ここが ぼくの たからの やま！ ぜーんぶ、おちてた かたっぽだよ。', 'happy'); await say('shima', 'こんなに たくさん……。'); await say('wanda', 'ひとりぼっちで さみしそう だったから、あつめて あげたんだ。');
      await say('mito', '……！ いま、{声|こえ}が したの。トンの {声|こえ}！ わたしの かたっぽよ！'); await say('shima', 'ワンダ、おねがい。ミトの かたっぽを かえして あげて！', 'sad');
      await say('wanda', 'いいよ！ でも、そのまえに ほんきの しょうぶ！', 'happy'); await say('', 'ワンダが「ぶるぶる」すると、はっぱが まって かくれちゃう。あかく ひかったら、ピチャの ボタンで {水|みず}の かべを だそう！');
      await dig(true, 'わーい！ まだまだ あそべるよ！');
      await say('wanda', 'まけちゃったー！ でも、いままでで いちばん たのしかった！', 'happy'); await say('wanda', 'やくそくだよ。ほりほり……わんっ！', 'happy'); wanda.hop(8);
      // 再会
      const ton = add('ton', 51.6, -2.3); sfx('leaf'); burst(51.6, 1.6, -2.2, 30, ['#c98a52', '#b86f4c', '#d1a862']); ton.hop(9); walk(wanda, 55, -.8, 6).then(() => { wanda.dir = -1; }); camTo = { x: 50.2, z: 1.2, k: port ? .82 : .68, y: 0 }; party.splice(party.indexOf(mito), 1); await wait(.7); await walk(ton, 51.6, 1.6, 4); ton.dir = -1; music('quiet');
      await say('ton', 'ぷはっ！ まぶしい……。ここ、どこ？'); walk(mito, 49.4, 1.6, 3); await wait(.8); mito.dir = 1; await say('mito', '……トン？', 'sad'); await say('ton', 'その {声|こえ}……。ミト！？');
      await say('mito', 'トン。……トン。', 'sad'); await say('ton', 'ちゃんと、きて くれた。', 'sad');
      await walk(mito, 48.9, 1.6, 4); mito.dir = 1; await bring(mito, ton); await meet(mito, ton); music(CH[ci].song);
      await say('ton', 'ミトと、トン。ふたり そろって……', 'happy'); await say('mito', '「ミトン」！ ふふっ、やっと もとに もどれた。', 'happy');
      // 別れ
      mito.dir = -1; await say('mito', 'シマ。あなたが たすけて くれたから、わたし、トンに あえたの。'); await say('shima', 'ぼくこそ。ミトが いつも まもって くれたから、ここまで こられたんだ。', 'sad');
      await say('mito', 'なかないで。わたしの おもいでボタン、もっていって。', 'happy'); await say('mito', 'まちがえても だいじょうぶ。いつでも わたしが ついてるからね。', 'happy');
      mem.push(MITO); hud(); sfx('join'); burst(hero.x, 1.8, hero.z, 20, ['#5aa0ff', '#ffffff']); await say('', '「ミトの ボタン」を もらった！ これからも バトルで 1かい、しわけの まちがいを まもって くれる。');
      await say('shima', 'ありがとう、ミト。しあわせにね！', 'happy'); mito.mood = ton.mood = 'happy'; walk(mito, 36, 3.4, 5); walk(ton, 37.6, 3.4, 5); camTo = { x: 47.4, z: 1, k: .85, y: 0 }; hero.dir = -1; await wait(2.2);
      await say('moko', 'うえーん、よかったねえ……！', 'sad'); await say('kakeru', 'な、ないてないぞ。はっぱが めに はいった だけだ！', 'sad'); mito.remove(); ton.remove(); trail.length = 0; hud(); camTo = null; hero.dir = 1;
      await say('wanda', 'ぼく、これからは かたっぽを みつけたら、もうひとつも さがして あげる！', 'happy'); await say('shima', 'ワンダ、しましまの くつしたは どこ？');
      await say('wanda', 'あっ、そうだ！ ネコの ニャンゴローが、しょうてんがいの やねの うえに もって いったよ。'); await say('shima', 'やねの うえ！？ よし、いこう！', 'happy'); await say('kakeru', 'はしるぞー！', 'happy'); await say('moko', 'ま、まって〜！'); gate = 63; stage = 4; setMode('play');
    },
    // ---- 第3章
    async roofs() {
      await wait(.5); lead = null; await walk(kakeru, port ? 3.4 : 5, .3, 9); kakeru.dir = -1; kakeru.hop(7); await say('kakeru', 'いちばんのり！ おーい、はやく はやく！', 'happy'); await say('moko', 'はあ、はあ……。カケル、はやすぎるよお。', 'sad');
      await say('kakeru', 'とまってたら、ひが くれちゃうぞ！'); kakeru.dir = 1; await wait(.4); await say('kakeru', '……あれ？ この やね、まえにも とおったような？ ま、いいか！ いくぞ！'); lead = kakeru; setMode('play');
    },
    async fuwa() {
      setMode('scene'); pose = true; walk(kakeru, 19.2, .6, 8).then(() => { kakeru.dir = -1; }); await walk(hero, 14, .5); hero.dir = 1; walk(moko, 12.2, .7, 6); camTo = { x: 16, z: .2, k: 1.1, y: 0 };
      await say('fuwa', 'すう……。すう……。'); await say('kakeru', 'おーい！ こんな ところで ねてたら、おいてくぞ！'); fuwa.hop(4); await say('fuwa', 'ん〜……。ふわあ。わたし、フワ。スリッパだよ。');
      await say('shima', 'フワも、かたっぽなの？'); await say('fuwa', 'そうだよ〜。でもね、いそがないの。とまると、いろんな おとが きこえるから。', 'happy'); await say('kakeru', 'おと？'); await say('fuwa', 'ほら。……しーっ。');
      music('quiet'); await wait(2.2); await say('shima', '……パンを やく おと。とおくの でんしゃ。'); await say('moko', 'だれかが、だれかを よんでる こえ……。'); await say('kakeru', 'おれには、なんにも きこえないぞ。さきに いってる！'); music(CH[ci].song); walk(kakeru, 24, .5, 10);
      await say('fuwa', 'ふふ。わたしも、いっしょに いって いい？', 'happy'); await walk(fuwa, 15.9, .5, 3); fuwa.dir = -1; await join(fuwa); await say('', 'フワの ちから：バトルで 8びょうかん、あいてを ねむくする。'); camTo = null; pose = false; trail.length = 0; stage = 1; setMode('play');
    },
    async nyan() {
      setMode('scene'); pose = true; walk(kakeru, 23.8, 1, 8); await walk(hero, 25.6, .4); hero.dir = kakeru.dir = 1; nyan.dir = -1; nyan.hop(6); camTo = { x: 27, z: .2, k: 1.05, y: 0 };
      await say('nyan', 'おやおや。かたっぽが、ぞろぞろと。'); await say('nyan', 'ぼくは ニャンゴロー。この あたりの やねは、ぜんぶ ぼくの さんぽみちニャ。'); await say('shima', 'しましまの くつしたを、しらない？');
      await say('nyan', 'さあ、どうだったかニャ。ぼくと「あいてさがし」で あそんだら、おもいだすかも。', 'happy'); await say('', 'カゴで まっている かたっぽと、いろも もようも おなじ ものを さがして、とどけよう！');
      await match(false, 'ふふん。まだまだ めが なれて ないニャ。'); await say('nyan', 'へえ、いい めを してるニャ。……つづきは、ちょうちんの やねで。'); camTo = null; walk(nyan, 51.6, -.4, 12).then(() => { nyan.dir = -1; }); await wait(.7); await say('kakeru', 'まてー！ おいかけるぞ！'); pose = false; trail.length = 0; gate = 50; stage = 2; setMode('play');
    },
    async truth() {
      setMode('scene'); pose = true; await walk(hero, 35.2, .4); hero.dir = 1; walk(moko, 33.4, .6, 6); walk(fuwa, 31.7, .5, 6); await walk(kakeru, 37.8, .4, 9); camTo = { x: 35.6, z: .3, k: port ? 1.2 : 1, y: 0 }; kakeru.dir = -1; await say('moko', 'カケルは、どうして いつも はしってるの？');
      kakeru.dir = 1; await wait(1.1); await say('kakeru', '……まえに、ハシルと この やねを はしってたんだ。'); await say('kakeru', 'ふりかえったら、うしろに いなかった。', 'sad'); await wait(.8); await say('kakeru', 'だから、とまると おもいだす。', 'sad');
      await say('fuwa', '……そっか。'); await wait(.5); kakeru.hop(5); await say('kakeru', 'ほら、いくぞ！ ネコが まってる！', 'happy'); camTo = null; pose = false; trail.length = 0; stage = 3; setMode('play');
    },
    async lantern() {
      setMode('scene'); pose = true; walk(kakeru, 46.6, 1, 8); walk(moko, 45, .5, 6); walk(fuwa, 43.4, .9, 6); await walk(hero, 48.4, .4); hero.dir = kakeru.dir = 1; nyan.dir = -1; nyan.hop(7); camTo = { x: 49.9, z: .2, k: 1.05, y: 0 };
      await say('nyan', 'ようこそ、ちょうちんの やねへ。きれいだろう？ ここの かたっぽは、あずかりものニャ。'); await say('nyan', 'コレクションはくしゃくが、かって くれるのさ。'); await say('shima', '……しましまの くつしたも？');
      await say('nyan', 'しりたければ、ほんきの しょうぶニャ！', 'happy'); await say('', 'ニャンゴローの「いれかえ」に きをつけて！ まっている かたっぽの ばしょが いれかわるよ。あかく ひかったら、{水|みず}の かべか、フワの おひるねで ふせごう！');
      await match(true, 'にゃはは。めが まわったかニャ？'); await say('nyan', 'まけたニャ……。やくそくだ、はなすよ。', 'sad'); await say('nyan', 'あかと しろの くつしたは、はくしゃくの ばしゃに のせた。ひが しずんだら、しゅっぱつ するニャ。', 'sad');
      await say('shima', 'ひが しずんだら……。もう すぐだ！'); await say('nyan', 'やねの はしへ いそぐニャ。……ところで、そこの オレンジの くつ。', 'idle'); await say('nyan', 'パンやの えんとつの よこに、きみに そっくりな こが いるニャ。ずうっと、あそこを うごかない。');
      music('quiet'); await wait(1); await say('kakeru', '……パンやの、えんとつ。'); await say('kakeru', 'おれ、なんども とおった。', 'sad'); await wait(.8); await say('kakeru', 'シマ、おまえは さきに いけ。ばしゃが でちゃう。', 'sad');
      kakeru.dir = -1; await wait(1); hero.dir = -1; await walk(hero, 47.6, .5, 4); await say('shima', 'いっしょに いこう。'); lead = null; camTo = null; pose = false; trail.length = 0; stage = 4; setMode('play');
    },
    async hashiru() {
      setMode('scene'); pose = true; walk(moko, 29.4, .9, 6); walk(fuwa, 31, .5, 6); walk(hero, 27.6, .5); await walk(kakeru, 26.2, -.4, 4); hero.dir = moko.dir = fuwa.dir = kakeru.dir = -1; camTo = { x: port ? 25.3 : 25.4, z: -.4, k: port ? 1.1 : .8, y: 0 }; await wait(.6); hashiru.mood = 'idle'; await walk(hashiru, 23.9, -5.4, 2.6); await wait(.5); await walk(hashiru, 23, -.5, 3); hashiru.dir = 1;
      await say('hashiru', '……カケル？'); await say('kakeru', '…………。', 'sad'); await say('kakeru', 'ごめん。おれ、おいて いった。', 'sad'); await say('hashiru', 'ううん。「はぐれたら、うごかない」。ふたりで きめたでしょ。', 'happy');
      hashiru.dir = 1; await bring(kakeru, hashiru); await meet(kakeru, hashiru); await say('kakeru', '……パンの、いい においが する。', 'happy'); await say('hashiru', 'でしょ？ ずっと、いっしょに かぎたかったんだ。', 'happy');
      // 別れ
      kakeru.dir = 1; await say('kakeru', 'シマ。ひが、しずんじゃうぞ。', 'sad'); await say('shima', 'うん。', 'happy'); await wait(.7); await say('kakeru', '……これ、もってけ。', 'idle'); mem.push(KAKERU); hud(); sfx('join'); burst(hero.x, 1.8, hero.z, 20, ['#ff9a3a', '#ffffff']);
      await say('', '「カケルの ボタン」を もらった！ これからも バトルで 1かい、みじかい ダッシュが できる。'); await say('kakeru', 'とまって くれて、ありがとな！', 'happy'); party.splice(party.indexOf(kakeru), 1); hud(); kakeru.mood = hashiru.mood = 'happy'; walk(kakeru, 8, 1.6, 6); walk(hashiru, 9.6, 1.6, 6); await wait(3);
      kakeru.remove(); hashiru.remove(); camTo = null; pose = false; trail.length = 0; gate = 63.5; stage = 5; setMode('play');
    },
    async cart() {
      setMode('scene'); pose = true; walk(moko, 58.4, .8, 6); walk(fuwa, 56.8, .4, 6); await walk(hero, 60.4, -.4); hero.back = true; moko.dir = fuwa.dir = 1; const c = world.cart, a = add('aibo', 0, 0, 1.9); c.visible = true; let x = port ? 56 : 54; const put = () => { c.position.set(x, -.75, -9.2); a.x = x - .8; a.z = -9.05; a.y = .25; a.vy = 0; }; cartStep = dt => { x += 1.5 * dt; world.roll(1.5 * dt); put(); }; put(); a.sh.visible = false; camTo = { x: 60.8, z: -2.4, k: 1, y: 0 }; await wait(2.2);
      hero.hop(6); hero.back = false; await say('shima', '……！ いた！'); hero.back = true; hero.hop(8); await say('shima', 'おーーーい！！', 'happy'); a.dir = -1; await wait(.6); a.dir = 1; await wait(.5); a.dir = -1; a.mood = 'sad'; await wait(2.2); cartStep = dt => { x += 5 * dt; world.roll(5 * dt); put(); }; await wait(2.8); cartStep = null; c.visible = false; a.remove(); hero.back = false; hero.dir = -1; camTo = { x: 59, z: .2, k: 1, y: 0 };
      await say('shima', '……いっちゃった。', 'sad'); await wait(.8); await say('moko', 'シマ……。', 'sad'); await say('shima', 'でも、みえたよ。ぼくの こと、みてた。', 'happy'); await say('fuwa', '……しーっ。ばしゃの おとが、まだ きこえる。おかの うえの、ふるい おやしきだよ。'); hero.dir = 1; music(CH[ci].song); await say('shima', 'いこう。こんどは、ぼくの ばんだ！', 'happy'); return scenes.end();
    },
    // ---- 第4章
    async manor() {
      await wait(.6); await say('moko', 'おばけの おやしき……。く、くらいねえ。', 'sad'); await say('fuwa', 'でも、とけいの おとは やさしいよ。こち、こち。', 'happy'); await say('shima', 'このどこかに、ぼくの かたっぽが いる。いこう！'); setMode('play');
    },
    async goro() {
      setMode('scene'); pose = true; await walk(hero, 13.6, .4); hero.dir = 1; walk(moko, 11.9, .8, 6); walk(fuwa, 10.2, .4, 6); goro.dir = -1; camTo = { x: 15, z: .2, k: 1.05, y: 0 };
      await say('goro', 'おや、おきゃくさんとは めずらしい。わしは ゴロウ。この やしきに、もう なんねんも おる。'); await say('shima', 'ゴロウさんも、つかまってるの？'); await say('goro', 'ほっほ。ちがう ちがう。かえる ところが ないだけじゃ。', 'happy');
      await say('goro', 'わしの かたほうは、むかし、とおい たびに でてな。……それきりじゃよ。'); await wait(.6); await say('shima', 'ぼくの かたっぽ、ここに きたはずなんだ。あかと しろの しましま！'); await say('goro', 'ほう、しましま。それなら おくの ほうじゃ。どれ、あんない しよう。');
      await join(goro); await say('', 'ゴロウの ちから：バトルで どすんと ふみならすと、おなじ がらが となりに ならぶ。'); camTo = null; pose = false; trail.length = 0; stage = 1; setMode('play');
    },
    async count() {
      setMode('scene'); pose = true; await walk(hero, 25.8, .4); hero.dir = 1; walk(moko, 24.1, .8, 6); walk(fuwa, 22.4, .4, 6); walk(goro, 20.8, .9, 6); count.dir = -1; count.hop(5); camTo = { x: 27.2, z: .2, k: 1.05, y: 0 };
      await say('count', 'ようこそ、わたしの コレクションへ。どの こも、せかいに ひとつきり。うつくしいだろう？'); await say('shima', 'しましまの くつしたを かえして！'); await say('count', 'かえす？ ……ふむ。きみも、ひとりぼっちの かたっぽ なのだね。');
      await say('count', 'ここに いれば、もう さびしくない。きみの ばしょも あけて あるよ。', 'happy'); await say('shima', 'ぼくは、ひとりぼっちじゃない！'); await say('', 'つくえの かたっぽを、おなじ がらの かたっぽに かさねて、ペアを つくろう！');
      await pairs(false, 'ほら、ここに いる ほうが いい。'); await say('count', 'ペア……。そんなに いい ものかね。', 'sad'); await wait(.5); burst(count.x, 1.8, count.z, 20, ['#d9c4ff', '#ffffff']); count.x = 54; count.z = -.6; await say('goro', 'はくしゃくは、わるい やつでは ないんじゃ。……ただ、な。'); camTo = null; pose = false; trail.length = 0; gate = 37.4; stage = 2; setMode('play');
    },
    // かべごしの2人。遊ぶ人にだけ、両方が見える
    async voice() {
      setMode('scene'); pose = true; aibo = add('aibo', 42.4, .4); aibo.dir = -1; walk(moko, 34.9, .8, 6); walk(fuwa, 33.2, .4, 6); walk(goro, 31.6, .9, 6); await walk(hero, 36.9, .4); hero.dir = 1; camTo = { x: 39, z: .2, k: port ? 1.15 : .95, y: 0 };
      await say('shima', 'いきどまりだ……。', 'sad'); music('quiet'); await wait(1.2); await walk(aibo, 40.6, .4, 2.4); aibo.dir = -1; await knock(3, 39.6); await wait(.5); await say('shima', '……いまの、なに？'); await say('moko', 'かべの むこうに、だれか いる！'); await knock(3, 39.6);
      for (let miss = 0; ; miss++) { const n = await taps(38.4); if (n === 3) break; await wait(.4); if (n) await say('fuwa', miss ? 'トン、トン、トン。……3かい、きこえたよ。' : 'ちょっと ちがうみたい。もう いちど、きいてみて。……ほら。'); aibo.hop(4); await knock(3, 39.6); }
      await wait(.5);
      aibo.mood = 'happy'; aibo.hop(7); await knock(3, 39.6); await say('aibo', '……シマ？'); await wait(.6); hero.hop(8); await say('shima', 'シマ！！', 'happy'); await wait(.5);
      count.x = 43.4; count.z = -.4; count.dir = -1; burst(43.4, 1.8, 0, 16, ['#d9c4ff', '#ffffff']); await wait(.7); aibo.mood = 'sad'; await say('count', 'だめだよ。そとは さむいし、また はぐれて しまう。', 'sad'); await say('aibo', 'シマ、おくの ひろまだ！', 'sad'); burst(42, 1.8, 0, 30, ['#d9c4ff', '#ffffff']); aibo.x = 53.9; aibo.z = -2; aibo.dir = -1; count.x = 52; count.z = -.4; await wait(.9);
      await say('goro', 'シマよ。この かべは、うごくんじゃ。ふるい くつは、ふるい みちを しっておる。'); await walk(goro, 35.4, 1.4, 5); goro.dir = 1; goro.hop(8); await wait(.65); sfx('stomp'); const w = world.slide; let v = 0; cartStep = dt => { v += dt * 3; w.position.z -= v * dt; }; await wait(2.3); cartStep = null; w.visible = false;
      await say('shima', 'ありがとう、ゴロウさん！ いこう！'); music('manor'); camTo = null; pose = false; trail.length = 0; gate = 51; stage = 3; setMode('play');
    },
    async hall() {
      setMode('scene'); pose = true; walk(moko, 47.1, .9, 6); walk(fuwa, 45.4, .4, 6); walk(goro, 43.8, .9, 6); await walk(hero, 48.9, .4); hero.dir = 1; count.dir = -1; camTo = { x: 50.9, z: -.2, k: port ? 1.15 : 1.05, y: 0 };
      await say('aibo', 'シマ！', 'happy'); hero.hop(7); await say('count', 'どうして、いこうと するんだい。ここには、こんなに なかまが いるのに。', 'sad'); await wait(.6);
      await say('count', 'わたしは オバケ。はじめから ひとりで、ペアの あいても いない。', 'sad'); await say('count', 'だから、ひとりぼっちを あつめた。ひとりぼっちが たくさん いれば、さびしくないと おもって。', 'sad'); await wait(.7); await say('shima', '……それでも、ぼくは むかえに きたんだ。');
      await say('', 'はくしゃくの「まっくら」に きをつけて！ くらく なったら、ゆびの ちかくが あかるく なるよ。{水|みず}の かべか、フワの おひるねで ふせげる。');
      await pairs(true, 'いかないで おくれ……。'); music('quiet'); count.x = 55.6; count.z = -.2; count.dir = -1; aibo.x = 51.8; aibo.z = .2; aibo.dir = -1; hero.x = 50; hero.z = .2; hero.dir = 1; camTo = { x: port ? 52.5 : 52.2, z: .2, k: port ? 1.25 : .9, y: 0 }; aibo.mood = hero.mood = 'happy'; await wait(1.2);
      await say('aibo', 'ばしゃから、きみが みえたよ。ちいさく てを ふってた。', 'happy'); await say('shima', 'て、ないけどね。', 'happy'); await wait(.5); await say('aibo', 'うん。でも、みえたんだ。', 'happy'); aibo.dir = 1; hero.mood = 'idle'; await wait(.8);
      await say('count', '……いいものだね。ペアって。', 'sad'); await wait(.6); await walk(goro, 54.1, .4, 3); goro.dir = 1; await say('goro', 'どれ。わしも かたほう、おまえさんも かたほう。くつと オバケで、ペアに ならんか。'); await wait(.9); count.dir = -1; await say('count', '……くつと、オバケで？'); await say('goro', 'おそろいで なくても、ペアは ペアじゃ。', 'happy'); await wait(.5);
      goro.hop(6); count.hop(6); await say('count', '……ふふ。ふふふ。へんな ペアだ。', 'happy'); burst(54.9, 2, .3, 30, ['#d9c4ff', '#ffcf8a', '#ffffff']); sfx('meet'); await wait(.8); await say('count', 'きめた。この こたちの あいてを、ふたりで さがしに いくよ。', 'happy');
      party.splice(party.indexOf(goro), 1); party.unshift(aibo); hud(); sfx('join'); await say('', 'もう ひとりの シマが いっしょに あるく ことに なった！'); await say('goro', 'きをつけてな。バルコニーから、いえの あかりが みえるはずじゃ。', 'happy'); aibo.mood = hero.mood = 'idle'; camTo = null; pose = false; trail.length = 0; gate = 68; stage = 4; setMode('play');
    },
    async window() {
      setMode('scene'); pose = true; await walk(hero, 65.2, -1.6, 4); await walk(aibo, 67, -1.6, 4); walk(moko, 63.3, -.9, 5); walk(fuwa, 61.6, -.6, 5); hero.back = aibo.back = true; hero.dir = aibo.dir = 1; camTo = { x: 65.8, z: -2.4, k: port ? 1.05 : .9, y: .6 }; await wait(2.6);
      hero.back = false; hero.dir = 1; await say('shima', '……あの まどの あかり。'); aibo.back = false; aibo.dir = -1; await say('aibo', 'うん。ぼくたちの いえだ。', 'happy'); await wait(.8); await say('shima', 'かえろう。ふたりで。', 'happy'); await wait(.4); return scenes.end();
    },
    // ---- 最終章
    async road() {
      await wait(.6); await say('aibo', 'よるが、もうすぐ おわるね。'); await say('shima', 'あの おかの したが、ぼくたちの いえだよ。', 'happy'); await say('moko', 'シマが ふたり いると、しましまが いっぱいだねえ。', 'happy'); setMode('play');
    },
    // モコ：長押しで合図の光を送ると、川むこうから返ってくる
    async signal() {
      setMode('scene'); pose = true; await walk(hero, 11.8, .5); walk(aibo, 10.2, .7, 6); walk(fuwa, 8.6, .4, 6); await walk(moko, 14.2, -1.6, 5); moko.dir = 1; hero.dir = 1; camTo = { x: 13.4, z: -1.2, k: port ? 1.15 : 1, y: .5 };
      await say('moko', '……あのね。かわの むこうに、ちいさな まどが あるの。'); await say('moko', 'フカと、やくそくしてたの。まいごに なったら、よるの おわりに ひかろうって。'); await say('moko', 'でも、ちゃんと ひかれるかな……。', 'sad'); music('quiet'); moko.back = true;
      const gl = world.halo('#e6c2ff', 1, moko.x, 1.4, moko.z + .3, 0), far = world.far;
      for (let i = 0; i < 2; i++) { let c = 0, beat = 0; await doWish(moko, touch ? 'がめんを ながおし して、ひかりを おくろう' : 'ながおし して、ひかりを おくろう', (dt, on) => { c = Math.max(0, Math.min(1, c + (on ? dt / 1.8 : -dt / 1.5))); gl.material.opacity = c * .95; gl.scale.setScalar(1 + c * 8); if (on && (beat -= dt) <= 0) { beat = .45; sfx('glow'); } return c >= 1; });
        burst(moko.x, 1.6, moko.z, 16, ['#e6c2ff', '#ffffff']); let f = 1; await doWish(moko, '……', dt => { f -= dt / 1.1; gl.material.opacity = Math.max(0, f); return f <= 0; }); if (!i) { await wait(1); await say('fuwa', 'もう いちど。……こんどは、ゆっくりね。'); moko.back = true; } }
      await wait(1.3); let f = 0; sfx('glow'); await doWish(moko, '……！', dt => { f += dt; far.material.opacity = Math.max(0, Math.sin(f * 3.2)) * .95; return f > 3.4; }); far.material.opacity = .6; moko.back = false; moko.hop(8); await say('moko', '……フカだ！ フカが、ひかってる！', 'happy');
      fuka = add('fuka', 21.5, -.6); await walk(fuka, 17.8, -.6, 5); fuka.dir = -1; camTo = { x: port ? 16 : 14.6, z: -1, k: port ? 1.15 : 1.05, y: port ? .5 : -.6 }; await say('fuka', 'モコ、みえたよ。いちばん ちいさくて、いちばん きれいな ひかり。', 'happy'); await bring(moko, fuka); await meet(moko, fuka); music(CH[ci].song);
      moko.dir = -1; await say('moko', 'わたし、くらいの こわかったけど……みんなが いたから、ひかれたの。', 'happy'); mem.push(MOKO); hud(); sfx('join'); await say('', '「モコの ボタン」を もらった！'); far.material.opacity = 0; party.splice(party.indexOf(moko), 1); hud(); moko.mood = fuka.mood = 'happy'; walk(moko, 24.5, -1.4, 4.4); await walk(fuka, 26, -1.4, 4.4); moko.remove(); fuka.remove(); gl.removeFromParent(); gl.material.dispose(); await wait(.4);
      camTo = null; pose = false; trail.length = 0; gate = 39; stage = 1; setMode('play');
    },
    // フワ：聞こえた足音と同じ数だけ返事をすると、片割れが近づいてくる（3回）
    async still() {
      setMode('scene'); pose = true; await walk(hero, 27.2, .5); walk(aibo, 25.6, .7, 6); await walk(fuwa, 29.4, -.3, 3.4); hero.dir = 1; fuwa.dir = -1; camTo = { x: 28.8, z: 0, k: port ? 1.1 : .95, y: 0 };
      await say('fuwa', 'ねえ。ちょっと、とまって いい？'); await say('shima', 'なにか きこえるの？'); music('quiet'); await say('fuwa', 'しーっ……。とおくで、ポフ、ポフって。'); fuwa.dir = 1; powa = add('powa', 44, -.3); powa.dir = -1;
      // 相手の足音：床を鳴らして、文字でも見せる
      const call = async n => { await wait(.35); $('#hint').textContent = '……'; document.body.classList.add('bring'); wish = { who: { x: Math.min(powa.x, port ? 33 : 37), z: -.3 }, step: () => false }; for (let i = 0; i < n; i++) { $('#hint').textContent = 'ポフ '.repeat(i + 1).trim(); sfx('paff'); powa.hop(3); burst(powa.x, .4, powa.z, 4, ['#ffd0e4']); await wait(.62); } await wait(.5); wish = null; document.body.classList.remove('bring'); await wait(.25); };
      await say('fuwa', 'わたしも、おなじ かずだけ ならして みるね。いっしょに やって くれる？', 'happy');
      for (const [r, n] of [2, 4, 3].entries()) { for (let miss = 0; ; miss++) { await call(n); const m = await taps(fuwa.x, PAFF); await wait(.3); if (m === n) break; if (m) await say('fuwa', miss ? `ポフが、${n}かい きこえたよ。` : 'あれ？ ちょっと ちがったかな。もう いちど、きいてみよう。'); }
        fuwa.hop(5); await walk(powa, [38, 34.4, 32.6][r], -.3, 4); if (r < 2) await say('fuwa', ['……きこえたみたい！ すこし、ちかくなった。', 'この ならしかた……。もしかして！'][r], 'happy'); }
      await say('fuwa', '……やっぱり、ポワだ！', 'happy'); walk(fuwa, 30, -.3, 2); await walk(powa, 31.6, -.3, 2.4); powa.dir = -1; await meet(fuwa, powa); await say('powa', 'フワ〜。おへんじ、ちゃんと きこえたよ。', 'happy'); await say('fuwa', 'うん。ゆっくり きいてたら、あえた。', 'happy'); music(CH[ci].song);
      fuwa.dir = -1; await say('fuwa', 'シマ、シマ。いそぐ ひも、たまに とまってね。いい おとが するから。', 'happy'); mem.push(FUWA); hud(); sfx('join'); await say('', '「フワの ボタン」を もらった！'); party.splice(party.indexOf(fuwa), 1); hud(); fuwa.mood = powa.mood = 'happy'; walk(fuwa, 21.5, 1.8, 3.4); await walk(powa, 23.2, 1.8, 3.4); fuwa.remove(); powa.remove(); await wait(.4);
      camTo = null; pose = false; trail.length = 0; gate = 47; stage = 2; setMode('play');
    },
    // みんなで ペアづくり（負けはない）
    async all() {
      setMode('scene'); pose = true; await walk(hero, 41.6, .5); await walk(aibo, 40, .6, 5); hero.dir = aibo.dir = 1; camTo = { x: port ? 44.6 : 44.4, z: -.4, k: port ? 1.65 : 1.1, y: .3 };
      await say('shima', 'わあ。かたっぽが、こんなに……。'); await say('aibo', 'みんな、まいごなんだ。まちも、まっくら。', 'sad'); await say('shima', 'よし、ぼくたちで あいてを さがそう！', 'happy'); await say('aibo', 'でも、ふたりじゃ あさまで かかるよ……。', 'sad'); await wait(.5);
      boss = add('oyabun', 56, -.9, 3.2); chuta = add('chuta', 57.6, 1.3, 2.3); wanda = add('wanda', 59, .1, 2.9); nyan = add('nyan', 60.6, -1.5, 2.9); count = add('count', 62, -1.9, 3.2); count.float = true; goro = add('goro', 63.4, 1.1, 2.2); sfx('join');
      walk(boss, 44.4, -1.5, 9); walk(chuta, 44, 1.5, 9); walk(wanda, 46.2, .3, 9); walk(nyan, 47.4, -1.8, 9); walk(count, 49.6, -1.4, 9); await walk(goro, 48.4, 1.3, 9); [boss, chuta, wanda, nyan, count, goro].forEach(a => { a.dir = -1; a.hop(6); });
      await say('oyabun', 'がはは！ しわけなら、おれさまに まかせろ！', 'happy'); await say('wanda', 'ぼくも、みつけるの とくい！', 'happy'); await say('nyan', 'めが いいのは、だれだったかニャ？', 'happy'); await say('count', 'ひとりも、ひとりぼっちに しない。……こんどは、ほんとうにね。', 'happy'); await say('', 'みんなで かたっぽを そろえよう！ まけは ないから、あわてなくて だいじょうぶ。');
      actors.forEach(a => { a.m.visible = a.sh.visible = false; }); camTo = { x: 45, z: 0, k: .8, y: port ? -3.4 : -1.6 }; const n = [10, 13, 16][levelIndex()];
      const r = await pairBattle({ count: 9, pairs: 3, like: [0, .15, .35][levelIndex()], moko: 6, coop: { goal: n, last: { a: ['mitten', 0], b: ['rainboot', 10] }, steps: [{ at: 0, id: 'oyabun', text: 'おやぶん「よーく みろよ！」', act: 'glow' }, { at: Math.round(n * .25), id: 'wanda', text: 'ワンダ「ここに あるよ！」', act: 'glow' }, { at: Math.round(n * .5), id: 'nyan', text: 'ニャンゴロー「ならべたニャ」', act: 'line' }, { at: Math.round(n * .75), id: 'count', text: 'はくしゃく「さわるだけで いい」', act: 'zip' }] } });
      actors.forEach(a => { a.m.visible = a.sh.visible = true; }); stats.items += r.me; stats.best = Math.max(stats.best, r.best); world.lost.forEach(p => { p.visible = false; }); camTo = { x: 45, z: -2, k: port ? 1.5 : 1.25, y: 1.4 }; actors.forEach(a => { a.back = true; }); music('quiet'); await wait(1);
      for (let i = 1; i <= world.panes; i++) { world.light(i); if (i % 2) sfx(i % 4 === 1 ? 'tap' : 'glow'); await wait(.13); } flash = .3; await wait(1.4); actors.forEach(a => { a.back = false; a.mood = 'happy'; }); music(CH[ci].song); camTo = { x: 44.7, z: -.4, k: port ? 1.7 : 1.1, y: .3 };
      await say('chuta', 'まちが、ひかってる……！', 'happy'); await say('goro', 'ちがう ふたつも、ええ コンビに なったのう。', 'happy'); await say('oyabun', 'ほれ、いけ。ひが のぼるまえに、かえるんだろ？', 'happy'); hero.dir = aibo.dir = 1; await say('shima', 'みんな、ありがとう！', 'happy');
      [boss, chuta, wanda, nyan, count, goro].forEach(a => { a.hop(7); }); await wait(.8); actors.forEach(a => { a.mood = 'idle'; }); camTo = null; pose = false; trail.length = 0; gate = 63; stage = 3; music('quiet'); setMode('play');
    },
    async door() {
      setMode('scene'); pose = true; await walk(aibo, 58.2, -1.6, 3.4); await walk(hero, 60, -1.6, 3.4); hero.back = aibo.back = true; camTo = { x: 60.4, z: -2.6, k: port ? 1.1 : 1.05, y: port ? .7 : -.7 }; await wait(1.8); hero.back = false; hero.dir = -1; await say('shima', '……ただいま。', 'happy'); aibo.back = false; aibo.dir = 1; await say('aibo', 'ただいま。', 'happy'); await wait(.5); await fade(1);
      const set = (a, x, z) => { a.x = x; a.z = z; a.moving = 0; a.dir = 1; a.back = false; a.mood = 'idle'; }; set(hero, 82.6, .3); set(aibo, 81.1, .3); camTo = { x: 84.6, z: -.6, k: port ? 1.25 : 1, y: .2 }; cp.set(84.6, 0, -.6); await wait(.4); await fade(0); await wait(.6);
      await say('aibo', 'ひきだし、あいたままだ。'); await say('shima', '……ずっと、あけて まっててくれたんだね。', 'happy'); const box = { id: 'shima', x: 86.7, z: -.8, dir: 1 }; await bring(hero, box, aibo, `${touch ? 'ゆびで ' : ''}ふたりを ひきだしへ つれていこう`);
      for (const [a, x] of [[hero, 87.4], [aibo, 86.4]]) { a.moving = 0; a.vy = 9; sfx('tap'); let t = 0; const x0 = a.x, z0 = a.z; await doWish(a, '', dt => { t = Math.min(1, t + dt / .6); a.x = x0 + (x - x0) * t; a.z = z0 + (-2.7 - z0) * t; return t >= 1; }); a.sh.visible = false; await wait(.25); }
      hero.dir = -1; aibo.dir = 1; camTo = { x: 87, z: -2, k: port ? .8 : .66, y: -.2 }; await wait(1.2); await say('shima', 'ねえ、シマ。'); await say('aibo', 'なあに、シマ。'); await say('shima', '……なんでもない。', 'happy'); hero.mood = aibo.mood = 'happy'; await wait(1.6); await fade(1); music('home'); setClear(ci); await playEnding(); return scenes.end();
    },
    async end() {
      const c = CH[ci]; setMode('scene'); setClear(ci); if (CH[ci + 1]) setLast(ci + 1); if (!c.last) { walk(hero, hero.x + 2.4, .3); await wait(.5); await fade(1); } $('#end h2').textContent = c.last ? 'おしまい' : `ステージ ${ci + 1} クリア！`; $('#endmsg').textContent = c.msg; $('#next').hidden = !CH[ci + 1]; $('#endpic').replaceChildren(...['shima', ...party.map(a => a.id)].map(k => portrait(k, 'happy')));
      $('#stats').replaceChildren(...[['むずかしさ', level().name], ['しわけた かず', stats.items + 'こ'], ['さいこう れんぞく', stats.best + 'かい'], ['しらべた もの', `${seen.size} / ${c.spots.length}`]].flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; })); $('#end').hidden = false; sfx('win');
    },
  };
  // ---- 章。on = [段階, この x をこえたら, 場面]
  let cartStep = null;
  const CH = [{
    name: 'コインランドリーの うらろじ', song: 'walk', msg: 'つづきは「おちばの こうえん」へ。', intro: 'intro', on: [[0, 12.8, 'picha'], [1, 24.6, 'chuta'], [2, 42.4, 'boss'], [3, 55.6, 'end']],
    cast() { gate = 26.6; picha = add('picha', 16.2, .2); picha.dir = -1; chuta = add('chuta', 28.5, .2, 2.3); chuta.dir = -1; mito = add('mito', 30.6, -2.3); mito.dir = -1; boss = add('oyabun', 46.4, -1, 3.3); boss.dir = -1; },
    chats: () => [stage >= 2 && { x: chuta.x, z: chuta.z, h: 2.3, talk: 1, go: () => say('chuta', stage < 3 ? 'おやぶんは この さきだよ。カゴさばきが すごいんだ！' : 'おやぶんに かつなんて、すごいや！') }, stage >= 3 && { x: boss.x, z: boss.z, h: 3.3, talk: 1, go: () => say('oyabun', 'これからは、かたっぽが そろうのを てつだうコレクションに するかな！', 'happy') }],
    spots: [
      { x: 1.3, z: -4.2, n: 'wash', go: async () => { await say('shima', 'ごうん、ごうん。おおきな せんたくき。みんな ぐるぐる まわって、たのしそう。'); await say('shima', 'ぼくたちも、いつも いっしょに まわって いたっけ。'); } },
      { x: 9.5, z: -3.2, n: 'vend', go: async () => { await say('shima', 'ぴかぴかの じどうはんばいき。したの すきまに……10えんだまが ひとつ。'); await say('shima', 'この 10えんも、ひとりぼっちなのかな。', 'sad'); } },
      { x: 31.9, z: -4.6, n: 'post', go: async () => { await say('shima', 'かべがみに えが かいてある。「さがしています　あかと しろの くつした」……。'); await say('shima', 'これ、ぼくたちだ！ あの {子|こ}が、さがして くれて いるんだ！', 'happy'); } },
    ],
  }, {
    name: 'おちばの こうえん', song: 'park', msg: 'つづきは「ゆうやけの しょうてんがい」へ。', intro: 'park', on: [[0, 13, 'kakeru'], [1, 24.8, 'wanda'], [2, 34.4, 'moko'], [3, 47.2, 'treasure'], [4, 60, 'end']],
    cast() { gate = 27; mito = add('mito', -1.7, .8); party = [mito]; mem = [PICHA]; kakeru = add('kakeru', 17.5, .3); wanda = add('wanda', 20, .2, 3.1); moko = add('moko', 38, -3.3); picha = null; },
    tick() { if (stage === 0) { kakeru.x = 17.6 + Math.sin(clock * 1.7) * 2.4; kakeru.dir = Math.cos(clock * 1.7) > 0 ? 1 : -1; kakeru.moving = 1; } },
    chats: () => [stage >= 4 && { x: wanda.x, z: wanda.z, h: 3.1, talk: 1, go: () => say('wanda', 'また あそぼうね！ こんどは もっと はっぱを あつめて おくよ！', 'happy') }],
    spots: [
      { x: 8.6, z: -3.3, n: 'bench', go: async () => { await say('shima', 'ベンチの うえに、むぎわらぼうしが ひとつ。だれかの わすれものだ。'); await say('shima', 'きっと いまごろ、さがして いるよね。……ぼくの こともかな。'); } },
      { x: 20.6, z: -4.5, n: 'pond', go: async () => { await say('shima', 'いけに、はっぱが ぷかぷか ういてる。'); await say('shima', 'のぞきこんだら、ぼくが ふたり！ ……なあんだ、みずに うつった ぼくだった。', 'sad'); } },
      { x: 40.4, z: -4, n: 'board', go: async () => { await say('shima', 'また はりがみだ！ こんどは くつしたが ふたつ、ならんで かいて ある。'); await say('shima', '「ずっと まってる」って。……うん。ぜったい ふたりで かえるからね！', 'happy'); } },
    ],
  }, {
    name: 'ゆうやけの しょうてんがい', song: 'roof', msg: 'つづきは「はくしゃくの おやしき」へ。', intro: 'roofs', on: [[0, 12.4, 'fuwa'], [1, 24.8, 'nyan'], [2, 34.2, 'truth'], [3, 47.2, 'lantern'], [4, 28.4, 'hashiru', 'back'], [5, 59.4, 'cart']],
    cast() { gate = 27; kakeru = add('kakeru', -1.7, .7); moko = add('moko', -3.2, .9); party = [kakeru, moko]; mem = [PICHA, MITO]; fuwa = add('fuwa', 17, -1.2); fuwa.y = .4; nyan = add('nyan', 28.6, .2, 3); hashiru = add('hashiru', 21.7, -5.5); hashiru.dir = 1; picha = mito = null; },
    // えんとつの かげの ハシル：ふだんは出たり入ったり。カケルが近いと かくれ、通りすぎると見送る
    tick(dt) {
      if (stage > 4 || mode === 'title' || (stage === 4 && mode !== 'play')) return; const h = hashiru, near = Math.abs(kakeru.x - 22) < 3; if (near) h.miss = 4.2; else h.miss = Math.max(0, (h.miss || 0) - dt);
      const c = clock % 7.5, out = !near && (h.miss > 0 || c < 3.2), to = out ? 23.7 : 21.7, dx = to - h.x, s = Math.min(Math.abs(dx), (out ? 2.6 : 3.4) * dt); h.x += Math.sign(dx) * s; h.moving = Math.abs(dx) > .04 ? 1 : 0;
      h.mood = h.miss > 0 && out ? 'sad' : 'idle'; h.dir = h.moving ? Math.sign(dx) : h.miss > 0 ? (kakeru.x > h.x ? 1 : -1) : c < 1.9 ? 1 : -1; if (out && !h.moving && h.miss > 0 && !h.called) { h.called = 1; h.hop(6); } if (near) h.called = 0;
    },
    chats: () => [stage >= 4 && { x: nyan.x, z: nyan.z, h: 3, talk: 1, go: () => say('nyan', stage < 5 ? 'えんとつは、ひだりニャ。……いそがなくて いいのかニャ？' : 'きみは、ばかだニャ。……いい ばかだニャ。', stage < 5 ? 'idle' : 'happy') }],
    spots: [
      { x: 8.6, z: -3.3, n: 'cock', go: async () => { await say('shima', 'やねの うえの、かざみどり。くるくる まわって、いちばん とおくを みてる。'); await say('shima', 'ねえ、ぼくの かたっぽ、みえる？'); } },
      { x: 20.6, z: -2.9, n: 'chimney', go: async () => { await say('shima', 'パンやさんの えんとつだ。いい におい！', 'happy'); if (stage < 4) { await say('shima', '……あれ？ うしろに、だれか いた ような。'); if (party.includes(kakeru)) await say('kakeru', 'シマー！ おいてくぞー！'); } else if (stage > 4) await say('shima', 'ここで、ずっと まってたんだね。'); } },
      { x: 40.4, z: -3.6, n: 'scope', go: async () => { await say('shima', 'ぼうえんきょうだ。……とおくに、あかりの ついた まどが ひとつ。'); await say('shima', 'まどべに、くつしたが ひとつも ない せんたくばさみが、ふたつ ならんでる。'); } },
    ],
  }, {
    name: 'はくしゃくの おやしき', song: 'manor', msg: 'つづきは さいごの ステージ「しょうねんの いえ」へ。', intro: 'manor', on: [[0, 12.4, 'goro'], [1, 24.6, 'count'], [2, 36, 'voice'], [3, 47.6, 'hall'], [4, 63.6, 'window']],
    cast() { gate = 27; moko = add('moko', -1.8, .8); fuwa = add('fuwa', -3.4, .5); party = [moko, fuwa]; mem = [PICHA, MITO, KAKERU]; goro = add('goro', 16.4, .3, 2.2); goro.dir = -1; count = add('count', 28.6, -.2, 3.4); count.dir = -1; count.float = true; kakeru = picha = mito = aibo = null; world.slide.visible = true; world.slide.position.z = -1.3; },
    chats: () => [stage >= 4 && { x: count.x, z: count.z, h: 3.4, talk: 1, go: () => say('count', 'まずは、この みずたまの こから はじめよう。あいては、どこに いるのかな。', 'happy') }, stage >= 4 && { x: goro.x, z: goro.z, h: 2.2, talk: 1, go: () => say('goro', 'わしの かたほうも、どこかで だれかと ペアに なって おるかも しれんのう。', 'happy') }],
    spots: [
      { x: 9.8, z: -3.8, n: 'portrait', go: async () => { await say('shima', 'はくしゃくの えだ。……となりが、ひとりぶん あいてる。'); } },
      { x: 20.4, z: -3.8, n: 'case', go: async () => { await say('shima', 'ガラスの なかの かたっぽ。ほこり ひとつ ついてない。'); if (party.includes(goro)) await say('goro', 'まいばん、はくしゃくが ひとりずつ みがいて おるんじゃ。「おやすみ」と いいながらな。'); } },
      { x: 58.8, z: -3.8, n: 'chairs', go: async () => { await say('shima', 'おおきな いすが、ふたつ。かたほうだけ、ぴかぴかの まま。'); if (stage > 3) await say('aibo', 'もう、ゴロウさんが すわれるね。', 'happy'); } },
    ],
  }, {
    name: 'しょうねんの いえ', song: 'home', last: true, msg: 'あそんでくれて、ありがとう。きみの かたっぽも、きっと どこかで まっています。', intro: 'road', on: [[0, 11, 'signal'], [1, 26.4, 'still'], [2, 40.4, 'all'], [3, 57.6, 'door']],
    cast() { gate = 19; aibo = add('aibo', -1.6, .7); moko = add('moko', -3.1, .4); fuwa = add('fuwa', -4.6, .8); party = [aibo, moko, fuwa]; mem = [PICHA, MITO, KAKERU]; kakeru = picha = mito = null; world.light(0); world.far.material.opacity = 0; world.lost.forEach(p => { p.visible = true; }); },
    chats: () => stage === 3 ? [[boss, 'oyabun', 'かたっぽが いたら、いつでも つれてこい！'], [wanda, 'wanda', 'また あそぼうね！'], [nyan, 'nyan', 'やねの うえから、みてるニャ。'], [count, 'count', 'さあ、つぎの まちへ いこうか、ゴロウ。']].map(([a, id, t]) => ({ x: a.x, z: a.z, h: 3, talk: 1, go: () => say(id, t, 'happy') })) : [],
    spots: [
      { x: 3.4, z: -4, n: 'town', go: async () => { await say('shima', 'まちは、まだ ねてる。まどが みんな まっくら。'); } },
      { x: 28.8, z: -3.2, n: 'bench', go: async () => { await say('shima', 'ベンチだ。ふたりで すわるのに、ちょうど いい おおきさ。', 'happy'); } },
      { x: 52, z: -3.8, n: 'lamp', go: async () => { await say('shima', 'がいとうの あかりが、うすく なってきた。'); await say('aibo', 'あさが、くるんだね。', 'happy'); } },
    ],
  }];
  let act = null, goTo = null, pose = false; // pose = 仲間が並んでいる間は、ついて歩かない
  // 光や相手をえらぶと、そばまで歩いてから内容をひらく
  const approach = a => { goTo = a; target = { x: a.talk ? a.x + (hero.x < a.x ? -1.9 : 1.9) : a.x, z: a.talk ? a.z : a.z + 1.1 }; };
  const open = async () => { const a = goTo; goTo = target = null; if (a.talk) hero.dir = a.x > hero.x ? 1 : -1; else hero.back = true; setMode('scene'); if (a.n) seen.add(a.n); await a.go(); hero.back = false; setMode('play'); };

  // ---- 操作
  const keys = new Set(), KEY = { ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' }; let stick = null, flash = 0; const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const things = () => [...CH[ci].chats().filter(Boolean), ...CH[ci].spots], v3 = new T.Vector3(), toScreen = (x, y, z) => { v3.set(x, y, z).project(cam); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight }; };
  const kk = e => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  addEventListener('keydown', e => { if (active()) return; if (e.key === 'Enter' || e.key === ' ') { if (adv) { e.preventDefault(); if (!e.repeat) adv(); } else if (mode === 'play' && act) { e.preventDefault(); if (!e.repeat) approach(act); } return; } const k = kk(e); if (k && bringing) { e.preventDefault(); keys.add(k); return; } if (k && mode === 'play') { e.preventDefault(); keys.add(k); target = goTo = null; } });
  addEventListener('keyup', e => { keys.delete(kk(e)); }); addEventListener('blur', () => { keys.clear(); stick = null; $('#stick').hidden = true; });
  $('#talk').addEventListener('pointerdown', e => { e.preventDefault(); adv?.(); });
  $('#view').addEventListener('pointerdown', e => { if (wish) { wish.press = true; wish.hit++; return; } if (tapping) { tapWall(); return; } if (bringing) { bringing.on = true; bringTo(e); return; } if (mode === 'play' && !stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: 0 }; });
  addEventListener('pointermove', e => { if (bringing?.on) { bringTo(e); return; } if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy); if (l > 12 && !stick.on) { stick.on = 1; target = goTo = null; const s = $('#stick'); s.hidden = false; s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; } if (stick.on) { const m = Math.min(1, l / 46) / (l || 1); stick.dx = dx * m; stick.dy = dy * m; $('#stick i').style.translate = `${stick.dx * 36}px ${stick.dy * 36}px`; } });
  const up = e => { if (wish) wish.press = false; if (bringing) bringing.on = false; if (!stick || e.pointerId !== stick.id) return; if (!stick.on && e.type === 'pointerup' && mode === 'play') { const hit = things().map(a => { const p = toScreen(a.x, a.talk ? a.h * .5 : 1.7, a.z); return [Math.hypot(p.x - stick.x, p.y - stick.y), a]; }).sort((a, b) => a[0] - b[0])[0]; if (hit[0] < (hit[1].talk ? 62 : 54)) { sfx('tap'); approach(hit[1]); stick = null; $('#stick').hidden = true; return; } goTo = null; ray.setFromCamera(new T.Vector2(stick.x / innerWidth * 2 - 1, 1 - stick.y / innerHeight * 2), cam); const p = ray.ray.intersectPlane(floor, new T.Vector3()); if (p) target = { x: p.x, z: Math.max(-4.4, Math.min(4.9, p.z)) }; } stick = null; $('#stick').hidden = true; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('#mute').onclick = () => { const m = toggle(), b = $('#mute'); b.setAttribute('aria-pressed', m); b.setAttribute('aria-label', m ? 'おとを だす' : 'おとを けす'); b.blur(); };

  const blocked = (x, z) => x < -9.5 || x > gate || z < -4.45 || z > 5 || solids.some(s => x > s[0] && x < s[1] && z > s[2] && z < s[3]);
  function play(dt) {
    let x = 0, z = 0; if (keys.size) { x = keys.has('r') - keys.has('l'); z = keys.has('d') - keys.has('u'); } else if (stick?.on) { x = stick.dx; z = stick.dy; }
    else if (target) { x = target.x - hero.x; z = target.z - hero.z; const l = Math.hypot(x, z); if (l < .15) { target = null; x = z = 0; } }
    const l = Math.hypot(x, z); hero.moving = 0;
    if (l > .08) { const sp = 6 * dt * Math.min(1, keys.size || target ? 1 : l * 1.2) / l, nx = hero.x + x * sp, nz = hero.z + z * sp, ox = hero.x, oz = hero.z; if (!blocked(nx, hero.z)) hero.x = nx; if (!blocked(hero.x, nz)) hero.z = nz;
      if (Math.hypot(hero.x - ox, hero.z - oz) > .001) { hero.moving = 1; if (Math.abs(x) > .1 * l) hero.dir = x > 0 ? 1 : -1; hero.back = z < 0 && Math.abs(z) > Math.abs(x) * 1.2; } else target = null; } else hero.back = false;
    const on = CH[ci].on.find(e => e[0] === stage && (e[3] ? hero.x < e[1] : hero.x > e[1])); if (on) { if (on[2] === 'end') stage++; return scenes[on[2]](); }
    if (goTo) { const g = Math.hypot(goTo.x - hero.x, goTo.z - hero.z); if (!target && g < 5) return open(); if (!target) goTo = null; }
    act = things().map(s => [Math.hypot(s.x - hero.x, s.z - hero.z), s]).filter(s => s[0] < 7.5).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  }
  function follow(dt) {
    const h = trail[0]; if (!h || Math.hypot(h.x - hero.x, h.z - hero.z) > .12) trail.unshift({ x: hero.x, z: hero.z }); trail.length = Math.min(trail.length, 90);
    party.forEach((a, i) => { if (pose || walks.some(w => w.a === a) || bringing?.a === a) return; if (a === lead) { const dx = Math.min(gate + 1.5, hero.x + 3) - a.x, dz = hero.z * .6 + .2 - a.z, l = Math.hypot(dx, dz), s = Math.min(l, 9 * dt); a.moving = l > .15 ? 1 : 0; if (l > .15) { a.x += dx / l * s; a.z += dz / l * s; if (Math.abs(dx) > .1) a.dir = dx > 0 ? 1 : -1; } else if (mode === 'play' && !hero.moving) a.dir = -1; return; } const g = trail[Math.min(trail.length - 1, (i + 1) * 11)]; if (!g) return; const dx = g.x - a.x, dz = g.z - a.z, l = Math.hypot(dx, dz), far = Math.hypot(hero.x - a.x, hero.z - a.z) > 1.5; a.moving = 0; if (l > .2 && far) { const s = Math.min(l, (l > 3 ? 10 : 6.3) * dt); a.x += dx / l * s; a.z += dz / l * s; a.moving = 1; if (Math.abs(dx) > .06) a.dir = dx > 0 ? 1 : -1; a.back = dz < 0 && Math.abs(dz) > Math.abs(dx) * 1.2; } else { a.back = false; if (mode === 'play' && !hero.moving) a.dir = hero.x > a.x ? 1 : -1; } });
  }

  const cp = new T.Vector3(2, 0, 0); let ck = 1, cy = 0, frames = 0, ft = 0, prev = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; if (raw > 1) return; const dt = Math.min(.05, raw); clock += dt; if (resized) { resized = false; size(); }
    if (raw < .5) { frames++; ft += raw; } if (ft > 3) { const fps = frames / ft; frames = ft = 0; if (fps < 33 && q > 0) { q--; size(); } }
    for (let i = waits.length; i--;) if (waits[i][0] <= clock) waits.splice(i, 1)[0][1]();
    for (let i = walks.length; i--;) { const w = walks[i], dx = w.x - w.a.x, dz = w.z - w.a.z, l = Math.hypot(dx, dz), s = w.sp * dt; if (l <= s) { w.a.x = w.x; w.a.z = w.z; w.a.moving = 0; w.a.back = false; walks.splice(i, 1); w.r(); } else { w.a.x += dx / l * s; w.a.z += dz / l * s; w.a.moving = 1; if (Math.abs(dx) > .1) w.a.dir = dx > 0 ? 1 : -1; } }
    if (mode === 'play') { play(dt); } CH[ci].tick?.(dt); if (bringing) bringStep(dt); if (tapping) tapStep(); if (wish) wishStep(dt); cartStep?.(dt); follow(dt); active()?.update(dt); actors.forEach(a => a.update(dt, clock)); sortDepth();
    for (let i = sparks.length; i--;) { const s = sparks[i]; s.l -= dt; s.vy -= 5 * dt; s.h.position.x += s.vx * dt; s.h.position.y += s.vy * dt; s.h.material.opacity = Math.max(0, s.l); if (s.l <= 0) { s.h.removeFromParent(); s.h.material.dispose(); sparks.splice(i, 1); } }
    lights.forEach((l, i) => { const old = seen.has(CH[ci].spots[i].n); l.visible = mode === 'play'; l.position.y = 1.4 + Math.sin(clock * 3 + i) * .15; l.scale.setScalar(old ? .7 : 1.05 + Math.sin(clock * 5 + i) * .25); l.material.opacity = old ? .4 : .9; });
    const c = camTo || { x: hero.x + (mode === 'title' ? 0 : port ? .6 : 1.6), z: hero.z * .45, k: mode === 'title' ? .92 : 1, y: 0 }, e = 1 - Math.exp(-dt * 3.2); cp.x += (c.x - cp.x) * e; cp.z += (c.z - cp.z) * e; ck += (c.k - ck) * e; cy += (c.y - cy) * e;
    const dist = 19 * ck * (1 + port * .5), sway = calm ? 0 : Math.sin(clock * .3) * .12; cam.position.set(cp.x + sway, 1.6 + cy + dist * .35, cp.z + dist * .935); cam.lookAt(cp.x, 1.6 + cy, cp.z);
    post.comp.uniforms.focus.value = cam.position.distanceTo(new T.Vector3(cp.x, 1, camTo ? cp.z : hero.z)); flash *= Math.exp(-dt * 3); post.comp.uniforms.flash.value = calm ? 0 : flash;
    idle = mode === 'play' && !hero.moving ? idle + dt : 0; $('#way').classList.toggle('on', idle > 2.2); $('#way').classList.toggle('back', ci === 2 && stage === 4); // 立ち止まると、進む方向をそっと示す
    if (adv && talker) { const b = $('#talk .box'), r = b.getBoundingClientRect(); b.style.setProperty('--tail', Math.max(34, Math.min(r.width - 34, toScreen(talker.x, 1, talker.z).x - r.left)) + 'px'); }
    const hint = $('#hint'); if (bringing || tapping || wish) { const p = wish ? toScreen(wish.who.x, 3, wish.who.z) : tapping ? toScreen(tapping.how.who().x, 3, tapping.how.who().z) : toScreen(bringing.a.x, 2.5 + Math.sin(clock * 4) * .12, bringing.a.z); hint.style.transform = `translate(${Math.max(hint.offsetWidth / 2 + 8, Math.min(innerWidth - hint.offsetWidth / 2 - 8, p.x))}px,${p.y}px) translate(-50%,-100%)`; } const show = mode === 'play' && act && !goTo; hint.classList.toggle('on', !!show || !!bringing || !!tapping || !!wish); if (show) { const p = toScreen(act.x, act.talk ? act.h + .25 : 2.35, act.z), t = act.talk ? 'はなす' : 'しらべる'; if (hint.textContent !== t) hint.textContent = t; hint.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; }
    world.update(clock, cp.x); post.render(scene, cam);
  }

  // ---- スタート画面
  hero = { moving: 0 }; const opened = i => !i || CH.some((c, n) => n >= i - 1 && cleared(n)); // 前の章をクリアすると、次の章があく
  const chapters = () => $('#chapters').replaceChildren(Object.assign(document.createElement('span'), { textContent: 'ステージ', ariaHidden: 'true' }), ...CH.map((c, i) => { const e = document.createElement('button'); e.type = 'button'; e.role = 'radio'; e.textContent = i + 1; e.ariaLabel = `ステージ ${i + 1}`; e.setAttribute('aria-checked', i === ci); if (!opened(i)) { e.disabled = true; e.ariaLabel = `ステージ ${i + 1}（まえの ステージを クリアすると あそべます）`; } if (cleared(i)) { e.className = 'done'; e.ariaLabel = `ステージ ${i + 1} クリアずみ`; } e.onclick = () => { audioOn(); sfx('tap'); if (i !== ci) title(i); }; return e; }));
  function title(i) { reset(i); cp.set(0, 0, 0); setMode('title'); $('#chap').textContent = `ステージ ${i + 1}　${CH[i].name}`; chapters(); $('#start').hidden = false; }
  async function begin() { setMode('scene'); setLast(ci); music(CH[ci].song); scenes[CH[ci].intro](); }
  title(CH.reduce((m, c, i) => i <= last() && opened(i) ? i : m, 0)); requestAnimationFrame(t => { prev = t; frame(t); });
  const b = $('#play'); b.disabled = false; b.textContent = 'たびに でる'; b.onclick = () => { audioOn(); sfx('join'); b.blur(); $('#start').hidden = true; begin(); };
  $('#levels').replaceChildren(...LEVELS.map((l, i) => { const e = document.createElement('button'); e.type = 'button'; e.role = 'radio'; e.textContent = l.name; e.onclick = () => { setLevel(i); showLevel(); audioOn(); sfx('tap'); }; return e; })); showLevel();
  $('#again').onclick = () => { $('#end').hidden = true; title(ci); fade(0); };
  $('#next').onclick = () => { sfx('join'); $('#end').hidden = true; reset(ci + 1); cp.set(0, 0, 0); begin(); fade(0); };
  window.katappo = { get s() { return { x: hero.x, z: hero.z, mode, ci, stage, party: party.map(a => a.id), mem: mem.map(m => m.name), q, clock, talk: !$('#talk').hidden, line: $('#line').textContent, act: !!act, tapping: tapping?.n ?? null, wish: wish && $('#hint').textContent, bring: bringing && { a: toScreen(bringing.a.x, 1, bringing.a.z), b: toScreen(bringing.b.x, 1, bringing.b.z) } }; }, skip4(n = 4) { stage = n; lead = null; party = ci === 3 ? [moko, fuwa, goro] : [kakeru, moko, fuwa]; hud(); hero.x = 47.6; gate = ci === 3 ? [27, 27, 37.4, 51, 68][n] : 50; if (ci === 3 && n > 2) { world.slide.visible = false; aibo ||= add('aibo', 53.9, -2); count.x = 52; } trail.length = 0; mode === 'play' || setMode('play'); }, jump(n) { stage = n; party = [aibo, moko, fuwa].slice(0, 3 - Math.min(2, n)); if (n === 1) party = [aibo, fuwa]; if (n) moko.m.visible = moko.sh.visible = false; if (n > 1) fuwa.m.visible = fuwa.sh.visible = false; hud(); gate = [19, 39, 47, 63][n]; hero.x = [2, 23, 37, 54][n]; if (n === 3) { boss = wanda = nyan = count = { x: 46, z: 0 }; world.light(99); } trail.length = 0; }, warp(x, z = 0) { hero.x = x; hero.z = z; }, active, actors, at: i => { const a = things().at(i); return toScreen(a.x, a.talk ? a.h * .5 : 1.7, a.z); }, quality(n) { q = n; size(); frames = ft = -1e9; } };
}
boot().catch(e => { console.error(e); const b = $('#play'); b.textContent = 'ひょうじ できませんでした'; $('#start small').textContent = 'この きかいでは 3Dの えが うごかないみたい。べつの ブラウザで ためしてね。'; });
