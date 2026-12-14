/* =========================================================
   ナンバリア冒険記 ― ゲームの しくみ
   ========================================================= */
(function () {
  'use strict';
  const { MAPS, WARPS, LOOK, MONSTERS, BOSSES, ITEMS, WEAPONS, ARMORS, CAPES, ENTITIES, regionAt, WALK, ENC } = window.World;
  const MD = window.MathData;
  const TS = Art.TS, VW = 19, VH = 15;
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // [[3/4]] → きれいな 分数、□ → 四角
  function rich(s) {
    return esc(s)
      .replace(/\[\[(\d+) (\d+)\/(\d+)\]\]/g, '<span class="mixed">$1<span class="frac"><span class="n">$2</span><span class="d">$3</span></span></span>')
      .replace(/\[\[(\d+)\/(\d+)\]\]/g, '<span class="frac"><span class="n">$1</span><span class="d">$2</span></span>')
      .replace(/□/g, '<span class="box"></span>');
  }
  const plain = (s) => String(s).replace(/\[\[(\d+) (\d+)\/(\d+)\]\]/g, '$1と$3ぶんの$2').replace(/\[\[(\d+)\/(\d+)\]\]/g, '$2ぶんの$1');

  /* ---------------- ほぞん ---------------- */
  const SKEY = 'numbaria_slot_', CKEY = 'numbaria_settings';
  const DEF_SET = { bgm: true, vol: 0.5, se: true, speed: 2, touch: 'auto', eyeBreak: true, enc: 1 };
  let SET = Object.assign({}, DEF_SET);
  try { SET = Object.assign({}, DEF_SET, JSON.parse(localStorage.getItem(CKEY) || '{}')); } catch (e) { /* なし */ }
  const saveSettings = () => { try { localStorage.setItem(CKEY, JSON.stringify(SET)); } catch (e) { /* なし */ } };
  function loadSlot(i) { try { const s = JSON.parse(localStorage.getItem(SKEY + i) || 'null'); return s && s.v ? s : null; } catch (e) { return null; } }
  function writeSlot(i, d) { try { localStorage.setItem(SKEY + i, JSON.stringify(d)); return true; } catch (e) { return false; } }

  function newSave(name, grade) {
    return {
      v: 1, name, grade, units: null, level: 1, exp: 0, hp: 24, mp: 5, gold: 30, medals: 0,
      items: { herb: 2 }, weapon: 'w0', armor: 'a0', weapons: ['w0'], armors: ['a0'], cape: 'red', capes: ['red'],
      map: 'home', x: 7, y: 2, dir: 'down', crystals: 0, intro: false, metKing: false, kingSeen: 0,
      chests: {}, bossBeat: {}, stats: {}, days: {}, weak: [], certs: [], playSec: 0, solved: 0, correct: 0,
      battles: 0, perfect: 0, created: Date.now(), updated: Date.now(), cleared: false,
    };
  }

  /* ---------------- じょうたい ---------------- */
  const S = {
    slot: -1, save: null, mode: 'title', map: 'home', tiles: null, W: 0, H: 0, ents: [],
    p: { x: 0, y: 0, fx: 0, fy: 0, dir: 'down', moving: false, sx: 0, sy: 0, t: 0, frame: 0 },
    keys: {}, padDir: null, path: [], pathTarget: null, safe: 6, t: 0, region: null, miniBase: null,
    session: null, battle: null, busy: false,
  };
  const SV = () => S.save;
  const maxHp = (L = SV().level) => 24 + 6 * (L - 1);
  const maxMp = (L = SV().level) => 4 + L;
  const weapon = () => WEAPONS.find((w) => w.id === SV().weapon) || WEAPONS[0];
  const armor = () => ARMORS.find((a) => a.id === SV().armor) || ARMORS[0];
  const atk = () => 5 + 2 * (SV().level - 1) + weapon().atk;
  const def = () => armor().def;
  const needExp = (L = SV().level) => 12 + 10 * (L - 1);
  const heroLook = () => Object.assign({}, LOOK.hero, { cape: (CAPES.find((c) => c.id === SV().cape) || CAPES[0]).color });

  function persist() {
    if (S.slot < 0 || !S.save) return;
    const s = S.save;
    s.map = S.map; s.x = S.p.x; s.y = S.p.y; s.dir = S.p.dir; s.updated = Date.now();
    if (!writeSlot(S.slot, s)) toast('セーブできませんでした（ようりょうが いっぱい）');
  }

  /* ---------------- 画面の 大きさ ---------------- */
  const stage = $('stage');
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener('resize', fit); fit();
  function applyTouch() {
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    const on = SET.touch === 'on' || (SET.touch === 'auto' && isTouch);
    document.body.classList.toggle('touch', on);
  }
  applyTouch();

  const cvs = $('game'), ctx = cvs.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const mini = $('mini'), mctx = mini.getContext('2d'); mctx.imageSmoothingEnabled = false;

  /* ---------------- 小さな 絵 ---------------- */
  function smallArt() {
    const mk = (fn) => { const [c, g] = Art.cv(16, 16); fn(g); return c; };
    const p = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    return {
      sign: mk((g) => { p(g, 7, 8, '#5b3b24', 2, 7); p(g, 2, 2, '#3f2a1b', 12, 8); p(g, 3, 3, '#a9733f', 10, 6); p(g, 4, 4, '#7a5232', 7, 1); p(g, 4, 6, '#7a5232', 6, 1); }),
      chest: mk((g) => { p(g, 2, 5, '#3f2a1b', 12, 10); p(g, 3, 6, '#9a5b2a', 10, 8); p(g, 3, 6, '#b8703a', 10, 2); p(g, 2, 9, '#e2b84a', 12, 1); p(g, 7, 8, '#f3d98b', 2, 3); }),
      chestOpen: mk((g) => { p(g, 2, 7, '#3f2a1b', 12, 8); p(g, 3, 8, '#9a5b2a', 10, 6); p(g, 3, 3, '#3f2a1b', 10, 4); p(g, 4, 4, '#6a3a1a', 8, 2); p(g, 2, 9, '#e2b84a', 12, 1); }),
      fountain: [0, 1, 2, 3].map((f) => mk((g) => { p(g, 1, 7, '#8f8a99', 14, 8); p(g, 2, 8, '#b4afc0', 12, 6); p(g, 3, 9, '#4f9be8', 10, 4); p(g, 6, 2, '#b4afc0', 4, 7); p(g, 7, 1 + (f % 2), '#cfeeff', 2, 3); p(g, 4 + f, 10, '#cfeeff', 2, 1); p(g, 10 - f, 11, '#cfeeff', 2, 1); })),
      crystal: [0, 1, 2, 3].map((f) => mk((g) => { p(g, 5, 13, 'rgba(0,0,0,0.25)', 6, 2); p(g, 6, 3 + (f > 1 ? 1 : 0), '#2a6fb8', 4, 9); p(g, 7, 2 + (f > 1 ? 1 : 0), '#6fd3ff', 2, 10); p(g, 7, 3 + (f > 1 ? 1 : 0), '#e9fbff', 1, 4); })),
    };
  }
  const ART = smallArt();
  const bossIcons = {};
  Object.keys(BOSSES).forEach((k) => { bossIcons[k] = Art.monsterIcon(BOSSES[k], 64); });

  /* ---------------- 地図 ---------------- */
  function loadMap(name, x, y, dir) {
    S.map = name;
    const m = MAPS[name];
    S.tiles = m.tiles.map((r) => r.split(''));
    S.H = S.tiles.length; S.W = S.tiles[0].length;
    S.ents = (ENTITIES[name] || []).map((e) => Object.assign({ ox: e.x, oy: e.y, wt: Math.random() * 3 }, e));
    // 人が 木の 上に たたないように
    S.ents.forEach((e) => { const c = S.tiles[e.y][e.x]; if (!WALK.has(c)) S.tiles[e.y][e.x] = c === 'T' ? 'F' : c === 'Y' ? 'n' : '.'; });
    Object.assign(S.p, { x, y, fx: x, fy: y, dir: dir || S.p.dir, moving: false });
    S.path = []; S.pathTarget = null;
    S.region = null;
    buildMini();
    updateRegion(true);
  }
  function tileAt(x, y) { if (x < 0 || y < 0 || x >= S.W || y >= S.H) return 'M'; return S.tiles[y][x]; }
  function entAt(x, y) { return S.ents.find((e) => e.x === x && e.y === y); }
  function sealOpen(c) { return '1234'.includes(c) && SV().crystals >= Number(c); }
  function walkable(x, y) {
    const c = tileAt(x, y);
    if (!(WALK.has(c) || sealOpen(c))) return false;
    if (entAt(x, y)) return false;
    return true;
  }

  function buildMini() {
    const [c, g] = Art.cv(S.W * 3, S.H * 3);
    for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
      let ch = S.tiles[y][x]; if (sealOpen(ch)) ch = '=';
      g.fillStyle = Art.MINI[ch] || '#000'; g.fillRect(x * 3, y * 3, 3, 3);
    }
    S.miniBase = c;
  }
  function drawMini() {
    mctx.fillStyle = '#0a0f26'; mctx.fillRect(0, 0, 144, 120);
    if (!S.miniBase) return;
    const w = S.miniBase.width, h = S.miniBase.height;
    const sc = Math.min(144 / w, 120 / h, S.map === 'world' ? 1 : 3);
    const ox = (144 - w * sc) / 2, oy = (120 - h * sc) / 2;
    mctx.drawImage(S.miniBase, ox, oy, w * sc, h * sc);
    const u = 3 * sc;
    if (S.map === 'world') {
      S.ents.forEach((e) => {
        if (e.type === 'boss' && !SV().bossBeat[e.boss] && SV().crystals >= e.crystal - 1) { mctx.fillStyle = (Math.floor(S.t * 3) % 2) ? '#ff4d6d' : '#ffd166'; mctx.fillRect(ox + e.x * u - 1, oy + e.y * u - 1, u + 2, u + 2); }
      });
    }
    mctx.fillStyle = (Math.floor(S.t * 4) % 2) ? '#ffffff' : '#ffd166';
    mctx.fillRect(ox + S.p.fx * u - 1, oy + S.p.fy * u - 1, u + 2, u + 2);
  }

  function updateRegion(force) {
    const r = regionAt(S.map, S.p.x, S.p.y);
    if (!force && S.region && S.region.name === r.name) return;
    const changed = S.region && S.region.name !== r.name;
    S.region = r;
    $('areaName').textContent = r.name;
    if (S.mode !== 'battle') Sound.music(r.music);
    if (changed || force) showBanner(r.name);
  }
  let bannerT = null;
  function showBanner(t) { const b = $('areaBanner'); b.textContent = t; b.classList.add('show'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 1800); }

  /* ---------------- HUD ---------------- */
  function mission() {
    const s = SV();
    if (!s.intro) return 'おかあさんと はなそう';
    if (!s.metKing) return 'きたの おしろへ いって、王さまに あおう';
    if (s.crystals > s.kingSeen) return 'おしろの 王さまに 数の石を 見せに いこう';
    return [
      'にしの 「みどりの森」の おくで、ぬしを たおそう',
      'ひがしの いわが ひらいた！ 「すなの さばく」の ぬしを たおそう',
      'さばくの きたの とうげを こえ、「こおりの雪原」の ぬしを たおそう',
      '雪原の にしの 広場から 「ほのおの火山」へ。竜を たおそう',
      '魔王の 城へ のりこみ、魔王 ゼロを たおそう',
      'クリアおめでとう！ にがてを なくして 全部の 単元を マスターしよう',
    ][s.crystals];
  }
  function updateHUD() {
    const s = SV(); if (!s) return;
    $('missionText').textContent = mission();
    $('gold').textContent = s.gold; $('medals').textContent = s.medals;
    $('heroName').textContent = s.name; $('heroLv').textContent = 'Lv ' + s.level;
    const mh = maxHp(), mm = maxMp();
    $('hpBar').style.width = (s.hp / mh * 100) + '%'; $('hpText').textContent = `${s.hp}/${mh}`;
    $('mpBar').style.width = (s.mp / mm * 100) + '%'; $('mpText').textContent = `${s.mp}/${mm}`;
    $('expBar').style.width = (s.exp / needExp() * 100) + '%'; $('expText').textContent = `あと${needExp() - s.exp}`;
    $('gradeTag').textContent = `${s.grade}年 ${s.units && s.units.length ? '（えらんだ単元）' : ''}`;
    $('gems').innerHTML = [1, 2, 3, 4, 5].map((i) => `<i class="gem ${s.crystals >= i ? 'on' : ''}"></i>`).join('');
    const fc = $('heroFace').getContext('2d'); fc.clearRect(0, 0, 16, 18); fc.drawImage(Art.person(heroLook(), 'down', 0), 0, 0);
  }
  let toastT = null;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }

  /* ---------------- 会話 ---------------- */
  const WHO = {
    mom: ['おかあさん', 'mom'], king: ['ナンバリア王', 'king'], minister: ['だいじん', 'minister'], guard: ['へいし', 'guard'],
    merchant: ['どうぐや', 'merchant'], medalKing: ['メダル王', 'medalKing'], girl: ['むらの 女の子', 'girl'], boy: ['むらの 男の子', 'boy'],
    elder: ['ちょうろう', 'elder'], knight: ['きし', 'knight'], nomad: ['たびびと', 'nomad'], snowkid: ['ゆきぐにの 子', 'snowkid'],
  };
  const D = { el: $('dialog'), name: $('dName'), text: $('dText'), ch: $('dChoices'), next: $('dNext'), face: $('dFace') };
  let dState = null;
  function setFace(who) {
    const g = D.face.getContext('2d');
    if (!who) { D.el.classList.add('noface'); return; }
    D.el.classList.remove('noface');
    if (who.boss) {
      D.face.width = 64; D.face.height = 72; g.clearRect(0, 0, 64, 72); g.imageSmoothingEnabled = true; g.drawImage(bossIcons[who.boss], 0, 4); D.face.style.imageRendering = 'auto'; return;
    }
    D.face.width = 16; D.face.height = 18; D.face.style.imageRendering = 'pixelated';
    g.clearRect(0, 0, 16, 18); g.drawImage(Art.person(who.look, 'down', 0), 0, 0);
  }
  // say(who, text, choices) → Promise
  function line(whoKey, text, choices) {
    return new Promise((resolve) => {
      let who = null, name = '';
      if (whoKey === 'hero') { who = { look: heroLook() }; name = SV().name; }
      else if (whoKey && whoKey.boss) { who = whoKey; name = BOSSES[whoKey.boss].name; }
      else if (whoKey && WHO[whoKey]) { who = { look: LOOK[WHO[whoKey][1]] }; name = WHO[whoKey][0]; }
      setFace(who);
      D.name.textContent = name; D.ch.innerHTML = ''; D.el.hidden = false; D.next.hidden = true;
      const full = text.replace(/\{name\}/g, SV() ? SV().name : '');
      dState = { full, shown: 0, done: false, choices, resolve, last: 0 };
      S.prevMode = S.mode === 'dialog' ? S.prevMode : S.mode; S.mode = 'dialog';
    });
  }
  function dialogTick(dt) {
    if (!dState || dState.done) return;
    const cps = [18, 32, 60][SET.speed - 1] || 32;
    const before = Math.floor(dState.shown);
    dState.shown = Math.min(dState.full.length, dState.shown + dt * cps);
    if (Math.floor(dState.shown) > before && Math.floor(dState.shown) % 2 === 0) Sound.se('talk');
    D.text.innerHTML = rich(dState.full.slice(0, Math.floor(dState.shown)));
    if (dState.shown >= dState.full.length) finishText();
  }
  function finishText() {
    if (!dState) return;
    dState.shown = dState.full.length; dState.done = true;
    D.text.innerHTML = rich(dState.full);
    if (dState.choices) {
      D.next.hidden = true;
      D.ch.innerHTML = '';
      dState.choices.forEach((c, i) => {
        const b = document.createElement('button'); b.textContent = c;
        b.onclick = (ev) => { ev.stopPropagation(); Sound.se('ok'); closeLine(i); };
        D.ch.appendChild(b);
      });
      const f = D.ch.querySelector('button'); if (f) f.focus();
    } else D.next.hidden = false;
  }
  function closeLine(v) {
    if (!dState) return;
    const r = dState.resolve; dState = null;
    D.el.hidden = true; S.mode = S.prevMode || 'map';
    r(v);
  }
  function dialogAdvance() {
    if (!dState) return;
    if (!dState.done) { finishText(); return; }
    if (dState.choices) return;
    closeLine(0);
  }
  D.el.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); dialogAdvance(); });
  async function say(who, ...texts) { for (const t of texts) await line(who, t); }
  const ask = (who, text, choices) => line(who, text, choices);

  /* ---------------- 入力 ---------------- */
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  window.addEventListener('keydown', (e) => {
    Sound.unlock();
    if (S.mode === 'battle') { battleKey(e); return; }
    if (S.mode === 'dialog') {
      if (['Enter', ' ', 'z', 'Z'].includes(e.key)) { e.preventDefault(); if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#dChoices')) { document.activeElement.click(); return; } dialogAdvance(); }
      if (dState && dState.done && dState.choices && /^[1-4]$/.test(e.key)) { const b = D.ch.querySelectorAll('button')[Number(e.key) - 1]; if (b) b.click(); }
      if (dState && dState.done && dState.choices && KEYMAP[e.key]) { const bs = [...D.ch.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement); const n = bs[(i + (KEYMAP[e.key] === 'up' || KEYMAP[e.key] === 'left' ? -1 : 1) + bs.length) % bs.length]; if (n) n.focus(); e.preventDefault(); }
      return;
    }
    if (S.mode === 'menu' || S.mode === 'title') { if (e.key === 'Escape' && S.menuClose) S.menuClose(); return; }
    if (S.mode !== 'map') return;
    if (KEYMAP[e.key]) { S.keys[KEYMAP[e.key]] = true; S.path = []; e.preventDefault(); }
    if (['Enter', ' ', 'z', 'Z'].includes(e.key)) { e.preventDefault(); interact(); }
    if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') openMenu('items');
  });
  window.addEventListener('keyup', (e) => { if (KEYMAP[e.key]) S.keys[KEYMAP[e.key]] = false; });
  window.addEventListener('blur', () => { S.keys = {}; S.padDir = null; });

  // 十字キー（すべらせても うごく）
  const pad = $('dpad');
  function padFrom(e) {
    const r = pad.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.12) return null;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  }
  function setPad(d) { S.padDir = d; pad.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.dir === d)); if (d) S.path = []; }
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); Sound.unlock(); pad.setPointerCapture(e.pointerId); setPad(padFrom(e)); });
  pad.addEventListener('pointermove', (e) => { if (S.padDir !== null || e.buttons) setPad(padFrom(e)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => pad.addEventListener(ev, () => setPad(null)));
  $('aBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); Sound.unlock(); if (S.mode === 'map') interact(); else if (S.mode === 'dialog') dialogAdvance(); });
  document.querySelectorAll('#menuBtns button').forEach((b) => b.addEventListener('click', () => { Sound.unlock(); if (S.mode === 'map') { Sound.se('ok'); openMenu(b.dataset.menu); } }));

  // 画面を タップして いどう
  cvs.addEventListener('pointerdown', (e) => {
    Sound.unlock();
    if (S.mode === 'dialog') { dialogAdvance(); return; }
    if (S.mode !== 'map') return;
    const r = cvs.getBoundingClientRect();
    const cx = (e.clientX - r.left) * (cvs.width / r.width) + S.camX, cy = (e.clientY - r.top) * (cvs.height / r.height) + S.camY;
    const tx = Math.floor(cx / TS), ty = Math.floor(cy / TS);
    if (tx === S.p.x && ty === S.p.y) { interact(); return; }
    const ent = entAt(tx, ty);
    const goal = ent ? null : [tx, ty];
    const path = findPath(S.p.x, S.p.y, goal, ent ? [tx, ty] : null);
    if (path) { S.path = path; S.pathTarget = ent ? [tx, ty] : null; }
    else if (ent && Math.abs(tx - S.p.x) + Math.abs(ty - S.p.y) === 1) { S.p.dir = tx > S.p.x ? 'right' : tx < S.p.x ? 'left' : ty > S.p.y ? 'down' : 'up'; interact(); }
  });
  function findPath(sx, sy, goal, near) {
    const key = (x, y) => x + ',' + y; const prev = new Map(); const q = [[sx, sy]]; prev.set(key(sx, sy), null);
    let end = null, n = 0;
    while (q.length && n++ < 4000) {
      const [x, y] = q.shift();
      if ((goal && x === goal[0] && y === goal[1]) || (near && Math.abs(x - near[0]) + Math.abs(y - near[1]) === 1 && !(x === near[0] && y === near[1]))) { end = [x, y]; break; }
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx, ny = y + dy; if (prev.has(key(nx, ny))) continue;
        if (!walkable(nx, ny)) continue; prev.set(key(nx, ny), [x, y]); q.push([nx, ny]);
      }
    }
    if (!end) return null;
    const out = []; let c = end; while (c && !(c[0] === sx && c[1] === sy)) { out.unshift(c); c = prev.get(key(c[0], c[1])); }
    return out.length ? out : (near ? [] : null);
  }

  /* ---------------- いどう ---------------- */
  const STEP_T = 0.19;
  function tryMove(dir) {
    S.p.dir = dir;
    const [dx, dy] = DIRS[dir]; const nx = S.p.x + dx, ny = S.p.y + dy;
    const c = tileAt(nx, ny);
    if ('1234'.includes(c) && !sealOpen(c)) { sealTalk(Number(c)); return; }
    if (!walkable(nx, ny)) { if (!S.bumpT || S.t - S.bumpT > 0.4) { Sound.se('bump'); S.bumpT = S.t; } return; }
    Object.assign(S.p, { moving: true, sx: S.p.x, sy: S.p.y, x: nx, y: ny, t: 0 });
  }
  async function stepDone() {
    S.p.frame++;
    const w = WARPS.find((v) => v.map === S.map && v.x === S.p.x && v.y === S.p.y);
    if (w) { await warp(w.to, w.tx, w.ty, w.dir); return; }
    updateRegion();
    if (S.map === 'world' && S.region.tier > 0) {
      if (S.safe > 0) { S.safe--; return; }
      const c = tileAt(S.p.x, S.p.y);
      const rate = (ENC.has(c) ? 0.11 : c === '=' ? 0 : c === 'j' ? 0.07 : 0.035) * SET.enc;
      if (Math.random() < rate) { S.path = []; S.keys = {}; startBattle(randomEnemy(S.region.tier), { tier: S.region.tier }); }
    }
  }
  async function warp(to, x, y, dir) {
    S.busy = true; Sound.se('warp');
    await fade(true);
    loadMap(to, x, y, dir);
    persist();
    await fade(false);
    S.busy = false;
  }
  async function fade(on) {
    let f = $('fx').querySelector('.fade');
    if (!f) { f = document.createElement('div'); f.className = 'fade'; $('fx').appendChild(f); }
    await sleep(20); f.classList.toggle('on', on); await sleep(360);
  }

  function facing() { const [dx, dy] = DIRS[S.p.dir]; return [S.p.x + dx, S.p.y + dy]; }
  async function interact() {
    if (S.mode !== 'map' || S.busy || S.p.moving) return;
    let [fx, fy] = facing();
    let e = entAt(fx, fy);
    if (!e && tileAt(fx, fy) === 'c') { const [dx, dy] = DIRS[S.p.dir]; e = entAt(fx + dx, fy + dy); }
    if (!e) {
      const c = tileAt(fx, fy);
      if ('1234'.includes(c) && !sealOpen(c)) sealTalk(Number(c));
      else if (c === 'K') await say(null, 'ほんだなには 「たのしい さんすう」という 本が ならんでいる。');
      else if (c === 'B') await say(null, 'ふかふかの ベッドだ。');
      return;
    }
    S.busy = true;
    try {
      if (e.type === 'npc') { const dirs = { up: 'down', down: 'up', left: 'right', right: 'left' }; e.dir = dirs[S.p.dir]; await TALK[e.talk](e); }
      else if (e.type === 'sign') await TALK[e.talk](e);
      else if (e.type === 'chest') await openChest(e);
      else if (e.type === 'fountain') await fountain();
      else if (e.type === 'boss') await bossTalk(e);
    } finally { S.busy = false; updateHUD(); }
  }

  function update(dt) {
    S.t += dt;
    if (S.mode === 'dialog') dialogTick(dt);
    if (S.mode === 'map' && !S.busy) {
      const p = S.p;
      if (p.moving) {
        p.t += dt / STEP_T;
        if (p.t >= 1) { p.moving = false; p.fx = p.x; p.fy = p.y; stepDone(); }
        else { p.fx = p.sx + (p.x - p.sx) * p.t; p.fy = p.sy + (p.y - p.sy) * p.t; }
      }
      if (!p.moving && S.mode === 'map' && !S.busy) {
        const held = S.padDir || ['up', 'down', 'left', 'right'].find((d) => S.keys[d]);
        if (held) tryMove(held);
        else if (S.path.length) {
          const [nx, ny] = S.path.shift();
          const dir = nx > p.x ? 'right' : nx < p.x ? 'left' : ny > p.y ? 'down' : 'up';
          if (walkable(nx, ny) && Math.abs(nx - p.x) + Math.abs(ny - p.y) === 1) tryMove(dir); else S.path = [];
          if (!S.path.length && S.pathTarget) { const t = S.pathTarget; S.pathTarget = null; S.pendingFace = t; }
        } else if (S.pendingFace) {
          const [tx, ty] = S.pendingFace; S.pendingFace = null;
          p.dir = tx > p.x ? 'right' : tx < p.x ? 'left' : ty > p.y ? 'down' : 'up';
          interact();
        }
      }
      // ぶらぶら あるく 人
      S.ents.forEach((e) => {
        if (!e.wander) return;
        e.wt -= dt; if (e.wt > 0) return; e.wt = 2 + Math.random() * 3;
        const d = Object.keys(DIRS)[rand(0, 3)]; const [dx, dy] = DIRS[d]; const nx = e.x + dx, ny = e.y + dy;
        e.dir = d;
        if (Math.abs(nx - e.ox) > 2 || Math.abs(ny - e.oy) > 2) return;
        if (!WALK.has(tileAt(nx, ny)) || entAt(nx, ny) || (nx === S.p.x && ny === S.p.y) || WARPS.some((w) => w.map === S.map && w.x === nx && w.y === ny)) return;
        e.x = nx; e.y = ny;
      });
    }
    if (S.session && S.mode !== 'title') sessionTick(dt);
  }

  /* ---------------- かく ---------------- */
  function render() {
    const p = S.p;
    const mw = S.W * TS, mh = S.H * TS;
    let camX = Math.round(p.fx * TS + 8 - cvs.width / 2), camY = Math.round(p.fy * TS + 8 - cvs.height / 2);
    camX = mw <= cvs.width ? Math.round((mw - cvs.width) / 2) : clamp(camX, 0, mw - cvs.width);
    camY = mh <= cvs.height ? Math.round((mh - cvs.height) / 2) : clamp(camY, 0, mh - cvs.height);
    S.camX = camX; S.camY = camY;
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, cvs.width, cvs.height);
    const frame = Math.floor(S.t * 3);
    const x0 = Math.floor(camX / TS) - 1, y0 = Math.floor(camY / TS) - 1;
    for (let y = y0; y < y0 + VH + 3; y++) for (let x = x0; x < x0 + VW + 3; x++) {
      if (x < 0 || y < 0 || x >= S.W || y >= S.H) continue;
      const ch = S.tiles[y][x];
      let info = '';
      if (ch === 'G') info = tileAt(x, y - 1) !== 'G' ? 'top' : '';
      else if (ch === '#') info = (tileAt(x, y + 1) === '#' || y === S.H - 1) ? 'below' : '';
      else if ('1234'.includes(ch)) info = sealOpen(ch) ? 'open' : '';
      else if (ch === 'A') { const r = regionAt(S.map, x, y); info = r.tier === 2 ? 'sand' : r.tier === 3 ? 'snow' : r.tier === 4 ? 'ash' : r.tier === 5 ? 'dark' : ''; }
      ctx.drawImage(Art.tileCanvas(ch, x, y, frame, info), x * TS - camX, y * TS - camY);
    }
    // ひと・もの
    const list = S.ents.map((e) => ({ y: e.y, e })); list.push({ y: p.fy, hero: true });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.hero) {
        const sx = Math.round(p.fx * TS - camX), sy = Math.round(p.fy * TS - camY);
        shadow(sx, sy);
        const fr = p.moving ? (p.frame + (p.t > 0.5 ? 1 : 0)) : 0;
        ctx.drawImage(Art.person(heroLook(), p.dir, fr), sx, sy - 4);
        continue;
      }
      const e = it.e; const sx = e.x * TS - camX, sy = e.y * TS - camY;
      if (sx < -32 || sy < -32 || sx > cvs.width + 32 || sy > cvs.height + 32) continue;
      if (e.type === 'npc') { shadow(sx, sy); ctx.drawImage(Art.person(LOOK[e.look], e.dir || 'down', e.wander ? Math.floor(S.t * 2) : 0), sx, sy - 4); }
      else if (e.type === 'sign') ctx.drawImage(ART.sign, sx, sy);
      else if (e.type === 'chest') ctx.drawImage(SV().chests[e.id] ? ART.chestOpen : ART.chest, sx, sy);
      else if (e.type === 'fountain') ctx.drawImage(ART.fountain[frame % 4], sx, sy);
      else if (e.type === 'boss') {
        if (SV().bossBeat[e.boss]) ctx.drawImage(ART.crystal[frame % 4], sx, sy);
        else {
          const bob = Math.sin(S.t * 3) * 1.5;
          ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(S.t * 4) * 0.15; ctx.fillStyle = '#b46bff'; ctx.beginPath(); ctx.ellipse(sx + 8, sy + 13, 11, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          ctx.imageSmoothingEnabled = true; ctx.drawImage(bossIcons[e.boss], sx - 6, sy - 12 + bob, 28, 28); ctx.imageSmoothingEnabled = false;
        }
      }
    }
    // 道しるべ（タップした 行き先）
    if (S.path.length) { const [gx, gy] = S.path[S.path.length - 1]; ctx.strokeStyle = 'rgba(255,230,140,0.8)'; ctx.lineWidth = 1; ctx.strokeRect(gx * TS - camX + 2.5, gy * TS - camY + 2.5, 11, 11); }
    // 夜の 城・火山の ふんいき
    if (S.region && S.region.tier === 5) { ctx.fillStyle = 'rgba(40,10,70,0.22)'; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    if (S.region && S.region.tier === 4) { ctx.fillStyle = 'rgba(120,30,0,0.10)'; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    drawMini();
  }
  function shadow(sx, sy) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx + 8, sy + 14, 5, 2, 0, 0, Math.PI * 2); ctx.fill(); }

  /* ---------------- 人との 会話 ---------------- */
  const TALK = {
    async mom() {
      const s = SV();
      if (!s.intro) {
        await say('mom', 'おきなさい、{name}。きょうは 王さまに よばれている 日でしょう？', 'おしろは この いえを でて、きたへ まっすぐ すすんだ ところよ。', 'こまったら いつでも かえって きなさい。HPと MPを かいふく してあげるからね。いってらっしゃい！');
        s.intro = true; updateHUD(); persist(); return;
      }
      s.hp = maxHp(); s.mp = maxMp(); Sound.se('heal'); updateHUD(); persist();
      if (s.cleared) await say('mom', 'おかえり、{name}。せかいを すくった なんて、ほんとうに じまんの 子よ。', 'HPと MPが ぜんぶ かいふく した。ぼうけんを きろく したよ。');
      else await say('mom', 'おかえり、{name}。すこし やすんで いきなさい。', 'HPと MPが ぜんぶ かいふく した。ぼうけんを きろく したよ。');
    },
    async king() {
      const s = SV();
      if (!s.metKing) {
        await say('king', 'よくぞ 来た、{name}よ。じつは こまった ことが おきておる。', '魔王 ゼロが 5つの 「数の石」を うばい、せかいから 数を けそうと しておるのじゃ。', '数が なくなれば、とけいも おかねも ものさしも つかえなくなって しまう……。', 'そなたの さんすうの ちからで、石を とりもどして ほしい。', 'モンスターは もんだいを 出してくる。正しく こたえれば こうげき できるぞ！', 'まずは にしの 「みどりの森」の おくに いる ぬしを たおすのじゃ。これは たびの しきんじゃ。');
        s.metKing = true; s.gold += 50; Sound.se('coin'); toast('50G を うけとった！'); updateHUD(); persist(); return;
      }
      if (s.crystals > s.kingSeen) {
        const n = s.crystals; const reward = 80 * (n - s.kingSeen) * n;
        await say('king', `おお、${n}つめの 数の石を とりもどしたか！ みごとじゃ、{name}よ。`, `ほうびとして ${reward}G を とらせよう。`);
        s.gold += reward; s.kingSeen = n; Sound.se('coin'); updateHUD(); persist();
        const next = ['', 'つぎは ひがしの 「すなの さばく」じゃ。森の 石の ちからで、いわの ふういんが とけたはずじゃ。',
          'つぎは さばくの きたに ある とうげを こえ、「こおりの雪原」へ むかうのじゃ。',
          '雪原の にしの 広場から、「ほのおの火山」へ 行けるはずじゃ。あつさに 気をつけるのじゃぞ。',
          'いよいよ 魔王の 城じゃ。広場の きたの とびらが ひらいたはずじゃ。',
          'そなたは まことの ゆうしゃじゃ！ これからも さんすうを みがいて、にがてを なくすのじゃぞ。'][n];
        await say('king', next); return;
      }
      const hint = ['にしの 「みどりの森」の おくに ぬしが おる。くさむらの モンスターで レベルを 上げてから いどむと よいぞ。',
        'ひがしの 「すなの さばく」の みなみの はしに ぬしが おる。', 'さばくの きたの とうげの さき、「こおりの雪原」の おくに ぬしが おる。',
        '雪原の にしの 広場から、火山へ 行けるはずじゃ。', '魔王の 城は 広場の きたじゃ。たのんだぞ！', 'へいわに なったのは そなたの おかげじゃ。'][s.crystals];
      await say('king', hint);
    },
    async minister() {
      const r = await ask('minister', 'なにか ききたい ことは あるかな？', ['たたかい方', '学年と 単元', 'にがての なくし方', 'だいじょうぶ']);
      if (r === 0) await say('minister', 'モンスターが 出す もんだいに 正しく こたえると こうげきできる。はやく こたえると 「かいしん」に なるぞ。', 'まちがえると あいての こうげきを うけるが、こたえと とき方が 見られる。あわてず よもう。', '「ヒント」は MPを 1、「ひっさつ」は MPを 3 つかう。ひっさつの あとに 正しく こたえると 大ダメージじゃ！');
      if (r === 1) await say('minister', '「がくしゅう」の ボタンで、学年を かえたり、れんしゅう したい 単元を えらんだり できる。', 'えらばない ときは、ぼうけんの すすみぐあいに あわせて 単元が かわっていくぞ。');
      if (r === 2) await say('minister', 'まちがえた もんだいは 「にがて ノート」に のこる。「きろく」から ノートを ひらいて、れんしゅう バトルが できるぞ。', 'ぼうけんの とちゅうでも、にがての もんだいが また 出てくる。2回 正しく こたえると ノートから きえるのじゃ。');
    },
    async guard(e) { await say('guard', e.id === 'guard1' ? '王さまは おくの 玉座に おられます。' : 'しっかり たたかえるよう、ぶきやで そうびを ととのえると いいですよ。'); },
    async gate() { await say('guard', 'ここは ナンバリア城です。王さまが おまちですよ。'); },
    async girl() { await say('girl', 'くさむらや 森に はいると、モンスターが でてくるの。HPが へったら おうちで やすんでね！'); },
    async boy() { await say('boy', 'いちども まちがえずに モンスターを たおすと、メダルが もらえることが あるんだって！', 'メダルは 「メダルの やかた」で すごい ものと こうかん できるよ。'); },
    async elder() { await say('elder', 'ほっほっ。この くにには 「ふういんの 岩」が 4つ あるそうじゃ。', '数の石を とりもどすたびに、1つずつ ひらいて いくらしいぞ。'); },
    async sign1() { await say(null, '← にし：みどりの森　　　ひがし：すなの さばく →'); },
    async sign2() { await say(null, 'この さき、すなの さばく。\nふういんの 岩は 1つめの 数の石で ひらく。'); },
    async nomad() { await say('nomad', 'オアシスの いずみで やすむと 元気に なるよ。', 'さばくの ぬしは みなみひがしの はしに いるそうだ。'); },
    async snowkid() { await say('snowkid', 'さむい さむい！ こおりの 女王は きたひがしの おくに いるよ。', 'にしの 広場には いやしの いずみも あるんだ。'); },
    async knight() { await say('knight', 'わたしは 魔王の 城を 見はっている。', SV().crystals >= 4 ? '城の とびらが ひらいたぞ！ 中は モンスターが 強い。じゅんびを ととのえて 行け！' : '火山の 竜を たおせば、城の とびらが ひらくはずだ。火山へは にしの 岩から 行ける。'); },
    async shop() {
      const r = await ask('merchant', 'いらっしゃい！ ぶきと どうぐの みせへ ようこそ。', ['かう', 'やめる']);
      if (r === 0) await openMenu('shop');
      else await say('merchant', 'また きてね！');
    },
    async medal() {
      await say('medalKing', 'わしは メダル王。メダルを あつめた ものに すばらしい しなを あたえよう。', `いま、そなたは メダルを ${SV().medals}まい もっておるな。`);
      await openMenu('medal');
    },
  };

  async function sealTalk(n) {
    if (S.busy) return;
    S.busy = true;
    await say(null, `ふしぎな 岩が みちを ふさいでいる……。\n数の石が ${n}こ あれば ひらきそうだ。（いまは ${SV().crystals}こ）`);
    S.busy = false;
  }
  async function openChest(e) {
    const s = SV();
    if (s.chests[e.id]) { await say(null, 'たからばこは からっぽだ。'); return; }
    s.chests[e.id] = true; Sound.se('open');
    if (e.gold) { s.gold += e.gold; await say(null, `たからばこを あけた！\n${e.gold}G を 手に いれた！`); }
    else { s.items[e.item] = (s.items[e.item] || 0) + (e.n || 1); await say(null, `たからばこを あけた！\n${ITEMS[e.item].name}を ${e.n || 1}こ 手に いれた！`); }
    persist();
  }
  async function fountain() {
    const s = SV(); s.hp = maxHp(); s.mp = maxMp(); Sound.se('heal'); updateHUD(); persist();
    await say(null, 'いやしの いずみだ。きよらかな 水を のんだ。\nHPと MPが ぜんぶ かいふく した！ ぼうけんを きろく した。');
  }
  const BOSS_LINES = {
    b1: ['ほう、ここまで 来たか。森の ぬし、キノコキングさまの もんだいに こたえられるかな？', 'む、むねん……。数の石は かえそう……。'],
    b2: ['さばくの 王に いどむとは……すなに うもれるが よい！', 'ぐぬぬ……この ゴルドが まけるとは……。'],
    b3: ['わたくしの こおりの もんだい、とけるかしら？', 'あたたかい ちからね……。石は おかえし するわ。'],
    b4: ['グオオオ！ ほのおの 計算で もやしつくしてやる！', 'グ……グオ……。なんという つよさだ……。'],
    b5: ['よく来たな、ゆうしゃよ。数など すべて ゼロに してくれる！', 'ば、ばかな……。数の ちからが こんなに 強い とは……！'],
  };
  async function bossTalk(e) {
    const s = SV();
    if (s.bossBeat[e.boss]) {
      const r = await ask(null, `${e.crystal}つめの 数の石が かがやいている。\n${BOSSES[e.boss].name}と もういちど たたかう？（れんしゅう）`, ['たたかう', 'やめる']);
      if (r === 0) startBattle(Object.assign({}, BOSSES[e.boss]), { boss: e.boss, tier: BOSSES[e.boss].tier, rematch: true });
      return;
    }
    await say({ boss: e.boss }, BOSS_LINES[e.boss][0]);
    const r = await ask(null, `${BOSSES[e.boss].name}が たちはだかった！`, ['たたかう', 'じゅんびを する']);
    if (r === 0) startBattle(Object.assign({}, BOSSES[e.boss]), { boss: e.boss, tier: BOSSES[e.boss].tier });
  }

  /* ---------------- もんだいの えらび方 ---------------- */
  function pools(tier) {
    const s = SV(); const units = MD.UNITS[s.grade];
    if (s.units && s.units.length) { const ids = s.units.filter((id) => MD.ALL[id] && MD.ALL[id].grade === s.grade); if (ids.length) return { main: ids, review: [] }; }
    const n = units.length; const t = clamp(tier || 1, 1, 5);
    const lo = Math.floor((t - 1) * n / 5), hi = Math.max(lo + 1, Math.floor(t * n / 5));
    return { main: units.slice(lo, hi).map((u) => u.id), review: units.slice(0, lo).map((u) => u.id) };
  }
  function pickProblem(b) {
    const s = SV();
    if (b.practice) {
      const w = s.weak[b.practiceIdx % Math.max(1, s.weak.length)];
      if (w) { const p = Object.assign({}, w.p, { fromWeak: true }); return p; }
    }
    const pl = b.boss ? { main: pools(b.tier).main.concat(pools(b.tier).review), review: [] } : pools(b.tier);
    const all = pl.main.concat(pl.review);
    const weak = s.weak.filter((w) => all.includes(w.p.unitId));
    if (weak.length && Math.random() < 0.25) { const w = weak[rand(0, weak.length - 1)]; return Object.assign({}, w.p, { fromWeak: true }); }
    const id = (pl.review.length && Math.random() < 0.3) ? pl.review[rand(0, pl.review.length - 1)] : pl.main[rand(0, pl.main.length - 1)];
    let p = MD.make(id);
    for (let i = 0; i < 4 && b.lastText === p.text; i++) p = MD.make(id);
    return p;
  }
  function randomEnemy(tier) {
    const list = MONSTERS['t' + clamp(tier, 1, 5)];
    return Object.assign({}, list[rand(0, list.length - 1)]);
  }
  function addStat(p, ok, ms) {
    const s = SV(); const id = p.unitId || 'other';
    const st = s.stats[id] || (s.stats[id] = { c: 0, t: 0, ms: 0, last: 0 });
    st.t++; if (ok) st.c++; st.ms += Math.min(ms, 120000); st.last = Date.now();
    const d = today(); const dd = s.days[d] || (s.days[d] = { c: 0, t: 0 }); dd.t++; if (ok) dd.c++;
    s.solved++; if (ok) s.correct++;
    if (S.session) { S.session.solved++; if (ok) S.session.correct++; }
    const key = p.text + '|' + JSON.stringify(p.answer);
    const wi = s.weak.findIndex((w) => w.key === key);
    if (!ok) {
      if (wi >= 0) { s.weak[wi].miss++; s.weak[wi].ok = 0; }
      else { const cp = Object.assign({}, p); delete cp.fromWeak; s.weak.unshift({ key, p: cp, miss: 1, ok: 0, at: Date.now() }); if (s.weak.length > 40) s.weak.pop(); }
    } else if (wi >= 0 && p.fromWeak) {
      s.weak[wi].ok++;
      if (s.weak[wi].ok >= 2) { s.weak.splice(wi, 1); toast('にがてを 1つ こくふく した！'); }
    }
  }

  /* ---------------- バトル ---------------- */
  const B = { root: $('battle'), cv: $('bCanvas'), name: $('bEnemyName'), hp: $('bEnemyHp'), log: $('bLog'), unit: $('bUnit'), combo: $('bCombo'), q: $('bQ'), fig: $('bFig'), ans: $('bAns'), hint: $('bHint'), pad: $('bPad'), ex: $('bExplain') };
  const bctx = B.cv.getContext('2d');
  const BG = {
    1: ['#2d5a3a', '#8fcf8a', '#3e7a46'], 2: ['#a8742e', '#f3d39a', '#c99a55'], 3: ['#3f6f9f', '#e2f2ff', '#a9c9e6'],
    4: ['#3a0f0a', '#c0391b', '#5a2a1e'], 5: ['#120a22', '#4a2f6e', '#2a1f3e'], 0: ['#1a2a5a', '#6a8fd9', '#2a3f7a'],
  };
  function startBattle(enemy, opt) {
    const s = SV(); const t = opt.tier || 1; const boss = !!opt.boss;
    const hp = boss ? enemy.hp : Math.round((10 + 12 * (t - 1)) * (0.85 + Math.random() * 0.3));
    S.battle = {
      enemy, tier: t, boss, bossId: opt.boss, rematch: opt.rematch, practice: opt.practice, practiceIdx: 0,
      hp, maxHp: hp, eAtk: boss ? enemy.atk : 3 + 4 * (t - 1), combo: 0, mistakes: 0, correct: 0, special: false,
      p: null, input: '', input2: '', field: 0, t0: 0, phase: 'intro', anim: { hit: 0, flash: 0, die: 0, shake: 0, slash: 0 }, lastText: '', parts: [],
    };
    S.mode = 'battle'; S.keys = {}; setPad(null);
    Sound.se('encounter'); Sound.music(boss ? 'boss' : 'battle');
    B.root.hidden = false; B.ex.hidden = true; B.hint.hidden = true;
    B.name.textContent = enemy.name; B.hp.style.width = '100%';
    B.log.textContent = boss ? `${enemy.name}が あらわれた！` : `${enemy.name}が あらわれた！`;
    B.q.innerHTML = ''; B.ans.innerHTML = ''; B.pad.innerHTML = ''; B.unit.textContent = ''; B.combo.textContent = '';
    B.root.querySelectorAll('#bActs button').forEach((b) => { b.classList.remove('on'); });
    setTimeout(() => { if (S.battle) nextProblem(); }, 900);
  }
  function nextProblem() {
    const b = S.battle; if (!b) return;
    b.p = pickProblem(b); b.lastText = b.p.text; b.input = ''; b.input2 = ''; b.field = 0; b.t0 = performance.now(); b.phase = 'q'; b.hinted = false;
    B.unit.textContent = `${MD.ALL[b.p.unitId] ? MD.ALL[b.p.unitId].grade + '年' : ''}｜${b.p.unitName || ''}${b.p.fromWeak ? '｜にがて ふっかつ' : ''}`;
    B.combo.textContent = b.combo >= 2 ? `${b.combo} れんぞく！` : '';
    const len = plain(b.p.text).length;
    B.q.className = len > 34 ? 'xlong' : len > 18 ? 'long' : '';
    B.q.innerHTML = rich(b.p.text);
    B.hint.hidden = true;
    if (b.p.fig) { B.fig.hidden = false; Art.drawFigure(B.fig, b.p.fig); } else B.fig.hidden = true;
    buildPad(); renderAns(); updateActs();
    B.log.textContent = b.special ? 'ひっさつの かまえ！ 正しく こたえて 大ダメージだ！' : 'もんだいに こたえて こうげきしよう！';
  }
  function buildPad() {
    const b = S.battle; const p = b.p; B.pad.innerHTML = '';
    if (p.kind === 'choice') {
      B.pad.className = 'choice';
      p.choices.forEach((c, i) => {
        const bt = document.createElement('button'); bt.innerHTML = `<small style="font-size:14px;opacity:.6;margin-right:8px">${i + 1}</small>${rich(c)}`;
        if (plain(c).length > 6) bt.classList.add('long');
        bt.dataset.choice = c; bt.onclick = () => submit(c); B.pad.appendChild(bt);
      });
      return;
    }
    B.pad.className = 'keys';
    // 6列×3行：7 8 9 0 ← けす ／ 4 5 6 (. か あまり) [こたえる] ／ 1 2 3 (あき) [こたえる]
    const grid = [['7', '8', '9', '0', '←', 'けす'], ['4', '5', '6', p.kind === 'rem' ? 'あまり' : '.', 'こたえる'], ['1', '2', '3', '']];
    grid.forEach((row, ri) => row.forEach((k) => {
      if (k === '') { B.pad.appendChild(document.createElement('span')); return; }
      const bt = document.createElement('button'); bt.textContent = k;
      if (['←', 'けす', 'あまり', '.'].includes(k)) bt.className = 'fn';
      if (k === 'こたえる') { bt.className = 'go'; bt.style.gridRow = 'span 2'; bt.style.gridColumn = '5 / span 2'; }
      bt.onclick = () => key(k); B.pad.appendChild(bt);
      void ri;
    }));
  }
  function renderAns() {
    const b = S.battle; const p = b.p;
    if (p.kind === 'choice') { B.ans.innerHTML = '<span class="sub">こたえを えらんでね</span>'; return; }
    if (p.kind === 'rem') {
      B.ans.innerHTML = `<span>こたえ</span><div class="ansBox small ${b.field === 0 ? 'on' : ''}" data-f="0">${esc(b.input)}</div><span>あまり</span><div class="ansBox small ${b.field === 1 ? 'on' : ''}" data-f="1">${esc(b.input2)}</div>`;
      B.ans.querySelectorAll('.ansBox').forEach((el) => { el.onclick = () => { b.field = Number(el.dataset.f); renderAns(); }; });
      return;
    }
    B.ans.innerHTML = `<span>こたえ</span><div class="ansBox on">${esc(b.input)}</div>${p.unit ? `<span>${esc(p.unit)}</span>` : ''}`;
  }
  function key(k) {
    const b = S.battle; if (!b || b.phase !== 'q') return;
    Sound.se('cursor');
    const f = b.field === 1 ? 'input2' : 'input';
    if (k === '←') b[f] = b[f].slice(0, -1);
    else if (k === 'けす') { b.input = ''; b.input2 = ''; b.field = 0; }
    else if (k === 'あまり') b.field = b.field ? 0 : 1;
    else if (k === 'こたえる') { if (b.p.kind === 'rem') { if (b.input === '') return; submit({ q: b.input, r: b.input2 || '0' }); } else { if (b.input === '' || b.input === '.') return; submit(b.input); } return; }
    else if (k === '.') { if (!b[f].includes('.') && b[f].length < 9) b[f] += b[f] === '' ? '0.' : '.'; }
    else if (b[f].length < 9) { if (b[f] === '0') b[f] = k; else b[f] += k; }
    renderAns();
  }
  function battleKey(e) {
    const b = S.battle; if (!b) return;
    if (b.phase === 'explain') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('exOk').click(); } return; }
    if (b.phase !== 'q') return;
    if (b.p.kind === 'choice') { if (/^[1-4]$/.test(e.key)) { const c = b.p.choices[Number(e.key) - 1]; const bt = B.pad.querySelectorAll('button')[Number(e.key) - 1]; if (c && bt && !bt.classList.contains('off')) submit(c); } return; }
    if (/^[0-9]$/.test(e.key)) key(e.key);
    else if (e.key === '.' && b.p.kind !== 'rem') key('.');
    else if (e.key === 'Backspace') { e.preventDefault(); key('←'); }
    else if (e.key === 'Enter') { e.preventDefault(); key('こたえる'); }
    else if (b.p.kind === 'rem' && (e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === ' ')) { e.preventDefault(); key('あまり'); }
  }
  function updateActs() {
    const s = SV(); const b = S.battle;
    B.root.querySelectorAll('#bActs button').forEach((bt) => {
      const a = bt.dataset.act;
      if (a === 'hint') bt.disabled = s.mp < 1 || b.hinted || b.phase !== 'q';
      if (a === 'special') { bt.disabled = (s.mp < 3 && !b.special) || b.phase !== 'q'; bt.classList.toggle('on', b.special); }
      if (a === 'item') bt.disabled = b.phase !== 'q';
      if (a === 'run') bt.disabled = b.phase !== 'q';
    });
  }
  B.root.querySelectorAll('#bActs button').forEach((bt) => bt.addEventListener('click', async () => {
    const b = S.battle; const s = SV(); if (!b || b.phase !== 'q') return;
    const a = bt.dataset.act;
    if (a === 'hint') {
      if (s.mp < 1 || b.hinted) return; s.mp -= 1; b.hinted = true; Sound.se('magic');
      if (b.p.kind === 'choice') {
        const wrong = [...B.pad.querySelectorAll('button')].filter((x) => x.dataset.choice !== String(b.p.answer));
        wrong.sort(() => Math.random() - 0.5).slice(0, 2).forEach((x) => x.classList.add('off'));
        B.hint.innerHTML = '💡 まちがいを 2つ けしたよ' + (b.p.hint ? '　' + rich(b.p.hint) : '');
      } else B.hint.innerHTML = '💡 ' + rich(b.p.hint || 'もういちど ゆっくり よんでみよう');
      B.hint.hidden = false;
    }
    if (a === 'special') {
      if (b.special) return;
      if (s.mp < 3) return; s.mp -= 3; b.special = true; Sound.se('magic'); B.log.textContent = 'ひっさつの かまえ！ 正しく こたえて 大ダメージだ！';
    }
    if (a === 'item') { await battleItem(); }
    if (a === 'run') {
      b.phase = 'end'; Sound.se('cancel'); B.log.textContent = b.boss ? 'いったん にげだした！' : 'うまく にげきれた！';
      await sleep(700); endBattle('run'); return;
    }
    updateHUD(); updateActs();
  }));
  async function battleItem() {
    const s = SV(); const b = S.battle;
    const owned = Object.keys(s.items).filter((k) => s.items[k] > 0);
    if (!owned.length) { B.log.textContent = 'つかえる どうぐが ない。'; return; }
    b.phase = 'item';
    const choices = owned.map((k) => `${ITEMS[k].name} ×${s.items[k]}`).concat(['やめる']);
    const host = document.createElement('div'); host.className = 'win'; host.style.cssText = 'position:absolute;left:180px;right:180px;top:200px;width:auto;z-index:5;padding:20px';
    host.innerHTML = '<h2>どうぐ</h2><div class="list"></div>';
    const list = host.querySelector('.list');
    const done = new Promise((res) => choices.forEach((c, i) => {
      const bt = document.createElement('button'); bt.className = 'btn'; bt.textContent = c; bt.onclick = () => res(i); list.appendChild(bt);
    }));
    B.root.appendChild(host);
    const i = await done; host.remove();
    if (i < owned.length) { useItem(owned[i]); B.log.textContent = `${ITEMS[owned[i]].name}を つかった！`; }
    b.phase = 'q'; updateActs();
  }
  function useItem(id) {
    const s = SV(); const it = ITEMS[id]; if (!s.items[id]) return false;
    s.items[id]--; if (s.items[id] <= 0) delete s.items[id];
    if (it.heal) s.hp = Math.min(maxHp(), s.hp + it.heal);
    if (it.mp) s.mp = Math.min(maxMp(), s.mp + it.mp);
    if (it.full) { s.hp = maxHp(); s.mp = maxMp(); }
    Sound.se('heal'); updateHUD(); return true;
  }
  function popDmg(text, x, y, cls) {
    const d = document.createElement('div'); d.className = 'dmg ' + (cls || ''); d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px';
    B.root.appendChild(d); setTimeout(() => d.remove(), 1000);
  }
  async function submit(val) {
    const b = S.battle; const s = SV(); if (!b || b.phase !== 'q') return;
    b.phase = 'resolve'; updateActs();
    const ms = performance.now() - b.t0;
    const ok = MD.check(b.p, val);
    addStat(b.p, ok, ms);
    if (ok) {
      b.combo++; b.correct++;
      const fast = ms < (b.p.kind === 'choice' ? 7000 : b.p.kind === 'rem' ? 14000 : 10000);
      let dmg = atk() + rand(0, 2);
      dmg = Math.round(dmg * (1 + Math.min(b.combo - 1, 4) * 0.1));
      if (fast) dmg = Math.round(dmg * 1.5);
      if (b.special) dmg = Math.round(dmg * 2.5);
      Sound.se('correct');
      if (b.p.kind === 'choice') { const bt = [...B.pad.querySelectorAll('button')].find((x) => x.dataset.choice === String(val)); if (bt) bt.style.background = 'linear-gradient(180deg,#8ff0b0,#3fbf6f)'; }
      B.log.textContent = b.special ? 'ひっさつ！ ひかりの いちげき！' : fast ? 'かいしんの いちげき！' : 'せいかい！ こうげき！';
      await sleep(250);
      Sound.se(fast || b.special ? 'crit' : 'slash');
      b.anim.slash = 1; b.anim.flash = 0.4; b.anim.hitBig = fast || b.special;
      popDmg(dmg, 456, 150, fast || b.special ? 'crit' : '');
      b.special = false;
      b.hp = Math.max(0, b.hp - dmg); B.hp.style.width = (b.hp / b.maxHp * 100) + '%';
      updateHUD();
      await sleep(650);
      if (b.hp <= 0) { await victory(); return; }
      if (b.practice) b.practiceIdx++;
      nextProblem();
    } else {
      b.combo = 0; b.mistakes++;
      Sound.se('wrong');
      if (b.p.kind === 'choice') { const bt = [...B.pad.querySelectorAll('button')].find((x) => x.dataset.choice === String(val)); if (bt) bt.style.background = 'linear-gradient(180deg,#ffb0b0,#e05a5a)'; }
      await sleep(350);
      let dmg = Math.max(1, b.eAtk - def() + rand(0, 2));
      if (b.practice) dmg = Math.min(dmg, Math.max(0, s.hp - 1));
      B.log.textContent = `${b.enemy.name}の こうげき！`;
      Sound.se('hurt'); b.anim.lunge = 1;
      $('view').classList.remove('shake', 'hurtFlash'); void $('view').offsetWidth; $('view').classList.add('shake', 'hurtFlash');
      s.hp = Math.max(0, s.hp - dmg); updateHUD();
      popDmg(dmg, 456, 420, 'hurt');
      await sleep(500);
      b.phase = 'explain';
      B.ex.hidden = false;
      $('exAns').innerHTML = `こたえは <span style="color:#ffd166">${rich(MD.answerText(b.p))}</span>`;
      $('exText').innerHTML = rich(b.p.explain || '');
      await new Promise((res) => { $('exOk').onclick = () => { Sound.se('ok'); res(); }; });
      B.ex.hidden = true;
      if (s.hp <= 0) { await defeat(); return; }
      if (b.practice) b.practiceIdx++;
      nextProblem();
    }
  }
  async function victory() {
    const b = S.battle; const s = SV(); b.phase = 'end'; b.anim.die = 0.001;
    Sound.music(null); Sound.se('win');
    B.log.textContent = `${b.enemy.name}を たおした！`;
    await sleep(1300);
    let exp = b.boss ? 40 * b.tier : 5 + 6 * (b.tier - 1); let gold = b.boss ? 60 * b.tier : b.tier * 6 + rand(0, 4);
    if (b.rematch || b.practice) { exp = Math.round(exp / 3); gold = Math.round(gold / 3); }
    let medal = 0;
    if (b.mistakes === 0) { if (b.boss && !b.rematch) medal = 3; else if (b.boss) medal = 1; else if (Math.random() < 0.35) medal = 1; }
    s.exp += exp; s.gold += gold; s.medals += medal; s.battles++; if (b.mistakes === 0) s.perfect++;
    const lines = [`${b.enemy.name}を たおした！\nけいけんち ${exp}、${gold}G を 手に いれた！`];
    if (medal) lines.push(`まちがい なしの パーフェクト！\nメダルを ${medal}まい もらった！`);
    let lvUp = 0; while (s.exp >= needExp()) { s.exp -= needExp(); s.level++; lvUp++; }
    if (lvUp) { s.hp = maxHp(); s.mp = maxMp(); }
    const bossFirst = b.boss && !b.rematch && !s.bossBeat[b.bossId];
    endBattle('win');
    await say(null, ...lines);
    if (lvUp) { Sound.se('levelup'); await say(null, `レベルが ${s.level}に あがった！\nこうげき力と HPが ふえた。HPと MPが ぜんかいふく！`); }
    if (bossFirst) await bossWin(b);
    updateHUD(); persist();
  }
  async function bossWin(b) {
    const s = SV(); const id = b.bossId; const n = Number(id.slice(1));
    await say({ boss: id }, BOSS_LINES[id][1]);
    s.bossBeat[id] = true; s.crystals = Math.max(s.crystals, n);
    Sound.se('levelup');
    await say(null, `${n}つめの 「数の石」を とりもどした！`);
    const cert = { n, boss: BOSSES[id].name, date: today(), grade: s.grade, name: s.name };
    s.certs.push(cert); buildMini(); updateHUD(); persist();
    await showCert(cert);
    if (n < 5) await say(null, n === 1 ? 'どこかで 岩が くずれる 音が した……。\n（ひがしの ふういんの 岩が ひらいた）' : n === 2 ? 'どこかで 岩が くずれる 音が した……。\n（さばくの きたの とうげが ひらいた）' : n === 3 ? 'どこかで 岩が くずれる 音が した……。\n（広場の にしの 岩が ひらいた）' : '魔王の 城の とびらが ひらいた！');
    if (n === 5) await ending();
  }
  async function defeat() {
    const b = S.battle; const s = SV(); b.phase = 'end';
    B.log.textContent = `${s.name}は たおれて しまった……`;
    Sound.music(null); await sleep(1400);
    endBattle('lose');
    await fade(true);
    s.hp = maxHp(); s.mp = maxMp();
    loadMap('home', 7, 2, 'down');
    await fade(false);
    await say('mom', '{name}、だいじょうぶ？ たおれて いたのを はこんで きたのよ。', 'まちがえた もんだいは 「きろく」の にがて ノートで れんしゅう できるわ。いっしょに がんばろうね。');
    updateHUD(); persist();
  }
  function endBattle(result) {
    B.root.hidden = true; S.battle = null; S.mode = 'map'; S.safe = 5;
    B.root.querySelectorAll('.dmg').forEach((d) => d.remove());
    $('view').classList.remove('shake', 'hurtFlash');
    if (S.region) { const m = S.region.music; Sound.music(null); Sound.music(m); }
    updateHUD(); persist();
    void result;
  }
  // バトルの 絵
  const sparks = [];
  function renderBattle(dt) {
    const b = S.battle; if (!b) return;
    const W = 912, H = 720, g = bctx;
    const col = BG[b.boss ? 5 : (S.region ? S.region.tier : 1)] || BG[1];
    const bg = b.boss && b.bossId !== 'b5' ? BG[b.tier] : col;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, bg[0]); gr.addColorStop(0.42, bg[1]); gr.addColorStop(0.43, bg[2]); gr.addColorStop(1, '#05060f');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // 光の つぶ
    g.save(); for (let i = 0; i < 24; i++) { const x = (i * 137 + S.t * 12 * (i % 3 + 1)) % W, y = (i * 71) % 280 + Math.sin(S.t + i) * 6; g.globalAlpha = 0.25 + 0.2 * Math.sin(S.t * 2 + i); g.fillStyle = '#fff6d6'; g.fillRect(x, y, 2, 2); } g.restore();
    // 地面の まる
    g.save(); g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(456, 262, 150, 26, 0, 0, Math.PI * 2); g.fill(); g.restore();
    const size = b.boss ? 125 : 95;
    let ox = 0, oy = 0, alpha = 1;
    if (b.anim.lunge > 0) { b.anim.lunge = Math.max(0, b.anim.lunge - dt * 3); oy = Math.sin(b.anim.lunge * Math.PI) * 40; }
    if (b.anim.flash > 0) { b.anim.flash = Math.max(0, b.anim.flash - dt); ox = Math.sin(S.t * 80) * 8 * b.anim.flash; }
    if (b.anim.die > 0) { b.anim.die += dt; alpha = Math.max(0, 1 - b.anim.die * 1.4); if (b.anim.die < 0.1) for (let i = 0; i < 40; i++) sparks.push({ x: 456, y: 200, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.8) * 500, l: 1, c: Math.random() < 0.5 ? '#ffd166' : '#ffffff' }); }
    if (alpha > 0) Art.drawMonster(g, b.enemy, 456 + ox, 200 + oy, size, S.t, { flash: b.anim.flash > 0.25, alpha });
    if (b.anim.slash > 0) {
      b.anim.slash = Math.max(0, b.anim.slash - dt * 3.5);
      const k = 1 - b.anim.slash; g.save(); g.lineCap = 'round';
      const n = b.anim.hitBig ? 3 : 1;
      for (let i = 0; i < n; i++) { g.strokeStyle = b.anim.hitBig ? `rgba(255,214,102,${b.anim.slash})` : `rgba(255,255,255,${b.anim.slash})`; g.lineWidth = 10 * b.anim.slash + 2; g.beginPath(); const off = (i - (n - 1) / 2) * 40; g.moveTo(330 + off, 70 + k * 30); g.lineTo(330 + off + 260 * Math.min(1, k * 2), 70 + 260 * Math.min(1, k * 2)); g.stroke(); }
      if (b.anim.hitBig && k < 0.2) for (let i = 0; i < 8; i++) sparks.push({ x: 456, y: 190, vx: (Math.random() - 0.5) * 400, vy: (Math.random() - 0.5) * 400, l: 0.7, c: '#ffd166' });
      g.restore();
    }
    for (let i = sparks.length - 1; i >= 0; i--) { const sp = sparks[i]; sp.l -= dt * 1.4; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 300 * dt; if (sp.l <= 0) { sparks.splice(i, 1); continue; } g.globalAlpha = sp.l; g.fillStyle = sp.c; g.fillRect(sp.x, sp.y, 4, 4); }
    g.globalAlpha = 1;
  }

  /* ---------------- メニュー ---------------- */
  const OV = $('overlay');
  function overlay(html, cls) {
    OV.className = cls || ''; OV.innerHTML = html; OV.hidden = false;
    return OV;
  }
  function closeOverlay() { OV.hidden = true; OV.innerHTML = ''; OV.className = ''; S.menuClose = null; }
  function openMenu(kind) {
    return new Promise((resolve) => {
      const prev = S.mode; S.mode = 'menu'; S.keys = {}; setPad(null);
      const close = () => { closeOverlay(); S.mode = prev === 'menu' ? 'map' : prev; updateHUD(); persist(); resolve(); };
      S.menuClose = close;
      MENUS[kind](close);
    });
  }
  function win(title, body, close) {
    const o = overlay(`<div class="win"><h2>${title}</h2><button class="close" aria-label="とじる">✕</button><div class="scroll">${body}</div></div>`);
    o.querySelector('.close').onclick = () => { Sound.se('cancel'); close(); };
    return o;
  }
  const MENUS = {
    items(close) {
      const s = SV();
      const draw = () => {
        const owned = Object.keys(s.items).filter((k) => s.items[k] > 0);
        const items = owned.length ? owned.map((k) => `<div class="item"><div class="nm">${ITEMS[k].name} ×${s.items[k]}<small>${ITEMS[k].desc}</small></div><button class="btn" data-use="${k}">つかう</button></div>`).join('') : '<p class="sub">どうぐを もっていない。みせで かえるよ。</p>';
        const eq = (arr, owned2, cur, type) => arr.filter((x) => owned2.includes(x.id)).map((x) => `<div class="item ${x.id === cur ? 'eq' : ''}"><div class="nm">${x.name}<small>${type === 'w' ? 'こうげき +' + x.atk : 'ぼうぎょ +' + x.def}</small></div>${x.id === cur ? '<span class="sub">そうびちゅう</span>' : `<button class="btn" data-eq="${type}:${x.id}">そうびする</button>`}</div>`).join('');
        const capes = CAPES.filter((c) => s.capes.includes(c.id)).map((c) => `<button class="btn ${c.id === s.cape ? 'sel' : ''}" data-cape="${c.id}"><span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${c.color};margin-right:6px;vertical-align:-1px"></span>${c.name}</button>`).join('');
        const o = win('もちもの', `
          <div class="stats"><div class="stat"><span>レベル</span><b>${s.level}</b></div><div class="stat"><span>こうげき力</span><b>${atk()}</b></div><div class="stat"><span>ぼうぎょ力</span><b>${def()}</b></div><div class="stat"><span>数の石</span><b>${s.crystals} / 5</b></div></div>
          <div class="sec">どうぐ</div><div class="list">${items}</div>
          <div class="sec">ぶき</div><div class="list">${eq(WEAPONS, s.weapons, s.weapon, 'w')}</div>
          <div class="sec">よろい</div><div class="list">${eq(ARMORS, s.armors, s.armor, 'a')}</div>
          <div class="sec">マント</div><div class="row">${capes}</div>`, close);
        o.querySelectorAll('[data-use]').forEach((b) => b.onclick = () => { const id = b.dataset.use; if (ITEMS[id].heal && s.hp >= maxHp()) { toast('HPは まんたんだよ'); return; } useItem(id); toast(`${ITEMS[id].name}を つかった！`); draw(); });
        o.querySelectorAll('[data-eq]').forEach((b) => b.onclick = () => { const [t, id] = b.dataset.eq.split(':'); if (t === 'w') s.weapon = id; else s.armor = id; Sound.se('ok'); draw(); });
        o.querySelectorAll('[data-cape]').forEach((b) => b.onclick = () => { s.cape = b.dataset.cape; Sound.se('ok'); updateHUD(); draw(); });
      };
      draw();
    },
    shop(close) {
      const s = SV();
      const draw = () => {
        const row = (name, desc, price, key, ok, note) => `<div class="item"><div class="nm">${name}<small>${desc}</small></div><div class="price">${price}G</div>${ok ? `<button class="btn" data-buy="${key}" ${s.gold < price ? 'disabled' : ''}>かう</button>` : `<span class="sub">${note}</span>`}</div>`;
        const items = Object.keys(ITEMS).filter((k) => ITEMS[k].price > 0).map((k) => row(ITEMS[k].name, ITEMS[k].desc + `（もっている：${s.items[k] || 0}）`, ITEMS[k].price, 'i:' + k, true));
        const gear = WEAPONS.filter((w) => w.price > 0).map((w) => s.weapons.includes(w.id) ? row(w.name, 'こうげき +' + w.atk, w.price, '', false, 'もっている') : row(w.name, 'こうげき +' + w.atk, w.price, 'w:' + w.id, s.crystals >= (w.need || 0), `数の石${w.need}こで 入荷`))
          .concat(ARMORS.filter((a) => a.price > 0).map((a) => s.armors.includes(a.id) ? row(a.name, 'ぼうぎょ +' + a.def, a.price, '', false, 'もっている') : row(a.name, 'ぼうぎょ +' + a.def, a.price, 'a:' + a.id, s.crystals >= (a.need || 0), `数の石${a.need}こで 入荷`)));
        const o = win('ぶきと どうぐの みせ', `<p class="sub" style="text-align:right">しょじ金：<b style="color:var(--gold2);font-size:22px">${s.gold}G</b></p><div class="sec">どうぐ</div><div class="list">${items.join('')}</div><div class="sec">そうび（かうと すぐ そうびするよ）</div><div class="list">${gear.join('')}</div>`, close);
        o.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
          const [t, id] = b.dataset.buy.split(':');
          const price = t === 'i' ? ITEMS[id].price : (t === 'w' ? WEAPONS : ARMORS).find((x) => x.id === id).price;
          if (s.gold < price) return;
          s.gold -= price; Sound.se('coin');
          if (t === 'i') s.items[id] = (s.items[id] || 0) + 1;
          if (t === 'w') { s.weapons.push(id); s.weapon = id; }
          if (t === 'a') { s.armors.push(id); s.armor = id; }
          updateHUD(); draw();
        });
      };
      draw();
    },
    medal(close) {
      const s = SV();
      const draw = () => {
        const rows = [
          { key: 'herb3', name: 'やくそう ×3', desc: 'HPを かいふく', cost: 1, owned: false },
          { key: 'elixir', name: 'ふしぎな しずく', desc: 'HPも MPも ぜんかいふく', cost: 2, owned: false },
          ...CAPES.filter((c) => c.medal).map((c) => ({ key: 'cape:' + c.id, name: c.name, desc: 'みための かわる マント', cost: c.medal, owned: s.capes.includes(c.id) })),
          { key: 'a4', name: 'ゆうしゃのよろい', desc: 'ぼうぎょ +10', cost: 10, owned: s.armors.includes('a4') },
          { key: 'w4', name: 'ひかりのつるぎ', desc: 'こうげき +15', cost: 15, owned: s.weapons.includes('w4') },
        ];
        const o = win('メダルの やかた', `<p class="sub" style="text-align:right">メダル：<b style="color:var(--gold2);font-size:22px">${s.medals}まい</b></p><p class="sub">まちがえずに モンスターを たおすと メダルが もらえることが あるよ。ボスを パーフェクトで たおすと 3まい！</p><div class="list">${rows.map((r) => `<div class="item"><div class="nm">${r.name}<small>${r.desc}</small></div><div class="price">${r.cost}まい</div>${r.owned ? '<span class="sub">もっている</span>' : `<button class="btn" data-x="${r.key}" data-c="${r.cost}" ${s.medals < r.cost ? 'disabled' : ''}>こうかん</button>`}</div>`).join('')}</div>`, close);
        o.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => {
          const k = b.dataset.x, c = Number(b.dataset.c); if (s.medals < c) return;
          s.medals -= c; Sound.se('item');
          if (k === 'herb3') s.items.herb = (s.items.herb || 0) + 3;
          else if (k === 'elixir') s.items.elixir = (s.items.elixir || 0) + 1;
          else if (k.startsWith('cape:')) { const id = k.slice(5); s.capes.push(id); s.cape = id; }
          else if (k === 'a4') { s.armors.push('a4'); s.armor = 'a4'; }
          else if (k === 'w4') { s.weapons.push('w4'); s.weapon = 'w4'; }
          toast('こうかん した！'); updateHUD(); draw();
        });
      };
      draw();
    },
    records(close) {
      const s = SV();
      const rate = s.solved ? Math.round(s.correct / s.solved * 100) : 0;
      const hrs = Math.floor(s.playSec / 3600), mins = Math.floor(s.playSec / 60) % 60;
      const grades = [...new Set([s.grade].concat(Object.keys(s.stats).map((id) => MD.ALL[id] && MD.ALL[id].grade).filter(Boolean)))].sort();
      const table = grades.map((g) => `<div class="sec">${g}年の 単元</div><table class="rec"><tr><th>単元</th><th>正かい / ちょうせん</th><th>正かいりつ</th><th></th></tr>${MD.UNITS[g].map((u) => {
        const st = s.stats[u.id]; if (!st) return `<tr><td>${u.name}</td><td class="sub">まだ</td><td></td><td></td></tr>`;
        const r = Math.round(st.c / st.t * 100);
        return `<tr><td>${u.name}</td><td>${st.c} / ${st.t}</td><td><div class="rbar"><i class="${r < 60 ? 'low' : r < 85 ? 'mid' : ''}" style="width:${r}%"></i></div></td><td>${r}%</td></tr>`;
      }).join('')}</table>`).join('');
      const days = Object.keys(s.days).sort().slice(-7).map((d) => `<div class="stat"><span>${d.slice(5).replace('-', '/')}</span><b style="font-size:20px">${s.days[d].c}/${s.days[d].t}</b></div>`).join('');
      const weak = s.weak.slice(0, 12).map((w) => `<div>${rich(w.p.text)}<small>こたえ：${rich(MD.answerText(w.p))}｜${w.p.unitName || ''}｜まちがい ${w.miss}回</small></div>`).join('');
      const certs = s.certs.map((c, i) => `<button class="btn" data-cert="${i}">📜 ${c.n}つめの 石（${c.date}）</button>`).join('');
      const o = win('きろく', `
        <div class="stats"><div class="stat"><span>といた もんだい</span><b>${s.solved}</b></div><div class="stat"><span>正かいりつ</span><b>${rate}%</b></div><div class="stat"><span>あそんだ 時間</span><b>${hrs ? hrs + '時間' : ''}${mins}分</b></div><div class="stat"><span>パーフェクト</span><b>${s.perfect}回</b></div></div>
        ${days ? `<div class="sec">さいきんの 7日（正かい / ちょうせん）</div><div class="stats" style="grid-template-columns:repeat(7,1fr)">${days}</div>` : ''}
        <div class="sec">にがて ノート（${s.weak.length}もん）</div>
        ${s.weak.length ? `<div class="row" style="margin-bottom:10px"><button class="btn primary" id="practice">にがて ノートで れんしゅう バトル</button><span class="sub">2回 正かいすると ノートから きえるよ</span></div><div class="weak">${weak}</div>` : '<p class="sub">にがての もんだいは ないよ。すばらしい！</p>'}
        ${table}
        ${certs ? `<div class="sec">しょうじょう</div><div class="row">${certs}</div>` : ''}`, close);
      const pb = o.querySelector('#practice');
      if (pb) pb.onclick = () => { close(); startBattle({ name: 'れんしゅう プルン', shape: 'slime', c1: '#6a4fb8', c2: '#c9b6ff' }, { tier: 1, practice: true }); S.battle.hp = S.battle.maxHp = Math.max(10, Math.min(s.weak.length, 6) * atk()); };
      o.querySelectorAll('[data-cert]').forEach((b) => b.onclick = async () => { await showCert(s.certs[Number(b.dataset.cert)]); MENUS.records(close); });
    },
    study(close) {
      const s = SV();
      let grade = s.grade, picked = s.units ? s.units.slice() : [];
      let modePick = !!(s.units && s.units.length);
      const draw = () => {
        const units = MD.UNITS[grade];
        const o = win('がくしゅう せってい', `
          <div class="sec">学年</div>
          <div class="row gradeBtns">${[1, 2, 3, 4, 5, 6].map((g) => `<button class="btn ${g === grade ? 'sel' : ''}" data-g="${g}">${g}年</button>`).join('')}</div>
          <div class="sec">もんだいの 出かた</div>
          <div class="row"><button class="btn ${!modePick ? 'sel' : ''}" data-m="0">おすすめ（ぼうけんに あわせて かわる）</button><button class="btn ${modePick ? 'sel' : ''}" data-m="1">単元を えらぶ</button></div>
          ${modePick ? `<p class="sub">れんしゅう したい 単元を えらんでね（いくつでも）。</p><div class="units">${units.map((u) => `<button class="unitBtn ${picked.includes(u.id) ? 'on' : ''}" data-u="${u.id}">${u.name}</button>`).join('')}</div>` : `<p class="sub">ぼうけんが すすむと、${grade}年の 単元が じゅんばんに 出てくるよ。前の 単元の ふくしゅうも まざるよ。</p><div class="units">${units.map((u, i) => `<div class="unitBtn" style="cursor:default">${i + 1}. ${u.name}</div>`).join('')}</div>`}
          <div class="row center" style="margin-top:18px"><button class="btn primary" id="ok">これで けってい</button></div>`, close);
        o.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { grade = Number(b.dataset.g); picked = []; Sound.se('cursor'); draw(); });
        o.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { modePick = b.dataset.m === '1'; Sound.se('cursor'); draw(); });
        o.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => { const id = b.dataset.u; picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.concat(id); Sound.se('cursor'); draw(); });
        o.querySelector('#ok').onclick = () => {
          if (modePick && !picked.length) { toast('単元を 1つ いじょう えらんでね'); return; }
          s.grade = grade; s.units = modePick ? picked : null; Sound.se('ok'); toast(`${grade}年の もんだいに したよ`); close();
        };
      };
      draw();
    },
    settings(close) {
      const draw = () => {
        const opt = (k, vals) => vals.map(([v, l]) => `<button class="btn ${SET[k] === v ? 'sel' : ''}" data-k="${k}" data-v="${v}">${l}</button>`).join('');
        const o = win('せってい', `
          <div class="setRow"><span>BGM（おんがく）</span><div class="row">${opt('bgm', [[true, 'オン'], [false, 'オフ']])}</div></div>
          <div class="setRow"><span>BGMの 大きさ</span><div class="row">${opt('vol', [[0.25, '小'], [0.5, '中'], [0.9, '大']])}</div></div>
          <div class="setRow"><span>こうかおん</span><div class="row">${opt('se', [[true, 'オン'], [false, 'オフ']])}</div></div>
          <div class="setRow"><span>文字の はやさ</span><div class="row">${opt('speed', [[1, 'ゆっくり'], [2, 'ふつう'], [3, 'はやい']])}</div></div>
          <div class="setRow"><span>タッチ用 ボタン</span><div class="row">${opt('touch', [['auto', 'じどう'], ['on', 'だす'], ['off', 'かくす']])}</div></div>
          <div class="setRow"><span>15分ごとの 目の 休けい</span><div class="row">${opt('eyeBreak', [[true, 'オン'], [false, 'オフ']])}</div></div>
          <div class="setRow"><span>モンスターの 出やすさ</span><div class="row">${opt('enc', [[1, 'ふつう'], [0.5, 'すくなめ']])}</div></div>
          <div class="setRow"><span>画面</span><div class="row"><button class="btn" id="fs">ぜんがめん きりかえ</button></div></div>
          <div class="row center" style="margin-top:20px"><button class="btn" id="toTitle">セーブして タイトルへ</button></div>`, close);
        o.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
          const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : isNaN(Number(v)) ? v : Number(v);
          SET[k] = v; saveSettings(); Sound.setBgm(SET.bgm, SET.vol); Sound.setSe(SET.se); applyTouch(); Sound.se('cursor'); draw();
        });
        o.querySelector('#fs').onclick = toggleFull;
        o.querySelector('#toTitle').onclick = () => { persist(); closeOverlay(); S.session = null; titleScreen(); };
      };
      draw();
    },
  };
  function toggleFull() {
    const el = document.documentElement;
    if (!document.fullscreenElement) { (el.requestFullscreen || el.webkitRequestFullscreen || (() => { })).call(el); }
    else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }

  /* ---------------- しょうじょう ---------------- */
  function showCert(c) {
    return new Promise((resolve) => {
      const kanji = ['', '一', '二', '三', '四', '五'][c.n];
      const d = c.date.split('-');
      const body = c.n === 5 ? `あなたは さんすうの ちからで 魔王ゼロを たおし、５つの 数の石を すべて とりもどして ナンバリア王国を すくいました。<br>その ゆうきと がんばりを たたえ、ここに しょうします。`
        : `あなたは さんすうの ちからで ${c.boss}を たおし、${kanji}つめの 数の石を とりもどしました。<br>よって その がんばりを たたえ、ここに しょうします。`;
      const o = overlay(`<div class="cert"><div class="certBtns"><button class="btn" id="cPrint">いんさつ</button><button class="btn primary" id="cOk">とじる</button></div>
        <h1>賞状</h1><div class="to">${esc(c.name)} どの</div><div class="body">${body}</div>
        <div class="seal">ナンバ<br>リア</div><div class="from">${d[0]}年${Number(d[1])}月${Number(d[2])}日<br>ナンバリア王国 国王</div></div>`);
      Sound.se('levelup');
      const prev = S.mode; S.mode = 'menu';
      o.querySelector('#cPrint').onclick = () => window.print();
      o.querySelector('#cOk').onclick = () => { closeOverlay(); S.mode = prev === 'menu' ? 'map' : prev; resolve(); };
    });
  }

  /* ---------------- お話の ページ ---------------- */
  function story(pages) {
    return new Promise((resolve) => {
      let i = 0; const prev = S.mode; S.mode = 'menu';
      const show = () => {
        const o = overlay(`<div class="story">${pages[i]}<div class="tap">タップ / Enter で つぎへ</div></div>`, 'title');
        o.onclick = next;
      };
      const next = () => { Sound.se('cursor'); i++; if (i >= pages.length) { document.removeEventListener('keydown', kd); OV.onclick = null; closeOverlay(); S.mode = prev === 'menu' ? 'map' : prev; resolve(); } else show(); };
      const kd = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } };
      document.addEventListener('keydown', kd);
      show();
    });
  }
  async function ending() {
    SV().cleared = true; persist();
    Sound.music('title');
    await story([
      '魔王ゼロは きえ、<br>５つの 数の石が かがやきを とりもどした。',
      'とけいは ふたたび 時を きざみ、<br>まちには ものさしと はかりと おかねが もどった。',
      `ナンバリアの 人びとは<br>さんすうの ゆうしゃ ${esc(SV().name)} の 名前を<br>いつまでも わすれなかった という。`,
      '<span style="font-size:40px;color:var(--gold2)">おめでとう！</span><br>これからも ぼうけんを つづけられるよ。<br>ちがう 学年や 単元にも ちょうせん してみよう！',
    ]);
    await warp('castle', 5, 3, 'up');
    updateHUD();
  }

  /* ---------------- じかん・休けい ---------------- */
  let sessionShown = false;
  function sessionTick(dt) {
    const se = S.session; if (!se) return;
    if (S.save && S.mode !== 'title') S.save.playSec += dt;
    se.elapsed += dt;
    const el = $('timer');
    const mm = Math.floor(se.elapsed / 60), ss = Math.floor(se.elapsed % 60);
    el.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}${se.limit ? ` / ${se.limit}分` : ''}`;
    el.classList.toggle('warn', !!se.limit && se.elapsed > se.limit * 60 - 120);
    if (S.mode !== 'map' || S.busy || S.p.moving) return;
    if (se.limit && se.elapsed >= se.limit * 60 && !sessionShown) { sessionShown = true; sessionEnd(); return; }
    if (SET.eyeBreak && se.elapsed >= se.nextBreak) { se.nextBreak = se.elapsed + 15 * 60; eyeBreak(); }
    se.autosave = (se.autosave || 0) + dt; if (se.autosave > 30) { se.autosave = 0; persist(); }
  }
  function eyeBreak() {
    S.mode = 'menu';
    let n = 20;
    const o = overlay(`<div class="win" style="width:640px"><div class="bigMsg"><div class="icon">🌳</div><h3>目を やすめよう</h3><p>まどの そとの とおくの けしきを<br>20びょう 見てみよう。</p><div class="count" id="cnt">20</div><button class="btn primary" id="go" disabled>ぼうけんに もどる</button></div></div>`);
    const iv = setInterval(() => { n--; const c = o.querySelector('#cnt'); if (c) c.textContent = Math.max(0, n); if (n <= 0) { clearInterval(iv); const g = o.querySelector('#go'); if (g) { g.disabled = false; g.focus(); } Sound.se('ok'); } }, 1000);
    o.querySelector('#go').onclick = () => { clearInterval(iv); closeOverlay(); S.mode = 'map'; };
  }
  function sessionEnd() {
    S.mode = 'menu'; persist();
    const se = S.session; const rate = se.solved ? Math.round(se.correct / se.solved * 100) : 0;
    const o = overlay(`<div class="win" style="width:700px"><div class="bigMsg"><div class="icon">🌙</div><h3>きょうの ぼうけんは ここまで！</h3>
      <p>きめた 時間に なったよ。よく がんばったね。</p>
      <div class="stats" style="grid-template-columns:repeat(3,1fr);margin:18px 0"><div class="stat"><span>といた もんだい</span><b>${se.solved}</b></div><div class="stat"><span>正かい</span><b>${se.correct}</b></div><div class="stat"><span>正かいりつ</span><b>${rate}%</b></div></div>
      <div class="row center"><button class="btn primary" id="end">セーブして おわる</button>${se.extended ? '' : '<button class="btn" id="more">あと 5分だけ</button>'}</div></div></div>`);
    o.querySelector('#end').onclick = () => { persist(); closeOverlay(); S.session = null; titleScreen(); };
    const m = o.querySelector('#more'); if (m) m.onclick = () => { se.extended = true; se.limit += 5; sessionShown = false; closeOverlay(); S.mode = 'map'; };
  }

  /* ---------------- タイトル ---------------- */
  let titleAnim = null;
  function titleScreen() {
    S.mode = 'title'; S.save = null; S.slot = -1; $('timer').textContent = '';
    $('dialog').hidden = true; B.root.hidden = true; S.battle = null; dState = null;
    Sound.music('title');
    const o = overlay(`<canvas id="titleCanvas" width="1280" height="720"></canvas>
      <div id="titleBox"><div class="logoSub">算数 R P G</div><div class="logo">ナンバリア冒険記</div><div class="logoEn">THE CHRONICLE OF NUMBARIA</div>
      <div class="titleBtns"><button class="btn primary" id="tStart">ぼうけんを はじめる</button><button class="btn" id="tFull">ぜんがめんで あそぶ</button></div></div>
      <div class="copy">1〜6年生の 63単元｜無料・登録なし・広告なし｜記録は この たんまつの 中だけに のこります</div>`, 'title');
    const tc = o.querySelector('#titleCanvas').getContext('2d');
    const glyphs = '0123456789+−×÷=%π√'.split('');
    const parts = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * 1280, y: Math.random() * 720, s: 14 + Math.random() * 30, v: 6 + Math.random() * 16, g: glyphs[i % glyphs.length], a: 0.05 + Math.random() * 0.12 }));
    cancelAnimationFrame(titleAnim);
    let last = performance.now();
    const loop = (now) => {
      if (S.mode !== 'title' || !document.getElementById('titleCanvas')) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      tc.clearRect(0, 0, 1280, 720);
      for (let i = 0; i < 90; i++) { const x = (i * 211) % 1280, y = (i * 97) % 720; tc.globalAlpha = 0.3 + 0.3 * Math.sin(now / 700 + i); tc.fillStyle = '#cfe0ff'; tc.fillRect(x, y, 1.5, 1.5); }
      parts.forEach((p) => { p.y -= p.v * dt; if (p.y < -40) { p.y = 760; p.x = Math.random() * 1280; } tc.globalAlpha = p.a; tc.fillStyle = '#f3d98b'; tc.font = `700 ${p.s}px "Hiragino Mincho ProN","Yu Mincho",serif`; tc.fillText(p.g, p.x, p.y); });
      tc.globalAlpha = 1;
      titleAnim = requestAnimationFrame(loop);
    };
    titleAnim = requestAnimationFrame(loop);
    o.querySelector('#tStart').onclick = () => { Sound.unlock(); Sound.se('ok'); slotScreen(); };
    o.querySelector('#tFull').onclick = () => { Sound.unlock(); toggleFull(); };
  }
  function slotScreen() {
    const slots = [0, 1, 2].map(loadSlot);
    const o = overlay(`<div class="win" style="width:820px"><h2>ぼうけんの きろく</h2><div class="slots">${slots.map((s, i) => s ? `
      <div class="row" style="flex-wrap:nowrap"><button class="slot" data-i="${i}"><span class="num">${i + 1}</span><canvas width="16" height="18" data-face="${i}"></canvas><div class="info"><b>${esc(s.name)}</b>　Lv ${s.level}　<span class="sub">${s.grade}年</span><div class="meta">数の石 ${'◆'.repeat(s.crystals)}${'◇'.repeat(5 - s.crystals)}　｜　あそんだ 時間 ${Math.floor(s.playSec / 60)}分　｜　${new Date(s.updated).toLocaleDateString('ja-JP')}</div></div></button>
      <button class="btn danger slotDel" data-del="${i}">けす</button></div>` : `<button class="slot empty" data-new="${i}"><span class="num">${i + 1}</span>＋ あたらしく はじめる</button>`).join('')}</div>
      <div class="row center" style="margin-top:16px"><button class="btn" id="back">もどる</button></div></div>`, 'title');
    o.querySelectorAll('[data-face]').forEach((c) => { const s = slots[Number(c.dataset.face)]; const look = Object.assign({}, LOOK.hero, { cape: (CAPES.find((x) => x.id === s.cape) || CAPES[0]).color }); c.getContext('2d').drawImage(Art.person(look, 'down', 0), 0, 0); });
    o.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { Sound.se('ok'); S.slot = Number(b.dataset.i); S.save = slots[S.slot]; timeScreen(false); });
    o.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => { Sound.se('ok'); newGameScreen(Number(b.dataset.new)); });
    o.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
      const i = Number(b.dataset.del);
      const c = overlay(`<div class="win" style="width:620px"><div class="bigMsg"><h3>${i + 1}ばんの きろくを けす？</h3><p>けすと もとに もどせません。</p><div class="row center"><button class="btn danger" id="y">けす</button><button class="btn" id="n">やめる</button></div></div></div>`, 'title');
      c.querySelector('#y').onclick = () => { localStorage.removeItem(SKEY + i); Sound.se('cancel'); slotScreen(); };
      c.querySelector('#n').onclick = () => slotScreen();
    });
    o.querySelector('#back').onclick = () => titleScreen();
  }
  function newGameScreen(slot) {
    let grade = 3;
    const o = overlay(`<div class="win" style="width:820px"><h2>あたらしい ぼうけん</h2>
      <div class="sec">ゆうしゃの なまえ（6文字まで）</div>
      <div class="row center"><input class="nameIn" id="nm" maxlength="6" value="ゆうしゃ" autocomplete="off"></div>
      <p class="sub" style="text-align:center">ほんとうの なまえ では なく、ニックネームが おすすめだよ。</p>
      <div class="sec">きみの 学年</div>
      <div class="row center gradeBtns">${[1, 2, 3, 4, 5, 6].map((g) => `<button class="btn ${g === grade ? 'sel' : ''}" data-g="${g}">${g}年</button>`).join('')}</div>
      <p class="sub" style="text-align:center">学年は あとで 「がくしゅう」から かえられるよ。</p>
      <div class="row center" style="margin-top:14px"><button class="btn" id="back">もどる</button><button class="btn primary" id="go">この なまえで はじめる</button></div></div>`, 'title');
    const nm = o.querySelector('#nm');
    nm.addEventListener('keydown', (e) => e.stopPropagation());
    o.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { grade = Number(b.dataset.g); o.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('sel', x === b)); Sound.se('cursor'); });
    o.querySelector('#back').onclick = () => slotScreen();
    o.querySelector('#go').onclick = () => {
      const name = (nm.value || '').trim().slice(0, 6) || 'ゆうしゃ';
      S.slot = slot; S.save = newSave(name, grade); writeSlot(slot, S.save); Sound.se('ok'); timeScreen(true);
    };
  }
  function timeScreen(isNew) {
    const o = overlay(`<div class="win" style="width:820px"><h2>きょうは 何分 あそぶ？</h2>
      <p class="sub" style="text-align:center">じかんに なったら おしらせ するよ。じぶんで きめて まもろう！</p>
      <div class="row center" style="margin:22px 0">${[10, 15, 20, 30, 45].map((m) => `<button class="btn" style="width:120px;font-size:24px" data-m="${m}">${m}分</button>`).join('')}<button class="btn" style="font-size:20px" data-m="0">きめない</button></div>
      <div class="row center"><button class="btn" id="back">もどる</button></div></div>`, 'title');
    o.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { Sound.se('ok'); startSession(Number(b.dataset.m), isNew); });
    o.querySelector('#back').onclick = () => slotScreen();
  }
  async function startSession(limit, isNew) {
    S.session = { limit, elapsed: 0, solved: 0, correct: 0, extended: false, nextBreak: 15 * 60 };
    sessionShown = false;
    closeOverlay();
    const s = SV();
    s.hp = clamp(s.hp, 1, maxHp()); s.mp = clamp(s.mp, 0, maxMp());
    if (isNew || !s.intro) {
      await story([
        'むかし むかし、<br>「数」の ちからで さかえた 王国が あった。<br>その 名は ナンバリア。',
        '王国の まもりは、５つの 「数の石」。<br>石が あるから、人びとは とけいで 時を はかり、<br>ものさしで 長さを はかることが できた。',
        'ある 夜、魔王 ゼロが あらわれ、<br>５つの 石を うばって しまった。<br>「すべての 数を ゼロに してやる！」',
        `そして 朝――。<br>ひとりの 子どもが 目を さます。<br>その 名は ${esc(s.name)}。`,
      ]);
    }
    S.mode = 'map';
    loadMap(s.map || 'home', s.x, s.y, s.dir);
    updateHUD();
    if (!s.intro) { S.busy = true; await TALK.mom(); S.busy = false; }
    else toast(`おかえり、${s.name}！`);
  }

  /* ---------------- ループ ---------------- */
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (S.mode !== 'title' && S.save) {
      update(dt);
      if (S.tiles) render();
      if (S.battle) renderBattle(dt);
    }
    requestAnimationFrame(frame);
  }
  Sound.setBgm(SET.bgm, SET.vol); Sound.setSe(SET.se);
  document.addEventListener('pointerdown', () => Sound.unlock(), { once: false, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  window.addEventListener('pagehide', persist);
  titleScreen();
  requestAnimationFrame(frame);

  // テスト用（ブラウザの コンソールから）
  window.__NB = { S, startBattle, randomEnemy, loadMap, persist, MENUS, openMenu };
})();
