// Resume Game 2.0: a first-person ASCII walk around a small town where
// everyone knows Shaan. The town is a grid map (same idea as a Tiled map); the
// 3D view is drawn with a raycaster, one text character per screen cell.
// What people say lives in content.js.

(() => {
  // ── Settings ───────────────────────────────────────────────────────────
  const MAP_W = 56, MAP_H = 22, ROAD_Y = 11;
  const COLS = 96, ROWS = 40;          // the 3D view, in characters
  const CELL_RATIO = 1.7;              // character cell height / width
  const HORIZON = ROWS / 2;
  const PLANE = 0.66;                  // camera plane, about a 66° field of view
  const K = (COLS / 2) / PLANE / CELL_RATIO; // rows per world unit at distance 1
  const EYE = 0.5;                     // eye height, in wall units
  const MOVE_SPEED = 3.0, TURN_SPEED = 2.3; // per second
  const RADIUS = 0.22;                 // player size, for bumping into things
  const TALK_RANGE = 1.8;
  const MAX_DIST = 40;
  const TYPE_CPS = 70, TEXT_W = 58, TEXT_ROWS = 3;

  const COLORS = {
    bg: '#0c0e13', sky: '#8890a0', grass: '#3f7a46', grass2: '#4f9256', hedge: '#4caf63',
    tree: '#4caf63', trunk: '#8a5a2b', flower: '#ff7eb6', road: '#9c8460', water: '#3d85e0',
    door: '#a0662e', window: '#ffd27a', skin: '#e8c39e', post: '#8a5a2b', wall: '#b8bcc6',
    player: '#ffd23f', dim: '#7c818c', alert: '#ffd23f', minimapBg: '#0c0e13',
  };

  // ── Small helpers ──────────────────────────────────────────────────────
  function hash(x, y, salt = 0) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const rgbOf = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const shadeCache = new Map();
  function shade(hex, f) { // darken a color by f (0..1), cached in 24 steps
    const q = Math.round(Math.max(0, Math.min(1, f)) * 24);
    const key = hex + q;
    let v = shadeCache.get(key);
    if (!v) { const [r, g, b] = rgbOf(hex); const m = q / 24; v = `rgb(${r * m | 0},${g * m | 0},${b * m | 0})`; shadeCache.set(key, v); }
    return v;
  }
  function mix(a, b, t) {
    const A = rgbOf(a), B = rgbOf(b);
    return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
  }
  const fog = d => Math.max(0.14, 1 - d / 24);
  const solidChar = d => d < 2.5 ? '█' : d < 5 ? '▓' : d < 9 ? '▒' : '░';
  const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

  // ── Map ────────────────────────────────────────────────────────────────
  // sign: the name painted on the front of the building, by the door.
  const BUILDINGS = [
    { id: 'utd',    x: 3,  y: 2,  w: 13, h: 5, door: 'bottom', sign: 'UT DALLAS',         color: '#ff8a1f', height: 1.7 },
    { id: 'pac',    x: 19, y: 2,  w: 19, h: 5, door: 'bottom', sign: 'AT&T PAC',          color: '#ff4d6a', height: 2.3 },
    { id: 'studio', x: 40, y: 2,  w: 14, h: 5, door: 'bottom', sign: 'SHAAN.STUDIO',      color: '#f2f2f2', height: 1.5 },
    { id: 'ballet', x: 3,  y: 14, w: 16, h: 5, door: 'top',    sign: 'BALLET FOLKLORICO', color: '#c77dff', height: 1.6 },
    { id: 'tch',    x: 22, y: 14, w: 16, h: 5, door: 'top',    sign: 'TAKE COMMAND',      color: '#2ec4b6', height: 1.9 },
  ];
  const HEDGE_HEIGHT = 1.1;
  const inPond = (x, y) => ((x - 46.5) / 6.2) ** 2 + ((y - 16.5) / 3.2) ** 2 < 1;

  // grid[y][x] = { kind, c (minimap character), b (building) }
  // kinds: grass, road, water, tree, hedge, wall, door
  const grid = [];
  const keep = new Set();
  const key = (x, y) => x + ',' + y;
  const spots = {};
  function clearAround(x, y, r = 1) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) keep.add(key(x + dx, y + dy));
  }

  function buildMap() {
    for (let y = 0; y < MAP_H; y++) {
      grid.push([]);
      for (let x = 0; x < MAP_W; x++) grid[y].push({ kind: 'grass', c: hash(x, y) < 0.03 ? '*' : ' ' });
    }
    for (let x = 0; x < MAP_W; x++) { grid[0][x] = { kind: 'hedge', c: '♣' }; grid[MAP_H - 1][x] = { kind: 'hedge', c: '♣' }; }
    for (let y = 0; y < MAP_H; y++) { grid[y][0] = { kind: 'hedge', c: '♣' }; grid[y][MAP_W - 1] = { kind: 'hedge', c: '♣' }; }
    for (let x = 1; x < MAP_W - 1; x++) { keep.add(key(x, 1)); keep.add(key(x, MAP_H - 2)); }
    for (let y = 1; y < MAP_H - 1; y++) { keep.add(key(1, y)); keep.add(key(MAP_W - 2, y)); }

    for (let x = 1; x < MAP_W - 1; x++) { grid[ROAD_Y][x] = { kind: 'road', c: '░' }; clearAround(x, ROAD_Y); }

    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) {
      if (inPond(x, y)) { grid[y][x] = { kind: 'water', c: '~' }; clearAround(x, y); }
    }

    for (const b of BUILDINGS) {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
        const top = y === b.y, bot = y === b.y + b.h - 1, left = x === b.x, right = x === b.x + b.w - 1;
        const c = top && left ? '┌' : top && right ? '┐' : bot && left ? '└' : bot && right ? '┘'
          : top || bot ? '─' : left || right ? '│' : ' ';
        grid[y][x] = { kind: 'wall', c, b };
        clearAround(x, y);
      }
      const label = b.sign.length <= b.w - 2 ? b.sign : b.sign.split(' ')[0];
      const lx = b.x + Math.floor((b.w - label.length) / 2), ly = b.y + Math.floor(b.h / 2);
      [...label].forEach((ch, i) => { grid[ly][lx + i].c = ch; });

      const dx = b.x + Math.floor(b.w / 2);
      const dy = b.door === 'bottom' ? b.y + b.h - 1 : b.y;
      grid[dy][dx] = { kind: 'door', c: '▒', b };
      const step = b.door === 'bottom' ? 1 : -1;
      for (let y = dy + step; y !== ROAD_Y; y += step) { grid[y][dx] = { kind: 'road', c: '░' }; clearAround(dx, y); }
      spots[b.id] = { x: dx + 2, y: dy + step * 2 };
    }

    spots.sign = { x: 27, y: ROAD_Y - 1 };
    spots.mailbox = { x: 39, y: ROAD_Y + 2 };
    spots.v1 = { x: MAP_W - 3, y: MAP_H - 2 };
    spots.start = { x: 29, y: ROAD_Y };
    for (const s of Object.values(spots)) clearAround(s.x, s.y);

    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) {
      if (!keep.has(key(x, y)) && grid[y][x].kind === 'grass' && hash(x, y, 7) < 0.16) grid[y][x] = { kind: 'tree', c: '♣' };
    }
  }

  const cellAt = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) ? { kind: 'hedge' } : grid[y][x];
  const blocksRay = cell => cell.kind === 'wall' || cell.kind === 'door' || cell.kind === 'hedge';
  const blocksWalk = cell => cell.kind !== 'grass' && cell.kind !== 'road';

  // ── State ──────────────────────────────────────────────────────────────
  const people = [];
  const trees = [];
  const player = { x: 0, y: 0, a: 0 };
  let mode = 'title';
  let talk = null;
  let finaleShown = false;
  let bumpLock = null;
  let showMap = true;
  const held = { fwd: 0, back: 0, left: 0, right: 0, strafeL: 0, strafeR: 0 };

  function setup() {
    buildMap();
    for (const p of window.RESUME.people) {
      const s = spots[p.spot];
      if (!s) { console.warn('No spot named', p.spot); continue; }
      const shape = p.spot === 'sign' ? 'sign' : p.spot === 'mailbox' ? 'mailbox' : 'person';
      const size = { person: [0.68, 0.38], sign: [0.75, 0.75], mailbox: [0.65, 0.38] }[shape];
      people.push({ ...p, x: s.x, y: s.y, sx: s.x + 0.5, sy: s.y + 0.5, met: false, shape, height: size[0], width: size[1] });
    }
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      if (grid[y][x].kind === 'tree') trees.push({ sx: x + 0.5, sy: y + 0.5, shape: 'tree', height: 1.5 + hash(x, y, 3) * 0.5, width: 0.95 });
    }
    player.x = spots.start.x + 0.5; player.y = spots.start.y + 0.5; player.a = -Math.PI / 2; // facing north
  }

  // ── Dialogue ───────────────────────────────────────────────────────────
  function wrap(text) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) {
      if (line && (line + ' ' + word).length > TEXT_W) { out.push(line); line = word; }
      else line = line ? line + ' ' + word : word;
    }
    if (line) out.push(line);
    return out;
  }
  function startTalk(who) {
    const pages = [];
    for (const line of who.lines) {
      const rows = wrap(line);
      for (let i = 0; i < rows.length; i += TEXT_ROWS) pages.push(rows.slice(i, i + TEXT_ROWS));
    }
    talk = { who, pages, page: 0, startedAt: performance.now() };
  }
  const pageLength = () => talk.pages[talk.page].join('').length;
  const shownChars = now => Math.min(pageLength(), Math.floor((now - talk.startedAt) / 1000 * TYPE_CPS));
  const pageDone = () => talk && shownChars(performance.now()) >= pageLength();
  const onLastPage = () => talk && talk.page === talk.pages.length - 1;

  function advance() {
    if (!talk) return;
    if (!pageDone()) { talk.startedAt = performance.now() - pageLength() / TYPE_CPS * 1000 - 1; return; }
    if (!onLastPage()) { talk.page++; talk.startedAt = performance.now(); return; }
    endTalk();
  }
  function endTalk() {
    const who = talk.who;
    talk = null;
    if (people.includes(who)) who.met = true;
    if (!finaleShown && people.every(p => p.met)) { finaleShown = true; startTalk(window.RESUME.finale); }
  }

  // ── Movement ───────────────────────────────────────────────────────────
  const dist = (p, x, y) => Math.hypot(p.sx - x, p.sy - y);
  function personNear(x, y) { return people.find(p => dist(p, x, y) < 0.5 + RADIUS); }
  function wallNear(x, y) {
    for (const [ox, oy] of [[-RADIUS, -RADIUS], [RADIUS, -RADIUS], [-RADIUS, RADIUS], [RADIUS, RADIUS]]) {
      if (blocksWalk(cellAt(Math.floor(x + ox), Math.floor(y + oy)))) return true;
    }
    return false;
  }
  function tryStep(nx, ny) {
    const p = personNear(nx, ny);
    if (p) { if (bumpLock !== p) { bumpLock = p; startTalk(p); } return false; }
    if (wallNear(nx, ny)) return false;
    player.x = nx; player.y = ny;
    return true;
  }

  function update(dt) {
    if (mode === 'title') { player.a += dt * 0.15; return; }
    if (bumpLock && dist(bumpLock, player.x, player.y) > 1.3) bumpLock = null;
    if (talk) { frameTalker(dt); return; }
    player.a += (held.right - held.left) * TURN_SPEED * dt;
    const fwd = (held.fwd - held.back) * MOVE_SPEED * dt;
    const side = (held.strafeR - held.strafeL) * MOVE_SPEED * 0.8 * dt;
    if (!fwd && !side) return;
    const cos = Math.cos(player.a), sin = Math.sin(player.a);
    const mx = cos * fwd - sin * side, my = sin * fwd + cos * side;
    // Move one axis at a time so you slide along walls instead of sticking.
    tryStep(player.x + mx, player.y);
    tryStep(player.x, player.y + my);
  }

  // While someone's talking, ease back to a comfortable distance and turn to
  // face them, so they're fully in view instead of filling the screen.
  const TALK_DIST = 1.7;
  function frameTalker(dt) {
    const p = talk.who;
    if (p.sx === undefined) return; // the narrator isn't standing anywhere
    const dx = player.x - p.sx, dy = player.y - p.sy, d = Math.hypot(dx, dy);
    if (d < TALK_DIST && d > 0.01) {
      const nd = d + Math.min(TALK_DIST - d, dt * 3);
      const nx = p.sx + dx / d * nd, ny = p.sy + dy / d * nd;
      if (!wallNear(nx, ny)) { player.x = nx; player.y = ny; }
    }
    let diff = Math.atan2(p.sy - player.y, p.sx - player.x) - player.a;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.a += diff * Math.min(1, dt * 8);
  }

  // The person you're looking at and close to, if any.
  function target() {
    let best = null, bestD = TALK_RANGE;
    for (const p of people) {
      const d = dist(p, player.x, player.y);
      if (d >= bestD) continue;
      let diff = Math.atan2(p.sy - player.y, p.sx - player.x) - player.a;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) < 0.55) { best = p; bestD = d; }
    }
    return best;
  }

  function press() {
    if (mode === 'title') { mode = 'play'; player.a = -Math.PI / 2; return; }
    if (talk) { advance(); return; }
    const t = target();
    if (t) startTalk(t);
  }

  // ── Input ──────────────────────────────────────────────────────────────
  const KEYS = {
    w: 'fwd', ArrowUp: 'fwd', s: 'back', ArrowDown: 'back',
    a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right',
    q: 'strafeL', e: 'strafeR',
  };
  const keyName = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  window.addEventListener('keydown', e => {
    const k = keyName(e);
    if (KEYS[k]) {
      e.preventDefault();
      if (mode === 'title') { press(); return; }
      held[KEYS[k]] = 1;
      return;
    }
    if (e.repeat) return;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); press(); }
    else if (k === 'Escape' && talk) endTalk();
    else if (k === 'o') openLink();
    else if (k === 'm') showMap = !showMap;
  });
  window.addEventListener('keyup', e => { const k = KEYS[keyName(e)]; if (k) held[k] = 0; });
  window.addEventListener('blur', () => { for (const k in held) held[k] = 0; });

  document.querySelectorAll('[data-hold]').forEach(btn => {
    const k = btn.dataset.hold;
    btn.addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'title') { press(); return; } held[k] = 1; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => { held[k] = 0; }));
  });
  const aBtn = document.querySelector('[data-action="a"]');
  if (aBtn) aBtn.addEventListener('pointerdown', e => { e.preventDefault(); press(); });

  function openLink() {
    if (talk && onLastPage() && pageDone() && talk.who.link) window.open(talk.who.link.url, '_blank', 'noopener');
  }

  // ── Rendering the 3D view ──────────────────────────────────────────────
  const chars = new Array(COLS * ROWS).fill(' ');
  const colors = new Array(COLS * ROWS).fill(COLORS.bg);
  const zbuf = new Float32Array(COLS);
  const hitBuilding = new Array(COLS); // which building each column's ray hit
  const setCell = (c, r, ch, color) => { if (c >= 0 && c < COLS && r >= 0 && r < ROWS) { chars[r * COLS + c] = ch; colors[r * COLS + c] = color; } };

  function floorCell(fx, fy, d, now) {
    const cell = cellAt(Math.floor(fx), Math.floor(fy));
    const f = fog(d);
    if (cell.kind === 'road') return [d < 7 ? '▒' : '░', shade(COLORS.road, f * 0.8)];
    if (cell.kind === 'water') {
      const t = Math.floor(now / 500);
      return [hash(Math.floor(fx * 3) + t, Math.floor(fy * 2)) < 0.3 ? '≈' : '~', shade(COLORS.water, f)];
    }
    const r = hash(Math.floor(fx * 3), Math.floor(fy * 3), 1);
    if (cell.c === '*' && d < 6 && hash(Math.floor(fx * 5), Math.floor(fy * 5), 4) < 0.1) return ['*', shade(COLORS.flower, f)];
    if (r < 0.28) return [d < 6 ? ',' : '.', shade(COLORS.grass2, f)];
    if (r < 0.55) return ['.', shade(COLORS.grass, f * 0.85)];
    return [' ', COLORS.bg];
  }

  function castColumn(c, dirX, dirY, planeX, planeY, now) {
    const camX = 2 * (c + 0.5) / COLS - 1;
    const rx = dirX + planeX * camX, ry = dirY + planeY * camX;
    let mx = Math.floor(player.x), my = Math.floor(player.y);
    const ddx = Math.abs(1 / rx), ddy = Math.abs(1 / ry);
    const stepX = rx < 0 ? -1 : 1, stepY = ry < 0 ? -1 : 1;
    let sdx = (rx < 0 ? player.x - mx : mx + 1 - player.x) * ddx;
    let sdy = (ry < 0 ? player.y - my : my + 1 - player.y) * ddy;
    let side = 0, cell = null, d = MAX_DIST;
    for (let i = 0; i < 120; i++) {
      if (sdx < sdy) { sdx += ddx; mx += stepX; side = 0; } else { sdy += ddy; my += stepY; side = 1; }
      cell = cellAt(mx, my);
      if (blocksRay(cell)) { d = side === 0 ? sdx - ddx : sdy - ddy; break; }
      if (sdx > MAX_DIST && sdy > MAX_DIST) { cell = null; break; }
    }
    d = Math.max(d, 0.05);
    zbuf[c] = cell ? d : MAX_DIST;
    hitBuilding[c] = cell && cell.b;

    const h = cell ? (cell.b ? cell.b.height : HEDGE_HEIGHT) : 0;
    const top = HORIZON - (h - EYE) * K / d;
    const bottom = HORIZON + EYE * K / d;
    const wallX = side === 0 ? player.y + d * ry : player.x + d * rx; // where along the wall the ray hit
    const frac = wallX - Math.floor(wallX);
    const f = fog(d) * (side === 1 ? 1 : 0.72);

    for (let r = 0; r < ROWS; r++) {
      const rc = r + 0.5;
      if (cell && rc >= top && rc <= bottom) {
        const v = (bottom - rc) / (bottom - top) * h; // height up the wall
        if (cell.kind === 'hedge') {
          setCell(c, r, pick(['♣', '%', '&', '♣', '#'], hash(Math.floor(wallX * 4), Math.floor(v * 5), mx + my)), shade(COLORS.hedge, f * (0.75 + hash(Math.floor(wallX * 4), Math.floor(v * 5)) * 0.25)));
        } else if (cell.kind === 'door' && v < 0.8 && frac > 0.15 && frac < 0.85) {
          setCell(c, r, v < 0.04 ? '▀' : '▒', shade(COLORS.door, f));
        } else if (cell.kind === 'wall' && frac > 0.34 && frac < 0.66 && v > 0.5 && v < 0.74 && hash(mx, my, 9) < 0.7) {
          setCell(c, r, d < 5 ? '▓' : '▒', shade(COLORS.window, f));
        } else if (v > h - 0.06) {
          setCell(c, r, '▀', shade(cell.b ? cell.b.color : COLORS.hedge, f));
        } else {
          setCell(c, r, solidChar(d), shade(cell.b ? cell.b.wallColor : COLORS.hedge, f));
        }
      } else if (rc > HORIZON) {
        const fd = EYE * K / (rc - HORIZON);
        const [ch, col] = floorCell(player.x + rx * fd, player.y + ry * fd, fd, now);
        setCell(c, r, ch, col);
      } else {
        const ang = Math.atan2(ry, rx);
        const s = hash(Math.floor((ang + Math.PI) * 80), r, 3);
        setCell(c, r, s < 0.035 && r < HORIZON - 2 ? (s < 0.008 ? '*' : '·') : ' ', COLORS.sky);
      }
    }
  }

  // Each building's name, written in one line across the front, above the door.
  function drawSigns(dirX, dirY, planeX, planeY) {
    const invDet = 1 / (planeX * dirY - dirX * planeY);
    for (const b of BUILDINGS) {
      const fy = b.door === 'bottom' ? b.y + b.h : b.y;
      if (b.door === 'bottom' ? player.y <= fy : player.y >= fy) continue; // looking at the back
      const dx = b.x + b.w / 2 - player.x, dy = fy - player.y;
      const tx = invDet * (dirY * dx - dirX * dy), ty = invDet * (-planeY * dx + planeX * dy);
      if (ty < 0.3 || ty > 22) continue;
      const cx = Math.round((COLS / 2) * (1 + tx / ty) - 0.5);
      const row = Math.round(HORIZON + EYE * K / ty - (b.height - 0.3) * K / ty - 0.5);
      const x0 = cx - Math.floor(b.sign.length / 2);
      const col = ty < 10 ? b.color : shade(b.color, fog(ty) + 0.25);
      [...b.sign].forEach((ch, i) => {
        const c = x0 + i;
        if (c >= 0 && c < COLS && hitBuilding[c] === b && Math.abs(zbuf[c] - ty) < 6) setCell(c, row, ch, col);
      });
    }
  }

  function shapeCell(s, u, v, d) {
    const f = fog(d), ch = solidChar(d);
    if (s.shape === 'tree') {
      if (((u - 0.5) / 0.48) ** 2 + ((v - 0.36) / 0.36) ** 2 <= 1) {
        const r = hash(Math.floor(u * 8), Math.floor(v * 10), Math.floor(s.sx * 7 + s.sy));
        return [pick(['♣', '%', '&', '♣', '#'], r), shade(COLORS.tree, f * (0.6 + r * 0.4))];
      }
      if (v > 0.68 && Math.abs(u - 0.5) < 0.08) return [ch, shade(COLORS.trunk, f)];
      return null;
    }
    if (s.shape === 'sign') {
      if (v >= 0.08 && v < 0.52 && Math.abs(u - 0.5) < 0.48) return [v < 0.14 ? '▀' : ch, shade(s.color, f)];
      if (v >= 0.52 && Math.abs(u - 0.5) < 0.06) return [ch, shade(COLORS.post, f)];
      return null;
    }
    if (s.shape === 'mailbox') {
      if (v >= 0.25 && v < 0.6 && Math.abs(u - 0.5) < 0.36) return [ch, shade(s.color, f)];
      if (v >= 0.15 && v < 0.35 && u > 0.78 && u < 0.88) return [ch, shade('#ff4d6a', f)];
      if (v >= 0.6 && Math.abs(u - 0.5) < 0.07) return [ch, shade(COLORS.post, f)];
      return null;
    }
    // person
    if (((u - 0.5) / 0.2) ** 2 + ((v - 0.12) / 0.11) ** 2 <= 1) return [ch, shade(COLORS.skin, f)];
    if (v >= 0.24 && v < 0.66 && Math.abs(u - 0.5) < 0.33) return [ch, shade(s.color, f)];
    if (v >= 0.66 && (Math.abs(u - 0.37) < 0.09 || Math.abs(u - 0.63) < 0.09)) return [ch, shade(s.color, f * 0.6)];
    return null;
  }

  function drawSprites(dirX, dirY, planeX, planeY, now) {
    const invDet = 1 / (planeX * dirY - dirX * planeY);
    const list = [...trees, ...people]
      .map(s => {
        const dx = s.sx - player.x, dy = s.sy - player.y;
        return { s, tx: invDet * (dirY * dx - dirX * dy), ty: invDet * (-planeY * dx + planeX * dy) };
      })
      .filter(o => o.ty > 0.15 && o.ty < MAX_DIST)
      .sort((a, b) => b.ty - a.ty);
    const labels = [];
    for (const { s, tx, ty } of list) {
      const screenX = (COLS / 2) * (1 + tx / ty);
      const hRows = s.height * K / ty;
      const bottom = HORIZON + EYE * K / ty;
      const top = bottom - hRows;
      const wCols = s.width * (COLS / 2) / (PLANE * ty);
      const left = screenX - wCols / 2;
      const c0 = Math.max(0, Math.floor(left)), c1 = Math.min(COLS - 1, Math.ceil(left + wCols));
      let visible = false;
      for (let c = c0; c <= c1; c++) {
        if (ty >= zbuf[c]) continue;
        const u = (c + 0.5 - left) / wCols;
        if (u < 0 || u > 1) continue;
        for (let r = Math.max(0, Math.floor(top)); r <= Math.min(ROWS - 1, Math.ceil(bottom)); r++) {
          const v = (r + 0.5 - top) / hRows;
          if (v < 0 || v > 1) continue;
          const cellv = shapeCell(s, u, v, ty);
          if (cellv) { setCell(c, r, cellv[0], cellv[1]); visible = true; }
        }
      }
      if (visible && s.name) {
        const cx = Math.round(screenX - 0.5);
        labels.push({ s, cx, top, ty });
      }
    }
    // Name tags and "!" go on last so nothing covers them.
    const blink = Math.floor(now / 450) % 2 === 0;
    for (const { s, cx, top, ty } of labels) {
      const row = Math.floor(top) - 1;
      if (ty < 9) {
        const tag = `${s.char} ${s.name}`;
        const x0 = Math.round(cx - tag.length / 2 + 0.5);
        [...tag].forEach((ch, i) => setCell(x0 + i, row, ch, ty < 4 ? s.color : shade(s.color, 0.7)));
        if (!s.met && blink) setCell(cx, row - 1, '!', COLORS.alert);
      } else if (!s.met && blink) setCell(cx, row, '!', COLORS.alert);
    }
  }

  function drawMinimap() {
    const MW = 25, MH = 11;
    const x0 = COLS - MW - 2, y0 = 1;
    const cx = Math.floor(player.x), cy = Math.floor(player.y);
    for (let j = -1; j <= MH; j++) for (let i = -1; i <= MW; i++) {
      const c = x0 + i, r = y0 + j;
      if (i === -1 || i === MW || j === -1 || j === MH) {
        const ch = (i === -1 || i === MW) && (j === -1 || j === MH) ? (j === -1 ? (i === -1 ? '┌' : '┐') : (i === -1 ? '└' : '┘')) : (i === -1 || i === MW ? '│' : '─');
        setCell(c, r, ch, '#5a606c');
        continue;
      }
      const mx = cx - Math.floor(MW / 2) + i, my = cy - Math.floor(MH / 2) + j;
      const cell = cellAt(mx, my);
      let ch = ' ', col = COLORS.dim;
      if (mx < 0 || my < 0 || mx >= MAP_W || my >= MAP_H) ch = ' ';
      else if (cell.kind === 'hedge' || cell.kind === 'tree') { ch = '♣'; col = shade(COLORS.tree, 0.7); }
      else if (cell.kind === 'water') { ch = '~'; col = COLORS.water; }
      else if (cell.kind === 'road') { ch = '░'; col = shade(COLORS.road, 0.6); }
      else if (cell.kind === 'door') { ch = '▒'; col = COLORS.door; }
      else if (cell.kind === 'wall') { ch = cell.c; col = /[A-Z&.]/.test(cell.c) ? cell.b.color : COLORS.wall; }
      else if (cell.kind === 'grass') { ch = '·'; col = shade(COLORS.grass, 0.5); }
      setCell(c, r, ch, col);
    }
    for (const p of people) {
      const i = p.x - cx + Math.floor(MW / 2), j = p.y - cy + Math.floor(MH / 2);
      if (i >= 0 && i < MW && j >= 0 && j < MH) setCell(x0 + i, y0 + j, p.char, p.met ? shade(p.color, 0.6) : p.color);
    }
    const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    const oct = ((Math.round(player.a / (Math.PI / 4)) % 8) + 8) % 8;
    setCell(x0 + Math.floor(MW / 2), y0 + Math.floor(MH / 2), arrows[oct], COLORS.player);
    const label = ' MAP (M) ';
    [...label].forEach((ch, i) => setCell(x0 + 1 + i, y0 - 1, ch, COLORS.dim));
  }

  const TITLE_ART = [
    ' ___  ___  ___  _   _  __  __  ___ ',
    '| _ \\| __|/ __|| | | ||  \\/  || __|',
    '|   /| _| \\__ \\| |_| || |\\/| || _| ',
    '|_|_\\|___||___/ \\___/ |_|  |_||___|',
  ];
  function drawTitle(now) {
    const lines = [...TITLE_ART, '', 'G A M E   2 . 0', '', 'A tiny town where everyone knows Shaan.', '', Math.floor(now / 550) % 2 ? '' : '[ press SPACE or tap to start ]'];
    const y0 = 9;
    const boxW = 44;
    const bx = Math.floor((COLS - boxW) / 2);
    for (let r = y0 - 1; r <= y0 + lines.length; r++) for (let c = bx; c < bx + boxW; c++) setCell(c, r, ' ', COLORS.bg);
    lines.forEach((line, i) => {
      const x0 = Math.floor((COLS - line.length) / 2);
      const col = i < TITLE_ART.length ? COLORS.player : i === lines.length - 1 ? '#e6e6e6' : COLORS.dim;
      [...line].forEach((ch, j) => setCell(x0 + j, y0 + i, ch, col));
    });
  }

  // ── Canvas + panel ─────────────────────────────────────────────────────
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const panel = document.querySelector('.panel');
  const elWho = panel.querySelector('.who'), elText = panel.querySelector('.text');
  const elLink = panel.querySelector('.link'), elMore = panel.querySelector('.more'), elKeys = panel.querySelector('.keys');
  const CONTROLS = window.matchMedia('(pointer: coarse)').matches ? '▲▼ walk · ↺↻ turn · A talk' : 'WASD or ARROWS to move · SPACE to talk · M map';
  let cw = 7, ch = 12;

  function resize() {
    const pad = document.querySelector('.pad');
    const padH = pad && getComputedStyle(pad).display !== 'none' ? pad.offsetHeight + 12 : 0;
    const availW = window.innerWidth - 16, availH = window.innerHeight - padH - 20;
    // The panel's font scales with the view, so solve for both at once.
    cw = Math.max(3, Math.min(availW / COLS, availH / (ROWS * CELL_RATIO + 27)));
    ch = cw * CELL_RATIO;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = COLS * cw + 'px';
    canvas.style.height = ROWS * ch + 'px';
    canvas.width = Math.round(COLS * cw * dpr);
    canvas.height = Math.round(ROWS * ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    panel.style.width = COLS * cw + 'px';
    panel.style.fontSize = Math.max(10, cw * COLS / 64 / 0.6) + 'px';
  }
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointerdown', () => press());
  panel.addEventListener('pointerdown', e => { if (!e.target.closest('a')) press(); });

  function setText(el, s) { if (el.textContent !== s) el.textContent = s; }

  function drawPanel(now) {
    if (mode === 'title') {
      setText(elWho, 'RESUME GAME 2.0'); elWho.style.color = COLORS.player;
      setText(elText, 'Walk around town and talk to everyone to read Shaan\'s resume.');
      elLink.hidden = true; setText(elMore, ''); setText(elKeys, CONTROLS);
      return;
    }
    if (!talk) {
      const met = people.filter(p => p.met).length;
      const t = target();
      setText(elWho, `People met: ${met} of ${people.length}`);
      elWho.style.color = met === people.length ? COLORS.player : COLORS.dim;
      setText(elText, (t ? `${t.char} ${t.name} is right in front of you. Press SPACE (or A) to talk.`
        : 'Look for anyone with a ! over their head, then walk up to them.'));
      elLink.hidden = true; setText(elMore, ''); setText(elKeys, CONTROLS);
      return;
    }
    const who = talk.who;
    setText(elKeys, '');
    setText(elWho, `${who.char} ${who.name}`); elWho.style.color = who.color;
    let left = shownChars(now);
    setText(elText, talk.pages[talk.page].map(row => { const s = row.slice(0, Math.max(0, left)); left -= row.length; return s; }).join('\n'));
    const done = left >= 0 && pageDone();
    if (done && onLastPage() && who.link) {
      elLink.hidden = false; elLink.href = who.link.url; setText(elLink, `[O] open ${who.link.label} ↗`); elLink.style.color = who.color;
    } else elLink.hidden = true;
    setText(elMore, !done ? '' : onLastPage() ? 'close ■' : 'next ▼');
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);

    const dirX = Math.cos(player.a), dirY = Math.sin(player.a);
    const planeX = -dirY * PLANE, planeY = dirX * PLANE;
    for (let c = 0; c < COLS; c++) castColumn(c, dirX, dirY, planeX, planeY, now);
    drawSigns(dirX, dirY, planeX, planeY);
    drawSprites(dirX, dirY, planeX, planeY, now);
    if (mode === 'title') drawTitle(now);
    else if (showMap) drawMinimap();

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, COLS * cw, ROWS * ch);
    ctx.font = `${(ch * 0.82).toFixed(1)}px "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let style = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (chars[i] === ' ') continue;
      if (colors[i] !== style) { style = colors[i]; ctx.fillStyle = style; }
      ctx.fillText(chars[i], (c + 0.5) * cw, (r + 0.55) * ch);
    }
    drawPanel(now);
    requestAnimationFrame(frame);
  }

  for (const b of BUILDINGS) b.wallColor = mix(b.color, COLORS.wall, 0.55);
  setup();
  resize();
  requestAnimationFrame(frame);
  // Handy for testing in the browser console.
  window.__game = { player, people, spots, grid, press, setMode: m => { mode = m; }, held };
})();
