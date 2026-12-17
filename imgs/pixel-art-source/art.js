// Pixel-art generator: each scene is drawn on a 64x96 grid, then scaled 8x.
const W = 64, H = 96;
const BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
function makeCtx() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const P = (px, py, col) => { if (px >= 0 && py >= 0 && px < W && py < H) { x.fillStyle = col; x.fillRect(px | 0, py | 0, 1, 1); } };
  const R = (x0, y0, w, h, col) => { x.fillStyle = col; x.fillRect(x0, y0, w, h); };
  const E = (cx, cy, rx, ry, col, keep) => { for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { if (((xx + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 && (!keep || keep(xx, y))) P(xx, y, typeof col === 'function' ? col(xx, y) : col); } };
  const grad = (y0, y1, cols, x0 = 0, x1 = W) => { for (let y = y0; y < y1; y++) { const t = (y - y0) / Math.max(1, y1 - y0 - 1) * (cols.length - 1); const i = Math.min(cols.length - 2, Math.floor(t)), f = t - i; for (let xx = x0; xx < x1; xx++) P(xx, y, BAYER[y % 4][xx % 4] / 16 < f ? cols[i + 1] : cols[i]); } };
  const poly = (pts, col) => { for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { let inside = false; const px = xx + .5, py = y + .5; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; } if (inside) P(xx, y, typeof col === 'function' ? col(xx, y) : col); } };
  const line = (x0, y0, x1, y1, col, t = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, py = y0 + (y1 - y0) * i / n; R(Math.round(px - (t - 1) / 2), Math.round(py - (t - 1) / 2), t, t, col); } };
  const dith = (xx, y, f) => BAYER[y % 4][xx % 4] / 16 < f;
  return { c, x, P, R, E, grad, poly, line, dith };
}

