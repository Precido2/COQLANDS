// ---------- houses, landmarks, collision ----------
// A structure is a house or a landmark. Both share the same shape so collision and culling
// treat them identically:
//   x, y        base point (bottom centre)
//   fw, fd      footprint used to keep props and other structures clear
//   rects       blocking boxes   { x, y, w, d }  covers x±w/2, y-d..y
//   circles     blocking circles { x, y, r }

function makeHouse(x, y, seed) {
  const r = k => hash(seed + k * 31.7);
  const w = 92 + r(1) * 70;
  const d = 26 + r(11) * 12;
  return {
    kind: 'house', x, y, w, d, fw: w + 40, fd: d + 14,
    rects: [{ x, y, w, d }], circles: [],
    look: {
      type: ROOFS[Math.floor(r(4) * ROOFS.length)],
      wall: WALLS[Math.floor(r(5) * WALLS.length)],
      roof: ROOFCOL[Math.floor(r(6) * ROOFCOL.length)],
      door: DOORS[Math.floor(r(7) * DOORS.length)],
      wh: 56 + r(2) * 44,
      rh: 34 + r(3) * 30,
      wide: w > 135,
      chimney: r(8) < 0.4,
      awning: r(9) < 0.35,
      flowers: r(10) < 0.5,
      fence: r(12) < 0.3,
      mailbox: r(13) < 0.4,
      barrel: r(14) < 0.4,
      woodpile: r(15) < 0.25,
      garden: r(16) < 0.4,
      lantern: r(17) < 0.55,
      bench: r(18) < 0.2,
      v: r(19),
    },
  };
}

function footprintClear(x, y, fw, fd) {
  const pts = [[x - fw / 2, y], [x + fw / 2, y], [x - fw / 2, y - fd], [x + fw / 2, y - fd], [x, y - fd / 2], [x, y]];
  return !pts.some(([px, py]) => isWater(px, py));
}

const NO_STRUCTS = [];
const cellCache = new Map();
function structuresInCell(cx, cy) {
  if (cx < 0 || cy < 0 || cx >= NCELL || cy >= NCELL) return NO_STRUCTS;
  if (cx >= TOWN_CELLS.x0 && cx <= TOWN_CELLS.x1 && cy >= TOWN_CELLS.y0 && cy <= TOWN_CELLS.y1) return townCellList(cx, cy);
  const key = cx * 100 + cy;
  if (cellCache.has(key)) return cellCache.get(key);
  const list = [];
  const seed = cx * 1009 + cy * 7919 + 1;
  let house = null;
  if (hash(seed) > 0.38) {
    const x = cx * CELL + CELL / 2 + (hash(seed + 1) - 0.5) * (CELL - 260);
    const y = cy * CELL + CELL / 2 + (hash(seed + 2) - 0.5) * (CELL - 260) + 40;
    const h = makeHouse(x, y, seed);
    const corners = [[x - h.w / 2, y], [x + h.w / 2, y], [x, y - h.d], [x, y]];
    if (dist(x, y, SPAWN.x, SPAWN.y) > SPAWN_CLEAR && !corners.some(([px, py]) => isWater(px, py))) { house = h; list.push(h); }
  }
  if (hash(seed + 300) < 0.6) {
    for (let a = 0; a < 3; a++) {
      const lx = cx * CELL + CELL / 2 + (hash(seed + 310 + a * 7) - 0.5) * (CELL - 300);
      const ly = cy * CELL + CELL / 2 + (hash(seed + 320 + a * 7) - 0.5) * (CELL - 300) + 50;
      if (dist(lx, ly, SPAWN.x, SPAWN.y) < SPAWN_CLEAR + 90) continue;
      if (house && dist(lx, ly, house.x, house.y) < 260) continue;
      const b = biomeAt(lx, ly);
      const id = pickLandmark(b, hash(seed + 330 + a * 5));
      if (!id) continue;
      const L = makeLandmark(id, lx, ly, seed + a * 17, b);
      if (!L || !footprintClear(lx, ly, L.fw, L.fd)) continue;
      list.push(L);
      break;
    }
  }
  cellCache.set(key, list);
  return list;
}

