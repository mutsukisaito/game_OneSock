// 画面の準備：3Dを描く道具、カメラ、画面の大きさと画質の調整
import * as T from 'three';
import { $, touch } from '../common/page.js';
import { game } from './state.js';
import { buildHome } from '../world/home.js';
import { buildManor } from '../world/manor.js';
import { buildPark } from '../world/park.js';
import { makePost } from '../world/post.js';
import { buildStreet } from '../world/street.js';
import { buildRoof } from '../world/roof.js';
import { makeWorld } from '../world/tools.js';

let renderer; // 3Dの絵を画面に描く道具
export let post; // 描いた絵に、ぼけ・光のにじみ・色の調整をくわえる道具
export let camera;

// ステージごとの景色。はじめて入るときに作り、2回目からは同じものを使う
const worlds = [];

const builds = [buildStreet, buildPark, buildRoof, buildManor, buildHome];

// i 番目のステージの景色に切りかえる
export const enterWorld = (i) => {
  game.world = worlds[i] ??= makeWorld(touch, builds[i]);
  // 景色が持っている scene と solids を、すぐ使えるように game に写す
  ({ scene: game.scene, solids: game.solids } = game.world);
};

// 画面の大きさや画質が変わったときに、描く大きさを合わせる
export const resizeScreen = () => {
  const w = innerWidth,
    h = innerHeight,
    // pr … 1つの点を、どれだけ細かく描くか（画質が低いほど、あらく軽くなる）
    pr = Math.min(devicePixelRatio || 1, [0.8, 1.25, 2][game.quality]);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  post.size(Math.max(8, (w * pr) | 0), Math.max(8, (h * pr) | 0), game.quality < 2);
  post.comp.uniforms.dof.value = game.quality ? 1 : 0.6;
  camera.aspect = w / h;
  game.tall = Math.max(0, Math.min(1, 1.25 - w / h));
  camera.updateProjectionMatrix();
};

// 3Dの中の場所 (x, y, z) が、画面の上のどこに見えるかを計算する
const workVector = new T.Vector3();

export const toScreen = (x, y, z) => {
  workVector.set(x, y, z).project(camera);
  return { x: ((workVector.x + 1) / 2) * innerWidth, y: ((1 - workVector.y) / 2) * innerHeight };
};

// 画面のさわった場所が、3Dの地面のどこにあたるかを計算する（空をさわったときは null）
const raycaster = new T.Raycaster();

const floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);

export const toGround = (px, py) => {
  raycaster.setFromCamera(new T.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), camera);
  return raycaster.ray.intersectPlane(floorPlane, new T.Vector3());
};

// 最初に1回だけ呼ぶ
export function initScreen() {
  renderer = new T.WebGLRenderer({
    canvas: $('#view'),
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  enterWorld(0);
  post = makePost(renderer);
  camera = new T.PerspectiveCamera(30, 1, 0.5, 90);
  game.quality = touch ? 1 : 2; // スマホは中くらい、パソコンは高い画質から始める
  resizeScreen();
  // 大きさの変更は、描く直前にまとめて行う（白くとぶのを防ぐ）
  addEventListener('resize', () => {
    game.resized = true;
  });
}

// 3秒ごとに、なめらかさ（1秒に何回描けたか）を調べ、重ければ画質を下げる
export function adjustQuality(seconds) {
  if (seconds < 0.5) {
    game.fpsFrames++;
    game.fpsTime += seconds;
  }
  if (game.fpsTime > 3) {
    const fps = game.fpsFrames / game.fpsTime;
    game.fpsFrames = game.fpsTime = 0;
    if (fps < 33 && game.quality > 0) {
      game.quality--;
      resizeScreen();
    }
  }
}
