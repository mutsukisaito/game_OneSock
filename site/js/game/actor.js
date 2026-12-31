// キャラクター：絵を貼った板を3Dの世界に立てて、はねる・歩く・まばたきする動きをつける
import * as T from 'three';
import { sprite } from '../art/sprites.js';
import { game } from './state.js';

// 板を少しうしろへたおす角度（ななめ上から見るカメラに、顔を向けるため）
const PITCH = -0.2;

// 一度作った絵は、ここにしまって使い回す
const textures = new Map();

// 絵のふちが動くたびにチラつかないよう、ドットを3倍に写してから、なめらかに縮める
const smooth = (c) => {
  const b = Object.assign(document.createElement('canvas'), { width: c.width * 3, height: c.height * 3 }),
    g = b.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 0, b.width, b.height);
  const t = new T.CanvasTexture(b);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
};

// キャラクター id の、表情 m の絵をもらう
const spriteTexture = (id, m) => {
  const k = id + m;
  if (!textures.has(k)) textures.set(k, smooth(sprite(id, m)));
  return textures.get(k);
};

// 足もとの、丸い影
let shadowMaterial = null;
const blobShadow = () =>
  (shadowMaterial ??= new T.MeshBasicMaterial({
    map: game.world.glowTex,
    color: '#0c0a18',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  }));

// 1人のキャラクター
//   x 左右の位置／z 奥行き／y 床からの高さ／dir 向き（1 右、-1 左）
//   mood 表情／back うしろ向きか／moving 歩いているか／float 浮かんでいるか（伯爵）
// （this は「このキャラクター自身」という意味）
class Actor {
  // 作るとき。s は大きさ
  constructor(id, x, z, s = 2.1) {
    this.id = id;
    this.x = x;
    this.z = z;
    this.y = 0;
    // 上へ動く速さ（はねるのに使う）
    this.vy = 0;
    this.s = s;
    this.dir = 1;
    this.mood = 'idle';
    this.back = false;
    // 動きのずれ。全員が同時にまばたきしないようにする
    this.ph = Math.random() * 6;
    this.moving = 0;
    // 歩く動きの大きさ（0〜1）。歩き始めと止まるときに、急に形が変わらないようにする
    this.gait = 0;
    // 仲間として歩くときに使う（party.js）
    this.walkUntil = 0;
    this.goingUp = false;
    this.spin = 0;
    this.mat = new T.MeshLambertMaterial({
      alphaTest: 0.5,
      side: T.DoubleSide,
      emissive: '#ffffff',
      emissiveIntensity: 0.66,
    });
    const g = new T.PlaneGeometry(1, 1);
    g.translate(0, 0.45, 0);
    // m … キャラクターの板
    this.m = new T.Mesh(g, this.mat);
    this.m.castShadow = true;
    // sh … 足もとの影
    this.sh = new T.Mesh(new T.PlaneGeometry(1, 1), blobShadow());
    this.sh.rotation.x = -Math.PI / 2;
    this.sh.scale.set(s * 1.15, s * 0.6, 1);
    game.scene.add(this.m, this.sh);
    this.show('idle');
  }
  // 表情を変える
  show(m) {
    const t = spriteTexture(this.id, m);
    if (this.mat.map !== t) {
      if (!this.mat.map) this.mat.needsUpdate = true;
      this.mat.map = this.mat.emissiveMap = t;
    }
  }
  // ぴょんとはねる
  hop(v = 5) {
    if (this.y <= 0.01) this.vy = v;
  }
  // 相手 o のほうを向く
  face(o) {
    this.dir = o.x >= this.x ? 1 : -1;
    this.back = false;
  }
  // 毎回の描き直しで呼ばれる。t は時刻
  update(dt, t) {
    // 重力で落ちる。床についたら止まる
    this.vy -= 22 * dt;
    this.y += this.vy * dt;
    if (this.y < 0) {
      this.y = 0;
      this.vy = 0;
    }
    // w 歩くときのはずみ／br 息をする動き／blink まばたきする時間か
    this.gait += (this.moving - this.gait) * Math.min(1, dt * 16);
    const k = this.gait,
      w = Math.abs(Math.sin(t * 9 + this.ph)),
      br = Math.sin(t * 2.4 + this.ph) * 0.018,
      blink = (t + this.ph) % 3.6 < 0.13;
    this.show(this.back ? 'back' : this.mood !== 'idle' ? this.mood : blink ? 'blink' : 'idle');
    // sq … のびちぢみ（たてにのびたら、横はちぢむ）
    const still = 1 + br + Math.min(0.14, Math.abs(this.vy) * 0.02),
      sq = still + (0.94 + w * 0.1 - still) * k;
    const fly = this.float ? 0.5 + Math.sin(t * 1.9 + this.ph) * 0.14 : 0;
    this.m.scale.set(this.s * (2 - sq) * this.dir, this.s * sq, 1);
    this.m.position.set(this.x, this.y + (fly || w * 0.32 * k) + 0.02, this.z);
    this.m.rotation.set(PITCH, 0, this.spin + Math.sin(t * 9 + this.ph) * 0.07 * k);
    this.sh.position.set(this.x, 0.04, this.z + 0.05);
  }
  // 画面からいなくなる
  remove() {
    this.m.removeFromParent();
    this.sh.removeFromParent();
    actors.splice(actors.indexOf(this), 1);
  }
}

// いま画面にいる、全員のキャラクター
export const actors = [];

// キャラクターを増やす。addActor('mito', x, z, 大きさ)
export const addActor = (...a) => {
  const n = new Actor(...a);
  actors.push(n);
  return n;
};

// 重なったキャラクターの前後：はっきり追いこすまで順番を変えず、奥行きにも必ずすきまを空ける（同じ奥行きだとチラつく）
let drawOrder = [];

const DEPTH_LEAN = Math.tan(-PITCH);

const DEPTH_GAP = 0.06;

const DEPTH_TURN = 0.15;

export const sortDepth = () => {
  drawOrder = drawOrder.filter((a) => actors.includes(a));
  actors.forEach((a) => drawOrder.includes(a) || drawOrder.push(a));
  for (let i = 1; i < drawOrder.length; i++)
    for (let j = i; j > 0 && drawOrder[j - 1].z > drawOrder[j].z + DEPTH_TURN; j--)
      [drawOrder[j - 1], drawOrder[j]] = [drawOrder[j], drawOrder[j - 1]];
  drawOrder.forEach((a, i) => {
    let d = a.z;
    for (let j = 0; j < i; j++)
      if (Math.abs(drawOrder[j].x - a.x) < 3.2) d = Math.max(d, drawOrder[j].d + DEPTH_GAP);
    a.d = d;
    a.m.position.z = d - a.m.position.y * DEPTH_LEAN;
  });
};
