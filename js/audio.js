window.WR = window.WR || {};
(WR.ver = WR.ver || {}).audio = '0.7.1';
(() => {
  let ac = null, master, sfxG, musG, noiseBuf, ambience, timer = null, nextT = 0, step = 0, inten = 0, musicOn = false;
  const save = () => WR.save.d;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
      sfxG = ac.createGain(); sfxG.connect(master);
      musG = ac.createGain(); musG.gain.value = .5; musG.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(f, dur, type, vol, slide, dest, when) {
    if (!ac) return; const t = when || ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, freq, type, dest, when) {
    if (!ac) return; const t = when || ac.currentTime;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxG); s.start(t); s.stop(t + dur + .02);
  }
  const on = () => ac && save().sfx;
  const sfx = {
    jump: () => on() && (tone(360, .14, 'triangle', .07, 320), noise(.12, .05, 1800, 'highpass')),
    land: v => on() && (noise(.18, .06 + Math.min(.12, (v || 0) / 4000), 500, 'lowpass'), tone(110, .12, 'sine', .08, -50)),
    coin: c => on() && tone(880 * Math.pow(1.05946, Math.min(12, c || 0)), .1, 'sine', .06, 350),
    trick: () => on() && (tone(520, .1, 'square', .03, 500), tone(780, .12, 'triangle', .04, 300)),
    crash: () => on() && (noise(.5, .16, 700, 'lowpass'), tone(95, .4, 'sawtooth', .08, -55)),
    boost: () => on() && (tone(300, .5, 'square', .04, 1000), noise(.5, .05, 2500, 'highpass')),
    dive: () => on() && (noise(.25, .07, 900, 'lowpass'), tone(280, .2, 'sine', .05, -170)),
    ui: () => on() && tone(660, .06, 'triangle', .05, 120),
    buy: () => on() && (tone(660, .09, 'triangle', .06, 0), tone(990, .16, 'triangle', .06, 0)),
    thunder: () => on() && (noise(1.5, .16, 200, 'lowpass'), tone(62, 1.1, 'sawtooth', .06, -20)),
    zap: () => on() && (noise(.28, .16, 3200, 'bandpass'), tone(1400, .18, 'sawtooth', .05, -1000)),
    boom: () => on() && (noise(.5, .18, 260, 'lowpass'), tone(80, .4, 'sine', .12, -50)),
    perfect: () => on() && (tone(700, .08, 'sine', .06, 0), tone(1050, .14, 'sine', .06, 0)),
  };
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]];
  function sched() {
    const bpm = 84 + inten * 60, sd = 60 / bpm / 4;
    while (nextT < ac.currentTime + .15) {
      const s = step % 16, c = CH[((step / 16) | 0) % 4], fast = inten > .55, t = nextT;
      if (s === 0 || s === 8 || (fast && (s === 4 || s === 12))) { tone(130, .14, 'sine', .34, -90, musG, t); }
      if (s === 4 || s === 12) noise(.12, .12, 1800, 'bandpass', musG, t);
      if (fast && s === 10) noise(.09, .08, 1800, 'bandpass', musG, t);
      if (s % 2 === 0 || (fast && s % 1 === 0)) noise(.04, fast ? .05 : .035, 7000, 'highpass', musG, t);
      if (s === 0 || s === 6 || (fast && s === 10)) tone(mf(c[0] - 24), sd * 4, 'triangle', .22, 0, musG, t);
      if (s === 0) c.forEach(n => tone(mf(n), sd * 15, 'sine', .05, 0, musG, t));
      if (s % 2 === 0) tone(mf(c[(s / 2 | 0) % 4] + 12), sd * 3, 'triangle', .045, 0, musG, t);
      step++; nextT += sd;
    }
  }
  function music(onOff) {
    init(); if (!ac) return;
    if (onOff && save().music) {
      if (musicOn) return; musicOn = true; nextT = ac.currentTime + .05; step = 0;
      timer = setInterval(sched, 30);
      if (!ambience) {
        const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
        const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
        const g = ac.createGain(); g.gain.value = .05; s.connect(f); f.connect(g); g.connect(master); s.start(); ambience = g;
      }
    } else { musicOn = false; clearInterval(timer); }
  }
  WR.audio = {
    init, sfx, music,
    intensity: v => { inten = Math.max(0, Math.min(1, v)); },
    refresh() { if (!ac) return; ambience && (ambience.gain.value = save().sfx ? .05 : 0); if (!save().music) music(false); },
  };
  addEventListener('blur', () => ac && ac.suspend());
  addEventListener('focus', () => ac && ac.resume());
})();
