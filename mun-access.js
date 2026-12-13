/* =====================================================================
   むん先生の学習クエスト　見やすさ・読み上げキット（mun-access.js）  v1.1  2026.12
   ---------------------------------------------------------------------
   ■ できること
   1) トップページの「環境設定」で決めた見やすさを、アプリの中でも使います。
        ・文字の大きさ（mun_font_scale）
        ・UDフォント（mun_ud_font）
        ・ハイコントラスト（mun_hc_mode）
      設定がふつうのまま（文字の大きさ 1.0・オフ）のときは、アプリには何もしません。
   2) 読み上げを聞きとりやすくします（サイト全体）。
        ・この端末に入っている声から、いちばん質のよい日本語・英語の声を自動でえらびます
        ・「3×4＝12」「5cm」「1つ」「★」「絵文字」などを、正しい読み方にかえてから読みます
        ・文ごとに区切って読むので、長い文でもとちゅうで止まりません
        ・日本語の中の英語は、英語の声で読みます
        ・ふりがな（ルビ）があるところは、ふりがなの読み方で読みます
        ・アプリが自分で読み上げるとき（英単語アプリなど）も、声と読み方をよくします
      トップページの環境設定に「読み上げの声と速さ」がふえます（声・速さ・ためしに聞く）。

   ■ 通信はしません
     読み上げは、この端末（ブラウザ）の中に入っている声だけを使います。
     （インターネットの向こうで読む声は、この端末に声が1つもないときだけ使います。今までと同じです）

   ■ 保存の場所（この端末の中だけ）
     読むだけ：mun_font_scale / mun_ud_font / mun_hc_mode（トップページと共通。書きかえません）
     あたらしく使う：mun_tts_voice（えらんだ声）／ mun_tts_rate（読み上げの速さ）
     コイン・レベルなどの記録には、いっさいさわりません。

   ■ 入れ方
     mun-link.js を入れているアプリ：何もしなくてOK（mun-link.js が自動で読みこみます）
     それ以外のアプリ：</body> の直前に次の1行（access_tsuika.bat で一括で入れられます）
       <script src="/mun-access.js"></script>
   ===================================================================== */
