// オルゴール風のBGMと効果音。すべてその場で合成する（オリジナル曲）
// ac 音を出す機械／master 全体の音量／mus 音楽の音量／muted 音を消しているか
// mode いまの曲／step 曲の何拍目か／next 次の音を鳴らす時刻
let ac,
  master,
  mus,
  muted = false,
  mode = 'walk',
  step = 0,
  next = 0;
// 音の番号を、音の高さ（Hz）に直す。番号は 60 が「ド」、1ふえると半音あがる
const f = (n) => 440 * 2 ** ((n - 69) / 12);
// 音を使えるようにする。画面がさわられたあとに呼ばないと鳴らない決まり
export function start() {
  if (ac) {
    ac.resume?.();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ac.destination);
  mus = ac.createGain();
  mus.gain.value = 0.5;
  mus.connect(master);
  // 音を少しおくらせて重ね、オルゴールのようにひびかせる
  const d = ac.createDelay(),
    g = ac.createGain();
  d.delayTime.value = 0.33;
  g.gain.value = 0.28;
  mus.connect(d);
  d.connect(g);
  g.connect(d);
  g.connect(master);
  next = ac.currentTime + 0.1;
  setInterval(tick, 60);
  document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
}
// 音を1つ鳴らす。n 音の番号／t 鳴らす時刻／len 長さ／v 大きさ／type 音色
function note(n, t, len, v, type = 'sine', out = mus) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.value = f(n);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}
// 曲。sp 1拍の長さ（秒）／mel メロディー（0 は休み）／bass 低い音
// walk ステージ1／park 2／roof 3／manor 4／home 5／battle バトル
const SONG = {
  walk: {
    sp: 0.27,
    mel: [
      76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 72, 74, 76, 0, 0, 0, 77, 0, 76, 0, 74, 72, 69, 0, 71, 0, 72, 74, 72,
      0, 0, 0, 76, 0, 79, 0, 84, 83, 79, 0, 81, 0, 79, 76, 77, 0, 0, 0, 74, 0, 77, 0, 76, 74, 71, 0, 72, 0,
      67, 0, 72, 0, 0, 0,
    ],
    bass: [48, 45, 41, 43, 48, 41, 43, 48],
  },
  park: {
    sp: 0.3,
    mel: [
      69, 0, 72, 0, 76, 0, 74, 72, 74, 0, 69, 0, 67, 0, 0, 0, 65, 0, 69, 0, 72, 0, 74, 72, 71, 0, 67, 0, 71,
      0, 0, 0, 69, 0, 72, 0, 76, 79, 77, 0, 76, 0, 74, 72, 74, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 72, 69, 0, 0,
      0, 69, 0, 0, 0,
    ],
    bass: [45, 43, 41, 43, 45, 41, 38, 45],
  },
  home: {
    sp: 0.34,
    mel: [
      72, 0, 0, 74, 76, 0, 0, 0, 79, 0, 76, 0, 74, 0, 0, 0, 69, 0, 0, 72, 74, 0, 0, 0, 76, 0, 74, 0, 72, 0, 0,
      0, 72, 0, 0, 74, 76, 0, 0, 0, 81, 0, 79, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0,
      0, 0,
    ],
    bass: [48, 45, 41, 43, 48, 41, 43, 48],
  },
  manor: {
    sp: 0.31,
    mel: [
      69, 0, 0, 72, 0, 0, 76, 0, 75, 0, 76, 0, 72, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 80, 0, 77, 0, 74, 0, 0,
      0, 72, 0, 0, 76, 0, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0, 71, 0, 0, 74, 0, 0, 76, 0, 68, 0, 71, 0, 69, 0,
      0, 0,
    ],
    bass: [45, 45, 38, 38, 41, 48, 40, 45],
  },
  roof: {
    sp: 0.25,
    mel: [
      72, 0, 76, 0, 79, 0, 0, 77, 76, 0, 74, 0, 72, 0, 0, 0, 74, 0, 77, 0, 81, 0, 0, 79, 77, 0, 76, 0, 74, 0,
      0, 0, 76, 0, 79, 0, 84, 0, 83, 0, 81, 0, 79, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0,
      0, 0, 0,
    ],
    bass: [48, 45, 50, 43, 45, 41, 43, 48],
  },
  battle: {
    sp: 0.145,
    mel: [
      69, 0, 72, 76, 0, 74, 72, 0, 71, 0, 74, 77, 0, 76, 74, 0, 72, 0, 76, 81, 0, 79, 76, 0, 77, 76, 74, 72,
      71, 0, 76, 0,
    ],
    bass: [45, 45, 43, 43, 41, 41, 40, 40],
  },
};
// 0.06秒ごとに呼ばれ、少し先の音まで予約しておく（音がとぎれないように）
function tick() {
  if (!ac || ac.state !== 'running') return;
  if (next < ac.currentTime - 0.5) next = ac.currentTime;
  while (next < ac.currentTime + 0.15) {
    if (mode === 'quiet') {
      next = ac.currentTime + 0.1;
      return;
    } // 音楽を止める場面
    const s = SONG[mode],
      m = s.mel[step % s.mel.length],
      per = mode !== 'battle' ? 8 : 4,
      b = s.bass[Math.floor(step / per) % s.bass.length];
    if (m) {
      note(m, next, mode !== 'battle' ? 1.3 : 0.35, 0.2, mode !== 'battle' ? 'sine' : 'triangle');
      if (mode !== 'battle') note(m + 12, next, 0.5, 0.05);
    }
    if (step % per === 0) note(b, next, 1.1, 0.2, 'triangle');
    if (mode !== 'battle' ? step % 8 === 4 : step % 4 === 2) {
      note(b + 7, next, 0.5, 0.08, 'triangle');
      note(b + 12, next, 0.5, 0.08, 'triangle');
    }
    next += s.sp;
    step++;
  }
}
// 曲を変える。'quiet' で音楽を止める
export const music = (m) => {
  if (m !== mode) {
    mode = m;
    step = 0;
  }
};
// 音を消す・出すを切りかえる
export const toggle = () => {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
};
// 効果音。1つの音は [音の番号, おくらせる秒数, 長さ, 大きさ]
const FX = {
  talk: [[84, 0, 0.04, 0.05]],
  tap: [[79, 0, 0.08, 0.15]],
  ok: [
    [79, 0, 0.1, 0.2],
    [86, 0.05, 0.16, 0.2],
  ],
  combo: [
    [79, 0, 0.1, 0.2],
    [83, 0.05, 0.1, 0.2],
    [86, 0.1, 0.1, 0.2],
    [91, 0.15, 0.3, 0.2],
  ],
  ng: [
    [52, 0, 0.18, 0.25],
    [48, 0.08, 0.22, 0.25],
  ],
  wall: [
    [60, 0, 0.3, 0.2],
    [67, 0.06, 0.3, 0.2],
    [74, 0.12, 0.4, 0.2],
    [79, 0.18, 0.5, 0.15],
  ],
  leaf: [
    [88, 0, 0.05, 0.05],
    [83, 0.03, 0.05, 0.05],
    [90, 0.06, 0.06, 0.04],
  ],
  glow: [
    [91, 0, 0.3, 0.07],
    [96, 0.08, 0.4, 0.07],
  ],
  stomp: [
    [31, 0, 0.35, 0.5],
    [26, 0.05, 0.4, 0.5],
    [60, 0.12, 0.12, 0.12],
    [67, 0.2, 0.12, 0.12],
  ],
  paff: [
    [62, 0, 0.1, 0.26],
    [55, 0.03, 0.12, 0.22],
  ],
  knock: [
    [43, 0, 0.1, 0.5],
    [31, 0, 0.12, 0.5],
  ],
  sleep: [
    [72, 0, 0.5, 0.14],
    [67, 0.2, 0.5, 0.14],
    [64, 0.4, 0.6, 0.14],
    [60, 0.6, 0.9, 0.14],
  ],
  dash: [
    [67, 0, 0.1, 0.2],
    [74, 0.06, 0.1, 0.2],
    [79, 0.12, 0.1, 0.2],
    [86, 0.18, 0.3, 0.2],
  ],
  turn: [
    [76, 0, 0.1, 0.2],
    [71, 0.09, 0.1, 0.2],
    [76, 0.18, 0.1, 0.2],
    [83, 0.27, 0.25, 0.2],
  ],
  warn: [
    [64, 0, 0.16, 0.25],
    [70, 0.2, 0.16, 0.25],
    [64, 0.4, 0.16, 0.25],
    [70, 0.6, 0.25, 0.25],
  ],
  grab: [
    [60, 0, 0.12, 0.2],
    [55, 0.07, 0.2, 0.2],
  ],
  guard: [
    [72, 0, 0.15, 0.2],
    [84, 0.07, 0.3, 0.2],
  ],
  count: [[72, 0, 0.15, 0.25]],
  go: [[84, 0, 0.5, 0.25]],
  join: [
    [72, 0, 0.2, 0.2],
    [76, 0.1, 0.2, 0.2],
    [79, 0.2, 0.2, 0.2],
    [84, 0.3, 0.6, 0.2],
  ],
  win: [
    [72, 0, 0.15, 0.2],
    [72, 0.13, 0.15, 0.2],
    [76, 0.26, 0.2, 0.2],
    [79, 0.4, 0.3, 0.2],
    [84, 0.58, 0.8, 0.2],
  ],
  lose: [
    [67, 0, 0.3, 0.2],
    [64, 0.22, 0.3, 0.2],
    [60, 0.44, 0.6, 0.2],
  ],
  meet: [
    [72, 0, 1, 0.15],
    [76, 0.15, 1, 0.15],
    [79, 0.3, 1, 0.15],
    [84, 0.45, 1.2, 0.15],
    [88, 0.6, 1.6, 0.15],
  ],
};
// 効果音を鳴らす。例：sfx('ok')
export function sfx(k) {
  if (ac?.state === 'running')
    for (const [n, t, l, v] of FX[k]) note(n, ac.currentTime + t, l, v, 'triangle', master);
}
