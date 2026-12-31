// 5つのステージの物語を、1つにまとめる
import { clearScenes } from './clear.js';
import { scenes1, stage1 } from './stage1.js';
import { scenes2, stage2 } from './stage2.js';
import { scenes3, stage3 } from './stage3.js';
import { scenes4, stage4 } from './stage4.js';
import { scenes5, stage5 } from './stage5.js';

// 並び順が、ステージの順番になる。ステージの中身は次の形
//   name 名前／song 曲／intro 最初の場面／msg クリアしたときのことば
//   on    [段階, この x をこえたら, 場面の名前]。最後に true があると「この x より左へ行ったら」
//   cast  最初にいるキャラクターを置く／tick 毎回の描き直しで動かすもの
//   chats 話しかけられる相手／spots しらべられる場所
export const STAGES = [stage1, stage2, stage3, stage4, stage5];

// 場面の名前から、場面の関数を引けるようにする
export const scenes = { ...scenes1, ...scenes2, ...scenes3, ...scenes4, ...scenes5, ...clearScenes };
