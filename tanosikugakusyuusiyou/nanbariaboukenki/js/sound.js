/* =========================================================
   ナンバリア冒険記 ― 音（音のファイルを つかわず その場で つくります）
   ========================================================= */
(function () {
  'use strict';
  let ac = null, master = null, bgmGain = null, seGain = null;
  let bgmOn = true, seOn = true, bgmVol = 0.5;
  let cur = null, timer = null, step = 0, nextTime = 0;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    bgmGain = ac.createGain(); bgmGain.gain.value = bgmOn ? bgmVol * 0.32 : 0; bgmGain.connect(master);
    seGain = ac.createGain(); seGain.gain.value = 0.55; seGain.connect(master);
  }
  const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function tone(dest, freq, t, dur, type, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol, hp) {
    const len = Math.floor(ac.sampleRate * dur); const b = ac.createBuffer(1, len, ac.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = vol;
    const fl = ac.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = hp || 800;
    s.connect(fl); fl.connect(g); g.connect(seGain); s.start(t);
  }

  // こうかおん
  const SE = {
    cursor: (t) => tone(seGain, 1320, t, 0.05, 'square', 0.12),
    ok: (t) => { tone(seGain, 988, t, 0.06, 'square', 0.15); tone(seGain, 1319, t + 0.06, 0.09, 'square', 0.15); },
    cancel: (t) => tone(seGain, 440, t, 0.1, 'square', 0.12, 300),
    talk: (t) => tone(seGain, 660 + Math.random() * 60, t, 0.025, 'square', 0.05),
    bump: (t) => tone(seGain, 120, t, 0.08, 'square', 0.12),
    correct: (t) => { [72, 76, 79, 84].forEach((m, i) => tone(seGain, f(m), t + i * 0.05, 0.14, 'triangle', 0.25)); },
    wrong: (t) => { tone(seGain, f(58), t, 0.18, 'sawtooth', 0.12); tone(seGain, f(52), t + 0.16, 0.3, 'sawtooth', 0.12); },
    slash: (t) => { noise(t, 0.18, 0.35, 1500); tone(seGain, 900, t, 0.15, 'sawtooth', 0.08, 200); },
    crit: (t) => { noise(t, 0.3, 0.45, 900); tone(seGain, 1400, t, 0.3, 'square', 0.12, 300); tone(seGain, f(84), t + 0.05, 0.25, 'triangle', 0.2); },
    hurt: (t) => { noise(t, 0.25, 0.4, 300); tone(seGain, 200, t, 0.25, 'square', 0.15, 60); },
    magic: (t) => { for (let i = 0; i < 8; i++) tone(seGain, f(72 + i * 2), t + i * 0.04, 0.12, 'sine', 0.15); },
    heal: (t) => { [76, 79, 83, 88].forEach((m, i) => tone(seGain, f(m), t + i * 0.08, 0.3, 'sine', 0.18)); },
    coin: (t) => { tone(seGain, f(88), t, 0.06, 'square', 0.12); tone(seGain, f(95), t + 0.06, 0.18, 'square', 0.12); },
    open: (t) => { [67, 71, 74, 79].forEach((m, i) => tone(seGain, f(m), t + i * 0.07, 0.16, 'square', 0.12)); },
    warp: (t) => tone(seGain, 300, t, 0.25, 'triangle', 0.15, 900),
    encounter: (t) => { for (let i = 0; i < 6; i++) tone(seGain, f(64 + (i % 2) * 7), t + i * 0.06, 0.07, 'square', 0.14); },
    levelup: (t) => { [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => tone(seGain, f(m), t + i * 0.09, 0.2, 'square', 0.14)); },
    win: (t) => { [67, 72, 76, 79, 76, 79, 84].forEach((m, i) => tone(seGain, f(m), t + i * 0.1, i === 6 ? 0.6 : 0.16, 'square', 0.13)); [48, 55, 60].forEach((m, i) => tone(seGain, f(m), t + i * 0.2, 0.3, 'triangle', 0.2)); },
    item: (t) => { [79, 83, 86].forEach((m, i) => tone(seGain, f(m), t + i * 0.08, 0.2, 'sine', 0.18)); },
  };
  function se(name) {
    if (!seOn) return; init(); if (!ac || !SE[name]) return;
    SE[name](ac.currentTime + 0.01);
  }

  // BGM（8分音符の ならび。0 は休み）
  const T = {
    title: { bpm: 92, wave: 'triangle', lead: [64, 0, 67, 72, 71, 0, 67, 64, 65, 0, 69, 72, 74, 0, 72, 71, 72, 0, 76, 79, 77, 76, 74, 72, 71, 0, 72, 74, 72, 0, 0, 0], bass: [48, 48, 55, 55, 53, 53, 50, 50, 45, 45, 53, 53, 55, 55, 48, 48] },
    town: { bpm: 104, wave: 'triangle', lead: [72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 69, 0, 67, 0, 0, 0, 69, 0, 72, 74, 76, 0, 74, 72, 74, 0, 76, 0, 72, 0, 0, 0], bass: [48, 55, 52, 55, 45, 52, 48, 52, 41, 48, 45, 48, 43, 50, 47, 50] },
    field: { bpm: 124, wave: 'square', lead: [67, 0, 71, 74, 79, 0, 78, 76, 74, 0, 71, 0, 72, 74, 76, 0, 74, 0, 72, 71, 69, 0, 71, 72, 74, 0, 67, 0, 71, 0, 0, 0], bass: [43, 43, 50, 50, 48, 48, 45, 45, 40, 40, 47, 47, 50, 50, 43, 43] },
    forest: { bpm: 112, wave: 'triangle', lead: [69, 72, 76, 0, 74, 72, 71, 0, 72, 76, 79, 0, 77, 76, 74, 0, 72, 0, 71, 69, 71, 0, 72, 74, 76, 0, 72, 0, 69, 0, 0, 0], bass: [45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 50, 40, 47, 45, 45] },
    desert: { bpm: 108, wave: 'square', lead: [62, 0, 63, 66, 67, 0, 66, 63, 62, 0, 0, 58, 62, 0, 0, 0, 67, 0, 69, 70, 69, 67, 66, 63, 66, 0, 63, 0, 62, 0, 0, 0], bass: [38, 38, 45, 45, 38, 38, 45, 45, 43, 43, 46, 46, 45, 45, 38, 38] },
    snow: { bpm: 96, wave: 'sine', lead: [76, 79, 84, 0, 83, 79, 76, 0, 74, 77, 81, 0, 79, 0, 0, 0, 76, 79, 84, 0, 86, 84, 83, 0, 81, 79, 76, 0, 79, 0, 0, 0], bass: [48, 0, 55, 0, 50, 0, 57, 0, 53, 0, 60, 0, 55, 0, 52, 0] },
    volcano: { bpm: 136, wave: 'sawtooth', lead: [64, 64, 0, 67, 0, 64, 70, 69, 64, 64, 0, 67, 0, 64, 63, 62, 64, 64, 0, 67, 0, 70, 72, 71, 70, 0, 67, 0, 64, 0, 0, 0], bass: [40, 40, 40, 40, 43, 43, 46, 45, 40, 40, 40, 40, 38, 38, 39, 39] },
    castle: { bpm: 96, wave: 'square', lead: [72, 0, 72, 74, 76, 0, 79, 0, 77, 76, 74, 0, 72, 0, 0, 0, 74, 0, 74, 76, 77, 0, 81, 0, 79, 77, 76, 74, 76, 0, 0, 0], bass: [48, 48, 52, 52, 53, 53, 55, 55, 50, 50, 53, 53, 55, 55, 48, 48] },
    castle2: { bpm: 100, wave: 'triangle', lead: [57, 0, 60, 0, 63, 0, 62, 60, 59, 0, 0, 0, 56, 0, 59, 62, 60, 0, 63, 0, 66, 0, 65, 63, 62, 0, 0, 59, 57, 0, 0, 0], bass: [33, 33, 33, 33, 32, 32, 32, 32, 30, 30, 30, 30, 32, 32, 33, 33] },
    battle: { bpm: 156, wave: 'square', lead: [69, 0, 69, 72, 0, 69, 76, 74, 72, 0, 71, 0, 69, 0, 67, 0, 69, 0, 69, 72, 0, 76, 79, 77, 76, 74, 72, 71, 72, 0, 0, 0], bass: [45, 57, 45, 57, 43, 55, 43, 55, 41, 53, 41, 53, 40, 52, 44, 52] },
    boss: { bpm: 168, wave: 'sawtooth', lead: [64, 65, 64, 0, 71, 0, 69, 0, 64, 65, 64, 0, 72, 71, 69, 0, 64, 65, 64, 0, 76, 0, 74, 0, 72, 71, 72, 74, 71, 0, 68, 0], bass: [40, 40, 52, 40, 40, 52, 40, 52, 41, 41, 53, 41, 38, 38, 44, 44] },
  };

  function schedule() {
    if (!cur || !ac) return;
    const tr = T[cur]; const dur = 60 / tr.bpm / 2;
    while (nextTime < ac.currentTime + 0.35) {
      const i = step % tr.lead.length;
      const m = tr.lead[i];
      if (m) tone(bgmGain, f(m), nextTime, dur * 0.95, tr.wave, tr.wave === 'sawtooth' ? 0.16 : tr.wave === 'square' ? 0.2 : 0.32);
      if (i % 2 === 0) { const b = tr.bass[(i / 2) % tr.bass.length]; if (b) tone(bgmGain, f(b), nextTime, dur * 1.9, 'triangle', 0.4); }
      if (cur === 'battle' || cur === 'boss' || cur === 'volcano') { if (i % 4 === 2) noise(nextTime, 0.05, 0.06, 4000); }
      nextTime += dur; step++;
    }
  }
  function music(name) {
    if (name === cur) return;
    cur = name; step = 0;
    if (!ac) return;
    nextTime = ac.currentTime + 0.1;
    if (!timer) timer = setInterval(schedule, 90);
  }
  function stop() { cur = null; }
  function setBgm(on, vol) { bgmOn = on; if (vol !== undefined) bgmVol = vol; if (bgmGain) bgmGain.gain.value = bgmOn ? bgmVol * 0.32 : 0; }
  function setSe(on) { seOn = on; }
  function unlock() { init(); if (cur && ac) { if (!nextTime || nextTime < ac.currentTime) nextTime = ac.currentTime + 0.1; if (!timer) timer = setInterval(schedule, 90); } }

  window.Sound = { se, music, stop, setBgm, setSe, unlock, get current() { return cur; } };
})();
