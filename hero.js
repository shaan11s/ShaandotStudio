// Homepage hero: animated pixel-art scenes from the resume, in the original
// portraits' frame. Starts with the Folklorico dancer dancing on stage; each
// click (or tap) dissolves to the next: the Winspear at dusk with cars
// driving by, then Neymar (Santos, 2012 sky-blue kit, no. 11) scoring and
// celebrating, then back to the dancer.
// Everything is drawn each frame on the 64x96 grid of the original art and
// scaled up with no smoothing. The Winspear backdrop comes from
// imgs/pixel-art-source/art.js; the older falling-pixels hero is script.js.
(() => {
  const canvas = document.getElementById('pixelCanvas');
  const ctx = canvas.getContext('2d');

  const GW = 64, GH = 80;             // the dancer's grid (feet at the bottom)
  const sprite = document.createElement('canvas');
  sprite.width = GW; sprite.height = GH;
  const s = sprite.getContext('2d');

  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const BANDS = ['#e63946', '#f77f00', '#fcbf49', '#2a9d8f', '#e63946', '#f77f00', '#8338ec'];
  const SKIN = '#a86a40', FACE = '#b5774a', HAIR = '#16110e', BLOUSE = '#f4f1ea';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Drawing helpers on the sprite grid ──────────────────────────────────────
  const P = (x, y, col) => { if (x >= 0 && y >= 0 && x < GW && y < GH) { s.fillStyle = col; s.fillRect(x | 0, y | 0, 1, 1); } };
  const R = (x, y, w, h, col) => { s.fillStyle = col; s.fillRect(Math.round(x), Math.round(y), w, h); };
  const E = (cx, cy, rx, ry, col) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) P(x, y, col);
  };
  const line = (x0, y0, x1, y1, col, t = 2) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, col);
  };

  // One frame of the dancer. t = seconds, lean = -1..1 (direction of travel),
  // spin = 0..1 through a twirl.
  function drawDancer(t, lean, spin) {
    s.clearRect(0, 0, GW, GH);
    const step = t * 7;                                   // footwork tempo
    const bob = Math.round(Math.abs(Math.sin(step)) * 1.2);
    const sway = Math.round(lean * 2);                    // upper body leans into the motion
    const squash = spin > 0 ? Math.cos(spin * Math.PI * 2) : 1; // twirl: skirt narrows and flips

    // Legs: stamping, one foot up at a time (zapateado)
    const lift = (ph) => Math.max(0, Math.sin(ph)) * 3;
    const lL = lift(step), lR = lift(step + Math.PI);
    R(29, 68 - lL, 2, 8, SKIN); R(28, 76 - lL, 3, 1, '#2b1b10');
    R(33, 68 - lR, 2, 8, SKIN); R(33, 76 - lR, 3, 1, '#2b1b10');

    // Hands hold the skirt's edges and swish it up and down, opposite ways
    const swish = Math.sin(t * 3.5);
    const spread = 25 * Math.abs(squash) + 3;
    const hL = { x: 32 - spread, y: 30 + swish * 5 - bob };
    const hR = { x: 32 + spread, y: 30 - swish * 5 - bob };
    const waist = 36 - bob;

    // Skirt: a spiral of ribbon bands that turns as she dances
    const turn = t * 1.6 + spin * 12;
    for (let y = 18; y < 76; y++) for (let x = 0; x < GW; x++) {
      const dx = x + 0.5 - 32 - sway * 0.5;
      const w = spread + 1;
      if (Math.abs(dx) > w) continue;
      const u = Math.abs(dx) / w;                         // 0 at the waist, 1 at the hands
      const hand = dx < 0 ? hL : hR;
      const top = waist + (hand.y + 1 - waist) * Math.pow(u, 1.4);
      const hem = 74 - u * u * 9 + Math.sin(x * 1.3 + t * 9) * 1.1 - bob * 0.5;
      if (y < top || y > hem) continue;
      const d = Math.hypot(dx * 0.95, (y - 34) * 1.15);
      const k = d / 4.6 + Math.atan2(y - 34, dx * Math.sign(squash || 1)) * 1.1 - turn;
      const band = ((k % BANDS.length) + BANDS.length) % BANDS.length;
      P(x, y, band % 1 < 0.2 ? '#fdfdfd' : BANDS[Math.floor(band)]);
    }

    // Blouse, sash and arms
    const bx = 28 + sway;
    R(bx, 20 - bob, 9, 16, BLOUSE);
    [[1, 1], [3, 1], [5, 1], [7, 1], [2, 2], [6, 2], [4, 3]].forEach(([a, b], i) => P(bx + a, 20 - bob + b, ['#e63946', '#2a9d8f', '#fcbf49'][i % 3]));
    R(bx - 1, 34 - bob, 11, 2, '#e63946');
    line(bx, 22 - bob, (bx + hL.x) / 2, (22 - bob + hL.y) / 2 + 2, BLOUSE);
    line((bx + hL.x) / 2, (22 - bob + hL.y) / 2 + 2, hL.x, hL.y, SKIN);
    line(bx + 8, 22 - bob, (bx + 8 + hR.x) / 2, (22 - bob + hR.y) / 2 + 2, BLOUSE);
    line((bx + 8 + hR.x) / 2, (22 - bob + hR.y) / 2 + 2, hR.x, hR.y, SKIN);

    // Head, hair and flowers
    const hx = 32.5 + sway, hy = 12 - bob;
    R(hx - 1.5, hy + 5, 3, 3, SKIN);
    E(hx, hy, 4.6, 5.4, FACE);
    E(hx, hy - 3.5, 5.4, 3.2, HAIR);
    R(hx - 5.5, hy - 3, 2, 6, HAIR); R(hx + 4.5, hy - 3, 2, 5, HAIR);
    E(hx, hy - 7.5, 3.2, 2.4, HAIR);
    [[3.5, -7, '#e63946'], [4.5, -6, '#e63946'], [3.5, -6, '#ff6b6b'], [5.5, -8, '#fcbf49'], [-3.5, -7, '#e63946'], [-4.5, -6, '#f77f00'], [4.5, -5, '#2a9d8f']]
      .forEach(([a, b, col]) => P(hx + a, hy + b, col));
    const blink = (t % 3.7) < 0.12;
    if (blink) { R(hx - 2, hy, 2, 1, '#2b1b10'); R(hx + 1, hy, 2, 1, '#2b1b10'); }
    else { P(hx - 1.5, hy, '#2b1b10'); P(hx + 1.5, hy, '#2b1b10'); }
    R(hx - 0.5, hy + 3, 2, 1, '#c1272d');
    P(hx - 2.5, hy + 2, '#c97a55'); P(hx + 2.5, hy + 2, '#c97a55');
    P(hx - 4.5, hy + 1, '#fcbf49'); P(hx + 4.5, hy + 1, '#fcbf49');
  }

  // ── The frame all scenes draw into (the original portraits' 64x96 grid) ─────
  const FW = 64, FH = 96;
  const frameCv = document.createElement('canvas');
  frameCv.width = FW; frameCv.height = FH;
  const f = frameCv.getContext('2d', { willReadFrequently: true });
  const FP = (x, y, col) => { if (x >= 0 && y >= 0 && x < FW && y < FH) { f.fillStyle = col; f.fillRect(x | 0, y | 0, 1, 1); } };
  const FR = (x, y, w, h, col) => { f.fillStyle = col; f.fillRect(Math.round(x), Math.round(y), w, h); };
  const FE = (cx, cy, rx, ry, col) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) FP(x, y, col);
  };
  const Fline = (x0, y0, x1, y1, col, t = 2) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) FR(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, col);
  };
  const dith = (x, y, v) => BAYER[y % 4][x % 4] / 16 < v;
  const hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

  // ── Scene 1: the Folklorico dancer on stage ──────────────────────────────────
  const FEET = 85;                       // stage line her feet stand on
  const dancerBg = document.createElement('canvas');
  dancerBg.width = FW; dancerBg.height = FH;
  (() => {
    const g = dancerBg.getContext('2d');
    const cols = ['#0b2a2c', '#0f3d3e', '#114a49'];
    for (let y = 0; y < FH; y++) {
      const tt = Math.min(1, y / 87) * (cols.length - 1);
      const i0 = Math.min(cols.length - 2, Math.floor(tt)), fr = tt - i0;
      for (let x = 0; x < FW; x++) {
        let col = dith(x, y, fr) ? cols[i0 + 1] : cols[i0];
        if (y < 86) {
          if (((x + .5 - 32) / 24) ** 2 + ((y + .5 - 50) / 40) ** 2 <= 1) col = dith(x, y, .5) ? '#2a8a80' : '#1d6b66';
          else if (((x + .5 - 32) / 34) ** 2 + ((y + .5 - 50) / 46) ** 2 <= 1) col = dith(x, y, .55) ? '#1d6b66' : '#155652';
        } else {
          col = (x + (y % 2) * 3) % 9 === 0 ? '#3e2716' : y < 88 ? '#7a5032' : '#5a3a22';
          if (y < 89 && Math.abs(x + .5 - 32) < 14 - (y - 86) * 2) col = '#4a2f1c'; // her shadow
        }
        g.fillStyle = col; g.fillRect(x, y, 1, 1);
      }
    }
  })();
  function drawDancerScene(t) {
    drawDancer(t, 0, 0);
    f.drawImage(dancerBg, 0, 0);
    f.drawImage(sprite, 0, FEET - 76);                       // sprite's feet are at row 76
  }

  // ── Scene 2: the Winspear at dusk, cars driving by ────────────────────────────
  const winspearBg = typeof scenes !== 'undefined' ? scenes.winspear() : null; // from art.js
  const STARS = [[5, 4], [14, 9], [27, 3], [40, 7], [52, 4], [59, 12], [33, 12], [8, 15], [47, 14]];
  const CAR_COLORS = ['#e9e4d8', '#2c2c34', '#3a6ea5', '#b8323a', '#9aa3ad', '#d9a441'];
  const cars = [];
  let nextCar = 0;
  function drawWinspear(t, dt) {
    if (winspearBg) f.drawImage(winspearBg, 0, 0);
    // Twinkling stars
    STARS.forEach(([x, y], i) => FP(x, y, Math.sin(t * 2.3 + i * 1.7) > 0.55 ? '#7d6f86' : '#fff6dc'));
    // Reflecting pool: the glints drift
    const shift = Math.floor(t * 2.5);
    for (let y = 86; y < 94; y++) for (let x = 2; x < 62; x++) {
      let col = (x >= 19 && x < 46) ? '#7d1820' : '#2c3a55';
      if ((y + x + shift) % 7 === 0) col = '#9fb4d0';
      FP(x, y, col);
    }
    // Cars along the plaza, left to right, every few seconds
    if (t >= nextCar) {
      cars.push({ x: -8, v: 6 + Math.random() * 4, col: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)] });
      nextCar = t + 2.5 + Math.random() * 3.5;
    }
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      c.x += c.v * dt;
      if (c.x > FW + 8) { cars.splice(i, 1); continue; }
      const x = Math.round(c.x);
      for (let k = 1; k <= 4; k++) if (dith(x + 7 + k, 83, 0.6 - k * 0.12)) FP(x + 7 + k, 83, '#f7d98a'); // headlight beam
      FR(x + 2, 81, 3, 1, c.col); FP(x + 2, 81, '#7f9bbd'); FP(x + 4, 81, '#7f9bbd');                  // roof + windows
      FR(x, 82, 7, 2, c.col);
      FP(x + 6, 82, '#fff3b0'); FP(x, 82, '#ff3b3b');                                                // head + tail lights
      FP(x + 1, 84, '#111116'); FP(x + 5, 84, '#111116');                                            // wheels
    }
  }

  // ── Scene 3: Neymar scores, then celebrates ───────────────────────────────────
  // The stadium is drawn once; each frame adds the goal, the ball, camera
  // flashes in the crowd and Neymar himself (from behind, as in the original).
  const stadium = document.createElement('canvas');
  stadium.width = FW; stadium.height = FH;
  (() => {
    const g = stadium.getContext('2d');
    const p = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const sky = ['#070b1c', '#0d1430', '#18234a', '#243263'];
    for (let y = 0; y < 30; y++) {
      const tt = y / 29 * (sky.length - 1), i0 = Math.min(sky.length - 2, Math.floor(tt)), fr = tt - i0;
      for (let x = 0; x < FW; x++) p(x, y, dith(x, y, fr) ? sky[i0 + 1] : sky[i0]);
    }
    [[6, 6], [50, 6]].forEach(([fx, fy]) => {
      for (let y = fy - 4; y <= fy + 8; y++) for (let x = fx - 4; x <= fx + 12; x++)
        if (((x + .5 - fx - 4) / 8) ** 2 + ((y + .5 - fy - 2) / 6) ** 2 <= 1) p(x, y, dith(x, y, .22) ? '#34426e' : '#1c2850');
      g.fillStyle = '#fffbe6'; g.fillRect(fx, fy, 9, 4);
      for (let i = 0; i < 9; i += 2) p(fx + i, fy + 1, '#ffe9a8');
      g.fillStyle = '#4a5068'; g.fillRect(fx + 4, fy + 4, 1, 22);
    });
    for (let y = 28; y < 58; y++) for (let x = 0; x < FW; x++) {
      const r = hash(x, y);
      p(x, y, y % 3 === 0 ? '#14151f' : r < 0.32 ? '#e9e9ee' : r < 0.6 ? '#1b1b22' : r < 0.7 ? '#9a9aa6' : r < 0.74 ? '#ffffff' : r < 0.77 ? '#ffd23f' : '#2a2b38');
    }
    g.fillStyle = '#0d1b2a'; g.fillRect(0, 58, 64, 3);
    for (let x = 0; x < 64; x++) if (x % 16 < 10) p(x, 59, x % 32 < 16 ? '#2ec4b6' : '#f4a261');
    for (let y = 61; y < 96; y++) for (let x = 0; x < 64; x++) p(x, y, Math.floor((y - 61) / 5) % 2 ? '#2f8f3e' : '#3aa44c');
    g.fillStyle = '#e8f3e8'; g.fillRect(0, 70, 64, 1);
  })();

  const G = {
    N: ['1001', '1101', '1011', '1001', '1001'], E: ['111', '100', '110', '100', '111'], Y: ['101', '101', '010', '010', '010'],
    M: ['10001', '11011', '10101', '10001', '10001'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'],
    S: ['111', '100', '111', '001', '111'], B: ['110', '101', '110', '101', '110'], G: ['111', '100', '101', '101', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'],
    1: ['011', '111', '011', '011', '011', '011', '011', '011', '111'],
    0: ['01110', '11011', '11011', '11011', '11011', '11011', '11011', '11011', '01110'],
  };
  // Narrower N and M so NEYMAR fits across his (slim) back
  const NARROW = { N: ['101', '111', '111', '111', '101'], M: ['101', '111', '111', '101', '101'] };
  const word = (txt, x0, y0, col, alt = {}) => { let x = x0; for (const ch of txt) { const g = alt[ch] || G[ch]; g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') FP(x + i, y0 + j, col); })); x += g[0].length + 1; } };
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);

  const LOOP = 6.5;                       // seconds per goal
  function drawNeymar(t) {
    const p = t % LOOP;
    const KICK = 0.9, GOAL = 1.9;         // when the ball leaves his foot / hits the net
    f.drawImage(stadium, 0, 0);

    // Camera flashes: a few always, a storm right after the goal
    const storm = p > GOAL && p < GOAL + 2.2 ? 1 - (p - GOAL) / 2.2 : 0;
    const n = 3 + Math.round(storm * 40);
    for (let i = 0; i < n; i++) {
      const seed = Math.floor(t * 12) + i * 31;
      FP(Math.floor(hash(seed, 1) * FW), 28 + Math.floor(hash(seed, 2) * 30), '#ffffff');
    }

    // The goal on the far touchline, left of him
    const hit = p > GOAL && p < GOAL + 0.6 ? Math.sin((p - GOAL) / 0.6 * Math.PI) : 0;
    for (let y = 61; y < 69; y++) for (let x = 3; x < 16; x++) if ((x + y) % 2 === 0) FP(x - Math.round(hit * (y - 60) / 4), y, '#cfd8d6');
    FR(3, 60, 13, 1, '#f6f6f8'); FR(3, 60, 1, 9, '#f6f6f8'); FR(15, 60, 1, 9, '#f6f6f8');

    // Him: arms down for the kick, then up and jumping; arms lower before the next one
    const up = p < GOAL ? 0 : p < GOAL + 0.4 ? ease((p - GOAL) / 0.4) : p < LOOP - 0.8 ? 1 : ease((LOOP - p) / 0.8);
    const jump = p > GOAL + 0.2 && p < LOOP - 1.2 ? -Math.round(Math.abs(Math.sin((p - GOAL) * 5.5)) * 3) : 0;
    const kickLean = p > KICK - 0.25 && p < KICK + 0.15 ? 1 : 0;   // his left boot swings through
    drawPlayer(up, jump, kickLean);

    // The ball: by his left foot, then curling up and into the goal on the
    // left (drawn after him, and kept left of him, so it's always in view)
    let bx = 13, by = 90, bs = 3;
    if (p >= KICK && p < GOAL) {
      const u = (p - KICK) / (GOAL - KICK);
      bx = lerp(13, 8, u); by = lerp(90, 63, u) - Math.sin(u * Math.PI) * 10; bs = u < 0.35 ? 3 : u < 0.7 ? 2 : 1;
    } else if (p >= GOAL) { bx = 8 - Math.min(3, (p - GOAL) * 5); by = 63 + Math.min(4, (p - GOAL) * 6); bs = 1; }
    if (!(p >= GOAL + 1.2)) {
      FR(bx, by, bs, bs, '#ffffff');
      if (bs === 3) { FP(bx + 1, by + 1, '#16161a'); FP(bx, by + 2, '#9aa0aa'); }
    }
  }

  function drawPlayer(up, dy, kick) {
    // Santos's sky-blue 2012 centenary third kit: shirt, shorts and socks in
    // sky blue with white trim; on the back, in black: the BMG sponsor (plain
    // pixel letters, not the bank's logo), his number 11 and NEYMAR
    const skin = '#b07a4f', skinD = '#8e5e3b', white = '#f6f6f8', black = '#16161a';
    const kit = '#3aa8de', kitD = '#2a87bb', trim = '#f6f6f8';
    // Arms: raised wide when up, hanging by his sides when down
    const lE = [lerp(18, 11, up), lerp(46, 20, up)], lH = [lerp(17, 6, up), lerp(58, 9, up)];
    const rE = [lerp(46, 53, up), lerp(46, 20, up)], rH = [lerp(47, 58, up), lerp(58, 9, up)];
    Fline(23, 34 + dy, lE[0], lE[1] + dy, kit, 4); Fline(lE[0], lE[1] + dy, lH[0], lH[1] + dy, skin, 3);
    Fline(41, 34 + dy, rE[0], rE[1] + dy, kit, 4); Fline(rE[0], rE[1] + dy, rH[0], rH[1] + dy, skin, 3);
    FR(lE[0] - 2, lE[1] - 1 + dy, 4, 2, trim); FR(rE[0] - 2, rE[1] - 1 + dy, 4, 2, trim);
    FE(lH[0], lH[1] - 1.5 + dy, 2, 2.2, skin); FE(rH[0], rH[1] - 1.5 + dy, 2, 2.2, skin);
    // Head from behind
    FR(30, 27 + dy, 4, 4, skinD);
    FE(32, 21 + dy, 5.2, 6, '#1c140f');
    FR(27, 22 + dy, 2, 4, '#3a2a20'); FR(35, 22 + dy, 2, 4, '#3a2a20');
    FP(26, 22 + dy, skin); FP(26, 23 + dy, skin); FP(37, 22 + dy, skin); FP(37, 23 + dy, skin);
    // Shirt
    for (let y = 31; y < 62; y++) {
      const half = 12.5 - (y - 31) / 31 * 1.5;  // slim build, a little narrower at the waist
      for (let x = Math.ceil(32 - half); x < 32 + half; x++) FP(x, y + dy, x < 23 ? kitD : kit);
    }
    FR(28, 30 + dy, 8, 2, trim);
    // As on the back of the kit: sponsor on top, number, then his name
    word('BMG', 26, 34 + dy, black);
    word('11', 27, 41 + dy, black);
    word('NEYMAR', 21, 52 + dy, black, NARROW);
    // Shorts, legs, socks, boots
    FR(21, 62 + dy, 22, 9, kit); FR(21, 62 + dy, 3, 9, kitD); FR(21, 70 + dy, 22, 1, trim); FR(21, 62 + dy, 22, 1, kitD);
    FR(35, 71 + dy, 7, 10, skin); FR(35, 71 + dy, 2, 10, skinD);
    FR(34, 80 + dy, 9, 11, kit); FR(34, 80 + dy, 9, 1, trim);
    FR(33, 91 + dy, 11, 3, '#ffd23f'); FR(33, 93 + dy, 11, 1, black);
    const k = kick ? -5 : 0;                                   // left leg swings for the shot
    FR(22, 71 + dy + k, 7, 10 - (kick ? 2 : 0), skin); FR(22, 71 + dy + k, 2, 10 - (kick ? 2 : 0), skinD);
    FR(21, 80 + dy + k, 9, 11 - (kick ? 3 : 0), kit); FR(21, 80 + dy + k, 9, 1, trim);
    FR(20, 91 + dy + k - (kick ? 3 : 0), 11, 3, '#ffd23f'); FR(20, 93 + dy + k - (kick ? 3 : 0), 11, 1, black);
    // Shadow on the grass (smaller while he's in the air)
    FE(32, 95, 16 + dy, 1.6, '#25702f');
  }

  // ── Switching scenes ─────────────────────────────────────────────────────────
  // Click (or tap) for the next scene; the change is a quick pixel dissolve.
  const SCENES = [
    (t) => drawDancerScene(t),
    (t, dt) => drawWinspear(t, dt),
    (t) => drawNeymar(t),
  ];
  let current = 0, startedAt = 0, fadeFrom = null, fadeStart = 0;
  const FADE = 0.45;
  canvas.addEventListener('click', () => {
    fadeFrom = f.getImageData(0, 0, FW, FH);
    fadeStart = performance.now() / 1000;
    current = (current + 1) % SCENES.length;
    startedAt = fadeStart;
  });

  let W = 0, H = 0, scale = 6;
  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    W = box.width; H = box.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    scale = Math.max(2, Math.floor(Math.min(W * 0.9 / FW, H * 0.9 / FH)));
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    SCENES[current](reduceMotion ? 0 : t - startedAt, reduceMotion ? 0 : dt);

    if (fadeFrom) {
      const u = (t - fadeStart) / FADE;
      if (u >= 1) fadeFrom = null;
      else {
        // Keep each old pixel until the dissolve reaches it (ordered by the Bayer grid)
        const next = f.getImageData(0, 0, FW, FH);
        for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
          if ((BAYER[y % 4][x % 4] + 0.5) / 16 > u) {
            const i = (y * FW + x) * 4;
            next.data[i] = fadeFrom.data[i]; next.data[i + 1] = fadeFrom.data[i + 1]; next.data[i + 2] = fadeFrom.data[i + 2]; next.data[i + 3] = fadeFrom.data[i + 3];
          }
        }
        f.putImageData(next, 0, 0);
      }
    }

    ctx.clearRect(0, 0, W, H);
    const dw = FW * scale, dh = FH * scale;
    ctx.drawImage(frameCv, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
