/* =========================================================
   むん先生の学習クエスト 改善パック v3 （2026-12-06）
   案1 ファーストビュー整理（はじめての人向け）
   案2 「つづきから」の強調
   案3 表示速度（軽量モード＋画像の遅延読み込み）
   案4 先生用の導線（ヘッダーに常駐）
   案5 低学年モード（学年が1年のとき自動／バーで切替）
   案6 保護者向け「今週のがんばりシート」（印刷用・記録は端末内だけ）
   案7 単元一覧ページへの導線（units.html）
   案8 オフライン対応 → 既存の sw.js（index.html が登録済み）をそのまま使います。ここでは登録しません（v4）
   ＋ v4：かるい表示（手動）・がんばりシートに学習時間を追加
   ※ もとの保存名（mun_exp など）は読み取りだけ。書き込むのは mun_plus_low・mun_plus_lite のみ
========================================================= */
(function () {
  'use strict';
  if (window.__mqPlusV3) return; window.__mqPlusV3 = true;

  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var J = function (k, d) { try { var v = JSON.parse(get(k)); return (v === null || v === undefined) ? d : v; } catch (e) { return d; } };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function init() {

    /* ---------- 案3：軽量モードの判定（先に付ける） ---------- */
    var liteAuto = false;
    try {
      var conn = navigator.connection || {};
      liteAuto = conn.saveData === true || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
      var qp = new URLSearchParams(location.search).get('lite');
      if (qp === '1' || qp === '0') set('mun_plus_lite', qp);          // ?lite=1 で「かるい表示」オン、?lite=0 でオフ（URLを送るだけで切りかえられます）
    } catch (e) {}
    function liteOn() { var m = get('mun_plus_lite'); return m === '1' || (m === null && !!liteAuto); }
    function applyLite() { document.body.classList.toggle('mqp-lite', liteOn()); var b = $('#mqp-lite-btn'); if (b) b.setAttribute('aria-pressed', liteOn() ? 'true' : 'false'); }
    applyLite();
    /* 画像は遅延読み込み（最初の2枚だけはそのまま） */
    $$('img').forEach(function (img, i) { if (i > 1 && !img.loading) { img.loading = 'lazy'; img.decoding = 'async'; } });

    /* ---------- 案1：はじめての人（記録がまだ無い端末） ---------- */
    var exp = parseInt(get('mun_exp')) || 0;
    var visits = J('mun_visits', {});
    var isFirst = exp === 0 && !get('mun_last_app') && Object.keys(visits).length === 0;
    if (isFirst) {
      document.body.classList.add('mqp-first');
      var note = $('.hero .parent-note');
      if (note && !note.closest('details')) {
        var det = document.createElement('details');
        det.className = 'mqp-details';
        det.innerHTML = '<summary>保護者の方へ（タップで開きます）</summary>';
        note.parentNode.insertBefore(det, note);
        det.appendChild(note);
      }
    }

    /* ---------- 案5：低学年モード ---------- */
    var baseScale = parseFloat(get('mun_font_scale')) || 1;
    var lowPref = get('mun_plus_low');
    var low = lowPref === '1' || (lowPref === null && get('mun_my_grade') === '1');
    function applyLow() {
      document.body.classList.toggle('mqp-low', low);
      try { document.documentElement.style.setProperty('--font-scale', String(low ? baseScale * 1.15 : baseScale)); } catch (e) {}
      var b = $('#mqp-low-btn'); if (b) b.setAttribute('aria-pressed', low ? 'true' : 'false');
    }

    /* ---------- 案4：先生用の導線 ---------- */
    function teacherAction() {
      var scroll = function (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (x) {} } };
      var top = $('#teacher-top');
      if (top && !top.hidden) { scroll(top); return; }
      var key = $('#teacher-key-btn');
      if (key) { scroll(key); key.click(); }
    }
    var nav = $('.site-nav');
    if (nav && !$('.mqp-teacher-nav', nav)) {
      var ta = document.createElement('a');
      ta.href = '#'; ta.className = 'mqp-teacher-nav';
      ta.innerHTML = '<i class="fa-solid fa-chalkboard-user"></i> 先生用';
      ta.addEventListener('click', function (e) { e.preventDefault(); teacherAction(); });
      nav.appendChild(ta);
      var ua = document.createElement('a');
      ua.href = './units.html'; ua.textContent = '単元一覧';
      nav.appendChild(ua);
    }

    /* ---------- v3バー（さがすバーの下に差し込む） ---------- */
    var bar = document.createElement('section');
    bar.className = 'mqp-bar'; bar.setAttribute('aria-label', 'べんりメニュー');
    bar.innerHTML = '<div class="wrap"><div class="mqp-row">' +
      '<a class="mqp-btn gold" id="mqp-cont-btn" href="#apps" hidden><i class="fa-solid fa-play"></i><span>つづきから</span></a>' +
      '<button type="button" class="mqp-btn" id="mqp-low-btn" aria-pressed="false"><i class="fa-solid fa-child-reaching"></i>低学年モード</button>' +
      '<button type="button" class="mqp-btn" id="mqp-sheet-btn"><i class="fa-solid fa-print"></i>今週のがんばりシート</button>' +
      '<a class="mqp-btn" href="./units.html"><i class="fa-solid fa-list"></i>単元一覧</a>' +
      '<button type="button" class="mqp-btn" id="mqp-lite-btn" aria-pressed="false" title="画面がちらつくとき・動きがおそいときに"><i class="fa-solid fa-feather"></i>かるい表示</button>' +
      '<button type="button" class="mqp-btn rose" id="mqp-teacher-btn"><i class="fa-solid fa-chalkboard-user"></i>先生用</button>' +
      '</div></div>';
    var anchor = $('.mqf-bar') || $('#mq-todaybar');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    else if (document.body) document.body.prepend(bar);

    $('#mqp-low-btn').addEventListener('click', function () { low = !low; set('mun_plus_low', low ? '1' : '0'); applyLow(); });
    $('#mqp-teacher-btn').addEventListener('click', teacherAction);
    $('#mqp-lite-btn').addEventListener('click', function () { set('mun_plus_lite', liteOn() ? '0' : '1'); applyLite(); });
    applyLite();
    $('#mqp-sheet-btn').addEventListener('click', openSheet);
    applyLow();

    /* ---------- 案2：つづきから（既存のバーを強調し、v3バーにも出す） ---------- */
    function syncContinue() {
      var a = $('#tb-cont'); if (!a) return;
      var href = a.getAttribute('href') || '';
      var titleEl = $('#tb-cont-title');
      var has = href && href !== '#apps' && titleEl && titleEl.textContent.trim() !== 'クエストをえらぼう';
      var tb = $('#mq-todaybar'); if (tb) tb.classList.toggle('mqp-has-continue', !!has);
      var btn = $('#mqp-cont-btn');
      if (btn && has) { btn.hidden = false; btn.setAttribute('href', href); btn.querySelector('span').textContent = 'つづきから：' + titleEl.textContent.trim(); }
    }
    syncContinue();
    setTimeout(syncContinue, 800);
    setTimeout(syncContinue, 2500);
  }

  /* ---------- v5：コーナーいちらん（「すべて」のときは、カードのかわりに コーナーの一覧を出す） ----------
     ・カードは ページの中に そのまま残します（検索・お気に入り・クラスリンクは 今までどおり）
     ・コーナー（section.cat）を ふやすと、ここにも 自動で出ます */
  var G = function (n) { try { return (0, eval)(n); } catch (e) { return undefined; } };
  var GROUPS = [
    ['さんすう（小学生）', 'fa-calculator', ['math1', 'math2', 'math3', 'math4', 'math5', 'math6']],
    ['支援学級', 'fa-hands-holding-child', ['support']],
    ['こくご・しゃかい', 'fa-book-open', ['kokugo', 'social', 'history']],
    ['えいご（中学生）', 'fa-language', ['eigo', 'eigo2', 'eigo3', 'eigojk']],
    ['あそんで学ぶ・クラス', 'fa-gamepad', ['game', 'class', 'grade1', 'duty']]
  ];
  function corner() {
    var wrap = $('#app-sections'); if (!wrap || $('#mq-dir')) return;
    var dir = document.createElement('nav'); dir.id = 'mq-dir'; dir.setAttribute('aria-label', 'コーナーをえらぶ');
    var back = document.createElement('div'); back.id = 'mq-dir-back'; back.hidden = true;
    back.innerHTML = '<button type="button"><i class="fa-solid fa-chevron-left"></i> コーナーいちらんに もどる</button><b></b>';
    wrap.parentNode.insertBefore(dir, wrap); wrap.parentNode.insertBefore(back, wrap);
    var sig = '', showAll = false;
    var plain = function (el) { return el ? String(el.dataset.plain || el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    var chip = function (cat) { var c = $('#chips .chip[data-cat="' + cat + '"]'); if (c) c.click(); };
    function build() {
      var teacher = !!G('teacherUnlocked');
      var secs = $$('#app-sections .cat').filter(function (s) { return s.dataset.cat !== 'teacher' || teacher; });
      var s2 = teacher + ':' + secs.map(function (s) { return s.dataset.cat + s.querySelectorAll('.app').length; }).join(',');
      if (s2 === sig) return; sig = s2;
      var used = {}, total = 0, html = '<div class="mq-dir-head"><span><i class="fa-solid fa-layer-group"></i> コーナーを えらぶ</span><small>タップすると、そのコーナーのアプリが ならびます</small></div>';
      GROUPS.concat([['そのほか', 'fa-star', null]]).forEach(function (g) {
        var list = secs.filter(function (s) { return g[2] ? g[2].indexOf(s.dataset.cat) > -1 : !used[s.dataset.cat]; });
        if (!list.length) return;
        html += '<div class="mq-dir-group"><h3><i class="fa-solid ' + g[1] + '"></i>' + esc(g[0]) + '</h3><div class="mq-dir-grid">';
        list.forEach(function (s) {
          used[s.dataset.cat] = 1;
          var apps = $$('.app', s), n = apps.length; total += n;
          var ic = s.querySelector('.cat-head .ci i'); ic = ic ? ic.className.replace(/\bmi\b/, '').trim() : 'fa-solid fa-star';
          var prev = apps.slice(0, 3).map(function (a) { return plain(a.querySelector('.app-title')); }).filter(Boolean).join('・');
          html += '<button type="button" class="mq-dir-tile" data-cat="' + esc(s.dataset.cat) + '" style="--c:var(--c-' + esc(s.dataset.cat) + ', var(--accent-cyan))">' +
            '<span class="dt-ic"><i class="' + esc(ic) + '"></i></span>' +
            '<span class="dt-tx"><b>' + esc(s.dataset.label || '') + '</b><small>' + esc(prev) + (n > 3 ? ' …' : '') + '</small></span>' +
            '<span class="dt-n">' + n + '<small>こ</small></span></button>';
        });
        html += '</div></div>';
      });
      html += '<div class="mq-dir-foot"><button type="button" class="mq-dir-all"><i class="fa-solid fa-border-all"></i> このページで ぜんぶ ならべる</button><a href="./units.html"><i class="fa-solid fa-list"></i> 単元・アプリ一覧ページ</a></div>';
      dir.innerHTML = html;
      if (window.paintIcons) try { window.paintIcons(); } catch (e) {}
    }
    function sync() {
      var q = (($('#quest-search') || {}).value || '').trim(), cat = G('currentCat') || 'all';
      var cm = document.body.classList.contains('class-mode');
      if (cat !== 'all' || q) showAll = false;
      var on = !q && cat === 'all' && !cm && !showAll;
      if (on) build();
      document.body.classList.toggle('mq-dir-on', on);
      back.hidden = !(!q && !cm && (cat !== 'all' || showAll));
      var sec = $('#app-sections .cat[data-cat="' + cat + '"]');
      back.querySelector('b').textContent = showAll ? 'すべてのアプリ' : (cat === 'fav' ? 'お気に入り' : (sec ? sec.dataset.label : ''));
    }
    dir.addEventListener('click', function (e) {
      var t = e.target.closest('.mq-dir-tile'); if (t) { chip(t.dataset.cat); return; }
      if (e.target.closest('.mq-dir-all')) { showAll = true; sync(); try { back.scrollIntoView({ block: 'start' }); } catch (x) {} }
    });
    back.querySelector('button').addEventListener('click', function () {
      showAll = false; chip('all'); sync();
      var top = $('#apps'); if (top && top.getBoundingClientRect().top < 0) try { top.scrollIntoView({ block: 'start' }); } catch (x) {}
    });
    var orig = window.applyFilters;
    if (typeof orig === 'function') { try { window.applyFilters = function () { var r = orig.apply(this, arguments); try { sync(); } catch (e) {} return r; }; } catch (e) {} }
    document.addEventListener('click', function (e) { if (e.target.closest('#chips .chip, .app .fav, .mqp-teacher-nav')) setTimeout(sync, 0); });
    var qs = $('#quest-search'); if (qs) qs.addEventListener('input', function () { setTimeout(sync, 0); });
    sync(); setTimeout(sync, 400);
  }
  // 電子黒板（ヒーロー）：カードと同じしくみで ひらく（さいきん使ったアプリに のこる）
  function heroBoard() {
    var hb = $('.hero-board'); if (!hb) return;
    hb.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      var card = $('#app-sections .app[data-id="' + hb.dataset.card + '"] a.app-link');
      if (card) { e.preventDefault(); card.click(); }
    });
  }

  /* ---------- 案6：今週のがんばりシート ---------- */
  function openSheet() {
    var exp = parseInt(get('mun_exp')) || 0;
    var coins = parseInt(get('mun_coins')) || 0;
    var streak = parseInt(get('mun_streak')) || 0;
    var level = Math.floor(exp / 100) + 1;
    var daily = J('mun_daily_exp', {});
    var visits = J('mun_visits', {});
    var WD = ['日', '月', '火', '水', '木', '金', '土'];
    var days = [];
    var weekTotal = 0, weekMin = 0;
    var studyLog = J('mun_study_log', {});
    var p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var v = daily[d.toDateString()] || 0;
      var mn = Math.floor((studyLog[d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())] || 0) / 60);
      weekTotal += v; weekMin += mn;
      days.push({ label: (d.getMonth() + 1) + '/' + d.getDate() + '（' + WD[d.getDay()] + '）', v: v, m: mn });
    }
    var maxV = Math.max.apply(null, days.map(function (x) { return x.v; }).concat([1]));
    var top = Object.entries(visits).sort(function (a, b) { return (b[1].n || 0) - (a[1].n || 0); }).map(function (ent) {
      var card = document.querySelector('.app[data-id="' + String(ent[0]).replace(/"/g, '') + '"] .app-title');
      return card ? { title: card.textContent.replace(/\s+/g, ' ').trim(), n: ent[1].n || 0 } : null;
    }).filter(Boolean).slice(0, 5);
    var rows = days.map(function (x) {
      var w = Math.round((x.v / maxV) * 100);
      return '<tr><td>' + esc(x.label) + '</td><td class="bar"><span style="width:' + w + '%"></span></td><td class="num">' + x.v + ' EXP</td><td class="num">' + (x.m ? x.m + '分' : '－') + '</td></tr>';
    }).join('');
    var apps = top.length ? top.map(function (t) { return '<li>' + esc(t.title) + '（' + t.n + '回）</li>'; }).join('') : '<li>まだ記録がありません。これから一緒に増やしていきましょう。</li>';
    var today = new Date();
    var html = '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><title>今週のがんばりシート</title>' +
      '<style>body{font-family:"Hiragino Maru Gothic ProN","Meiryo",sans-serif;color:#0f172a;margin:32px;line-height:1.7}' +
      'h1{font-size:22px;margin:0 0 4px}.sub{color:#475569;font-size:13px;margin-bottom:18px}' +
      '.name{border-bottom:2px solid #0f172a;display:inline-block;min-width:220px;height:1.6em;vertical-align:bottom}' +
      '.cards{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}.card{border:1.5px solid #94a3b8;border-radius:12px;padding:10px 16px;text-align:center}.card b{display:block;font-size:22px}.card span{font-size:12px;color:#475569}' +
      'table{border-collapse:collapse;width:100%;margin:8px 0 16px}td{border-bottom:1px solid #cbd5e1;padding:6px 8px;font-size:14px}td.bar{width:45%}td.bar span{display:block;height:14px;background:#0891b2;border-radius:7px}td.num{text-align:right;white-space:nowrap}' +
      'h2{font-size:16px;margin:18px 0 6px}ul{margin:4px 0 0 20px;padding:0}.memo{border:1.5px dashed #94a3b8;border-radius:12px;min-height:74px;margin-top:8px}' +
      '.foot{margin-top:22px;font-size:12px;color:#64748b}button{font:inherit;font-weight:700;padding:10px 20px;border-radius:999px;border:0;background:#0891b2;color:#fff;cursor:pointer}' +
      '@media print{button{display:none}body{margin:12mm}}</style></head><body>' +
      '<h1>今週のがんばりシート</h1><div class="sub">むん先生の学習クエスト ／ ' + (today.getFullYear()) + '年' + (today.getMonth() + 1) + '月' + today.getDate() + '日作成</div>' +
      '<div>なまえ：<span class="name"></span></div>' +
      '<div class="cards">' +
      '<div class="card"><b>Lv.' + level + '</b><span>レベル</span></div>' +
      '<div class="card"><b>' + exp + '</b><span>総EXP</span></div>' +
      '<div class="card"><b>' + weekTotal + '</b><span>今週のEXP</span></div>' +
      '<div class="card"><b>' + weekMin + '分</b><span>今週の学習時間</span></div>' +
      '<div class="card"><b>' + coins + '</b><span>コイン</span></div>' +
      '<div class="card"><b>' + streak + '日</b><span>連続ログイン</span></div></div>' +
      '<h2>毎日のがんばり（直近7日）</h2><table><tr><td></td><td></td><td class="num" style="color:#64748b;font-size:12px">EXP</td><td class="num" style="color:#64748b;font-size:12px">学習時間</td></tr>' + rows + '</table>' +
      '<h2>よく使ったアプリ</h2><ul>' + apps + '</ul>' +
      '<h2>先生・おうちの人からのひとこと</h2><div class="memo"></div>' +
      '<p class="foot">このシートは、この端末の中の学習記録だけを使って作られています。記録が外部に送信されることはありません。</p>' +
      '<button onclick="window.print()">印刷する</button></body></html>';
    var w = window.open('', '_blank');
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
    else {
      var blob = new Blob([html], { type: 'text/html' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'ganbari-sheet.html'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }
  }

  /* ---------- 案8：オフライン対応 ----------
     index.html が /sw.js を登録済みなので、ここでは何もしません（v4）。
     （v3の sw.js は、今のサイトの sw.js の機能〔オフライン保存・古いブロックの取りのぞき〕を失うため、使いません） */

  function boot() { init(); try { corner(); } catch (e) {} try { heroBoard(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
