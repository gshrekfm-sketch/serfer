window.WR = window.WR || {};
(WR.ver = WR.ver || {}).icons = '0.7.1';
// Vector icon set. Gradients live in one hidden <defs> sprite so every icon can reuse them.
(() => {
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#f0a000"/></linearGradient>
    <linearGradient id="gShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9f0"/><stop offset=".55" stop-color="#ffb3cc"/><stop offset="1" stop-color="#f27aa3"/></linearGradient>
    <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ff0ff"/><stop offset="1" stop-color="#1aa3f0"/></linearGradient>
    <linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9aae"/><stop offset="1" stop-color="#e02a55"/></linearGradient>
    <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6ff9a"/><stop offset="1" stop-color="#2fbf5a"/></linearGradient>
    <linearGradient id="gPurple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6a8ff"/><stop offset="1" stop-color="#7a3bd6"/></linearGradient>
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', defs);
  const S = (b, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
  const st = (c, w = 2) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const I = {
    coin: S(`<circle cx="16" cy="16" r="13" fill="url(#gGold)" ${st('#a06a00')}/><circle cx="16" cy="16" r="8.6" fill="none" ${st('#d9960a', 1.8)}/><path d="M16 10.6l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.9-3.4 1.9.7-3.8-2.8-2.6 3.8-.5z" fill="#d9960a"/><path d="M8.5 11c1.8-3 5.2-4.6 8.6-4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`),
    shell: S(`<path d="M12 27h8l-1.2 3h-5.6z" fill="#f3c9d6" ${st('#a04a6c', 1.6)}/><path d="M16 27.5L4.5 12.5C3.6 7 8 4.5 16 4.5s12.4 2.5 11.5 8z" fill="url(#gShell)" ${st('#a04a6c')}/><path d="M16 27L9 7M16 27l-3.5-22M16 27V5M16 27l3.5-22M16 27l7-20" fill="none" ${st('#e07a9f', 1.5)}/>`),
    pause: S(`<rect x="8" y="6" width="5.5" height="20" rx="2.4" fill="currentColor"/><rect x="18.5" y="6" width="5.5" height="20" rx="2.4" fill="currentColor"/>`),
    play: S(`<path d="M10 6.5l16 9.5-16 9.5z" fill="currentColor" ${st('currentColor', 3)}/>`),
    chevron: S(`<path d="M20 6L10 16l10 10" fill="none" ${st('currentColor', 4.5)}/>`),
    home: S(`<path d="M3.5 16.5L16 5l12.5 11.5h-3.5V27H7V16.5z" fill="currentColor" ${st('currentColor', 1.5)}/><rect x="13" y="19" width="6" height="8" rx="1" fill="#0b2a4a"/>`),
    board: S(`<g transform="rotate(-42 16 16)"><path d="M1.5 16c0-3.2 6-5.6 14.5-5.6S30.5 12.8 30.5 16 24.5 21.6 16 21.6 1.5 19.2 1.5 16z" fill="url(#gRed)" ${st('#7a1230')}/><path d="M4 16h24" ${st('#fff', 2.4)}/></g><path d="M22 27c2-1.5 4-1.5 6 0" fill="none" ${st('#8ff0ff', 2)}/>`),
    bolt: S(`<path d="M19 2.5L6.5 18.5H14l-2 11 13.5-17H18z" fill="url(#gGold)" ${st('#a06a00')}/>`),
    quest: S(`<rect x="6" y="5" width="20" height="24" rx="3.5" fill="#fff6dc" ${st('#8a6a20')}/><rect x="11" y="2.5" width="10" height="6" rx="2" fill="url(#gBlue)" ${st('#0a5a8a', 1.6)}/><path d="M10.5 15.5l3 3 5.5-6M10.5 23h11" fill="none" ${st('#2fbf5a', 2.4)}/>`),
    gear: S(`<circle cx="16" cy="16" r="10.5" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="5.2 3.3"/><circle cx="16" cy="16" r="8.6" fill="currentColor"/><circle cx="16" cy="16" r="3.6" fill="#0b2a4a"/>`),
    trophy: S(`<path d="M9 4h14v9a7 7 0 0 1-14 0z" fill="url(#gGold)" ${st('#a06a00')}/><path d="M9 7H4c0 5 2 8 5.5 8.5M23 7h5c0 5-2 8-5.5 8.5" fill="none" ${st('#d9960a', 2.2)}/><rect x="14" y="19" width="4" height="5" fill="#d9960a"/><rect x="9.5" y="24" width="13" height="4" rx="1.5" fill="url(#gGold)" ${st('#a06a00', 1.6)}/>`),
    magnet: S(`<path d="M6 5h6v11a4 4 0 0 0 8 0V5h6v11a10 10 0 0 1-20 0z" fill="url(#gRed)" ${st('#6a1428')}/><rect x="6" y="5" width="6" height="6" fill="#eef3fa" ${st('#6a1428', 1.6)}/><rect x="20" y="5" width="6" height="6" fill="#eef3fa" ${st('#6a1428', 1.6)}/>`),
    flip: S(`<path d="M26 16a10 10 0 1 1-3.5-7.6" fill="none" ${st('#1aa3f0', 4.5)}/><path d="M28.5 3v9.5H19z" fill="#19d3ff" ${st('#0a5a8a', 1.5)}/><path d="M16 10.6l1.6 3.4 3.7.4-2.7 2.5.7 3.7-3.3-1.9-3.3 1.9.7-3.7-2.7-2.5 3.7-.4z" fill="url(#gGold)"/>`),
    buoy: S(`<circle cx="16" cy="16" r="11" fill="none" stroke="#fff" stroke-width="8"/><circle cx="16" cy="16" r="11" fill="none" stroke="#e02a55" stroke-width="8" stroke-dasharray="17.3 17.3"/><circle cx="16" cy="16" r="15" fill="none" ${st('#10203a', 1.6)}/><circle cx="16" cy="16" r="7" fill="none" ${st('#10203a', 1.6)}/>`),
    lock: S(`<rect x="6" y="14" width="20" height="15" rx="3.5" fill="url(#gGold)" ${st('#a06a00')}/><path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" fill="none" ${st('#a06a00', 3)}/>`),
    check: S(`<path d="M6 17l7 7L26 9" fill="none" ${st('currentColor', 5)}/>`),
    gift: S(`<rect x="4" y="12" width="24" height="16" rx="2.5" fill="url(#gRed)" ${st('#7a1230')}/><rect x="3" y="8.5" width="26" height="6" rx="2" fill="url(#gRed)" ${st('#7a1230')}/><path d="M16 8.5V28" ${st('#ffe36b', 3.6)}/><path d="M16 8.5c-2-5-8-4-6 0M16 8.5c2-5 8-4 6 0" fill="none" ${st('#ffe36b', 2.4)}/>`),
    share: S(`<circle cx="24" cy="6.5" r="4" fill="currentColor"/><circle cx="8" cy="16" r="4" fill="currentColor"/><circle cx="24" cy="25.5" r="4" fill="currentColor"/><path d="M11.5 14.2l9-5.6M11.5 17.8l9 5.6" ${st('currentColor', 2.4)}/>`),
    star: S(`<path d="M16 3l3.9 8.2 9 1.2-6.6 6.2 1.7 8.9L16 22.3 8 27.5l1.7-8.9L3.1 12.4l9-1.2z" fill="url(#gGold)" ${st('#a06a00')}/>`),
    ruler: S(`<path d="M4 20l16-16 8 8-16 16z" fill="url(#gBlue)" ${st('#0a5a8a')}/><path d="M9 17l3 3M13 13l2 2M17 9l3 3" ${st('#fff', 2)}/>`),
    fire: S(`<path d="M16 2.5c1 5 8 8 8 15.5a8 8 0 0 1-16 0c0-3 1.5-5 3.5-6.5.2 2 1 3 2.5 3.5C13 11 14 6 16 2.5z" fill="url(#gRed)" ${st('#7a1230')}/><path d="M16 15c2 2.5 4 3.8 4 6.5a4 4 0 0 1-8 0c0-2 2-3.5 4-6.5z" fill="url(#gGold)"/>`),
    wave: S(`<path d="M2 21c3-4 6-4 9 0s6 4 9 0 6-4 10 0V28H2z" fill="url(#gBlue)" ${st('#0a5a8a')}/><path d="M2 13c3-4 6-4 9 0s6 4 9 0 6-4 10 0" fill="none" ${st('#8ff0ff', 2.4)}/>`),
    tricks: S(`<path d="M5 24l9-14 4 6 3-4 6 12z" fill="url(#gPurple)" ${st('#3d1a7a')}/><circle cx="24" cy="8" r="3.5" fill="url(#gGold)" ${st('#a06a00', 1.6)}/>`),
    sound: S(`<path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/><path d="M21 11a7 7 0 0 1 0 10M24.5 7.5a12 12 0 0 1 0 17" fill="none" ${st('currentColor', 2.6)}/>`),
    music: S(`<path d="M11 24V7l16-3v17" fill="none" ${st('currentColor', 3)}/><circle cx="8.5" cy="24" r="4" fill="currentColor"/><circle cx="24.5" cy="21" r="4" fill="currentColor"/>`),
    restart: S(`<path d="M26 16a10 10 0 1 1-3.2-7.3" fill="none" ${st('currentColor', 4)}/><path d="M27 3.5v9h-9z" fill="currentColor"/>`),
    reset: S(`<path d="M8 9h16l-1.5 19h-13z" fill="currentColor"/><path d="M5 9h22M12 9V5h8v4" fill="none" ${st('currentColor', 3)}/>`),
    controls: S(`<rect x="3" y="9" width="26" height="15" rx="6" fill="currentColor"/><path d="M10 13v7M6.5 16.5h7" ${st('#0b2a4a', 2.4)}/><circle cx="21" cy="15" r="1.9" fill="#0b2a4a"/><circle cx="24.5" cy="19" r="1.9" fill="#0b2a4a"/>`),
    ad: S(`<rect x="3" y="6" width="26" height="20" rx="4" fill="currentColor"/><path d="M13 11.5l8 4.5-8 4.5z" fill="#0b2a4a"/>`),
  };
  WR.icons = I;
  WR.ic = (n, cls = '') => (I[n] || '').replace('class="ic ', `class="ic ${cls} `);
})();