const scenes = {
  // Winspear Opera House at dusk: huge flat canopy, red drum, glass lobby, reflecting pool.
  winspear() {
    const { c, P, R, E, grad, poly, line, dith } = makeCtx();
    grad(0, 62, ['#141331', '#2a2250', '#55306a', '#94406d', '#d0605e', '#f09a5c', '#f7c27a']);
    [[5,4],[14,9],[27,3],[40,7],[52,4],[59,12],[33,12],[8,15],[47,14]].forEach(([a,b]) => P(a, b, '#f5e6c8'));
    // Dallas skyline behind
    [[0,30,6,32],[7,24,5,38],[13,34,4,28],[48,28,5,34],[54,20,4,42],[59,32,5,30]].forEach(([a,b,w,h]) => {
      R(a, b, w, h, '#232046');
      for (let y = b + 2; y < b + h; y += 3) for (let xx = a + 1; xx < a + w - 1; xx += 2) if (Math.sin(xx * 7 + y * 3) > 0.2) P(xx, y, '#f2c27b');
    });
    R(0, 44, 64, 38, '#232046'); // skyline fill behind the lobby
    // Glass lobby
    for (let y = 44; y < 82; y++) for (let xx = 4; xx < 60; xx++) {
      const warm = y > 62 ? (y - 62) / 20 : 0;
      P(xx, y, (xx % 5 === 0) ? '#5b6b85' : dith(xx, y, warm) ? '#f2c27b' : '#2c3a55');
    }
    R(4, 63, 56, 1, '#5b6b85');
    // Red drum
    for (let y = 40; y < 82; y++) for (let xx = 19; xx < 46; xx++) {
      const u = (xx - 19) / 26;
      const col = u < 0.18 ? '#7d1820' : u > 0.78 ? '#e2574a' : u > 0.6 ? '#c9302f' : '#a8232a';
      P(xx, y, xx % 3 === 0 ? '#6e141b' : col);
    }
    E(32.5, 40, 13.5, 2, '#e2574a');
    // Canopy and columns
    R(0, 33, 64, 1, '#b7bcc8'); R(0, 34, 64, 2, '#6a6e7b'); R(0, 36, 64, 1, '#33353f');
    for (let xx = 0; xx < 64; xx += 2) P(xx, 37, '#3e414c');
    [3, 13, 51, 61].forEach(cx => R(cx, 37, 1, 45, '#d5d8e0'));
    // Plaza + reflecting pool
    R(0, 82, 64, 14, '#3b3a47');
    for (let y = 85; y < 94; y++) for (let xx = 2; xx < 62; xx++) {
      const my = 85 - (y - 85) * 1.6 - 6; // mirrored row
      let col = (xx >= 19 && xx < 46) ? '#7d1820' : '#2c3a55';
      if ((y + xx) % 7 === 0) col = '#9fb4d0';
      if (y === 85) col = '#56566a';
      P(xx, y, col);
    }
    R(0, 94, 64, 2, '#2a2933');
    // Trees on the sides
    [[3, 76], [60, 76]].forEach(([cx, cy]) => { R(cx, cy, 1, 8, '#3a2a1a'); E(cx + .5, cy - 2, 3.5, 4.5, (xx, y) => dith(xx, y, .4) ? '#2f6b3a' : '#204d2a'); });
    return c;
  },

  // Folklorico dancer: wide ribboned skirt held out, flowers in her hair, under a spotlight.
  dancer() {
    const { c, P, R, E, grad, poly, line, dith } = makeCtx();
    grad(0, 88, ['#0b2a2c', '#0f3d3e', '#114a49']);
    E(32, 50, 34, 46, (xx, y) => dith(xx, y, .55) ? '#1d6b66' : '#155652');
    E(32, 50, 24, 40, (xx, y) => dith(xx, y, .5) ? '#2a8a80' : '#1d6b66');
    // Stage floor
    for (let y = 86; y < 96; y++) for (let xx = 0; xx < 64; xx++) P(xx, y, (xx + (y % 2) * 3) % 9 === 0 ? '#3e2716' : y < 88 ? '#7a5032' : '#5a3a22');
    // Legs + shoes
    R(29, 78, 2, 7, '#a86a40'); R(33, 78, 2, 7, '#a86a40');
    R(28, 85, 3, 1, '#2b1b10'); R(33, 85, 3, 1, '#2b1b10');
    // Skirt: fans out from the waist to the hands, in ribboned bands
    const bands = ['#e63946', '#f77f00', '#fcbf49', '#2a9d8f', '#e63946', '#f77f00', '#8338ec'];
    for (let y = 30; y < 84; y++) for (let xx = 2; xx < 62; xx++) {
      const dx = xx + 0.5 - 32;
      if (Math.abs(dx) > 28) continue;
      const top = 46 - Math.abs(dx) / 26 * 9 + (dx / 28) ** 8 * 4;   // rises up to the hands
      const hem = 83 - (dx / 29) ** 2 * 10 + Math.sin(xx * 1.3) * 0.8; // ruffled bottom edge
      if (y < top || y > hem) continue;
      const d = Math.hypot(dx * 0.95, (y - 44) * 1.15);
      const k = d / 4.6;
      P(xx, y, k % 1 < 0.2 ? '#fdfdfd' : bands[Math.floor(k) % bands.length]);
    }
    // Blouse + arms
    R(28, 29, 9, 17, '#f4f1ea');
    [[29,30],[31,30],[33,30],[35,30],[30,31],[34,31],[32,32]].forEach(([a,b]) => P(a, b, ['#e63946','#2a9d8f','#fcbf49'][(a+b)%3]));
    R(27, 44, 11, 2, '#e63946');
    line(28, 31, 15, 38, '#f4f1ea', 2); line(15, 38, 7, 37, '#a86a40', 2);
    line(36, 31, 49, 38, '#f4f1ea', 2); line(49, 38, 57, 37, '#a86a40', 2);
    // Head, hair, flowers
    R(31, 26, 3, 3, '#a86a40');
    E(32.5, 21, 4.6, 5.4, '#b5774a');
    E(32.5, 17.5, 5.4, 3.2, '#16110e');
    R(27, 18, 2, 6, '#16110e'); R(37, 18, 2, 5, '#16110e');
    E(32.5, 13.5, 3.2, 2.4, '#16110e');
    [[36,14,'#e63946'],[37,15,'#e63946'],[36,15,'#ff6b6b'],[38,13,'#fcbf49'],[29,14,'#e63946'],[28,15,'#f77f00'],[37,16,'#2a9d8f']].forEach(([a,b,col]) => P(a, b, col));
    P(31, 21, '#2b1b10'); P(34, 21, '#2b1b10'); R(32, 24, 2, 1, '#c1272d'); P(30, 23, '#c97a55'); P(35, 23, '#c97a55');
    P(28, 22, '#fcbf49'); P(37, 22, '#fcbf49');
    return c;
  },

  // Nurse: scrubs, stethoscope, badge, a soft clinic wall with a red cross.
  nurse() {
    const { c, P, R, E, grad, poly, line, dith } = makeCtx();
    grad(0, 96, ['#e3eef7', '#cfe2f0', '#b8d3e8', '#a6c6df']);
    R(5, 6, 12, 12, '#ffffff'); R(5, 17, 12, 1, '#c5d6e4'); R(9, 8, 4, 8, '#e63946'); R(7, 10, 8, 4, '#e63946');
    // heart-rate line
    const hr = [0,0,0,0,0,-1,1,-5,6,-2,0,0,0,0,0,0,0,0];
    R(44, 8, 16, 10, '#123040');
    for (let i = 0; i < 16; i++) P(44 + i, 13 + (hr[i] || 0) * 0.6, '#5cf08c');
    // Hair (back)
    E(32, 37, 13, 16, '#4a2c1a');
    R(19, 38, 26, 17, '#4a2c1a');
    // Shoulders + scrubs
    E(32, 96, 30, 34, (xx, y) => xx < 22 || xx > 42 ? '#1f7a70' : '#2a9d8f', (xx, y) => y >= 62);
    poly([[26,62],[38,62],[32,74]], '#e0ac83');
    line(26, 62, 32, 74, '#1b6b62', 1); line(38, 62, 32, 74, '#1b6b62', 1);
    R(28, 52, 8, 11, '#e0ac83'); R(28, 52, 8, 2, '#c99470');
    // Face
    E(32, 39, 9.5, 12, '#f0bf96');
    E(32, 30, 11, 6, '#4a2c1a', (xx, y) => y < 33);
    R(22, 30, 3, 14, '#4a2c1a'); R(39, 30, 3, 14, '#4a2c1a');
    R(27, 37, 3, 1, '#4a2c1a'); R(34, 37, 3, 1, '#4a2c1a');
    R(28, 39, 2, 2, '#2b2b2b'); R(34, 39, 2, 2, '#2b2b2b'); P(28, 39, '#ffffff'); P(34, 39, '#ffffff');
    R(31, 42, 2, 1, '#d99a7a');
    R(29, 46, 6, 1, '#b5574a'); P(28, 45, '#b5574a'); P(35, 45, '#b5574a');
    P(26, 44, '#f2a3a0'); P(37, 44, '#f2a3a0');
    // Stethoscope
    line(25, 62, 23, 76, '#4b5560', 2); line(39, 62, 41, 70, '#4b5560', 2);
    line(23, 76, 27, 82, '#4b5560', 2); line(41, 70, 39, 77, '#4b5560', 2);
    E(28, 83, 2.6, 2.6, '#c0c6cc'); P(28, 83, '#ffffff');
    line(25, 62, 27, 58, '#4b5560', 1); line(39, 62, 37, 58, '#4b5560', 1);
    // Badge + pocket pens
    R(42, 74, 8, 5, '#ffffff'); R(43, 75, 3, 3, '#7fb3d5'); R(47, 75, 2, 1, '#123040'); R(47, 77, 2, 1, '#123040');
    R(14, 76, 7, 1, '#1b6b62'); P(16, 73, '#e63946'); R(16, 74, 1, 2, '#e63946'); P(18, 73, '#123040'); R(18, 74, 1, 2, '#123040');
    return c;
  },

  // Graduate: UT Dallas green gown with orange stole, cap and tassel, diploma.
  student() {
    const { c, P, R, E, grad, poly, line, dith } = makeCtx();
    grad(0, 96, ['#7fc4e8', '#9fd3ee', '#c3e4f5', '#e6f4fb']);
    [[8,12,7,2],[44,8,9,2],[50,20,6,2]].forEach(([a,b,w,h]) => { E(a + w / 2, b, w / 2 + 1, 2.2, '#ffffff'); });
    // Confetti
    [[6,30,'#e87500'],[12,42,'#154734'],[55,34,'#e87500'],[58,46,'#fcbf49'],[9,56,'#fcbf49'],[52,58,'#154734'],[4,20,'#154734'],[60,24,'#e87500']].forEach(([a,b,col]) => R(a, b, 2, 1, col));
    // Gown
    E(32, 98, 31, 38, (xx, y) => (xx < 20 || xx > 44) && dith(xx, y, .5) ? '#0f3a2a' : '#154734', (xx, y) => y >= 60);
    // Stole
    poly([[24,60],[29,60],[27,96],[20,96]], '#e87500');
    poly([[35,60],[40,60],[44,96],[37,96]], '#e87500');
    line(24, 60, 20, 96, '#c86400', 1); line(40, 60, 44, 96, '#c86400', 1);
    poly([[28,60],[36,60],[32,68]], '#ffffff');
    // Neck + face
    R(28, 50, 8, 11, '#9c6b45'); R(28, 50, 8, 2, '#8a5c3a');
    E(32, 39, 9.5, 11.5, '#b98257');
    E(32, 31, 10.5, 5, '#1a1a1a', (xx, y) => y < 33);
    R(22, 31, 2, 5, '#1a1a1a'); R(40, 31, 2, 5, '#1a1a1a');
    R(27, 37, 3, 1, '#2b1b10'); R(34, 37, 3, 1, '#2b1b10');
    R(28, 39, 2, 2, '#1a1a1a'); R(34, 39, 2, 2, '#1a1a1a'); P(28, 39, '#ffffff'); P(34, 39, '#ffffff');
    R(31, 42, 2, 1, '#9c6b45');
    R(29, 45, 6, 1, '#6b2e1e'); R(30, 46, 4, 1, '#ffffff');
    // Cap
    R(22, 24, 20, 6, '#1a1a1a');
    poly([[32,12],[56,20],[32,28],[8,20]], '#222222');
    line(8, 20, 32, 28, '#3a3a3a', 1); line(32, 28, 56, 20, '#3a3a3a', 1);
    P(32, 20, '#e87500');
    line(32, 20, 48, 23, '#e87500', 1); line(48, 23, 48, 32, '#e87500', 1); R(47, 32, 3, 4, '#e87500');
    // Diploma
    R(14, 84, 36, 5, '#fbf7ec'); R(14, 84, 36, 1, '#e8dfc8'); E(14, 86.5, 1.5, 2.5, '#e8dfc8'); E(50, 86.5, 1.5, 2.5, '#e8dfc8');
    R(30, 83, 4, 7, '#e87500');
    E(18, 88, 3, 2.4, '#b98257'); E(46, 88, 3, 2.4, '#b98257');
    return c;
  },
};

window.render = (name, scale) => {
  const src = scenes[name]();
  const out = document.createElement('canvas'); out.width = W * scale; out.height = H * scale;
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(src, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
};
