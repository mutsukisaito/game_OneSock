// ステージをクリアしたときの、成績の画面
import { portrait } from '../art/sprites.js';
import { sfx } from '../common/audio.js';
import { level } from '../common/levels.js';
import { $ } from '../common/page.js';
import { setClear, setLast } from '../common/save.js';
import { setMode } from '../game/control.js';
import { fade, wait, walk } from '../game/effects.js';
import { chara, game } from '../game/state.js';
import { STAGES } from './index.js';

export const clearScenes = {
  async end() {
    const c = STAGES[game.stageIndex];
    setMode('scene');
    setClear(game.stageIndex);
    if (STAGES[game.stageIndex + 1]) setLast(game.stageIndex + 1);
    if (!c.last) {
      walk(chara.hero, chara.hero.x + 2.4, 0.3);
      await wait(0.5);
      await fade(1);
    }
    $('#end h2').textContent = c.last ? 'おしまい' : `ステージ ${game.stageIndex + 1} クリア！`;
    $('#endmsg').textContent = c.msg;
    $('#next').hidden = !STAGES[game.stageIndex + 1];
    $('#endpic').replaceChildren(
      ...['shima', ...game.party.map((a) => a.id)].map((k) => portrait(k, 'happy')),
    );
    $('#stats').replaceChildren(
      ...[
        ['むずかしさ', level().name],
        ['しわけた かず', game.stats.items + 'こ'],
        ['さいこう れんぞく', game.stats.best + 'かい'],
        ['しらべた もの', `${game.seen.size} / ${c.spots.length}`],
      ].flatMap(([a, b]) => {
        const x = document.createElement('dt'),
          y = document.createElement('dd');
        x.textContent = a;
        y.textContent = b;
        return [x, y];
      }),
    );
    $('#end').hidden = false;
    sfx('win');
  },
};
