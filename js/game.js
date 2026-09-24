window.WR = window.WR || {};
(WR.ver = WR.ver || {}).game = '0.7.1';
(() => {
  const { save, data, audio, char } = WR;
  let W = 960, H = 540, SX = 250, BASE = 392, portrait = false, safeTop = 0, VMAX = 720, S = null;
  const G = 2100, JUMP_V = 700;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  let scale = 1;
  // Landscape: fixed 960x540 world. Portrait: 700 wide, height follows the phone's aspect ratio, rider nearer the left edge.
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none'; document.body.appendChild(probe);
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const p = r.height > r.width * 1.02, nW = p ? 620 : 960, nH = p ? Math.min(1500, Math.max(820, Math.round(nW * r.height / Math.max(1, r.width)))) : 540;
    const changed = p !== portrait || nW !== W || nH !== H;
    portrait = p; W = nW; H = nH; SX = p ? 150 : 250; BASE = p ? Math.round(H * .68) : 392; VMAX = p ? 560 : 720;
    cv.width = Math.max(2, Math.round(r.width * dpr)); cv.height = Math.round(cv.width * H / W); scale = cv.width / W;
    safeTop = (parseFloat(getComputedStyle(probe).paddingTop) || 0) * dpr / scale;
    if (changed && S) { S.y = surf(S.dist + SX); S.vy = 0; S.air = false; S.lastSy = S.y; if (S.mode === 'play') pause(); } // rotating mid-run pauses instead of killing you
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(cv); // catches every layout change, not just window events
  for (const k of ['jump', 'land', 'coin', 'trick', 'crash', 'boost', 'dive', 'ui', 'buy', 'perfect', 'thunder', 'zap', 'boom']) if (!audio.sfx[k]) audio.sfx[k] = () => {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = (x, m) => ((x % m) + m) % m;

  // ---------- biomes ----------
  const BIOME_LEN = 24000, NB = 5;
  const BIOME_NAMES = ['Tropical Bay', 'Storm Coast', 'Arctic Sea', 'Volcano Reef', 'Neon Harbor'];
  const BIOME_WAVE = [1, 1.7, .8, 1.3, 1];
  function biomeAt(d) { // current biome, the next one, and the blend into it (last 25% of a biome)
    const t = d / BIOME_LEN, i = Math.floor(t); let f = clamp((t - i - .75) / .25, 0, 1); f = f * f * (3 - 2 * f);
    return { i: ((i % NB) + NB) % NB, j: (((i + 1) % NB) + NB) % NB, f, into: t - i };
  }
  const waveAmp = x => { if (S && S.mode === 'menu') return 1; const b = biomeAt(x); return BIOME_WAVE[b.i] + (BIOME_WAVE[b.j] - BIOME_WAVE[b.i]) * b.f; };

  // ---------- water surface: swell + kicker bumps ----------
  let bumps = [];
  function surf(x) {
    let y = BASE + (Math.sin(x / 170) * 15 + Math.sin(x / 67) * 5 + Math.sin(x / 430) * 12) * waveAmp(x);
    for (const b of bumps) { const d = (x - b.x) / b.w; if (d > -3 && d < 3) y -= b.a * Math.exp(-d * d); }
    return y;
  }

  resize();

  // ---------- state ----------
  let onOver = () => {}, onMode = () => {};
  function fresh(mode) {
    bumps = [];
    const d = save.d, B = data.board(d.board), sk = Object.assign({ acrobat: 0, survivor: 0, collector: 0, treasure: 0, energizer: 0, booster: 0, grip: 0, jump: 0, headstart: 0 }, d.skills); // tolerate older saves
    return {
      mode, t: 0, dist: 0, speed: 300, bonus: 0, coins: 0, tricks: 0, jumps: 0, dives: 0, maxCombo: 0,
      y: surf(SX), vy: 0, air: false, rot: 0, angV: 0, squash: 0, lastSy: surf(SX), slope: 0, pose: { ...char.POSES.ride },
      p: { holdT: 0, holding: false, trick: null, grab: 0, dive: 0, diveCd: 0, depth: 0, invuln: 0, stumble: 0, buffer: 0, coyote: 0, flip: 0, spinA: 0 },
      obs: [], coinsL: [], parts: [], pops: [], nextX: 1000, combo: 0, comboT: 0, energy: 0, boost: 0, zoom: 1, freeze: 0, shake: 0,
      biome: 0, tsu: null, tsuNext: 9000 + Math.random() * 6000, banner: null, flash: 0, bolts: [], lightT: 4,
      used: false, slowT: 0, boostMax: 6, hint: 4, rec: [], recT: 0, banked: null, wipe: null, dieT: 0, phase: 0,
      perk: { coin: (B.coin || 1) * (1 + .05 * sk.treasure), trick: (B.trick || 1) * (1 + .1 * sk.acrobat), energy: (B.energy || 1) * (1 + .08 * sk.energizer), magnet: 36 + (B.magnet || 0) + 7 * sk.collector,
        survive: .02 * sk.survivor + (B.survive || 0), boostT: 6 + .5 * sk.booster + (B.boost || 0), jump: 1 + .03 * sk.jump, grip: sk.grip },
    };
  }
  S = fresh('menu');
  const score = () => Math.floor(S.dist / 10) + S.bonus + S.coins * 5;

  // ---------- chunks ----------
  const CH = {
    easy: [[['log', 0]], [['fin', 0]], [['gull', 0]], [['log', 0], ['log', 1.5]]],
    medium: [[['fin', 0], ['gull', 1.4]], [['gull', 0], ['fin', 1.4], ['log', 1.3]], [['log', 0], ['fin', 1.3], ['gull', 1.3]], [['fin', 0], ['fin', 1.35], ['gull', 1.4]]],
    hard: [[['fin', 0], ['fin', 1.15], ['gull', 1.2], ['fin', 1.2]], [['gull', 0], ['gull', 1.1], ['fin', 1.25], ['fin', 1.1]], [['log', 0], ['gull', 1.1], ['fin', 1.2], ['gull', 1.1], ['log', 1.2]]],
  };
  const pick = a => a[(Math.random() * a.length) | 0];
  const APPROACH = { gull: 150, fin: 75, log: 0, ice: 0, rock: 0, barrel: 0, strike: 0 }; // px/s toward the rider, on top of world scroll
  function spawnChunk() {
    const d = S.dist, sp = S.speed, r = Math.random();
    let x = S.nextX;
    const bio = biomeAt(x), bi = bio.f > .5 ? bio.j : bio.i;
    if (S.tsu) { // during a tsunami: sparse terrain and a coin trail to follow
      for (let i = 0; i < 14; i++) S.coinsL.push({ wx: x + i * 70, h: 14 });
      if (Math.random() < .5) S.obs.push({ type: 'log', wx: x + 500, v: 0, hit: false, ph: Math.random() * 6 });
      S.nextX = x + 1000; return;
    }
    if (bio.into > .05 && bi === 1 && r < .2) { // storm: lightning strikes, telegraphed by rings on the water
      for (let k = 0; k < 4; k++) { x += (k ? 1.1 + Math.random() * .3 : 0) * sp; S.obs.push({ type: 'strike', kind: 'bolt', wx: x, v: 0, hit: false, ph: Math.random() * 6, banner: k ? null : 'LIGHTNING STORM!', sub: 'Dive when the ring flashes' }); }
      S.nextX = x + sp * 1.7; return;
    }
    if (bio.into > .05 && bi === 3 && r < .2) { // volcano: falling lava bombs
      for (let k = 0; k < 4; k++) { x += (k ? 1 + Math.random() * .3 : 0) * sp; S.obs.push({ type: 'strike', kind: 'bomb', wx: x, v: 0, hit: false, ph: Math.random() * 6, banner: k ? null : 'ERUPTION!', sub: 'Dive under the lava bombs' }); }
      S.nextX = x + sp * 1.7; return;
    }
    if (r < .12 && d > 1500) { // kicker: ramp wave + coin arc, no obstacles (a whale's back in calm biomes)
      const whale = bi === 0 || bi === 2;
      bumps.push({ x: x + 140, w: whale ? 74 : 62, a: whale ? 60 : 52, whale, banner: whale ? 'WHALE JUMP!' : null, sub: "Ride the whale's back" });
      for (let i = 0; i < 9; i++) S.coinsL.push({ wx: x + 260 + i * 60, h: 55 + Math.sin(i / 8 * Math.PI) * 60 });
      S.nextX = x + 260 + 9 * 60 + sp * 1.3; return;
    }
    if (r < .2 && d > 3000) { // coin rain
      for (let i = 0; i < 26; i++) S.coinsL.push({ wx: x + i * 55, h: 20 + (Math.sin(i * .5) + 1) * 55 });
      S.nextX = x + 26 * 55 + sp * 1.2; return;
    }
    const rHard = Math.min(.55, d / 30000), rMed = Math.min(.5, .1 + d / 12000), rr = Math.random();
    const kind = rr < rHard ? 'hard' : rr < rHard + rMed ? 'medium' : 'easy';
    for (const [type, gap] of pick(CH[kind])) {
      x += gap * sp;
      // own approach speed on top of the scrolling world; spawn further out so it still arrives at the designed time
      let ty = type; // the same patterns wear each biome's obstacles
      if (type === 'log') ty = bi === 2 ? 'ice' : bi === 4 ? 'barrel' : bi === 3 ? 'rock' : (bi === 1 && Math.random() < .6) ? 'rock' : 'log';
      const v = APPROACH[ty] || 0, wx = S.dist + (x - S.dist) * (1 + v / sp);
      S.obs.push({ type: ty, wx, v, hit: false, ph: Math.random() * 6 });
      if (type === 'gull') for (let i = -1; i <= 1; i++) S.coinsL.push({ wx: x + i * 50, h: -22 });
      else for (let i = -1; i <= 1; i++) S.coinsL.push({ wx: x + i * 46, h: 78 - Math.abs(i) * 26 });
    }
    S.nextX = x + sp * (kind === 'hard' ? 1.35 : kind === 'medium' ? 1.75 : 2.0);
  }
  const ensure = () => { while (S.nextX < S.dist + W + 700) spawnChunk(); };

  // ---------- particles / popups ----------
  function burst(x, y, n, col, spd, up) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (.1 + Math.random() * .8), s = spd * (.35 + Math.random());
      S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * (up || 1), life: .45 + Math.random() * .45, t: 0, col, r: 1.6 + Math.random() * 3 });
    }
  }
  const showBanner = (title, sub, col) => { S.banner = { title, sub, col: col || '#ffd23f', t: 0 }; };
  const pop = (txt, x, y, col) => S.pops.push({ txt, x, y, t: 0, col: col || '#ffd23f' });

  // ---------- rider actions ----------
  const height = () => Math.max(0, surf(S.dist + SX) - S.y);
  function jump() {
    const p = S.p, sv = S.vy;
    S.vy = Math.min(0, sv) - JUMP_V * S.perk.jump; S.air = true; p.holdT = 0; p.coyote = 0; S.jumps++; S.squash = -.25;
    audio.sfx.jump(); burst(SX, S.y, 8, '#fff', 150); S.hint = 0;
  }
  function press() {
    if (S.mode !== 'play') return;
    const p = S.p; p.holding = true;
    if (!S.air || p.coyote > 0) jump();
    else { p.buffer = .13; if (height() > 28 && !p.trick) startTrick('kick'); }
  }
  function release() { const p = S.p; p.holding = false; if (p.grab > 0) endGrab(); }
  function dive() {
    if (S.mode !== 'play') return; const p = S.p;
    if (S.air) { S.vy = Math.max(S.vy, 900); return; }
    if (p.diveCd <= 0) { p.dive = .62; p.diveCd = .8; S.dives++; audio.sfx.dive(); burst(SX, S.y, 12, '#cdeeff', 180); S.hint = 0; }
  }
  function spin(dir) { const p = S.p; if (S.mode === 'play' && S.air && height() > 28 && !p.trick) startTrick('spin', dir); }
  function startTrick(type, dir = 1) { S.p.trick = { type, t: 0, dur: type === 'kick' ? .4 : .62, dir }; audio.sfx.trick(); }
  function endGrab() { const p = S.p; if (p.grab > .3) award(150 + (p.grab * 80 | 0), 'GRAB'); p.grab = 0; if (p.trick && p.trick.type === 'grab') p.trick = null; }
  function award(pts, label) {
    S.combo++; S.comboT = 3; S.tricks++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    const v = Math.round(pts * (1 + Math.min(S.combo, 20) * .1) * S.perk.trick);
    S.bonus += v; addEnergy(14); S.freeze = .045; audio.sfx.perfect();
    pop(`${label} +${v}`, SX + 10, S.y - 90);
  }
  function addEnergy(n) {
    if (S.boost > 0) return; S.energy = Math.min(100, S.energy + n * S.perk.energy);
    if (S.energy >= 100) { S.boostMax = S.perk.boostT; S.boost = S.boostMax; S.energy = 0; S.p.invuln = Math.max(S.p.invuln, S.boost); audio.sfx.boost(); pop('BOOST!', SX + 30, 190); }
  }

  // ---------- input ----------
  let ptr = null;
  cv.addEventListener('pointerdown', e => {
    audio.init(); if (S.mode !== 'play') return;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    ptr = { x: e.clientX, y: e.clientY, done: false }; press();
  });
  cv.addEventListener('pointermove', e => {
    if (!ptr || ptr.done) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    if (dy > 40 && dy > Math.abs(dx)) { ptr.done = true; dive(); }
    else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { ptr.done = true; spin(dx > 0 ? 1 : -1); }
  });
  const up = () => { if (ptr) { ptr = null; release(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') { S.mode === 'play' ? pause() : S.mode === 'paused' && resume(); return; }
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') press();
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') dive();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') spin(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') spin(1);
  });
  addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') release(); });
  addEventListener('blur', () => S.mode === 'play' && pause());

  // ---------- flow ----------
  function setMode(m) { S.mode = m; onMode(m); }
  function start() {
    audio.init(); const st = save.d.stats; st.runs++; save.save();
    S = fresh('play'); S.energy = Math.min(90, 10 * (save.d.skills.headstart || 0)); ensure(); onMode('play'); audio.music(true);
  }
  function toMenu() { S = fresh('menu'); onMode('menu'); audio.intensity(0); audio.music(true); }
  function pause() { if (S.mode === 'play') { S.p.holding = false; ptr = null; setMode('paused'); } }
  function resume() { if (S.mode === 'paused') setMode('play'); }
  function bank() {
    const d = save.d, st = d.stats, m = Math.floor(S.dist / 10), sc = score();
    const earn = Math.round(S.coins * S.perk.coin) + Math.floor(m / 50);
    const b = { earn, coins: S.coins, tricks: S.tricks, dives: S.dives, jumps: S.jumps, m, prevBest: d.best, prevBestM: d.bestM };
    d.coins += earn; st.coins += S.coins; st.tricks += S.tricks; st.dives += S.dives; st.jumps += S.jumps; st.dist += m;
    const isBest = sc > d.best;
    if (isBest) { d.best = sc; d.bestM = m; }
    save.save(); S.banked = b; return { score: sc, isBest, m, coins: S.coins, earn, tricks: S.tricks, best: d.best, revive: !S.used, maxCombo: S.maxCombo };
  }
  function unbank() {
    const d = save.d, st = d.stats, b = S.banked; if (!b) return;
    d.coins -= b.earn; st.coins -= b.coins; st.tricks -= b.tricks; st.dives -= b.dives; st.jumps -= b.jumps; st.dist -= b.m;
    d.best = b.prevBest; d.bestM = b.prevBestM; save.save(); S.banked = null;
  }
  function crash() {
    if (Math.random() < S.perk.survive) { S.p.invuln = 1.5; pop('LUCKY!', SX, S.y - 90, '#5be37d'); S.obs = S.obs.filter(o => o.wx - S.dist > 200 || o.wx - S.dist < -100); return; }
    audio.sfx.crash(); S.shake = .35;
    S.wipe = { x: SX, y: S.y, vx: 240, vy: -560, rot: S.rot, vr: 9, t: 0 };
    S.mode = 'dying'; S.dieT = 0; S.p.trick = null; S.p.holding = false; ptr = null; onMode('dying');
  }
  function revive() {
    if (S.mode !== 'over') return; unbank();
    if (S.tsu) S.tsu.gap = Math.max(S.tsu.gap, 520);
    S.used = true; S.mode = 'play'; S.wipe = null; S.p.invuln = 2.5; S.p.depth = 0; S.p.dive = 0; S.air = false; S.vy = 0;
    S.y = surf(S.dist + SX); S.speed = 300; S.obs = S.obs.filter(o => o.wx - S.dist > 800 || o.wx - S.dist < -100);
    onMode('play'); audio.music(true);
  }

  // ---------- physics ----------
  function stepRider(dt) {
    const p = S.p, wx = S.dist + SX, sy = surf(wx);
    const sv = (sy - S.lastSy) / Math.max(dt, .001); S.lastSy = sy;
    S.slope = (surf(wx + 8) - surf(wx - 8)) / 16;
    // board pitch follows the actual water at nose and tail (not just the centre slope)
    const slopeAng = Math.atan2(surf(wx + 40) - surf(wx - 40), 80) / .95;
    if (S.air) {
      let gr = G; if (p.holding && S.vy < 0 && p.holdT < .3) gr *= .45;
      p.holdT += dt; S.vy += gr * dt; S.y += S.vy * dt;
      // nose follows trajectory, spring-damped
      const tgt = clamp(Math.atan2(S.vy, Math.max(200, S.speed)) * .75, -.65, .65);
      S.angV += ((tgt - S.rot) * 55 - S.angV * 9) * dt; S.rot += S.angV * dt;
      if (S.y >= sy && S.vy >= sv) land(sy, sv, slopeAng);
    } else {
      const expect = S.y + S.vy * dt + .5 * G * dt * dt;
      if (sy > expect + .5 && S.vy < 900) { S.air = true; S.angV = 0; p.holdT = .05; } // flew off a crest / kicker
      else {
        S.vy = sv; S.y = sy; p.coyote = .09;
        // underdamped spring: landing impacts make the nose bob before settling
        S.angV += ((slopeAng * .95 - S.rot) * 300 - S.angV * 19) * dt; S.rot += S.angV * dt;
      }
    }
  }
  function land(sy, sv, slopeAng) {
    const p = S.p, impact = S.vy - sv, diff = Math.abs(S.rot - slopeAng * .95);
    S.y = sy; S.vy = sv; S.air = false; p.coyote = .09;
    S.squash = clamp(impact / 1100, .1, .75);
    const pitch = S.rot - slopeAng * .95; // + = nose low
    S.angV += -pitch * 6 - Math.sign(pitch || 1) * impact / 900;
    if (pitch > .5) { burst(SX + 46, sy, 14, '#fff', 260); S.speed *= .9; }
    else if (pitch < -.5) burst(SX - 40, sy, 14, '#fff', 260);
    audio.sfx.land(impact); burst(SX, sy, 8 + (impact / 60 | 0), '#fff', 120 + impact * .25);
    if (impact > 500) S.shake = Math.max(S.shake, .08);
    if (p.grab > 0) endGrab();
    if (p.trick) { // landed mid-trick
      p.trick = null; p.stumble = .6; S.combo = 0; S.speed *= 1 - .22 * (1 - .12 * S.perk.grip); pop('STUMBLE', SX, S.y - 90, '#ff8fa3');
    } else if (diff > .75 * (1 + .2 * S.perk.grip)) { p.stumble = .4; S.speed *= .88; pop('SLOPPY', SX, S.y - 90, '#ff8fa3'); }
    else if (impact > 380 && diff < .25 * (1 + .2 * S.perk.grip)) { award(60, 'PERFECT'); }
    else addEnergy(3);
    if (p.buffer > 0 && p.holding) jump();
  }

  // ---------- update ----------
  function update(dt) {
    S.t += dt;
    if (S.shake > 0) S.shake -= dt;
    S.squash += (0 - S.squash) * Math.min(1, dt * 11);
    for (const q of S.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 800 * dt; q.x -= (S.mode === 'menu' ? 90 : S.speed * .35) * dt; }
    S.parts = S.parts.filter(q => q.t < q.life);
    for (const q of S.pops) q.t += dt; S.pops = S.pops.filter(q => q.t < 1.1);
    if (S.mode === 'paused' || S.mode === 'over') return;

    if (S.mode === 'menu') { S.speed = 230; S.dist += S.speed * dt; stepRider(dt); S.pose = char.lerpPose(S.pose, char.POSES.idle, 1 - Math.exp(-dt * 8)); S.p.depth = 0; return; }

    if (S.mode === 'dying') {
      S.dieT += dt; S.speed *= Math.pow(.05, dt); S.dist += S.speed * dt;
      const w = S.wipe; w.t += dt; w.vy += 1900 * dt; w.x += (w.vx - S.speed) * dt * .6; w.y += w.vy * dt; w.rot += w.vr * dt;
      const ws = surf(S.dist + w.x);
      if (w.y > ws && w.vy > 0) { if (!w.splashed) { w.splashed = true; burst(w.x, ws, 26, '#dff', 380); audio.sfx.land(900); } w.vy *= -.25; w.vx *= .5; w.vr *= .5; w.y = ws + 6; }
      if (S.dieT > 1.0) { S.mode = 'over'; audio.intensity(0); onOver(bank()); }
      return;
    }

    const p = S.p;
    if (S.freeze > 0) { S.freeze -= dt; dt *= .12; }
    if (S.slowT > 0) { S.slowT -= dt; dt *= .45; } // near-miss slow-mo
    const base = Math.min(VMAX, 300 + S.dist * .02) * (S.boost > 0 ? 1.35 : 1);
    const mul = 1 + clamp(S.slope * 1.1, -.1, .14);
    if (!S.air) S.speed += (base * mul - S.speed) * Math.min(1, dt * 3); else S.speed += (base - S.speed) * Math.min(1, dt * .8);
    if (p.stumble > 0) { p.stumble -= dt; S.speed *= Math.pow(.6, dt); }
    S.dist += S.speed * dt; ensure();
    for (const o of S.obs) o.wx -= (o.v || 0) * dt; // gulls fly and sharks swim toward the rider
    S.obs = S.obs.filter(o => o.wx > S.dist - 200); S.coinsL = S.coinsL.filter(c => c.wx > S.dist - 100);
    bumps = bumps.filter(b => b.x > S.dist - 500);
    for (const b of bumps) if (b.banner && b.x - S.dist < W - 40) { showBanner(b.banner, b.sub); b.banner = null; }
    { // biome announcement + storm lightning
      const bb = biomeAt(S.dist), tgt = bb.f > .5 ? bb.j : bb.i;
      if (tgt !== S.biome) { S.biome = tgt; showBanner(BIOME_NAMES[tgt].toUpperCase(), 'New biome', '#8ff0ff'); }
      const rain = PAL[bb.i].rain * (1 - bb.f) + PAL[bb.j].rain * bb.f;
      if (rain > .6) { S.lightT -= dt; if (S.lightT < 0) { S.lightT = 2.5 + Math.random() * 6; S.flash = .9; S.bolts.push({ x: Math.random() * W, t: 0, seed: Math.random() }); audio.sfx.thunder(); } }
    }
    S.flash = Math.max(0, S.flash - dt * 2.2); for (const bl of S.bolts) bl.t += dt; S.bolts = S.bolts.filter(bl => bl.t < .4);
    if (S.banner) { S.banner.t += dt; if (S.banner.t > 2.8) S.banner = null; }
    // tsunami: a wall chases you; stumbling lets it close in
    if (!S.tsu && S.dist > S.tsuNext && !S.obs.some(o => o.type === 'strike')) {
      S.tsu = { gap: 560, t: 0, dur: 16, v: S.speed }; showBanner('TSUNAMI!', 'Outrun the wave — no stumbling!', '#8ff0ff'); audio.sfx.thunder();
      S.obs = S.obs.filter(o => o.wx - S.dist < 450); S.nextX = Math.max(S.nextX, S.dist + 900);
    }
    if (S.tsu) {
      const u = S.tsu; u.t += dt;
      if (u.t < u.dur) { u.v += (base * 1.015 - u.v) * Math.min(1, dt * 3); u.gap += (S.speed - u.v) * dt; // the wall accelerates like the rider does, so boosts and slopes do not unfairly hand it free distance
        if (u.gap < 260) S.shake = Math.max(S.shake, .08); if (u.gap <= 0) { u.gap = 220; crash(); if (S.mode === 'dying') return; } }
      else { u.gap += 800 * dt; if (u.gap > 1100) { S.bonus += 500; S.combo += 3; S.comboT = 3; addEnergy(25); pop('SURVIVED! +500', W / 2, BASE * .38, '#8ff0ff'); S.tsu = null; S.tsuNext = S.dist + 26000 + Math.random() * 22000; } }
    }
    audio.intensity((S.speed - 300) / 420 + (S.boost > 0 ? .25 : 0));

    if (S.hint > 0 && S.t > 1.2) S.hint -= dt;
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
    if (S.boost > 0) S.boost -= dt;
    p.invuln = Math.max(0, p.invuln - dt); p.diveCd = Math.max(0, p.diveCd - dt); p.buffer = Math.max(0, p.buffer - dt); p.coyote = Math.max(0, p.coyote - dt);
    if (p.dive > 0) p.dive -= dt;
    p.depth += ((p.dive > 0 ? 46 : 0) - p.depth) * Math.min(1, dt * 13);
    S.zoom += ((S.boost > 0 ? 1.07 : 1) - S.zoom) * Math.min(1, dt * 4);

    stepRider(dt);
    const h = height();
    // tricks
    if (S.air) {
      if (p.trick) {
        p.trick.t += dt;
        if (p.trick.type === 'kick') p.flip = Math.min(1, p.trick.t / p.trick.dur) * Math.PI * 2;
        if (p.trick.type === 'spin') p.spinA = Math.min(1, p.trick.t / p.trick.dur) * Math.PI * 2 * p.trick.dir;
        if (p.trick.type !== 'grab' && p.trick.t >= p.trick.dur) { award(p.trick.type === 'spin' ? 250 : 100, p.trick.type === 'spin' ? 'SPIN' : 'KICKFLIP'); p.trick = null; p.flip = 0; p.spinA = 0; }
      }
      if (p.holding && !p.trick && p.holdT > .28 && h > 30 && S.vy > -250) { p.trick = { type: 'grab', t: 0, dur: 9 }; p.grab = .001; }
      if (p.grab > 0) p.grab += dt;
    } else { p.flip = 0; p.spinA = 0; }

    // collisions (absolute screen space)
    const diving = p.depth > 26;
    const py0 = diving ? S.y + p.depth - 24 : S.y - 62 + p.depth * .2, py1 = diving ? S.y + p.depth + 4 : S.y - 6 + p.depth * .2;
    for (const o of S.obs) {
      const ox = o.wx - S.dist;
      if (o.banner && ox < W - 40) { showBanner(o.banner, o.sub); o.banner = null; }
      if (ox < -100 || ox > W) continue;
      if (o.type === 'strike') { // lightning / lava bomb: fires when it is about 0.3s ahead of the rider; divers are safe
        if (!o.on && ox < SX + S.speed * .32 + 36) { o.on = true; o.at = S.t; audio.sfx[o.kind === 'bomb' ? 'boom' : 'zap'](); S.shake = Math.max(S.shake, .14); if (o.kind === 'bolt') { S.flash = Math.max(S.flash, .55); } burst(ox, surf(o.wx), 16, o.kind === 'bomb' ? '#ffb040' : '#bfe0ff', 300); }
        if (o.on && S.t - o.at < .38 && Math.abs(ox - SX) < 30 && !diving) { if (p.invuln > 0) o.hit = true; else { crash(); if (S.mode === 'dying') return; } }
        continue;
      }
      const osy = surf(o.wx); let x0, x1, y0, y1, hd;
      if (o.type === 'fin') { hd = true; if (diving) { x0 = ox - 92; x1 = ox + 134; y0 = osy + 5; y1 = osy + 42; } else { x0 = ox - 14; x1 = ox + 16; y0 = osy - 44; y1 = osy + 8; } } // diver hits the whole body
      else if (o.type === 'log') { x0 = ox - 38; x1 = ox + 38; y0 = osy - 16; y1 = osy + 3; hd = false; }
      else if (o.type === 'ice') { x0 = ox - 34; x1 = ox + 34; y0 = osy - 28; y1 = osy + 4; hd = false; }
      else if (o.type === 'barrel') { x0 = ox - 19; x1 = ox + 19; y0 = osy - 22; y1 = osy + 3; hd = false; }
      else if (o.type === 'rock') { hd = true; if (diving) { x0 = ox - 34; x1 = ox + 34; y0 = osy + 4; y1 = osy + 46; } else { x0 = ox - 26; x1 = ox + 26; y0 = osy - 34; y1 = osy + 8; } }
      else { const gy = osy - 72 + Math.sin(S.t * 3 + o.ph) * 4; x0 = ox - 30; x1 = ox + 30; y0 = gy - 16; y1 = gy + 16; hd = false; }
      if (!o.near && !o.hit && p.invuln <= 0 && SX + 14 > x0 && SX - 14 < x1 && (!diving || hd)) { // grazed it without touching: reward
        const gap = Math.max(y0 - py1, py0 - y1);
        if (gap > 0 && gap < 13) { o.near = true; S.bonus += 40; S.combo++; S.comboT = 3; S.slowT = .32; addEnergy(6); pop('CLOSE CALL! +40', SX + 20, S.y - 96, '#8ff0ff'); audio.sfx.perfect(); }
      }
      if (SX + 12 > x0 && SX - 12 < x1 && py1 > y0 && py0 < y1 && (!diving || hd)) {
        if (p.invuln > 0) { if (!o.hit) { o.hit = true; S.bonus += 50; burst(ox, osy - 20, 16, '#ffd23f', 320); audio.sfx.trick(); } }
        else { crash(); if (S.mode === 'dying') return; }
      }
    }
    const pcy = S.y - 32 + p.depth * .95, ang = S.rot + p.depth / 46 * .95, ca = Math.cos(ang), sa = Math.sin(ang);
    const oy = S.y - 4 + p.depth, pt = (x, y) => [SX + x * ca - y * sa, oy + x * sa + y * ca];
    const segs = [[pt(-46, 0), pt(58, 0), 16], [pt(0, -6), pt(0, -66), 15]]; // board (tail→nose), body
    const extra = (S.perk.magnet - 36) * .6;
    const dseg = (px, py, a, b) => { const abx = b[0] - a[0], aby = b[1] - a[1], t = clamp(((px - a[0]) * abx + (py - a[1]) * aby) / (abx * abx + aby * aby), 0, 1); return Math.hypot(px - (a[0] + abx * t), py - (a[1] + aby * t)); };
    for (let i = S.coinsL.length - 1; i >= 0; i--) {
      const c = S.coinsL[i]; let cx = c.wx - S.dist, cy = surf(c.wx) - c.h;
      if (extra > 0 && Math.abs(cx - SX) < 40 + extra * 4 && Math.abs(cy - pcy) < 40 + extra * 4) { // magnet pull
        c.wx += (S.dist + SX - c.wx) * Math.min(1, dt * 7); c.h += ((surf(c.wx) - pcy) - c.h) * Math.min(1, dt * 7); cx = c.wx - S.dist; cy = surf(c.wx) - c.h;
      }
      if (segs.some(([a, b, r]) => dseg(cx, cy, a, b) < r + 8 + extra)) {
        S.coinsL.splice(i, 1); S.coins++; S.combo++; S.comboT = 3; audio.sfx.coin(S.combo % 13); addEnergy(3); burst(cx, cy, 5, '#ffe066', 150);
      }
    }
    // wake / trail
    if (!S.air && Math.random() < .8) { const tl = pt(-42, 3); S.parts.push({ x: tl[0], y: tl[1], vx: -S.speed * .3, vy: -20 - Math.random() * 60, life: .45, t: 0, col: '#fff', r: 1.5 + Math.random() * 2.6 }); }
    if (!S.air && S.speed > 380 && Math.random() < .5) { const ns = pt(54, 2); S.parts.push({ x: ns[0], y: ns[1], vx: 60 + Math.random() * 90, vy: -90 - Math.random() * 120, life: .35, t: 0, col: '#eaf7ff', r: 1.2 + Math.random() * 1.8 }); }
    const B = data.board(save.d.board);
    if (B.trail) S.parts.push({ x: SX - 40, y: S.y - 3 + p.depth, vx: -30, vy: (Math.random() - .5) * 20, life: .5, t: 0, col: B.trail, r: 3 + Math.random() * 3 });
    // pose target + blend
    let tp = char.POSES.ride;
    if (p.depth > 20) tp = char.POSES.dive;
    else if (S.air) tp = p.trick && p.trick.type === 'grab' ? char.POSES.grab : S.vy < 0 ? char.POSES.up : char.POSES.fall;
    else if (p.stumble > 0) tp = { ...char.POSES.stumble, lx: 24 + Math.sin(S.t * 22) * 6, ly: -18 + Math.cos(S.t * 22) * 10, rx: -24 - Math.sin(S.t * 22) * 6, ry: -18 - Math.cos(S.t * 22) * 10 };
    else if (S.boost > 0) tp = char.POSES.boost;
    else { const c = clamp(.42 + S.slope * .5, .3, .62); tp = { ...char.POSES.ride, crouch: c, lean: .18 + S.slope * .25 }; }
    S.pose = char.lerpPose(S.pose, tp, 1 - Math.exp(-dt * (p.trick && p.trick.type === 'grab' ? 20 : 15)));
  }

  // ---------- rendering ----------
  const hx = c => { if (c[0] === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1]; const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; }; // accepts #hex and rgb()/rgba()
  const withA = (c, a) => { const h = hx(c); return `rgba(${h[0] | 0},${h[1] | 0},${h[2] | 0},${a})`; };
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return `rgba(${A.slice(0, 3).map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')},${(A[3] + (B[3] - A[3]) * k).toFixed(2)})`; };
  // sky/water colours + weather intensities per biome; they cross-fade over the last quarter of each biome
  const PAL = [
    { top: '#3fb0ff', bot: '#ffe9b8', cloud: '#ffffffd0', far: '#4aa68a', back: '#2b8fd0', w1: '#1aa3f0', w2: '#0a4f8f', sun: '#fff6c9', sunY: 95, stars: 0, sr: 46, rain: 0, snow: 0, ash: 0, fog: 0, dark: 0, glow: 0, lava: 0 },
    { top: '#232d3e', bot: '#7d8fa0', cloud: '#3c4656ea', far: '#27333f', back: '#2a4f70', w1: '#2a6690', w2: '#071f36', sun: '#b8c6d4', sunY: 130, stars: 0, sr: 30, rain: 1, snow: 0, ash: 0, fog: .3, dark: .8, glow: 0, lava: 0 },
    { top: '#16245a', bot: '#a9cdf0', cloud: '#e8f1ffb0', far: '#d3e6f5', back: '#6fb4d8', w1: '#2a9ad0', w2: '#06305c', sun: '#ffe2b4', sunY: 300, stars: .55, sr: 40, rain: 0, snow: 1, ash: 0, fog: .12, dark: 0, glow: 0, lava: 0 },
    { top: '#1d0a10', bot: '#ff7e3c', cloud: '#5b2b2be0', far: '#351619', back: '#7c2b3a', w1: '#96404c', w2: '#2a0912', sun: '#ffb463', sunY: 290, stars: 0, sr: 58, rain: 0, snow: 0, ash: 1, fog: .2, dark: .25, glow: 0, lava: .8 },
    { top: '#080428', bot: '#3d1a80', cloud: '#6a3aa08c', far: '#130a38', back: '#18268a', w1: '#1264c6', w2: '#040838', sun: '#e8d8ff', sunY: 90, stars: 1, sr: 30, rain: 0, snow: 0, ash: 0, fog: .08, dark: 0, glow: 1, lava: 0 },
  ];
  function palette() {
    const b = S.mode === 'menu' ? { i: 0, j: 0, f: 0 } : biomeAt(S.dist), a = PAL[b.i], c = PAL[b.j], o = {};
    for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (c[k] - a[k]) * b.f : mix(a[k], c[k], b.f);
    o.b = b; return o;
  }
  const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random() * 6]); // unit coords
  let PL;
  function drawBG() {
    const t = S.t, gr = g.createLinearGradient(0, 0, 0, BASE); gr.addColorStop(0, PL.top); gr.addColorStop(1, PL.bot);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (PL.stars > .02) { g.fillStyle = '#fff'; for (const [x, y, ph] of stars) { g.globalAlpha = PL.stars * (.5 + .5 * Math.sin(t * 2 + ph)); g.fillRect(x * W, y * BASE * .62, 2, 2); } g.globalAlpha = 1; }
    // sun / moon: rotating rays, breathing halo, soft lens-flare trail
    const kk = BASE / 392, sx0 = W * (portrait ? .74 : .77), sy0 = PL.sunY * kk, day = 1 - PL.stars, pulse = 1 + Math.sin(t * 1.6) * .05;
    if (day > .05) {
      g.save(); g.translate(sx0, sy0); g.rotate(t * .07);
      for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const l = PL.sr * (2.6 + Math.sin(t * .9 + i * 1.7) * .5); g.fillStyle = withA(PL.sun, .11 * day); g.beginPath(); g.moveTo(PL.sr * .9, -PL.sr * .13); g.lineTo(l, -PL.sr * .04); g.lineTo(l, PL.sr * .04); g.lineTo(PL.sr * .9, PL.sr * .13); g.fill(); }
      g.restore();
    }
    const hg = g.createRadialGradient(sx0, sy0, PL.sr * .6, sx0, sy0, PL.sr * 2.6 * pulse); hg.addColorStop(0, withA(PL.sun, .5)); hg.addColorStop(.35, withA(PL.sun, .16)); hg.addColorStop(1, withA(PL.sun, 0));
    g.fillStyle = hg; g.beginPath(); g.arc(sx0, sy0, PL.sr * 2.6 * pulse, 0, 7); g.fill();
    const dg = g.createRadialGradient(sx0 - PL.sr * .25, sy0 - PL.sr * .25, 2, sx0, sy0, PL.sr * (1 + Math.sin(t * 2.2) * .015)); dg.addColorStop(0, '#ffffff'); dg.addColorStop(.55, PL.sun); dg.addColorStop(1, withA(PL.sun, .92));
    g.fillStyle = dg; g.beginPath(); g.arc(sx0, sy0, PL.sr * (1 + Math.sin(t * 2.2) * .015), 0, 7); g.fill();
    if (PL.stars > .8) { g.fillStyle = 'rgba(120,130,170,.28)'; [[-8, -6, 6], [7, 5, 4.5], [-2, 10, 3]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(sx0 + dx, sy0 + dy, r, 0, 7); g.fill(); }); }
    if (day > .3) { g.globalCompositeOperation = 'lighter'; [[.32, 16, .10], [.55, 10, .08], [.8, 22, .06]].forEach(([k, r, a], i) => { const fx = sx0 + (W / 2 - sx0) * k * 1.6 + Math.sin(t * .5 + i) * 6, fy = sy0 + (BASE * .55 - sy0) * k * 1.6; g.fillStyle = withA(PL.sun, a * day); g.beginPath(); g.arc(fx, fy, r, 0, 7); g.fill(); }); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = PL.cloud;
    for (let i = 0; i < 6; i++) { const x = ((i * 230 - S.dist * .04 - t * 7) % (W + 240) + W + 240) % (W + 240) - 120, y = (60 + (i * 47) % 130) * kk; g.beginPath(); g.ellipse(x, y, 64, 15, 0, 0, 7); g.ellipse(x + 34, y - 9, 42, 15, 0, 0, 7); g.ellipse(x - 30, y - 5, 30, 11, 0, 0, 7); g.fill(); }
    // birds: flapping flock flying toward the rider (leftwards)
    g.strokeStyle = PL.stars > .5 ? '#0000' : '#1c2c4acc'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 7; i++) {
      const sp = 70 + (i % 4) * 22, x = ((i * 233 + 700 - t * sp - S.dist * .06) % (W + 240) + W + 240) % (W + 240) - 120, y = (110 + (i % 4) * 26) * kk + Math.sin(t * 1.3 + i * 2) * 9, f = Math.sin(t * (7 + i % 3) + i), sz = 1 + (i % 3) * .25;
      g.beginPath(); g.moveTo(x - 11 * sz, y - 6 * f * sz); g.quadraticCurveTo(x - 5 * sz, y - (4 + 5 * f) * sz, x, y); g.quadraticCurveTo(x + 5 * sz, y - (4 + 5 * f) * sz, x + 11 * sz, y - 6 * f * sz); g.stroke();
    }
    // far low-poly islands (two layers)
    for (let L = 0; L < 2; L++) {
      g.fillStyle = L ? PL.far : mix(PL.far, PL.bot, .35); g.beginPath(); g.moveTo(0, BASE);
      const par = L ? .16 : .08;
      for (let x = 0; x <= W + 30; x += 30) { const wx = x + S.dist * par + L * 700; g.lineTo(x, BASE - 22 - L * 4 - Math.max(0, Math.sin(wx / (170 + L * 60)) * 44 * (Math.sin(wx / 800) > (L ? -.2 : .1) ? 1 : .15))); }
      g.lineTo(W, BASE); g.fill();
    }
    drawDecor();
  }

  // ---------- biome scenery (drawn on the horizon, parallax) ----------
  function decorTropical() {
    for (let k = 0; k < 6; k++) {
      const x = wrap(k * 210 + 60 - S.dist * .13, W + 300) - 150, sz = .8 + (k % 3) * .22;
      g.save(); g.translate(x, BASE - 17 - (k % 2) * 4); g.scale(sz, sz);
      g.strokeStyle = '#1b3f2c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-8 + Math.sin(S.t + k) * 2, -34, 6, -66); g.stroke();
      g.fillStyle = '#1f6a44';
      for (let f = 0; f < 6; f++) { g.save(); g.translate(6, -66); g.rotate(-Math.PI / 2 + (f - 2.5) * .62 + Math.sin(S.t * 1.4 + k + f) * .05); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(16, -10, 34, 6); g.quadraticCurveTo(16, -3, 0, 2); g.fill(); g.restore(); }
      g.restore();
    }
  }
  function decorStorm() {
    g.fillStyle = '#1b242e';
    for (let k = 0; k < 4; k++) { const x = wrap(k * 260 + 100 - S.dist * .1, W + 300) - 150, h = 60 + (k * 37 % 50), yy = BASE - 14;
      g.beginPath(); g.moveTo(x - 46, yy); g.lineTo(x - 30, yy - h * .7); g.lineTo(x - 16, yy - h); g.lineTo(x - 4, yy - h * .8); g.lineTo(x + 12, yy - h * .95); g.lineTo(x + 26, yy - h * .5); g.lineTo(x + 46, yy); g.closePath(); g.fill(); }
    const cg = g.createLinearGradient(0, 0, 0, BASE * .55); cg.addColorStop(0, 'rgba(14,18,28,.92)'); cg.addColorStop(1, 'rgba(30,38,52,0)'); g.fillStyle = cg; g.fillRect(0, 0, W, BASE * .55);
    g.fillStyle = 'rgba(28,34,46,.75)';
    for (let k = 0; k < 7; k++) { const x = wrap(k * 170 - S.dist * .05 - S.t * 10, W + 300) - 150, y = BASE * (.08 + (k * .07 % .25)); g.beginPath(); g.ellipse(x, y, 110, 34, 0, 0, 7); g.ellipse(x + 60, y - 12, 80, 30, 0, 0, 7); g.fill(); }
  }
  function decorArctic() {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    for (let r = 0; r < 3; r++) { const col = ['90,255,190', '150,190,255', '190,120,255'][r];
      for (let l = 0; l < 2; l++) { g.strokeStyle = `rgba(${col},${.06 + l * .03})`; g.lineWidth = 50 - l * 22; g.beginPath();
        for (let x = -20; x <= W + 40; x += 44) { const y = BASE * (.16 + r * .07) + Math.sin(x / 110 + S.t * .35 + r * 1.7) * 26 + Math.sin(x / 47 - S.t * .6) * 6; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke(); } }
    g.restore();
    for (let k = 0; k < 4; k++) { const x = wrap(k * 250 + 40 - S.dist * .1, W + 300) - 150, h = 44 + (k * 29 % 40), w = 50 + (k * 17 % 30), y = BASE - 12;
      g.fillStyle = '#eaf6ff'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * .5, y - h * .7); g.lineTo(x - 8, y - h); g.lineTo(x + w * .4, y - h * .55); g.lineTo(x + w, y); g.closePath(); g.fill();
      g.fillStyle = '#9ccbe6'; g.beginPath(); g.moveTo(x - 8, y - h); g.lineTo(x + w * .4, y - h * .55); g.lineTo(x + w, y); g.lineTo(x + 6, y); g.closePath(); g.fill(); }
  }
  function decorVolcano(local) {
    const cx = W * .8 - local * .05, top = BASE - 190; if (cx < -320 || cx > W + 320) return;
    const gl = g.createRadialGradient(cx, top, 6, cx, top, 150); gl.addColorStop(0, 'rgba(255,170,60,.85)'); gl.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gl; g.fillRect(cx - 160, top - 160, 320, 320);
    g.fillStyle = '#26100f'; g.beginPath(); g.moveTo(cx - 290, BASE - 12); g.lineTo(cx - 44, top); g.lineTo(cx + 44, top); g.lineTo(cx + 290, BASE - 12); g.closePath(); g.fill();
    g.fillStyle = '#3a1a16'; g.beginPath(); g.moveTo(cx + 44, top); g.lineTo(cx + 290, BASE - 12); g.lineTo(cx + 90, BASE - 12); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,120,40,.85)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(cx - 20 + k * 14, top + 4); g.quadraticCurveTo(cx - 40 + k * 26 + Math.sin(S.t + k) * 3, top + 60, cx - 60 + k * 44, BASE - 20); g.stroke(); }
    for (let k = 0; k < 9; k++) { const u = (S.t * .12 + k / 9) % 1, y = top - u * 150, r = 16 + u * 44; g.fillStyle = `rgba(70,45,45,${(1 - u) * .55})`; g.beginPath(); g.arc(cx + Math.sin(u * 5 + k) * 14 + u * 30, y, r, 0, 7); g.fill(); }
  }
  let CITY = null;
  function cityTile() { // the skyline never changes, so paint it once (windows + neon signs) and just scroll it
    if (CITY) return CITY; const T = 34, N = 32, c = document.createElement('canvas'); c.width = T * N; c.height = 170; const x = c.getContext('2d');
    for (let k = 0; k < N; k++) {
      const h1 = Math.abs(Math.sin(k * 127.1) * 43758.5453) % 1, h2 = Math.abs(Math.sin(k * 311.7) * 12345.678) % 1, bh = 36 + h1 * 120, bw = T - 3, bx = k * T, top = 170 - bh;
      x.fillStyle = '#0a0726'; x.fillRect(bx, top, bw, bh); x.fillStyle = '#150d3a'; x.fillRect(bx + bw - 5, top, 5, bh);
      for (let wy = 0; wy < bh - 10; wy += 12) for (let wx = 4; wx < bw - 6; wx += 9) { if (Math.abs(Math.sin(k * 12.9 + wy * 3.1 + wx * 1.7)) < .55) continue; x.fillStyle = (k + wy) % 3 ? 'rgba(255,220,120,.85)' : 'rgba(120,240,255,.85)'; x.fillRect(bx + wx, top + 6 + wy, 4, 6); }
      if (h2 > .7) { const col = h2 > .85 ? '255,43,214' : '25,240,255'; x.fillStyle = `rgba(${col},.22)`; x.fillRect(bx + 1, top + 5, bw - 2, 10); x.fillStyle = `rgb(${col})`; x.fillRect(bx + 3, top + 8, bw - 6, 4); }
    }
    return CITY = c;
  }
  function decorCity() {
    const glow = g.createLinearGradient(0, BASE - 130, 0, BASE); glow.addColorStop(0, 'rgba(255,60,200,0)'); glow.addColorStop(1, 'rgba(255,60,200,.22)'); g.fillStyle = glow; g.fillRect(0, BASE - 130, W, 130);
    const tl = cityTile(), off = wrap(S.dist * .11, tl.width);
    g.drawImage(tl, -off, BASE - 12 - tl.height); g.drawImage(tl, tl.width - off, BASE - 12 - tl.height); if (W > tl.width) g.drawImage(tl, 2 * tl.width - off, BASE - 12 - tl.height);
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(W * .3, BASE - 40); g.rotate(Math.sin(S.t * .5) * .6);
    const sg = g.createLinearGradient(0, 0, 0, -280); sg.addColorStop(0, 'rgba(160,220,255,.24)'); sg.addColorStop(1, 'rgba(160,220,255,0)'); g.fillStyle = sg; g.beginPath(); g.moveTo(0, 0); g.lineTo(-24, -280); g.lineTo(24, -280); g.closePath(); g.fill(); g.restore();
  }
  const DECOR = [decorTropical, decorStorm, decorArctic, decorVolcano, decorCity];
  function drawDecor() {
    const b = PL.b, base = Math.floor(S.dist / BIOME_LEN) * BIOME_LEN, one = (k, a, local) => { if (a < .02) return; g.save(); g.globalAlpha = a; DECOR[k](local); g.restore(); };
    one(b.i, 1 - b.f, S.dist - base); if (b.f > 0) one(b.j, b.f, S.dist - base - BIOME_LEN);
  }
  function drawWeather() { // screen-space: mood, fog, rain, snow, ash/embers, lightning
    const t = S.t;
    if (PL.dark > .02) { g.fillStyle = `rgba(6,10,18,${.3 * PL.dark})`; g.fillRect(0, 0, W, H); }
    if (PL.fog > .02) { const fg = g.createLinearGradient(0, BASE - 170, 0, BASE + 90); fg.addColorStop(0, 'rgba(220,230,240,0)'); fg.addColorStop(.55, `rgba(220,230,240,${PL.fog * .55})`); fg.addColorStop(1, 'rgba(220,230,240,0)'); g.fillStyle = fg; g.fillRect(0, BASE - 170, W, 260); }
    if (PL.rain > .02) { g.strokeStyle = `rgba(190,215,255,${.38 * PL.rain})`; g.lineWidth = 1.4; g.beginPath();
      for (let i = 0; i < 150; i++) { const x = wrap(i * 97.3 - t * 220, W + 80) - 40, y = wrap(i * 53.7 + t * 1000, H + 60) - 30; g.moveTo(x, y); g.lineTo(x - 7, y + 18); } g.stroke(); }
    if (PL.snow > .02) { g.fillStyle = `rgba(255,255,255,${.85 * PL.snow})`;
      for (let i = 0; i < 110; i++) { const x = wrap(i * 71.3 + Math.sin(t * .8 + i) * 18 - t * 25, W + 40) - 20, y = wrap(i * 47.1 + t * (45 + (i % 4) * 14), H + 20) - 10; const r = 1.3 + (i % 3) * .9; g.fillRect(x - r, y - r, r * 2, r * 2); } }
    if (PL.ash > .02) {
      g.fillStyle = `rgba(150,140,140,${.45 * PL.ash})`; for (let i = 0; i < 70; i++) { const x = wrap(i * 61.7 + Math.sin(t * .6 + i) * 22 - t * 18, W + 40) - 20, y = wrap(i * 41.3 + t * (28 + (i % 4) * 10), H + 20) - 10; const r = 1.4 + (i % 3) * .8; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 34; i++) { const x = wrap(i * 89 + Math.sin(t + i) * 20 - t * 14, W + 40) - 20, y = H - wrap(i * 37 + t * (40 + (i % 5) * 12), H + 40); g.fillStyle = `rgba(255,150,60,${.8 * PL.ash})`; g.beginPath(); g.arc(x, y, 1.6 + (i % 3) * .7, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    if (S.flash > .02) { g.fillStyle = `rgba(225,238,255,${S.flash * .5})`; g.fillRect(0, 0, W, H); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    for (const bl of S.bolts) { const a = clamp(1 - bl.t / .28, 0, 1); if (a <= 0) continue;
      for (const [w, col] of [[9, 'rgba(120,170,255,.35)'], [3, 'rgba(255,255,255,.95)']]) { g.lineWidth = w; g.strokeStyle = col; g.globalAlpha = a; g.beginPath(); let px = bl.x; g.moveTo(px, 0);
        for (let yy = 26; yy < BASE; yy += 26) { px = bl.x + Math.sin(yy * .41 + bl.seed * 20) * 26 * (yy / BASE) + Math.sin(yy * .13 + bl.seed * 7) * 14; g.lineTo(px, yy); } g.stroke(); } }
    g.restore(); g.globalAlpha = 1;
  }
  function waterPath(off, yoff) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, surf(S.dist + x + off) + yoff); g.lineTo(W, H); g.closePath(); }
  function crestLine(off, yoff, step = 10) { g.beginPath(); for (let x = 0; x <= W + step; x += step) { const y = surf(S.dist + x + off) + yoff; x ? g.lineTo(x, y) : g.moveTo(x, y); } }

  // ---- procedural, tileable water textures (built once) ----
  function tile(sz, fn) { const c = document.createElement('canvas'); c.width = c.height = sz; const x = c.getContext('2d'), im = x.createImageData(sz, sz), d = im.data, T = Math.PI * 2;
    for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) { const a = fn(i / sz * T, j / sz * T), k = (j * sz + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = clamp(a, 0, 1) * 255; }
    x.putImageData(im, 0, 0); return c; }
  const CAUSTIC = tile(256, (u, v) => { // light networks like sun through waves; integer frequencies keep it seamless
    const a = Math.sin(u * 2 + Math.sin(v * 3 + 1.3) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 1.4);
    const b = Math.sin(u * 3 + Math.sin(v * 2) * 1.7) * Math.sin(v * 3 + Math.sin(u * 2 + .7) * 1.7);
    return Math.max(Math.pow(1 - Math.min(1, Math.abs(a) * 1.35), 6) * 1.25, Math.pow(1 - Math.min(1, Math.abs(b) * 3), 7) * .28);
  });
  const GRAIN = tile(128, (u, v) => { // fine surface grain / micro-ripples
    return Math.max(0, Math.sin(u * 5 + Math.sin(v * 4) * 1.2) * Math.sin(v * 7 + Math.sin(u * 3) * 1.5)) * .5;
  });
  function drawTiled(img, size, ox, oy, alpha, y0) {
    g.globalAlpha = alpha; const sx = ((-ox % size) + size) % size - size, sy = ((-oy % size) + size) % size - size;
    for (let x = sx; x < W; x += size) for (let y = y0 + sy; y < H; y += size) g.drawImage(img, x, y, size, size);
    g.globalAlpha = 1;
  }
  // rippled streaks that follow the actual wave shape, layered by depth
  function streaks(count, off, depthMin, depthMax, par, len, alpha, w, col) {
    g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const r1 = (i * 0.6180339) % 1, r2 = (i * 0.7548776) % 1, x0 = ((i * (W / count) - S.dist * par + r1 * 60) % (W + 160) + W + 160) % (W + 160) - 80;
      const dep = depthMin + (depthMax - depthMin) * r2, L = len * (.6 + r1 * .8), a = alpha * (1 - (dep - depthMin) / (depthMax - depthMin + 1) * .55) * (.55 + .45 * Math.sin(S.t * 1.7 + i * 1.9));
      g.globalAlpha = Math.max(0, a); g.lineWidth = w * (.6 + r2 * .8); g.beginPath();
      for (let k = 0; k <= 6; k++) { const x = x0 + L * k / 6, y = surf(S.dist + x + off) + dep + Math.sin(S.t * 1.3 + i + k * .9) * 1.6; k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawBackWater() {
    // far swell: hazy, lighter (atmospheric perspective)
    g.fillStyle = mix(PL.back, PL.bot, .45); waterPath(1100, -34); g.fill();
    g.save(); waterPath(1100, -34); g.clip(); streaks(14, 1100, 6, 40, .08, 70, .22, 1.6, '#ffffff'); g.restore();
    // mid swell
    g.fillStyle = PL.back; waterPath(520, -16); g.fill();
    g.save(); waterPath(520, -16); g.clip();
    drawTiled(GRAIN, 128, S.dist * .3 + S.t * 8, 0, .12, BASE - 40);
    streaks(18, 520, 6, 60, .18, 90, .28, 1.8, '#ffffff');
    g.restore();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 2; crestLine(520, -16); g.stroke();
    g.strokeStyle = '#ffffff22'; g.lineWidth = 7; crestLine(520, -13); g.stroke();
  }
  function drawFrontWater() {
    const diving = S.p.depth > 10, t = S.t, night = PL.stars;
    // base: depth gradient
    const gr = g.createLinearGradient(0, BASE - 40, 0, H); gr.addColorStop(0, PL.w1); gr.addColorStop(.45, mix(PL.w1, PL.w2, .55)); gr.addColorStop(1, PL.w2);
    g.globalAlpha = diving ? .88 : 1; g.fillStyle = gr; waterPath(0, 0); g.fill(); g.globalAlpha = 1;
    g.save(); waterPath(0, 0); g.clip();
    // sun-lit wave face just under the crest (soft glow that follows the surface)
    g.lineJoin = 'round';
    g.strokeStyle = `rgba(255,255,255,${.10 * (1 - night * .7)})`; g.lineWidth = 34; crestLine(0, 22, 12); g.stroke();
    g.strokeStyle = `rgba(200,240,255,${.16 * (1 - night * .7)})`; g.lineWidth = 16; crestLine(0, 10, 12); g.stroke();
    // caustics: two scales drifting at different speeds
    g.globalCompositeOperation = 'lighter';
    drawTiled(CAUSTIC, 220, S.dist * .32 + t * 22, -t * 9, .17 * (1 - night * .55), BASE - 20);
    drawTiled(CAUSTIC, 132, S.dist * .58 - t * 30, t * 14, .11 * (1 - night * .55), BASE - 20);
    drawTiled(GRAIN, 128, S.dist * .9 + t * 25, 0, .10, BASE - 30);
    g.globalCompositeOperation = 'source-over';
    // depth darkening over the light layers
    const dk = g.createLinearGradient(0, BASE + 10, 0, H); dk.addColorStop(0, '#0000'); dk.addColorStop(1, withA(PL.w2, .8));
    g.fillStyle = dk; g.fillRect(0, BASE, W, H - BASE);
    // ripple streaks in three depth bands (near = bigger/brighter, faster parallax)
    streaks(16, 0, 10, 40, .98, 120, .40, 2.4, '#ffffff');
    streaks(16, 0, 40, 95, .92, 100, .26, 2.0, '#d8f4ff');
    streaks(14, 0, 95, 170, .86, 80, .16, 1.8, '#a9dcff');
    if (H - BASE > 260) streaks(16, 0, 170, H - BASE - 30, .8, 90, .11, 1.8, '#8fc8ff');
    if (PL.glow > .03 || PL.lava > .03) { // neon / lava glow on the water
      g.globalCompositeOperation = 'lighter'; const gg = g.createLinearGradient(0, BASE - 30, 0, BASE + 150), neon = PL.glow > PL.lava;
      gg.addColorStop(0, neon ? `rgba(255,60,200,${.22 * PL.glow})` : `rgba(255,110,30,${.3 * PL.lava})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(0, BASE - 30, W, 180); g.globalCompositeOperation = 'source-over';
    }
    // sun glitter column
    if (night < .6) {
      g.fillStyle = PL.sun; const sx = W * (portrait ? .74 : .77) - (S.dist * .02) % 40;
      for (let i = 0; i < 34; i++) { const r = (i * 0.6180339) % 1, y = surf(S.dist + sx) + 6 + i * 3.2, w = (30 - i * .55) * (.4 + r), x = sx + (Math.sin(t * 2 + i * 1.7) * 26) * (i / 34 + .2);
        g.globalAlpha = (.75 - i * .02) * (.5 + .5 * Math.sin(t * 5 + i * 2.3)) * (1 - night); g.fillRect(x - w / 2, y, Math.max(3, w), 2); }
      g.globalAlpha = 1;
    }
    // rising bubbles / plankton motes
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 26; i++) {
      const par = .55 + (i % 5) * .08, x = ((i * 83 - S.dist * par) % (W + 40) + W + 40) % (W + 40) - 20, cy = ((i * 61 - t * (14 + (i % 4) * 7)) % Math.max(220, H - BASE - 50) + Math.max(220, H - BASE - 50)) % Math.max(220, H - BASE - 50);
      g.globalAlpha = .12 + (i % 3) * .06; g.beginPath(); g.arc(x, BASE + 40 + cy, 1.2 + (i % 3) * .7, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.restore();
    // crest: shadow line, bright lip, foam
    g.strokeStyle = '#0a3a6a55'; g.lineWidth = 4; crestLine(0, 4, 8); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 4; crestLine(0, 0, 8); g.stroke();
    g.strokeStyle = '#ffffff90'; g.lineWidth = 9; crestLine(0, 4, 8); g.stroke();
    // foam thickens where the wave curls (curvature), tiny bubble lace under it
    for (let x = 0; x <= W; x += 6) {
      const wx = S.dist + x, y = surf(wx), curv = surf(wx - 22) + surf(wx + 22) - 2 * y, k = clamp(curv / 9, 0, 1) + .25;
      const n = Math.sin(wx * .37 + t * 3) * .5 + .5;
      g.fillStyle = `rgba(255,255,255,${.35 + .5 * k})`; g.beginPath(); g.arc(x, y + 1 + n * 2, 1.6 + k * 3.2 * (.5 + n * .6), 0, 7); g.fill();
      if (k > .7 && n > .45) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x + 3, y + 7 + n * 6, 1 + n * 1.5, 0, 7); g.fill(); }
    }
  }
  const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,225,110,.9)'); r.addColorStop(.4, 'rgba(255,190,50,.35)'); r.addColorStop(1, 'rgba(255,170,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; })();
  function drawGull(ox, gy, ph) { // faces right in local space (caller mirrors it); ~70px long, ~95px wingspan
    const t = S.t, w = 9, f = Math.sin(t * w + ph), bob = -f * 2.2, O = '#10203a';
    const wing = (near) => {
      const k = near ? 1 : .82, up = Math.sin(t * w + ph - (near ? 0 : .35)), lag = Math.sin(t * w + ph - .95 - (near ? 0 : .35));
      const sx = 3, sy = -3 + bob, wx = sx - 12 * k, wy = sy - (5 + 21 * up) * k;              // shoulder, wrist
      const tx = wx - (20 - 6 * Math.abs(lag)) * k, ty = wy - (4 + 27 * lag) * k;             // wing tip lags the wrist
      const bx = sx - 27 * k, by = sy + 4.5; // wide chord at the root                                                    // rear root of the wing
      g.save(); if (!near) g.globalAlpha = .82;
      const gr = g.createLinearGradient(sx, sy, tx, ty); gr.addColorStop(0, '#eef3f7'); gr.addColorStop(.5, '#b4c2cf'); gr.addColorStop(.7, '#9aabba'); gr.addColorStop(.74, '#171c24'); gr.addColorStop(1, '#0d1117');
      g.fillStyle = gr; g.strokeStyle = O; g.lineWidth = 1.5; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(sx + 5 * k, sy + 1); g.quadraticCurveTo(wx + 4, wy + 3, wx, wy); g.quadraticCurveTo((wx + tx) / 2 + 1, (wy + ty) / 2 - 3, tx, ty);
      for (let i = 1; i <= 4; i++) { const u = i / 4, px = tx + (bx - tx) * u, py = ty + (by - ty) * u, nx = -(by - ty) * .0, sc = (i % 2 ? 6 : -2.5) * k; g.lineTo(px + sc * .4, py + sc); }
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(40,58,80,.45)'; g.lineWidth = 1; g.beginPath(); // feather shafts
      for (let i = 1; i <= 3; i++) { const u = i / 4; g.moveTo(wx, wy); g.lineTo(tx + (bx - tx) * u, ty + (by - ty) * u); } g.stroke();
      g.fillStyle = '#f4f7fa'; [[.86, -1], [.92, 1.5]].forEach(([u, d]) => { g.beginPath(); g.arc(wx + (tx - wx) * u + d, wy + (ty - wy) * u + d * .6, 1.3, 0, 7); g.fill(); }); // white wing-tip mirrors
      g.restore();
    };
    g.save(); g.translate(ox, gy);
    wing(false);
    // tail fan
    g.fillStyle = '#fff'; g.strokeStyle = O; g.lineWidth = 1.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-16, -2 + bob * .3); g.lineTo(-33, -5 + f * 1.5 + bob * .3); g.lineTo(-36, 1 + f); g.lineTo(-32, 6 + f * 1.5); g.lineTo(-16, 3 + bob * .3); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(80,100,120,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-34, 0 + f); g.moveTo(-18, 2); g.lineTo(-32, 5 + f); g.stroke();
    // tucked legs
    g.strokeStyle = '#f08a2a'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, 6 + bob * .2); g.lineTo(-6, 9); g.moveTo(6, 6 + bob * .2); g.lineTo(-2, 10); g.stroke();
    // body: white with grey mantle
    g.save(); g.translate(0, bob * .4); g.rotate(-.06 + f * .03);
    g.fillStyle = '#fff'; g.strokeStyle = O; g.lineWidth = 1.7; g.beginPath(); g.ellipse(0, 0, 21, 7.8, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.ellipse(0, 0, 21, 7.8, 0, 0, 7); g.clip(); g.fillStyle = '#a9b8c6'; g.beginPath(); g.ellipse(-4, -7, 22, 7.5, 0, 0, 7); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, 0, 21, 7.8, 0, 0, 7); g.stroke();
    // neck + head
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(15, -3, 8, 5.5, -.35, 0, 7); g.fill();
    g.beginPath(); g.arc(21, -5.5, 5.6, 0, 7); g.fill(); g.stroke();
    // bill (yellow, hooked tip, red spot)
    g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(25.5, -7); g.lineTo(34.5, -5); g.quadraticCurveTo(35.5, -3.5, 33.5, -3); g.lineTo(26, -2.4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e0362a'; g.beginPath(); g.arc(31.4, -3.6, 1, 0, 7); g.fill();
    // eye
    g.fillStyle = '#f6d84a'; g.beginPath(); g.arc(22.5, -7.2, 2.1, 0, 7); g.fill(); g.fillStyle = '#0a1420'; g.beginPath(); g.arc(22.9, -7.2, 1.2, 0, 7); g.fill();
    g.restore();
    wing(true);
    g.restore();
  }
  function drawLog(ox, y, t, ph) { // weathered driftwood: bent trunk, bark, knots, branch stub, moss, ring-cut end. Lower half sinks under the water layer.
    let sd = Math.floor(ph * 1000) + 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const bob = Math.sin(t * 2.6 + ph) * 1.8;
    g.save(); g.translate(ox, y - 1 + bob); g.rotate(Math.sin(t * 1.7 + ph) * .05 - .02);
    const trunk = () => { g.beginPath(); g.moveTo(-40, -7); g.bezierCurveTo(-24, -15, 18, -15, 41, -9); g.lineTo(41, 9); g.bezierCurveTo(20, 15, -25, 15, -40, 8);
      g.lineTo(-45, 4); g.lineTo(-42, 0); g.lineTo(-46, -3); g.closePath(); };
    // branch stub behind the trunk
    g.fillStyle = '#5a3d20'; g.strokeStyle = '#10203a'; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-19, -10); g.lineTo(-13, -11); g.lineTo(-10, -22); g.lineTo(-17, -24); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#d9b98a'; g.beginPath(); g.ellipse(-13.5, -23, 3.6, 1.8, -.25, 0, 7); g.fill(); g.stroke();
    // trunk body
    trunk(); const bg = g.createLinearGradient(0, -15, 0, 15); bg.addColorStop(0, '#b0865a'); bg.addColorStop(.35, '#7d5a37'); bg.addColorStop(.7, '#4f3520'); bg.addColorStop(1, '#2c1c0e');
    g.fillStyle = bg; g.fill(); g.strokeStyle = '#10203a'; g.lineWidth = 2.4; g.stroke();
    g.save(); trunk(); g.clip();
    for (let i = 0; i < 20; i++) { const yy = -13 + rnd() * 24, x0 = -44 + rnd() * 84, L = 10 + rnd() * 26; g.strokeStyle = `rgba(35,20,8,${.25 + rnd() * .35})`; g.lineWidth = .8 + rnd() * 1.2; g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + L / 2, yy + (rnd() - .5) * 3, x0 + L, yy + (rnd() - .5) * 2); g.stroke(); }
    for (let i = 0; i < 9; i++) { const yy = -12 + rnd() * 7, x0 = -42 + rnd() * 80; g.strokeStyle = `rgba(230,190,130,${.22 + rnd() * .2})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + 8 + rnd() * 14, yy + (rnd() - .5) * 1.5); g.stroke(); }
    for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(30,18,8,.55)'; g.lineWidth = 1.2; const cx = -30 + i * 20 + rnd() * 6; g.beginPath(); g.moveTo(cx, -12); g.quadraticCurveTo(cx + 3, -2, cx - 1, 9); g.stroke(); }
    [[-24, -2, 4.5, 3.2], [16, 2, 3.6, 2.6]].forEach(([kx, ky, rx, ry]) => { g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(kx, ky, rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = '#6a4a2a'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, rx * .55, ry * .55, 0, 0, 7); g.stroke(); });
    g.fillStyle = 'rgba(96,150,58,.85)'; [[-8, -11, 9, 3.2], [24, -10, 7, 2.6], [-33, -8, 5, 2.4]].forEach(([mx, my, rx, ry]) => { g.beginPath(); g.ellipse(mx, my, rx, ry, 0, 0, 7); g.fill(); });
    g.fillStyle = 'rgba(150,200,90,.6)'; [[-10, -12.2, 4, 1.2], [23, -11.2, 3, 1]].forEach(([mx, my, rx, ry]) => { g.beginPath(); g.ellipse(mx, my, rx, ry, 0, 0, 7); g.fill(); });
    g.restore();
    // sawn end with growth rings
    g.fillStyle = '#e2c28f'; g.strokeStyle = '#10203a'; g.lineWidth = 2; g.beginPath(); g.ellipse(41, 0, 5.4, 9.8, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#a57e4c'; g.lineWidth = 1; for (let r = 1; r <= 3; r++) { g.beginPath(); g.ellipse(41, 0, 5.4 * r / 3.6, 9.8 * r / 3.6, 0, 0, 7); g.stroke(); }
    g.strokeStyle = '#7a5a34'; g.beginPath(); g.moveTo(41, 0); g.lineTo(44.8, -4); g.stroke();
    g.restore();
  }
  function drawObs() {
    for (const o of S.obs) {
      const ox = o.wx - S.dist; if (ox < -90 || ox > W + 90) continue; const y = surf(o.wx), t = S.t;
      if (o.type === 'fin') {
        g.lineWidth = 2;
        for (let k = 0; k < 3; k++) { const ph = (t * .7 + k / 3 + o.ph) % 1, rx = 16 + ph * 40; g.strokeStyle = `rgba(255,255,255,${(1 - ph) * .6})`; g.beginPath(); g.ellipse(ox, y + 3, rx, rx * .2, 0, 0, 7); g.stroke(); }
        g.save(); g.translate(ox, y + 5); g.rotate(Math.sin(t * 2 + o.ph) * .035);
        const fg = g.createLinearGradient(-20, -46, 20, 0); fg.addColorStop(0, '#6f8398'); fg.addColorStop(1, '#3a4b5e');
        g.fillStyle = fg; g.strokeStyle = '#10203a'; g.lineWidth = 2.2; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(-21, 0); g.quadraticCurveTo(-15, -25, 9, -47); g.quadraticCurveTo(5, -20, 22, 0); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(-8, -30, 6, -43); g.stroke();
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ox + 14, y + 4); g.quadraticCurveTo(ox + 50, y + 2 + Math.sin(t * 6 + o.ph), ox + 88, y - 3); g.moveTo(ox + 14, y + 6); g.quadraticCurveTo(ox + 50, y + 9, ox + 88, y + 14); g.stroke();
        g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(ox, y + 5, 28, 4, 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff90'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(ox - 26 + k * 13 + Math.sin(t * 3 + k) * 2, y + 8 + (k % 2) * 3, 2.2, 0, 7); g.fill(); }
      } else if (o.type === 'log') {
        drawLog(ox, y, t, o.ph);
      } else if (o.type === 'ice') { drawIce(ox, y, t, o.ph);
      } else if (o.type === 'rock') { drawRock(ox, y, t, o.ph);
      } else if (o.type === 'barrel') { drawBarrel(ox, y, t, o.ph);
      } else if (o.type === 'strike') { drawStrike(o, ox, y, t);
      } else { g.save(); g.translate(ox, y - 72 + Math.sin(t * 3 + o.ph) * 4); g.scale(-1, 1); drawGull(0, 0, o.ph); g.restore(); }
    }
  }
  function drawShark(ox, y, t, ph) { // facing left; dorsal fin is at (ox, y). ~230px long, fin ≈ 1/5 of body length
    const yb = y + 22, sw = Math.sin(t * 4 + ph) * 6;
    g.save(); g.globalAlpha = .62; g.lineJoin = 'round';
    const gr = g.createLinearGradient(0, yb - 18, 0, yb + 18); gr.addColorStop(0, '#22344a'); gr.addColorStop(.5, '#4c6680'); gr.addColorStop(.6, '#b9cddd'); gr.addColorStop(1, '#e9f2f8');
    g.fillStyle = '#2c4159'; g.beginPath(); g.moveTo(ox - 34, yb + 12); g.lineTo(ox - 8 + sw * .2, yb + 36); g.lineTo(ox + 6, yb + 13); g.closePath(); g.fill(); // pectoral fin
    g.beginPath(); g.moveTo(ox + 64, yb - 9); g.lineTo(ox + 75, yb - 20); g.lineTo(ox + 84, yb - 9); g.closePath(); g.fill(); // 2nd dorsal
    g.fillStyle = gr; g.strokeStyle = 'rgba(8,24,48,.5)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(ox - 96, yb + 3);
    g.quadraticCurveTo(ox - 82, yb - 8, ox - 44, yb - 15);
    g.quadraticCurveTo(ox - 8, yb - 20, ox + 30, yb - 14);
    g.quadraticCurveTo(ox + 76, yb - 9, ox + 110, yb - 3 + sw * .25);
    g.lineTo(ox + 146, yb - 31 + sw);                                             // upper tail lobe
    g.quadraticCurveTo(ox + 130, yb - 9 + sw * .6, ox + 126, yb - 1 + sw * .5);    // notch
    g.quadraticCurveTo(ox + 134, yb + 8 + sw * .7, ox + 137, yb + 22 + sw);        // lower tail lobe
    g.quadraticCurveTo(ox + 122, yb + 8 + sw * .3, ox + 108, yb + 5);
    g.quadraticCurveTo(ox + 64, yb + 12, ox, yb + 17);                              // belly
    g.quadraticCurveTo(ox - 56, yb + 16, ox - 96, yb + 3);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(8,24,48,.4)'; g.lineWidth = 1.3; g.beginPath();
    for (let k = 0; k < 3; k++) { g.moveTo(ox - 58 + k * 6, yb - 6); g.lineTo(ox - 56 + k * 6, yb + 4); } // gill slits
    g.moveTo(ox - 93, yb + 5); g.quadraticCurveTo(ox - 82, yb + 9, ox - 70, yb + 7); g.stroke();     // mouth
    g.fillStyle = '#0a1420'; g.beginPath(); g.arc(ox - 80, yb - 1, 2, 0, 7); g.fill();               // eye
    g.restore();
  }
  function drawObsUnder() { // shark bodies glimpsed under the surface (drawn over the water)
    g.save(); waterPath(0, 0); g.clip();
    for (const o of S.obs) {
      const ox = o.wx - S.dist; if (ox < -160 || ox > W + 160) continue;
      if (o.type === 'ice') { const y = surf(o.wx); g.fillStyle = 'rgba(190,230,255,.28)'; g.beginPath(); g.ellipse(ox, y + 18, 50, 16, 0, 0, 7); g.fill(); continue; }
      if (o.type === 'rock') { const y = surf(o.wx); g.fillStyle = 'rgba(10,20,35,.42)'; g.beginPath(); g.ellipse(ox, y + 22, 44, 18, 0, 0, 7); g.fill(); continue; }
      if (o.type === 'barrel') { const y = surf(o.wx); g.fillStyle = 'rgba(25,240,255,.16)'; g.beginPath(); g.ellipse(ox, y + 14, 34, 9, 0, 0, 7); g.fill(); continue; }
      if (o.type === 'log') { const y = surf(o.wx), br = Math.sin(S.t * 2.6 + o.ph) * 1.8;
        g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(ox, y + 2 + br, 46, 3.6, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.6; for (let k = 0; k < 2; k++) { const ph = (S.t * .6 + k * .5 + o.ph) % 1; g.globalAlpha = 1 - ph; g.beginPath(); g.ellipse(ox, y + 4, 44 + ph * 24, 4 + ph * 3, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
        g.fillStyle = 'rgba(4,24,50,.22)'; g.beginPath(); g.ellipse(ox, y + 15, 42, 6, 0, 0, 7); g.fill(); // underwater shadow
        continue; }
      if (o.type !== 'fin') continue;
      drawShark(ox, surf(o.wx), S.t, o.ph);
    }
    g.restore();
  }
  function drawCoins() {
    for (const c of S.coinsL) {
      const cx = c.wx - S.dist; if (cx < -20 || cx > W + 20) continue;
      const cy = surf(c.wx) - c.h, w = Math.abs(Math.cos(S.t * 5 + c.wx * .02)) * 8 + 2.5;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = (.5 + .25 * Math.sin(S.t * 6 + c.wx)) * (c.h < 0 ? .6 : 1); g.drawImage(GLOW, cx - 22, cy - 22, 44, 44); g.globalCompositeOperation = 'source-over';
      g.globalAlpha = c.h < 0 ? .8 : 1; g.fillStyle = '#ffd23f'; g.strokeStyle = '#a87c00'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(cx, cy, w, 9.5, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff3a0'; g.beginPath(); g.ellipse(cx - w * .25, cy - 2, w * .3, 3.5, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    }
  }
  function drawReflection() { // mirrored, faded rider under the surface + soft contact shadow
    if (S.mode === 'dying' || S.mode === 'over') return;
    const sy = surf(S.dist + SX), pr = riderProps(); pr.alpha *= .17;
    g.save(); waterPath(0, 0); g.clip();
    g.fillStyle = 'rgba(4,24,50,.28)'; const hh = Math.max(0, sy - S.y); g.beginPath(); g.ellipse(SX, sy + 9, 40 * Math.max(.35, 1 - hh / 190), 5.5, 0, 0, 7); g.fill();
    g.translate(0, 2 * (sy + 5)); g.scale(1, -1); char.draw(g, pr);
    g.restore();
  }

  function drawIce(ox, y, t, ph) {
    const bob = Math.sin(t * 2 + ph) * 1.5; g.save(); g.translate(ox, y - 2 + bob); g.rotate(Math.sin(t * 1.4 + ph) * .04); g.lineJoin = 'round'; g.strokeStyle = '#10203a'; g.lineWidth = 2.2;
    g.fillStyle = '#dff4ff'; g.beginPath(); g.moveTo(-36, 6); g.lineTo(-30, -14); g.lineTo(-14, -26); g.lineTo(4, -20); g.lineTo(20, -30); g.lineTo(34, -12); g.lineTo(38, 6); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#a9d8f2'; g.beginPath(); g.moveTo(4, -20); g.lineTo(20, -30); g.lineTo(34, -12); g.lineTo(38, 6); g.lineTo(14, 6); g.lineTo(10, -8); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(-28, -10); g.lineTo(-14, -24); g.lineTo(-6, -18); g.lineTo(-18, -8); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(80,140,190,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -26); g.lineTo(-6, 4); g.moveTo(20, -30); g.lineTo(14, 4); g.stroke(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(ox, y + 3, 44, 4, 0, 0, 7); g.fill();
  }
  function drawRock(ox, y, t, ph) {
    g.save(); g.translate(ox, y + 3); g.lineJoin = 'round'; g.strokeStyle = '#0d141d'; g.lineWidth = 2.4;
    g.fillStyle = '#39414d'; g.beginPath(); g.moveTo(-28, 4); g.lineTo(-24, -14); g.lineTo(-12, -30); g.lineTo(-2, -24); g.lineTo(8, -36); g.lineTo(20, -22); g.lineTo(28, -10); g.lineTo(30, 4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#566170'; g.beginPath(); g.moveTo(-12, -30); g.lineTo(-2, -24); g.lineTo(8, -36); g.lineTo(2, -14); g.lineTo(-10, -10); g.closePath(); g.fill();
    g.fillStyle = '#242b34'; g.beginPath(); g.moveTo(8, -36); g.lineTo(20, -22); g.lineTo(28, -10); g.lineTo(30, 4); g.lineTo(12, 4); g.lineTo(4, -16); g.closePath(); g.fill();
    if (PL.lava > .05) { g.strokeStyle = `rgba(255,140,40,${.55 + .4 * Math.sin(t * 3 + ph)})`; g.lineWidth = 2; g.globalAlpha = Math.min(1, PL.lava * 1.6); g.beginPath(); g.moveTo(-6, -8); g.lineTo(2, -18); g.lineTo(10, -8); g.lineTo(16, -16); g.stroke(); g.globalAlpha = 1; }
    g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(ox, y + 4, 36, 4, 0, 0, 7); g.fill();
  }
  function drawBarrel(ox, y, t, ph) {
    const bob = Math.sin(t * 2.8 + ph) * 2; g.save(); g.translate(ox, y - 5 + bob); g.rotate(Math.sin(t * 2 + ph) * .1); g.lineJoin = 'round'; g.strokeStyle = '#10203a'; g.lineWidth = 2.2;
    g.fillStyle = '#1c2a6a'; g.beginPath(); g.roundRect(-16, -17, 32, 25, 7); g.fill(); g.stroke(); g.fillStyle = '#2a44b0'; g.fillRect(-14, -15, 6, 21);
    for (const [yy, col] of [[-11, '25,240,255'], [-2, '255,43,214']]) { g.fillStyle = `rgba(${col},.28)`; g.fillRect(-20, yy - 5, 40, 10); g.fillStyle = `rgb(${col})`; g.fillRect(-16, yy - 1.5, 32, 3); }
    g.restore(); g.fillStyle = 'rgba(25,240,255,.4)'; g.beginPath(); g.ellipse(ox, y + 3, 30, 4, 0, 0, 7); g.fill();
  }
  function drawBomb(x, y, t) {
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 2, x, y, 34); gr.addColorStop(0, 'rgba(255,180,60,.9)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.fillRect(x - 34, y - 34, 68, 68);
    g.strokeStyle = 'rgba(255,140,40,.6)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 6, y - 70); g.lineTo(x, y); g.stroke(); g.restore();
    g.fillStyle = '#3a1a16'; g.strokeStyle = '#10203a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(x - 3, y - 3, 4, 0, 7); g.fill();
  }
  function drawStrike(o, ox, y, t) {
    const trig = SX + S.speed * .32 + 36, near = ox < SX + S.speed * .9, bomb = o.kind === 'bomb';
    if (!o.on) {
      const pulse = .5 + .5 * Math.sin(t * (near ? 18 : 6)), col = near ? '255,70,60' : '255,200,80';
      g.strokeStyle = `rgba(${col},${.35 + .5 * pulse})`; g.lineWidth = 3; g.beginPath(); g.ellipse(ox, y + 3, 30, 6, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(ox, y + 3, 18 + pulse * 8, 3.5, 0, 0, 7); g.stroke();
      g.fillStyle = `rgba(${col},${.7 + .3 * pulse})`; g.beginPath(); g.moveTo(ox, y - 48); g.lineTo(ox - 12, y - 26); g.lineTo(ox + 12, y - 26); g.closePath(); g.fill();
      g.fillStyle = '#10203a'; g.font = '700 15px Fredoka,system-ui'; g.textAlign = 'center'; g.fillText('!', ox, y - 29);
      if (bomb && near) { const p = clamp(1 - (ox - trig) / (S.speed * .4), 0, 1); drawBomb(ox, -60 + (y - 10 + 60) * p * p, t); }
    } else {
      const a = clamp(1 - (S.t - o.at) / .38, 0, 1);
      if (bomb) {
        g.fillStyle = `rgba(255,150,40,${a * .8})`; g.beginPath(); g.ellipse(ox, y - 6, 34 * (1.4 - a * .4), 26 * a + 6, 0, 0, 7); g.fill();
        g.fillStyle = `rgba(255,240,180,${a})`; g.beginPath(); g.ellipse(ox, y - 6, 16, 12 * a + 3, 0, 0, 7); g.fill();
        g.strokeStyle = `rgba(255,200,120,${a})`; g.lineWidth = 3; g.beginPath(); g.ellipse(ox, y + 4, 30 + (1 - a) * 50, 6 + (1 - a) * 8, 0, 0, 7); g.stroke();
      } else {
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        for (const [w, col] of [[11, 'rgba(120,180,255,.4)'], [4, 'rgba(255,255,255,.98)']]) { g.lineWidth = w; g.strokeStyle = col; g.globalAlpha = a; g.beginPath(); g.moveTo(ox, -30);
          for (let yy = -2; yy < y; yy += 28) g.lineTo(ox + Math.sin(yy * .37 + o.ph * 7 + o.at * 13) * 16, yy); g.lineTo(ox, y); g.stroke(); }
        g.globalAlpha = a; g.fillStyle = 'rgba(200,230,255,.7)'; g.beginPath(); g.ellipse(ox, y + 2, 36, 8, 0, 0, 7); g.fill(); g.restore();
      }
    }
  }
  function drawWhales() { // the kicker bump is a whale's back: dark hull under the crest, blow-hole spout, waving fluke
    for (const b of bumps) {
      if (!b.whale) continue; const bx = b.x - S.dist; if (bx < -220 || bx > W + 220) continue; const sy = surf(b.x) + 4, t = S.t;
      g.save(); waterPath(0, 0); g.clip();
      const wg = g.createLinearGradient(0, sy - 30, 0, sy + 70); wg.addColorStop(0, '#5c7a96'); wg.addColorStop(.5, '#34506c'); wg.addColorStop(1, '#1b2e44'); g.fillStyle = wg; g.beginPath(); g.ellipse(bx, sy + 14, 122, 50, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,235,245,.4)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(bx - 70 + k * 18, sy + 32); g.lineTo(bx - 60 + k * 18, sy + 50); g.stroke(); }
      g.fillStyle = '#0d1a2a'; g.beginPath(); g.arc(bx - 92, sy + 8, 3.2, 0, 7); g.fill(); g.restore();
      g.save(); g.translate(bx + 118, surf(b.x + 118) + 8); g.rotate(-.35 + Math.sin(t * 2 + b.x) * .14); g.fillStyle = '#34506c'; g.strokeStyle = '#10203a'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-3, 4); g.lineTo(-1, -28); g.quadraticCurveTo(-18, -34, -30, -52); g.quadraticCurveTo(-8, -46, 2, -36); g.quadraticCurveTo(12, -46, 32, -52); g.quadraticCurveTo(18, -34, 4, -28); g.lineTo(7, 4); g.closePath(); g.fill(); g.stroke(); g.restore();
      for (let k = 0; k < 10; k++) { const u = (t * 1.3 + k / 10) % 1; g.fillStyle = `rgba(255,255,255,${(1 - u) * .65})`; g.beginPath(); g.arc(bx - 58 + Math.sin(k * 3) * u * 14 - u * 8, sy - 4 - u * 74, 2 + u * 7, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, sy + 4, 130, 10, 0, 0, 7); g.stroke();
    }
  }
  function drawTsunami() { // a wall of water chasing the rider from behind
    const u = S.tsu; if (!u) return; const fx = SX - u.gap;
    if (fx < -30) { const a = .5 + .5 * Math.sin(S.t * 9); g.fillStyle = `rgba(255,80,70,${.45 + .45 * a})`; g.beginPath(); g.moveTo(8, BASE - 20); g.lineTo(36, BASE - 46); g.lineTo(36, BASE + 6); g.closePath(); g.fill();
      g.fillStyle = `rgba(255,80,70,${.15 + .2 * a})`; g.fillRect(0, 0, 14, H); }
    if (fx < -520) return;
    const y0 = surf(S.dist + clamp(fx, 0, W)), top = 330 + Math.sin(S.t * 3) * 8, x0 = fx - 560;
    const wg = g.createLinearGradient(x0, 0, fx + 40, 0); wg.addColorStop(0, '#031c30'); wg.addColorStop(.6, '#0d5d8a'); wg.addColorStop(.92, '#5fc3ec'); wg.addColorStop(1, '#eafaff');
    g.fillStyle = wg; g.beginPath(); g.moveTo(x0, H + 20); g.lineTo(x0, y0 - top * .8); g.bezierCurveTo(fx - 380, y0 - top * 1.08, fx - 120, y0 - top * 1.12, fx + 70, y0 - top * .7);
    g.bezierCurveTo(fx + 104, y0 - top * .52, fx + 66, y0 - top * .34, fx + 8, y0 - top * .1); g.lineTo(fx + 2, y0 + 6);
    for (let x = fx; x > x0 - 40; x -= 40) g.lineTo(x, surf(S.dist + clamp(x, 0, W)) + 14); // base follows the water line
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let x = fx + 10; x > Math.max(-40, fx - 420); x -= 14) { const sy2 = surf(S.dist + clamp(x, 0, W)); g.beginPath(); g.arc(x, sy2 + 8 + Math.sin(S.t * 5 + x) * 2, 4 + 5 * Math.abs(Math.sin(x * .3 + S.t * 3)), 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - 230, y0 - top * 1.0); g.bezierCurveTo(fx - 130, y0 - top * 1.04, fx - 20, y0 - top * .95, fx + 8, y0 - top * .66); g.stroke();
    g.strokeStyle = 'rgba(150,220,255,.28)'; g.lineWidth = 3; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(fx - 60 - k * 70, y0 - top * (.3 + k * .06)); g.quadraticCurveTo(fx - 30 - k * 70, y0 - top * (.2 + k * .04), fx - 8 - k * 40, y0 - 10); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 26; k++) { const q = (S.t * .9 + k * .137) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.arc(fx - 40 + k * 3 + q * 90, y0 - top * .66 + q * q * 130 - (k % 5) * 6, 2 + (k % 3) * 1.4, 0, 7); g.fill(); } g.globalAlpha = 1;
    { const k = clamp((560 - u.gap) / 560, 0, 1), sh = g.createLinearGradient(fx - 260, 0, fx + 480, 0); sh.addColorStop(0, `rgba(0,20,45,${.5 * k})`); sh.addColorStop(.35, `rgba(0,20,45,${.5 * k})`); sh.addColorStop(1, 'rgba(0,20,45,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H); } // the wall's shadow: soft, covers the sky behind it too
    if (u.gap < 320) { g.fillStyle = `rgba(0,25,50,${clamp((320 - u.gap) / 320, 0, 1) * .4})`; g.fillRect(0, 0, W, H); }
  }
  function riderProps() {
    const p = S.p, dv = p.depth / 46;
    return {
      x: SX, y: S.y - 4 + p.depth, rot: S.rot + dv * .95, pose: S.pose, skin: data.skin(save.d.skin), board: data.board(save.d.board),
      flip: p.flip, spin: p.spinA, squash: S.squash, t: S.t, speed: S.speed, alpha: p.invuln > 0 && S.boost <= 0 && ((S.t * 14) | 0) % 2 ? .45 : 1,
      scale: S.mode === 'menu' ? (portrait ? 1.9 : 1.5) : 1,
    };
  }
  function drawRider() {
    if (S.mode === 'dying' || (S.mode === 'over' && S.wipe)) {
      const w = S.wipe, fl = S.t * 20;
      const pose = { ...char.POSES.wipe, lx: 22 + Math.sin(fl) * 8, ly: -20 + Math.cos(fl) * 12, rx: -22 + Math.sin(fl + 2) * 8, ry: -20 + Math.cos(fl + 2) * 12, crouch: .3 + Math.sin(fl * .7) * .25 };
      char.draw(g, { x: w.x, y: w.y, rot: w.rot, pose, skin: data.skin(save.d.skin), board: data.board(save.d.board), flip: w.rot * 1.5, t: S.t, speed: 200 });
      return;
    }
    char.draw(g, riderProps());
    if (S.boost > 0 && S.mode === 'play') { g.strokeStyle = `rgba(255,210,63,${.35 + .2 * Math.sin(S.t * 12)})`; g.lineWidth = 4; g.beginPath(); g.arc(SX, S.y - 34, 50, 0, 7); g.stroke(); }
  }
  function pill(x, y, w, h) {
    g.fillStyle = '#0b2a4ab0'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    g.strokeStyle = '#ffffff40'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#ffffff14'; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h / 2 - 3, h / 4); g.fill();
  }
  function coinIcon(x, y, r) {
    const gr = g.createLinearGradient(0, y - r, 0, y + r); gr.addColorStop(0, '#fff0a0'); gr.addColorStop(.5, '#ffd23f'); gr.addColorStop(1, '#f0a000');
    g.fillStyle = gr; g.strokeStyle = '#a06a00'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#d9960a'; g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.stroke();
  }
  function drawHUD() {
    g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
    // score + distance + coins (top-left glass card)
    g.save(); g.translate(0, safeTop);
    const dx = portrait ? -78 : 0;
    pill(14, 14, 214, 66);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.strokeStyle = '#0a3a5a'; g.lineWidth = 5;
    g.font = '700 38px Fredoka,system-ui'; const sc = String(score()); g.strokeText(sc, 30, 56); g.fillText(sc, 30, 56);
    g.font = '600 15px Fredoka,system-ui'; g.lineWidth = 3;
    const dm = `${Math.floor(S.dist / 10)} m`; g.strokeText(dm, 32, 73); g.fillText(dm, 32, 73);
    coinIcon(112, 68, 7.5); g.strokeText(String(S.coins), 126, 73); g.fillText(String(S.coins), 126, 73);
    if (S.combo > 1) {
      const t = `COMBO ×${(1 + Math.min(S.combo, 20) * .1).toFixed(1)}`; pill(W - 268 + dx, 22, 190, 52);
      g.textAlign = 'center'; g.font = '700 25px Fredoka,system-ui'; g.lineWidth = 5; g.strokeText(t, W - 173 + dx, 51); g.fillStyle = '#ffd23f'; g.fillText(t, W - 173 + dx, 51);
      g.fillStyle = '#0008'; g.beginPath(); g.roundRect(W - 253 + dx, 59, 160, 7, 3.5); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(W - 253 + dx, 59, Math.max(7, 160 * clamp(S.comboT / 3, 0, 1)), 7, 3.5); g.fill();
    }
    g.restore();
    // energy bar with bolt
    const ex = 22, ey = H - 40, ew = 230, eh = 18;
    g.fillStyle = '#0b2a4ab0'; g.beginPath(); g.roundRect(ex - 6, ey - 6, ew + 40, eh + 12, 14); g.fill();
    g.fillStyle = '#04182e'; g.beginPath(); g.roundRect(ex + 30, ey, ew, eh, 9); g.fill();
    const fr = S.boost > 0 ? S.boost / S.boostMax : S.energy / 100;
    if (fr > 0) { const gr = g.createLinearGradient(0, ey, 0, ey + eh); gr.addColorStop(0, S.boost > 0 ? '#fff3a0' : '#8ff0ff'); gr.addColorStop(1, S.boost > 0 ? '#ffa800' : '#1aa3f0'); g.fillStyle = gr; g.beginPath(); g.roundRect(ex + 30, ey, Math.max(eh, ew * fr), eh, 9); g.fill(); }
    g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); g.roundRect(ex + 30, ey, ew, eh, 9); g.stroke();
    g.fillStyle = '#ffd23f'; g.strokeStyle = '#a06a00'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex + 18, ey - 2); g.lineTo(ex + 6, ey + 10); g.lineTo(ex + 13, ey + 10); g.lineTo(ex + 10, ey + 22); g.lineTo(ex + 24, ey + 7); g.lineTo(ex + 16, ey + 7); g.closePath(); g.fill(); g.stroke();
    if (S.boost > 0) { g.textAlign = 'center'; g.fillStyle = '#3a2600'; g.font = '700 13px Fredoka,system-ui'; g.fillText('BOOST', ex + 30 + ew / 2, ey + 14); }
    if (S.banner) { // event / biome title card
      const bn = S.banner, u = bn.t / 2.8, a = u < .12 ? u / .12 : u > .8 ? Math.max(0, (1 - u) / .2) : 1, sc = 1 + (u < .12 ? (1 - u / .12) * .35 : 0);
      g.save(); g.globalAlpha = a; g.translate(W / 2, BASE * .3); g.scale(sc, sc); g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '700 46px Fredoka,system-ui'; g.lineWidth = 9; g.strokeStyle = '#0a2a4a'; g.strokeText(bn.title, 0, 0); g.fillStyle = bn.col; g.fillText(bn.title, 0, 0);
      if (bn.sub) { g.font = '600 20px Fredoka,system-ui'; g.lineWidth = 5; g.strokeText(bn.sub, 0, 32); g.fillStyle = '#fff'; g.fillText(bn.sub, 0, 32); }
      g.restore();
    }
    if (S.hint > 0 && S.mode === 'play' && !S.banner) {
      const n = S.obs.find(o => o.wx - S.dist > 0); const dv = n && (n.type === 'gull' || n.type === 'strike'), what = n && n.type === 'strike' ? (n.kind === 'bomb' ? 'the lava bomb' : 'the lightning') : 'the gull';
      const h = !n ? '' : portrait ? (dv ? 'SWIPE DOWN to dive' : 'TAP to jump · hold = higher') : dv ? `SWIPE DOWN / ↓  —  dive under ${what}` : 'TAP / SPACE  —  jump (hold for height)';
      g.textAlign = 'center'; g.font = '600 22px Fredoka,system-ui'; g.fillStyle = '#fff'; g.strokeStyle = '#0a3a5a'; g.lineWidth = 5; g.strokeText(h, W / 2, BASE * .5); g.fillText(h, W / 2, BASE * .5);
    }
    for (const q of S.pops) { g.globalAlpha = 1 - (q.t / 1.1) ** 2; g.textAlign = 'center'; g.font = '700 24px Fredoka,system-ui'; g.lineWidth = 5; g.strokeStyle = '#0a3a5a'; const y = q.y - q.t * 44; g.strokeText(q.txt, q.x, y); g.fillStyle = q.col; g.fillText(q.txt, q.x, y); g.globalAlpha = 1; }
  }
  function render() {
    resetCtx(); g.setTransform(scale, 0, 0, scale, 0, 0);
    PL = palette();
    g.save();
    if (S.shake > 0) g.translate((Math.random() - .5) * 9 * (S.shake / .35), (Math.random() - .5) * 9 * (S.shake / .35));
    if (S.zoom > 1.001) { g.translate(SX, BASE); g.scale(S.zoom, S.zoom); g.translate(-SX, -BASE); }
    drawBG(); drawBackWater(); drawCoins(); drawObs();
    const diving = S.p.depth > 10 && S.mode === 'play';
    if (diving) drawRider();
    drawFrontWater(); drawObsUnder(); drawWhales();
    if (!diving) drawReflection();
    if (!diving) drawRider();
    if (S.boost > 0 && S.mode === 'play') { // boost bloom
      g.globalCompositeOperation = 'lighter'; const bg = g.createRadialGradient(SX, S.y - 30, 10, SX, S.y - 30, 200); bg.addColorStop(0, `rgba(255,200,60,${.22 + .08 * Math.sin(S.t * 14)})`); bg.addColorStop(1, 'rgba(255,160,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    }
    for (const q of S.parts) { g.globalAlpha = clamp(1 - q.t / q.life, 0, 1); g.fillStyle = q.col; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    drawTsunami();
    if (S.speed > 520 || S.boost > 0) { g.strokeStyle = `rgba(255,255,255,${S.boost > 0 ? .4 : .18})`; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 40 + ((i * 97 + S.t * 40) % 300), x = ((i * 211 - S.dist * 1.6) % (W + 200) + W + 200) % (W + 200) - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70, y); g.stroke(); } }
    g.restore();
    drawWeather();
    const vg = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#0006'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (S.mode === 'play' || S.mode === 'paused') drawHUD();
  }

  let errCount = 0;
  function report(where, e) { if (errCount++ < 5) console.error(`[WaveRider] ${where} error`, e); }
  function resetCtx() { // wipe leaked state (composite mode, alpha, clip, unbalanced save/restore) so one exception cannot make everything glow
    if (g.reset) g.reset(); else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.filter = 'none'; g.setLineDash([]); }
  }
  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .033); last = now; // first rAF timestamp can precede `last`
    // update and render fail independently: a bug in one must not freeze the picture or leave the canvas in a broken state
    try { update(dt); } catch (e) { report('update', e); }
    try { render(); } catch (e) { report('render', e); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  WR.game = {
    start, pause, resume, revive, toMenu, press, release, dive,
    get S() { return S; },
    set onOver(f) { onOver = f; }, set onMode(f) { onMode = f; },
    surf,
    tick(dt = 1 / 60) { update(dt); }, // update only, no render (fast bot runs)
    step(sec, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) update(dt); render(); }, // deterministic stepping for tests
  };
})();
