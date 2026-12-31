// スタート画面：ステージと難しさをえらぶ。ステージの始まり・終わりのボタンもここ
import { music, sfx, start as audioOn } from '../common/audio.js';
import { LEVELS, levelIndex, setLevel } from '../common/levels.js';
import { $ } from '../common/page.js';
import { cleared, last, setLast } from '../common/save.js';
import { actors, addActor } from './actor.js';
import { setMode } from './control.js';
import { fade, walks } from './effects.js';
import { cameraAt } from './loop.js';
import { drawHud } from './party.js';
import { enterWorld } from './screen.js';
import { chara, game } from './state.js';
import { STAGES, scenes } from '../story/index.js';

// ステージを、最初の状態にもどす
function reset(i = game.stageIndex) {
  while (actors.length) actors[0].remove();
  walks.length = 0;
  game.stageIndex = i;
  enterWorld(i);
  game.lights = game.world.lights ??= STAGES[i].spots.map((p) =>
    game.world.halo('#ffe08a', 1.3, p.x, 1.4, p.z, 0.9),
  );
  game.party = [];
  game.trail = [];
  game.memories = [];
  game.seen = new Set();
  game.stats = { win: 0, best: 0, items: 0 };
  game.step = 0;
  game.cameraGoal = null;
  game.nearby = game.visiting = game.lead = null;
  game.holdParty = false;
  game.bringing = game.tapping = game.wish = null;
  document.body.classList.remove('bring');
  chara.hero = addActor('shima', 0, 0.4);
  STAGES[i].cast();
  if (game.party.length)
    for (let n = 0; n < 46; n++) game.trail.push({ x: -n * 0.135, z: 0.4 + Math.sin(n * 0.3) * 0.25 });
  drawHud();
}

// 前のステージをクリアすると、次のステージがあく
const isOpen = (i) => !i || STAGES.some((c, n) => n >= i - 1 && cleared(n));

// 「ステージ 1 2 3 4 5」のボタンをならべる
// 前の章をクリアすると、次の章があく
const drawStageButtons = () =>
  $('#chapters').replaceChildren(
    Object.assign(document.createElement('span'), { textContent: 'ステージ', ariaHidden: 'true' }),
    ...STAGES.map((c, i) => {
      const e = document.createElement('button');
      e.type = 'button';
      e.role = 'radio';
      e.textContent = i + 1;
      e.ariaLabel = `ステージ ${i + 1}`;
      e.setAttribute('aria-checked', i === game.stageIndex);
      if (!isOpen(i)) {
        e.disabled = true;
        e.ariaLabel = `ステージ ${i + 1}（まえの ステージを クリアすると あそべます）`;
      }
      if (cleared(i)) {
        e.className = 'done';
        e.ariaLabel = `ステージ ${i + 1} クリアずみ`;
      }
      e.onclick = () => {
        audioOn();
        sfx('tap');
        if (i !== game.stageIndex) showTitle(i);
      };
      return e;
    }),
  );

// i 番目のステージのスタート画面を出す
function showTitle(i) {
  reset(i);
  cameraAt.set(0, 0, 0);
  setMode('title');
  $('#chap').textContent = `ステージ ${i + 1}　${STAGES[i].name}`;
  drawStageButtons();
  $('#start').hidden = false;
}

// 物語を始める
async function startStage() {
  setMode('scene');
  setLast(game.stageIndex);
  music(STAGES[game.stageIndex].song);
  scenes[STAGES[game.stageIndex].intro]();
}

// 「やさしい・ふつう・むずかしい」のボタンをならべる
function drawLevelButtons() {
  $('#levels').replaceChildren(
    ...LEVELS.map((l, i) => {
      const e = document.createElement('button');
      e.type = 'button';
      e.role = 'radio';
      e.textContent = l.name;
      e.onclick = () => {
        setLevel(i);
        showLevel();
        audioOn();
        sfx('tap');
      };
      return e;
    }),
  );
  showLevel();
}
// えらばれている難しさに、印をつける
export const showLevel = () =>
  document
    .querySelectorAll('#levels button')
    .forEach((b, i) => b.setAttribute('aria-checked', i === levelIndex()));

// 最初に1回だけ呼ぶ
export function initTitle() {
  chara.hero = { moving: 0 }; // 本物のシマができるまでの、かわり
  // 前に遊んでいたステージから始める（まだ開いていなければ、開いている中でいちばん先）
  showTitle(STAGES.reduce((m, c, i) => (i <= last() && isOpen(i) ? i : m), 0));

  const play = $('#play');
  play.disabled = false;
  play.textContent = 'たびに でる';
  play.onclick = () => {
    audioOn(); // 音は、ボタンが押されてからでないと鳴らせない決まり
    sfx('join');
    play.blur();
    $('#start').hidden = true;
    startStage();
  };
  drawLevelButtons();

  // クリアしたあとの「スタートに もどる」
  $('#again').onclick = () => {
    $('#end').hidden = true;
    showTitle(game.stageIndex);
    fade(0);
  };
  // クリアしたあとの「つぎの ステージへ」
  $('#next').onclick = () => {
    sfx('join');
    $('#end').hidden = true;
    reset(game.stageIndex + 1);
    cameraAt.set(0, 0, 0);
    startStage();
    fade(0);
  };
}
