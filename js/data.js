window.WR = window.WR || {};
(() => {
  // cur: 'c' = coins, 's' = shells
  const BOARDS = [
    { id: 'classic', name: 'Classic', c1: '#ff4d6d', c2: '#ffffff', pat: 'stripe', price: 0, cur: 'c', perk: 'No perk — pure skill' },
    { id: 'neon', name: 'Neon Glider', c1: '#19d3ff', c2: '#7a2bff', pat: 'stripe', trail: '#19d3ff', price: 600, cur: 'c', perk: 'Glow trail · +10% energy', energy: 1.1 },
    { id: 'sunset', name: 'Sunset Fade', c1: '#ff9a3c', c2: '#ff3c7a', pat: 'wave', price: 900, cur: 'c', perk: '+10% coins', coin: 1.1 },
    { id: 'shark', name: 'Shark Bite', c1: '#6c7f96', c2: '#ffffff', pat: 'teeth', price: 1500, cur: 'c', perk: '+15% trick points', trick: 1.15 },
    { id: 'flame', name: 'Inferno', c1: '#ff5a1f', c2: '#ffd23f', pat: 'flame', trail: '#ff8a1f', price: 40, cur: 's', perk: 'Fire trail · +12% coins', coin: 1.12 },
    { id: 'gold', name: 'Golden King', c1: '#ffd23f', c2: '#fff3a0', pat: 'dots', trail: '#ffd23f', price: 80, cur: 's', perk: '+25% coins', coin: 1.25 },
    { id: 'void', name: 'Void Walker', c1: '#1b1140', c2: '#a24bff', pat: 'dots', trail: '#a24bff', price: 120, cur: 's', perk: '+20% tricks · wider magnet', trick: 1.2, magnet: 14 },
  ];
  const SKINS = [
    { id: 'kai', name: 'Kai', skin: '#f0b088', shirt: '#ff8a1f', shorts: '#1d3f8a', stripe: '#ffffff', hair: '#1a1a26', band: '#ff3355', price: 0, cur: 'c' },
    { id: 'coral', name: 'Coral', skin: '#c98a62', shirt: '#ff5c8a', shorts: '#2b2b5c', stripe: '#ffd23f', hair: '#3a1a10', band: '#19d3ff', price: 400, cur: 'c' },
    { id: 'lime', name: 'Lime Splash', skin: '#f5c9a0', shirt: '#7be04a', shorts: '#0f5a5a', stripe: '#ffffff', hair: '#e8b030', band: '#ff8a1f', price: 700, cur: 'c' },
    { id: 'ninja', name: 'Night Ninja', skin: '#e0a37a', shirt: '#2a2f3d', shorts: '#14161f', stripe: '#ff3355', hair: '#0a0a10', band: '#ff3355', price: 30, cur: 's' },
    { id: 'royal', name: 'Royal Wave', skin: '#8a5a3a', shirt: '#ffd23f', shorts: '#6a1fb0', stripe: '#ffffff', hair: '#141414', band: '#6a1fb0', price: 60, cur: 's' },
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
  const SKILLS = [
    { id: 'acrobat', name: 'Acrobat', ico: '🤸', desc: '+10% trick points per level', max: 5 },
    { id: 'survivor', name: 'Survivor', ico: '🛟', desc: '+2% chance to survive a crash per level', max: 5 },
    { id: 'collector', name: 'Collector', ico: '🧲', desc: '+7 coin magnet radius per level', max: 5 },
  ];
  const STREAK = [
    { c: 50 }, { c: 100 }, { s: 3 }, { c: 200 }, { c: 300 }, { s: 6 }, { s: 15 },
  ];
  const RAR = { classic: 'common', neon: 'rare', sunset: 'rare', shark: 'epic', flame: 'epic', gold: 'legendary', void: 'legendary', kai: 'common', coral: 'rare', lime: 'rare', ninja: 'epic', royal: 'legendary' };
  BOARDS.concat(SKINS).forEach(x => { x.rar = RAR[x.id]; });
  WR.data = {
    BOARDS, SKINS, QUESTS, SKILLS, STREAK,
    board: id => BOARDS.find(b => b.id === id) || BOARDS[0],
    skin: id => SKINS.find(s => s.id === id) || SKINS[0],
    skillCost: lvl => Math.round(120 * Math.pow(1.85, lvl)),
  };
})();
