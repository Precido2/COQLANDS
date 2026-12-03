// ---------- town: a planned grid of streets, house lots, parks and institutions ----------
// The town is a fixed grid of blocks. Each block is either a park, an institution,
// or four house lots. Gaps between blocks are roads. Everything here is deterministic.
const TOWN = { x0: 1400, y0: 2100, cols: 10, rows: 10, bw: 300, bh: 220, gap: 40 };
const STEP_X = TOWN.bw + TOWN.gap, STEP_Y = TOWN.bh + TOWN.gap;
const TOWN_W = TOWN.cols * STEP_X - TOWN.gap, TOWN_H = TOWN.rows * STEP_Y - TOWN.gap;
const TOWN_CELLS = {
  x0: Math.floor(TOWN.x0 / CELL), x1: Math.floor((TOWN.x0 + TOWN_W - 1) / CELL),
  y0: Math.floor(TOWN.y0 / CELL), y1: Math.floor((TOWN.y0 + TOWN_H - 1) / CELL),
};

// Institutions: block position (column, row), the sign, and the keeper's service type.
const INSTITUTIONS = {
  townhall: { c: 4, r: 4, title: 'Town Hall',      keeper: 'townhall', sign: 'TOWN HALL' },
  townbank: { c: 2, r: 2, title: 'Hay & Coin Bank', keeper: 'bank',     sign: 'BANK' },
  market:   { c: 7, r: 4, title: 'Market',          keeper: 'shop',     sign: 'MARKET' },
  library:  { c: 2, r: 7, title: 'Library',         keeper: 'library',  sign: 'LIBRARY' },
  post:     { c: 7, r: 7, title: 'Post Office',     keeper: 'post',     sign: 'POST' },
  clinic:   { c: 5, r: 1, title: 'Clinic',          keeper: 'clinic',   sign: 'CLINIC' },
  police:   { c: 8, r: 2, title: 'Police Station',  keeper: 'police',   sign: 'POLICE' },
};
const PARKS = [[1, 5], [9, 5], [5, 6], [3, 0], [7, 9]];
const INST_AT = {}, PARK_AT = {};
for (const id in INSTITUTIONS) INST_AT[INSTITUTIONS[id].c + ',' + INSTITUTIONS[id].r] = id;
for (const [c, r] of PARKS) PARK_AT[c + ',' + r] = true;

const INST_STYLE = {
  townhall: { wall: '#f3ead2', roof: '#8e3b4a', door: '#5a3a22', pediment: true, columns: true, flag: '#ffd76a' },
  townbank: { wall: '#dfe7ef', roof: '#4a5a6a', door: '#2b3642', columns: true },
  market:   { wall: '#f6e2b0', roof: '#d9822b', door: '#7a4f2b', awning: true },
  library:  { wall: '#e9dcc0', roof: '#5f3d7a', door: '#4a2f1a', pediment: true },
  post:     { wall: '#f4e0d8', roof: '#c4453c', door: '#7a2e3a', flag: '#c4453c' },
  clinic:   { wall: '#f5f8fb', roof: '#e2475f', door: '#3a5a6a' },
  police:   { wall: '#cfdbe8', roof: '#2e4a70', door: '#1f3142', flag: '#2e4a70' },
};

function drawCivic(c, L, id) {
  const S = INST_STYLE[id], W = 250, H = 118, sign = INSTITUTIONS[id].sign;
  shadowE(c, W / 2 + 12, 12, 0.2);
  rct(c, -W / 2, -H, W, H, S.wall);
  rct(c, -W / 2, -H * 0.22, W, H * 0.22, shade(S.wall, -0.12));
  rct(c, -W / 2 - 8, -H - 20, W + 16, 20, S.roof);
  rct(c, -W / 2 - 8, -H - 20, W + 16, 4, shade(S.roof, 0.22));
  if (S.pediment) poly(c, shade(S.roof, 0.06), [-W / 2 + 6, -H - 20, 0, -H - 50, W / 2 - 6, -H - 20]);
  if (S.columns) for (let i = 0; i < 4; i++) rct(c, -W / 2 + 14 + i * (W - 40) / 3, -H * 0.9, 9, H * 0.7, '#fbf7ee');
  const glass = nightLevel > 0.3 ? '#ffd873' : '#9fd3ef';
  for (let i = 0; i < 4; i++) {
    const wx = -W / 2 + 22 + i * (W - 44) / 3;
    if (Math.abs(wx) < 18) continue;
    rct(c, wx - 8, -H * 0.66, 16, 20, glass);
  }
  rct(c, -13, -H * 0.42, 26, H * 0.42, S.door);
  if (S.awning) for (let i = 0; i < 5; i++) rct(c, -W / 2 + 10 + i * 10, -H * 0.5, 10, 8, i % 2 ? '#f6e27a' : S.roof);
  rct(c, -W / 2 + 30, -H + 10, W - 60, 22, '#fbf7ee');
  c.fillStyle = '#2b2b2b'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center';
  c.fillText(sign, 0, -H + 26);
  c.textAlign = 'start';
  if (S.flag) {
    line(c, '#4a3a2a', 2, [W / 2 + 18, -H - 20, W / 2 + 18, -H - 70]);
    poly(c, S.flag, [W / 2 + 18, -H - 70, W / 2 + 40, -H - 62, W / 2 + 18, -H - 54]);
  }
  if (nightLevel > 0.3) addLight(L.x, L.y - H * 0.5, 110, '255,216,120', 0.45);
}

