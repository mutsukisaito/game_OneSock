// どのファイルでも使う、小さな道具

// 画面の部品を1つ探す。例：$('#play') は、index.html の id="play" のボタン
export const $ = (selector) => document.querySelector(selector);
// 画面の部品を、あてはまるだけ全部探す
export const $$ = (selector) => [...document.querySelectorAll(selector)];
// 「動きを減らす」設定にしている人か（はげしい動きをひかえる）
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// 指でさわる画面か（スマホやタブレット）
export const touch = matchMedia('(pointer:coarse)').matches;
