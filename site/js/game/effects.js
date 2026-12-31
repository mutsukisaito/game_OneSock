// 演出の道具：待つ・歩かせる・画面を暗くする・光のつぶを飛ばす
// どれも await をつけて呼ぶと、終わるまで次の行へ進まない
import { $ } from '../common/page.js';
import { game } from './state.js';

// s 秒待つ
const waits = [];

export const wait = (s) => new Promise((r) => waits.push([game.clock + s, r]));

// キャラクター a を (x, z) まで歩かせる。sp は速さ
export const walks = [];

export const walk = (a, x, z, sp = 5) =>
  new Promise((r) => {
    a.moving = 1;
    walks.push({ a, x, z, sp, r });
  });

// 画面を暗くする（on = 1）、もとにもどす（on = 0）
export const fade = async (on) => {
  $('#fade').classList.toggle('on', on);
  await wait(0.65);
};

// (x, y, z) から、光のつぶを n 個飛ばす
const sparks = [];

export const burst = (x, y, z, n = 26, cs = ['#ffd84a', '#ff7d9c', '#ffffff']) => {
  for (let i = 0; i < n; i++) {
    const h = game.world.halo(cs[i % cs.length], 0.5, x, y, z + 0.4, 1),
      a = Math.random() * 6.3,
      v = 2 + Math.random() * 4;
    sparks.push({ h, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2.5, l: 1.1 + Math.random() * 0.7 });
  }
};

// ---- ここから下は、毎回の描き直しのたびに loop.js から呼ばれる

// 時間が来た wait を終わらせる
export function updateWaits() {
  for (let i = waits.length; i--;) if (waits[i][0] <= game.clock) waits.splice(i, 1)[0][1]();
}

// walk で歩いている人を、少しずつ進める。dt は前に描いてからの秒数
export function updateWalks(dt) {
  for (let i = walks.length; i--;) {
    const w = walks[i],
      dx = w.x - w.a.x,
      dz = w.z - w.a.z,
      distance = Math.hypot(dx, dz),
      s = w.sp * dt;
    if (distance <= s) {
      // 着いた
      w.a.x = w.x;
      w.a.z = w.z;
      w.a.moving = 0;
      w.a.back = false;
      walks.splice(i, 1);
      w.r();
    } else {
      w.a.x += (dx / distance) * s;
      w.a.z += (dz / distance) * s;
      w.a.moving = 1;
      if (Math.abs(dx) > 0.1) w.a.dir = dx > 0 ? 1 : -1;
    }
  }
}

// 光のつぶを落としながら、うすくして消す
export function updateSparks(dt) {
  for (let i = sparks.length; i--;) {
    const s = sparks[i];
    s.l -= dt;
    s.vy -= 5 * dt;
    s.h.position.x += s.vx * dt;
    s.h.position.y += s.vy * dt;
    s.h.material.opacity = Math.max(0, s.l);
    if (s.l <= 0) {
      s.h.removeFromParent();
      s.h.material.dispose();
      sparks.splice(i, 1);
    }
  }
}
