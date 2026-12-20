/* 表示のきりかえ（ダーク／ライト）  むん先生の学習クエスト
   ・ふだんはダーク（サイバー）の見た目です。ボタンでライトに変えられます。
   ・えらんだ表示は、この端末の中だけ（mun_theme）に覚えます。学習の記録にはさわりません。 */
(function () {
  var KEY = 'mun_theme', root = document.documentElement;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function cur() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function apply(t) {
    if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'light' ? '#eef2f7' : '#050914');
    var b = document.getElementById('mq-theme'); if (b) { b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false'); b.textContent = t === 'light' ? '◐ ダーク' : '◐ ライト'; b.title = t === 'light' ? 'ダーク（暗い）表示にもどす' : 'ライト（明るい）表示にする'; }
  }
  var t = get(); if (t === 'auto') t = (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
  apply(t === 'light' ? 'light' : 'dark');
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('button'); b.type = 'button'; b.id = 'mq-theme'; b.className = 'mq-theme'; b.setAttribute('aria-label', '表示を ライト・ダーク で切りかえる');
    var host = document.querySelector('.header-actions') || document.querySelector('.lab-nav');
    if (host) host.insertBefore(b, host.firstChild); else { b.className += ' float'; document.body.appendChild(b); }
    b.addEventListener('click', function () { var n = cur() === 'light' ? 'dark' : 'light'; set(n); apply(n); });
    apply(cur());
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(e.newValue === 'light' ? 'light' : 'dark'); });
})();

/* =====================================================================
   新デザイン「PHOTO」（2026.12）：トップページ以外のページ（サイトについて・学習ガイドなど）
   ・ページのいちばん上に写真の帯をつくり、タイトルをそこに入れます
   ・アプリ（フォルダの中のページ）とむんラボは対象外。?design=classic で前のデザイン（この端末だけ）
   ===================================================================== */
(function () {
  var root = document.documentElement;
  try {
    var q = new URLSearchParams(location.search).get('design');
    if (q === 'classic' || q === 'photo') localStorage.setItem('mun_design', q);
    if (localStorage.getItem('mun_design') === 'classic') return;
  } catch (e) {}
  var p = location.pathname;
  var isTop = /^\/(index\.html)?$/.test(p);
  var isPage = /^\/[^\/]+\.html?$/i.test(p) || /^\/guide\//i.test(p) || /^\/[^\/]*$/.test(p);
  if (isTop || !isPage) return;
  root.classList.add('mqx-page');
  var IMGS = ['meadow', 'forest', 'lake', 'peak'];
  function pick() { var h = 0; for (var i = 0; i < p.length; i++) h = (h * 31 + p.charCodeAt(i)) >>> 0; return IMGS[h % IMGS.length]; }
  document.addEventListener('DOMContentLoaded', function () {
    try {
      var h1 = document.querySelector('main .page-title') || document.querySelector('main h1');
      var head = document.querySelector('.site-header');
      if (!h1 || !head || document.querySelector('.pxp-hero')) return;
      var sec = document.createElement('section'); sec.className = 'pxp-hero';
      var img = document.createElement('img'); img.className = 'bg'; img.alt = ''; img.src = '/img/scene-' + pick() + '-m.jpg'; sec.appendChild(img);
      var inn = document.createElement('div'); inn.className = 'pxp-in'; sec.appendChild(inn);
      var panel = h1.closest('.panel'), chip = panel && panel.querySelector('.tag-chip');
      var k = document.createElement('p'); k.className = 'pxp-kicker';
      k.textContent = chip ? chip.textContent.replace(/\s+/g, ' ').trim() : 'MUN-SENSEI STUDY QUEST';
      inn.appendChild(k);
      if (chip) chip.classList.add('pxp-moved');
      inn.appendChild(h1);
      var dot = document.createElement('span'); dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true'); h1.appendChild(dot);
      var bc = document.querySelector('main > .breadcrumb');
      if (bc) {
        var c = document.createElement('div'); c.className = 'pxp-crumb';
        c.innerHTML = bc.innerHTML; inn.appendChild(c); bc.classList.add('pxp-moved');
      }
      head.parentNode.insertBefore(sec, head.nextSibling);
      var main = document.querySelector('main'); if (main) { var cs = getComputedStyle(main); if (cs.maxWidth && cs.maxWidth !== 'none') { inn.style.maxWidth = cs.maxWidth; inn.style.paddingLeft = cs.paddingLeft; inn.style.paddingRight = cs.paddingRight; inn.style.boxSizing = 'border-box'; inn.style.width = '100%'; } }
    } catch (e) {}
  });
})();
