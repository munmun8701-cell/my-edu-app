/* =====================================================================
   むん先生の学習クエスト　新デザイン「PHOTO」の動き（mq-photo.js）  2026.12
   ・トップの写真の切りかえ（7秒ごと。止めるボタンあり）
   ・4つのステージ → その学年のアプリさがしを開く
   ・セクションの英字見出しを整える
   通信はしません。記録（mun_*）にはさわりません（デザインの切りかえ mun_design だけ）。
   ===================================================================== */
(function () {
  'use strict';
  var H = document.documentElement;
  if (!H.classList.contains('mqx')) return;            // 前のデザインのとき（?design=classic）は何もしない
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 写真の切りかえ ---------- */
  var STAGES = [
    { grades: [['1', '1年'], ['2', '2年']], note: '1年算数・1年生アプリ・国語・学習ゲーム' },
    { grades: [['3', '3年'], ['4', '4年']], note: '3年算数・4年算数・3年社会・漢字' },
    { grades: [['5', '5年'], ['6', '6年']], note: '5年算数・6年算数・歴史・タイピング' },
    { grades: [['chu', '中学生']], note: '英文法・英単語（中1〜中3・高校受験）' }
  ];
  function hero() {
    var h = $('#px-hero'); if (!h) return;
    var slides = $$('.px-slide', h), tabs = $$('.px-tab', h), now = $('#px-now', h), pause = $('#px-pause', h);
    var ms = 7000, i = 0, timer = 0, paused = reduce || (document.body && document.body.classList.contains('mqp-lite'));
    h.style.setProperty('--px-ms', ms + 'ms');
    if (paused) h.classList.add('no-auto');
    function paintNow() {
      var s = STAGES[i]; if (!now || !s) return;
      now.innerHTML = '<span class="lbl">STAGE 0' + (i + 1) + '</span>' +
        s.grades.map(function (g) { return '<button type="button" data-g="' + g[0] + '">' + g[1] + 'のアプリ</button>'; }).join('') +
        '<span>' + s.note + '</span>';
    }
    function show(n, user) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle('on', k === i);
        var img = s.querySelector('img'); if (k === i && img && img.dataset.src && !img.src) img.src = img.dataset.src;
      });
      tabs.forEach(function (t, k) {
        t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        var b = t.querySelector('.bar'); if (b && k === i) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
      });
      paintNow();
      // つぎの写真を先に読みこむ
      var nx = slides[(i + 1) % slides.length], ni = nx && nx.querySelector('img');
      if (ni && ni.dataset.src && !ni.src) ni.src = ni.dataset.src;
      if (user) stop(true); else plan();
    }
    function plan() { clearTimeout(timer); if (!paused && !document.hidden) timer = setTimeout(function () { show(i + 1); }, ms); }
    function stop(byUser) {
      paused = true; clearTimeout(timer); h.classList.add('paused');
      if (pause) { pause.setAttribute('aria-label', '景色の切りかえを再開する'); pause.innerHTML = '<svg viewBox="0 0 14 14"><path d="M4 2 L12 7 L4 12 Z" fill="currentColor"/></svg>'; }
    }
    function go() {
      paused = false; h.classList.remove('paused', 'no-auto');
      if (pause) { pause.setAttribute('aria-label', '景色の切りかえを止める'); pause.innerHTML = '<svg viewBox="0 0 14 14"><path d="M4 2 V12 M10 2 V12" stroke="currentColor" stroke-width="2"/></svg>'; }
      show(i + 1);
    }
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { show(k, true); }); });
    if (pause) pause.addEventListener('click', function () { paused ? go() : stop(true); });
    if (now) now.addEventListener('click', function (e) {
      var b = e.target.closest('[data-g]'); if (!b) return;
      var fb = $('.mqf-gb[data-gb="' + b.dataset.g + '"]');
      if (fb) fb.click(); else location.hash = '#apps';
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else plan(); });
    if (paused) stop();
    show(0);
  }

  /* ---------- 見出し・数 ---------- */
  function heads() {
    // 英字の見出しがないところに足す
    [['#park-sec', 'Mun Park']].forEach(function (a) {
      var sec = $(a[0]), w = sec && sec.querySelector('.wrap');
      if (w && !w.querySelector(':scope > .sec-label')) { var d = document.createElement('div'); d.className = 'sec-label'; d.textContent = a[1]; w.insertBefore(d, w.firstChild); }
    });
    $$('.sec-label').forEach(function (el) {
      if (el.dataset.px) return; el.dataset.px = '1';
      var t = String(el.textContent || '').replace(/^\s*\/\/\s*/, '').trim();
      el.textContent = t;
      var d = document.createElement('span'); d.className = 'px-dot'; d.setAttribute('aria-hidden', 'true'); el.appendChild(d);
    });
  }
  /* セクションの見出しを「左：英字＋日本語／右：説明」にそろえ、番号つきの小見出しを足す */
  var EYEBROW = { desk: 'Tools', apps: 'Quests', 'park-sec': 'Rewards', lab: 'Challenge', 'learn-guide': 'About', 'for-adults': 'For Adults' };
  function layout() {
    var n = 0;
    $$('main > .section').forEach(function (sec) {
      var lab = sec.querySelector('.sec-label'); if (!lab || lab.closest('.panel') || lab.dataset.pxl) return;
      lab.dataset.pxl = '1'; n++;
      var eb = document.createElement('p'); eb.className = 'px-eyebrow';
      eb.innerHTML = '<span class="n">' + (n < 10 ? '0' : '') + n + '</span>' + (EYEBROW[sec.id] || '');
      var P = lab.parentNode, gridOk = P.classList.contains('wrap') || P.classList.contains('desk-head');
      var tit = P.querySelector(':scope > .section-title'), lead = P.querySelector(':scope > .section-lead');
      if (!gridOk || !lead) { P.insertBefore(eb, lab); return; }
      var head = document.createElement('div'); head.className = 'px-head';
      var left = document.createElement('div');
      P.insertBefore(head, lab);
      left.appendChild(eb); left.appendChild(lab); if (tit) left.appendChild(tit);
      head.appendChild(left); head.appendChild(lead);
    });
  }
  /* 学年のボタン（小学生・中学生のカード）→ アプリさがし */
  function chips() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-px-g],[data-px-sp]'); if (!b) return;
      var fb = b.dataset.pxSp ? $('.mqf-gb[data-sp="1"]') : $('.mqf-gb[data-gb="' + b.dataset.pxG + '"]');
      if (fb) fb.click(); else location.hash = '#apps';
    });
  }
  function total() {
    var src = $('#app-total'), dst = $('#px-total');
    if (!dst) return;
    var n = src && parseInt(src.textContent, 10);
    if (!(n > 0)) n = $$('#app-sections .app').length;
    if (n > 0) dst.textContent = n;
  }
  /* 電子黒板：カードと同じしくみで開く（さいきん使ったアプリに のこる） */
  function board() {
    var b = $('#px-board'); if (!b) return;
    b.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      var a = $('#app-sections .app[data-id="app-class-1"] a.app-link');
      if (a) { e.preventDefault(); a.click(); }
    });
  }
  /* 下の部分を、少しずつ出す */
  function reveal() {
    if (reduce || !('IntersectionObserver' in window)) return;
    H.classList.add('js-px');
    var els = $$('.px-head, .px-path, .px-promise, .px-finale .wrap, .world-entry .we-card');
    els.forEach(function (el) { el.classList.add('px-reveal'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 4000);   // 念のため
  }

  /* タイトルの文字を1字ずつ出す */
  function title() {
    var l2 = $('.px-title .l2'); if (!l2 || l2.dataset.px || reduce) return; l2.dataset.px = '1';
    H.classList.add('js-px');
    var k = 0;
    $$('.px-title .l1, .px-title .l2').forEach(function (el) {
      Array.prototype.slice.call(el.childNodes).forEach(function (n) {
        if (n.nodeType !== 3) return;
        var f = document.createDocumentFragment();
        String(n.nodeValue).split('').forEach(function (c) { var sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c; sp.style.animationDelay = (0.15 + k++ * 0.05) + 's'; f.appendChild(sp); });
        el.replaceChild(f, n);
      });
    });
  }
  /* 先生用アプリ：パスワードなしで先生メニューを開く */
  function teacher() {
    function open() {
      try { if (typeof unlockTeacher === 'function') { unlockTeacher(); return true; } } catch (e) {}
      return false;
    }
    try { window.mqTeacherOpen = function () { open(); }; } catch (e) {}   // 鍵ボタン・ヘッダーの「先生用」からも、パスワードなしで
    var b = $('#px-teacher'); if (!b) return;
    b.addEventListener('click', function () {
      if (!open()) return;
      setTimeout(function () { var t = $('#teacher-top'); if (t) try { t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) {} }, 60);
    });
  }
  /* 数字を数えあげる */
  function counts() {
    var els = $$('[data-px-count]'); if (!els.length) return;
    function target(el) { var v = el.dataset.pxCount; if (v === 'quests') { var n = parseInt(($('#px-total') || {}).textContent, 10); return n > 0 ? n : $$('#app-sections .app').length; } return parseInt(v, 10) || 0; }
    function run(el) {
      var to = target(el); if (reduce || !window.requestAnimationFrame) { el.textContent = to; return; }
      var t0 = performance.now(), D = 1400;
      (function step(now) { var k = Math.min(1, (now - t0) / D); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
    }
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } }); }, { threshold: .4 });
    els.forEach(function (el) { io.observe(el); });
  }
  /* 写真カードの光をマウスについてこさせる */
  function glowCards() {
    $$('.px-path').forEach(function (c) {
      c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
  }
  function boot() { title(); hero(); heads(); layout(); chips(); teacher(); total(); board(); reveal(); counts(); glowCards(); setTimeout(total, 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
