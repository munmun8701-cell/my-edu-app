/* =========================================================
   アプリさがし（mq-finder）2026-11-28  むん先生の学習クエスト
   ・ページの カードを読みとって、学年・教科・なまえで さがせるようにします
     （カードを ふやすと、自動で ここにも入ります。このファイルを なおす必要は ありません）
   ・通信は しません。記録は いままでと同じ（mun_favs・mun_quest_history・mun_visits）を使います
   ・あたらしく使う保存名：mun_my_grade（わたしの学年）／ mun_mqf（さいごに えらんだ教科）／ mun_mqf_open（ひらいたコーナー）
========================================================= */
(function () {
  'use strict';
  if (window.__mqFinder) return; window.__mqFinder = true;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LSX = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const J = (k, d) => { try { const v = JSON.parse(LSX.get(k)); return v == null ? d : v; } catch (e) { return d; } };
  const H = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tx = el => el ? String(el.dataset.plain || el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const G = name => { try { return (0, eval)(name); } catch (e) { return undefined; } };   // ページの なかの へんすうを 読む
  const isTeacher = () => !!G('teacherUnlocked');
  const touch = matchMedia('(pointer: coarse)').matches;

  /* ---------- 学年と教科 ---------- */
  const GRADES = [['all', 'ぜんぶ'], ['1', '小1'], ['2', '小2'], ['3', '小3'], ['4', '小4'], ['5', '小5'], ['6', '小6'], ['chu', '中学']];
  const GLABEL = { 1: '小1', 2: '小2', 3: '小3', 4: '小4', 5: '小5', 6: '小6', chu: '中学' };
  const SUBJ = [
    ['all', 'ぜんぶ', 'fa-border-all', '#00e5ff'], ['fav', 'お気に入り', 'fa-star', '#fbbf24'], ['recent', 'さいきん', 'fa-clock-rotate-left', '#22d3ee'], ['use', 'よく使う', 'fa-fire', '#fb923c'],
    ['math', 'さんすう', 'fa-calculator', '#00e5ff'], ['kokugo', 'こくご', 'fa-pen-nib', '#60a5fa'], ['shakai', 'しゃかい・歴史', 'fa-earth-asia', '#34d399'], ['eigo', 'えいご', 'fa-language', '#818cf8'],
    ['game', 'ゲーム', 'fa-gamepad', '#fb923c'], ['class', 'クラス・係', 'fa-users', '#f472b6'], ['support', '支援学級', 'fa-hands-holding-child', '#2dd4bf'], ['teacher', '先生用', 'fa-chalkboard-user', '#fb7185']
  ];
  const SUBJ_OF_CAT = { math1: 'math', math3: 'math', math4: 'math', math5: 'math', math6: 'math', kokugo: 'kokugo', social: 'shakai', history: 'shakai', eigo: 'eigo', eigo2: 'eigo', eigo3: 'eigo', eigojk: 'eigo', game: 'game', class: 'class', duty: 'class', support: 'support', teacher: 'teacher', grade1: 'game' };
  const GRADE_OF_CAT = { math1: ['1'], math3: ['3'], math4: ['4'], math5: ['5'], math6: ['6'], history: ['6'], grade1: ['1'], eigo: ['chu'], eigo2: ['chu'], eigo3: ['chu'], eigojk: ['chu'] };
  function gradesOf(cat, unit, title) {
    const out = new Set(GRADE_OF_CAT[cat] || []);
    const u = String(unit || '');
    if (/中学[1-3]年|高校受験/.test(u)) out.add('chu');
    else {
      let m;
      if ((m = u.match(/([1-6])〜([1-6])年/))) { for (let g = +m[1]; g <= +m[2]; g++) out.add(String(g)); }
      else if ((m = u.match(/([1-6])・([1-6])年/))) { out.add(m[1]); out.add(m[2]); }
      else if ((m = u.match(/([1-6])年/))) out.add(m[1]);
    }
    const t = String(title || '').match(/([1-6])年生/); if (t) out.add(t[1]);
    return out;
  }
  function subjOf(cat, unit) {
    const s = new Set([SUBJ_OF_CAT[cat] || 'game']);
    if (['class', 'duty', 'support', 'teacher'].includes(cat)) return s;   // 支援・クラス・先生用は そのままに
    const u = String(unit || '');
    if (/算数/.test(u)) s.add('math'); if (/国語/.test(u)) s.add('kokugo'); if (/社会|歴史/.test(u)) s.add('shakai'); if (/英語|外国語/.test(u)) s.add('eigo');
    return s;
  }

  /* ---------- ページの カードを まとめる（同じアプリは 1つに） ---------- */
  let CAT = [];
  function build() {
    const map = new Map(); let order = 0;
    $$('#app-sections .cat').forEach(sec => {
      const cat = sec.dataset.cat;
      if (cat === 'teacher' && !isTeacher()) return;
      $$('.app', sec).forEach(card => {
        const link = card.querySelector('.app-link'); if (!link) return;
        const href = link.tagName === 'A' ? link.getAttribute('href') : '';
        const tool = link.dataset ? link.dataset.tool : '';
        const key = href || ('tool:' + tool); if (!href && !tool) return;
        const title = tx(card.querySelector('.app-title'));
        const unit = card.dataset.unit || tx(card.querySelector('.app-unit'));
        let e = map.get(key);
        if (!e) {
          const ic = card.querySelector('.app-icon i, .app-icon svg');
          e = {
            key, href, tool, card, id: card.dataset.id, ids: [], title, unit, desc: tx(card.querySelector('.app-desc')),
            icon: ic && ic.tagName === 'I' ? ic.className.replace(/\bmi\b/, '').trim() : 'fa-solid fa-star',
            color: (getComputedStyle(sec).getPropertyValue('--c') || '').trim() || '#00e5ff',
            label: sec.dataset.label || '', cats: new Set(), grades: new Set(), subj: new Set(), order: order++
          };
          map.set(key, e);
        }
        e.ids.push(card.dataset.id); e.cats.add(cat);
        gradesOf(cat, unit, title).forEach(g => e.grades.add(g));
        subjOf(cat, unit).forEach(s => e.subj.add(s));
      });
    });
    CAT = Array.from(map.values());
  }

  /* ---------- 状態 ---------- */
  const saved = J('mun_mqf', {}) || {};
  const ST = { grade: LSX.get('mun_my_grade') || 'all', subj: saved.subj || 'all', q: '', sel: -1, list: [] };
  if (!GRADES.some(g => g[0] === ST.grade)) ST.grade = 'all';
  if (!SUBJ.some(s => s[0] === ST.subj) || ST.subj === 'teacher') ST.subj = 'all';
  const save = () => { LSX.set('mun_mqf', JSON.stringify({ subj: ST.subj })); };

  const favs = () => { const f = G('favorites'); return Array.isArray(f) ? f : J('mun_favs', []); };
  const isFav = e => e.ids.some(id => favs().includes(id));
  const matchQ = (e, q) => { const m = G('mqMatch'); try { if (typeof m === 'function') return m(e.card, q); } catch (x) {} return (e.title + e.unit + e.desc + (e.card.dataset.yomi || '')).toLowerCase().includes(q.toLowerCase()); };
  const gradeOK = e => ST.grade === 'all' || e.grades.has(ST.grade);
  const gText = e => { const a = Array.from(e.grades); if (!a.length) return ''; if (a.includes('chu')) return '中学'; const n = a.map(Number).sort((x, y) => x - y); return n.length > 1 ? `小${n[0]}〜${n[n.length - 1]}` : `小${n[0]}`; };

  /* ---------- しぼりこみ ---------- */
  function compute() {
    build();
    const q = ST.q.trim(); const S = ST.subj;
    let items, groups = [], note = '';
    if (q) {
      items = CAT.filter(e => matchQ(e, q));
      // 自分の学年 → どの学年でも → ほかの学年 の順
      const rank = e => (ST.grade !== 'all' && e.grades.has(ST.grade)) ? 0 : (e.grades.size === 0 ? 1 : 2);
      items.sort((a, b) => rank(a) - rank(b) || a.order - b.order);
      groups = [{ title: `「${q}」の けっか`, icon: 'fa-magnifying-glass', items }];
      note = 'なまえ・単元から、すべての学年をさがしています';
    } else if (S === 'fav') {
      items = CAT.filter(isFav); groups = [{ title: 'お気に入り', icon: 'fa-star', gc: '#fbbf24', items }];
    } else if (S === 'recent') {
      const h = J('mun_quest_history', []); items = h.map(t => CAT.find(e => e.title === t)).filter(Boolean);
      groups = [{ title: 'さいきん ひらいた アプリ', icon: 'fa-clock-rotate-left', items }];
    } else if (S === 'use') {
      const v = J('mun_visits', {}); const n = e => e.ids.reduce((a, id) => a + ((v[id] || {}).n || 0), 0);
      items = CAT.filter(e => n(e) > 0).sort((a, b) => n(b) - n(a)).slice(0, 24);
      groups = [{ title: 'よく使う アプリ', icon: 'fa-fire', gc: '#fb923c', items }];
    } else if (['class', 'support', 'teacher'].includes(S)) {
      items = CAT.filter(e => e.subj.has(S)); const s = SUBJ.find(x => x[0] === S);
      groups = byLabel(items, s); note = ST.grade !== 'all' ? 'このなかまは、学年に かかわらず ぜんぶ 出しています' : '';
    } else if (S === 'all') {
      if (ST.grade === 'all') {
        items = CAT.filter(e => !e.subj.has('teacher'));
        groups = byLabel(items);
      } else {
        const mine = CAT.filter(e => gradeOK(e) && !e.subj.has('support') && !e.subj.has('teacher'));
        groups = SUBJ.filter(s => ['math', 'kokugo', 'shakai', 'eigo', 'game'].includes(s[0])).map(s => ({ title: s[1], icon: s[2], gc: s[3], items: mine.filter(e => primary(e) === s[0]) })).filter(g => g.items.length);
        const free = CAT.filter(e => e.grades.size === 0 && e.subj.has('game'));
        if (free.length) groups.push({ title: 'どの学年でも あそべる', icon: 'fa-shapes', gc: '#a78bfa', items: free });
        items = groups.flatMap(g => g.items);
        note = 'クラス用・支援学級は、上の「なかま」から えらべます';
      }
    } else {
      items = CAT.filter(e => e.subj.has(S) && (gradeOK(e) || (S === 'game' && e.grades.size === 0)));
      const s = SUBJ.find(x => x[0] === S);
      groups = ST.grade === 'all' ? byGrade(items, s) : [{ title: `${GLABEL[ST.grade]}の ${s[1]}`, icon: s[2], gc: s[3], items }];
    }
    ST.list = groups.flatMap(g => g.items);
    return { groups, note, total: ST.list.length };
  }
  // いちばん近い教科（ゲームのコーナーにあっても、さんすう・こくご などが はっきりしていれば そちらへ）
  function primary(e) { for (const k of ['math', 'kokugo', 'shakai', 'eigo', 'game']) if (e.subj.has(k)) return k; return 'game'; }
  function byLabel(items, s) {
    const m = new Map();
    items.forEach(e => { if (!m.has(e.label)) m.set(e.label, []); m.get(e.label).push(e); });
    return Array.from(m, ([title, its]) => ({ title, icon: s ? s[2] : 'fa-folder-open', gc: its[0].color, items: its }));
  }
  function byGrade(items, s) {
    const out = [];
    for (const [g, lab] of GRADES.slice(1)) { const its = items.filter(e => e.grades.has(g)); if (its.length) out.push({ title: `${lab}`, icon: s[2], gc: s[3], items: its }); }
    const free = items.filter(e => e.grades.size === 0); if (free.length) out.push({ title: 'どの学年でも', icon: 'fa-shapes', gc: '#a78bfa', items: free });
    // 2つの学年にまたがるものは、1回だけ出す
    const seen = new Set(); out.forEach(gr => { gr.items = gr.items.filter(e => !seen.has(e.key) && seen.add(e.key)); });
    return out.filter(g => g.items.length);
  }

  /* ---------- 画面 ---------- */
  const ov = document.createElement('div'); ov.className = 'mqf-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'アプリさがし');
  ov.innerHTML = `<div class="mqf-dlg">
    <div class="mqf-hd">
      <div class="mqf-sr">
        <label class="mqf-in"><i class="fa-solid fa-magnifying-glass"></i><input type="search" id="mqf-q" placeholder="アプリのなまえ・たんげん（ひらがな・ローマ字もOK）" autocomplete="off" enterkeyhint="search"></label>
        <button class="mqf-ib" type="button" id="mqf-mic" title="声で さがす" aria-label="声で さがす"><i class="fa-solid fa-microphone"></i></button>
        <button class="mqf-ib" type="button" id="mqf-dice" title="おまかせで 1つ えらぶ" aria-label="おまかせ"><i class="fa-solid fa-dice"></i></button>
        <button class="mqf-ib x" type="button" id="mqf-x" title="とじる（Esc）" aria-label="とじる"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="mqf-fl" id="mqf-gr" role="group" aria-label="学年"></div>
      <div class="mqf-fl" id="mqf-sj" role="group" aria-label="なかま"></div>
    </div>
    <div class="mqf-st" id="mqf-st"></div>
    <div class="mqf-bd" id="mqf-bd"></div>
    <div class="mqf-ft"><span><kbd>↑</kbd><kbd>↓</kbd> えらぶ</span><span><kbd>Enter</kbd> ひらく</span><span><kbd>Esc</kbd> とじる</span><span style="margin-left:auto"><kbd>/</kbd> でいつでも ひらけます</span></div>
  </div>`;
  document.body.appendChild(ov);
  const qIn = $('#mqf-q', ov);

  function render() {
    const { groups, note, total } = compute();
    const counts = {};
    $('#mqf-gr', ov).innerHTML = `<span>学年</span>` + GRADES.map(([k, l]) => `<button type="button" class="mqf-c ${ST.grade === k ? 'on' : ''} ${ST.q ? 'dim' : ''}" data-g="${k}" style="--cc:#fbbf24">${l}</button>`).join('');
    const subs = SUBJ.filter(s => s[0] !== 'teacher' || isTeacher());
    $('#mqf-sj', ov).innerHTML = `<span>なかま</span>` + subs.map(([k, l, ic, c]) => `<button type="button" class="mqf-c ${ST.subj === k ? 'on' : ''} ${ST.q ? 'dim' : ''}" data-s="${k}" style="--cc:${c}"><i class="fa-solid ${ic}"></i>${l}${k === 'fav' ? `<span class="n">${favs().length}</span>` : ''}</button>`).join('');
    const gl = ST.grade === 'all' ? '' : `<b style="color:var(--accent-gold,#fbbf24)">${GLABEL[ST.grade]}</b>・`;
    $('#mqf-st', ov).innerHTML = `${ST.q ? '' : gl}<span><b>${total}</b> こ 見つかったよ</span><span class="sp"></span>${note ? `<span>${H(note)}</span>` : ''}${ST.q ? '<button type="button" id="mqf-clr">けす</button>' : ''}`;
    let i = 0; const ql = ST.q.trim();
    const row = e => {
      const idx = i++;
      const gt = gText(e);
      const inner = `<span class="ic"><i class="${H(e.icon)}"></i></span><span class="tx"><b>${mark(e.title, ql)}</b><small>${H(e.unit || e.desc)}</small></span>${gt ? `<span class="gr">${gt}</span>` : ''}`;
      const go = e.href ? `<a class="mqf-go" href="${H(e.href)}" data-i="${idx}">${inner}</a>` : `<button class="mqf-go" type="button" data-i="${idx}">${inner}</button>`;
      return `<div class="mqf-it" style="--c:${H(e.color)}" data-i="${idx}">${go}${e.id ? `<button class="mqf-fv ${isFav(e) ? 'on' : ''}" type="button" data-f="${idx}" aria-label="お気に入り"><i class="fa-solid fa-star"></i></button>` : ''}</div>`;
    };
    $('#mqf-bd', ov).innerHTML = total ? groups.map(g => `<section class="mqf-g"><h3 style="--gc:${H(g.gc || '#00e5ff')}"><i class="fa-solid ${H(g.icon || 'fa-folder-open')}"></i>${H(g.title)} <small>${g.items.length}こ</small></h3><div class="mqf-ls">${g.items.map(row).join('')}</div></section>`).join('')
      : empty();
    ST.sel = -1;
    if (window.paintIcons) try { window.paintIcons(); } catch (e) {}
  }
  function mark(t, q) {
    const s = H(t); if (!q) return s;
    const w = q.split(/[\s　]+/).filter(x => x && !/^[a-z0-9]+$/i.test(x));
    let out = s; w.forEach(x => { const k = H(x); if (k && out.includes(k)) out = out.split(k).join(`<mark class="mqf-mark">${k}</mark>`); });
    return out;
  }
  function empty() {
    if (ST.q) return `<div class="mqf-em"><b>「${H(ST.q)}」は 見つからなかったよ</b>ことばを みじかくしたり、ひらがなで 入れたりしてみてね。<br><button type="button" data-act="site">サイト全体（学習ガイドなど）から さがす</button></div>`;
    if (ST.subj === 'fav') return `<div class="mqf-em"><b>お気に入りは まだ ないよ</b>アプリの ☆ を おすと、ここに あつまります。</div>`;
    if (ST.subj === 'recent' || ST.subj === 'use') return `<div class="mqf-em"><b>まだ きろくが ないよ</b>アプリを ひらくと、ここに 出てきます。</div>`;
    return `<div class="mqf-em"><b>この学年の アプリは まだ ないよ</b><button type="button" data-act="allg">学年を「ぜんぶ」にする</button></div>`;
  }

  let lastFocus = null;
  function open(opt = {}) {
    if (opt.grade) { ST.grade = opt.grade; if (opt.grade !== 'all') LSX.set('mun_my_grade', opt.grade); }
    if (opt.subj) ST.subj = opt.subj;
    if (typeof opt.q === 'string') ST.q = opt.q;
    lastFocus = document.activeElement;
    qIn.value = ST.q; render();
    ov.classList.add('on'); document.body.classList.add('mqf-lock');
    $('#mqf-bd', ov).scrollTop = 0;
    if (!touch || opt.focus) setTimeout(() => qIn.focus(), 30);
    updateBar();
  }
  function close() {
    ov.classList.remove('on'); document.body.classList.remove('mqf-lock'); save(); updateBar();
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  window.mqFinderOpen = open;

  ov.addEventListener('click', e => {
    if (e.target === ov) { close(); return; }
    const g = e.target.closest('[data-g]'); if (g) { ST.grade = g.dataset.g; if (ST.grade !== 'all') LSX.set('mun_my_grade', ST.grade); else LSX.set('mun_my_grade', 'all'); ST.q = ''; qIn.value = ''; render(); updateBar(); return; }
    const s = e.target.closest('[data-s]'); if (s) { ST.subj = s.dataset.s; ST.q = ''; qIn.value = ''; save(); render(); return; }
    const f = e.target.closest('[data-f]'); if (f) { const it = ST.list[+f.dataset.f]; const tf = G('toggleFav'); if (it && typeof tf === 'function') { tf(it.id); render(); } return; }
    const a = e.target.closest('[data-act]');
    if (a && a.dataset.act === 'site') { location.href = './search.html?q=' + encodeURIComponent(ST.q); return; }
    if (a && a.dataset.act === 'allg') { ST.grade = 'all'; render(); return; }
    if (e.target.closest('#mqf-clr')) { ST.q = ''; qIn.value = ''; render(); qIn.focus(); return; }
    const go = e.target.closest('.mqf-go'); if (go) { launch(ST.list[+go.dataset.i], e, go); }
  });
  $('#mqf-x', ov).addEventListener('click', close);
  let qt; qIn.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { ST.q = qIn.value; render(); }, 90); });
  qIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const it = ST.list[ST.sel >= 0 ? ST.sel : 0]; if (it) launch(it); } });
  function launch(it, ev, el) {
    if (!it) return;
    try { const rh = G('recordHistory'); if (typeof rh === 'function') rh(it.title); } catch (e) {}
    try { const rv = G('mqRecordVisit'); if (typeof rv === 'function') rv(it.id); } catch (e) {}
    if (it.tool) { if (ev) ev.preventDefault(); close(); const t = G('openTeacherTool'); if (typeof t === 'function') t(it.tool); return; }
    if (!ev) location.href = it.href;   // Enter で ひらいたとき（クリックは リンクが そのまま開く）
  }
  // 声で さがす（このブラウザが 対応しているときだけ）
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) $('#mqf-mic', ov).remove();
  else $('#mqf-mic', ov).addEventListener('click', () => {
    const rec = new SR(); rec.lang = 'ja-JP'; rec.interimResults = false; const b = $('#mqf-mic', ov); b.style.borderColor = '#ef4444';
    rec.onresult = ev => { const t = ev.results[0][0].transcript.replace(/[。、]/g, ''); qIn.value = t; ST.q = t; render(); };
    rec.onend = () => { b.style.borderColor = ''; }; rec.onerror = () => { b.style.borderColor = ''; };
    try { rec.start(); } catch (e) {}
  });
  // おまかせ
  $('#mqf-dice', ov).addEventListener('click', () => {
    const pool = ST.list.filter(e => e.href); if (!pool.length) return;
    const it = pool[Math.floor(Math.random() * pool.length)];
    const k = ST.list.indexOf(it); select(k, true);
    const st = $('#mqf-st', ov); st.innerHTML = `🎲 おまかせ：<b>${H(it.title)}</b> <span class="sp"></span><button type="button" id="mqf-gogo">これにする ▶</button>`;
    $('#mqf-gogo', ov).onclick = () => launch(it);
  });
  // キーボード
  function select(k, scroll) {
    const its = $$('.mqf-it', ov); if (!its.length) return;
    ST.sel = Math.max(0, Math.min(its.length - 1, k));
    its.forEach((x, i) => x.classList.toggle('sel', i === ST.sel));
    if (scroll) its[ST.sel].scrollIntoView({ block: 'nearest' });
  }
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); select(ST.sel + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select(ST.sel - 1, true); }
    else if (e.key === 'Enter' && ST.sel >= 0 && e.target === qIn) { /* 上で しょり */ }
  });
  document.addEventListener('keydown', e => {
    if (ov.classList.contains('on')) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) { e.preventDefault(); open({ focus: true }); }
  });

  /* ---------- ページの いちばん上の バー ---------- */
  const bar = document.createElement('section'); bar.className = 'mqf-bar'; bar.setAttribute('aria-label', 'アプリをさがす');
  bar.innerHTML = `<div class="wrap">
    <div class="mqf-row">
      <button type="button" class="mqf-open" id="mqf-open"><i class="fa-solid fa-magnifying-glass"></i><span><b>アプリを さがす</b><small>なまえ・たんげん・学年・教科から すぐ見つかる</small></span><span class="mqf-kbd">/</span></button>
      <div class="mqf-grades" role="group" aria-label="学年で さがす"><span><i class="fa-solid fa-graduation-cap"></i> 学年で さがす</span>${GRADES.slice(1).map(([k, l]) => `<button type="button" class="mqf-gb" data-gb="${k}">${l}</button>`).join('')}<button type="button" class="mqf-gb mqf-gs" data-sp="1" title="支援学級のアプリ"><i class="fa-solid fa-hands-holding-child"></i> 支援</button></div>
    </div>
    <div class="mqf-mine" id="mqf-mine" hidden></div>
  </div>`;
  const anchor = $('#mq-todaybar') || $('main') && $('main').firstElementChild;
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor); else document.body.prepend(bar);
  $('#mqf-open', bar).addEventListener('click', () => open({ focus: true }));
  bar.addEventListener('click', e => {
    if (e.target.closest('[data-sp]')) { open({ grade: 'all', subj: 'support', q: '' }); return; }   // 支援学級：学年に関係なく、支援学級のアプリだけ
    const b = e.target.closest('[data-gb]'); if (b) open({ grade: b.dataset.gb, subj: 'all', q: '' });
  });
  function updateBar() {
    const mine = LSX.get('mun_my_grade');
    $$('.mqf-gb', bar).forEach(b => b.classList.toggle('is-mine', b.dataset.gb === mine));
    const box = $('#mqf-mine', bar);
    if (!mine || mine === 'all') { box.hidden = true; return; }
    build();
    // わたしの学年：お気に入り → よく使う → 学年のアプリ の順に 8こまで
    const v = J('mun_visits', {}); const n = e => e.ids.reduce((a, id) => a + ((v[id] || {}).n || 0), 0);
    const pool = CAT.filter(e => e.href && e.grades.has(mine) && !e.subj.has('support'));
    const pick = []; const add = e => { if (e && !pick.includes(e) && pick.length < 8) pick.push(e); };
    pool.filter(isFav).forEach(add); pool.slice().sort((a, b) => n(b) - n(a)).filter(e => n(e) > 0).forEach(add); pool.forEach(add);
    box.innerHTML = `<span class="mqf-mh"><i class="fa-solid fa-user-graduate"></i> ${GLABEL[mine]}の アプリ</span>` + pick.map(e => `<a href="${H(e.href)}" style="--c:${H(e.color)}" data-key="${H(e.key)}"><i class="${H(e.icon)}"></i>${H(e.title)}</a>`).join('') + `<button type="button" class="mqf-more" data-gb="${mine}">${GLABEL[mine]}の アプリを ぜんぶ見る（${pool.length}こ）▶</button>`;
    box.hidden = false;
    if (window.paintIcons) try { window.paintIcons(); } catch (e) {}
  }
  $('#mqf-mine', bar).addEventListener('click', e => {
    const a = e.target.closest('a[data-key]'); if (!a) return;
    const it = CAT.find(x => x.key === a.dataset.key); if (it) launch(it, e, a);
  });

  /* ---------- ヘッダーと、うかぶボタン ---------- */
  const nav = $('.site-nav');
  if (nav) { const a = document.createElement('a'); a.href = '#'; a.className = 'mqf-nav'; a.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> さがす'; a.addEventListener('click', e => { e.preventDefault(); open({ focus: true }); }); nav.prepend(a); }
  const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'mqf-fab'; fab.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> アプリを さがす'; fab.addEventListener('click', () => open());
  document.body.appendChild(fab);
  const onScroll = () => { const r = bar.getBoundingClientRect(); fab.classList.toggle('on', r.bottom < 0); };
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- ページの一覧：「すべて」のときは コーナーごとに さいしょの数こだけ ---------- */
  const LIMIT = () => (innerWidth < 700 ? 4 : 8);
  let openSecs = J('mun_mqf_open', []); if (!Array.isArray(openSecs)) openSecs = [];
  function collapse() {
    const q = ($('#quest-search') || {}).value || '';
    const cat = G('currentCat') || 'all';
    const active = !q.trim() && cat === 'all';
    $$('#app-sections .cat').forEach(sec => {
      const cards = $$('.app', sec).filter(c => !c.hidden);
      let btn = sec.querySelector(':scope > .mqf-morebtn');
      const id = sec.dataset.cat, lim = LIMIT();
      const cut = active && cards.length > lim + 1 && !openSecs.includes(id);
      cards.forEach((c, i) => c.classList.toggle('mqf-cut', cut && i >= lim));
      $$('.app', sec).filter(c => c.hidden).forEach(c => c.classList.remove('mqf-cut'));
      if (!active || cards.length <= lim + 1) { if (btn) btn.hidden = true; return; }
      if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mqf-morebtn'; sec.appendChild(btn); btn.addEventListener('click', () => toggleSec(id)); }
      btn.hidden = false;
      btn.innerHTML = cut ? `<i class="fa-solid fa-chevron-down"></i> のこり ${cards.length - lim}こも 見る（ぜんぶで ${cards.length}こ）` : `<i class="fa-solid fa-chevron-up"></i> たたむ`;
    });
  }
  function toggleSec(id) {
    const wasOpen = openSecs.includes(id);
    openSecs = wasOpen ? openSecs.filter(x => x !== id) : openSecs.concat(id);
    LSX.set('mun_mqf_open', JSON.stringify(openSecs)); collapse();
    if (wasOpen) { const s = $(`#app-sections .cat[data-cat="${id}"]`); if (s && s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: 'start' }); }
  }
  // ページの しぼりこみ（applyFilters）の あとに、毎回 たたむ
  const orig = G('applyFilters');
  if (typeof orig === 'function') {
    try { window.applyFilters = function () { const r = orig.apply(this, arguments); try { collapse(); } catch (e) {} return r; }; } catch (e) {}
  }
  const sortSel = $('#mq-sort'); if (sortSel) sortSel.addEventListener('change', () => setTimeout(collapse, 0));
  // ヘッダーのメニューが入りきらないときだけ、右はしをうすくして「横にスクロールできる」ことを示す
  function navFit() { const n = document.querySelector('.site-nav'); if (n) n.classList.toggle('is-scroll', n.scrollWidth > n.clientWidth + 2); }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { collapse(); navFit(); }, 150); });
  // applyFilters が 書きかえられない ブラウザのために、タブや検索の あとにも たたむ
  document.addEventListener('click', e => { if (e.target.closest('#chips .chip, .app .fav')) setTimeout(collapse, 0); });
  const qs = $('#quest-search'); if (qs) qs.addEventListener('input', () => setTimeout(collapse, 0));

  /* ---------- はじめ ---------- */
  function boot() {
    try { collapse(); } catch (e) {}
    updateBar(); onScroll();
    const p = new URLSearchParams(location.search);
    if (p.has('find') || location.hash === '#find') open({ q: p.get('find') || '' });
    if (window.paintIcons) try { window.paintIcons(); } catch (e) {}
  }
  boot();
  addEventListener('load', () => { try { collapse(); updateBar(); navFit(); } catch (e) {} });
  try { navFit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(navFit); } catch (e) {}
})();
