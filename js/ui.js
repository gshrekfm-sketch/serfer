(WR.ver = WR.ver || {}).ui = '0.7.1';
(() => {
  const { save, data, audio, char, game, ic } = WR;
  const $ = id => document.getElementById(id);
  const root = $('ui'), top = $('topbar'), pb = $('pausebtn'), toastEl = $('toast');
  const D = () => save.d, today = () => new Date().toISOString().slice(0, 10);
  const fmt = n => n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n);
  const cur$ = k => ic(k === 'c' ? 'coin' : 'shell');
  let cur = '', tab = 'boards', toastT = 0, lastOver = null, x2Used = false;
  pb.innerHTML = ic('pause');

  function toast(html) { toastEl.innerHTML = html; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1900); }
  const chipsHTML = () => `<div class="chip">${ic('coin')}<span>${fmt(D().coins)}</span></div><div class="chip">${ic('shell')}<span>${D().shells}</span></div>`;
  const rewardText = r => Object.entries(r).map(([k, v]) => `${v}${cur$(k)}`).join(' ');
  function give(r) { for (const k in r) { if (k === 'c') D().coins += r[k]; else D().shells += r[k]; } save.save(); top.innerHTML = chipsHTML(); }

  // simulated rewarded ad — swap for a real SDK (AppLovin MAX / portal SDK) later
  function showAd(cb) {
    const el = document.createElement('div'); el.className = 'adbox'; let n = 3;
    el.innerHTML = `${ic('ad')}<b>Rewarded ad</b><span id="adn">Reward in ${n}…</span><small style="opacity:.55;font-size:.6em">(simulation)</small>`;
    $('box').appendChild(el);
    const iv = setInterval(() => { n--; if (n <= 0) { clearInterval(iv); el.remove(); cb(); } else el.querySelector('#adn').textContent = `Reward in ${n}…`; }, 1000);
  }

  // ---------- quests / streak / gift ----------
  function ensureQuests() {
    const d = D(); if (d.quests.day === today()) return;
    const pool = data.QUESTS.slice(), list = [], used = new Set();
    while (list.length < 3 && pool.length) { const q = pool.splice(Math.random() * pool.length | 0, 1)[0]; if (used.has(q.stat)) continue; used.add(q.stat); list.push({ id: q.id, base: d.stats[q.stat] || 0, claimed: false }); }
    d.quests = { day: today(), list }; save.save();
  }
  const qProg = q => { const def = data.QUESTS.find(x => x.id === q.id); return { def, v: Math.max(0, Math.min(def.goal, (D().stats[def.stat] || 0) - q.base)) }; };
  const claimable = () => D().quests.list.filter(q => !q.claimed && qProg(q).v >= qProg(q).def.goal).length;
  const giftLeft = () => Math.max(0, D().gift - Date.now());
  const giftLabel = () => { const gl = giftLeft(), m = Math.ceil(gl / 6e4); return gl ? `Next gift in ${Math.floor(m / 60)}h ${m % 60}m` : `${ic('gift')} Free gift · 2${ic('shell')}`; };

  // ---------- screens ----------
  const hdr = (title, icon, extra = '') => `<div class="ph"><button class="sec sm icon" data-a="home">${ic('chevron')}</button><h2>${ic(icon)}${title}</h2>${extra}<div class="chips">${chipsHTML()}</div></div>`;
  const st = (icon, val, label) => `<div class="st">${ic(icon)}<b>${val}</b><small>${label}</small></div>`;
  const QUEST_ART = { coins: ['coin', 'gold'], tricks: ['tricks', 'purple'], dist: ['wave', 'blue'], dives: ['wave', 'green'], jumps: ['bolt', 'gold'], runs: ['play', 'red'] };

  const S = {
    home() {
      ensureQuests(); const d = D(), c = claimable(), gl = giftLeft();
      return `<div class="home">
        <div class="logo"><b>WAVE</b><span>RIDER</span></div>
        <div class="best">${ic('trophy')}${d.best ? `Best ${d.best} · ${d.bestM} m` : 'Ride the wave. Beat the sharks.'}</div>
        <div class="side">
          <button class="big" data-a="play">${ic('play')}PLAY</button>
          <div class="tiles">
            <button class="tile dark" data-a="shop"><span class="tic">${ic('board')}</span>Shop</button>
            <button class="tile dark" data-a="up"><span class="tic">${ic('bolt')}</span>Upgrades</button>
            <button class="tile dark" data-a="quests">${c ? `<span class="badge">${c}</span>` : ''}<span class="tic">${ic('quest')}</span>Quests</button>
            <button class="tile dark" data-a="settings"><span class="tic" style="color:#fff">${ic('gear')}</span>Settings</button>
          </div>
          <button class="green sm" data-a="gift" ${gl ? 'disabled' : ''}>${giftLabel()}</button>
        </div></div>`;
    },
    shop() {
      const d = D(), boards = tab === 'boards', items = boards ? data.BOARDS : data.SKINS, own = boards ? d.boards : d.skins, sel = boards ? d.board : d.skin;
      const cards = items.map(it => {
        const has = own.includes(it.id), eq = sel === it.id;
        const btn = eq ? `<button class="sm dark" disabled>Equipped</button>` : has ? `<button class="sm green" data-a="equip" data-id="${it.id}">Equip</button>`
          : `<button class="sm" data-a="buy" data-id="${it.id}">${it.price}${cur$(it.cur)}</button>`;
        const perks = boards ? it.perk.split(' · ').map(p => `<span class="pk">${p}</span>`).join('') : '<span class="pk">Outfit</span>';
        return `<div class="card r-${it.rar} ${eq ? 'sel' : ''}"><canvas width="360" height="240" data-prev="${it.id}"></canvas><span class="tag">${it.rar}</span>${has ? `<span class="own">${ic('check')}</span>` : ''}
          <div class="cb"><div class="n">${it.name}</div><div class="perks">${perks}</div>${btn}</div></div>`;
      }).join('');
      const tabs = `<div class="tabs"><button class="${boards ? 'on' : ''}" data-a="tab" data-id="boards">Boards</button><button class="${boards ? '' : 'on'}" data-a="tab" data-id="skins">Outfits</button></div>`;
      return `<div class="panel">${hdr('Shop', 'board', tabs)}<div class="body"><div class="grid">${cards}</div></div></div>`;
    },
    up() {
      const d = D();
      const rows = data.SKILLS.map(s => {
        const lvl = d.skills[s.id] || 0, maxed = lvl >= s.max, cost = data.skillCost(s, lvl);
        const now = lvl ? s.fx(lvl) : 'not upgraded', next = maxed ? '' : ` <span style="color:#8ff0ff">→ ${s.fx(lvl + 1)}</span>`;
        return `<div class="row"><div class="medal m-${s.col}">${ic(s.icon)}</div><div class="info"><div class="t">${s.name}<span class="lvl">Lv ${lvl}/${s.max}</span></div><div class="d">${s.desc}</div><div class="d" style="opacity:1">${now}${next}</div>
          <div class="pips">${Array.from({ length: s.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="${d.coins >= cost || maxed ? '' : 'dark'}" data-a="skill" data-id="${s.id}" ${maxed ? 'disabled' : ''}>${maxed ? 'MAX' : `${cost}${ic('coin')}`}</button></div>`;
      }).join('');
      return `<div class="panel">${hdr('Upgrades', 'bolt')}<div class="body"><div class="list">${rows}</div></div></div>`;
    },
    quests() {
      ensureQuests();
      const rows = D().quests.list.map((q, i) => {
        const { def, v } = qProg(q), done = v >= def.goal, [icon, col] = QUEST_ART[def.stat];
        return `<div class="row"><div class="medal m-${col}">${ic(icon)}</div><div class="info"><div class="t">${def.txt}</div><div class="d">Reward <span class="rew">${rewardText(def.rew)}</span></div>
          <div class="bar ${done ? 'done' : ''}"><i style="width:${v / def.goal * 100}%"></i><em>${v} / ${def.goal}</em></div></div>
          <button class="${done && !q.claimed ? 'green' : 'dark'}" data-a="claim" data-id="${i}" ${(!done || q.claimed) ? 'disabled' : ''}>${q.claimed ? ic('check') + 'Done' : 'Claim'}</button></div>`;
      }).join('');
      return `<div class="panel">${hdr('Daily Quests', 'quest')}<div class="body"><div class="list">${rows}<div style="opacity:.55;text-align:center;font-size:.9em">New quests every day</div></div></div></div>`;
    },
    settings() {
      const d = D(), s = d.stats;
      const tg = (k, label, icon, col) => `<div class="row"><div class="medal m-${col}">${ic(icon)}</div><div class="info t">${label}</div><div class="toggle ${d[k] ? 'on' : ''}" data-a="toggle" data-id="${k}"></div></div>`;
      return `<div class="panel">${hdr('Settings', 'gear')}<div class="body"><div class="list">
        ${tg('sfx', 'Sound effects', 'sound', 'blue')}${tg('music', 'Music', 'music', 'purple')}
        <div class="row"><div class="medal m-gold">${ic('trophy')}</div><div class="info"><div class="t">Career</div><div class="d">${s.runs} runs · ${s.dist} m ridden · ${s.tricks} tricks · ${s.coins} coins collected</div></div></div>
        <div class="row"><div class="medal m-green">${ic('controls')}</div><div class="info"><div class="t">Controls</div><div class="d">Tap / Space: jump (hold = higher) · Swipe ↓ / ↓: dive · In air: tap = kickflip, hold = grab, ← → / swipe = spin · Esc: pause</div></div></div>
        <div class="row"><div class="medal m-red">${ic('reset')}</div><div class="info"><div class="t">Reset progress</div><div class="d">Deletes coins, unlocks and records.</div></div><button class="red sm" data-a="reset">Reset</button></div>
      </div></div></div>`;
    },
    over(r) {
      x2Used = false;
      return `<div class="over"><div class="ocard"><h1 class="${r.isBest ? 'rec' : ''}">${ic(r.isBest ? 'trophy' : 'wave')}${r.isBest ? 'NEW RECORD!' : 'WIPEOUT'}</h1>
        <div class="score">${r.score}</div><div class="sub">${r.isBest ? 'Personal best' : `Best ${r.best}`}</div>
        <div class="stats">${st('ruler', r.m + ' m', 'Distance')}${st('coin', '+' + r.earn, 'Coins')}${st('tricks', r.tricks, 'Tricks')}${st('fire', '×' + (1 + Math.min(r.maxCombo, 20) * .1).toFixed(1), 'Combo')}</div>
        <div class="btns"><button class="green" data-a="x2" id="x2">${ic('ad')}Double coins</button>${r.revive ? `<button class="green" data-a="revive">${ic('ad')}Continue</button>` : ''}</div>
        <div class="btns"><button class="big" style="font-size:1.7em" data-a="play">${ic('play')}Play</button><button class="sec icon" data-a="home">${ic('home')}</button><button class="sec icon" data-a="share">${ic('share')}</button></div>
      </div></div>`;
    },
    pause() {
      return `<div class="pause"><div class="pcard"><h1>PAUSED</h1><button class="big" style="font-size:1.8em" data-a="resume">${ic('play')}Resume</button><button class="sec" data-a="play">${ic('restart')}Restart</button><button class="sec" data-a="home">${ic('home')}Home</button></div></div>`;
    },
  };

  function paintPreviews() {
    root.querySelectorAll('canvas[data-prev]').forEach(cv => {
      const id = cv.dataset.prev, d = D(), boards = tab === 'boards', item = (boards ? data.BOARDS : data.SKINS).find(x => x.id === id);
      char.preview(cv, boards ? { item, board: id, skin: d.skin, only: 'board' } : { item, board: d.board, skin: id });
    });
  }
  function show(name, arg) {
    cur = name; root.innerHTML = name ? S[name](arg) : '';
    root.style.pointerEvents = name ? 'auto' : 'none';
    const home = name === 'home'; top.classList.toggle('hidden', !home); if (home) top.innerHTML = chipsHTML();
    pb.classList.toggle('hidden', name !== '');
    paintPreviews();
  }
  function maybeStreak() {
    const d = D(); if (d.streak.last === today()) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const n = d.streak.last === y ? d.streak.n % 7 + 1 : 1, rew = data.STREAK[n - 1];
    const el = document.createElement('div'); el.className = 'modal';
    el.innerHTML = `<div class="mbox"><h3>Daily reward</h3><div class="days">${data.STREAK.map((r, i) => `<div class="day ${i + 1 === n ? 'now' : i + 1 < n ? 'done' : ''}"><small>Day ${i + 1}</small><span class="rw">${rewardText(r)}</span></div>`).join('')}</div>
      <button class="green" id="claimStreak">Claim ${rewardText(rew)}</button></div>`;
    $('box').appendChild(el);
    el.querySelector('#claimStreak').onclick = () => { d.streak = { last: today(), n }; give(rew); audio.sfx.buy(); el.remove(); toast(`+${rewardText(rew)}`); show('home'); };
  }

  // ---------- actions ----------
  const A = {
    play() { audio.init(); audio.sfx.ui(); x2Used = false; show(''); game.start(); },
    home() { audio.sfx.ui(); if (game.S.mode !== 'menu') game.toMenu(); show('home'); },
    shop() { audio.sfx.ui(); tab = 'boards'; show('shop'); },
    up() { audio.sfx.ui(); show('up'); },
    quests() { audio.sfx.ui(); show('quests'); },
    settings() { audio.sfx.ui(); show('settings'); },
    tab(b) { tab = b.dataset.id; audio.sfx.ui(); show('shop'); },
    resume() { game.resume(); },
    revive() { showAd(() => { show(''); game.revive(); }); },
    x2() { if (x2Used || !lastOver) return; showAd(() => { x2Used = true; give({ c: lastOver.earn }); toast(`+${lastOver.earn}${ic('coin')} bonus!`); const b = $('x2'); if (b) { b.disabled = true; b.innerHTML = ic('check') + 'Doubled'; } }); },
    share() {
      const text = `I scored ${lastOver ? lastOver.score : D().best} in Wave Rider! Can you beat me?`;
      const copy = () => { try { navigator.clipboard.writeText(text + ' ' + location.href).then(() => toast('Copied to clipboard'), () => toast('Long-press the address bar to copy the link')); } catch (e) { toast('Copy the page address to share'); } };
      if (navigator.share) navigator.share({ title: 'Wave Rider', text, url: location.href }).catch(copy); else copy();
    },
    gift() { showAd(() => { D().gift = Date.now() + 4 * 36e5; give({ s: 2 }); audio.sfx.buy(); toast(`+2${ic('shell')}`); show('home'); }); },
    buy(b) {
      const d = D(), boards = tab === 'boards', it = (boards ? data.BOARDS : data.SKINS).find(x => x.id === b.dataset.id), have = it.cur === 'c' ? d.coins : d.shells;
      if (have < it.price) return toast(`Need ${it.price - have} more ${cur$(it.cur)}`);
      if (it.cur === 'c') d.coins -= it.price; else d.shells -= it.price;
      (boards ? d.boards : d.skins).push(it.id); if (boards) d.board = it.id; else d.skin = it.id; save.save(); audio.sfx.buy(); toast(`${it.name} unlocked!`); show('shop');
    },
    equip(b) { const d = D(); if (tab === 'boards') d.board = b.dataset.id; else d.skin = b.dataset.id; save.save(); audio.sfx.ui(); show('shop'); },
    skill(b) {
      const d = D(), s = data.SKILLS.find(x => x.id === b.dataset.id), lvl = d.skills[s.id] || 0, cost = data.skillCost(s, lvl);
      if (lvl >= s.max) return; if (d.coins < cost) return toast(`Need ${cost - d.coins} more ${ic('coin')}`);
      d.coins -= cost; d.skills[s.id] = lvl + 1; save.save(); audio.sfx.buy(); show('up');
    },
    claim(b) { const q = D().quests.list[+b.dataset.id], { def, v } = qProg(q); if (q.claimed || v < def.goal) return; q.claimed = true; give(def.rew); audio.sfx.buy(); toast(`+${rewardText(def.rew)}`); show('quests'); },
    toggle(b) { const d = D(), k = b.dataset.id; d[k] = !d[k]; save.save(); audio.init(); audio.refresh(); if (k === 'music' && d.music) audio.music(true); show('settings'); },
    reset(b) { // two-step confirmation inside the page (confirm() is unavailable in embedded viewers)
      if (b.dataset.armed) { save.reset(); toast('Progress reset'); show('settings'); return; }
      b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Reset'; } }, 3000);
    },
  };
  root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; audio.init(); (A[b.dataset.a] || (() => {}))(b); });
  pb.addEventListener('click', () => { audio.sfx.ui(); game.pause(); });

  game.onMode = m => { if (m === 'paused') show('pause'); else if (m === 'play') show(''); else if (m === 'dying') pb.classList.add('hidden'); else if (m === 'menu') show('home'); };
  game.onOver = r => { lastOver = r; audio.music(true); show('over', r); };

  show('home');
  setTimeout(maybeStreak, 400);
  setInterval(() => { if (cur === 'home' && giftLeft() > 0) { const b = root.querySelector('[data-a="gift"]'); if (b) b.innerHTML = giftLabel(); } }, 15000);
})();

// If the browser served a mix of old and new files (aggressive caching), say so instead of behaving strangely.
(() => {
  const v = WR.ver, all = Object.values(v), want = document.documentElement.dataset.build || all[0];
  if (Object.keys(v).length < 7 || all.some(x => x !== want)) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#d92c50;color:#fff;font:600 14px system-ui;padding:10px 14px;text-align:center';
    bar.innerHTML = 'Some game files are out of date. <button style="margin-left:8px;padding:4px 12px;border-radius:8px;border:0;font-weight:700;cursor:pointer" onclick="location.href=location.pathname+\'?r=\'+Date.now()">Reload</button>';
    document.body.appendChild(bar); console.warn('[WaveRider] version mismatch', v);
  }
})();
