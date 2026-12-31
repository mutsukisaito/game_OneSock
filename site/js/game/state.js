// ゲームの「いまの状態」をまとめて入れておく場所
// 物語・操作・カメラなど、多くのファイルが同じ値を見るので、1か所に集めている。
// 例：game.mode を 'scene' にすると、どのファイルから見ても「物語の場面の最中」になる。

export const game = {
  // ---- ステージの進みぐあい
  stageIndex: 0, // いま遊んでいるステージ（0から数える。画面の「ステージ 1」は 0）
  step: 0, // そのステージの中で、物語がどこまで進んだか（0, 1, 2 …）
  mode: undefined, // 'title' スタート画面／'play' 歩ける／'scene' 物語の場面（歩けない）
  gate: undefined, // ここより右へは、まだ進めない（x座標）
  clock: 0, // 始まってからの時間（秒）
  stats: undefined, // 終わりの画面に出す成績 { win, best, items }
  seen: undefined, // 「しらべた」場所の名前の集まり

  // ---- 仲間
  party: undefined, // いっしょに歩いている仲間の並び（主人公はふくまない）
  memories: undefined, // もらった「おもいでボタン」
  trail: undefined, // 主人公が通った道。仲間はこれをたどって歩く
  lead: null, // 主人公より前を歩く仲間（いなければ null）
  holdParty: false, // true の間、仲間はついて来ない（物語の中で並んでいるとき）

  // ---- 景色とカメラ
  world: undefined, // いまの景色一式（js/world/ が作る）
  scene: undefined, // Three.js の「シーン」。ここに置いた物が画面に出る
  solids: undefined, // 通りぬけられない場所の一覧 [左, 右, 奥, 手前]
  lights: undefined, // 「しらべる」場所の目印の光
  cameraGoal: null, // 物語の中でカメラが向かう先。null なら主人公を追う
  cameraZoom: 1, // カメラの遠さ（1 がふつう。大きいほど遠い）
  cameraHeight: 0, // カメラの高さのずれ
  flash: 0, // 画面が光る強さ（だんだん 0 にもどる）

  // ---- 画面の大きさと、なめらかさの自動調整
  quality: 0, // 画質 0〜2。動きが重いと自動で下がる
  tall: 0, // 縦長の度合い 0〜1（スマホの縦持ちで大きくなる）
  resized: false, // 画面の大きさが変わったので、作り直しが必要
  fpsFrames: 0, // なめらかさを測るための、描いた回数
  fpsTime: 0, // なめらかさを測るための、時間
  lastTime: 0, // ひとつ前に描いた時刻

  // ---- 歩く操作
  target: null, // タップした行き先 { x, z }
  visiting: null, // 話しかけよう（しらべよう）として向かっている相手
  nearby: null, // いちばん近くにいる、話せる相手や、しらべられる場所
  stick: null, // 指でなぞっているときの情報
  idle: 0, // 立ち止まっている時間（秒）

  // ---- 会話
  nextLine: null, // 会話を先へ進める関数（会話中でなければ null）
  talker: null, // いま話しているキャラクター

  // ---- 物語の中で、遊ぶ人がさわる場面（使っていないときは null）
  wish: null, // 長押し・待つ
  tapping: null, // 同じ数だけタップ
  bringing: null, // 指で相手のところへ連れていく
  cartStep: null, // ステージ3で馬車を動かす関数
};

// 登場人物。まだ出てきていない人は undefined
export const chara = {
  hero: undefined, // 主人公のシマ
  aibo: undefined, // シマの相棒（こちらも名前はシマ）
  picha: undefined, // ピチャ（ながぐつ）
  mito: undefined, // ミト（てぶくろ）
  kakeru: undefined, // カケル（スニーカー）
  hashiru: undefined, // ハシル（カケルの相棒）
  moko: undefined, // モコ（ふわふわのくつした）
  fuka: undefined, // フカ（モコの相棒）
  fuwa: undefined, // フワ（スリッパ）
  powa: undefined, // ポワ（フワの相棒）
  goro: undefined, // ゴロウ（ふるいブーツ）
  chuta: undefined, // チュウタ（ネズミ）
  boss: undefined, // おやぶん（ネズミ）
  wanda: undefined, // ワンダ（犬）
  nyan: undefined, // ニャンゴロー（猫）
  count: undefined, // コレクションはくしゃく（おばけ）
};

// 仲間と別れるときにもらう「おもいでボタン」
export const PICHA = { id: 'picha', name: 'ピチャの ボタン' };

export const MITO = { id: 'mito', name: 'ミトの ボタン' };

export const KAKERU = { id: 'kakeru', name: 'カケルの ボタン' };

export const MOKO = { id: 'moko', name: 'モコの ボタン' };

export const FUWA = { id: 'fuwa', name: 'フワの ボタン' };

// そのボタンを持っているか
export const has = (m) => game.memories.includes(m);
