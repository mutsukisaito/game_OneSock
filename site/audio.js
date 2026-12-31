// オルゴール風のBGMと効果音。すべてその場で合成する（オリジナル曲）
let ac, master, mus, muted = false, mode = 'walk', step = 0, next = 0;
const f = n => 440 * 2 ** ((n - 69) / 12);
export function start() {
  if (ac) { ac.resume?.(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
  mus = ac.createGain(); mus.gain.value = .5; mus.connect(master);
  const d = ac.createDelay(), g = ac.createGain(); d.delayTime.value = .33; g.gain.value = .28; mus.connect(d); d.connect(g); g.connect(d); g.connect(master);
  next = ac.currentTime + .1; setInterval(tick, 60);
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
function note(n, t, len, v, type = 'sine', out = mus) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f(n);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
}
const SONG = {
  walk: { sp: .27, mel: [76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 72, 74, 76, 0, 0, 0, 77, 0, 76, 0, 74, 72, 69, 0, 71, 0, 72, 74, 72, 0, 0, 0, 76, 0, 79, 0, 84, 83, 79, 0, 81, 0, 79, 76, 77, 0, 0, 0, 74, 0, 77, 0, 76, 74, 71, 0, 72, 0, 67, 0, 72, 0, 0, 0], bass: [48, 45, 41, 43, 48, 41, 43, 48] },
  park: { sp: .3, mel: [69, 0, 72, 0, 76, 0, 74, 72, 74, 0, 69, 0, 67, 0, 0, 0, 65, 0, 69, 0, 72, 0, 74, 72, 71, 0, 67, 0, 71, 0, 0, 0, 69, 0, 72, 0, 76, 79, 77, 0, 76, 0, 74, 72, 74, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 72, 69, 0, 0, 0, 69, 0, 0, 0], bass: [45, 43, 41, 43, 45, 41, 38, 45] },
  home: { sp: .34, mel: [72, 0, 0, 74, 76, 0, 0, 0, 79, 0, 76, 0, 74, 0, 0, 0, 69, 0, 0, 72, 74, 0, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0, 72, 0, 0, 74, 76, 0, 0, 0, 81, 0, 79, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0], bass: [48, 45, 41, 43, 48, 41, 43, 48] },
  manor: { sp: .31, mel: [69, 0, 0, 72, 0, 0, 76, 0, 75, 0, 76, 0, 72, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 80, 0, 77, 0, 74, 0, 0, 0, 72, 0, 0, 76, 0, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0, 71, 0, 0, 74, 0, 0, 76, 0, 68, 0, 71, 0, 69, 0, 0, 0], bass: [45, 45, 38, 38, 41, 48, 40, 45] },
  roof: { sp: .25, mel: [72, 0, 76, 0, 79, 0, 0, 77, 76, 0, 74, 0, 72, 0, 0, 0, 74, 0, 77, 0, 81, 0, 0, 79, 77, 0, 76, 0, 74, 0, 0, 0, 76, 0, 79, 0, 84, 0, 83, 0, 81, 0, 79, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0], bass: [48, 45, 50, 43, 45, 41, 43, 48] },
  battle: { sp: .145, mel: [69, 0, 72, 76, 0, 74, 72, 0, 71, 0, 74, 77, 0, 76, 74, 0, 72, 0, 76, 81, 0, 79, 76, 0, 77, 76, 74, 72, 71, 0, 76, 0], bass: [45, 45, 43, 43, 41, 41, 40, 40] },
};
function tick() {
  if (!ac || ac.state !== 'running') return;
  if (next < ac.currentTime - .5) next = ac.currentTime;
  while (next < ac.currentTime + .15) {
    if (mode === 'quiet') { next = ac.currentTime + .1; return; } // 音楽を止める場面
    const s = SONG[mode], m = s.mel[step % s.mel.length], per = mode !== 'battle' ? 8 : 4, b = s.bass[Math.floor(step / per) % s.bass.length];
    if (m) { note(m, next, mode !== 'battle' ? 1.3 : .35, .2, mode !== 'battle' ? 'sine' : 'triangle'); if (mode !== 'battle') note(m + 12, next, .5, .05); }
    if (step % per === 0) note(b, next, 1.1, .2, 'triangle');
    if (mode !== 'battle' ? step % 8 === 4 : step % 4 === 2) { note(b + 7, next, .5, .08, 'triangle'); note(b + 12, next, .5, .08, 'triangle'); }
    next += s.sp; step++;
  }
}
export const music = m => { if (m !== mode) { mode = m; step = 0; } };
export const toggle = () => { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; return muted; };
const FX = { talk: [[84, 0, .04, .05]], tap: [[79, 0, .08, .15]], ok: [[79, 0, .1, .2], [86, .05, .16, .2]], combo: [[79, 0, .1, .2], [83, .05, .1, .2], [86, .1, .1, .2], [91, .15, .3, .2]], ng: [[52, 0, .18, .25], [48, .08, .22, .25]], wall: [[60, 0, .3, .2], [67, .06, .3, .2], [74, .12, .4, .2], [79, .18, .5, .15]], leaf: [[88, 0, .05, .05], [83, .03, .05, .05], [90, .06, .06, .04]], glow: [[91, 0, .3, .07], [96, .08, .4, .07]], stomp: [[31, 0, .35, .5], [26, .05, .4, .5], [60, .12, .12, .12], [67, .2, .12, .12]], step: [[50, 0, .09, .22], [45, .04, .1, .18]], knock: [[43, 0, .1, .5], [31, 0, .12, .5]], sleep: [[72, 0, .5, .14], [67, .2, .5, .14], [64, .4, .6, .14], [60, .6, .9, .14]], dash: [[67, 0, .1, .2], [74, .06, .1, .2], [79, .12, .1, .2], [86, .18, .3, .2]], turn: [[76, 0, .1, .2], [71, .09, .1, .2], [76, .18, .1, .2], [83, .27, .25, .2]], warn: [[64, 0, .16, .25], [70, .2, .16, .25], [64, .4, .16, .25], [70, .6, .25, .25]], grab: [[60, 0, .12, .2], [55, .07, .2, .2]], guard: [[72, 0, .15, .2], [84, .07, .3, .2]], count: [[72, 0, .15, .25]], go: [[84, 0, .5, .25]], join: [[72, 0, .2, .2], [76, .1, .2, .2], [79, .2, .2, .2], [84, .3, .6, .2]], win: [[72, 0, .15, .2], [72, .13, .15, .2], [76, .26, .2, .2], [79, .4, .3, .2], [84, .58, .8, .2]], lose: [[67, 0, .3, .2], [64, .22, .3, .2], [60, .44, .6, .2]], meet: [[72, 0, 1, .15], [76, .15, 1, .15], [79, .3, 1, .15], [84, .45, 1.2, .15], [88, .6, 1.6, .15]] };
export function sfx(k) { if (ac?.state === 'running') for (const [n, t, l, v] of FX[k]) note(n, ac.currentTime + t, l, v, 'triangle', master); }
