// 記録は、この端末のブラウザの中だけに残る。last = 続きの章（0から）、clear = クリアした章
const KEY = 'katappo-save';
let d = { last: 0, clear: [] };
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && Array.isArray(o.clear))
    d = { last: Math.max(0, o.last | 0), clear: o.clear.filter(Number.isInteger) };
} catch {}
const put = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
};
export const last = () => d.last,
  cleared = (i) => d.clear.includes(i);
export const setLast = (i) => {
  d.last = i;
  put();
};
export const setClear = (i) => {
  if (!cleared(i)) d.clear.push(i);
  put();
};
