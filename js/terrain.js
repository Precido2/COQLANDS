// ---------- world noise and terrain ----------
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi * 57.3 + yi * 131.7), b = hash((xi + 1) * 57.3 + yi * 131.7);
  const c = hash(xi * 57.3 + (yi + 1) * 131.7), d = hash((xi + 1) * 57.3 + (yi + 1) * 131.7);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Temperature and moisture pick the biome. Both are pulled toward the middle near
// the spawn point so the player always starts in gentle meadow.
function biomeAt(x, y) {
  let t = vnoise(x / 1500 + 31, y / 1500 + 7), m = vnoise(x / 1300 + 80, y / 1300 + 55);
  const w = clamp(1 - dist(x, y, SPAWN.x, SPAWN.y) / 1300, 0, 1);
  t += (0.5 - t) * w; m += (0.5 - m) * w;
  if (t < 0.4) return m < 0.5 ? B.frost : B.glass;
  if (t > 0.6) return m < 0.4 ? B.salt : (m > 0.6 ? B.lagoon : B.ember);
  return m < 0.4 ? B.autumn : (m > 0.6 ? B.blossom : B.meadow);
}

function isWater(x, y) {
  if (dist(x, y, SPAWN.x, SPAWN.y) < SPAWN_CLEAR) return false;
  return vnoise(x / 240 + 9, y / 240 + 3) > 0.74;
}

// ---------- per-tile cache: colour, shoreline, ground details ----------
const tileCache = new Map();
function tileInfo(gx, gy) {
  const key = gx * 1000 + gy;
  let t = tileCache.get(key);
  if (t) return t;
  const cx = gx * TILE + TILE / 2, cy = gy * TILE + TILE / 2, b = biomeAt(cx, cy);
  const water = isWater(cx, cy);
  const wv = vnoise(cx / 240 + 9, cy / 240 + 3);
  // edges bitmask: 1 north, 2 east, 4 south, 8 west. For water it marks sides that touch land,
  // for land it marks sides that touch water.
  let edges = 0;
  if (isWater(cx, cy - TILE) !== water) edges |= 1;
  if (isWater(cx + TILE, cy) !== water) edges |= 2;
  if (isWater(cx, cy + TILE) !== water) edges |= 4;
  if (isWater(cx - TILE, cy) !== water) edges |= 8;

  const v = hash(gx * 13 + gy * 7) * 0.6 + vnoise(cx / 200 + 4, cy / 200 + 11) * 0.4;
  const col = v < 0.4 ? b.alt : (v > 0.62 ? b.hi : b.ground);

  const det = [];
  if (!water) {
    const n = Math.floor(hash(gx * 7 + gy * 19 + 3) * 3.4);
    for (let k = 0; k < n; k++) {
      det.push({
        k: b.details[Math.floor(hash(gx * 11 + gy * 5 + k * 3.3) * b.details.length)],
        x: gx * TILE + 4 + hash(gx * 53 + gy * 29 + k * 7.7) * (TILE - 8),
        y: gy * TILE + 6 + hash(gx * 37 + gy * 41 + k * 5.1) * (TILE - 10),
        v: hash(gx * 3.7 + gy * 9.1 + k * 2.3),
      });
    }
  }
  t = { gx, gy, cx, cy, b, water, deep: wv > 0.86, edges, col, det, wv };
  tileCache.set(key, t);
  return t;
}

// ---------- ground drawing ----------
function drawTile(ti, t) {
  const x = ti.gx * TILE, y = ti.gy * TILE, b = ti.b, e = ti.edges;
  if (ti.water) {
    ctx.fillStyle = ti.deep ? b.deep : b.water;
    ctx.fillRect(x, y, TILE + 1, TILE + 1);
    const h = hash(ti.gx * 3 + ti.gy * 11);
    // drifting shimmer
    const a = 0.12 + 0.14 * Math.sin(t * 1.6 + h * 40);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x + 8 + ((t * 9 + h * 40) % 20), y + 12 + h * 14, 14, 3);
    if (h > 0.55) ctx.fillRect(x + 22 - ((t * 6 + h * 30) % 14), y + 32, 10, 2);
    if (b.id === 'ember' && h > 0.7) {
      const r = 3 + 2 * Math.sin(t * 3 + h * 20);
      circ(ctx, x + 12 + h * 20, y + 20, r, 'rgba(255,230,140,.55)');
    }
    if (e) {   // foam where water meets land
      const fa = 0.55 + 0.25 * Math.sin(t * 2 + h * 10);
      ctx.fillStyle = b.foam; ctx.globalAlpha = fa;
      if (e & 1) ctx.fillRect(x, y, TILE, 3);
      if (e & 2) ctx.fillRect(x + TILE - 3, y, 3, TILE);
      if (e & 4) ctx.fillRect(x, y + TILE - 3, TILE, 3);
      if (e & 8) ctx.fillRect(x, y, 3, TILE);
      ctx.globalAlpha = 1;
    }
    return;
  }
  ctx.fillStyle = ti.col;
  ctx.fillRect(x, y, TILE + 1, TILE + 1);
  if (e) {   // beach edge
    ctx.fillStyle = b.shore;
    if (e & 1) ctx.fillRect(x, y, TILE + 1, 10);
    if (e & 2) ctx.fillRect(x + TILE - 9, y, 10, TILE + 1);
    if (e & 4) ctx.fillRect(x, y + TILE - 9, TILE + 1, 10);
    if (e & 8) ctx.fillRect(x, y, 10, TILE + 1);
  }
  for (const d of ti.det) drawDetail(d, b, t);
}