function pickLandmark(b, u) {
  if (!b._lm) {
    const ids = [], cum = [];
    let total = 0;
    for (const id in b.lm) { if (!LM[id]) continue; total += b.lm[id]; ids.push(id); cum.push(total); }
    b._lm = { ids, cum, total };
  }
  const t = b._lm;
  if (!t.total) return null;
  const x = u * t.total;
  for (let i = 0; i < t.cum.length; i++) if (x < t.cum[i]) return t.ids[i];
  return t.ids[t.ids.length - 1];
}

// true when a point sits inside (or just beside) any structure footprint
function nearStructure(x, y, pad) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const s of structuresInCell(cx + i, cy + j)) {
      if (x > s.x - s.fw / 2 - pad && x < s.x + s.fw / 2 + pad && y > s.y - s.fd - pad && y < s.y + pad) return true;
    }
  }
  return false;
}

function blockedAt(x, y, r) {
  if (x < r || y < r || x > WORLD - r || y > WORLD - r) return true;
  if (isWater(x, y)) return true;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const s of structuresInCell(cx + i, cy + j)) {
      for (const b of s.rects) {
        if (x > b.x - b.w / 2 - r && x < b.x + b.w / 2 + r && y > b.y - b.d - r && y < b.y + r) return true;
      }
      for (const c of s.circles) if (dist(x, y, c.x, c.y) < c.r + r) return true;
    }
  }
  const gx = Math.floor(x / TILE), gy = Math.floor(y / TILE);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const o = objectAt(gx + i, gy + j);
    if (o && o.r > 0 && dist(x, y, o.x, o.y - 3) < o.r + r) return true;
  }
  return false;
}

function moveActor(a, dx, dy, r) {
  if (dx && !blockedAt(a.x + dx, a.y, r)) a.x += dx;
  if (dy && !blockedAt(a.x, a.y + dy, r)) a.y += dy;
}

function findFree(x, y) {
  for (let rad = 0; rad <= 400; rad += 20) {
    for (let k = 0; k < 16; k++) {
      const px = x + Math.cos(k * Math.PI / 8) * rad, py = y + Math.sin(k * Math.PI / 8) * rad;
      if (!blockedAt(px, py, 10)) return { x: px, y: py };
    }
  }
  return { x, y };
}

