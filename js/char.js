window.WR = window.WR || {};
(WR.ver = WR.ver || {}).char = '0.7.1';
// 2D skeletal rider: hip position is solved from a crouch value, legs/arms use two-bone IK,
// poses are plain number bags so they can be blended with lerpPose().
(() => {
  const LT = 19, LS = 19, TO = 27, UA = 13, FA = 14, OUT = '#10203a';
  const POSES = {
    ride:    { crouch: .42, lean: .22, head: -.06, lx: 20, ly: 10,  rx: -20, ry: 6,   gr: 0, mouth: 0 },
    up:      { crouch: .04, lean: .06, head: 0,    lx: 16, ly: -22, rx: -16, ry: -16, gr: 0, mouth: 1 },
    fall:    { crouch: .55, lean: .16, head: 0,    lx: 24, ly: -2,  rx: -24, ry: -6,  gr: 0, mouth: 1 },
    grab:    { crouch: .95, lean: .6,  head: .12,  lx: 22, ly: -8,  rx: 0,   ry: 0,   gr: 1, mouth: 0 },
    dive:    { crouch: .98, lean: 1.0, head: -.1,  lx: 26, ly: 8,   rx: 24,  ry: 2,   gr: 0, mouth: 0 },
    boost:   { crouch: .75, lean: .5,  head: 0,    lx: 27, ly: 8,   rx: -4,  ry: 15,  gr: 0, mouth: 1 },
    stumble: { crouch: .6,  lean: -.15, head: 0,   lx: 24, ly: -20, rx: -24, ry: -20, gr: 0, mouth: 1 },
    wipe:    { crouch: .3,  lean: 0,   head: .3,   lx: 20, ly: -24, rx: -20, ry: -24, gr: 0, mouth: 1 },
    idle:    { crouch: .3,  lean: .12, head: 0,    lx: 14, ly: 14,  rx: -14, ry: 14,  gr: 0, mouth: 0 },
  };
  function lerpPose(a, b, k) { const o = {}; for (const key in b) { const v = a[key] === undefined ? b[key] : a[key]; o[key] = v + (b[key] - v) * k; } return o; }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16), c = i => Math.max(0, Math.min(255, ((n >> i) & 255) + amt));
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  }
  // two-bone IK: root (x0,y0) → target; dir picks which side the joint bends
  function ik(x0, y0, tx, ty, l1, l2, dir) {
    let dx = tx - x0, dy = ty - y0, d = Math.hypot(dx, dy); const mx = l1 + l2 - .05;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } if (d < .5) d = .5;
    const a = Math.atan2(dy, dx), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), A = Math.acos(Math.max(-1, Math.min(1, c)));
    return [x0 + Math.cos(a + dir * A) * l1, y0 + Math.sin(a + dir * A) * l1, x0 + dx, y0 + dy];
  }
  function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
  function limb(g, pts, w, col, outline) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    path(g, pts); g.strokeStyle = outline; g.lineWidth = w + 4; g.stroke();
    path(g, pts); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  // two-colour limb (thigh / shin): outline once, then fills
  function limb2(g, a, b, c, w1, w2, col1, col2, outline) {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = outline;
    g.lineWidth = w1 + 4; path(g, [a, b]); g.stroke(); g.lineWidth = w2 + 4; path(g, [b, c]); g.stroke();
    g.strokeStyle = col2; g.lineWidth = w2; path(g, [b, c]); g.stroke();
    g.strokeStyle = col1; g.lineWidth = w1; path(g, [a, b]); g.stroke();
  }

  function drawBoard(g, B, flip, ghost) {
    g.save();
    let sy = Math.cos(flip); if (Math.abs(sy) < .12) sy = .12 * (sy < 0 ? -1 : 1);
    g.scale(1, sy);
    const under = sy < 0;
    const c1 = ghost ? '#bfefff' : under ? '#2a2f3d' : B.c1, c2 = ghost ? '#ffffff' : under ? '#525a70' : B.c2;
    // fins
    g.fillStyle = ghost ? '#9fdcf0' : '#222b3d';
    [[-30, -22], [-18, -10]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a, 3); g.lineTo(a + 3, 11); g.lineTo(b, 3); g.fill(); });
    // body
    g.beginPath(); g.moveTo(-40, -3); g.quadraticCurveTo(-45, 0, -40, 4); g.lineTo(28, 4); g.quadraticCurveTo(54, 3, 56, -1); g.quadraticCurveTo(48, -6, 26, -5); g.lineTo(-40, -3); g.closePath();
    const gr = g.createLinearGradient(0, -6, 0, 5); gr.addColorStop(0, c1); gr.addColorStop(1, shade(c1.startsWith('#') ? c1 : '#888888', -45));
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    g.fillStyle = c2; g.strokeStyle = c2; g.lineWidth = 2;
    switch (B.pat) {
      case 'wave': g.beginPath(); for (let x = -40; x < 56; x += 4) g.lineTo(x, -.5 + Math.sin(x / 5) * 2); g.stroke(); break;
      case 'dots': for (let x = -30; x < 44; x += 12) { g.beginPath(); g.arc(x, 0, 2, 0, 7); g.fill(); } break;
      case 'flame': for (let x = -36; x < 40; x += 12) { g.beginPath(); g.moveTo(x, 4); g.quadraticCurveTo(x + 3, -1, x + 6, -7); g.quadraticCurveTo(x + 8, 0, x + 12, 4); g.fill(); } break;
      case 'teeth': for (let x = -36; x < 40; x += 8) { g.beginPath(); g.moveTo(x, -6); g.lineTo(x + 4, 0); g.lineTo(x + 8, -6); g.fill(); } break;
      case 'zigzag': g.lineWidth = 2.2; g.beginPath(); for (let x = -40, i = 0; x < 58; x += 6, i++) g.lineTo(x, i % 2 ? -2.6 : 2.6); g.stroke(); break;
      case 'bolt': for (let x = -30; x < 46; x += 24) { g.beginPath(); g.moveTo(x + 2, -6); g.lineTo(x - 4, 0.5); g.lineTo(x, 0.5); g.lineTo(x - 3, 6); g.lineTo(x + 5, -1); g.lineTo(x + 1, -1); g.closePath(); g.fill(); } break;
      case 'stars': for (let x = -32; x < 48; x += 14) { g.fillRect(x - 3, -.6, 6, 1.4); g.fillRect(x - .7, -3.4, 1.4, 6.8); } break;
      case 'scales': g.lineWidth = 1.4; for (let r = 0; r < 2; r++) for (let x = -38 + r * 4; x < 56; x += 8) { g.beginPath(); g.arc(x, 2 - r * 4, 4.4, Math.PI, 0); g.stroke(); } break;
      case 'checker': for (let x = -40, i = 0; x < 58; x += 8, i++) { g.fillRect(x, i % 2 ? -6 : -1, 8, 5); } break;
      case 'tiger': g.lineWidth = 2.6; for (let x = -38; x < 56; x += 10) { g.beginPath(); g.moveTo(x, -6); g.lineTo(x + 5, 5); g.stroke(); } break;
      case 'fade': { const fg = g.createLinearGradient(-40, 0, 56, 0); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, c2); g.fillStyle = fg; g.fillRect(-45, -7, 105, 13); break; }
      default: g.fillRect(-40, -1.6, 96, 2.6);
    }
    g.restore();
    g.beginPath(); g.moveTo(-40, -3); g.quadraticCurveTo(-45, 0, -40, 4); g.lineTo(28, 4); g.quadraticCurveTo(54, 3, 56, -1); g.quadraticCurveTo(48, -6, 26, -5); g.closePath();
    g.strokeStyle = ghost ? '#ffffffaa' : OUT; g.lineWidth = 2.2; g.stroke();
    g.restore();
  }

  function drawHead(g, hx, hy, ang, K, P, t, ghost, fly) {
    g.save(); g.translate(hx, hy); g.rotate(ang);
    const O = ghost ? '#dff' : OUT;
    // headband tails (behind head)
    g.strokeStyle = O; g.lineCap = 'round'; g.lineWidth = 5.5;
    const w1 = Math.sin(t * 14) * 2.5, w2 = Math.sin(t * 14 + 1.7) * 2.5;
    [[-8, -5, -24 - fly * 8, -7 + w1], [-8, -3, -22 - fly * 7, 0 + w2]].forEach(([x, y, ex, ey], i) => {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2, y + 3 + (i ? 3 : -3), ex, ey); g.stroke();
    });
    g.strokeStyle = ghost ? '#fff' : K.band; g.lineWidth = 3;
    [[-8, -5, -24 - fly * 8, -7 + w1], [-8, -3, -22 - fly * 7, 0 + w2]].forEach(([x, y, ex, ey], i) => {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2, y + 3 + (i ? 3 : -3), ex, ey); g.stroke();
    });
    // head
    g.fillStyle = ghost ? '#cfefff' : K.skin; g.strokeStyle = O; g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, 9.5, 0, 7); g.fill(); g.stroke();
    // ear
    g.fillStyle = ghost ? '#bfe' : shade(K.skin, -18); g.beginPath(); g.arc(-3.5, 1.5, 2.4, 0, 7); g.fill();
    // hair (spiky, swept back by wind)
    g.fillStyle = ghost ? '#fff' : K.hair; g.strokeStyle = O; g.lineWidth = 2;
    const sw = fly * 3;
    g.beginPath(); g.moveTo(-9.8, 3); g.lineTo(-13 - sw, -6); g.lineTo(-8, -6.5); g.lineTo(-10 - sw, -15); g.lineTo(-3, -10.5);
    g.lineTo(-2 - sw, -17); g.lineTo(3, -10.5); g.lineTo(6, -15); g.lineTo(8, -8); g.lineTo(10.2, -6); g.lineTo(9.6, -3.5);
    g.quadraticCurveTo(0, -8, -9.8, -3); g.closePath(); g.fill(); g.stroke();
    // headband strip
    g.strokeStyle = ghost ? '#fff' : K.band; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, 9.5, -2.95, -.15); g.stroke();
    // sunglasses
    g.fillStyle = '#0d1524'; g.beginPath(); g.moveTo(1, -2.5); g.lineTo(10.5, -2.5); g.lineTo(9.6, 3.2); g.quadraticCurveTo(6, 4.6, 2.2, 2.6); g.closePath(); g.fill();
    g.strokeStyle = '#0d1524'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(1.2, -1.5); g.lineTo(-6, -.5); g.stroke();
    g.strokeStyle = '#7fe6ff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -1.2); g.lineTo(5.6, -1.2); g.stroke();
    // mouth
    g.strokeStyle = O; g.fillStyle = '#5a1420'; g.lineWidth = 1.6;
    if (P.mouth > .5) { g.beginPath(); g.ellipse(6.4, 6.2, 2.6, 2.1 + P.mouth, 0, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(5.6, 4.6, 3, .2, 1.9); g.stroke(); }
    g.restore();
  }

  // o: {x,y,rot,pose,skin,board,flip,spin,alpha,ghost,t,scale,squash,fly}
  function draw(g, o) {
    const K = o.skin, P = o.pose, ghost = !!o.ghost, t = o.t || 0, sq = o.squash || 0;
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot || 0);
    const sc = o.scale || 1; g.scale(sc * (1 + sq * .14), sc * (1 - sq * .2));
    g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    let sp = Math.cos(o.spin || 0); if (Math.abs(sp) < .09) sp = .09 * (sp < 0 ? -1 : 1);
    g.scale(sp, 1);
    drawBoard(g, o.board, o.flip || 0, ghost);
    if (o.hideBody) { g.restore(); return; }
    const O = ghost ? '#dff' : OUT, fyy = -5;
    const crouch = P.crouch + sq * .35;
    const hipx = -1 + crouch * 3, hipy = fyy - (LT + LS) * (1 - crouch * .44) + 1;
    const skin = ghost ? '#cfefff' : K.skin, shirt = ghost ? '#fff' : K.shirt, shorts = ghost ? '#bfe6ff' : K.shorts;
    // feet
    const F = [12, fyy], B = [-13, fyy];
    const lf = ik(hipx, hipy, F[0], F[1], LT, LS, -1), lb = ik(hipx, hipy, B[0], B[1], LT, LS, -1);
    // torso geometry
    const lean = P.lean, tx = Math.sin(lean), ty = -Math.cos(lean);
    const nx = hipx + tx * TO, ny = hipy + ty * TO, shx = hipx + tx * (TO - 4), shy = hipy + ty * (TO - 4);
    // hands
    const near = P.gr > .5 ? [8, fyy - 2] : null;
    const handN = [shx + P.lx + (near ? 0 : 0), shy + P.ly], handF = [shx + P.rx, shy + P.ry];
    if (near) { handN[0] = shx + (near[0] - shx) * P.gr + P.lx * (1 - P.gr); handN[1] = shy + (near[1] - shy) * P.gr + P.ly * (1 - P.gr); }
    const an = ik(shx, shy, handN[0], handN[1], UA, FA, 1), af = ik(shx, shy, handF[0], handF[1], UA, FA, 1);
    const wrist = (a) => { const dx = a[2] - a[0], dy = a[3] - a[1], d = Math.hypot(dx, dy) || 1; return [a[2] - dx / d * 3.5, a[3] - dy / d * 3.5]; };

    // far arm + far leg (darker)
    limb(g, [[shx, shy], [af[0], af[1]], [af[2], af[3]]], 5, ghost ? '#9fd6ea' : shade(K.skin, -30), O);
    limb2(g, [hipx, hipy], [lb[0], lb[1]], [lb[2], lb[3]], 8, 6.5, ghost ? '#9fd6ea' : shade(K.shorts, -25), ghost ? '#9fd6ea' : shade(K.skin, -30), O);
    // torso (tapered via two strokes)
    g.lineCap = 'round';
    g.strokeStyle = O; g.lineWidth = 17; g.beginPath(); g.moveTo(hipx, hipy - 2); g.lineTo(nx, ny - 1); g.stroke();
    g.strokeStyle = shirt; g.lineWidth = 13; g.beginPath(); g.moveTo(hipx, hipy - 2); g.lineTo(nx, ny - 1); g.stroke();
    g.strokeStyle = ghost ? '#fff' : K.stripe; g.lineWidth = 2.4; g.beginPath(); g.moveTo(hipx - tx * -2 + 0, hipy - 8); g.lineTo(hipx + tx * 12, hipy + ty * 12 - 1); g.stroke();
    // hips / shorts
    g.fillStyle = shorts; g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.ellipse(hipx, hipy, 8.5, 6.5, lean * .5, 0, 7); g.fill(); g.stroke();
    // near leg
    limb2(g, [hipx, hipy], [lf[0], lf[1]], [lf[2], lf[3]], 8.5, 7, shorts, skin, O);
    g.fillStyle = skin; g.beginPath(); g.ellipse(lf[2] + 2, lf[3] + .5, 5, 2.2, 0, 0, 7); g.fill();
    g.fillStyle = skin; g.beginPath(); g.ellipse(lb[2] + 2, lb[3] + .5, 5, 2.2, 0, 0, 7); g.fill();
    // head
    const fly = Math.min(1, (o.speed || 0) / 700);
    drawHead(g, nx + Math.sin(lean + P.head) * 7, ny + -Math.cos(lean + P.head) * 7, lean * .6 + P.head, K, P, t, ghost, fly);
    // near arm (on top)
    limb(g, [[shx, shy], [an[0], an[1]], [an[2], an[3]]], 5.5, skin, O);
    // sleeve + wristband
    const sx2 = shx + (an[0] - shx) * .55, sy2 = shy + (an[1] - shy) * .55;
    g.strokeStyle = shirt; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(shx, shy); g.lineTo(sx2, sy2); g.stroke();
    const wn = wrist(an); g.strokeStyle = ghost ? '#fff' : K.band; g.lineWidth = 6.4; g.beginPath(); g.moveTo(wn[0], wn[1]); g.lineTo(an[2] - (an[2] - wn[0]) * .3, an[3] - (an[3] - wn[1]) * .3); g.stroke();
    g.fillStyle = skin; g.strokeStyle = O; g.lineWidth = 1.4; g.beginPath(); g.arc(an[2], an[3], 3.2, 0, 7); g.fill(); g.stroke();
    g.restore();
  }

  const RC = { common: '#7c9bbb', rare: '#3aa8ff', epic: '#c06cff', legendary: '#ffb52e' };
  function sparkle(g, x, y, r, col) {
    g.fillStyle = col; g.beginPath();
    g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
  }
  // shop card art: rarity glow + light rays + sparkles + floor, then the item on top
  function preview(canvas, opts) {
    const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, it = opts.item, col = RC[it.rar || 'common'];
    const cx = w / 2, cy = h * .56;
    g.clearRect(0, 0, w, h);
    let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#12406e'); gr.addColorStop(1, '#06172f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = col + (i % 2 ? '14' : '0a'); g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * .09, -h * 1.3); g.lineTo(w * .09, -h * 1.3); g.fill(); }
    g.restore();
    const rg = g.createRadialGradient(cx, cy, 4, cx, cy, w * .52); rg.addColorStop(0, col + 'c0'); rg.addColorStop(.55, col + '30'); rg.addColorStop(1, col + '00'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    let seed = 0; for (const c of it.id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 9; i++) sparkle(g, rnd() * w, rnd() * h * .8, 3 + rnd() * 7, i % 3 ? '#ffffffb0' : col);
    // floor: stylised wave
    const fy = h * .8; g.fillStyle = col + '30'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, fy + Math.sin(x / 34) * 5); g.lineTo(w, h); g.fill();
    g.strokeStyle = '#ffffff70'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 8) { const y = fy + Math.sin(x / 34) * 5; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    // shadow
    g.fillStyle = '#0006'; g.beginPath(); g.ellipse(cx, fy + 10, w * (opts.only === 'board' ? .27 : .17), 8, 0, 0, 7); g.fill();
    const sk = WR.data.skin(opts.skin), bd = WR.data.board(opts.board);
    // rider standing on the board, scaled so the whole board is visible and centred
    if (opts.only === 'board') { g.fillStyle = col + '55'; g.beginPath(); g.ellipse(cx + 6, fy + 4, w * .36, 10, 0, 0, 7); g.fill(); }
    draw(g, { x: cx - 8, y: fy - 1, pose: POSES.ride, skin: sk, board: bd, scale: opts.only === 'board' ? 2.15 : 2.1 });
  }
  WR.char = { POSES, lerpPose, draw, preview };
})();
