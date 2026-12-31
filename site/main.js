import * as THREE from 'three';
import { makeWorld, makePost, tex } from './world.js';
import { buildPark } from './park.js';
import { last, cleared, setLast, setClear } from './save.js';
import { sprite, portrait, bust, CAST, loadArt } from './sprites.js';
import { battle, active } from './battle.js';
import { digBattle } from './dig.js';
import { matchBattle } from './match.js';
import { LEVELS, DIG, MATCH, level, levelIndex, setLevel } from './levels.js';
import { start as audioOn, music, sfx, toggle } from './audio.js';
const T = THREE, $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;

async function boot() {
  const font = document.fonts.load('16px DotGothic16', 'コインランドリーひみつきちさがしていますおちばこうえんしょうてんがいワンダずっとまってる→').catch(() => {});
  await Promise.race([font, new Promise(r => setTimeout(r, 2500))]);
  await loadArt();
  const renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  let ci = 0, world, scene, solids, lights; const worlds = [], builds = [undefined, buildPark], enter = i => { world = worlds[i] ??= makeWorld(touch, builds[i]); ({ scene, solids } = world); }; enter(0); // 景色は、はじめて入るときに作る
  const post = makePost(renderer), cam = new T.PerspectiveCamera(30, 1, .5, 90);

  // ---- 画面サイズと画質の自動調整
  let q = touch ? 1 : 2, port = 0;
  const size = () => { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [.8, 1.25, 2][q]); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.size(Math.max(8, w * pr | 0), Math.max(8, h * pr | 0), q < 2); post.comp.uniforms.dof.value = q ? 1 : .6; cam.aspect = w / h; port = Math.max(0, Math.min(1, 1.25 - w / h)); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);

  // ---- キャラクター
  const PITCH = -.2, texs = new Map(), blob = new T.MeshBasicMaterial({ map: world.glowTex, color: '#0c0a18', transparent: true, opacity: .75, depthWrite: false });
  const spTex = (id, m) => { const k = id + m; if (!texs.has(k)) texs.set(k, tex(sprite(id, m))); return texs.get(k); };
  class Actor {
    constructor(id, x, z, s = 2.1) {
      this.id = id; this.x = x; this.z = z; this.y = 0; this.vy = 0; this.s = s; this.dir = 1; this.mood = 'idle'; this.back = false; this.ph = Math.random() * 6; this.moving = 0; this.spin = 0;
      this.mat = new T.MeshLambertMaterial({ alphaTest: .5, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .66 });
      const g = new T.PlaneGeometry(1, 1); g.translate(0, .45, 0); this.m = new T.Mesh(g, this.mat); this.m.castShadow = true;
      this.sh = new T.Mesh(new T.PlaneGeometry(1, 1), blob); this.sh.rotation.x = -Math.PI / 2; this.sh.scale.set(s * 1.15, s * .6, 1); scene.add(this.m, this.sh); this.show('idle');
    }
    show(m) { const t = spTex(this.id, m); if (this.mat.map !== t) { this.mat.map = this.mat.emissiveMap = t; this.mat.needsUpdate = true; } }
    hop(v = 5) { if (this.y <= .01) this.vy = v; }
    face(o) { this.dir = o.x >= this.x ? 1 : -1; this.back = false; }
    update(dt, t) {
      this.vy -= 22 * dt; this.y += this.vy * dt; if (this.y < 0) { this.y = 0; this.vy = 0; }
      const w = this.moving ? Math.abs(Math.sin(t * 9 + this.ph)) : 0, br = Math.sin(t * 2.4 + this.ph) * .018, blink = (t + this.ph) % 3.6 < .13;
      this.show(this.back ? 'back' : this.mood !== 'idle' ? this.mood : blink ? 'blink' : 'idle');
      const sq = this.moving ? .94 + w * .1 : 1 + br + Math.min(.14, Math.abs(this.vy) * .02);
      this.m.scale.set(this.s * (2 - sq) * this.dir, this.s * sq, 1); this.m.position.set(this.x, this.y + w * .32 + .02, this.z);
      this.m.rotation.set(PITCH, 0, this.spin + (this.moving ? Math.sin(t * 9 + this.ph) * .07 : 0)); this.sh.position.set(this.x, .04, this.z + .05);
    }
    remove() { this.m.removeFromParent(); this.sh.removeFromParent(); actors.splice(actors.indexOf(this), 1); }
  }
  const actors = [], add = (...a) => { const n = new Actor(...a); actors.push(n); return n; };

  // ---- 状態
  let hero, party, trail, mode, stage, gate, target, picha, mito, chuta, boss, kakeru, moko, wanda, clock = 0, best, mem, camTo, seen, stats, token = 0;
  const setMode = m => { mode = m; document.body.classList.toggle('scene', m === 'scene'); document.body.classList.toggle('title', m === 'title'); keys.clear(); stick = null; $('#stick').hidden = true; target = goTo = null; hero.moving = 0; };
  const hud = () => {
    $('#party').replaceChildren(...[0, 1, 2].map(i => { const d = document.createElement('div'), a = party[i]; d.className = 'btn4' + (a ? ' on' : ''); if (a) { d.append(portrait(a.id)); d.title = CAST[a.id].name; } return d; }));
    $('#mem').replaceChildren(...mem.map(n => { const d = document.createElement('div'); d.className = 'memo ' + n.id; d.role = 'img'; d.ariaLabel = d.title = n.name; return d; }));
  };
  const PICHA = { id: 'picha', name: 'ピチャの ボタン' }, MITO = { id: 'mito', name: 'ミトの ボタン' }, has = m => mem.includes(m);
  function reset(i = ci) {
    while (actors.length) actors[0].remove();
    walks.length = 0; ci = i; enter(i); lights = world.lights ??= CH[i].spots.map(p => world.halo('#ffe08a', 1.3, p.x, 1.4, p.z, .9));
    party = []; trail = []; mem = []; seen = new Set(); stats = { win: 0, best: 0, items: 0 }; stage = 0; camTo = null; act = goTo = null; pose = false;
    hero = add('shima', 0, .4); CH[i].cast(); hud();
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
      const ton = add('ton', 51.6, -2.3); sfx('leaf'); burst(51.6, 1.6, -2.2, 30, ['#c98a52', '#b86f4c', '#d1a862']); ton.hop(9); walk(wanda, 55, -.8, 6).then(() => { wanda.dir = -1; }); camTo = { x: 50.2, z: 1.2, k: port ? .82 : .68, y: 0 }; party.splice(party.indexOf(mito), 1); await wait(.7); await walk(ton, 51.6, 1.6, 4); ton.dir = -1;
      await say('ton', 'ぷはっ！ まぶしい……。ここ、どこ？'); walk(mito, 49.4, 1.6, 3); await wait(.8); mito.dir = 1; await say('mito', '……トン？', 'sad'); await say('ton', 'その {声|こえ}……。ミト！？');
      await say('mito', 'ずっと、ずっと さがしてたの。だれかを たすけて いれば、いつか あえるって しんじてた。', 'sad'); await say('ton', 'ぼくも、ミトの ことを まいにち かんがえてたよ。', 'sad');
      mito.mood = ton.mood = 'happy'; await Promise.all([walk(mito, 49.85, 1.6, 7), walk(ton, 51.15, 1.6, 7)]); mito.dir = 1; ton.dir = -1; sfx('meet'); flash = .45; burst(50.5, 2, 1.8, 46); for (let i = 0; i < 3; i++) { mito.hop(7); ton.hop(7); await wait(.72); }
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
    async end() {
      const c = CH[ci]; setMode('scene'); setClear(ci); if (CH[ci + 1]) setLast(ci + 1); walk(hero, hero.x + 2.4, .3); await wait(.5); await fade(1); $('#end h2').textContent = `だい${ci + 1}しょう クリア！`; $('#endmsg').textContent = c.msg; $('#next').hidden = !CH[ci + 1]; $('#endpic').replaceChildren(...['shima', ...party.map(a => a.id)].map(k => portrait(k, 'happy')));
      $('#stats').replaceChildren(...[['むずかしさ', level().name], ['しわけた かず', stats.items + 'こ'], ['さいこう れんぞく', stats.best + 'かい'], ['しらべた もの', `${seen.size} / ${c.spots.length}`]].flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; })); $('#end').hidden = false; sfx('win');
    },
  };
  // ---- 章。on = [段階, この x をこえたら, 場面]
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
  }];
  let act = null, goTo = null, pose = false; // pose = 仲間が並んでいる間は、ついて歩かない
  // 光や相手をえらぶと、そばまで歩いてから内容をひらく
  const approach = a => { goTo = a; target = { x: a.talk ? a.x + (hero.x < a.x ? -1.9 : 1.9) : a.x, z: a.talk ? a.z : a.z + 1.1 }; };
  const open = async () => { const a = goTo; goTo = target = null; if (a.talk) hero.dir = a.x > hero.x ? 1 : -1; else hero.back = true; setMode('scene'); if (a.n) seen.add(a.n); await a.go(); hero.back = false; setMode('play'); };

  // ---- 操作
  const keys = new Set(), KEY = { ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' }; let stick = null, flash = 0; const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const things = () => [...CH[ci].chats().filter(Boolean), ...CH[ci].spots], v3 = new T.Vector3(), toScreen = (x, y, z) => { v3.set(x, y, z).project(cam); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight }; };
  const kk = e => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  addEventListener('keydown', e => { if (active()) return; if (e.key === 'Enter' || e.key === ' ') { if (adv) { e.preventDefault(); if (!e.repeat) adv(); } else if (mode === 'play' && act) { e.preventDefault(); if (!e.repeat) approach(act); } return; } const k = kk(e); if (k && mode === 'play') { e.preventDefault(); keys.add(k); target = goTo = null; } });
  addEventListener('keyup', e => { keys.delete(kk(e)); }); addEventListener('blur', () => { keys.clear(); stick = null; $('#stick').hidden = true; });
  $('#talk').addEventListener('pointerdown', e => { e.preventDefault(); adv?.(); });
  $('#view').addEventListener('pointerdown', e => { if (mode === 'play' && !stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: 0 }; });
  addEventListener('pointermove', e => { if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy); if (l > 12 && !stick.on) { stick.on = 1; target = goTo = null; const s = $('#stick'); s.hidden = false; s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; } if (stick.on) { const m = Math.min(1, l / 46) / (l || 1); stick.dx = dx * m; stick.dy = dy * m; $('#stick i').style.translate = `${stick.dx * 36}px ${stick.dy * 36}px`; } });
  const up = e => { if (!stick || e.pointerId !== stick.id) return; if (!stick.on && e.type === 'pointerup' && mode === 'play') { const hit = things().map(a => { const p = toScreen(a.x, a.talk ? a.h * .5 : 1.7, a.z); return [Math.hypot(p.x - stick.x, p.y - stick.y), a]; }).sort((a, b) => a[0] - b[0])[0]; if (hit[0] < (hit[1].talk ? 62 : 54)) { sfx('tap'); approach(hit[1]); stick = null; $('#stick').hidden = true; return; } goTo = null; ray.setFromCamera(new T.Vector2(stick.x / innerWidth * 2 - 1, 1 - stick.y / innerHeight * 2), cam); const p = ray.ray.intersectPlane(floor, new T.Vector3()); if (p) target = { x: p.x, z: Math.max(-4.4, Math.min(4.9, p.z)) }; } stick = null; $('#stick').hidden = true; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('#mute').onclick = () => { const m = toggle(), b = $('#mute'); b.setAttribute('aria-pressed', m); b.setAttribute('aria-label', m ? 'おとを だす' : 'おとを けす'); b.blur(); };

  const blocked = (x, z) => x < -9.5 || x > gate || z < -4.45 || z > 5 || solids.some(s => x > s[0] && x < s[1] && z > s[2] && z < s[3]);
  function play(dt) {
    let x = 0, z = 0; if (keys.size) { x = keys.has('r') - keys.has('l'); z = keys.has('d') - keys.has('u'); } else if (stick?.on) { x = stick.dx; z = stick.dy; }
    else if (target) { x = target.x - hero.x; z = target.z - hero.z; const l = Math.hypot(x, z); if (l < .15) { target = null; x = z = 0; } }
    const l = Math.hypot(x, z); hero.moving = 0;
    if (l > .08) { const sp = 6 * dt * Math.min(1, keys.size || target ? 1 : l * 1.2) / l, nx = hero.x + x * sp, nz = hero.z + z * sp, ox = hero.x, oz = hero.z; if (!blocked(nx, hero.z)) hero.x = nx; if (!blocked(hero.x, nz)) hero.z = nz;
      if (Math.hypot(hero.x - ox, hero.z - oz) > .001) { hero.moving = 1; if (Math.abs(x) > .1 * l) hero.dir = x > 0 ? 1 : -1; hero.back = z < 0 && Math.abs(z) > Math.abs(x) * 1.2; } else target = null; } else hero.back = false;
    const on = CH[ci].on.find(e => e[0] === stage && hero.x > e[1]); if (on) { if (on[2] === 'end') stage++; return scenes[on[2]](); }
    if (goTo) { const g = Math.hypot(goTo.x - hero.x, goTo.z - hero.z); if (!target && g < 5) return open(); if (!target) goTo = null; }
    act = things().map(s => [Math.hypot(s.x - hero.x, s.z - hero.z), s]).filter(s => s[0] < 7.5).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  }
  function follow(dt) {
    const h = trail[0]; if (!h || Math.hypot(h.x - hero.x, h.z - hero.z) > .12) trail.unshift({ x: hero.x, z: hero.z }); trail.length = Math.min(trail.length, 90);
    party.forEach((a, i) => { if (pose || walks.some(w => w.a === a)) return; const g = trail[Math.min(trail.length - 1, (i + 1) * 11)]; if (!g) return; const dx = g.x - a.x, dz = g.z - a.z, l = Math.hypot(dx, dz), far = Math.hypot(hero.x - a.x, hero.z - a.z) > 1.5; a.moving = 0; if (l > .2 && far) { const s = Math.min(l, (l > 3 ? 10 : 6.3) * dt); a.x += dx / l * s; a.z += dz / l * s; a.moving = 1; if (Math.abs(dx) > .06) a.dir = dx > 0 ? 1 : -1; a.back = dz < 0 && Math.abs(dz) > Math.abs(dx) * 1.2; } else { a.back = false; if (mode === 'play' && !hero.moving) a.dir = hero.x > a.x ? 1 : -1; } });
  }

  const cp = new T.Vector3(2, 0, 0); let ck = 1, cy = 0, frames = 0, ft = 0, prev = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; if (raw > 1) return; const dt = Math.min(.05, raw); clock += dt;
    if (raw < .5) { frames++; ft += raw; } if (ft > 3) { const fps = frames / ft; frames = ft = 0; if (fps < 33 && q > 0) { q--; size(); } }
    for (let i = waits.length; i--;) if (waits[i][0] <= clock) waits.splice(i, 1)[0][1]();
    for (let i = walks.length; i--;) { const w = walks[i], dx = w.x - w.a.x, dz = w.z - w.a.z, l = Math.hypot(dx, dz), s = w.sp * dt; if (l <= s) { w.a.x = w.x; w.a.z = w.z; w.a.moving = 0; w.a.back = false; walks.splice(i, 1); w.r(); } else { w.a.x += dx / l * s; w.a.z += dz / l * s; w.a.moving = 1; if (Math.abs(dx) > .1) w.a.dir = dx > 0 ? 1 : -1; } }
    if (mode === 'play') { play(dt); if (mode === 'play') CH[ci].tick?.(); } follow(dt); active()?.update(dt); actors.forEach(a => a.update(dt, clock));
    for (let i = sparks.length; i--;) { const s = sparks[i]; s.l -= dt; s.vy -= 5 * dt; s.h.position.x += s.vx * dt; s.h.position.y += s.vy * dt; s.h.material.opacity = Math.max(0, s.l); if (s.l <= 0) { s.h.removeFromParent(); s.h.material.dispose(); sparks.splice(i, 1); } }
    lights.forEach((l, i) => { const old = seen.has(CH[ci].spots[i].n); l.visible = mode === 'play'; l.position.y = 1.4 + Math.sin(clock * 3 + i) * .15; l.scale.setScalar(old ? .7 : 1.05 + Math.sin(clock * 5 + i) * .25); l.material.opacity = old ? .4 : .9; });
    const c = camTo || { x: hero.x + (mode === 'title' ? 0 : port ? .6 : 1.6), z: hero.z * .45, k: mode === 'title' ? .92 : 1, y: 0 }, e = 1 - Math.exp(-dt * 3.2); cp.x += (c.x - cp.x) * e; cp.z += (c.z - cp.z) * e; ck += (c.k - ck) * e; cy += (c.y - cy) * e;
    const dist = 19 * ck * (1 + port * .5), sway = calm ? 0 : Math.sin(clock * .3) * .12; cam.position.set(cp.x + sway, 1.6 + cy + dist * .35, cp.z + dist * .935); cam.lookAt(cp.x, 1.6 + cy, cp.z);
    post.comp.uniforms.focus.value = cam.position.distanceTo(new T.Vector3(cp.x, 1, camTo ? cp.z : hero.z)); flash *= Math.exp(-dt * 3); post.comp.uniforms.flash.value = calm ? 0 : flash;
    idle = mode === 'play' && !hero.moving ? idle + dt : 0; $('#way').classList.toggle('on', idle > 2.2); // 立ち止まると、進む方向をそっと示す
    if (adv && talker) { const b = $('#talk .box'), r = b.getBoundingClientRect(); b.style.setProperty('--tail', Math.max(34, Math.min(r.width - 34, toScreen(talker.x, 1, talker.z).x - r.left)) + 'px'); }
    const hint = $('#hint'), show = mode === 'play' && act && !goTo; hint.classList.toggle('on', !!show); if (show) { const p = toScreen(act.x, act.talk ? act.h + .25 : 2.35, act.z), t = act.talk ? 'はなす' : 'しらべる'; if (hint.textContent !== t) hint.textContent = t; hint.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; }
    world.update(clock, cp.x); post.render(scene, cam);
  }

  // ---- スタート画面
  hero = { moving: 0 }; const chapters = () => $('#chapters').replaceChildren(...CH.map((c, i) => { const e = document.createElement('button'); e.type = 'button'; e.role = 'radio'; e.textContent = `だい${i + 1}しょう`; e.setAttribute('aria-checked', i === ci); if (cleared(i)) { e.className = 'done'; e.ariaLabel = `だい${i + 1}しょう クリアずみ`; } e.onclick = () => { audioOn(); sfx('tap'); if (i !== ci) title(i); }; return e; }));
  function title(i) { reset(i); cp.set(0, 0, 0); setMode('title'); $('#chap').textContent = CH[i].name; chapters(); $('#start').hidden = false; }
  async function begin() { setMode('scene'); setLast(ci); music(CH[ci].song); scenes[CH[ci].intro](); }
  title(Math.min(last(), CH.length - 1)); requestAnimationFrame(t => { prev = t; frame(t); });
  const b = $('#play'); b.disabled = false; b.textContent = 'たびに でる'; b.onclick = () => { audioOn(); sfx('join'); b.blur(); $('#start').hidden = true; begin(); };
  $('#levels').replaceChildren(...LEVELS.map((l, i) => { const e = document.createElement('button'); e.type = 'button'; e.role = 'radio'; e.textContent = l.name; e.onclick = () => { setLevel(i); showLevel(); audioOn(); sfx('tap'); }; return e; })); showLevel();
  // 第3章ができるまでの、ニャンゴロー戦のためしあそび
  const trial = async boss => {
    audioOn(); sfx('join'); $('#start').hidden = true; setMode('scene'); $('#hud').hidden = true; const home = ci; music('battle'); actors.forEach(a => { a.m.visible = a.sh.visible = false; }); camTo = { x: 6, z: 0, k: .9, y: port ? -3.2 : -1.4 };
    for (let n = 0, losses = 0; ; n++) {
      const id = boss ? ['kakeru', 'fuwa'][await ask('だれの ちからを つかう？', ['カケル（さわると とどく）', 'フワ（ねむくする）'])] : 'kakeru', d = MATCH[level().id], o = { ...d, wall: { n: 1, sec: 2.5 }, power: { id, n: level().id === 'hard' ? 1 : 2, sec: id === 'fuwa' ? 8 : 5 } };
      if (!n) await matchBattle({ ...o, reach: 9, practice: 3 });
      const r = await matchBattle({ ...o, reach: d.reach[boss ? 1 : 0] * level().ease ** losses, guard: 1, boss, moko: 5 }); losses = r.win ? 0 : losses + 1;
      if (await ask(`${r.win ? 'かち！' : r.me === r.them ? 'ひきわけ' : 'まけ……'}　シマ ${r.me} たい ニャンゴロー ${r.them}`, ['もういちど', 'スタートに もどる']) === 1) break;
    }
    $('#hud').hidden = false; music(CH[home].song); title(home);
  };
  document.querySelectorAll('#trial button').forEach((e, i) => { e.onclick = () => { e.blur(); trial(i === 1); }; });
  $('#again').onclick = () => { $('#end').hidden = true; title(ci); fade(0); };
  $('#next').onclick = () => { sfx('join'); $('#end').hidden = true; reset(ci + 1); cp.set(0, 0, 0); begin(); fade(0); };
  window.katappo = { get s() { return { x: hero.x, z: hero.z, mode, ci, stage, party: party.map(a => a.id), mem: mem.map(m => m.name), q, clock, talk: !$('#talk').hidden, line: $('#line').textContent, act: !!act }; }, warp(x, z = 0) { hero.x = x; hero.z = z; }, active, at: i => { const a = things().at(i); return toScreen(a.x, a.talk ? a.h * .5 : 1.7, a.z); }, quality(n) { q = n; size(); frames = ft = -1e9; } };
}
boot().catch(e => { console.error(e); const b = $('#play'); b.textContent = 'ひょうじ できませんでした'; $('#start small').textContent = 'この きかいでは 3Dの えが うごかないみたい。べつの ブラウザで ためしてね。'; });