// ---------- house drawing ----------
function drawHouse(h) {
  const { w, d, look: L } = h;
  const wh = L.wh, rh = L.rh, top = -wh;
  ctx.save();
  ctx.translate(h.x, h.y);

  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(0, -2, w / 2 + 10, d * 0.5, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = L.wall;
  ctx.fillRect(-w / 2, top, w, wh);
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  ctx.fillRect(-w / 2, top + wh * 0.75, w, wh * 0.25);

  ctx.fillStyle = L.roof;
  switch (L.type) {
    case 'gable':
      ctx.beginPath(); ctx.moveTo(-w / 2 - 8, top); ctx.lineTo(0, top - rh); ctx.lineTo(w / 2 + 8, top); ctx.closePath(); ctx.fill();
      break;
    case 'hip':
      ctx.beginPath(); ctx.moveTo(-w / 2 - 8, top); ctx.lineTo(-w / 2 + 16, top - rh);
      ctx.lineTo(w / 2 - 16, top - rh); ctx.lineTo(w / 2 + 8, top); ctx.closePath(); ctx.fill();
      break;
    case 'dome':
      ctx.beginPath(); ctx.ellipse(0, top, w / 2 + 6, rh, 0, Math.PI, 0); ctx.fill();
      break;
    case 'pagoda':
      for (let i = 0; i < 3; i++) {
        const y = top - i * rh * 0.42, ww = w / 2 + 10 - i * 12;
        ctx.beginPath(); ctx.moveTo(-ww, y); ctx.lineTo(ww, y); ctx.lineTo(ww - 8, y - rh * 0.36);
        ctx.lineTo(-ww + 8, y - rh * 0.36); ctx.closePath(); ctx.fill();
      }
      break;
    case 'flat':
      ctx.fillRect(-w / 2 - 6, top - 10, w + 12, 10);
      ctx.fillStyle = '#5f9a4a';
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * (w / 7), top - 12, 9, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'thatch': {
      const straw = '#c9a45c';
      poly(ctx, shade(straw, -0.12), [-w / 2 - 12, top + 2, -w / 2 + 8, top - rh * 0.8, w / 2 - 8, top - rh * 0.8, w / 2 + 12, top + 2]);
      ctx.fillStyle = straw; ctx.beginPath(); ctx.ellipse(0, top - rh * 0.8, w / 2 - 8, rh * 0.28, 0, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 12; i++) line(ctx, 'rgba(110,80,30,.35)', 1.2, [-w / 2 + 6 + i * ((w - 12) / 11), top - rh * 0.78, -w / 2 + i * ((w + 4) / 11), top]);
      for (let i = 0; i < 9; i++) poly(ctx, shade(straw, -0.2), [-w / 2 - 10 + i * ((w + 20) / 9), top + 2, -w / 2 - 4 + i * ((w + 20) / 9), top + 2, -w / 2 - 7 + i * ((w + 20) / 9), top + 8]);
      break;
    }
    case 'mushroom': {
      ctx.beginPath(); ctx.ellipse(0, top, w / 2 + 14, rh * 1.05, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(-w * 0.12, top - rh * 0.35, w * 0.28, rh * 0.4, -0.3, 0, Math.PI * 2); ctx.fill();
      for (const [px, py, pr] of [[-0.3, 0.45, 7], [0.05, 0.75, 9], [0.32, 0.4, 6], [-0.05, 0.28, 5], [0.46, 0.15, 4], [-0.46, 0.18, 4]]) circ(ctx, px * w, top - py * rh, pr, '#fbf7ee');
      ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(-w / 2 - 14, top - 3, w + 28, 4);
      break;
    }
    case 'turret': {
      ctx.beginPath(); ctx.moveTo(-w / 2 - 8, top); ctx.lineTo(0, top - rh * 0.6); ctx.lineTo(w / 2 + 8, top); ctx.closePath(); ctx.fill();
      const tx = -w / 2 + 24, tw = 24;
      rct(ctx, tx - tw / 2, top - rh * 0.9, tw, rh * 0.9 + 2, L.wall); rct(ctx, tx - tw / 2, top - rh * 0.9, 7, rh * 0.9 + 2, 'rgba(0,0,0,.07)');
      poly(ctx, shade(L.roof, 0.12), [tx - tw / 2 - 5, top - rh * 0.9, tx, top - rh * 2.1, tx + tw / 2 + 5, top - rh * 0.9]);
      poly(ctx, shade(L.roof, -0.2), [tx, top - rh * 2.1, tx + tw / 2 + 5, top - rh * 0.9, tx + 3, top - rh * 0.9]);
      rct(ctx, tx - 3, top - rh * 1.55, 6, 9, nightLevel > 0.3 ? '#ffd873' : '#9fd3ef');
      line(ctx, '#4a3a2a', 1.2, [tx, top - rh * 2.1, tx, top - rh * 2.1 - 12]);
      poly(ctx, '#e2475f', [tx, top - rh * 2.1 - 12, tx + 11 + Math.sin(time * 4 + h.x) * 2, top - rh * 2.1 - 9, tx, top - rh * 2.1 - 6]);
      break;
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,.15)';
  ctx.fillRect(-w / 2 - 8, top - 2, w + 16, 3);

  if (L.chimney && (L.type === 'gable' || L.type === 'hip')) {
    ctx.fillStyle = '#7a4a3a';
    ctx.fillRect(w / 4, top - rh * 0.9, 12, rh * 0.7);
    for (let i = 0; i < 4; i++) {   // drifting smoke
      const k = (time * 0.35 + i * 0.25) % 1;
      circ(ctx, w / 4 + 6 + k * 16 + Math.sin(time + i) * 3, top - rh * 0.9 - 4 - k * 44, 4 + k * 9, `rgba(236,236,236,${0.5 * (1 - k)})`);
    }
  }

  // windows (lit at night)
  const lit = nightLevel > 0.3;
  const glass = lit ? '#ffd873' : '#9fd3ef';
  const wx = L.wide ? 0.36 : 0.3;
  for (const s of [-wx, wx]) {
    const x = s * w;
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(x - 9, top + wh * 0.3 - 2, 18, 20);
    ctx.fillStyle = glass;     ctx.fillRect(x - 7, top + wh * 0.3, 14, 16);
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(x - 0.5, top + wh * 0.3, 1, 16);
    if (L.flowers) {
      ctx.fillStyle = '#e96fa0';
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(x + k * 3.5, top + wh * 0.3 + 20, 1.6, 0, Math.PI * 2); ctx.fill(); }
    }
    if (lit) addLight(h.x + x, h.y + top + wh * 0.3 + 8, 70, '255,210,110', 0.38);
  }

  // door
  ctx.fillStyle = L.door; ctx.fillRect(-8, -30, 16, 30);
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(4, -15, 1.4, 0, Math.PI * 2); ctx.fill();

  // awning over the door
  if (L.awning) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f6e27a' : L.roof;
      ctx.fillRect(-14 + i * 7, -40, 7, 6);
    }
  }

  drawYard(h);
  ctx.restore();
}

