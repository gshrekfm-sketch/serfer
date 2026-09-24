window.WR = window.WR || {};
(WR.ver = WR.ver || {}).data = '0.7.1';
(() => {
  // cur: 'c' = coins, 's' = shells. Perk keys read by game.js: coin, trick, energy, magnet, survive, boost (extra boost seconds)
  const BOARDS = [
    { id: 'classic', name: 'Classic', c1: '#ff4d6d', c2: '#ffffff', pat: 'stripe', price: 0, cur: 'c', perk: 'No perk — pure skill' },
    { id: 'reef', name: 'Coral Reef', c1: '#ff7a7a', c2: '#ffe0c2', pat: 'scales', price: 1200, cur: 'c', perk: '+5% coins', coin: 1.05 },
    { id: 'breeze', name: 'Ocean Breeze', c1: '#3fd0c9', c2: '#e6fffb', pat: 'wave', price: 2000, cur: 'c', perk: '+5% trick points', trick: 1.05 },
    { id: 'neon', name: 'Neon Glider', c1: '#19d3ff', c2: '#7a2bff', pat: 'zigzag', trail: '#19d3ff', price: 3500, cur: 'c', perk: 'Glow trail · +10% energy', energy: 1.1 },
    { id: 'sunset', name: 'Sunset Fade', c1: '#ff9a3c', c2: '#ff3c7a', pat: 'fade', price: 5000, cur: 'c', perk: '+10% coins', coin: 1.1 },
    { id: 'tiger', name: 'Tiger Stripe', c1: '#ffb020', c2: '#3a1a00', pat: 'tiger', price: 7500, cur: 'c', perk: '+10% trick points', trick: 1.1 },
    { id: 'aqua', name: 'Aqua Pulse', c1: '#1a8cff', c2: '#b8f0ff', pat: 'checker', trail: '#7fdcff', price: 10000, cur: 'c', perk: '+15% energy · +10 magnet', energy: 1.15, magnet: 10 },
    { id: 'shark', name: 'Shark Bite', c1: '#6c7f96', c2: '#ffffff', pat: 'teeth', price: 15000, cur: 'c', perk: '+15% trick points · +2% survive', trick: 1.15, survive: .02 },
    { id: 'toxic', name: 'Toxic Slime', c1: '#6bff3a', c2: '#1a3a00', pat: 'dots', trail: '#8dff5a', price: 22000, cur: 'c', perk: '+15 magnet · +10% coins', magnet: 15, coin: 1.1 },
    { id: 'flame', name: 'Inferno', c1: '#ff5a1f', c2: '#ffd23f', pat: 'flame', trail: '#ff8a1f', price: 90, cur: 's', perk: 'Fire trail · +12% coins', coin: 1.12 },
    { id: 'frost', name: 'Frost Bite', c1: '#a8e8ff', c2: '#ffffff', pat: 'stars', trail: '#d6f5ff', price: 110, cur: 's', perk: 'Ice trail · +20% energy', energy: 1.2 },
    { id: 'thunder', name: 'Thunder', c1: '#3a2a8a', c2: '#ffe23a', pat: 'bolt', trail: '#ffe23a', price: 130, cur: 's', perk: '+1s boost · +10% tricks', boost: 1, trick: 1.1 },
    { id: 'gold', name: 'Golden King', c1: '#ffd23f', c2: '#fff3a0', pat: 'dots', trail: '#ffd23f', price: 250, cur: 's', perk: '+25% coins', coin: 1.25 },
    { id: 'void', name: 'Void Walker', c1: '#1b1140', c2: '#a24bff', pat: 'stars', trail: '#a24bff', price: 300, cur: 's', perk: '+20% tricks · +14 magnet', trick: 1.2, magnet: 14 },
    { id: 'galaxy', name: 'Galaxy', c1: '#2a1a6a', c2: '#ff7ad9', pat: 'stars', trail: '#ff7ad9', price: 400, cur: 's', perk: '+15% coins · +15% energy · +10% tricks', coin: 1.15, energy: 1.15, trick: 1.1 },
    { id: 'dragon', name: 'Rainbow Dragon', c1: '#ff4d6d', c2: '#19d3ff', pat: 'scales', trail: '#ffd23f', price: 600, cur: 's', perk: '+3% survive · +2s boost · +20% coins', survive: .03, boost: 2, coin: 1.2 },
  ];
  const SKINS = [
    { id: 'kai', name: 'Kai', skin: '#f0b088', shirt: '#ff8a1f', shorts: '#1d3f8a', stripe: '#ffffff', hair: '#1a1a26', band: '#ff3355', price: 0, cur: 'c' },
    { id: 'coral', name: 'Coral', skin: '#c98a62', shirt: '#ff5c8a', shorts: '#2b2b5c', stripe: '#ffd23f', hair: '#3a1a10', band: '#19d3ff', price: 1500, cur: 'c' },
    { id: 'lime', name: 'Lime Splash', skin: '#f5c9a0', shirt: '#7be04a', shorts: '#0f5a5a', stripe: '#ffffff', hair: '#e8b030', band: '#ff8a1f', price: 3000, cur: 'c' },
    { id: 'sunset', name: 'Golden Hour', skin: '#e3a06e', shirt: '#ff9a3c', shorts: '#7a1f4a', stripe: '#ffe08a', hair: '#5a2a10', band: '#ffffff', price: 6000, cur: 'c' },
    { id: 'ninja', name: 'Night Ninja', skin: '#e0a37a', shirt: '#2a2f3d', shorts: '#14161f', stripe: '#ff3355', hair: '#0a0a10', band: '#ff3355', price: 80, cur: 's' },
    { id: 'cyber', name: 'Cyber Rider', skin: '#d9a07a', shirt: '#1a2a4a', shorts: '#0a1020', stripe: '#19f0ff', hair: '#19f0ff', band: '#ff2bd6', price: 120, cur: 's' },
    { id: 'royal', name: 'Royal Wave', skin: '#8a5a3a', shirt: '#ffd23f', shorts: '#6a1fb0', stripe: '#ffffff', hair: '#141414', band: '#6a1fb0', price: 160, cur: 's' },
    { id: 'frostbite', name: 'Arctic Legend', skin: '#f2d2c0', shirt: '#dff4ff', shorts: '#2a5a9a', stripe: '#19d3ff', hair: '#c8e8ff', band: '#2a5a9a', price: 250, cur: 's' },
  ];
  // stat: key in save.stats; goal counted from the day the quest was issued
  const QUESTS = [
    { id: 'coins', stat: 'coins', goal: 150, txt: 'Collect 150 coins', rew: { c: 150 } },
    { id: 'coins2', stat: 'coins', goal: 400, txt: 'Collect 400 coins', rew: { s: 3 } },
    { id: 'tricks', stat: 'tricks', goal: 10, txt: 'Land 10 tricks', rew: { c: 200 } },
    { id: 'tricks2', stat: 'tricks', goal: 25, txt: 'Land 25 tricks', rew: { s: 4 } },
    { id: 'dist', stat: 'dist', goal: 1500, txt: 'Ride 1,500 m in total', rew: { c: 200 } },
    { id: 'dist2', stat: 'dist', goal: 4000, txt: 'Ride 4,000 m in total', rew: { s: 5 } },
    { id: 'dives', stat: 'dives', goal: 12, txt: 'Dive under 12 times', rew: { c: 150 } },
    { id: 'jumps', stat: 'jumps', goal: 40, txt: 'Jump 40 times', rew: { c: 120 } },
    { id: 'runs', stat: 'runs', goal: 5, txt: 'Play 5 runs', rew: { s: 2 } },
  ];
  // base = price of level 1, grow = cost multiplier per level, fx(lvl) = human-readable effect at that level
  const SKILLS = [
    { id: 'acrobat', name: 'Acrobat', icon: 'flip', col: 'blue', desc: 'More points from every trick', max: 8, base: 300, grow: 1.6, fx: l => `+${l * 10}% trick points` },
    { id: 'collector', name: 'Collector', icon: 'magnet', col: 'gold', desc: 'Bigger coin magnet', max: 8, base: 250, grow: 1.6, fx: l => `+${l * 7} magnet radius` },
    { id: 'treasure', name: 'Treasure Hunter', icon: 'coin', col: 'gold', desc: 'Every run pays more coins', max: 10, base: 600, grow: 1.5, fx: l => `+${l * 5}% coins` },
    { id: 'energizer', name: 'Energizer', icon: 'bolt', col: 'blue', desc: 'Fill the energy bar faster', max: 8, base: 350, grow: 1.6, fx: l => `+${l * 8}% energy gain` },
    { id: 'booster', name: 'Booster', icon: 'fire', col: 'red', desc: 'Boost lasts longer', max: 6, base: 450, grow: 1.75, fx: l => `+${(l * .5).toFixed(1)}s boost` },
    { id: 'survivor', name: 'Survivor', icon: 'buoy', col: 'red', desc: 'A chance to shrug off a crash', max: 5, base: 900, grow: 1.9, fx: l => `${l * 2}% survive chance` },
    { id: 'grip', name: 'Grip', icon: 'star', col: 'purple', desc: 'Forgiving landings, smaller stumble penalty', max: 5, base: 300, grow: 1.7, fx: l => `landing tolerance +${l * 20}%` },
    { id: 'jump', name: 'Spring Legs', icon: 'wave', col: 'green', desc: 'Jump higher', max: 5, base: 400, grow: 1.7, fx: l => `+${l * 3}% jump height` },
    { id: 'headstart', name: 'Head Start', icon: 'ruler', col: 'blue', desc: 'Begin every run with energy already charged', max: 5, base: 350, grow: 1.8, fx: l => `start with ${l * 10}% energy` },
  ];
  const STREAK = [
    { c: 50 }, { c: 100 }, { s: 2 }, { c: 200 }, { c: 300 }, { s: 4 }, { s: 10 },
  ];
  const RAR = { classic: 'common', reef: 'common', breeze: 'common', neon: 'rare', sunset: 'rare', tiger: 'rare', aqua: 'rare', shark: 'epic', toxic: 'epic', flame: 'epic', frost: 'epic', thunder: 'epic', gold: 'legendary', void: 'legendary', galaxy: 'legendary', dragon: 'legendary',
    kai: 'common', coral: 'rare', lime: 'rare', ninja: 'epic', cyber: 'epic', royal: 'legendary', frostbite: 'legendary' };
  RAR.sunset = 'rare';
  BOARDS.concat(SKINS).forEach(x => { x.rar = RAR[x.id] || 'common'; });
  SKINS.find(s => s.id === 'sunset').rar = 'rare';
  WR.data = {
    BOARDS, SKINS, QUESTS, SKILLS, STREAK,
    board: id => BOARDS.find(b => b.id === id) || BOARDS[0],
    skin: id => SKINS.find(s => s.id === id) || SKINS[0],
    skillCost: (s, lvl) => Math.round(s.base * Math.pow(s.grow, lvl) / 10) * 10,
  };
})();
