// 会話：ふきだしに、1文字ずつことばを出す
import { CAST, bust } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { $ } from '../common/page.js';
import { actors } from './actor.js';
import { game } from './state.js';

// id のキャラクターがしゃべる。id が '' のときは、顔のない説明文になる
//   await say('shima', 'こんにちは', 'happy');  … 最後まで読んでタップするまで、次へ進まない
//   {漢字|よみ} と書くと、ふりがながつく
export function say(id, text, mood = 'idle') {
  const box = $('#talk'),
    tag = box.querySelector('.box'),
    who = CAST[id],
    a = actors.find((x) => x.id === id);
  box.hidden = false;
  game.talker = a;
  tag.className = 'box ' + (who ? 'speech' : 'narr');
  $('#more').hidden = true;
  $('#who').textContent = who?.name || '';
  $('#who').style.color = who?.color || '';
  $('#face').replaceChildren();
  // 話す人の、顔と色
  if (who) {
    $('#face').append(bust(id, mood));
    $('#face').style.setProperty('--c', who.color);
  }
  if (a) {
    a.mood = mood;
    a.hop(4);
  }
  // 1文字ずつに分ける。{漢字|よみ} は、ふりがなの付いた1つのかたまりにする
  const bits = [];
  for (const m of text.matchAll(/\{(.+?)\|(.+?)\}|([\s\S])/g)) {
    const s = document.createElement('span');
    if (m[1]) {
      const r = document.createElement('ruby'),
        rt = document.createElement('rt');
      rt.textContent = m[2];
      r.append(m[1], rt);
      s.append(r);
    } else s.textContent = m[3];
    bits.push(s);
  }
  $('#line').replaceChildren(...bits);
  return new Promise((done) => {
    let i = 0;
    // 0.032秒ごとに、1文字ずつ見えるようにする
    const iv = setInterval(() => {
      if (i < bits.length) {
        bits[i++].classList.add('on');
        if (i % 3 === 1) sfx('talk');
      } else {
        clearInterval(iv);
        $('#more').hidden = false;
      }
    }, 32);
    // タップされたとき。まだ途中なら全部出し、出おわっていれば閉じて次へ
    game.nextLine = () => {
      if (i < bits.length) {
        while (i < bits.length) bits[i++].classList.add('on');
        return;
      }
      clearInterval(iv);
      game.nextLine = null;
      sfx('tap');
      box.hidden = true;
      if (a) a.mood = 'idle';
      done();
    };
  });
}

// えらぶボタン付きの説明
// 説明の下にボタンをならべ、何番目がえらばれたか（0から）を返す
export function ask(text, labels) {
  const box = $('#talk'),
    c = $('#choice');
  box.hidden = false;
  game.talker = null;
  box.querySelector('.box').className = 'box narr asking';
  $('#more').hidden = true;
  $('#line').textContent = text;
  return new Promise((done) =>
    c.replaceChildren(
      ...labels.map((t, i) => {
        const b = document.createElement('button');
        b.textContent = t;
        b.onclick = () => {
          sfx('ok');
          c.replaceChildren();
          box.hidden = true;
          done(i);
        };
        return b;
      }),
    ),
  );
}