function drawDetail(d, b, t) {
  const c = ctx, x = d.x, y = d.y, v = d.v;
  switch (d.k) {
    case 'grass': {
      const col = shade(b.ground, -0.22), sw = Math.sin(t * 1.4 + v * 30) * 1.2;
      line(c, col, 1.6, [x - 3, y, x - 3 + sw, y - 6]);
      line(c, col, 1.6, [x, y, x + sw, y - 8]);
      line(c, col, 1.6, [x + 3, y, x + 3 + sw, y - 5]);
      break;
    }
    case 'tuft': {
      const col = shade(b.ground, -0.3), col2 = shade(b.ground, -0.12), sw = Math.sin(t * 1.2 + v * 30) * 1.6;
      for (let i = -2; i <= 2; i++) line(c, i % 2 ? col : col2, 1.7, [x + i * 2.4, y, x + i * 3.2 + sw, y - 7 - (2 - Math.abs(i)) * 2]);
      break;
    }
    case 'flower': {
      const col = FLOWER_COLS[Math.floor(v * FLOWER_COLS.length) % FLOWER_COLS.length];
      line(c, shade(b.ground, -0.3), 1.2, [x, y, x, y - 6]);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; circ(c, x + Math.cos(a) * 2.2, y - 7 + Math.sin(a) * 2.2, 1.7, col); }
      circ(c, x, y - 7, 1.3, '#ffd34d');
      break;
    }
    case 'daisy':
      line(c, shade(b.ground, -0.3), 1, [x, y, x, y - 5]);
      for (let i = 0; i < 6; i++) { const a = i * 1.047; elp(c, x + Math.cos(a) * 2.6, y - 6 + Math.sin(a) * 2.6, 1.8, 0.9, '#fff', a); }
      circ(c, x, y - 6, 1.2, '#f5c542');
      break;
    case 'clover':
      circ(c, x - 2, y, 2, shade(b.ground, -0.18)); circ(c, x + 2, y, 2, shade(b.ground, -0.18));
      circ(c, x, y - 2.5, 2, shade(b.ground, -0.1));
      break;
    case 'pebble':
      elp(c, x, y, 3.2, 2, shade('#8a8a8a', v * 0.3)); elp(c, x + 5, y + 2, 2, 1.4, shade('#9a9a9a', v * 0.2));
      elp(c, x - 1, y - 0.8, 1.4, 0.8, 'rgba(255,255,255,.35)');
      break;
    case 'sand':
      curve(c, shade(b.ground, -0.14), 1.4, x - 8, y, x - 3, y - 3, x + 2, y);
      curve(c, shade(b.ground, -0.14), 1.4, x + 2, y, x + 6, y + 3, x + 11, y);
      break;
    case 'crack':
      line(c, 'rgba(30,15,15,.45)', 1.3, [x - 8, y, x - 3, y + 2, x + 1, y - 1, x + 7, y + 3]);
      line(c, 'rgba(30,15,15,.35)', 1, [x + 1, y - 1, x + 3, y - 6]);
      break;
    case 'snow':
      elp(c, x, y, 5 + v * 3, 2.2, 'rgba(255,255,255,.9)');
      if (v > 0.6) { const a = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + v * 20)); circ(c, x + 6, y - 4, 1, `rgba(255,255,255,${a})`); }
      break;
    case 'leaf': {
      const cols = ['#d9822b', '#c2452b', '#e0a93b', '#a8501f'];
      elp(c, x, y, 3.2, 1.7, cols[Math.floor(v * 4) % 4], v * 3);
      line(c, 'rgba(0,0,0,.25)', 0.8, [x - 2, y, x + 2, y]);
      break;
    }
    case 'petal':
      elp(c, x, y, 2.6, 1.4, '#ffd3e2', v * 3); elp(c, x + 5, y + 3, 2.2, 1.2, '#ffc2d6', v * 5);
      break;
    case 'ember': {
      const a = 0.5 + 0.5 * Math.sin(t * 3 + v * 40);
      circ(c, x, y, 2.6, `rgba(255,140,60,${0.25 * a})`); circ(c, x, y, 1.2, `rgba(255,210,120,${0.4 + 0.6 * a})`);
      break;
    }
    case 'moss':
      elp(c, x, y, 5, 2.6, shade(b.leaf, -0.1)); elp(c, x + 3, y - 1, 3, 1.8, shade(b.leaf, 0.12));
      break;
    case 'shard':
      poly(c, 'rgba(235,250,255,.8)', [x - 2, y, x, y - 7, x + 2, y]);
      poly(c, 'rgba(180,220,235,.7)', [x + 2, y, x + 4, y - 4, x + 5, y]);
      break;
    case 'twig':
      line(c, '#6b4a2e', 1.4, [x - 5, y + 1, x + 5, y - 1]); line(c, '#6b4a2e', 1, [x, y, x + 2, y - 4]);
      break;
  }
}