(function () {
  'use strict';
  if (window.MunAccess) return;

  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var D = document, H = D.documentElement;
  function isTop() { return !!D.getElementById('settings-modal'); }

  /* =====================================================================
     1. 見やすさの設定をアプリの中でも使う
     ===================================================================== */
  var UD_FONTS = "'BIZ UDPGothic','BIZ UDゴシック','BIZ UDGothic','UD デジタル 教科書体 NP-R','UD Digi Kyokasho NP-R','Hiragino Maru Gothic ProN','Hiragino Sans','Meiryo',sans-serif";
  function addStyle() {
    if (D.getElementById('mqa-style')) return;
    var st = D.createElement('style'); st.id = 'mqa-style';
    st.textContent =
      'html.mqa-ud body,html.mqa-ud body :not(i):not(svg):not(code):not(pre):not(kbd):not([class*="fa-"]):not([class^="fa"]):not([class*="icon"]):not([class*="material"]){font-family:' + UD_FONTS + '!important}' +
      'html.mqa-hc{filter:contrast(1.3) saturate(1.1)}' +
      'html.mqa-hc ::placeholder{opacity:1!important}' +
      '.mqa-reading{outline:3px dashed #fbbf24!important;outline-offset:3px!important;border-radius:6px}' +
      '@media print{html.mqa-hc{filter:none}.mqa-reading{outline:none!important}}';
    (D.head || H).appendChild(st);
  }

  var scale = 1, marked = [], mo = null, pending = [], pendTimer = 0, busy = false;
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1, IFRAME: 1, IMG: 1, BR: 1, HR: 1, svg: 1, SVG: 1, OBJECT: 1, EMBED: 1, HEAD: 1, META: 1, LINK: 1, TITLE: 1 };
  var FORM = { INPUT: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1 };
  var MAX_ELEMENTS = 5000;          // これより多い画面では、細かい調整はしない（重くならないように）

  function readScale() { var s = parseFloat(LS.get('mun_font_scale')); return (s > 0.5 && s < 3) ? Math.round(s * 100) / 100 : 1; }

  function hasText(el) {
    if (FORM[el.tagName]) return true;
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true;
    return false;
  }
  function inSkipped(el) {
    for (var p = el; p && p !== D.body; p = p.parentNode) { if (SKIP[p.tagName] || (p.namespaceURI && p.namespaceURI !== 'http://www.w3.org/1999/xhtml')) return true; }
    return false;
  }
  function collect(root, out) {
    if (!root || root.nodeType !== 1 || SKIP[root.tagName] || inSkipped(root)) return;
    if (hasText(root)) out.push(root);
    var all = root.getElementsByTagName('*');
    for (var i = 0; i < all.length && out.length <= MAX_ELEMENTS; i++) {
      var el = all[i];
      if (SKIP[el.tagName] || el.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
      if (hasText(el) && !inSkipped(el)) out.push(el);
    }
  }
  function px(el) { return parseFloat(getComputedStyle(el).fontSize) || 0; }

  /* もとにもどす（アプリが自分で書きかえたところは、アプリの値をのこす） */
  function unmarkEl(el) {
    var m = el.__mqa; if (!m) return;
    if (el.style.fontSize === m.val) el.style.fontSize = m.orig;
    el.__mqa = null;
  }
  function restoreAll() {
    for (var i = 0; i < marked.length; i++) unmarkEl(marked[i]);
    marked = [];
    setRoot(false); H.__mqaRoot = null;
  }
  function setRoot(on) {
    if (!H.__mqaRoot) H.__mqaRoot = { orig: H.style.getPropertyValue('font-size'), pri: H.style.getPropertyPriority('font-size') };
    var r = H.__mqaRoot;
    H.style.removeProperty('font-size'); if (r.orig) H.style.setProperty('font-size', r.orig, r.pri);
    if (!on) return;
    var base = px(H) || 16;
    H.style.setProperty('font-size', (base * scale).toFixed(2) + 'px', 'important');
    r.val = H.style.getPropertyValue('font-size');
  }
  /* rem（ページの基準の大きさ）でかかれた文字は、基準を大きくするだけで大きくなる。
     px でかかれた文字は、基準を大きくしてもかわらないので、1つずつ大きくする。
     （いったん全部もとにもどしてから、はかりなおすので、2重に大きくなることはありません） */
  function scaleList(extra) {
    var list = [], i;
    for (i = 0; i < marked.length; i++) {
      var el0 = marked[i], m = el0.__mqa; if (!m || !el0.isConnected) continue;
      if (el0.style.fontSize === m.val) el0.style.fontSize = m.orig; else m.orig = el0.style.fontSize;   // アプリが書きかえていたら、それをもとの値にする
      list.push(el0);
    }
    for (i = 0; i < extra.length; i++) if (!extra[i].__mqa && list.indexOf(extra[i]) < 0) list.push(extra[i]);
    setRoot(false);
    var before = list.map(px);
    setRoot(true);
    var after = list.map(px);
    marked = [];
    for (var j = 0; j < list.length; j++) {
      var el = list[j], orig = el.__mqa ? el.__mqa.orig : el.style.fontSize;
      if (before[j] > 0 && Math.abs(after[j] - before[j]) < 0.25) {          // 基準を大きくしても、かわらなかった文字
        el.style.fontSize = (before[j] * scale).toFixed(2) + 'px';
        el.__mqa = { orig: orig, val: el.style.fontSize }; marked.push(el);
      } else el.__mqa = null;
    }
  }
  function applyScale() {
    busy = true;
    try {
      restoreAll();
      scale = readScale();
      if (scale === 1 || !D.body) { unwatch(); return; }
      var list = []; collect(D.body, list);
      if (list.length > MAX_ELEMENTS) setRoot(true); else scaleList(list);
      if (!lightMode) watch();
    } finally { if (mo) mo.takeRecords(); if (rootMo) rootMo.takeRecords(); busy = false; }
  }
  /* ゲームなどで画面がたえず書きかわるとき（10秒に15回より多い）は、見はりをやめる（重くならないように） */
  var flushLog = [], lightMode = false;
  function goLight() { lightMode = true; unwatch(); }   // いまの大きさはそのまま。これからふえる文字の調整だけやめる
  function flushPending() {
    pendTimer = 0;
    if (scale === 1 || !pending.length || lightMode) { pending = []; return; }
    var now = Date.now(); flushLog.push(now); while (flushLog.length && now - flushLog[0] > 10000) flushLog.shift();
    if (flushLog.length > 15) { goLight(); return; }
    var roots = pending; pending = [];
    if (roots.indexOf(D.body) >= 0) { applyScale(); return; }
    var list = [];
    roots.forEach(function (n) { if (n.isConnected) collect(n, list); });
    if (list.length + marked.length > MAX_ELEMENTS) { applyScale(); return; }
    busy = true; try { scaleList(list); } finally { if (mo) mo.takeRecords(); if (rootMo) rootMo.takeRecords(); busy = false; }
  }
  function watch() {
    if (mo || !window.MutationObserver || !D.body) return;
    mo = new MutationObserver(function (recs) {
      if (busy || scale === 1) return;
      for (var k = 0; k < recs.length; k++) {
        var r = recs[k];
        if (r.type === 'childList') {
          if (r.target && r.target.nodeType === 1 && pending.indexOf(r.target) < 0) pending.push(r.target);
          for (var i = 0; i < r.addedNodes.length; i++) if (r.addedNodes[i].nodeType === 1) pending.push(r.addedNodes[i]);
        } else if (r.type === 'attributes' && r.target.__mqa && r.target.style.fontSize !== r.target.__mqa.val) pending.push(r.target);
      }
      if (pending.length > 1500) pending = [D.body];
      if (!pendTimer) pendTimer = setTimeout(flushPending, 400);
    });
    mo.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    // アプリが自分で「文字の大きさ」をかえたとき（係アプリなど）は、アプリの大きさをもとにして、かけ算しなおす
    rootMo = new MutationObserver(function () {
      var r = H.__mqaRoot;
      if (busy || scale === 1 || !r || H.style.getPropertyValue('font-size') === r.val) return;
      r.orig = H.style.getPropertyValue('font-size'); r.pri = H.style.getPropertyPriority('font-size'); r.val = null;
      clearTimeout(rootT); rootT = setTimeout(applyScale, 120);
    });
    rootMo.observe(H, { attributes: true, attributeFilter: ['style'] });
  }
  var rootMo = null, rootT = 0;
  function unwatch() { if (mo) { mo.disconnect(); mo = null; } if (rootMo) { rootMo.disconnect(); rootMo = null; } pending = []; }
  function applyClasses() {
    H.classList.toggle('mqa-ud', LS.get('mun_ud_font') === 'true');
    H.classList.toggle('mqa-hc', LS.get('mun_hc_mode') === 'true');
  }
  var rsT = 0;
  function initDisplay() {
    if (isTop()) return;                     // トップページは、もとからある設定がはたらく
    addStyle(); applyClasses(); applyScale();
    var lastW = innerWidth;
    addEventListener('resize', function () {   // スマホでスクロールしたとき（アドレスバーの出し入れ）は、はかりなおさない
      if (scale === 1 || Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; clearTimeout(rsT); rsT = setTimeout(applyScale, 350);
    });
    addEventListener('storage', function (e) {   // べつのタブで設定をかえたとき
      if (e.key === 'mun_ud_font' || e.key === 'mun_hc_mode') applyClasses();
      if (e.key === 'mun_font_scale') applyScale();
    });
    // フォントやアプリの画面の用意がおわってから、もう一度
    addEventListener('load', function () { if (scale !== 1) setTimeout(applyScale, 300); });
  }

  /* =====================================================================
     2. 読み上げ
     ===================================================================== */
  var synth = window.speechSynthesis || null;
  var RATES = { slow: 0.75, normal: 0.95, fast: 1.2 };
  function rate() { return RATES[LS.get('mun_tts_rate')] || RATES.normal; }
  var voices = [];
  function loadVoices() { try { voices = (synth && synth.getVoices()) || []; } catch (e) { voices = []; } return voices; }
  if (synth) { loadVoices(); try { synth.addEventListener('voiceschanged', loadVoices); } catch (e) {} }

  function vlang(v) { return String(v.lang || '').replace('_', '-').toLowerCase(); }
  function score(v, lang) {
    var L = lang.toLowerCase(), vl = vlang(v), s = 0, n = (v.name || '') + ' ' + (v.voiceURI || '');
    if (vl === L) s += 10; else if (vl.slice(0, 2) === L.slice(0, 2)) s += 6; else return -1;
    if (v.localService !== false) s += 100;                                    // この端末の中の声（通信しない）
    if (/premium|プレミアム/i.test(n)) s += 40;
    else if (/enhanced|拡張|高品質|neural|natural|ニューラル/i.test(n)) s += 30;
    if (L.slice(0, 2) === 'ja') {
      if (/o-?ren/i.test(n)) s += 12; else if (/kyoko/i.test(n)) s += 11; else if (/nanami/i.test(n)) s += 11;
      else if (/hattori/i.test(n)) s += 8; else if (/haruka/i.test(n)) s += 7; else if (/sayaka|ayumi/i.test(n)) s += 5; else if (/ichiro/i.test(n)) s += 4;
    } else if (L.slice(0, 2) === 'en') {
      if (/samantha|ava|zoe|allison|aria|jenny|libby|sonia/i.test(n)) s += 10; else if (/zira|karen|daniel|moira|tessa/i.test(n)) s += 6;
      if (vl === 'en-us') s += 3; else if (vl === 'en-gb') s += 2;
    }
    if (/google/i.test(n)) s += 5;
    if (/espeak|compact|eloquence|novelty|bad news|bells|bubbles|cellos|whisper|zarvox|trinoids|organ|boing|jester|superstar|wobble|albert|bahh|fred|junior|ralph|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy/i.test(n)) s -= 60;
    if (v.default) s += 2;
    return s;
  }
  function chosenVoice() {
    var id = LS.get('mun_tts_voice'); if (!id) return null;
    var vs = loadVoices(); for (var i = 0; i < vs.length; i++) if (vs[i].voiceURI === id || vs[i].name === id) return vs[i];
    return null;
  }
  function bestVoice(lang) {
    lang = lang || 'ja-JP';
    if (/^ja/i.test(lang)) { var c = chosenVoice(); if (c) return c; }
    var vs = loadVoices(), best = null, bs = -1;
    for (var i = 0; i < vs.length; i++) { var s = score(vs[i], lang); if (s > bs) { bs = s; best = vs[i]; } }
    return bs >= 0 ? best : null;
  }
  function localVoices(prefix) {
    return loadVoices().filter(function (v) { return vlang(v).slice(0, 2) === prefix && v.localService !== false; })
      .sort(function (a, b) { return score(b, prefix === 'ja' ? 'ja-JP' : 'en-US') - score(a, prefix === 'ja' ? 'ja-JP' : 'en-US'); });
  }

  /* ---------- 読み方をととのえる（日本語） ---------- */
  var UNITS = [
    ['km²', 'へいほうキロメートル'], ['cm²', 'へいほうセンチメートル'], ['mm²', 'へいほうミリメートル'], ['m²', 'へいほうメートル'],
    ['cm³', 'りっぽうセンチメートル'], ['m³', 'りっぽうメートル'], ['km2', 'へいほうキロメートル'], ['cm2', 'へいほうセンチメートル'], ['m2', 'へいほうメートル'],
    ['cm3', 'りっぽうセンチメートル'], ['m3', 'りっぽうメートル'],
    ['㎢', 'へいほうキロメートル'], ['㎠', 'へいほうセンチメートル'], ['㎡', 'へいほうメートル'], ['㎤', 'りっぽうセンチメートル'], ['㎥', 'りっぽうメートル'],
    ['㎞', 'キロメートル'], ['㎝', 'センチメートル'], ['㎜', 'ミリメートル'], ['㎏', 'キログラム'], ['㎎', 'ミリグラム'], ['㍑', 'リットル'], ['ℓ', 'リットル'], ['㎗', 'デシリットル'], ['㎖', 'ミリリットル'],
    ['km', 'キロメートル'], ['cm', 'センチメートル'], ['mm', 'ミリメートル'], ['kg', 'キログラム'], ['mg', 'ミリグラム'],
    ['kL', 'キロリットル'], ['kl', 'キロリットル'], ['dL', 'デシリットル'], ['dl', 'デシリットル'], ['mL', 'ミリリットル'], ['ml', 'ミリリットル'],
    ['ha', 'ヘクタール'], ['m', 'メートル'], ['g', 'グラム'], ['L', 'リットル'], ['t', 'トン'], ['a', 'アール']
  ];
  var NUM_TSU = { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ' };
  var EMOJI_RE = null;
  try { EMOJI_RE = new RegExp('[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\u{1F3FB}-\\u{1F3FF}\\uFE0F\\u200D\\u20E3]', 'gu'); } catch (e) { EMOJI_RE = /[☀-➿️‍⃣]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF]/g; }
  var NUM = '(\\d+(?:\\.\\d+)?)';
  function normalizeJa(t) {
    t = String(t == null ? '' : t);
    t = t.replace(/[\uE000-\uF8FF]/g, ' ');                            // アイコンの文字（Font Awesome など）
    t = t.replace(EMOJI_RE, ' ');                                      // 絵文字
    t = t.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); });
    t = t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');                       // 1,000 → 1000
    t = t.replace(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/g, function (m, y, mo, d) { return y + '年' + (+mo) + '月' + (+d) + '日'; });
    t = t.replace(/(\d{1,2}):(\d{2})(?!\d)/g, function (m, h, mm) { return h + '時' + (mm === '00' ? '' : (+mm) + '分'); });
    // 計算の記号（数・□・( ) のあいだ）
    var OPD = '(\\d+(?:\\.\\d+)?|[□◻▢■?？]|[)）])';
    t = t.replace(new RegExp(OPD + '\\s*[×✕✖＊*]\\s*', 'g'), '$1かける');
    t = t.replace(/(\d+)\s*／\s*(\d+)/g, '$2ぶんの$1');                // 3／4 → 4ぶんの3（分数）
    t = t.replace(new RegExp(OPD + '\\s*[÷]\\s*', 'g'), '$1わる');
    t = t.replace(new RegExp(OPD + '\\s*[+＋]\\s*', 'g'), '$1たす');
    t = t.replace(new RegExp(OPD + '\\s*[-−－ー](?=\\s*(?:\\d|[□◻▢■?？(（]))', 'g'), '$1ひく');
    t = t.replace(/\s*[=＝]\s*/g, 'は');
    t = t.replace(/[□◻▢]/g, 'しかく').replace(/[◯○〇]/g, 'まる').replace(/[×✕✖]/g, 'ばつ').replace(/[△]/g, 'さんかく');
    t = t.replace(/(\d)\s*[～〜~]\s*(?=\d)/g, '$1から');
    t = t.replace(/(\d)\s*[%％]/g, '$1パーセント').replace(/(\d)\s*℃/g, '$1ど');
    // 単位（数のすぐあと。英語の言葉の一部はさわらない）
    UNITS.forEach(function (u) {
      var esc = u[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      t = t.replace(new RegExp(NUM + '\\s*' + esc + '(?![A-Za-z²³0-9])', 'g'), '$1' + u[1]);
    });
    t = t.replace(/(^|[^\d])([1-9])\s*つ/g, function (m, a, n) { return a + NUM_TSU[n]; });
    t = t.replace(/(^|[^\d])1\s*人/g, '$1ひとり').replace(/(^|[^\d])2\s*人/g, '$1ふたり');
    t = t.replace(/(\d)\s*C(?![A-Za-z])/g, '$1コイン').replace(/\bEXP\b/g, 'けいけんち').replace(/\bLv\.?\s*/g, 'レベル');
    t = t.replace(/[★☆✦✧✩✪✫✬✭✮✯✰✱✲✳✴✵✶✷✸✹✺✻✼✽✾✿❀❁❂❃❄❅❆❇❈❉❊❋♪♫♬♩◆◇■●◎▶▷◀◁▲△▼▽►◄※＊・•●]/g, ' ');
    t = t.replace(/[→⇒➡←⇐↑↓⇔↔]/g, '、').replace(/[…‥]+/g, '、');
    t = t.replace(/[「」『』【】〔〕［］\[\]〈〉《》]/g, ' ');
    t = t.replace(/[ \t　]+/g, ' ').replace(/ *\n */g, '\n').trim();
    return t;
  }

  /* ---------- 区切る（文ごと・日本語と英語） ---------- */
  var JA_RE = /[぀-ヿ㐀-鿿ｦ-ﾟ]/;
  var EN_RUN = /[A-Za-z][A-Za-z'’\-]*(?:[\s,.!?;:"“”]+[A-Za-z][A-Za-z'’\-]*)*[.!?]?/g;
  function isEnglishRun(s) { var w = s.match(/[A-Za-z]+/g) || []; return /[a-z]/.test(s) && w.join('').length >= 2 && !(w.length === 1 && w[0].length <= 1); }
  function splitLong(s, max) {
    var out = [];
    String(s).replace(/([。．！？!?])/g, '$1\n').split('\n').forEach(function (part) {
      part = part.trim(); if (!part) return;
      while (part.length > max) {
        var cut = -1, cands = '、，, 　';
        for (var i = max; i > max * 0.4; i--) { if (cands.indexOf(part.charAt(i)) >= 0) { cut = i + 1; break; } }
        if (cut < 0) cut = max;
        out.push(part.slice(0, cut).trim()); part = part.slice(cut).trim();
      }
      if (part) out.push(part);
    });
    return out;
  }
  var HAS_WORD = /[A-Za-z0-9぀-ヿ㐀-鿿가-힯一-鿿]/;
  function chunks(text, baseLang) {
    text = String(text || '');
    var out = [];
    function push(t, lang) {
      splitLong(t, lang === 'ja-JP' ? 90 : 180).forEach(function (p) {
        if (!HAS_WORD.test(p)) return;                                      // 記号だけのところは読まない
        var prev = out[out.length - 1];
        if (prev && prev.lang === lang && prev.text.length + p.length < 40 && !/[。！？!?.]$/.test(prev.text)) prev.text += (lang === 'ja-JP' ? '、' : ' ') + p;
        else out.push({ text: p, lang: lang });
      });
    }
    var ja = /^ja/i.test(baseLang || '');
    // 日本語がひとつもない英語の文 → ぜんぶ英語の声
    if (!JA_RE.test(text) && /[a-z]/.test(text) && !ja) { push(text.replace(/[ \t]+/g, ' '), 'en-US'); return out; }
    text = normalizeJa(text);
    var last = 0, m;
    EN_RUN.lastIndex = 0;
    while ((m = EN_RUN.exec(text))) {
      if (!isEnglishRun(m[0])) continue;
      if (m.index > last) push(text.slice(last, m.index), 'ja-JP');
      push(m[0], 'en-US'); last = m.index + m[0].length;
    }
    if (last < text.length) push(text.slice(last), 'ja-JP');
    return out;
  }

  /* ---------- 読む ---------- */
  var run = 0, readingEl = null;
  function mark(el) { unmark(); if (el && el.classList) { addStyle(); readingEl = el; el.classList.add('mqa-reading'); } }
  function unmark() { if (readingEl) { readingEl.classList.remove('mqa-reading'); readingEl = null; } }
  function stop() { run++; unmark(); try { if (synth && (synth.speaking || synth.pending)) synth.cancel(); } catch (e) {} }   // 読んでいないときに cancel すると、つぎの声が出ないブラウザがある
  function speak(text, opt) {
    opt = opt || {};
    if (!synth || !window.SpeechSynthesisUtterance) return false;
    var list = chunks(String(text || '').slice(0, opt.max || 1200), opt.lang);
    stop();
    if (!list.length) return false;
    var my = ++run, i = 0, r = opt.rate || rate();
    if (opt.el) mark(opt.el);
    function next() {
      if (my !== run) return;
      if (i >= list.length) { unmark(); if (opt.onend) try { opt.onend(); } catch (e) {} return; }
      var c = list[i++], u = new SpeechSynthesisUtterance(c.text), v = bestVoice(c.lang);
      u.__mqa = 1; u.lang = v ? String(v.lang).replace('_', '-') : c.lang; if (v) u.voice = v;
      u.rate = c.lang === 'en-US' ? Math.max(0.6, r * 0.95) : r; u.pitch = 1;
      var done = false, t0 = Date.now(), iv = 0;
      var fin = function () { if (done) return; done = true; clearInterval(iv); next(); };
      u.onend = fin; u.onerror = fin;
      // まれに「おわった」の合図がこないブラウザがあるので、読みおわったのを見て次へ
      iv = setInterval(function () { if (my !== run) { clearInterval(iv); return; } if (Date.now() - t0 > 1500 && !synth.speaking && !synth.pending) fin(); }, 500);
      origSpeak(u);
    }
    next();                 // iPad では、さわった直後に読みはじめないと声が出ないので、すぐ読む
    return true;
  }

  /* ---------- アプリが自分で読み上げるときも、声と読み方をよくする ---------- */
  var origSpeak = function (u) { try { synth.speak(u); } catch (e) {} };
  if (synth && !synth.__mqaPatched) {
    try {
      var raw = synth.speak.bind(synth);
      origSpeak = function (u) { try { raw(u); } catch (e) {} };
      synth.speak = function (u) {
        try {
          if (u && !u.__mqa) {
            var lang = String(u.lang || (u.voice && u.voice.lang) || '').replace('_', '-');
            var txt = String(u.text || '');
            if (!lang) lang = JA_RE.test(txt) ? 'ja-JP' : (/[A-Za-z]/.test(txt) ? 'en-US' : (H.lang || 'ja-JP'));
            if (/^ja/i.test(lang)) { var nt = normalizeJa(txt); if (nt) u.text = nt; }
            var best = bestVoice(lang);
            var userPick = /^ja/i.test(lang) && chosenVoice();
            if (best && (!u.voice || userPick || score(best, lang) - score(u.voice, lang) >= 20)) { u.voice = best; if (!u.lang) u.lang = best.lang; }
          }
        } catch (e) {}
        return raw(u);
      };
      synth.__mqaPatched = true;
    } catch (e) {}
  }

  /* ---------- さわったところの文字を取り出す（ふりがな・見えない文字に気をつける） ---------- */
  var BLOCK = /^(block|flex|grid|list-item|table|table-row|table-cell|flow-root)/;
  function textOf(el, max) {
    max = max || 1200;
    var out = '';
    function walk(n) {
      if (out.length > max) return;
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      var tg = n.tagName;
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'NOSCRIPT' || tg === 'TEMPLATE' || tg === 'RP') return;
      if (n.getAttribute && n.getAttribute('aria-hidden') === 'true') return;
      var cs = null; try { cs = getComputedStyle(n); } catch (e) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return;
      if (tg === 'RUBY') {
        var rts = n.querySelectorAll('rt');
        if (rts.length) { var r = ''; for (var i = 0; i < rts.length; i++) r += rts[i].textContent; out += r; return; }
      }
      if (tg === 'RT') return;
      if (tg === 'INPUT' && /^(text|search|number|)$/i.test(n.type || '')) { out += ' ' + (n.value || n.placeholder || '') + ' '; return; }
      if (tg === 'IMG') { out += ' ' + (n.alt || '') + ' '; return; }
      var blk = cs && BLOCK.test(cs.display);
      if (blk) out += '\n';
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (blk || tg === 'BR') out += '\n';
    }
    walk(el);
    return out.replace(/[ \t　]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  }
  /* 大きなわく（ページ全体など）をさわったときは、さわった文だけを読む */
  function sentenceAt(x, y) {
    var range = null;
    try {
      if (D.caretRangeFromPoint) range = D.caretRangeFromPoint(x, y);
      else if (D.caretPositionFromPoint) { var p = D.caretPositionFromPoint(x, y); if (p) { range = D.createRange(); range.setStart(p.offsetNode, p.offset); } }
    } catch (e) {}
    if (!range || !range.startContainer || range.startContainer.nodeType !== 3) return null;
    var node = range.startContainer, el = node.parentElement;
    var blk = el; while (blk && blk !== D.body) { var d = getComputedStyle(blk).display; if (BLOCK.test(d)) break; blk = blk.parentElement; }
    var t = textOf(blk || el);
    if (t.length <= 260) return { el: blk || el, text: t };
    var s = node.nodeValue, o = range.startOffset;
    var a = Math.max(s.lastIndexOf('。', o - 1), s.lastIndexOf('\n', o - 1)) + 1, b = s.indexOf('。', o); b = b < 0 ? s.length : b + 1;
    return { el: el, text: s.slice(a, b) };
  }
  function pickAt(e) {
    var tgt = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
    if (!tgt) return null;
    var el = tgt.closest ? tgt.closest('button, a, label, li, td, th, dt, dd, p, h1, h2, h3, h4, h5, h6, summary, legend, figcaption, option, [role="button"]') : null;
    if (!el) el = tgt;
    var t = textOf(el);
    if (t.length > 260 && e.clientX != null) { var s = sentenceAt(e.clientX, e.clientY); if (s && s.text) return s; }
    return { el: el, text: t };
  }

  /* =====================================================================
     3. トップページの環境設定に「読み上げの声と速さ」を足す
     ===================================================================== */
  function topSettings() {
    var modal = D.getElementById('settings-modal'); if (!modal || D.getElementById('mqa-tts-row')) return;
    var anchor = D.getElementById('settings-furigana'); anchor = anchor && anchor.closest('.setting-row'); if (!anchor) return;
    var row = D.createElement('div'); row.className = 'setting-row'; row.id = 'mqa-tts-row';
    var sel = 'max-width:100%;padding:6px 8px;border-radius:10px;border:1px solid var(--line);background:var(--bg-card);color:var(--text-bright);font:inherit';
    row.innerHTML = '<label for="mqa-voice">読み上げの声と速さ<small>この端末に入っている声から、いちばん聞きとりやすい声を自動でえらびます（通信はしません）</small></label>' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;max-width:58%">' +
      '<select id="mqa-voice" aria-label="読み上げの声" style="' + sel + '"></select>' +
      '<select id="mqa-rate" aria-label="読み上げの速さ" style="' + sel + '"><option value="slow">ゆっくり</option><option value="normal">ふつう</option><option value="fast">はやい</option></select>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="mqa-try">▶ ためす</button></div>';
    anchor.parentNode.insertBefore(row, anchor.nextSibling);
    var vSel = row.querySelector('#mqa-voice'), rSel = row.querySelector('#mqa-rate');
    function fill() {
      var cur = LS.get('mun_tts_voice') || '', list = localVoices('ja'), best = bestVoice('ja-JP');
      vSel.innerHTML = '';
      var o0 = D.createElement('option'); o0.value = ''; o0.textContent = 'おまかせ（いちばんよい声）'; vSel.appendChild(o0);
      list.forEach(function (v) {
        var o = D.createElement('option'); o.value = v.voiceURI || v.name;
        o.textContent = String(v.name).replace(/^Microsoft\s+/, '').replace(/\s*-\s*Japanese.*$/, '').replace(/\s*\(Japanese.*\)$/, '');
        vSel.appendChild(o);
      });
      vSel.value = cur; if (vSel.value !== cur) vSel.value = '';
      vSel.disabled = !list.length; vSel.title = best ? '今の声：' + best.name : '';
    }
    fill(); if (synth) try { synth.addEventListener('voiceschanged', fill); } catch (e) {}
    rSel.value = RATES[LS.get('mun_tts_rate')] ? LS.get('mun_tts_rate') : 'normal';
    vSel.onchange = function () { if (vSel.value) LS.set('mun_tts_voice', vSel.value); else { try { localStorage.removeItem('mun_tts_voice'); } catch (e) {} } demo(); };
    rSel.onchange = function () { LS.set('mun_tts_rate', rSel.value); demo(); };
    row.querySelector('#mqa-try').onclick = demo;
    function demo() { speak('こんにちは。むん先生の学習クエストです。3×4＝12。5cmは50mmです。appleは、りんごです。'); }
    // 見やすさの設定がアプリの中でも使われることを、ひとこと書きそえる
    [['settings-ud-font'], ['settings-hc-mode']].forEach(function (a) {
      var inp = D.getElementById(a[0]), sm = inp && inp.closest('.setting-row') && inp.closest('.setting-row').querySelector('small');
      if (sm && !sm.getAttribute('data-mqa')) { sm.setAttribute('data-mqa', '1'); sm.textContent += '（アプリの中でも使われます）'; }
    });
  }

  function boot() { initDisplay(); if (isTop()) { topSettings(); setTimeout(topSettings, 1500); } }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();

  window.MunAccess = { version: '1.1', speak: speak, stop: stop, textOf: textOf, pickAt: pickAt, mark: mark, bestVoice: bestVoice, normalize: normalizeJa, chunks: chunks, apply: applyScale };
})();
