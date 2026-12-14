/* =========================================================
   ナンバリア冒険記 ― 絵の しくみ
   画像ファイルを つかわず、すべて プログラムで 絵を かいています。
   ========================================================= */
(function () {
  'use strict';
  const TS = 16; // 1マスの大きさ

  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hash(x, y, k = 0) { let h = (x * 374761393 + y * 668265263 + k * 2246822519) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return h; }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  /* ---------- 地面の もよう ---------- */
  function speckle(g, r, base, cols, n) {
    px(g, 0, 0, base, TS, TS);
    for (let i = 0; i < n; i++) px(g, Math.floor(r() * TS), Math.floor(r() * TS), cols[Math.floor(r() * cols.length)]);
  }
  function grass(g, r) {
    speckle(g, r, '#5c9a4b', ['#66a653', '#548e44', '#6fae5b'], 26);
    for (let i = 0; i < 5; i++) { const x = Math.floor(r() * 15), y = 2 + Math.floor(r() * 13); px(g, x, y, '#447c38'); px(g, x + 1, y - 1, '#447c38'); }
  }
  function tallGrass(g, r) {
    grass(g, r);
    for (let i = 0; i < 4; i++) {
      const x = 1 + Math.floor(r() * 11), y = 4 + Math.floor(r() * 9);
      px(g, x, y, '#2f6a30', 1, 4); px(g, x + 2, y - 1, '#2f6a30', 1, 5); px(g, x + 4, y + 1, '#2f6a30', 1, 3);
      px(g, x, y, '#7fbf63'); px(g, x + 2, y - 1, '#8ccf6c'); px(g, x + 4, y + 1, '#7fbf63');
    }
  }
  function road(g, r) {
    speckle(g, r, '#c8a46a', ['#bd975c', '#d3b27a', '#b38d55'], 30);
    for (let i = 0; i < 3; i++) px(g, Math.floor(r() * 14), Math.floor(r() * 14), '#9c7a48', 2, 1);
  }
  function sand(g, r, dune) {
    speckle(g, r, '#e3c98e', ['#d9bd80', '#ecd6a1', '#d1b274'], 30);
    if (dune) for (let i = 0; i < 3; i++) { const y = 3 + i * 4 + Math.floor(r() * 2); for (let x = 1; x < 15; x++) if (Math.sin(x / 2 + i) > -0.3) px(g, x, y + Math.round(Math.sin(x / 3)), '#c9a865'); }
  }
  function snow(g, r, deep) {
    speckle(g, r, '#eef3f8', ['#e2eaf2', '#f8fbfd', '#d7e3ee'], 24);
    if (deep) for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 11), y = 3 + Math.floor(r() * 10); px(g, x, y, '#c9d8e6', 5, 1); px(g, x + 1, y - 1, '#ffffff', 3, 1); }
  }
  function ash(g, r, ember) {
    speckle(g, r, '#5a4945', ['#4f3f3b', '#665450', '#6f5c55'], 30);
    if (ember) for (let i = 0; i < 3; i++) { let x = Math.floor(r() * 12), y = Math.floor(r() * 12); for (let k = 0; k < 5; k++) { px(g, x, y, k % 2 ? '#ff8a3a' : '#e0562a'); x += r() < 0.5 ? 1 : 0; y += 1; } }
  }
  function cursed(g, r) {
    speckle(g, r, '#2b2338', ['#33293f', '#251e31', '#3a2e47'], 26);
    for (let i = 0; i < 3; i++) px(g, Math.floor(r() * 15), Math.floor(r() * 15), '#9b6cff');
  }
  function stoneFloor(g, r, dark) {
    const b = dark ? '#3c3450' : '#b9b2a6', l = dark ? '#4a4163' : '#c9c3b8', d = dark ? '#2e2840' : '#a39c90';
    px(g, 0, 0, b, TS, TS);
    px(g, 0, 0, l, 8, 1); px(g, 8, 8, l, 8, 1); px(g, 0, 7, d, 16, 1); px(g, 7, 0, d, 1, 8); px(g, 15, 8, d, 1, 8); px(g, 0, 15, d, 16, 1);
    for (let i = 0; i < 6; i++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), d);
  }
  function water(g, r, f) {
    px(g, 0, 0, '#2f6fc4', TS, TS);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const v = Math.sin((x + f * 2) / 2.2 + y / 3) + Math.sin((y - f) / 2.5);
      if (v > 1.3) px(g, x, y, '#6aa7ec'); else if (v < -1.3) px(g, x, y, '#285fae');
    }
  }
  function lava(g, r, f) {
    px(g, 0, 0, '#d9471b', TS, TS);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const v = Math.sin((x + f) / 2.4 + y / 2) + Math.cos((y + f * 1.5) / 3);
      if (v > 1.1) px(g, x, y, '#ffb347'); else if (v > 0.5) px(g, x, y, '#ff7a1a'); else if (v < -1.3) px(g, x, y, '#8f2a10');
    }
  }
  function mountain(g, r) {
    px(g, 0, 0, '#6f6358', TS, TS);
    for (let i = 0; i < 20; i++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? '#625649' : '#7c7064');
    // 岩の でこぼこ
    const peaks = [[4, 3], [11, 5]];
    for (const [cx, cy] of peaks) {
      for (let y = cy; y < 16; y++) { const w = (y - cy) + 1; px(g, cx - w, y, '#887b6d', w, 1); px(g, cx, y, '#5a4f45', w, 1); }
      px(g, cx - 1, cy, '#d8d2c8', 2, 1); px(g, cx - 2, cy + 1, '#b5aca0', 1, 1);
    }
  }
  function tree(g, r, base, pine) {
    base(g, r);
    if (pine) {
      px(g, 7, 12, '#5b3b24', 2, 3);
      for (let i = 0; i < 4; i++) { const w = 3 + i * 2; px(g, 8 - Math.ceil(w / 2), 2 + i * 3, '#24563b', w, 3); px(g, 8 - Math.ceil(w / 2), 2 + i * 3, '#ffffff', Math.ceil(w / 2), 1); }
      return;
    }
    px(g, 6, 11, '#5b3b24', 4, 4); px(g, 6, 11, '#73502f', 1, 4);
    px(g, 3, 13, 'rgba(0,0,0,0.18)', 10, 2);
    const blob = (x, y, w, h, c) => { px(g, x + 1, y, c, w - 2, h); px(g, x, y + 1, c, w, h - 2); };
    blob(1, 1, 14, 11, '#21502c');
    blob(2, 1, 12, 9, '#2f6b39');
    blob(3, 2, 7, 5, '#3f8649');
    px(g, 4, 3, '#5aa45f', 2, 1); px(g, 9, 5, '#5aa45f', 2, 1);
  }
  function cactus(g, r) {
    sand(g, r);
    px(g, 7, 3, '#2f7d43', 3, 11); px(g, 8, 3, '#45a05a', 1, 10);
    px(g, 4, 6, '#2f7d43', 3, 2); px(g, 4, 4, '#2f7d43', 2, 3);
    px(g, 10, 8, '#2f7d43', 3, 2); px(g, 11, 5, '#2f7d43', 2, 4);
    px(g, 5, 13, 'rgba(0,0,0,0.15)', 7, 2);
  }
  function flowers(g, r) {
    grass(g, r);
    const cols = ['#ffffff', '#ffd84d', '#ff8fb1', '#b9a2ff'];
    for (let i = 0; i < 4; i++) { const x = 1 + Math.floor(r() * 13), y = 1 + Math.floor(r() * 13), c = cols[Math.floor(r() * cols.length)]; px(g, x, y, c); px(g, x + 1, y, c); px(g, x, y + 1, c); px(g, x + 1, y + 1, '#f0b429'); }
  }
  function forestFloor(g, r) {
    speckle(g, r, '#3e6b37', ['#365f31', '#47783f', '#2f5229'], 30);
    for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 13), y = Math.floor(r() * 13); px(g, x, y, '#7a8f3a', 2, 1); px(g, x + 1, y + 1, '#5d7a2f'); }
  }

  /* ---------- 建物・室内 ---------- */
  function roof(g, r, c1, c2, c3) {
    px(g, 0, 0, c1, TS, TS);
    for (let y = 0; y < TS; y += 4) { px(g, 0, y + 3, c3, TS, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < TS; x += 8) px(g, x, y, c3, 1, 3); px(g, 0, y, c2, TS, 1); }
  }
  function houseWall(g, r) {
    px(g, 0, 0, '#efe5cf', TS, TS);
    px(g, 0, 0, '#7a5232', TS, 2); px(g, 0, 14, '#7a5232', TS, 2); px(g, 0, 0, '#7a5232', 2, TS); px(g, 14, 0, '#7a5232', 2, TS);
    px(g, 5, 4, '#4a3524', 6, 7); px(g, 6, 5, '#9fd3ee', 4, 5); px(g, 6, 5, '#cfeaf7', 2, 2); px(g, 7, 5, '#4a3524', 1, 5); px(g, 6, 7, '#4a3524', 4, 1);
  }
  function door(g, r, big) {
    px(g, 0, 0, big ? '#cfc8bb' : '#efe5cf', TS, TS);
    px(g, 2, 2, '#3f2a1b', 12, 14); px(g, 3, 3, '#7b4f2c', 10, 13); px(g, 3, 3, '#946338', 10, 2);
    px(g, 8, 3, '#5a3a22', 1, 13); px(g, 10, 9, '#f0c75e', 2, 2);
    if (big) { px(g, 2, 1, '#8c857a', 12, 1); }
  }
  function castleStone(g, r, top) {
    px(g, 0, 0, '#cfc7b9', TS, TS);
    for (let y = 0; y < TS; y += 4) { px(g, 0, y + 3, '#a79f92', TS, 1); for (let x = (y / 4) % 2 ? 2 : 6; x < TS; x += 8) px(g, x, y, '#a79f92', 1, 3); px(g, 0, y, '#ddd6ca', TS, 1); }
    if (top) { px(g, 0, 0, 'rgba(0,0,0,0)', TS, 4); g.clearRect(0, 0, TS, 4); px(g, 0, 0, '#cfc7b9', 4, 4); px(g, 8, 0, '#cfc7b9', 4, 4); px(g, 0, 0, '#e4ddd2', 4, 1); px(g, 8, 0, '#e4ddd2', 4, 1); }
  }
  function darkWall(g, r) {
    px(g, 0, 0, '#3b2f52', TS, TS);
    for (let y = 0; y < TS; y += 4) { px(g, 0, y + 3, '#261d36', TS, 1); for (let x = (y / 4) % 2 ? 3 : 7; x < TS; x += 8) px(g, x, y, '#261d36', 1, 3); px(g, 0, y, '#4b3d66', TS, 1); }
    if (r() < 0.25) px(g, 6, 6, '#a56bff', 2, 2);
  }
  function woodFloor(g, r) {
    px(g, 0, 0, '#b98a56', TS, TS);
    for (let y = 0; y < TS; y += 4) { px(g, 0, y + 3, '#946a3c', TS, 1); px(g, (y * 5) % 16, y, '#946a3c', 1, 3); px(g, 0, y, '#c79a65', TS, 1); }
  }
  function innerWall(g, r, below) {
    if (below) { px(g, 0, 0, '#3a2c26', TS, TS); px(g, 0, 15, '#2a1f1a', TS, 1); return; }
    px(g, 0, 0, '#e7dbc0', TS, TS);
    for (let x = 1; x < TS; x += 4) px(g, x, 0, '#dccfb1', 2, 10);
    px(g, 0, 10, '#8a5d38', TS, 6); px(g, 0, 10, '#a77446', TS, 1); px(g, 0, 15, '#5e3e25', TS, 1);
  }
  function overlayOn(base) { return (g, r) => base(g, r); }

  const FURN = {
    c(g) { px(g, 0, 3, '#6e4627', TS, 13); px(g, 0, 3, '#9a6a3d', TS, 3); px(g, 0, 6, '#5a3a20', TS, 1); },
    B(g) { px(g, 2, 1, '#6b4629', 12, 15); px(g, 3, 2, '#f5f1e8', 10, 4); px(g, 3, 6, '#4f78c4', 10, 9); px(g, 3, 6, '#6d94da', 10, 1); },
    K(g) { px(g, 1, 0, '#5b3a22', 14, 16); for (let y = 1; y < 15; y += 5) { px(g, 2, y, '#3a2416', 12, 4); const cs = ['#c0453a', '#3f7cc4', '#e0b13c', '#4e9a5a', '#8a5cc4']; for (let x = 2; x < 14; x += 2) px(g, x, y, cs[(x + y) % 5], 2, 4); } },
    a(g) { px(g, 1, 4, '#8a5a32', 14, 8); px(g, 1, 4, '#a9733f', 14, 2); px(g, 2, 12, '#5e3c22', 2, 3); px(g, 12, 12, '#5e3c22', 2, 3); px(g, 6, 5, '#f2efe6', 4, 2); },
    p(g) { px(g, 0, 0, '#a8283a', TS, TS); px(g, 1, 0, '#e2b84a', 1, TS); px(g, 14, 0, '#e2b84a', 1, TS); px(g, 3, 0, '#8c1f2f', 10, TS); px(g, 4, 0, '#a8283a', 8, TS); },
    Z(g) { px(g, 3, 0, '#e2b84a', 10, 3); px(g, 2, 2, '#8c6a1f', 12, 13); px(g, 4, 3, '#b3283a', 8, 8); px(g, 4, 11, '#e2b84a', 8, 2); px(g, 7, 0, '#6fd3ff', 2, 2); },
    x(g) { px(g, 1, 3, '#7a2b2b', 14, 10); px(g, 2, 4, '#a7453c', 12, 8); px(g, 6, 6, '#f0d27a', 4, 4); px(g, 7, 9, '#f0d27a', 2, 2); },
    e(g) { px(g, 4, 0, '#d9d3c8', 8, TS); px(g, 4, 0, '#f2eee6', 2, TS); px(g, 3, 0, '#bdb6aa', 10, 2); px(g, 3, 14, '#bdb6aa', 10, 2); },
    P(g) { px(g, 5, 10, '#9a5b34', 6, 5); px(g, 5, 10, '#b7703f', 6, 1); px(g, 3, 2, '#2f7d43', 10, 8); px(g, 5, 1, '#45a05a', 6, 4); px(g, 2, 5, '#3c8f50', 3, 3); },
    z(g) { px(g, 3, 2, '#7a4a26', 10, 13); px(g, 3, 4, '#4a2e18', 10, 1); px(g, 3, 11, '#4a2e18', 10, 1); px(g, 5, 2, '#9a6434', 2, 13); },
  };

  function altar(g, r, base) {
    base(g, r);
    px(g, 2, 3, '#8f8a99', 12, 11); px(g, 3, 4, '#b4afc0', 10, 9); px(g, 5, 6, '#6fd3ff', 6, 5); px(g, 6, 7, '#c9f1ff', 4, 3);
  }
  function seal(g, r, f) {
    road(g, r);
    px(g, 1, 3, '#4a4660', 14, 12); px(g, 2, 2, '#5c5876', 12, 12); px(g, 3, 3, '#6f6a8c', 8, 3);
    const glow = f % 2 ? '#7fe7ff' : '#4cc3ff';
    px(g, 6, 6, glow, 4, 1); px(g, 7, 5, glow, 2, 6); px(g, 5, 9, glow, 6, 1);
  }
  function ruin(g, r) {
    sand(g, r); px(g, 4, 0, '#c9a46a', 8, 15); px(g, 4, 0, '#e0c28c', 2, 15); px(g, 3, 13, '#a9844e', 10, 3); px(g, 3, 0, '#a9844e', 10, 2);
  }
  function bridge(g, r) { water(g, r, 0); px(g, 0, 1, '#8a5a32', TS, 14); for (let x = 0; x < TS; x += 4) px(g, x, 1, '#6a4226', 1, 14); px(g, 0, 1, '#5a3820', TS, 1); px(g, 0, 14, '#5a3820', TS, 1); }

  const BASE_FOR = { h: 'roof', u: 'roof', v: 'roof' };
  const TILE_DRAW = {
    '.': grass, ',': tallGrass, '=': road, 'f': flowers, 'F': forestFloor,
    's': (g, r) => sand(g, r), 'S': (g, r) => sand(g, r, true), 'y': cactus,
    'n': (g, r) => snow(g, r), 'N': (g, r) => snow(g, r, true), 'Y': (g, r) => tree(g, r, (gg, rr) => snow(gg, rr), true),
    'r': (g, r) => ash(g, r), 'R': (g, r) => ash(g, r, true), 'M': mountain,
    'T': (g, r) => tree(g, r, grass), 'k': cursed, 'j': (g, r) => stoneFloor(g, r, true), 'q': darkWall,
    'h': (g, r) => roof(g, r, '#b2483a', '#cf6b52', '#7c2c22'), 'u': (g, r) => roof(g, r, '#3f6aa8', '#5d8ccc', '#27456f'), 'v': (g, r) => roof(g, r, '#3f8a5a', '#5aab74', '#285c3b'),
    'w': houseWall, 'd': (g, r) => door(g, r), 'D': (g, r) => door(g, r, true),
    'o': woodFloor, 'I': ruin, 'b': bridge,
  };

  const cache = new Map();
  function tileCanvas(ch, x, y, frame, ctxInfo) {
    const variant = hash(x, y) % 4;
    const anim = (ch === '~' || ch === 'l' || '1234'.includes(ch)) ? frame % 4 : 0;
    const key = ch + variant + ':' + anim + ':' + (ctxInfo || '');
    let c = cache.get(key);
    if (c) return c;
    const [cc, g] = cv(TS, TS);
    const r = rng(hash(variant, ch.charCodeAt(0), 7));
    if (ch === '~') water(g, r, anim);
    else if (ch === 'l') lava(g, r, anim);
    else if ('1234'.includes(ch)) { if (ctxInfo === 'open') road(g, r); else seal(g, r, anim); }
    else if (ch === 'A') altar(g, r, ctxInfo === 'snow' ? (gg, rr) => snow(gg, rr) : ctxInfo === 'sand' ? (gg, rr) => sand(gg, rr) : ctxInfo === 'ash' ? (gg, rr) => ash(gg, rr) : ctxInfo === 'dark' ? (gg, rr) => stoneFloor(gg, rr, true) : forestFloor);
    else if (ch === 'G') castleStone(g, r, ctxInfo === 'top');
    else if (ch === '#') innerWall(g, r, ctxInfo === 'below');
    else if (FURN[ch]) { if (ch === 'p' || ch === 'x') { woodFloor(g, r); } else if (ch === 'e' || ch === 'Z') stoneFloor(g, r, false); else woodFloor(g, r); FURN[ch](g, r); }
    else if (TILE_DRAW[ch]) TILE_DRAW[ch](g, r);
    else { px(g, 0, 0, '#000', TS, TS); }
    cache.set(key, cc);
    return cc;
  }

  // ミニマップの 色
  const MINI = {
    '.': '#5c9a4b', ',': '#3f7f39', '=': '#c8a46a', 'f': '#6fae5b', 'F': '#355f31', 'T': '#24502c', '~': '#2f6fc4',
    's': '#e3c98e', 'S': '#d1b274', 'y': '#2f7d43', 'n': '#eef3f8', 'N': '#d0dde9', 'Y': '#24563b', 'r': '#5a4945', 'R': '#6e4a3c',
    'l': '#e0562a', 'M': '#3e362f', 'q': '#3b2f52', 'k': '#2b2338', 'j': '#3c3450', 'h': '#b2483a', 'u': '#3f6aa8', 'v': '#3f8a5a',
    'w': '#efe5cf', 'd': '#7b4f2c', 'G': '#cfc7b9', 'D': '#7b4f2c', 'A': '#6fd3ff', 'I': '#c9a46a', 'b': '#8a5a32',
    '1': '#7fe7ff', '2': '#7fe7ff', '3': '#7fe7ff', '4': '#7fe7ff', 'o': '#b98a56', '#': '#3a2c26', 'p': '#a8283a', 'x': '#f0d27a',
  };

  /* ---------- 人の キャラクター（自動で ふちどり） ---------- */
  function outline(c, color) {
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height);
    const out = g.createImageData(c.width, c.height);
    const W = c.width, H = c.height;
    const a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : d.data[(y * W + x) * 4 + 3];
    const [R, G, B] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d.data[i + 3] > 0) { out.data.set(d.data.slice(i, i + 4), i); continue; }
      if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) { out.data[i] = R; out.data[i + 1] = G; out.data[i + 2] = B; out.data[i + 3] = 255; }
    }
    g.putImageData(out, 0, 0);
    return c;
  }

  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, Math.round(r * f))); g = Math.max(0, Math.min(255, Math.round(g * f))); b = Math.max(0, Math.min(255, Math.round(b * f)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  // look: {hair, skin, cloth, cape, pants, acc:[], longHair, robe}
  function drawPerson(look, dir, frame) {
    const [c, g] = cv(16, 18);
    const hair = look.hair || '#2c3e7a', hairD = shade(hair, 0.75), skin = look.skin || '#f5d3b5', skinD = shade(skin, 0.88);
    const cloth = look.cloth || '#3c6fd1', clothD = shade(cloth, 0.75), cape = look.cape || null, pants = look.pants || '#5b4130', boots = '#3d2a1e';
    const oy = 1;
    const step = frame % 2;
    // 足
    if (!look.robe) {
      if (dir === 'left' || dir === 'right') {
        px(g, 6 + (step ? 1 : 0), 13 + oy, pants, 2, 2); px(g, 8 - (step ? 1 : 0), 13 + oy, pants, 2, 2);
        px(g, 6 + (step ? 1 : 0), 15 + oy, boots, 2, 1); px(g, 8 - (step ? 1 : 0), 15 + oy, boots, 2, 1);
      } else {
        px(g, 5, 13 + oy, pants, 2, step ? 1 : 2); px(g, 9, 13 + oy, pants, 2, step ? 2 : 1);
        px(g, 5, (step ? 14 : 15) + oy, boots, 2, 1); px(g, 9, (step ? 15 : 14) + oy, boots, 2, 1);
      }
    } else {
      px(g, 4, 13 + oy, clothD, 8, 2); px(g, 5, 15 + oy, boots, 2, 1); px(g, 9, 15 + oy, boots, 2, 1);
    }
    // マント（うしろ）
    if (cape && dir === 'up') { px(g, 3, 8 + oy, cape, 10, 7); px(g, 3, 8 + oy, shade(cape, 1.15), 10, 1); }
    // からだ
    px(g, 4, 8 + oy, cloth, 8, 5); px(g, 4, 11 + oy, clothD, 8, 2);
    px(g, 4, 11 + oy, look.belt || '#e2b84a', 8, 1);
    if (cape && dir !== 'up') { if (dir !== 'right') px(g, 3, 8 + oy, cape, 1, 6); if (dir !== 'left') px(g, 12, 8 + oy, cape, 1, 6); }
    // うで
    const armY = 8 + oy + (step && (dir === 'down' || dir === 'up') ? 1 : 0);
    if (dir === 'left') { px(g, 6, armY + 1, clothD, 2, 3); px(g, 6, armY + 4, skin, 2, 1); }
    else if (dir === 'right') { px(g, 8, armY + 1, clothD, 2, 3); px(g, 8, armY + 4, skin, 2, 1); }
    else { px(g, 3, armY, clothD, 1, 3); px(g, 12, armY, clothD, 1, 3); px(g, 3, armY + 3, skin, 1, 1); px(g, 12, armY + 3, skin, 1, 1); }
    // あたま
    px(g, 4, 1 + oy, hair, 8, 7); px(g, 3, 2 + oy, hair, 10, 5);
    if (dir === 'down') {
      px(g, 4, 4 + oy, skin, 8, 4); px(g, 5, 3 + oy, skin, 6, 1); px(g, 4, 7 + oy, skinD, 8, 1);
      px(g, 4, 3 + oy, hair, 3, 2); px(g, 9, 3 + oy, hair, 3, 1); px(g, 3, 4 + oy, hair, 1, 3); px(g, 12, 4 + oy, hair, 1, 3);
      px(g, 5, 5 + oy, '#1c1830', 1, 2); px(g, 10, 5 + oy, '#1c1830', 1, 2); px(g, 5, 5 + oy, '#5a7cd8'); px(g, 10, 5 + oy, '#5a7cd8');
      px(g, 4, 7 + oy, '#f2a7a0'); px(g, 11, 7 + oy, '#f2a7a0');
    } else if (dir === 'up') {
      px(g, 4, 1 + oy, hairD, 8, 1); px(g, 5, 6 + oy, hairD, 6, 1);
    } else {
      const R = dir === 'right';
      const fx = R ? 7 : 4;
      px(g, fx, 4 + oy, skin, 5, 4); px(g, R ? 7 : 4, 7 + oy, skinD, 5, 1);
      px(g, R ? 4 : 9, 3 + oy, hair, 3, 4); px(g, fx, 3 + oy, hair, 5, 1);
      px(g, R ? 10 : 5, 5 + oy, '#1c1830', 1, 2); px(g, R ? 10 : 5, 5 + oy, '#5a7cd8');
      px(g, R ? 12 : 3, 5 + oy, skin, 1, 2);
    }
    px(g, 5, 1 + oy, shade(hair, 1.3), 3, 1);
    if (look.longHair && dir !== 'up') { px(g, 3, 4 + oy, hair, 1, 6); px(g, 12, 4 + oy, hair, 1, 6); }
    if (look.longHair && dir === 'up') px(g, 4, 7 + oy, hair, 8, 3);
    // かざり
    (look.acc || []).forEach((a) => {
      if (a === 'crown') { px(g, 4, 0, '#f0c75e', 8, 2); px(g, 4, -1 + 1, '#f0c75e', 1, 1); px(g, 7, 0, '#ff5a6e', 2, 1); px(g, 4, 0, '#f0c75e', 1, 1); px(g, 11, 0, '#f0c75e', 1, 1); }
      if (a === 'beard' && dir !== 'up') { px(g, dir === 'right' ? 8 : 5, 7 + oy, '#f1f1f1', dir === 'down' ? 6 : 4, 3); }
      if (a === 'hat') { px(g, 2, 2 + oy, '#6b4a2a', 12, 2); px(g, 4, 0, '#6b4a2a', 8, 3); px(g, 4, 2, '#c0453a', 8, 1); }
      if (a === 'helm') { px(g, 3, 1 + oy, '#a9b3c1', 10, 3); px(g, 4, 0, '#cfd6e0', 8, 2); px(g, 7, -1 + 1, '#c0453a', 2, 1); }
      if (a === 'band') { px(g, 3, 3 + oy, '#e2b84a', 10, 1); }
    });
    // 足もとの かげは 地図の ほうで かく
    return outline(c, '#1a1426');
  }
  const personCache = new Map();
  function person(look, dir, frame) {
    const key = JSON.stringify(look) + dir + (frame % 2);
    let c = personCache.get(key);
    if (!c) { c = drawPerson(look, dir, frame); personCache.set(key, c); }
    return c;
  }

  /* ---------- モンスター（なめらかな 絵） ---------- */
  function ell(g, x, y, rx, ry, fill, stroke, lw) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw || 3; g.strokeStyle = stroke; g.stroke(); } }
  function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  function rgrad(g, x, y, r, stops) { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  function eyes(g, x, y, s, angry, col) {
    const ex = s * 0.32;
    for (const sx of [-1, 1]) {
      ell(g, x + sx * ex, y, s * 0.15, s * 0.19, '#ffffff', '#1a1426', s * 0.035);
      ell(g, x + sx * ex + s * 0.02, y + s * 0.03, s * 0.08, s * 0.11, col || '#1a1426');
      ell(g, x + sx * ex - s * 0.01, y - s * 0.03, s * 0.03, s * 0.035, '#ffffff');
      if (angry) { g.beginPath(); g.moveTo(x + sx * (ex + s * 0.18), y - s * 0.24); g.lineTo(x + sx * (ex - s * 0.14), y - s * 0.14); g.lineWidth = s * 0.06; g.strokeStyle = '#1a1426'; g.lineCap = 'round'; g.stroke(); }
    }
  }
  function crown(g, x, y, s) {
    g.beginPath(); g.moveTo(x - s * 0.3, y); g.lineTo(x - s * 0.3, y - s * 0.22); g.lineTo(x - s * 0.15, y - s * 0.1); g.lineTo(x, y - s * 0.28); g.lineTo(x + s * 0.15, y - s * 0.1); g.lineTo(x + s * 0.3, y - s * 0.22); g.lineTo(x + s * 0.3, y); g.closePath();
    g.fillStyle = grad(g, 0, y - s * 0.3, 0, y, [[0, '#fff1a8'], [1, '#d99a1e']]); g.fill(); g.lineWidth = s * 0.03; g.strokeStyle = '#6b4510'; g.stroke();
    ell(g, x, y - s * 0.08, s * 0.05, s * 0.05, '#ff4d6d');
  }

  const SHAPES = {
    slime(g, s, t, p) {
      const sq = 1 + Math.sin(t * 4) * 0.05;
      ell(g, 0, s * 0.42, s * 0.5, s * 0.08, 'rgba(0,0,0,0.25)');
      g.save(); g.scale(1 / sq, sq);
      g.beginPath(); g.moveTo(-s * 0.48, s * 0.4); g.bezierCurveTo(-s * 0.55, -s * 0.05, -s * 0.2, -s * 0.5, 0, -s * 0.55); g.bezierCurveTo(s * 0.2, -s * 0.5, s * 0.55, -s * 0.05, s * 0.48, s * 0.4); g.closePath();
      g.fillStyle = rgrad(g, 0, 0, s * 0.6, [[0, p.c2], [1, p.c1]]); g.fill(); g.lineWidth = s * 0.04; g.strokeStyle = p.ol || '#1a1426'; g.stroke();
      ell(g, -s * 0.2, -s * 0.25, s * 0.1, s * 0.06, 'rgba(255,255,255,0.65)');
      eyes(g, 0, s * 0.02, s, p.angry, p.eye);
      g.beginPath(); g.arc(0, s * 0.18, s * 0.08, 0.1 * Math.PI, 0.9 * Math.PI); g.lineWidth = s * 0.035; g.strokeStyle = '#1a1426'; g.stroke();
      g.restore();
      if (p.crown) crown(g, 0, -s * 0.48, s);
    },
    bat(g, s, t, p) {
      const f = Math.sin(t * 10) * 0.35;
      ell(g, 0, s * 0.5, s * 0.3, s * 0.05, 'rgba(0,0,0,0.2)');
      for (const sx of [-1, 1]) {
        g.save(); g.scale(sx, 1); g.rotate(f);
        g.beginPath(); g.moveTo(s * 0.15, -s * 0.05); g.quadraticCurveTo(s * 0.5, -s * 0.5, s * 0.75, -s * 0.2); g.quadraticCurveTo(s * 0.6, -s * 0.1, s * 0.62, s * 0.08); g.quadraticCurveTo(s * 0.45, -s * 0.02, s * 0.42, s * 0.15); g.quadraticCurveTo(s * 0.3, s * 0.05, s * 0.15, s * 0.15); g.closePath();
        g.fillStyle = grad(g, 0, -s * 0.5, 0, s * 0.2, [[0, p.c3 || p.c2], [1, p.c1]]); g.fill(); g.lineWidth = s * 0.03; g.strokeStyle = '#1a1426'; g.stroke(); g.restore();
      }
      ell(g, 0, 0, s * 0.25, s * 0.25, rgrad(g, 0, 0, s * 0.3, [[0, p.c2], [1, p.c1]]), '#1a1426', s * 0.035);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * s * 0.08, -s * 0.2); g.lineTo(sx * s * 0.2, -s * 0.38); g.lineTo(sx * s * 0.22, -s * 0.15); g.fillStyle = p.c1; g.fill(); g.stroke(); }
      g.save(); g.translate(0, -s * 0.02); eyes(g, 0, 0, s * 0.55, p.angry, p.eye || '#c0182e'); g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-s * 0.06, s * 0.1); g.lineTo(-s * 0.03, s * 0.17); g.lineTo(0, s * 0.1); g.moveTo(s * 0.06, s * 0.1); g.lineTo(s * 0.03, s * 0.17); g.lineTo(0, s * 0.1); g.fill();
      if (p.crown) crown(g, 0, -s * 0.3, s * 0.7);
    },
    mushroom(g, s, t, p) {
      const b = Math.sin(t * 3) * s * 0.02;
      ell(g, 0, s * 0.46, s * 0.4, s * 0.07, 'rgba(0,0,0,0.25)');
      g.beginPath(); g.moveTo(-s * 0.25, s * 0.45); g.quadraticCurveTo(-s * 0.3, 0, -s * 0.2, -s * 0.05); g.lineTo(s * 0.2, -s * 0.05); g.quadraticCurveTo(s * 0.3, 0, s * 0.25, s * 0.45); g.closePath();
      g.fillStyle = grad(g, 0, 0, 0, s * 0.45, [[0, '#fff6e6'], [1, '#e7cfaa']]); g.fill(); g.lineWidth = s * 0.035; g.strokeStyle = '#1a1426'; g.stroke();
      eyes(g, 0, s * 0.15, s * 0.65, p.angry, p.eye);
      g.save(); g.translate(0, b);
      g.beginPath(); g.moveTo(-s * 0.55, -s * 0.02); g.bezierCurveTo(-s * 0.55, -s * 0.6, s * 0.55, -s * 0.6, s * 0.55, -s * 0.02); g.quadraticCurveTo(0, s * 0.08, -s * 0.55, -s * 0.02);
      g.fillStyle = rgrad(g, 0, -s * 0.25, s * 0.6, [[0, p.c2], [1, p.c1]]); g.fill(); g.stroke();
      [[-0.28, -0.25, 0.09], [0.05, -0.38, 0.08], [0.3, -0.18, 0.07], [-0.05, -0.12, 0.05]].forEach(([x, y, r]) => ell(g, s * x, s * y, s * r, s * r * 0.85, p.c3 || '#fff7f0'));
      if (p.crown) crown(g, 0, -s * 0.45, s * 0.9);
      g.restore();
    },
    ghost(g, s, t, p) {
      const fl = Math.sin(t * 3) * s * 0.05;
      ell(g, 0, s * 0.5, s * 0.3, s * 0.05, 'rgba(0,0,0,0.18)');
      g.save(); g.translate(0, fl);
      g.beginPath(); g.moveTo(-s * 0.4, s * 0.35); g.bezierCurveTo(-s * 0.5, -s * 0.2, -s * 0.3, -s * 0.55, 0, -s * 0.55); g.bezierCurveTo(s * 0.3, -s * 0.55, s * 0.5, -s * 0.2, s * 0.4, s * 0.35);
      for (let i = 0; i < 4; i++) { const x0 = s * 0.4 - i * s * 0.2; g.quadraticCurveTo(x0 - s * 0.05, s * (0.48 + Math.sin(t * 5 + i) * 0.04), x0 - s * 0.1, s * 0.35); g.quadraticCurveTo(x0 - s * 0.15, s * 0.25, x0 - s * 0.2, s * 0.35); }
      g.closePath();
      g.globalAlpha = p.alpha || 0.95;
      g.fillStyle = rgrad(g, 0, -s * 0.1, s * 0.6, [[0, p.c2], [1, p.c1]]); g.fill(); g.lineWidth = s * 0.035; g.strokeStyle = p.ol || '#1a1426'; g.stroke();
      g.globalAlpha = 1;
      if (p.bandage) { g.strokeStyle = 'rgba(120,90,60,0.6)'; g.lineWidth = s * 0.02; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-s * 0.4, -s * 0.3 + i * s * 0.13); g.lineTo(s * 0.4, -s * 0.24 + i * s * 0.13); g.stroke(); } }
      if (p.flame) { for (let i = 0; i < 3; i++) { g.beginPath(); const fx = (i - 1) * s * 0.2; g.moveTo(fx - s * 0.08, -s * 0.45); g.quadraticCurveTo(fx, -s * (0.85 + Math.sin(t * 8 + i) * 0.08), fx + s * 0.08, -s * 0.45); g.fillStyle = i === 1 ? '#ffe17a' : '#ff8a3a'; g.fill(); } }
      eyes(g, 0, -s * 0.12, s * 0.9, p.angry, p.eye);
      g.beginPath(); g.ellipse(0, s * 0.1, s * 0.08, s * 0.06, 0, 0, Math.PI * 2); g.fillStyle = '#1a1426'; g.fill();
      if (p.crown) crown(g, 0, -s * 0.5, s);
      g.restore();
    },
    golem(g, s, t, p) {
      const b = Math.sin(t * 2) * s * 0.015;
      ell(g, 0, s * 0.52, s * 0.5, s * 0.07, 'rgba(0,0,0,0.3)');
      const block = (x, y, w, h, c) => { g.beginPath(); g.roundRect(x, y, w, h, s * 0.06); g.fillStyle = c; g.fill(); g.lineWidth = s * 0.035; g.strokeStyle = '#1a1426'; g.stroke(); };
      block(-s * 0.4, s * 0.2, s * 0.25, s * 0.3, p.c1); block(s * 0.15, s * 0.2, s * 0.25, s * 0.3, p.c1);
      g.save(); g.translate(0, b);
      block(-s * 0.62, -s * 0.2 + b, s * 0.22, s * 0.45, p.c1); block(s * 0.4, -s * 0.2 - b, s * 0.22, s * 0.45, p.c1);
      g.beginPath(); g.roundRect(-s * 0.42, -s * 0.3, s * 0.84, s * 0.6, s * 0.1); g.fillStyle = grad(g, 0, -s * 0.3, 0, s * 0.3, [[0, p.c2], [1, p.c1]]); g.fill(); g.lineWidth = s * 0.04; g.strokeStyle = '#1a1426'; g.stroke();
      block(-s * 0.25, -s * 0.6, s * 0.5, s * 0.34, p.c2);
      g.fillStyle = p.c3 || '#6fd3ff'; g.fillRect(-s * 0.16, -s * 0.48, s * 0.1, s * 0.06); g.fillRect(s * 0.06, -s * 0.48, s * 0.1, s * 0.06);
      g.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; ell(g, 0, 0, s * 0.1, s * 0.1, p.c3 || '#6fd3ff'); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(-s * 0.3, -s * 0.15); g.lineTo(-s * 0.15, -s * 0.05); g.lineTo(-s * 0.2, s * 0.1); g.stroke();
      if (p.crown) crown(g, 0, -s * 0.6, s);
      g.restore();
    },
    dragon(g, s, t, p) {
      const w = Math.sin(t * 5) * 0.2;
      ell(g, 0, s * 0.52, s * 0.5, s * 0.07, 'rgba(0,0,0,0.3)');
      for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1); g.translate(s * 0.2, -s * 0.1); g.rotate(-0.3 + w);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 0.55, -s * 0.45); g.lineTo(s * 0.5, -s * 0.05); g.lineTo(s * 0.42, s * 0.05); g.lineTo(s * 0.3, s * 0.02); g.lineTo(s * 0.2, s * 0.12); g.closePath();
        g.fillStyle = p.c3 || p.c2; g.fill(); g.lineWidth = s * 0.03; g.strokeStyle = '#1a1426'; g.stroke(); g.restore(); }
      g.beginPath(); g.moveTo(s * 0.3, s * 0.35); g.quadraticCurveTo(s * 0.7, s * 0.4, s * 0.6, s * 0.05); g.lineWidth = s * 0.09; g.strokeStyle = p.c1; g.lineCap = 'round'; g.stroke();
      ell(g, 0, s * 0.15, s * 0.34, s * 0.34, grad(g, 0, -s * 0.2, 0, s * 0.5, [[0, p.c2], [1, p.c1]]), '#1a1426', s * 0.04);
      ell(g, 0, s * 0.22, s * 0.2, s * 0.22, '#f6e2b3', '#1a1426', s * 0.025);
      ell(g, 0, -s * 0.28, s * 0.28, s * 0.24, rgrad(g, 0, -s * 0.28, s * 0.3, [[0, p.c2], [1, p.c1]]), '#1a1426', s * 0.04);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * s * 0.12, -s * 0.46); g.quadraticCurveTo(sx * s * 0.25, -s * 0.7, sx * s * 0.3, -s * 0.62); g.lineTo(sx * s * 0.2, -s * 0.44); g.fillStyle = '#f6e2b3'; g.fill(); g.lineWidth = s * 0.025; g.strokeStyle = '#1a1426'; g.stroke(); }
      eyes(g, 0, -s * 0.3, s * 0.6, true, p.eye || '#e8a10f');
      ell(g, -s * 0.06, -s * 0.16, s * 0.02, s * 0.015, '#1a1426'); ell(g, s * 0.06, -s * 0.16, s * 0.02, s * 0.015, '#1a1426');
      if (p.crown) crown(g, 0, -s * 0.5, s * 0.9);
    },
    knight(g, s, t, p) {
      const b = Math.sin(t * 2.5) * s * 0.02;
      ell(g, 0, s * 0.52, s * 0.4, s * 0.06, 'rgba(0,0,0,0.3)');
      g.save(); g.translate(0, b);
      g.beginPath(); g.moveTo(-s * 0.35, s * 0.5); g.lineTo(-s * 0.3, -s * 0.1); g.lineTo(s * 0.3, -s * 0.1); g.lineTo(s * 0.35, s * 0.5); g.closePath(); g.fillStyle = p.c3 || '#5a1e3a'; g.fill(); g.lineWidth = s * 0.03; g.strokeStyle = '#1a1426'; g.stroke();
      g.beginPath(); g.roundRect(-s * 0.3, -s * 0.15, s * 0.6, s * 0.45, s * 0.08); g.fillStyle = grad(g, 0, -s * 0.15, 0, s * 0.3, [[0, p.c2], [1, p.c1]]); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, -s * 0.62); g.bezierCurveTo(s * 0.3, -s * 0.62, s * 0.28, -s * 0.2, s * 0.22, -s * 0.15); g.lineTo(-s * 0.22, -s * 0.15); g.bezierCurveTo(-s * 0.28, -s * 0.2, -s * 0.3, -s * 0.62, 0, -s * 0.62);
      g.fillStyle = grad(g, 0, -s * 0.6, 0, -s * 0.15, [[0, p.c2], [1, p.c1]]); g.fill(); g.stroke();
      g.fillStyle = '#0b0912'; g.fillRect(-s * 0.18, -s * 0.42, s * 0.36, s * 0.07);
      g.globalAlpha = 0.7 + Math.sin(t * 6) * 0.3; g.fillStyle = p.eye || '#ff4d6d'; g.fillRect(-s * 0.12, -s * 0.41, s * 0.06, s * 0.05); g.fillRect(s * 0.06, -s * 0.41, s * 0.06, s * 0.05); g.globalAlpha = 1;
      g.beginPath(); g.moveTo(0, -s * 0.62); g.quadraticCurveTo(s * 0.25, -s * 0.85, s * 0.35, -s * 0.7); g.lineWidth = s * 0.06; g.strokeStyle = p.c3 || '#c0182e'; g.stroke();
      g.save(); g.translate(s * 0.4, -s * 0.1); g.rotate(0.3 + Math.sin(t * 2) * 0.05);
      g.fillStyle = '#d7dde6'; g.fillRect(-s * 0.03, -s * 0.5, s * 0.06, s * 0.55); g.lineWidth = s * 0.02; g.strokeStyle = '#1a1426'; g.strokeRect(-s * 0.03, -s * 0.5, s * 0.06, s * 0.55);
      g.fillStyle = '#e2b84a'; g.fillRect(-s * 0.1, s * 0.03, s * 0.2, s * 0.04); g.restore();
      if (p.crown) crown(g, 0, -s * 0.62, s);
      g.restore();
    },
    demon(g, s, t, p) {
      const fl = Math.sin(t * 2) * s * 0.03;
      g.save(); g.globalAlpha = 0.35 + Math.sin(t * 3) * 0.1; ell(g, 0, 0, s * 0.75, s * 0.7, rgrad(g, 0, 0, s * 0.75, [[0, '#b46bff'], [1, 'rgba(80,0,120,0)']])); g.restore();
      g.save(); g.translate(0, fl);
      g.beginPath(); g.moveTo(-s * 0.5, s * 0.55); g.quadraticCurveTo(-s * 0.45, -s * 0.1, -s * 0.2, -s * 0.2); g.lineTo(s * 0.2, -s * 0.2); g.quadraticCurveTo(s * 0.45, -s * 0.1, s * 0.5, s * 0.55); g.closePath();
      g.fillStyle = grad(g, 0, -s * 0.2, 0, s * 0.55, [[0, '#3a1f5c'], [1, '#120a1e']]); g.fill(); g.lineWidth = s * 0.035; g.strokeStyle = '#05030a'; g.stroke();
      g.strokeStyle = '#e2b84a'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(-s * 0.2, -s * 0.18); g.lineTo(0, s * 0.3); g.lineTo(s * 0.2, -s * 0.18); g.stroke();
      ell(g, 0, s * 0.1, s * 0.12, s * 0.12, null, '#6fd3ff', s * 0.04);
      ell(g, 0, -s * 0.38, s * 0.24, s * 0.26, grad(g, 0, -s * 0.6, 0, -s * 0.1, [[0, '#7d5aa8'], [1, '#4a2f6e']]), '#05030a', s * 0.035);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * s * 0.14, -s * 0.56); g.quadraticCurveTo(sx * s * 0.4, -s * 0.75, sx * s * 0.35, -s * 0.95); g.quadraticCurveTo(sx * s * 0.3, -s * 0.7, sx * s * 0.05, -s * 0.6); g.fillStyle = '#e8e2d4'; g.fill(); g.lineWidth = s * 0.025; g.strokeStyle = '#05030a'; g.stroke(); }
      g.globalAlpha = 0.8 + Math.sin(t * 7) * 0.2;
      ell(g, -s * 0.09, -s * 0.4, s * 0.05, s * 0.03, '#ffdf5a'); ell(g, s * 0.09, -s * 0.4, s * 0.05, s * 0.03, '#ffdf5a');
      g.globalAlpha = 1;
      for (const sx of [-1, 1]) { ell(g, sx * s * 0.55, -s * 0.05 + Math.sin(t * 3 + sx) * s * 0.05, s * 0.08, s * 0.08, rgrad(g, 0, 0, s * 0.1, [[0, '#d8b4ff'], [1, '#7a3ccf']])); }
      g.restore();
    },
  };

  function drawMonster(g, spec, cx, cy, size, t, opts = {}) {
    g.save(); g.translate(cx, cy);
    if (opts.flash) g.filter = 'brightness(2.2)';
    if (opts.alpha !== undefined) g.globalAlpha = opts.alpha;
    (SHAPES[spec.shape] || SHAPES.slime)(g, size, t, spec);
    g.restore();
  }
  function monsterIcon(spec, px) {
    const [c, g] = cv(px, px); g.imageSmoothingEnabled = true;
    drawMonster(g, spec, px / 2, px * 0.55, px * 0.42, 0.5);
    return c;
  }

  /* ---------- もんだいの 図 ---------- */
  function drawFigure(canvas, fig) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const ink = '#f3e7c6', accent = '#ffcf5a', soft = 'rgba(255,207,90,0.15)';
    g.font = `bold ${Math.round(H * 0.1)}px "Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = W / 2, cy = H / 2;
    if (fig.kind === 'clock') {
      const r = Math.min(W, H) * 0.42;
      ell(g, cx, cy, r, r, '#fbf6e9', '#e2b84a', r * 0.08);
      g.fillStyle = '#2a2238'; g.font = `bold ${Math.round(r * 0.22)}px sans-serif`;
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(String(i), cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75); }
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; const r1 = i % 5 ? r * 0.9 : r * 0.86; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); g.lineWidth = i % 5 ? 1 : 2.5; g.strokeStyle = '#6b6077'; g.stroke(); }
      const ha = ((fig.h % 12) + fig.m / 60) / 12 * Math.PI * 2 - Math.PI / 2, ma = fig.m / 60 * Math.PI * 2 - Math.PI / 2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5); g.lineWidth = r * 0.09; g.strokeStyle = '#2a2238'; g.stroke();
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ma) * r * 0.78, cy + Math.sin(ma) * r * 0.78); g.lineWidth = r * 0.05; g.strokeStyle = '#c0453a'; g.stroke();
      ell(g, cx, cy, r * 0.06, r * 0.06, '#2a2238');
      return;
    }
    g.strokeStyle = ink; g.lineWidth = 3; g.fillStyle = soft;
    const lab = (t, x, y) => { g.fillStyle = accent; g.fillText(t, x, y); };
    if (fig.kind === 'rect') {
      const sc = Math.min((W * 0.7) / fig.w, (H * 0.62) / fig.h);
      const w = fig.w * sc, h = fig.h * sc, x = cx - w / 2, y = cy - h / 2;
      g.fillStyle = soft; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
      if (fig.label) { lab(`${fig.w}cm`, cx, y + h + H * 0.08); lab(`${fig.h}cm`, x - W * 0.08, cy); }
    } else if (fig.kind === 'tri' || fig.kind === 'rtri') {
      const b = fig.b || 6, h = fig.h || 4; const sc = Math.min((W * 0.7) / b, (H * 0.62) / h);
      const w = b * sc, hh = h * sc, x = cx - w / 2, y = cy + hh / 2;
      const apx = fig.kind === 'rtri' ? x : x + w * 0.35;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(apx, y - hh); g.closePath(); g.fillStyle = soft; g.fill(); g.stroke();
      if (fig.label) { g.setLineDash([6, 6]); g.beginPath(); g.moveTo(apx, y - hh); g.lineTo(apx, y); g.strokeStyle = accent; g.stroke(); g.setLineDash([]); lab(`${fig.b}cm`, cx, y + H * 0.08); lab(`${fig.h}cm`, apx + W * 0.08, y - hh / 2); }
      if (fig.kind === 'rtri') { g.strokeRect(x, y - 14, 14, 14); }
    } else if (fig.kind === 'para' || fig.kind === 'trap') {
      const b = fig.b, h = fig.h, a = fig.a; const sc = Math.min((W * 0.7) / (b + (fig.kind === 'para' ? b * 0.3 : 0)), (H * 0.6) / h);
      const w = b * sc, hh = h * sc, x = cx - w / 2 - (fig.kind === 'para' ? w * 0.15 : 0), y = cy + hh / 2;
      g.beginPath();
      if (fig.kind === 'para') { const off = w * 0.3; g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + off, y - hh); g.lineTo(x + off, y - hh); }
      else { const top = a * sc, off = (w - top) / 2; g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + off + top, y - hh); g.lineTo(x + off, y - hh); if (fig.label) lab(`${a}cm`, x + off + top / 2, y - hh - H * 0.07); }
      g.closePath(); g.fillStyle = soft; g.fill(); g.strokeStyle = ink; g.stroke();
      if (fig.label) { lab(`${b}cm`, x + w / 2, y + H * 0.08); g.setLineDash([6, 6]); const hx = x + w * 0.6; g.beginPath(); g.moveTo(hx, y); g.lineTo(hx, y - hh); g.strokeStyle = accent; g.stroke(); g.setLineDash([]); lab(`${h}cm`, hx + W * 0.08, y - hh / 2); }
    } else if (fig.kind === 'circle') {
      const r = Math.min(W, H) * 0.36;
      ell(g, cx, cy, r, r, soft, ink, 3); ell(g, cx, cy, 3, 3, accent);
      g.strokeStyle = accent; g.beginPath();
      if (fig.show === 'd') { g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.stroke(); lab(`直径 ${fig.r * 2}cm`, cx, cy - H * 0.07); }
      else { g.moveTo(cx, cy); g.lineTo(cx + r, cy); g.stroke(); lab(`${fig.r}cm`, cx + r / 2, cy - H * 0.07); }
    } else if (fig.kind === 'box') {
      const s = Math.min(W, H) * 0.08; const a = fig.a * s * 0.6, b = fig.b * s, c = fig.c * s * 0.8;
      const sc = Math.min(1, (W * 0.75) / (b + a), (H * 0.7) / (c + a * 0.6));
      const B = b * sc, C = c * sc, A = a * sc; const x = cx - (B + A * 0.8) / 2, y = cy + (C - A * 0.6) / 2;
      g.fillStyle = soft; g.strokeStyle = ink;
      g.beginPath(); g.rect(x, y - C, B, C); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x, y - C); g.lineTo(x + A * 0.8, y - C - A * 0.6); g.lineTo(x + B + A * 0.8, y - C - A * 0.6); g.lineTo(x + B, y - C); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x + B, y); g.lineTo(x + B + A * 0.8, y - A * 0.6); g.lineTo(x + B + A * 0.8, y - C - A * 0.6); g.lineTo(x + B, y - C); g.closePath(); g.fill(); g.stroke();
      lab(`${fig.b}cm`, x + B / 2, y + H * 0.08); lab(`${fig.c}cm`, x - W * 0.07, y - C / 2); lab(`${fig.a}cm`, x + B + A * 0.4 + W * 0.07, y - A * 0.3);
    } else if (fig.kind === 'angle') {
      const r = Math.min(W, H) * 0.4; const y = cy + r * 0.3;
      g.beginPath(); g.moveTo(cx - r, y); g.lineTo(cx + r, y); g.stroke();
      const a = Math.PI - fig.deg / 180 * Math.PI;
      g.beginPath(); g.moveTo(cx, y); g.lineTo(cx + Math.cos(a) * r, y - Math.sin(a) * r); g.stroke();
      g.strokeStyle = accent; g.beginPath(); g.arc(cx, y, r * 0.25, Math.PI, Math.PI + fig.deg / 180 * Math.PI); g.stroke();
      lab(`${fig.deg}°`, cx - r * 0.45, y - r * 0.15); lab('□', cx + r * 0.35, y - r * 0.2);
    }
  }

  window.Art = { TS, tileCanvas, MINI, person, drawMonster, monsterIcon, drawFigure, shade, cv, hash };
})();
