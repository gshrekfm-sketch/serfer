window.WR = window.WR || {};
(WR.ver = WR.ver || {}).save = '0.7.1';
(() => {
  const KEY = 'waverider_save_v2';
  const def = () => ({
    coins: 0, shells: 5, best: 0, bestM: 0,
    boards: ['classic'], board: 'classic', skins: ['kai'], skin: 'kai',
    skills: { acrobat: 0, survivor: 0, collector: 0, treasure: 0, energizer: 0, booster: 0, grip: 0, jump: 0, headstart: 0 },
    sfx: true, music: true, name: 'Rider',
    stats: { runs: 0, dist: 0, tricks: 0, coins: 0, dives: 0, jumps: 0 },
    quests: { day: '', list: [] }, streak: { last: '', n: 0 }, gift: 0,
    tutorial: false, ghost: null,
  });
  let data = def();
  function load() {
    try {
      const s = localStorage.getItem(KEY);
      if (s) { const o = JSON.parse(s); const d = def(); data = Object.assign(d, o); data.stats = Object.assign(d.stats, o.stats); data.skills = Object.assign(d.skills, o.skills); }
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  load();
  WR.save = { get d() { return data; }, save, reset() { data = def(); save(); } };
})();
