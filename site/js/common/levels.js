// 難易度の設定。速さを変えたいときは、ここの数字だけを直す
//  chuta / oyabun：敵の手がとどくまでの秒数（小さいほど むずかしい）
//  cross：おやぶん戦で、アイテムが端から端まで流れる秒数／gap：次のアイテムが出る間隔（秒）
//  belt：高速モード中のベルトの速さ（1 = 変わらない）／ease：負けるたびに敵の手がおそくなる倍率（1 = 変わらない）
//  rush：高速モード中の敵の手の速さ（倍）／tunnel：ベルトの両はしを隠すトンネルの幅（0〜0.4）。出てくるまで、つかめない
//  turns：ベルトが逆まわりになる時刻（はじまってからの秒数）
export const LEVELS = [
  {
    id: 'easy',
    name: 'やさしい',
    chuta: 3,
    oyabun: 2.4,
    cross: 9,
    gap: 1.8,
    belt: 1,
    ease: 1.2,
    rush: 2.1,
    tunnel: 0,
    turns: [],
  },
  {
    id: 'normal',
    name: 'ふつう',
    chuta: 2,
    oyabun: 1.7,
    cross: 7,
    gap: 1.4,
    belt: 1,
    ease: 1.2,
    rush: 2.1,
    tunnel: 0,
    turns: [],
  },
  {
    id: 'hard',
    name: 'むずかしい',
    chuta: 0.75,
    oyabun: 0.8,
    cross: 4.6,
    gap: 0.95,
    belt: 1.4,
    ease: 1,
    rush: 1.7,
    tunnel: 0.2,
    turns: [4.5, 10.5, 16, 22.5, 29],
  },
];
// ワンダ戦（落ち葉）：reach 1つ取るまでの秒数［1戦目, ボス］／gap 山が増える間隔／fake 空っぽの山の割合／baskets カゴの数
//  every ボスの「ぶるぶる」の間隔（秒）／steal 敵が、もう掘り出してあるものを先にねらうか
//  keep ねらっていたものを取られたとき、敵の手の勢いがどれだけ残るか（0〜1）
//  dash カケルのダッシュを使える回数
export const DIG = {
  easy: { reach: [3.6, 3], gap: 1.1, fake: 0.1, baskets: 2, every: 13, steal: false, keep: 0.35, dash: 2 },
  normal: {
    reach: [2.1, 1.6],
    gap: 0.95,
    fake: 0.2,
    baskets: 3,
    every: 11,
    steal: false,
    keep: 0.35,
    dash: 2,
  },
  hard: { reach: [1.25, 1], gap: 0.55, fake: 0.3, baskets: 3, every: 8, steal: true, keep: 0.6, dash: 1 },
};
// ニャンゴロー戦（相手さがし）。意味は match.js のはじめを参照。reach は［1戦目, ボス］
export const MATCH = {
  easy: { reach: [4.6, 4], baskets: 2, count: 6, like: 0, every: 13, swap: 0.8, hit: 0.3, keep: 0.3 },
  normal: { reach: [2.8, 2.4], baskets: 3, count: 8, like: 0.35, every: 10, swap: 0.55, hit: 0.4, keep: 0.4 },
  hard: { reach: [1.4, 1.15], baskets: 3, count: 8, like: 0.75, every: 7, swap: 0.35, hit: 0.6, keep: 0.6 },
};
// 伯爵戦（ペアづくり）。意味は pair.js のはじめを参照。reach は［1戦目, ボス］
export const PAIR = {
  easy: { reach: [5, 4.6], count: 7, pairs: 3, like: 0, every: 14, dark: 2.5, hit: 0.3, keep: 0.3 },
  normal: { reach: [3.1, 2.4], count: 10, pairs: 3, like: 0.35, every: 11, dark: 3.5, hit: 0.4, keep: 0.4 },
  hard: { reach: [2.4, 1.6], count: 12, pairs: 3, like: 0.75, every: 9, dark: 4.5, hit: 0.6, keep: 0.6 },
};
// ---- いまえらばれている難しさ。この端末のブラウザの中に記録する
const KEY = 'katappo-level';
// 0 やさしい／1 ふつう／2 むずかしい（はじめは「ふつう」）
let now = 1;
try {
  const i = LEVELS.findIndex((l) => l.id === localStorage.getItem(KEY));
  if (i >= 0) now = i;
} catch {}
// level … いまの難しさの設定／levelIndex … その番号
export const level = () => LEVELS[now],
  levelIndex = () => now;
// 難しさを変えて、記録する
export function setLevel(i) {
  now = i;
  try {
    localStorage.setItem(KEY, LEVELS[i].id);
  } catch {}
}
