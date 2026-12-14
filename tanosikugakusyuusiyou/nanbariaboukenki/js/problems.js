/* =========================================================
   ナンバリア冒険記 ― もんだいの しくみ（1〜6年）
   各単元の gen() が 1問 をつくって返します。
   返す形：
   { text, answer, kind:'num'|'choice'|'rem', choices, unit,
     hint, explain, fig }
   分数は [[3/4]]、帯分数は [[1 2/3]] と書くと きれいに表示されます。
   ========================================================= */
(function () {
  'use strict';

  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  // 小数の誤差をなくす
  const fix = (x, d = 4) => Math.round(x * Math.pow(10, d)) / Math.pow(10, d);
  const fmt = (x) => String(fix(x)).replace(/\.?0+$/, (m) => (m.includes('.') ? '' : m));
  const num = (x) => String(fix(x));

  // 分数の文字
  function frac(n, d, mixed) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    n /= g; d /= g;
    if (d === 1) return String(n);
    if (mixed && n > d) {
      const w = Math.floor(n / d);
      const r = n % d;
      return `[[${w} ${r}/${d}]]`;
    }
    return `[[${n}/${d}]]`;
  }
  function fracRaw(n, d) { return `[[${n}/${d}]]`; }

  // せんたくしの 値（分数も 数に なおす）
  function val(str) {
    const m = String(str).match(/^\[\[(?:(\d+) )?(\d+)\/(\d+)\]\]$/);
    if (m) return (m[1] ? Number(m[1]) : 0) + Number(m[2]) / Number(m[3]);
    const n = Number(str);
    return isNaN(n) ? null : n;
  }
  // 4つのせんたくし（こたえ ＋ まちがい）。同じ 値の ものは 入れない
  function choices(correct, wrongs, n = 4) {
    correct = String(correct);
    const set = [correct];
    const vals = [val(correct)];
    const same = (v, s) => (v === null ? set.includes(s) : vals.some((x) => x !== null && Math.abs(x - v) < 1e-9));
    const add = (w) => {
      if (w === undefined || w === null) return;
      const s = String(w); const v = val(s);
      if (/\[\[0\//.test(s) || /\/0\]\]/.test(s)) return;
      if (set.includes(s) || same(v, s)) return;
      set.push(s); vals.push(v);
    };
    for (const w of wrongs) { if (set.length >= n) break; add(w); }
    let guard = 0;
    const fm = correct.match(/^\[\[(?:(\d+) )?(\d+)\/(\d+)\]\]$/);
    while (set.length < n && guard++ < 60) {
      if (fm) {
        const d = Number(fm[3]); const whole = fm[1] ? Number(fm[1]) : 0; const nn = Number(fm[2]) + whole * d + pick([-2, -1, 1, 2, 3]);
        if (nn > 0) add(frac(nn, d, !!fm[1]));
      } else {
        const c = Number(correct);
        if (isNaN(c)) break;
        const v = fix(c + pick([-3, -2, -1, 1, 2, 3, 10, -10]) * (Number.isInteger(c) ? 1 : 0.1));
        if (v >= 0) add(String(v));
      }
    }
    return shuffle(set);
  }
  function numChoices(ans, spread) {
    const out = [];
    const step = spread || Math.max(1, Math.round(Math.abs(ans) * 0.1));
    let guard = 0;
    while (out.length < 3 && guard++ < 60) {
      const d = pick([-2, -1, 1, 2]) * step + (Math.random() < 0.3 ? pick([-1, 1]) : 0);
      const v = fix(ans + d);
      if (v >= 0 && v !== ans && !out.includes(String(v))) out.push(String(v));
    }
    return choices(String(ans), out);
  }

  const P = (o) => Object.assign({ kind: 'num', hint: '', explain: '' }, o);

  /* ---------------- 1年 ---------------- */
  const g1 = [
    { id: 'g1_add', name: 'たしざん（10まで）', gen() {
      const a = R(1, 9), b = R(1, 10 - a);
      return P({ text: `${a} ＋ ${b} ＝ □`, answer: a + b,
        hint: `${a}から ${b}つ かぞえて みよう`, explain: `${a}と ${b}を あわせると ${a + b}。` });
    } },
    { id: 'g1_sub', name: 'ひきざん（10まで）', gen() {
      const a = R(2, 10), b = R(1, a - 1);
      return P({ text: `${a} − ${b} ＝ □`, answer: a - b,
        hint: `${a}こ から ${b}こ とると？`, explain: `${a}から ${b}を とると のこりは ${a - b}。` });
    } },
    { id: 'g1_addc', name: 'くりあがりの たしざん', gen() {
      const a = R(2, 9), b = R(11 - a > 9 ? 9 : 11 - a, 9);
      const need = 10 - a, rest = b - need;
      return P({ text: `${a} ＋ ${b} ＝ □`, answer: a + b,
        hint: `${a}は あと ${need}で 10だよ`,
        explain: `${b}を ${need}と ${rest}に わける。${a}＋${need}で 10、10と ${rest}で ${a + b}。` });
    } },
    { id: 'g1_subb', name: 'くりさがりの ひきざん', gen() {
      const a = R(11, 18), b = R(a - 9, 9);
      const one = a - 10;
      return P({ text: `${a} − ${b} ＝ □`, answer: a - b,
        hint: `10から ${b}を ひいて みよう`,
        explain: `${a}を 10と ${one}に わける。10−${b}で ${10 - b}、${10 - b}と ${one}で ${a - b}。` });
    } },
    { id: 'g1_three', name: '3つの かずの けいさん', gen() {
      if (Math.random() < 0.5) {
        const a = R(1, 6), b = R(1, 9 - a), c = R(1, 10 - a - b > 0 ? 10 - a - b : 1);
        return P({ text: `${a} ＋ ${b} ＋ ${c} ＝ □`, answer: a + b + c,
          hint: `まえから じゅんばんに けいさんしよう`, explain: `${a}＋${b}＝${a + b}、${a + b}＋${c}＝${a + b + c}。` });
      }
      const a = R(5, 10), b = R(1, a - 2), c = R(1, a - b);
      return P({ text: `${a} − ${b} − ${c} ＝ □`, answer: a - b - c,
        hint: `まえから じゅんばんに けいさんしよう`, explain: `${a}−${b}＝${a - b}、${a - b}−${c}＝${a - b - c}。` });
    } },
    { id: 'g1_big', name: '100までの かず', gen() {
      const t = R(1, 9), o = R(0, 9), n = t * 10 + o;
      const k = R(0, 2);
      if (k === 0) return P({ text: `10が ${t}こと 1が ${o}こで いくつ？`, answer: n,
        hint: `10が ${t}こで ${t * 10}だよ`, explain: `10が ${t}こで ${t * 10}、1が ${o}こで ${n}。` });
      if (k === 1) { const m = R(21, 98); return P({ text: `${m}より 1 大きい かずは？`, answer: m + 1,
        hint: `かずの せんで みぎへ 1つ`, explain: `${m}の つぎは ${m + 1}。` }); }
      const m = R(20, 99);
      return P({ text: `${m}は 10が なんこと 1が なんこ？ 10の かずを こたえよう`, answer: Math.floor(m / 10),
        hint: `じゅうの くらいを みよう`, explain: `${m}は 10が ${Math.floor(m / 10)}こと 1が ${m % 10}こ。` });
    } },
    { id: 'g1_clock', name: 'とけい（なんじ・なんじはん）', gen() {
      const h = R(1, 12), half = Math.random() < 0.5;
      const s = (hh, hf) => `${hh}じ${hf ? 'はん' : ''}`;
      const ans = s(h, half);
      const w = [s(h, !half), s(h === 12 ? 1 : h + 1, half), s(h === 1 ? 12 : h - 1, !half), s(h === 12 ? 1 : h + 1, !half)];
      return P({ kind: 'choice', text: 'とけいは なんじ？', answer: ans, choices: choices(ans, w),
        fig: { kind: 'clock', h, m: half ? 30 : 0 },
        hint: `みじかい はりで 「なんじ」、ながい はりで 「はん」か みよう`,
        explain: half ? `ながい はりが 6で 「はん」。みじかい はりは ${h}と ${h === 12 ? 1 : h + 1}の あいだで ${h}じはん。` : `ながい はりが 12、みじかい はりが ${h}で ${h}じ。` });
    } },
    { id: 'g1_word', name: 'ぶんしょうだい', gen() {
      const things = ['りんご', 'みかん', 'あめ', 'えんぴつ', 'カード', 'どんぐり'];
      const t = pick(things);
      const k = R(0, 2);
      if (k === 0) { const a = R(2, 9), b = R(1, 9); return P({ text: `${t}が ${a}こ あります。${b}こ もらうと、ぜんぶで なんこ？`, answer: a + b, unit: 'こ',
        hint: `「ぜんぶで」は たしざん`, explain: `${a}＋${b}＝${a + b}。` }); }
      if (k === 1) { const a = R(5, 15), b = R(1, a - 1); return P({ text: `${t}が ${a}こ あります。${b}こ たべると、のこりは なんこ？`, answer: a - b, unit: 'こ',
        hint: `「のこりは」は ひきざん`, explain: `${a}−${b}＝${a - b}。` }); }
      const a = R(5, 15), b = R(1, a - 1);
      return P({ text: `あかい ${t}が ${a}こ、あおい ${t}が ${b}こ。ちがいは なんこ？`, answer: a - b, unit: 'こ',
        hint: `「ちがいは」は ひきざん`, explain: `${a}−${b}＝${a - b}。` });
    } },
  ];

  /* ---------------- 2年 ---------------- */
  const g2 = [
    { id: 'g2_add', name: '2けたの たし算', gen() {
      const a = R(12, 89), b = R(11, 99 - (a % 10 === 0 ? 0 : 0));
      const s = a + b;
      return P({ text: `${a} ＋ ${b} ＝ □`, answer: s,
        hint: `一のくらいから じゅんに たそう`,
        explain: `一のくらい ${a % 10}＋${b % 10}＝${(a % 10) + (b % 10)}${(a % 10) + (b % 10) >= 10 ? '（十のくらいに 1 くり上がる）' : ''}。こたえは ${s}。` });
    } },
    { id: 'g2_sub', name: '2けたの ひき算', gen() {
      const a = R(30, 150), b = R(11, Math.min(a - 1, 99));
      return P({ text: `${a} − ${b} ＝ □`, answer: a - b,
        hint: `一のくらいが ひけない ときは 十のくらいから 1 かりよう`,
        explain: `${a}−${b}＝${a - b}。たしかめ：${a - b}＋${b}＝${a}。` });
    } },
    { id: 'g2_kuku1', name: 'かけ算九九（1〜5のだん）', gen() {
      const a = R(1, 5), b = R(1, 9);
      return P({ text: `${a} × ${b} ＝ □`, answer: a * b,
        hint: `${a}の だんは ${a}ずつ ふえるよ`, explain: `${a}×${b}＝${a * b}（${a}が ${b}こ ぶん）。` });
    } },
    { id: 'g2_kuku2', name: 'かけ算九九（6〜9のだん）', gen() {
      const a = R(6, 9), b = R(1, 9);
      return P({ text: `${a} × ${b} ＝ □`, answer: a * b,
        hint: `${a}×${b - 1 || 1}に ${a}を たすと？`, explain: `${a}×${b}＝${a * b}。${b}×${a}と おなじ こたえ。` });
    } },
    { id: 'g2_length', name: '長さ（cm・mm・m）', gen() {
      const k = R(0, 2);
      if (k === 0) { const c = R(1, 15), m = R(1, 9); return P({ text: `${c}cm ${m}mm は 何mm？`, answer: c * 10 + m, unit: 'mm',
        hint: `1cm ＝ 10mm`, explain: `${c}cmは ${c * 10}mm。${c * 10}＋${m}＝${c * 10 + m}mm。` }); }
      if (k === 1) { const v = R(11, 99); return P({ text: `${v}mm は 何cm 何mm？ 「cm」の 数を こたえよう`, answer: Math.floor(v / 10), unit: 'cm',
        hint: `10mm で 1cm`, explain: `${v}mm ＝ ${Math.floor(v / 10)}cm ${v % 10}mm。` }); }
      const m = R(1, 3), c = R(5, 95);
      return P({ text: `${m}m ${c}cm は 何cm？`, answer: m * 100 + c, unit: 'cm',
        hint: `1m ＝ 100cm`, explain: `${m}mは ${m * 100}cm。${m * 100}＋${c}＝${m * 100 + c}cm。` });
    } },
    { id: 'g2_1000', name: '1000までの 数', gen() {
      const k = R(0, 2);
      if (k === 0) { const h = R(1, 9), t = R(0, 9), o = R(0, 9); return P({ text: `100を ${h}こ、10を ${t}こ、1を ${o}こ あわせた 数は？`, answer: h * 100 + t * 10 + o,
        hint: `百のくらい・十のくらい・一のくらいに ならべよう`, explain: `${h}${t}${o} → ${h * 100 + t * 10 + o}。` }); }
      if (k === 1) { const t = R(11, 99); return P({ text: `10を ${t}こ あつめた 数は？`, answer: t * 10,
        hint: `10が 10こで 100`, explain: `10が ${t}こで ${t * 10}。` }); }
      const v = pick([1000, 500, 300, 700]); const d = pick([1, 10, 100]);
      return P({ text: `${v}より ${d} 小さい 数は？`, answer: v - d,
        hint: `数の線で 左へ ${d}`, explain: `${v}−${d}＝${v - d}。` });
    } },
    { id: 'g2_volume', name: 'かさ（L・dL・mL）', gen() {
      const k = R(0, 2);
      if (k === 0) { const l = R(1, 5), d = R(1, 9); return P({ text: `${l}L ${d}dL は 何dL？`, answer: l * 10 + d, unit: 'dL',
        hint: `1L ＝ 10dL`, explain: `${l}Lは ${l * 10}dL。${l * 10}＋${d}＝${l * 10 + d}dL。` }); }
      if (k === 1) { const l = R(1, 3); return P({ text: `${l}L は 何mL？`, answer: l * 1000, unit: 'mL',
        hint: `1L ＝ 1000mL`, explain: `1Lは 1000mL。${l}Lは ${l * 1000}mL。` }); }
      const d = R(1, 9);
      return P({ text: `${d}dL は 何mL？`, answer: d * 100, unit: 'mL',
        hint: `1dL ＝ 100mL`, explain: `1dLは 100mL。${d}dLは ${d * 100}mL。` });
    } },
    { id: 'g2_time', name: '時こくと 時間', gen() {
      const k = R(0, 2);
      if (k === 0) return pick([
        P({ text: '1時間は 何分？', answer: 60, unit: '分', hint: '長いはりが 1まわり', explain: '1時間 ＝ 60分。' }),
        P({ text: '1日は 何時間？', answer: 24, unit: '時間', hint: '午前12時間＋午後12時間', explain: '1日 ＝ 24時間。' }),
        P({ text: '午前は 何時間？', answer: 12, unit: '時間', hint: 'みじかいはりが 1まわり', explain: '午前は 12時間。' }),
      ]);
      const h = R(7, 10), m = pick([10, 20, 30, 40]), add = pick([10, 20, 30]);
      let mm = m + add, hh = h; if (mm >= 60) { mm -= 60; hh += 1; }
      const s = (a, b) => `${a}時${b === 0 ? '' : b + '分'}`;
      const ans = s(hh, mm);
      if (k === 1) return P({ kind: 'choice', text: `とけいの 時こくの ${add}分後は？`, answer: ans,
        choices: choices(ans, [s(hh, (mm + 10) % 60), s(h, m + add > 50 ? 50 : m + add === 60 ? 50 : m), s(hh + 1, mm), s(h, (m + 5) % 60)]),
        fig: { kind: 'clock', h, m }, hint: '長いはりを すすめて みよう', explain: `${s(h, m)}の ${add}分後は ${ans}。` });
      return P({ text: `${h}時${m}分から ${s(hh, mm)}までは 何分？`, answer: add, unit: '分',
        hint: '長いはりが いくつ すすんだかな', explain: `長いはりが ${add}分 すすむので ${add}分。` });
    } },
    { id: 'g2_shape', name: '三角形と 四角形', gen() {
      const qs = [
        P({ kind: 'choice', text: '三角形の へんは いくつ？', answer: '3', choices: choices('3', ['4', '2', '5']), fig: { kind: 'tri' }, hint: 'まっすぐな 線を かぞえよう', explain: '三角形は 3本の へん、3つの ちょう点。' }),
        P({ kind: 'choice', text: '四角形の ちょう点は いくつ？', answer: '4', choices: choices('4', ['3', '5', '8']), fig: { kind: 'rect', w: 5, h: 3 }, hint: 'かどを かぞえよう', explain: '四角形は 4つの ちょう点。' }),
        P({ kind: 'choice', text: '4つの かどが みんな 直角で、4つの へんの 長さが みんな 同じ 四角形は？', answer: '正方形', choices: choices('正方形', ['長方形', '直角三角形', '三角形']), fig: { kind: 'rect', w: 4, h: 4 }, hint: 'へんの 長さに 注目', explain: '4つの へんが 同じ 長さなら 正方形。' }),
        P({ kind: 'choice', text: '直角の かどが ある 三角形を 何と いう？', answer: '直角三角形', choices: choices('直角三角形', ['正方形', '長方形', '二等辺三角形']), fig: { kind: 'rtri' }, hint: '直角が あるよ', explain: '直角の かどが ある 三角形は 直角三角形。' }),
      ];
      const w = R(3, 9), h = R(2, 8);
      qs.push(P({ text: `たて ${h}cm、よこ ${w}cmの 長方形。まわりの 長さは 何cm？`, answer: (w + h) * 2, unit: 'cm', fig: { kind: 'rect', w, h, label: true },
        hint: '4つの へんを ぜんぶ たそう', explain: `${h}＋${w}＋${h}＋${w}＝${(w + h) * 2}cm。` }));
      return pick(qs);
    } },
    { id: 'g2_word', name: 'かけ算の 文しょうだい', gen() {
      const a = R(2, 9), b = R(2, 9);
      const t = pick([['ふくろ', 'あめ', 'こ'], ['はこ', 'ケーキ', 'こ'], ['車', '人', '人'], ['さら', 'いちご', 'こ']]);
      return P({ text: `1${t[0]}に ${t[1]}が ${a}${t[2]}ずつ。${b}${t[0]}では 何${t[2]}？`, answer: a * b, unit: t[2],
        hint: `「1つ分の数 × いくつ分」`, explain: `${a}×${b}＝${a * b}${t[2]}。` });
    } },
  ];

  /* ---------------- 3年 ---------------- */
  const g3 = [
    { id: 'g3_rule', name: 'かけ算の きまり', gen() {
      const k = R(0, 3);
      if (k === 0) { const a = R(2, 9), b = R(2, 9); return P({ text: `${a} × □ ＝ ${a * b}`, answer: b,
        hint: `${a}の だんで ${a * b}に なるのは？`, explain: `${a}×${b}＝${a * b}なので □は ${b}。` }); }
      if (k === 1) { const a = R(2, 9); return P({ text: `${a} × 10 ＝ □`, answer: a * 10,
        hint: `${a}×9 に ${a}を たすと？`, explain: `${a}×10＝${a * 10}。` }); }
      if (k === 2) { const a = R(1, 9); return P({ text: Math.random() < 0.5 ? `${a} × 0 ＝ □` : `0 × ${a} ＝ □`, answer: 0,
        hint: `0を かけると…？`, explain: `どんな 数に 0を かけても 0。` }); }
      const a = R(3, 9), b = R(3, 9);
      return P({ text: `${a} × ${b} ＝ ${a} × ${b - 1} ＋ □`, answer: a,
        hint: `かける数が 1 ふえると こたえは いくつ ふえる？`, explain: `かける数が 1 ふえると、こたえは ${a} ふえる。` });
    } },
    { id: 'g3_div', name: 'わり算', gen() {
      const b = R(2, 9), q = R(1, 9);
      return P({ text: `${b * q} ÷ ${b} ＝ □`, answer: q,
        hint: `${b}の だんで ${b * q}に なるのは？`, explain: `${b}×${q}＝${b * q} だから ${b * q}÷${b}＝${q}。` });
    } },
    { id: 'g3_divr', name: 'あまりの ある わり算', gen() {
      const b = R(2, 9), q = R(1, 9), r = R(1, b - 1);
      const a = b * q + r;
      return P({ kind: 'rem', text: `${a} ÷ ${b} ＝ □ あまり □`, answer: { q, r },
        hint: `${b}の だんで ${a}を こえない いちばん 大きい 数は？`,
        explain: `${b}×${q}＝${b * q}、${a}−${b * q}＝${r}。こたえは ${q} あまり ${r}。あまりは わる数(${b})より 小さい。` });
    } },
    { id: 'g3_addsub', name: '3けたの たし算・ひき算', gen() {
      if (Math.random() < 0.5) { const a = R(120, 680), b = R(110, 320);
        return P({ text: `${a} ＋ ${b} ＝ □`, answer: a + b, hint: '一のくらいから じゅんに', explain: `${a}＋${b}＝${a + b}。` }); }
      const a = R(300, 999), b = R(105, a - 50);
      return P({ text: `${a} − ${b} ＝ □`, answer: a - b, hint: 'くり下がりに 気をつけよう', explain: `${a}−${b}＝${a - b}。たしかめ：${a - b}＋${b}＝${a}。` });
    } },
    { id: 'g3_big', name: '大きい数（万）', gen() {
      const k = R(0, 2);
      if (k === 0) { const m = R(1, 9), s = R(0, 9), h = R(0, 9); const v = m * 10000 + s * 1000 + h * 100;
        return P({ text: `1万を ${m}こ、千を ${s}こ、百を ${h}こ あわせた 数は？`, answer: v, hint: '一万のくらい・千のくらい・百のくらい', explain: `${v.toLocaleString('ja-JP')}（${v}）。` }); }
      if (k === 1) { const v = R(12, 980); return P({ text: `${v}を 10倍 した 数は？`, answer: v * 10, hint: '10倍すると 0が 1つ つく', explain: `${v}×10＝${v * 10}。` }); }
      const v = R(2, 98) * 10; return P({ text: `${v}を 10で わった 数は？`, answer: v / 10, hint: '一のくらいの 0を とる', explain: `${v}÷10＝${v / 10}。` });
    } },
    { id: 'g3_mul1', name: 'かけ算の ひっ算（×1けた）', gen() {
      const a = Math.random() < 0.6 ? R(12, 98) : R(102, 450), b = R(2, 9);
      return P({ text: `${a} × ${b} ＝ □`, answer: a * b,
        hint: `一のくらいから かけて、くり上がりを たそう`, explain: `${a}×${b}＝${a * b}。` });
    } },
    { id: 'g3_mul2', name: 'かけ算の ひっ算（×2けた）', gen() {
      const a = R(12, 79), b = R(11, 49);
      return P({ text: `${a} × ${b} ＝ □`, answer: a * b,
        hint: `${a}×${b % 10} と ${a}×${Math.floor(b / 10) * 10} を たそう`,
        explain: `${a}×${b % 10}＝${a * (b % 10)}、${a}×${Math.floor(b / 10) * 10}＝${a * Math.floor(b / 10) * 10}。あわせて ${a * b}。` });
    } },
    { id: 'g3_length', name: '長さ（km・m）', gen() {
      if (Math.random() < 0.5) { const k = R(1, 5), m = R(10, 990); return P({ text: `${k}km ${m}m は 何m？`, answer: k * 1000 + m, unit: 'm', hint: '1km ＝ 1000m', explain: `${k}kmは ${k * 1000}m。${k * 1000}＋${m}＝${k * 1000 + m}m。` }); }
      const v = R(1100, 4900); return P({ text: `${v}m は 何km 何m？ 「km」の 数を こたえよう`, answer: Math.floor(v / 1000), unit: 'km', hint: '1000m で 1km', explain: `${v}m ＝ ${Math.floor(v / 1000)}km ${v % 1000}m。` });
    } },
    { id: 'g3_weight', name: '重さ（g・kg・t）', gen() {
      const k = R(0, 2);
      if (k === 0) { const a = R(1, 5), g = R(10, 990); return P({ text: `${a}kg ${g}g は 何g？`, answer: a * 1000 + g, unit: 'g', hint: '1kg ＝ 1000g', explain: `${a}kgは ${a * 1000}g。あわせて ${a * 1000 + g}g。` }); }
      if (k === 1) return P({ text: '1t は 何kg？', answer: 1000, unit: 'kg', hint: '1t ＝ 1000kg', explain: '1t ＝ 1000kg。' });
      const a = R(200, 800), b = R(100, 900); return P({ text: `${a}gの かごに ${b}gの りんごを 入れると 何g？`, answer: a + b, unit: 'g', hint: 'たし算で もとめよう', explain: `${a}＋${b}＝${a + b}g。` });
    } },
    { id: 'g3_dec', name: '小数（0.1）', gen() {
      const a = R(1, 29) / 10, b = R(1, 19) / 10;
      if (Math.random() < 0.5) return P({ text: `${num(a)} ＋ ${num(b)} ＝ □`, answer: fix(a + b), hint: '0.1が いくつ分か 考えよう', explain: `0.1が ${Math.round(a * 10)}こと ${Math.round(b * 10)}こで ${Math.round((a + b) * 10)}こ → ${num(a + b)}。` });
      const x = Math.max(a, b), y = Math.min(a, b);
      return P({ text: `${num(x)} − ${num(y)} ＝ □`, answer: fix(x - y), hint: '0.1が いくつ分か 考えよう', explain: `0.1が ${Math.round(x * 10)}こから ${Math.round(y * 10)}こ ひいて ${Math.round((x - y) * 10)}こ → ${num(x - y)}。` });
    } },
    { id: 'g3_frac', name: '分数', gen() {
      const d = R(3, 9), a = R(1, d - 2), b = R(1, d - a - 1 > 0 ? d - a - 1 : 1);
      if (Math.random() < 0.3) { const k = R(2, d - 1); const ans = fracRaw(k, d);
        return P({ kind: 'choice', text: `${fracRaw(1, d)}を ${k}こ あつめた 数は？`, answer: ans, choices: choices(ans, [fracRaw(1, d * k), fracRaw(k, d + k), fracRaw(d, k), fracRaw(k + 1, d)]),
          hint: `分母は そのまま`, explain: `${fracRaw(1, d)}が ${k}こで ${ans}。` }); }
      const plus = Math.random() < 0.6 || a === b;
      const n = plus ? a + b : Math.max(a, b) - Math.min(a, b);
      const ans = fracRaw(n, d);
      const t = plus ? `${fracRaw(a, d)} ＋ ${fracRaw(b, d)} ＝ □` : `${fracRaw(Math.max(a, b), d)} − ${fracRaw(Math.min(a, b), d)} ＝ □`;
      return P({ kind: 'choice', text: t, answer: ans, choices: choices(ans, [fracRaw(n, d * 2), fracRaw(n + 1, d), fracRaw(plus ? a + b : n, d + d), fracRaw(Math.abs(n - 1) || 2, d)]),
        hint: '分母は そのまま、分子だけ 計算', explain: `${fracRaw(1, d)}が ${n}こ分 → ${ans}。` });
    } },
    { id: 'g3_time', name: '時こくと 時間（分・秒）', gen() {
      const k = R(0, 2);
      if (k === 0) { const m = R(1, 4), s = pick([10, 20, 30, 40, 50]); return P({ text: `${m}分${s}秒は 何秒？`, answer: m * 60 + s, unit: '秒', hint: '1分 ＝ 60秒', explain: `${m}分は ${m * 60}秒。${m * 60}＋${s}＝${m * 60 + s}秒。` }); }
      if (k === 1) { const h = R(8, 10), m = pick([30, 40, 50]), add = pick([30, 40, 50]); const total = m + add; return P({ text: `${h}時${m}分から ${add}分後の 時こくの 「分」は？`, answer: total % 60, unit: '分', hint: `${h + 1}時まで あと ${60 - m}分`, explain: `${h}時${m}分の ${add}分後は ${h + Math.floor(total / 60)}時${total % 60}分。` }); }
      const h = R(8, 10), m = pick([20, 30, 40, 50]), m2 = pick([10, 20, 30]); const diff = (60 - m) + m2;
      return P({ text: `${h}時${m}分から ${h + 1}時${m2}分までは 何分？`, answer: diff, unit: '分', hint: `${h + 1}時で 区切ろう`, explain: `${h + 1}時まで ${60 - m}分、そこから ${m2}分。あわせて ${diff}分。` });
    } },
    { id: 'g3_circle', name: '円と球', gen() {
      const r = R(2, 15);
      const k = R(0, 2);
      if (k === 0) return P({ text: `半径 ${r}cmの 円の 直径は 何cm？`, answer: r * 2, unit: 'cm', fig: { kind: 'circle', r, show: 'r' }, hint: '直径は 半径の 2つ分', explain: `${r}×2＝${r * 2}cm。` });
      if (k === 1) return P({ text: `直径 ${r * 2}cmの 円の 半径は 何cm？`, answer: r, unit: 'cm', fig: { kind: 'circle', r, show: 'd' }, hint: '半径は 直径の 半分', explain: `${r * 2}÷2＝${r}cm。` });
      return P({ text: `直径 ${r * 2}cmの ボールが 3こ、ぴったり 一列に ならんだ はこ。はこの 長さは 何cm？`, answer: r * 6, unit: 'cm', hint: '直径が 3つ分', explain: `${r * 2}×3＝${r * 6}cm。` });
    } },
    { id: 'g3_word', name: 'かけ算・わり算の 文しょうだい', gen() {
      const k = R(0, 2);
      if (k === 0) { const b = R(2, 9), q = R(2, 9); return P({ text: `${b * q}まいの カードを ${b}人で 同じ 数ずつ 分けると、1人 何まい？`, answer: q, unit: 'まい', hint: '分けるのは わり算', explain: `${b * q}÷${b}＝${q}まい。` }); }
      if (k === 1) { const b = R(3, 8), q = R(2, 8), r = R(1, b - 1); const a = b * q + r; return P({ text: `${a}人が ${b}人ずつ 長いすに すわる。全員 すわるには 長いすは 何きゃく いる？`, answer: q + 1, unit: 'きゃく', hint: 'あまりの 人も すわれるように', explain: `${a}÷${b}＝${q}あまり${r}。あまりの ${r}人の ために もう1きゃく → ${q + 1}きゃく。` }); }
      const p = R(3, 9) * 10, n = R(3, 9); return P({ text: `1こ ${p}円の パンを ${n}こ 買うと 何円？`, answer: p * n, unit: '円', hint: '1こ分 × こ数', explain: `${p}×${n}＝${p * n}円。` });
    } },
  ];

  /* ---------------- 4年 ---------------- */
  const g4 = [
    { id: 'g4_big', name: '大きい数（億・兆）', gen() {
      const k = R(0, 2);
      if (k === 0) { const ans = '1兆'; return P({ kind: 'choice', text: '1000億を 10こ あつめた 数は？', answer: ans, choices: choices(ans, ['1万億', '10億', '100億']), hint: '1000億の 10倍', explain: '1000億×10＝1兆。' }); }
      if (k === 1) { const a = R(2, 9); const ans = `${a * 10}億`; return P({ kind: 'choice', text: `${a}億を 10倍 した 数は？`, answer: ans, choices: choices(ans, [`${a}0万`, `${a}兆`, `${a * 100}億`]), hint: '10倍で くらいが 1つ 上がる', explain: `${a}億×10＝${a * 10}億。` }); }
      const a = R(2, 9); const ans = `${a}億`; return P({ kind: 'choice', text: `1億を ${a}こ あつめた 数は？`, answer: ans, choices: choices(ans, [`${a}万`, `${a}兆`, `${a}0億`]), hint: '1億が いくつ分', explain: `1億が ${a}こで ${a}億。` });
    } },
    { id: 'g4_div1', name: 'わり算の ひっ算（÷1けた）', gen() {
      const b = R(2, 9), q = R(12, 99), r = Math.random() < 0.5 ? 0 : R(1, b - 1);
      const a = b * q + r;
      if (r === 0) return P({ text: `${a} ÷ ${b} ＝ □`, answer: q, hint: '大きい くらいから じゅんに わろう', explain: `${a}÷${b}＝${q}。たしかめ：${b}×${q}＝${a}。` });
      return P({ kind: 'rem', text: `${a} ÷ ${b} ＝ □ あまり □`, answer: { q, r }, hint: '大きい くらいから じゅんに', explain: `${b}×${q}＝${b * q}、あまり ${r}。たしかめ：${b}×${q}＋${r}＝${a}。` });
    } },
    { id: 'g4_div2', name: '2けたで わる わり算', gen() {
      const b = R(12, 39), q = R(2, 9), r = Math.random() < 0.5 ? 0 : R(1, b - 1);
      const a = b * q + r;
      if (r === 0) return P({ text: `${a} ÷ ${b} ＝ □`, answer: q, hint: `${b}を 何十と みて 見当を つけよう`, explain: `${b}×${q}＝${a}だから ${q}。` });
      return P({ kind: 'rem', text: `${a} ÷ ${b} ＝ □ あまり □`, answer: { q, r }, hint: `${b}を ${Math.round(b / 10) * 10}と みて 見当を つけよう`, explain: `${b}×${q}＝${b * q}、${a}−${b * q}＝${r}。` });
    } },
    { id: 'g4_round', name: 'がい数（四しゃ五入）', gen() {
      const v = R(1200, 98999);
      const k = R(0, 1);
      if (k === 0) { const ans = Math.round(v / 100) * 100; return P({ text: `${v}を 四しゃ五入して 百のくらいまでの がい数に すると？`, answer: ans, hint: '十のくらいを 見よう（5いじょうは 切り上げ）', explain: `十のくらいは ${Math.floor(v / 10) % 10}。→ ${ans}。` }); }
      const ans = Math.round(v / 1000) * 1000; return P({ text: `${v}を 四しゃ五入して 千のくらいまでの がい数に すると？`, answer: ans, hint: '百のくらいを 見よう', explain: `百のくらいは ${Math.floor(v / 100) % 10}。→ ${ans}。` });
    } },
    { id: 'g4_order', name: '計算の じゅんじょ', gen() {
      const a = R(2, 20), b = R(2, 9), c = R(2, 9);
      const forms = [
        () => P({ text: `${a} ＋ ${b} × ${c} ＝ □`, answer: a + b * c, hint: 'かけ算を 先に', explain: `${b}×${c}＝${b * c}を 先に。${a}＋${b * c}＝${a + b * c}。` }),
        () => P({ text: `( ${a} ＋ ${b} ) × ${c} ＝ □`, answer: (a + b) * c, hint: '（ ）の 中を 先に', explain: `${a}＋${b}＝${a + b}、${a + b}×${c}＝${(a + b) * c}。` }),
        () => { const q = R(2, 9), d = R(2, 9); const big = R(q + 1, 40); return P({ text: `${big + q} − ${q * d} ÷ ${d} ＝ □`, answer: big, hint: 'わり算を 先に', explain: `${q * d}÷${d}＝${q}を 先に。${big + q}−${q}＝${big}。` }); },
      ];
      return pick(forms)();
    } },
    { id: 'g4_dec', name: '小数の たし算・ひき算', gen() {
      const a = R(101, 899) / 100, b = R(11, 499) / 100;
      if (Math.random() < 0.5) return P({ text: `${num(a)} ＋ ${num(b)} ＝ □`, answer: fix(a + b), hint: '小数点の いちを そろえよう', explain: `${num(a)}＋${num(b)}＝${num(a + b)}。` });
      const x = Math.max(a, b), y = Math.min(a, b);
      return P({ text: `${num(x)} − ${num(y)} ＝ □`, answer: fix(x - y), hint: '小数点の いちを そろえよう', explain: `${num(x)}−${num(y)}＝${num(x - y)}。` });
    } },
    { id: 'g4_decmd', name: '小数 × ÷ 整数', gen() {
      if (Math.random() < 0.5) { const a = R(11, 99) / 10, b = R(2, 9); return P({ text: `${num(a)} × ${b} ＝ □`, answer: fix(a * b), hint: `${Math.round(a * 10)}×${b}を 計算して、小数点を うとう`, explain: `${Math.round(a * 10)}×${b}＝${Math.round(a * 10) * b}、小数点を 1けた もどして ${num(a * b)}。` }); }
      const b = R(2, 9), q = R(11, 49) / 10; const a = fix(q * b);
      return P({ text: `${num(a)} ÷ ${b} ＝ □`, answer: q, hint: '整数と 同じように わって、小数点を そろえよう', explain: `${num(a)}÷${b}＝${num(q)}。` });
    } },
    { id: 'g4_frac', name: '分数（帯分数・仮分数）', gen() {
      const d = R(3, 8);
      const k = R(0, 2);
      if (k === 0) { const w = R(1, 3), n = R(1, d - 1); const ans = fracRaw(w * d + n, d);
        return P({ kind: 'choice', text: `帯分数 ${`[[${w} ${n}/${d}]]`} を 仮分数に すると？`, answer: ans, choices: choices(ans, [fracRaw(w + n, d), fracRaw(w * n + d, d), fracRaw(w * d + n, d + 1)]), hint: `${w}は ${fracRaw(w * d, d)}`, explain: `${w}＝${fracRaw(w * d, d)}、あわせて ${ans}。` }); }
      if (k === 1) { const n = R(d + 1, d * 3 - 1); if (n % d === 0) return this.gen(); const ans = `[[${Math.floor(n / d)} ${n % d}/${d}]]`;
        return P({ kind: 'choice', text: `仮分数 ${fracRaw(n, d)} を 帯分数に すると？`, answer: ans, choices: choices(ans, [`[[${Math.floor(n / d) + 1} ${n % d}/${d}]]`, `[[${n % d} ${Math.floor(n / d)}/${d}]]`, `[[${Math.floor(n / d)} ${(n % d) + 1 < d ? (n % d) + 1 : 1}/${d}]]`]), hint: `${n}÷${d}を 計算しよう`, explain: `${n}÷${d}＝${Math.floor(n / d)}あまり${n % d} → ${ans}。` }); }
      const a = R(2, d * 2), b = R(2, d * 2); const ans = frac(a + b, d, true);
      return P({ kind: 'choice', text: `${fracRaw(a, d)} ＋ ${fracRaw(b, d)} ＝ □`, answer: ans, choices: choices(ans, [fracRaw(a + b, d * 2), frac(a + b + 1, d, true), frac(Math.abs(a + b - 1), d, true), fracRaw(a + b, d + d)]), hint: '分母は そのまま', explain: `分子を たして ${fracRaw(a + b, d)}。${ans !== fracRaw(a + b, d) ? 'かんたんに すると ' + ans + '。' : ''}` });
    } },
    { id: 'g4_area', name: '面積', gen() {
      const k = R(0, 2);
      if (k === 0) { const w = R(3, 15), h = R(2, 12); return P({ text: `たて ${h}cm、よこ ${w}cmの 長方形の 面積は？`, answer: w * h, unit: 'cm²', fig: { kind: 'rect', w, h, label: true }, hint: 'たて × よこ', explain: `${h}×${w}＝${w * h}cm²。` }); }
      if (k === 1) { const s = R(2, 12); return P({ text: `1辺 ${s}cmの 正方形の 面積は？`, answer: s * s, unit: 'cm²', fig: { kind: 'rect', w: s, h: s, label: true }, hint: '1辺 × 1辺', explain: `${s}×${s}＝${s * s}cm²。` }); }
      return pick([
        P({ text: '1m² は 何cm²？', answer: 10000, unit: 'cm²', hint: '100cm × 100cm', explain: '100×100＝10000cm²。' }),
        P({ text: '1a（アール）は 何m²？', answer: 100, unit: 'm²', hint: '1辺 10mの 正方形', explain: '10×10＝100m²。' }),
        P({ text: '1ha（ヘクタール）は 何m²？', answer: 10000, unit: 'm²', hint: '1辺 100mの 正方形', explain: '100×100＝10000m²。' }),
      ]);
    } },
    { id: 'g4_angle', name: '角の 大きさ', gen() {
      const k = R(0, 2);
      if (k === 0) return pick([
        P({ text: '直角は 何度？', answer: 90, unit: '度', hint: '1直角', explain: '直角 ＝ 90度。' }),
        P({ text: '半回転の 角は 何度？', answer: 180, unit: '度', hint: '2直角', explain: '半回転 ＝ 180度。' }),
        P({ text: '1回転の 角は 何度？', answer: 360, unit: '度', hint: '4直角', explain: '1回転 ＝ 360度。' }),
      ]);
      if (k === 1) { const a = R(2, 16) * 10; return P({ text: `一直線の 角を ${a}度と □度に 分けた。□は？`, answer: 180 - a, unit: '度', fig: { kind: 'angle', deg: a }, hint: '一直線は 180度', explain: `180−${a}＝${180 - a}度。` }); }
      const a = R(3, 8) * 10 + 5 * R(0, 1); return P({ text: `直角を ${a}度と □度に 分けた。□は？`, answer: 90 - a, unit: '度', hint: '直角は 90度', explain: `90−${a}＝${90 - a}度。` });
    } },
    { id: 'g4_word', name: '4年の 文しょうだい', gen() {
      const k = R(0, 1);
      if (k === 0) { const n = R(3, 9), p = R(12, 48) * 10; return P({ text: `${n}人で ${p * n}円の プレゼントを 買う。1人 何円 出す？`, answer: p, unit: '円', hint: 'わり算', explain: `${p * n}÷${n}＝${p}円。` }); }
      const a = R(3, 8), b = R(2, 5); return P({ text: `赤い テープは ${a * b}m、白い テープは ${b}m。赤は 白の 何倍？`, answer: a, unit: '倍', hint: '何倍かは わり算', explain: `${a * b}÷${b}＝${a}倍。` });
    } },
  ];

  /* ---------------- 5年 ---------------- */
  const g5 = [
    { id: 'g5_decmul', name: '小数 × 小数', gen() {
      const a = R(11, 49) / 10, b = R(11, 39) / 10;
      return P({ text: `${num(a)} × ${num(b)} ＝ □`, answer: fix(a * b), hint: `${Math.round(a * 10)}×${Math.round(b * 10)}を 計算して、小数点を 2けた もどそう`, explain: `${Math.round(a * 10)}×${Math.round(b * 10)}＝${Math.round(a * 10) * Math.round(b * 10)} → ${num(a * b)}。` });
    } },
    { id: 'g5_decdiv', name: '小数 ÷ 小数', gen() {
      const bb = Math.random() < 0.5 ? R(2, 9) / 10 : R(11, 39) / 10; const q = R(2, 15);
      const a = fix(bb * q);
      return P({ text: `${num(a)} ÷ ${num(bb)} ＝ □`, answer: q, hint: 'わる数が 整数に なるように 両方を 10倍', explain: `両方を 10倍して ${num(a * 10)}÷${num(bb * 10)}＝${q}。` });
    } },
    { id: 'g5_lcm', name: '倍数と 約数', gen() {
      if (Math.random() < 0.5) { const a = R(2, 9), b = R(3, 12); if (a === b) return this.gen(); return P({ text: `${a}と ${b}の 最小公倍数は？`, answer: lcm(a, b), hint: `${Math.max(a, b)}の 倍数を じゅんに 書こう`, explain: `${a}と ${b}の 公倍数で いちばん 小さいのは ${lcm(a, b)}。` }); }
      const g = R(2, 9), a = g * R(1, 6), b = g * R(2, 7); if (a === b) return this.gen();
      return P({ text: `${a}と ${b}の 最大公約数は？`, answer: gcd(a, b), hint: `${Math.min(a, b)}の 約数を 書きだそう`, explain: `${a}と ${b}の 公約数で いちばん 大きいのは ${gcd(a, b)}。` });
    } },
    { id: 'g5_frac', name: '分数の たし算・ひき算（通分）', gen() {
      const d1 = pick([2, 3, 4, 5, 6]), d2 = pick([3, 4, 6, 8, 9, 10]);
      if (d1 === d2) return this.gen();
      const n1 = R(1, d1 - 1), n2 = R(1, d2 - 1);
      const L = lcm(d1, d2); const plus = Math.random() < 0.6;
      let N = plus ? n1 * (L / d1) + n2 * (L / d2) : n1 * (L / d1) - n2 * (L / d2);
      if (N <= 0) return this.gen();
      const ans = frac(N, L, true);
      const text = `${fracRaw(n1, d1)} ${plus ? '＋' : '−'} ${fracRaw(n2, d2)} ＝ □`;
      return P({ kind: 'choice', text, answer: ans, choices: choices(ans, [fracRaw(plus ? n1 + n2 : Math.abs(n1 - n2) || 1, d1 + d2), frac(N + 1, L, true), frac(N, L * 2, true), fracRaw(plus ? n1 + n2 : Math.abs(n1 - n2) || 1, d1 * d2)]),
        hint: `分母を ${L}に そろえよう（通分）`, explain: `通分すると ${fracRaw(n1 * (L / d1), L)} ${plus ? '＋' : '−'} ${fracRaw(n2 * (L / d2), L)} ＝ ${fracRaw(N, L)}${fracRaw(N, L) !== ans ? '、約分して ' + ans : ''}。` });
    } },
    { id: 'g5_avg', name: '平均', gen() {
      const n = R(3, 5), avg = R(3, 20); const arr = [];
      for (let i = 0; i < n - 1; i++) arr.push(Math.max(0, avg + R(-4, 4)));
      const last = avg * n - arr.reduce((s, v) => s + v, 0); if (last < 0) return this.gen();
      arr.push(last);
      return P({ text: `${arr.join('、')} の 平均は？`, answer: avg, hint: '合計 ÷ こ数', explain: `合計 ${avg * n} ÷ ${n} ＝ ${avg}。` });
    } },
    { id: 'g5_percent', name: '割合と 百分率', gen() {
      const k = R(0, 2);
      if (k === 0) { const base = pick([20, 40, 50, 80, 200, 300]), p = pick([10, 20, 25, 30, 50, 75]); const ans = base * p / 100; if (!Number.isInteger(ans)) return this.gen(); return P({ text: `${base}人の ${p}％は 何人？`, answer: ans, unit: '人', hint: `${p}％ ＝ ${p / 100}`, explain: `${base}×${p / 100}＝${ans}人。` }); }
      if (k === 1) { const v = pick([0.3, 0.45, 0.08, 1.2, 0.6]); return P({ text: `割合 ${v} を 百分率で 表すと 何％？`, answer: fix(v * 100), unit: '％', hint: '100倍しよう', explain: `${v}×100＝${fix(v * 100)}％。` }); }
      const base = pick([20, 25, 40, 50]), part = fix(base * pick([0.2, 0.4, 0.6, 0.8])); return P({ text: `${base}人中 ${part}人は 何％？`, answer: fix(part / base * 100), unit: '％', hint: 'くらべる量 ÷ もとにする量', explain: `${part}÷${base}＝${fix(part / base)} → ${fix(part / base * 100)}％。` });
    } },
    { id: 'g5_area', name: '図形の 面積', gen() {
      const k = R(0, 2);
      if (k === 0) { const b = R(3, 14), h = R(2, 12); if ((b * h) % 2) return this.gen(); return P({ text: `底辺 ${b}cm、高さ ${h}cmの 三角形の 面積は？`, answer: b * h / 2, unit: 'cm²', fig: { kind: 'tri', b, h, label: true }, hint: '底辺 × 高さ ÷ 2', explain: `${b}×${h}÷2＝${b * h / 2}cm²。` }); }
      if (k === 1) { const b = R(3, 14), h = R(2, 10); return P({ text: `底辺 ${b}cm、高さ ${h}cmの 平行四辺形の 面積は？`, answer: b * h, unit: 'cm²', fig: { kind: 'para', b, h, label: true }, hint: '底辺 × 高さ', explain: `${b}×${h}＝${b * h}cm²。` }); }
      const a = R(2, 8), b = R(a + 2, 14), h = R(2, 10); if (((a + b) * h) % 2) return this.gen();
      return P({ text: `上底 ${a}cm、下底 ${b}cm、高さ ${h}cmの 台形の 面積は？`, answer: (a + b) * h / 2, unit: 'cm²', fig: { kind: 'trap', a, b, h, label: true }, hint: '（上底＋下底）× 高さ ÷ 2', explain: `(${a}＋${b})×${h}÷2＝${(a + b) * h / 2}cm²。` });
    } },
    { id: 'g5_vol', name: '体積', gen() {
      if (Math.random() < 0.75) { const a = R(2, 9), b = R(2, 9), c = R(2, 9); return P({ text: `たて ${a}cm、よこ ${b}cm、高さ ${c}cmの 直方体の 体積は？`, answer: a * b * c, unit: 'cm³', fig: { kind: 'box', a, b, c }, hint: 'たて × よこ × 高さ', explain: `${a}×${b}×${c}＝${a * b * c}cm³。` }); }
      return pick([
        P({ text: '1L は 何cm³？', answer: 1000, unit: 'cm³', hint: '1辺 10cmの 立方体', explain: '10×10×10＝1000cm³。' }),
        P({ text: '1m³ は 何cm³？', answer: 1000000, unit: 'cm³', hint: '100×100×100', explain: '100×100×100＝1000000cm³。' }),
      ]);
    } },
    { id: 'g5_angle', name: '図形の 角', gen() {
      if (Math.random() < 0.6) { const a = R(3, 9) * 10, b = R(3, 9) * 10; if (a + b >= 170) return this.gen(); return P({ text: `三角形の 2つの 角が ${a}度と ${b}度。のこりの 角は？`, answer: 180 - a - b, unit: '度', hint: '三角形の 角の 和は 180度', explain: `180−${a}−${b}＝${180 - a - b}度。` }); }
      const a = R(7, 12) * 10, b = R(6, 11) * 10, c = R(6, 10) * 10; if (a + b + c >= 350) return this.gen();
      return P({ text: `四角形の 3つの 角が ${a}度、${b}度、${c}度。のこりの 角は？`, answer: 360 - a - b - c, unit: '度', hint: '四角形の 角の 和は 360度', explain: `360−${a}−${b}−${c}＝${360 - a - b - c}度。` });
    } },
    { id: 'g5_unit', name: '単位量あたりの 大きさ', gen() {
      if (Math.random() < 0.5) { const l = R(2, 8), p = R(12, 45) * 10; return P({ text: `${l}Lで ${p * l}円の ジュース。1Lあたり 何円？`, answer: p, unit: '円', hint: '代金 ÷ L', explain: `${p * l}÷${l}＝${p}円。` }); }
      const a = R(2, 6), n = R(5, 20); return P({ text: `${a}m²の 花だんに ${a * n}本の 花。1m²あたり 何本？`, answer: n, unit: '本', hint: '本数 ÷ 面積', explain: `${a * n}÷${a}＝${n}本。` });
    } },
  ];

  /* ---------------- 6年 ---------------- */
  const g6 = [
    { id: 'g6_fmul', name: '分数 × 分数', gen() {
      const b = R(2, 7), d = R(2, 7), a = R(1, b - 1), c = R(1, d - 1);
      const ans = frac(a * c, b * d, true);
      return P({ kind: 'choice', text: `${fracRaw(a, b)} × ${fracRaw(c, d)} ＝ □`, answer: ans, choices: choices(ans, [frac(a * d, b * c, true), fracRaw(a + c, b + d), frac(a * c, b + d, true), frac(a * c + 1, b * d, true)]),
        hint: '分子どうし、分母どうしを かけよう', explain: `${a}×${c}＝${a * c}、${b}×${d}＝${b * d} → ${fracRaw(a * c, b * d)}${fracRaw(a * c, b * d) !== ans ? '、約分して ' + ans : ''}。` });
    } },
    { id: 'g6_fdiv', name: '分数 ÷ 分数', gen() {
      const b = R(2, 7), d = R(2, 7), a = R(1, b - 1), c = R(1, d - 1);
      const ans = frac(a * d, b * c, true);
      return P({ kind: 'choice', text: `${fracRaw(a, b)} ÷ ${fracRaw(c, d)} ＝ □`, answer: ans, choices: choices(ans, [frac(a * c, b * d, true), frac(b * c, a * d, true), frac(a * d + 1, b * c, true), fracRaw(a + d, b + c)]),
        hint: 'わる数を ひっくり返して かけよう', explain: `${fracRaw(a, b)}×${fracRaw(d, c)}＝${fracRaw(a * d, b * c)}${fracRaw(a * d, b * c) !== ans ? '、約分して ' + ans : ''}。` });
    } },
    { id: 'g6_ratio', name: '比', gen() {
      const a = R(1, 9), b = R(1, 9); if (a === b || gcd(a, b) !== 1) return this.gen();
      const k = R(2, 6);
      if (Math.random() < 0.6) return P({ text: `${a} : ${b} ＝ ${a * k} : □`, answer: b * k, hint: `${a}を 何倍すると ${a * k}？`, explain: `${a}×${k}＝${a * k}なので ${b}×${k}＝${b * k}。` });
      const ans = frac(a, b);
      return P({ kind: 'choice', text: `比 ${a * k} : ${b * k} の 比の値は？`, answer: ans, choices: choices(ans, [frac(b, a), fracRaw(a * k, b), frac(a + 1, b), String(a * k + b * k)]), hint: '前の数 ÷ 後の数', explain: `${a * k}÷${b * k}＝${ans}。` });
    } },
    { id: 'g6_speed', name: '速さ', gen() {
      const k = R(0, 2), v = R(3, 12) * 10, t = R(2, 6);
      if (k === 0) return P({ text: `時速 ${v}kmで ${t}時間 走ると 何km 進む？`, answer: v * t, unit: 'km', hint: '道のり ＝ 速さ × 時間', explain: `${v}×${t}＝${v * t}km。` });
      if (k === 1) return P({ text: `${v * t}kmを ${t}時間で 走った。時速 何km？`, answer: v, unit: 'km', hint: '速さ ＝ 道のり ÷ 時間', explain: `${v * t}÷${t}＝${v}。時速${v}km。` });
      return P({ text: `${v * t}kmを 時速 ${v}kmで 走ると 何時間 かかる？`, answer: t, unit: '時間', hint: '時間 ＝ 道のり ÷ 速さ', explain: `${v * t}÷${v}＝${t}時間。` });
    } },
    { id: 'g6_circle', name: '円の 面積', gen() {
      const r = R(1, 10);
      if (Math.random() < 0.7) return P({ text: `半径 ${r}cmの 円の 面積は？（円周率 3.14）`, answer: fix(r * r * 3.14), unit: 'cm²', fig: { kind: 'circle', r, show: 'r' }, hint: '半径 × 半径 × 3.14', explain: `${r}×${r}×3.14＝${num(r * r * 3.14)}cm²。` });
      const d = r * 2; return P({ text: `直径 ${d}cmの 円の 円周は？（円周率 3.14）`, answer: fix(d * 3.14), unit: 'cm', fig: { kind: 'circle', r, show: 'd' }, hint: '直径 × 3.14', explain: `${d}×3.14＝${num(d * 3.14)}cm。` });
    } },
    { id: 'g6_x', name: '文字と 式（x）', gen() {
      const k = R(0, 2);
      if (k === 0) { const x = R(3, 60), a = R(5, 50); return P({ text: `x ＋ ${a} ＝ ${x + a}　x は？`, answer: x, hint: `x ＝ ${x + a} − ${a}`, explain: `${x + a}−${a}＝${x}。` }); }
      if (k === 1) { const x = R(2, 12), a = R(2, 9); return P({ text: `x × ${a} ＝ ${x * a}　x は？`, answer: x, hint: `x ＝ ${x * a} ÷ ${a}`, explain: `${x * a}÷${a}＝${x}。` }); }
      const p = R(5, 15) * 10, n = R(2, 6), pr = R(8, 16) * 10; return P({ text: `1こ x円の パンを ${n}こと ${p}円の ジュースを 買うと ${n * pr + p}円。x は？`, answer: pr, unit: '円', hint: `x × ${n} ＋ ${p} ＝ ${n * pr + p}`, explain: `${n * pr + p}−${p}＝${n * pr}、${n * pr}÷${n}＝${pr}円。` });
    } },
    { id: 'g6_prism', name: '角柱と 円柱の 体積', gen() {
      if (Math.random() < 0.5) { const s = R(4, 30), h = R(2, 10); return P({ text: `底面積 ${s}cm²、高さ ${h}cmの 角柱の 体積は？`, answer: s * h, unit: 'cm³', hint: '底面積 × 高さ', explain: `${s}×${h}＝${s * h}cm³。` }); }
      const r = R(1, 5), h = R(2, 10); return P({ text: `半径 ${r}cm、高さ ${h}cmの 円柱の 体積は？（円周率 3.14）`, answer: fix(r * r * 3.14 * h), unit: 'cm³', hint: '底面積（半径×半径×3.14）× 高さ', explain: `${r}×${r}×3.14＝${num(r * r * 3.14)}、×${h}＝${num(r * r * 3.14 * h)}cm³。` });
    } },
    { id: 'g6_comb', name: '並べ方と 組み合わせ', gen() {
      const qs = [
        P({ text: 'A、B、Cの 3人が 1列に ならぶ。ならび方は 何通り？', answer: 6, unit: '通り', hint: '先頭は 3通り、次は 2通り…', explain: '3×2×1＝6通り。' }),
        P({ text: 'A、B、C、Dの 4人が 1列に ならぶ。ならび方は 何通り？', answer: 24, unit: '通り', hint: '4×3×2×1', explain: '4×3×2×1＝24通り。' }),
        P({ text: '4チームが どのチームとも 1回ずつ 試合を する。試合は ぜんぶで 何試合？', answer: 6, unit: '試合', hint: '表に かいて 考えよう', explain: 'AB AC AD BC BD CDの 6試合。' }),
        P({ text: '5人から 2人の 代表を えらぶ。えらび方は 何通り？', answer: 10, unit: '通り', hint: '同じ 組を 2回 数えないように', explain: '5×4÷2＝10通り。' }),
        P({ text: '1、2、3の カードで 2けたの 整数を つくる。何通り？', answer: 6, unit: '通り', hint: '十のくらいは 3通り、一のくらいは 2通り', explain: '3×2＝6通り（12,13,21,23,31,32）。' }),
        P({ text: 'コインを 2回 なげる。表・裏の 出方は 何通り？', answer: 4, unit: '通り', hint: '1回目 2通り × 2回目 2通り', explain: '2×2＝4通り。' }),
      ];
      return pick(qs);
    } },
    { id: 'g6_prop', name: '比例と 反比例', gen() {
      const a = R(2, 9), x1 = R(2, 6), x2 = R(3, 10);
      if (Math.random() < 0.6) return P({ text: `y は x に 比例。x が ${x1}の とき y は ${a * x1}。x が ${x2}の とき y は？`, answer: a * x2, hint: `y ＝ ${a} × x`, explain: `決まった数は ${a * x1}÷${x1}＝${a}。${a}×${x2}＝${a * x2}。` });
      const k = pick([12, 24, 36, 48, 60]); const xs = [2, 3, 4, 6].filter((v) => k % v === 0); const x = pick(xs); const y = pick(xs.filter((v) => v !== x)) || 2;
      return P({ text: `y は x に 反比例。x が ${x}の とき y は ${k / x}。x が ${y}の とき y は？`, answer: k / y, hint: `x × y ＝ ${k}`, explain: `x×y＝${k}。${k}÷${y}＝${k / y}。` });
    } },
    { id: 'g6_scale', name: '拡大図と 縮図', gen() {
      const s = pick([100, 1000, 10000, 25000]), cm = R(2, 8);
      const realM = s * cm / 100;
      return P({ text: `1 : ${s}の 縮図で ${cm}cmの 長さは、実際は 何m？`, answer: realM, unit: 'm', hint: `${cm}cm × ${s}を mに なおそう`, explain: `${cm}×${s}＝${cm * s}cm ＝ ${realM}m。` });
    } },
  ];

  const UNITS = { 1: g1, 2: g2, 3: g3, 4: g4, 5: g5, 6: g6 };
  const ALL = {};
  Object.keys(UNITS).forEach((g) => UNITS[g].forEach((u, i) => { u.grade = Number(g); u.index = i; ALL[u.id] = u; }));

  // こたえ あわせ
  function check(problem, input) {
    if (problem.kind === 'rem') {
      return Number(input.q) === problem.answer.q && Number(input.r || 0) === problem.answer.r;
    }
    if (problem.kind === 'choice') return String(input) === String(problem.answer);
    const v = parseFloat(String(input).replace(/[^0-9.\-]/g, ''));
    if (isNaN(v)) return false;
    return Math.abs(v - Number(problem.answer)) < 1e-6;
  }
  function answerText(problem) {
    if (problem.kind === 'rem') return `${problem.answer.q} あまり ${problem.answer.r}`;
    return String(problem.answer) + (problem.unit ? problem.unit : '');
  }

  // 単元の 1問を つくる（こわれた問題が でないよう 何回か ためす）
  function make(unitId) {
    const u = ALL[unitId];
    for (let i = 0; i < 20; i++) {
      try {
        const p = u.gen.call(u);
        if (p && p.text !== undefined) {
          if (p.kind === 'num' && !(isFinite(Number(p.answer)))) continue;
          p.unitId = unitId;
          p.unitName = u.name;
          return p;
        }
      } catch (e) { /* もういちど */ }
    }
    return P({ text: '1 ＋ 1 ＝ □', answer: 2, unitId, unitName: u ? u.name : '' });
  }

  window.MathData = { UNITS, ALL, make, check, answerText, gcd, R, pick, shuffle };
})();
