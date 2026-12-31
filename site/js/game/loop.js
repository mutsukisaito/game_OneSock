// ゲームの心臓部：1秒に何十回も frame() が呼ばれ、少しずつ動かしては描き直す
import * as T from 'three';
import { active } from '../battle/battle.js';
import { $, calm } from '../common/page.js';
import { actors, sortDepth } from './actor.js';
import { updatePlay } from './control.js';
import { updateSparks, updateWaits, updateWalks } from './effects.js';
import { updateParty } from './party.js';
import { adjustQuality, camera, post, resizeScreen, toScreen } from './screen.js';
import { chara, game } from './state.js';
import { updateBring, updateHold, updateTaps } from './touch-scenes.js';
import { STAGES } from '../story/index.js';

// カメラがいま見ている場所
// （いつも camera のほうを、これに合わせて動かす）
export const cameraAt = new T.Vector3(2, 0, 0);

// 「しらべる」場所の光を、ふわふわ動かす。しらべた所は小さくする
function updateSpotLights() {
  const { spots } = STAGES[game.stageIndex];
  game.lights.forEach((l, i) => {
    const old = game.seen.has(spots[i].n);
    l.visible = game.mode === 'play';
    l.position.y = 1.4 + Math.sin(game.clock * 3 + i) * 0.15;
    l.scale.setScalar(old ? 0.7 : 1.05 + Math.sin(game.clock * 5 + i) * 0.25);
    l.material.opacity = old ? 0.4 : 0.9;
  });
}

// カメラを、見せたい場所へなめらかに動かす
function updateCamera(dt) {
  const { hero } = chara,
    isTitle = game.mode === 'title';
  // cameraGoal が決まっていなければ、主人公の少し先を見る
  const goal = game.cameraGoal || {
      x: hero.x + (isTitle ? 0 : game.tall ? 0.6 : 1.6),
      z: hero.z * 0.45,
      k: isTitle ? 0.92 : 1,
      y: 0,
    },
    e = 1 - Math.exp(-dt * 3.2); // 残りの距離の何割を進むか（だんだんゆっくり止まる）
  cameraAt.x += (goal.x - cameraAt.x) * e;
  cameraAt.z += (goal.z - cameraAt.z) * e;
  game.cameraZoom += (goal.k - game.cameraZoom) * e;
  game.cameraHeight += (goal.y - game.cameraHeight) * e;
  const distance = 19 * game.cameraZoom * (1 + game.tall * 0.5),
    sway = calm ? 0 : Math.sin(game.clock * 0.3) * 0.12; // かすかな ゆれ
  const y = 1.6 + game.cameraHeight;
  camera.position.set(cameraAt.x + sway, y + distance * 0.35, cameraAt.z + distance * 0.935);
  camera.lookAt(cameraAt.x, y, cameraAt.z);
  // ピントを合わせる距離と、画面の光
  const focus = new T.Vector3(cameraAt.x, 1, game.cameraGoal ? cameraAt.z : hero.z);
  post.comp.uniforms.focus.value = camera.position.distanceTo(focus);
  game.flash *= Math.exp(-dt * 3);
  post.comp.uniforms.flash.value = calm ? 0 : game.flash;
}

// 画面の文字や目印（進む向き、ふきだしのしっぽ、ヒント）の位置を合わせる
function updateGuides(dt) {
  const { bringing, tapping, wish, nearby, talker } = game;
  // 立ち止まると、進む方向をそっと示す
  game.idle = game.mode === 'play' && !chara.hero.moving ? game.idle + dt : 0;
  $('#way').classList.toggle('on', game.idle > 2.2);
  $('#way').classList.toggle('back', game.stageIndex === 2 && game.step === 4);

  // ふきだしのしっぽを、話している人へ向ける
  if (game.nextLine && talker) {
    const box = $('#talk .box'),
      r = box.getBoundingClientRect(),
      tail = toScreen(talker.x, 1, talker.z).x - r.left;
    box.style.setProperty('--tail', Math.max(34, Math.min(r.width - 34, tail)) + 'px');
  }

  const hint = $('#hint');
  // さわる場面のお願いの文。画面からはみ出さないようにする
  if (bringing || tapping || wish) {
    let p;
    if (wish) p = toScreen(wish.who.x, 3, wish.who.z);
    else if (tapping) p = toScreen(tapping.how.who().x, 3, tapping.how.who().z);
    else p = toScreen(bringing.a.x, 2.5 + Math.sin(game.clock * 4) * 0.12, bringing.a.z);
    const half = hint.offsetWidth / 2 + 8,
      x = Math.max(half, Math.min(innerWidth - half, p.x));
    hint.style.transform = `translate(${x}px,${p.y}px) translate(-50%,-100%)`;
  }
  // 近くの相手の上に「はなす」「しらべる」を出す
  const show = game.mode === 'play' && nearby && !game.visiting;
  hint.classList.toggle('on', !!show || !!bringing || !!tapping || !!wish);
  if (show) {
    const p = toScreen(nearby.x, nearby.talk ? nearby.h + 0.25 : 2.35, nearby.z),
      word = nearby.talk ? 'はなす' : 'しらべる';
    if (hint.textContent !== word) hint.textContent = word;
    hint.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
  }
}

// 1回分の描き直し。now は、いまの時刻（ミリ秒）
function frame(now) {
  requestAnimationFrame(frame); // 次の描き直しを予約する
  const seconds = (now - game.lastTime) / 1000;
  game.lastTime = now;
  if (seconds > 1) return; // 別の画面を見ていた間は、進めない
  const dt = Math.min(0.05, seconds); // dt：前に描いてからの秒数
  game.clock += dt;
  if (game.resized) {
    game.resized = false;
    resizeScreen();
  }
  adjustQuality(seconds);

  // 1. 待ち時間と、物語の歩き
  updateWaits();
  updateWalks(dt);
  // 2. 遊ぶ人の操作
  if (game.mode === 'play') updatePlay(dt);
  STAGES[game.stageIndex].tick?.(dt);
  if (game.bringing) updateBring(dt);
  if (game.tapping) updateTaps();
  if (game.wish) updateHold(dt);
  game.cartStep?.(dt);
  // 3. 仲間・バトル・キャラクターの動き
  updateParty(dt);
  active()?.update(dt);
  actors.forEach((a) => a.update(dt, game.clock));
  sortDepth();
  // 4. 光・カメラ・目印
  updateSparks(dt);
  updateSpotLights();
  updateCamera(dt);
  updateGuides(dt);
  game.world.update(game.clock, cameraAt.x);
  // 5. 絵を描く
  post.render(game.scene, camera);
}

// くり返しを始める
export function startLoop() {
  requestAnimationFrame((t) => {
    game.lastTime = t;
    frame(t);
  });
}