function drawYard(h) {
  const { w, look: L } = h, c = ctx, hw = w / 2;
  const prop = (id, x, y, s) => { c.save(); c.translate(x, y); PROP_DEFS[id].draw(c, { s, v: L.v, b: B.meadow, x: h.x + x, y: h.y + y }, time); c.restore(); };
  if (L.fence) { prop('fencepiece', -hw - 28, 10, 0.9); prop('fencepiece', hw + 28, 10, 0.9); }
  if (L.barrel) prop('barrel', hw + 14, 6, 0.9);
  if (L.bench) prop('bench', -hw - 24, 4, 0.8);
  if (L.mailbox) {
    const x = -hw - 14, y = 14;
    rct(c, x - 1.5, y - 20, 3, 20, '#6b4a2e'); rct(c, x - 7, y - 28, 14, 9, '#3d6aa8'); elp(c, x, y - 28, 7, 3, '#3d6aa8'); rct(c, x + 3, y - 34, 2, 8, '#d63a3a');
  }
  if (L.woodpile) {
    const x = hw + 8, y = 4;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { elp(c, x + 7 + i * 7 + r * 3.5, y - 3 - r * 6, 3.4, 3.4, '#8a5a30'); elp(c, x + 7 + i * 7 + r * 3.5, y - 3 - r * 6, 1.8, 1.8, '#c9a572'); }
  }
  if (L.garden) {
    const x0 = -hw + 6, y0 = 16;
    rct(c, x0, y0, 44, 12, '#6b4a2e');
    for (let i = 0; i < 6; i++) {
      const sw = Math.sin(time * 1.4 + i) * 0.8;
      line(c, '#4f9f4a', 1.6, [x0 + 4 + i * 7, y0 + 11, x0 + 4 + i * 7 + sw, y0 + 3]);
      circ(c, x0 + 4 + i * 7 + sw, y0 + 3, 2.4, i % 2 ? '#e2475f' : '#e8892f');
    }
  }
  if (L.lantern) {
    const lx = 14, ly = -34, on = nightLevel > 0.3;
    line(c, '#3a424e', 1.2, [lx, -40, lx, ly]); rct(c, lx - 3, ly, 6, 8, on ? '#ffd873' : '#cfd8dc');
    if (on) addLight(h.x + lx, h.y + ly + 4, 70, '255,210,120', 0.55);
  }
}
