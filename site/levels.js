// 難易度の設定。速さを変えたいときは、ここの数字だけを直す
//  chuta / oyabun：敵の手がとどくまでの秒数（小さいほど むずかしい）
//  cross：おやぶん戦で、アイテムが端から端まで流れる秒数／gap：次のアイテムが出る間隔（秒）
//  belt：高速モード中のベルトの速さ（1 = 変わらない）／ease：負けるたびに敵の手がおそくなる倍率（1 = 変わらない）
//  rush：高速モード中の敵の手の速さ（倍）／tunnel：ベルトの両はしを隠すトンネルの幅（0〜0.4）。出てくるまで、つかめない
//  turns：ベルトが逆まわりになる時刻（はじまってからの秒数）
export const LEVELS = [
  { id: 'easy', name: 'やさしい', chuta: 3, oyabun: 2.4, cross: 9, gap: 1.8, belt: 1, ease: 1.2, rush: 2.1, tunnel: 0, turns: [] },
  { id: 'normal', name: 'ふつう', chuta: 2, oyabun: 1.7, cross: 7, gap: 1.4, belt: 1, ease: 1.2, rush: 2.1, tunnel: 0, turns: [] },
  { id: 'hard', name: 'むずかしい', chuta: .75, oyabun: .8, cross: 4.6, gap: .95, belt: 1.4, ease: 1, rush: 1.7, tunnel: .2, turns: [4.5, 10.5, 16, 22.5, 29] },
];
const KEY = 'katappo-level';
let now = 1; try { const i = LEVELS.findIndex(l => l.id === localStorage.getItem(KEY)); if (i >= 0) now = i; } catch {}
export const level = () => LEVELS[now], levelIndex = () => now;
export function setLevel(i) { now = i; try { localStorage.setItem(KEY, LEVELS[i].id); } catch {} }
