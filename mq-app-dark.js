/* =====================================================================
   むん先生の学習クエスト　白い画面のアプリを、新しいデザインの色にする（mq-app-dark.js） v1.0
   ---------------------------------------------------------------------
   ・<html class="mu-l"> のページで動きます（ほかのページでは何もしません）
   ・アプリの「白い背景・黒い文字」を、トップページと同じ「墨色の背景・白い文字」に
     置きかえます。色だけを変えるので、問題・記録・動きはそのままです
   ・外部への通信はしません
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('mu-l')) return;

  /* ---------- 色の計算 ---------- */
  var cache = {};
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3 || h.length === 4) h = h.split('').map(function (c) { return c + c; }).join('');
    var a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), a];
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [Math.round(f(p, q, h + 1 / 3) * 255), Math.round(f(p, q, h) * 255), Math.round(f(p, q, h - 1 / 3) * 255)];
  }
  function out(rgb, a) {
    return a < 1 ? 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (+a.toFixed(3)) + ')' : 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
  }
  /* role: bg（背景）／tx（文字）／bd（線）／any（どちらかわからないとき） */
  function mapColor(r, g, b, a, role) {
    var key = r + ',' + g + ',' + b + ',' + a + role;
    if (cache[key]) return cache[key];
    var hsl = rgb2hsl(r, g, b), h = hsl[0], s = hsl[1], l = hsl[2], res;
    var vivid = s > .45 && l > .28 && l < .72;          // はっきりした色（ボタン・強調）はそのまま
    if (role === 'bg') {
      if (vivid) res = out([r, g, b], a);
      else if (l >= .5) {                               // 明るい背景 → 墨色の面（白いカードは、まわりより少し明るい面に）
        var nl = l >= .9 ? .075 + (l - .9) * .38 : clamp(.075 + (.9 - l) * .3, .075, .2);
        res = s < .2 ? out(hsl2rgb(.42, .12, nl), a) : out(hsl2rgb(h, Math.min(s, .5) * .32, nl), a);
      } else res = out(hsl2rgb(h, s * .45, clamp(l, .07, .3)), a);
    } else if (role === 'tx') {
      if (l <= .5) {                                    // 暗い文字 → 明るい文字
        var tl = s > .35 ? clamp(.78 - l * .3, .62, .82) : clamp(.94 - l * .45, .7, .95);
        res = out(hsl2rgb(h, s > .35 ? Math.min(1, s * .9) : s * .3, tl), a);
      } else res = out([r, g, b], a);
    } else if (role === 'bd') {
      if (vivid) res = out([r, g, b], a);
      else if (l >= .55) res = out(hsl2rgb(h, s * .25, clamp(.13 + (1 - l) * .5, .16, .32)), a);
      else res = out(hsl2rgb(h, s * .5, clamp(1 - l, .45, .8)), a);
    } else {                                            // fill・stroke など
      if (vivid) res = out([r, g, b], a);
      else if (l >= .6) res = out(hsl2rgb(h, s * .32, clamp(.075 + (1 - l) * .45, .075, .22)), a);
      else if (l <= .35) res = out(hsl2rgb(h, s * .3, clamp(.92 - l, .7, .94)), a);
      else res = out([r, g, b], a);
    }
    cache[key] = res;
    return res;
  }
  var NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1], whitesmoke: [245, 245, 245, 1], snow: [255, 250, 250, 1], ivory: [255, 255, 240, 1], beige: [245, 245, 220, 1], lightgray: [211, 211, 211, 1], lightgrey: [211, 211, 211, 1], gainsboro: [220, 220, 220, 1], gray: [128, 128, 128, 1], grey: [128, 128, 128, 1], silver: [192, 192, 192, 1], aliceblue: [240, 248, 255, 1], linen: [250, 240, 230, 1], lavender: [230, 230, 250, 1], honeydew: [240, 255, 240, 1], mintcream: [245, 255, 250, 1], azure: [240, 255, 255, 1], lightyellow: [255, 255, 224, 1], lightcyan: [224, 255, 255, 1], lightblue: [173, 216, 230, 1], darkgray: [169, 169, 169, 1], dimgray: [105, 105, 105, 1], navy: [0, 0, 128, 1] };
  var RX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\(\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*(?:,\s*[\d.]+%?\s*)?\)|\b(?:white|black|whitesmoke|snow|ivory|beige|lightgray|lightgrey|gainsboro|gray|grey|silver|aliceblue|linen|lavender|honeydew|mintcream|azure|lightyellow|lightcyan|lightblue|darkgray|dimgray|navy)\b/g;
  function parse(tok) {
    if (tok[0] === '#') return hex2rgb(tok);
    if (tok[0] === 'r') { var n = tok.match(/[\d.]+%?/g); var a = n[3] !== undefined ? (n[3].indexOf('%') > 0 ? parseFloat(n[3]) / 100 : +n[3]) : 1; return [+n[0], +n[1], +n[2], a]; }
    return NAMED[tok.toLowerCase()];
  }
  function mapValue(val, role) {
    if (!val || val.indexOf('var(') >= 0 && !RX.test(val)) return val;
    RX.lastIndex = 0;
    return val.replace(RX, function (tok) { var c = parse(tok); return c ? mapColor(c[0], c[1], c[2], c[3], role) : tok; });
  }
  function roleOf(prop) {
    if (prop === 'color' || prop === 'caret-color' || prop === '-webkit-text-fill-color' || prop === 'text-decoration-color' || prop === 'column-rule-color') return 'tx';
    if (prop.indexOf('background') === 0) return 'bg';
    if (prop.indexOf('border') === 0 || prop.indexOf('outline') === 0) return 'bd';
    if (prop === 'box-shadow' || prop === 'text-shadow') return 'sh';
    if (prop === 'fill' || prop === 'stroke' || prop === 'stop-color' || prop === 'flood-color') return 'any';
    if (prop.indexOf('--') === 0) return 'var';
    return null;
  }
  var VAR_USE = {};                                     // 変数が「背景・文字・線」のどれに使われているか
  function noteVars(prop, val) {
    var r = roleOf(prop); if (!r || r === 'var' || r === 'sh') return;
    var m, rx = /var\(\s*(--[\w-]+)/g;
    while ((m = rx.exec(val))) { var u = VAR_USE[m[1]] || (VAR_USE[m[1]] = { bg: 0, tx: 0, bd: 0, any: 0 }); u[r]++; }
  }
  var VARS = {};                                        // :root などで決めている色の変数
  function scanVars(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i], st = r.style;
      if (st) for (var j = 0; j < st.length; j++) {
        var v = st.getPropertyValue(st[j]);
        if (st[j].indexOf('--') === 0 && /^(:root|html|body|\*)/.test(r.selectorText || '')) VARS[st[j]] = v.trim();
        if (v.indexOf('var(') >= 0) noteVars(st[j], v);
      }
      if (st && (st.cssText || '').indexOf('var(') >= 0) {
        for (var k = 0; k < SHORT.length; k++) { var sv = st.getPropertyValue(SHORT[k]); if (sv && sv.indexOf('var(') >= 0) noteVars(SHORT[k], sv); }
        /* 「background: var(--x)」のあとに background-image を書いたときは、文字の上からも読む */
        var mm, rx2 = /(?:^|;)\s*(background|border(?:-[a-z]+)?|outline)\s*:\s*([^;]*var\([^;]*)/g, txt = st.cssText;
        while ((mm = rx2.exec(txt))) noteVars(mm[1] === 'background' ? 'background-color' : 'border-color', mm[2]);
      }
      if (r.cssRules) scanVars(r.cssRules);
    }
  }
  function resolveVars(val, depth) {
    if (val.indexOf('var(') < 0 || depth > 5) return val;
    return resolveVars(val.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, function (all, name, fb) {
      return VARS[name] !== undefined ? VARS[name] : (fb !== undefined ? fb : all);
    }), depth + 1);
  }
  function isVivid(val) {
    RX.lastIndex = 0; var m = RX.exec(val); if (!m) return false;
    var c = parse(m[0]); if (!c) return false; var h = rgb2hsl(c[0], c[1], c[2]);
    return h[1] > .45 && h[2] > .28 && h[2] < .72;
  }
  function varRole(name, val) {
    var u = VAR_USE[name];
    if (u) {
      var best = 'any', n0 = 0;
      ['bg', 'tx', 'bd', 'any'].forEach(function (k) { if (u[k] > n0) { n0 = u[k]; best = k; } });
      if (n0 > 0) {
        if (best === 'tx' && u.bg > 0 && isVivid(val)) return 'keep';   // ボタンの色にも文字の色にも使う → そのまま
        return best;
      }
    }
    if (isVivid(val)) return 'keep';
    var n = name.toLowerCase();
    if (/bg|back|surface|panel|card|paper|base|fill|soft|light|pale/.test(n)) return 'bg';
    if (/text|ink|font|fg|tx|main|dark|muted|sub|gray|grey/.test(n)) return 'tx';
    if (/line|border|stroke/.test(n)) return 'bd';
    var c; RX.lastIndex = 0; var m = RX.exec(val); if (!m) return 'any';
    c = parse(m[0]); if (!c) return 'any';
    return rgb2hsl(c[0], c[1], c[2])[2] >= .5 ? 'bg' : 'tx';
  }

  /* ---------- スタイルシートの書きかえ ---------- */
  var SHORT = ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'outline', 'border-block', 'border-inline'];
  function fixShorthands(st) {
    /* 「background: var(--x)」のような書き方は、ばらばらの項目からは読めないので、まとめて置きかえる */
    if ((st.cssText || '').indexOf('var(') < 0) return;
    for (var i = 0; i < SHORT.length; i++) {
      var p = SHORT[i], v = st.getPropertyValue(p);
      if (!v || v.indexOf('var(') < 0) continue;
      var rv = resolveVars(v, 0); if (rv === v) continue;
      RX.lastIndex = 0; if (!RX.test(rv)) continue;
      var nv = mapValue(rv, p === 'background' ? 'bg' : 'bd');
      if (nv !== rv) st.setProperty(p, nv, st.getPropertyPriority(p));
    }
  }
  function fixDecl(st) {
    fixShorthands(st);
    for (var i = 0; i < st.length; i++) {
      var p = st[i], role = roleOf(p);
      if (!role) continue;
      var v = st.getPropertyValue(p), pr = st.getPropertyPriority(p), nv;
      if (role === 'sh') { nv = v.replace(RX, function (t) { var c = parse(t); if (!c) return t; var l = rgb2hsl(c[0], c[1], c[2])[2]; return l > .7 ? 'rgba(0,0,0,' + Math.min(.35, c[3]) + ')' : t; }); }
      else if (role === 'var') {                         // 1つの役目（背景だけ・文字だけ…）で使う変数は、変数ごと置きかえる
        var u = VAR_USE[p]; if (!u) continue;
        var used = ['bg', 'tx', 'bd', 'any'].filter(function (k) { return u[k] > 0; });
        if (used.length !== 1) continue;                   // いろいろな役目で使う変数は、使っている所で置きかえる
        nv = mapValue(v, used[0]);
      }
      else {
        var rv = v.indexOf('var(') >= 0 ? resolveVars(v, 0) : v;
        RX.lastIndex = 0;
        nv = (rv !== v && !RX.test(rv)) ? v : mapValue(rv, role);
        if (nv === rv) nv = v;
      }
      if (nv !== v) st.setProperty(p, nv, pr);
    }
  }
  function walkRules(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.style) fixDecl(r.style);
      if (r.cssRules) walkRules(r.cssRules);
    }
  }
  var doneSheets = typeof WeakSet === 'function' ? new WeakSet() : null;
  function fixSheets() {
    for (var k = 0; k < document.styleSheets.length; k++) { try { scanVars(document.styleSheets[k].cssRules); } catch (e) {} }
    for (var i = 0; i < document.styleSheets.length; i++) {
      var sh = document.styleSheets[i];
      if (doneSheets && doneSheets.has(sh)) continue;
      var href = sh.href || '';
      if (/mq-app-photo\.css|fonts\.googleapis|cdnjs|font-awesome/.test(href)) { if (doneSheets) doneSheets.add(sh); continue; }
      try { walkRules(sh.cssRules); if (doneSheets) doneSheets.add(sh); } catch (e) { /* 読めないシートは飛ばす */ }
    }
  }

  /* ---------- 要素（JSで入れた色・SVG）の書きかえ ---------- */
  var SVG_ATTR = ['fill', 'stroke', 'stop-color'];
  function fixEl(el) {
    if (el.nodeType !== 1 || el.__muDone === el.getAttribute('style') + '|' + el.getAttribute('fill') + '|' + el.getAttribute('stroke')) return;
    if (el.style && el.style.length) fixDecl(el.style);
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
      for (var i = 0; i < SVG_ATTR.length; i++) {
        var a = el.getAttribute(SVG_ATTR[i]);
        if (a && a !== 'none' && a.indexOf('url(') < 0) {
          var role = el.tagName.toLowerCase() === 'text' && SVG_ATTR[i] === 'fill' ? 'tx' : 'any';
          var na = mapValue(a, role); if (na !== a) el.setAttribute(SVG_ATTR[i], na);
        }
      }
      /* fill を書いていない SVG の文字は、もとが黒なので明るくする */
      if (el.tagName.toLowerCase() === 'text' && !el.getAttribute('fill') && !(el.style && el.style.fill)) {
        var p = el.parentNode, inh = false;
        while (p && p.nodeType === 1 && p.tagName.toLowerCase() !== 'svg') { if (p.getAttribute('fill')) { inh = true; break; } p = p.parentNode; }
        if (!inh) el.setAttribute('fill', '#ece8df');
      }
    }
    if (el.tagName === 'FONT' && el.getAttribute('color')) el.setAttribute('color', mapValue(el.getAttribute('color'), 'tx'));
    if (el.getAttribute('bgcolor')) el.setAttribute('bgcolor', mapValue(el.getAttribute('bgcolor'), 'bg'));
    el.__muDone = el.getAttribute('style') + '|' + el.getAttribute('fill') + '|' + el.getAttribute('stroke');
  }
  function fixTree(node) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'STYLE' || node.tagName === 'LINK') { if (document.readyState !== 'loading') setTimeout(fixSheets, 0); return; }
    fixEl(node);
    var all = node.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) fixEl(all[i]);
  }

  /* ---------- 動き出し ---------- */
  /* ページにはじめから書いてあるCSSは、サイトにのせる前に色を置きかえてある。
     ここでは、あとからプログラムで足されたCSSと、要素に直接書かれた色だけを置きかえる */
  function markStatic() {
    if (!doneSheets) return;
    for (var k = 0; k < document.styleSheets.length; k++) { try { scanVars(document.styleSheets[k].cssRules); } catch (e) {} doneSheets.add(document.styleSheets[k]); }
  }
  var busy = false;
  function run() { if (document.body) fixTree(document.body); }
  markStatic();
  document.addEventListener('DOMContentLoaded', function () { markStatic(); run(); });
  window.addEventListener('load', run);
  var mo = new MutationObserver(function (list) {
    if (busy) return;
    busy = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) fixTree(m.addedNodes[j]); }
        else if (m.type === 'attributes') fixEl(m.target);
      }
    } finally { busy = false; }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke', 'bgcolor', 'color'] });
})();