for (const id in INSTITUTIONS) {
  lm(id, 260, 170, L => {
    lmRect(L, 0, 0, 256, 150);
    lmPart(L, 0, 0, (c, t, LL) => drawCivic(c, LL, id));
  });
}

// ----- geometry -----
function blockOrigin(c, r) { return { x: TOWN.x0 + c * STEP_X, y: TOWN.y0 + r * STEP_Y }; }
function inTown(x, y) { return x >= TOWN.x0 && x < TOWN.x0 + TOWN_W && y >= TOWN.y0 && y < TOWN.y0 + TOWN_H; }
function onRoad(x, y) {
  if (!inTown(x, y)) return false;
  const lx = (x - TOWN.x0) % STEP_X, ly = (y - TOWN.y0) % STEP_Y;
  return lx >= TOWN.bw || ly >= TOWN.bh;
}

// Filled once, the first time anything asks about a town cell.
let townByCell = null;
const INSTITUTION_POS = {};   // id -> the spot just in front of its door
const PARK_POS = [];          // park spots, used for gardeners

function makeLotHouse(x, y, seed) {
  const h = makeHouse(x, y, seed);
  const w = Math.min(h.w, 124);
  h.w = w; h.fw = w + 30;
  h.rects = [{ x, y, w, d: h.d }];
  h.look.wide = w > 110;
  return h;
}

function ensureTown() { if (!townByCell) buildTown(); }

function buildTown() {
  townByCell = new Map();
  const put = s => {
    const k = Math.floor(s.x / CELL) * 100 + Math.floor(s.y / CELL);
    if (!townByCell.has(k)) townByCell.set(k, []);
    townByCell.get(k).push(s);
  };
  for (let r = 0; r < TOWN.rows; r++) for (let c = 0; c < TOWN.cols; c++) {
    const o = blockOrigin(c, r), key = c + ',' + r;
    if (INST_AT[key]) {
      const id = INST_AT[key];
      const x = o.x + TOWN.bw / 2, y = o.y + TOWN.bh - 14;
      const L = makeLandmark(id, x, y, c * 31 + r * 17 + 5, biomeAt(x, y));
      if (L) put(L);
      INSTITUTION_POS[id] = { x, y: y + 16 };
      continue;
    }
    if (PARK_AT[key]) {
      const x = o.x + TOWN.bw / 2, y = o.y + TOWN.bh / 2 + 40;
      const L = makeLandmark('fountain', x, y, c * 13 + r * 29 + 3, biomeAt(x, y));
      if (L) put(L);
      PARK_POS.push({ x, y: y + 14 });
      continue;
    }
    for (let iy = 0; iy < 2; iy++) for (let ix = 0; ix < 2; ix++) {
      const x = o.x + 75 + ix * 150, y = o.y + iy * 110 + 96;
      if (dist(x, y, SPAWN.x, SPAWN.y) < 190) continue;          // keep the town square open
      if (hash(c * 13 + r * 7 + ix * 3 + iy * 5 + 91) > 0.72) continue;   // some lots stay empty
      const h = makeLotHouse(x, y, c * 101 + r * 37 + ix * 11 + iy * 5 + 7);
      if (footprintClear(x, y, h.fw, h.fd)) put(h);
    }
  }
}

function townCellList(cx, cy) {
  ensureTown();
  return townByCell.get(cx * 100 + cy) || NO_STRUCTS;
}

function nearestPark(x, y) {
  ensureTown();
  let best = null, bd = 1e9;
  for (const p of PARK_POS) { const d = dist(x, y, p.x, p.y); if (d < bd) { bd = d; best = p; } }
  return best;
}

// Roads are drawn under everything; props never grow on them.
function drawRoads(x0, x1, y0, y1) {
  const tx0 = Math.max(x0, TOWN.x0), tx1 = Math.min(x1, TOWN.x0 + TOWN_W);
  const ty0 = Math.max(y0, TOWN.y0), ty1 = Math.min(y1, TOWN.y0 + TOWN_H);
  if (tx0 >= tx1 || ty0 >= ty1) return;
  const c = ctx, g = TOWN.gap;
  c.fillStyle = '#9d9383';
  for (let i = 0; i < TOWN.cols - 1; i++) {
    const x = TOWN.x0 + i * STEP_X + TOWN.bw;
    if (x + g < tx0 || x > tx1) continue;
    c.fillRect(x, ty0, g, ty1 - ty0);
  }
  for (let j = 0; j < TOWN.rows - 1; j++) {
    const y = TOWN.y0 + j * STEP_Y + TOWN.bh;
    if (y + g < ty0 || y > ty1) continue;
    c.fillRect(tx0, y, tx1 - tx0, g);
  }
  c.fillStyle = '#f3e6b8';
  for (let i = 0; i < TOWN.cols - 1; i++) {
    const x = TOWN.x0 + i * STEP_X + TOWN.bw + g / 2 - 2;
    if (x < tx0 || x > tx1) continue;
    for (let y = ty0; y < ty1; y += 26) c.fillRect(x, y, 4, 12);
  }
  for (let j = 0; j < TOWN.rows - 1; j++) {
    const y = TOWN.y0 + j * STEP_Y + TOWN.bh + g / 2 - 2;
    if (y < ty0 || y > ty1) continue;
    for (let x = tx0; x < tx1; x += 26) c.fillRect(x, y, 12, 4);
  }
}
