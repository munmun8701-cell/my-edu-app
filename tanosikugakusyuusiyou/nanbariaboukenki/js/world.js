/* =========================================================
   ナンバリア冒険記 ― せかいの データ
   地図・人・モンスター・どうぐ
   ========================================================= */
(function () {
  'use strict';

  // 地図の 文字の いみ
  //  . 草地  , しげみ(モンスター)  = 道  f 花  F 森(モンスター)  T 木  ~ 水
  //  s 砂  S 砂丘(モンスター)  y サボテン  n 雪  N 深い雪(モンスター)  Y 雪の木
  //  r 灰の地面  R 火の地面(モンスター)  l ようがん  M 山  q 魔王城のかべ  k のろいの床(モンスター)  j 石の床
  //  h u v 屋根  w かべ  d ドア  G 城のかべ  D 城の門  A 祭だん  I はしら  1〜4 ふういんの岩
  //  o 木の床  # かべ  c カウンター  B ベッド  K 本だな  a テーブル  p じゅうたん  Z 玉座  x 出口  e はしら  P 植木  z たる
  const OVERWORLD = [
    'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
    'MrrrrRRRlllRRrrRMMqqqqqqqqqqqMnNnnNNnnnnnnnNnNnM',
    'MrRrRrrRRlrrRRRrMMqkjkkjkkkjqMNnnnNnnnNNnNnnnNnM',
    'MrrArrRRrrRRrRRrMMqjkkkAjjjjqMnNNNNnNNNnnnnnAnnM',
    'MRrrrrRrrllrrRRrMMqkkkkjkkkkqMnnnNNNnNnNNnNnnNYM',
    'MrrrRrrrrlllRRRrMMqkkkkjjkkkqMNnNNYnNNnYNNnnnNNM',
    'MrRrRRRRrlllRRRRMMqkkjkjkkjkqMnnnYnnnYnnYnNnnnnM',
    'MRrrrrrrrRrrRrRrMMqkjjjjkkjkqMYnnnnnYNnnnNNnnNnM',
    'MRrrllRRrrRRRrrrMMqjkkjjjkkkqMnnnNNNnnNnNnnnnnnM',
    'MRrrlllrrRRrrrrRMMqkkjkjkkkkqMNNnnnnnnnnnNNnnnnM',
    'MRrrlllRrRrRrrRrMMqqqqq4qqqqqMnNNnnnnnYnnnnnnNNM',
    'MRrrrRrrrRRRrRrRMrrrrrrrrrrrrrYnnNnYYnnYnNnYNNnM',
    'MrrrrrRrrrrrllrrMrrrrrrrrrrrrrnNnnNnnNnNnnnnNnnM',
    'MRrllRrrrRrlllRRMrrrrrrrrrrrrrNnnnnnNNnNnNnnYnNM',
    'MRlllrRRrrrlllRrMrrrrrfrrrrrrrnnnnnnnnnnnnNNYYnM',
    'MrrlrrRrrrrrrrrr3rrrrrrrrrrrrrnnNNnnNnnNnnnnNNnM',
    'MRrrrRRRRRRrrRrRMrrfrrrrrrrrrrNNnnnNNNNnnnNnNYNM',
    'MrRrrRrrRRrrRrrrMrrrfrrrrrrrrrNnNNNNNNnNnnNNnNnM',
    'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMnMMMMMMM',
    'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM2MMMMMMM',
    'MFTFFTFTFTFFFFT,,.,.,,T,.,,..,,..MSSsySSsSsSSSsM',
    'MTTFFFFFFTTFTTT..~,.,,,,.,..,.,,,MsSsSSssssSsSSM',
    'MTTFAFFTFFTFTTT~~~~~,..,....,.,..MSSSsssssSssysM',
    'MTFFFFTTFFTFFFT~~~~~..,........,.MysssSssssssssM',
    'MFTFFFTTTFTFFTT~~~~~.,T,,,T,,f.,.MSsSsIssSssssyM',
    'MTFFFFTTTTFFFTT.f~.,.,.T,,,,T.,,.MsSsssIsSsSsssM',
    'MFFFFFTTTTTFFFT,.....GGGGGGG...,,MSsssyyssssSsSM',
    'MFTFFFFFFFTFTTT,,,...GGGGGGGf....MsSsSSSSSsssSSM',
    'MTFFFTFTTFFFFFT..,...GGGGGGG..f.fMSsssSySSSssssM',
    'MFFFFFFFTFFTFTT,,,...GGGDGGG...,,MsSsSssssSsSsSM',
    'MTTFTTTTFFFFTFT,,,......=f.....TfMsSSSsssssssssM',
    'MTFFFTFFFFTTTFTf.,.....f=..f....,MssSssSsssSssSM',
    'MFFFFTTTFFTFTTT,,.hhh...=...uuu..MSssSsSSsS~ssSM',
    'MTFTTFFFFFTFFTTT,,wdw...=...wdw..MsssssssS~~sssM',
    'MFFTFTFTTFFFFF===================1sssssSy~~~s~SM',
    'MFFTFTFTFTTFFTT...vvv.f.=.....f.,MsssssSs~~~sSsM',
    'MFTFFFFTTTFTFTT...wdw...=........MssSsyssS~~ssSM',
    'MTTFFTFTFFFFFTT,T..=....=......,,MsssSsssySssASM',
    'MTTFFFTFFFTFFTT..,.=...f=......,.MysssSSSsssSssM',
    'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
  ];

  const MAPS = {
    world: { name: 'ナンバリア王国', tiles: OVERWORLD, music: 'field', mini: true },
    home: { name: 'じぶんの いえ', music: 'town', tiles: [
      '##########',
      '#KoooooBo#',
      '#oooooooo#',
      '#ooaaoooP#',
      '#oooooooo#',
      '#zooooooz#',
      '####xx####',
    ] },
    shop: { name: 'ぶきと どうぐの みせ', music: 'town', tiles: [
      '##########',
      '#zKoooKPz#',
      '#cccccccc#',
      '#oooooooo#',
      '#oooooooo#',
      '#PooooooP#',
      '####xx####',
    ] },
    medal: { name: 'メダルの やかた', music: 'town', tiles: [
      '##########',
      '#PKoooKKP#',
      '#cccccccc#',
      '#oooooooo#',
      '#oooooooo#',
      '#zooooooz#',
      '####xx####',
    ] },
    castle: { name: 'ナンバリア城', music: 'castle', tiles: [
      '###########',
      '#eoooZoooe#',
      '#jjjjpjjjj#',
      '#ejjjpjjje#',
      '#jjjjpjjjj#',
      '#ejjjpjjje#',
      '#jjjjpjjjj#',
      '#####x#####',
    ] },
  };
  // 室内の 床は 「o」と「j」と「p」
  MAPS.castle.tiles = MAPS.castle.tiles.map((r) => r);

  // ワープ（ドア）
  const WARPS = [
    { map: 'world', x: 19, y: 33, to: 'home', tx: 4, ty: 5, dir: 'up' },
    { map: 'world', x: 29, y: 33, to: 'shop', tx: 4, ty: 5, dir: 'up' },
    { map: 'world', x: 19, y: 36, to: 'medal', tx: 4, ty: 5, dir: 'up' },
    { map: 'world', x: 24, y: 29, to: 'castle', tx: 5, ty: 6, dir: 'up' },
    { map: 'home', x: 4, y: 6, to: 'world', tx: 19, ty: 34, dir: 'down' },
    { map: 'home', x: 5, y: 6, to: 'world', tx: 19, ty: 34, dir: 'down' },
    { map: 'shop', x: 4, y: 6, to: 'world', tx: 29, ty: 34, dir: 'down' },
    { map: 'shop', x: 5, y: 6, to: 'world', tx: 29, ty: 34, dir: 'down' },
    { map: 'medal', x: 4, y: 6, to: 'world', tx: 19, ty: 37, dir: 'down' },
    { map: 'medal', x: 5, y: 6, to: 'world', tx: 19, ty: 37, dir: 'down' },
    { map: 'castle', x: 5, y: 7, to: 'world', tx: 24, ty: 30, dir: 'down' },
  ];

  // 見た目
  const LOOK = {
    hero: { hair: '#2c3e7a', cloth: '#3c6fd1', cape: '#c0453a', pants: '#5b4130', acc: ['band'] },
    mom: { hair: '#8a5a32', cloth: '#7f8f5a', longHair: true, robe: true, belt: '#e7dcc0' },
    king: { hair: '#d9d4c7', cloth: '#a8283a', cape: '#6a3cc4', robe: true, acc: ['crown', 'beard'] },
    minister: { hair: '#5a5a6a', cloth: '#3f4f7a', robe: true, acc: ['beard'] },
    guard: { hair: '#7a7f8a', cloth: '#8a96a8', pants: '#4a4f5a', acc: ['helm'] },
    merchant: { hair: '#4a3020', cloth: '#d08a2c', acc: ['hat'] },
    medalKing: { hair: '#f0c75e', cloth: '#2f6b4a', cape: '#e2b84a', robe: true, acc: ['crown'] },
    girl: { hair: '#c0453a', cloth: '#f2a7c0', longHair: true },
    boy: { hair: '#3a2a1a', cloth: '#4e9a5a' },
    elder: { hair: '#e8e4dc', cloth: '#6a5a8a', robe: true, acc: ['beard'] },
    knight: { hair: '#c9a46a', cloth: '#6f7f99', cape: '#2c4f8a', acc: ['helm'] },
    nomad: { hair: '#2a1a10', cloth: '#e8d6b0', robe: true, acc: ['band'] },
    snowkid: { hair: '#f0f4f8', cloth: '#4f8fd9', acc: ['hat'] },
  };

  // モンスター（t = つよさの だんかい）
  const MONSTERS = {
    t1: [
      { name: 'プルン', shape: 'slime', c1: '#2f8f4a', c2: '#9be37f' },
      { name: 'コウモン', shape: 'bat', c1: '#4a2f6e', c2: '#9a6fd1', c3: '#6e4aa0' },
      { name: 'キノコン', shape: 'mushroom', c1: '#a8282a', c2: '#ff6b5a' },
    ],
    t2: [
      { name: 'スナプルン', shape: 'slime', c1: '#b5782a', c2: '#ffd77a' },
      { name: 'ミイラン', shape: 'ghost', c1: '#b8a882', c2: '#f4ead2', bandage: true },
      { name: 'イワゴーレム', shape: 'golem', c1: '#9a7448', c2: '#d8b47a', c3: '#ffcf5a' },
    ],
    t3: [
      { name: 'コオリプルン', shape: 'slime', c1: '#2f7fb8', c2: '#bfeaff' },
      { name: 'ツララバット', shape: 'bat', c1: '#3f6f9f', c2: '#cfeeff', c3: '#8fc7ef' },
      { name: 'ユキゴーレム', shape: 'golem', c1: '#8aa3b8', c2: '#f2f8ff', c3: '#4cc3ff' },
    ],
    t4: [
      { name: 'ヒノタマ', shape: 'ghost', c1: '#c0391b', c2: '#ffb347', flame: true, eye: '#5a1200' },
      { name: 'マグマン', shape: 'golem', c1: '#4a2218', c2: '#9a3f24', c3: '#ffb347' },
      { name: 'ドラコ', shape: 'dragon', c1: '#9a2a22', c2: '#ff7a5a', c3: '#ffb347' },
    ],
    t5: [
      { name: 'ヤミナイト', shape: 'knight', c1: '#24202f', c2: '#5a5675', c3: '#6a1e3a' },
      { name: 'ヤミユーレイ', shape: 'ghost', c1: '#2e2050', c2: '#8a6fc4', alpha: 0.85, eye: '#ff4d6d' },
      { name: 'ガーゴイル', shape: 'bat', c1: '#3a3a48', c2: '#8a8a9e', c3: '#5a5a6e', eye: '#ffcf5a' },
    ],
  };
  const BOSSES = {
    b1: { name: 'キノコキング', shape: 'mushroom', c1: '#5c1f8a', c2: '#b46bff', c3: '#ffe7a8', crown: true, tier: 1, hp: 70, atk: 6, angry: true },
    b2: { name: 'さばくの王 ゴルド', shape: 'golem', c1: '#8a6512', c2: '#ffd75a', c3: '#ff4d6d', crown: true, tier: 2, hp: 110, atk: 9 },
    b3: { name: 'こおりの女王 フロスティア', shape: 'ghost', c1: '#5a9ad8', c2: '#effaff', crown: true, tier: 3, hp: 150, atk: 12, eye: '#2a5fa8', ol: '#1a2f4a' },
    b4: { name: 'ほのおの竜 ボルカ', shape: 'dragon', c1: '#6a0f0f', c2: '#e0442a', c3: '#ff9a3a', tier: 4, hp: 200, atk: 15 },
    b5: { name: '魔王 ゼロ', shape: 'demon', tier: 5, hp: 260, atk: 18 },
  };

  const ITEMS = {
    herb: { name: 'やくそう', desc: 'HPを 30 かいふく', price: 10, heal: 30 },
    water: { name: 'まほうのみず', desc: 'MPを 6 かいふく', price: 25, mp: 6 },
    elixir: { name: 'ふしぎな しずく', desc: 'HPも MPも ぜんぶ かいふく', price: 0, full: true },
  };
  const WEAPONS = [
    { id: 'w0', name: 'きのぼう', atk: 0, price: 0 },
    { id: 'w1', name: 'どうのつるぎ', atk: 3, price: 80 },
    { id: 'w2', name: 'はがねのつるぎ', atk: 6, price: 300, need: 1 },
    { id: 'w3', name: 'ほのおのつるぎ', atk: 10, price: 900, need: 3 },
    { id: 'w4', name: 'ひかりのつるぎ', atk: 15, price: 0, medal: 15 },
  ];
  const ARMORS = [
    { id: 'a0', name: 'ぬののふく', def: 0, price: 0 },
    { id: 'a1', name: 'かわのよろい', def: 2, price: 70 },
    { id: 'a2', name: 'くさりかたびら', def: 4, price: 260, need: 1 },
    { id: 'a3', name: 'まほうのよろい', def: 7, price: 750, need: 3 },
    { id: 'a4', name: 'ゆうしゃのよろい', def: 10, price: 0, medal: 10 },
  ];
  const CAPES = [
    { id: 'red', name: 'あかい マント', color: '#c0453a', medal: 0 },
    { id: 'navy', name: 'こんいろの マント', color: '#24345e', medal: 3 },
    { id: 'gold', name: 'きんいろの マント', color: '#d9a62e', medal: 3 },
    { id: 'black', name: 'くろの マント', color: '#1f1b2a', medal: 3 },
    { id: 'white', name: 'しろの マント', color: '#eeeae0', medal: 3 },
  ];

  // 地図の 上の 人や もの
  const ENTITIES = {
    home: [
      { id: 'mom', type: 'npc', x: 5, y: 2, look: 'mom', dir: 'down', talk: 'mom' },
    ],
    shop: [
      { id: 'merchant', type: 'npc', x: 4, y: 1, look: 'merchant', dir: 'down', talk: 'shop' },
    ],
    medal: [
      { id: 'medalKing', type: 'npc', x: 4, y: 1, look: 'medalKing', dir: 'down', talk: 'medal' },
    ],
    castle: [
      { id: 'king', type: 'npc', x: 5, y: 2, look: 'king', dir: 'down', talk: 'king' },
      { id: 'minister', type: 'npc', x: 7, y: 3, look: 'minister', dir: 'left', talk: 'minister' },
      { id: 'guard1', type: 'npc', x: 3, y: 6, look: 'guard', dir: 'right', talk: 'guard' },
      { id: 'guard2', type: 'npc', x: 7, y: 6, look: 'guard', dir: 'left', talk: 'guard' },
    ],
    world: [
      { id: 'girl', type: 'npc', x: 22, y: 32, look: 'girl', dir: 'down', talk: 'girl', wander: true },
      { id: 'boy', type: 'npc', x: 26, y: 36, look: 'boy', dir: 'left', talk: 'boy', wander: true },
      { id: 'elder', type: 'npc', x: 27, y: 31, look: 'elder', dir: 'down', talk: 'elder' },
      { id: 'guardW', type: 'npc', x: 23, y: 30, look: 'guard', dir: 'down', talk: 'gate' },
      { id: 'sign1', type: 'sign', x: 16, y: 33, talk: 'sign1' },
      { id: 'sign2', type: 'sign', x: 32, y: 33, talk: 'sign2' },
      { id: 'fountainV', type: 'fountain', x: 25, y: 36 },
      { id: 'nomad', type: 'npc', x: 37, y: 33, look: 'nomad', dir: 'down', talk: 'nomad' },
      { id: 'fountainD', type: 'fountain', x: 41, y: 31 },
      { id: 'snowkid', type: 'npc', x: 39, y: 15, look: 'snowkid', dir: 'down', talk: 'snowkid' },
      { id: 'knight', type: 'npc', x: 22, y: 13, look: 'knight', dir: 'down', talk: 'knight' },
      { id: 'fountainH', type: 'fountain', x: 25, y: 15 },
      { id: 'boss1', type: 'boss', x: 4, y: 22, boss: 'b1', crystal: 1 },
      { id: 'boss2', type: 'boss', x: 45, y: 37, boss: 'b2', crystal: 2 },
      { id: 'boss3', type: 'boss', x: 44, y: 3, boss: 'b3', crystal: 3 },
      { id: 'boss4', type: 'boss', x: 3, y: 3, boss: 'b4', crystal: 4 },
      { id: 'boss5', type: 'boss', x: 23, y: 3, boss: 'b5', crystal: 5 },
      { id: 'chest1', type: 'chest', x: 2, y: 36, item: 'herb', n: 3 },
      { id: 'chest2', type: 'chest', x: 16, y: 21, gold: 60 },
      { id: 'chest3', type: 'chest', x: 46, y: 21, item: 'water', n: 2 },
      { id: 'chest4', type: 'chest', x: 31, y: 2, gold: 250 },
      { id: 'chest5', type: 'chest', x: 14, y: 2, item: 'elixir', n: 1 },
      { id: 'chest6', type: 'chest', x: 20, y: 8, item: 'elixir', n: 1 },
    ],
  };

  // 地いき（モンスターの つよさ）
  function regionAt(map, x, y) {
    if (map !== 'world') return { name: MAPS[map].name, tier: 0, music: MAPS[map].music };
    if (y >= 20) {
      if (x >= 18 && x <= 30 && y >= 26) return { name: 'はじまりの村', tier: 0, music: 'town' };
      if (x <= 14) return { name: 'みどりの森', tier: 1, music: 'forest' };
      if (x >= 34) return { name: 'すなの さばく', tier: 2, music: 'desert' };
      return { name: 'はじまりの草原', tier: 1, music: 'field' };
    }
    if (x <= 15) return { name: 'ほのおの火山', tier: 4, music: 'volcano' };
    if (x >= 30) return { name: 'こおりの雪原', tier: 3, music: 'snow' };
    if (y >= 11) return { name: 'わすれられた広場', tier: 0, music: 'field' };
    return { name: '魔王の城', tier: 5, music: 'castle2' };
  }

  const WALK = new Set('.,=fFsSnNrRkbAdDopxj'.split(''));
  const ENC = new Set(',FSNRk'.split(''));

  window.World = { MAPS, WARPS, LOOK, MONSTERS, BOSSES, ITEMS, WEAPONS, ARMORS, CAPES, ENTITIES, regionAt, WALK, ENC };
})();
