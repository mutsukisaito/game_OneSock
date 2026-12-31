// 記録は、この端末のブラウザの中だけに残る。last = 続きのステージ（0から）、clear = クリアしたステージ
const KEY = 'katappo-save';
// d … いまの記録
let d = { last: 0, clear: [] };
try {
  // 前の記録を読む。こわれていたり、読めなかったりしたら、はじめからにする
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && Array.isArray(o.clear))
    d = { last: Math.max(0, o.last | 0), clear: o.clear.filter(Number.isInteger) };
} catch {}
// 記録を書きこむ
const put = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
};
// last … 続きのステージ／cleared … クリアしたか
export const last = () => d.last,
  cleared = (i) => d.clear.includes(i);
// 続きのステージを決める
export const setLast = (i) => {
  d.last = i;
  put();
};
// クリアしたことを記録する
export const setClear = (i) => {
  if (!cleared(i)) d.clear.push(i);
  put();
};
