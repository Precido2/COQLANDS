// ---------- prop registry, placement and drawing ----------
// Props are single objects that sit on one tile. Each has a draw function that runs with the
// canvas translated to the prop's base point (0,0 = on the ground, negative y = up).
// `solid` is its collision radius at scale 1 (0 = walk-through).
const PROP_DEFS = {};
function def(id, solid, draw) { PROP_DEFS[id] = { id, solid, draw }; }

function compileTable(list) {
  const ids = [], cum = [];
  let total = 0;
  for (const [id, w] of list) {
    if (!PROP_DEFS[id]) { console.warn('unknown prop', id); continue; }
    total += w; ids.push(id); cum.push(total);
  }
  return { ids, cum, total };
}
const landTable = b => b._land || (b._land = compileTable(b.props));
const waterTable = b => b._water || (b._water = compileTable(b.waterProps));
function pickFrom(tab, u) {
  const x = u * tab.total;
  for (let i = 0; i < tab.cum.length; i++) if (x < tab.cum[i]) return tab.ids[i];
  return tab.ids[tab.ids.length - 1];
}

const objCache = new Map();
function objectAt(gx, gy) {
  if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return null;
  const key = gx * 1000 + gy;
  if (objCache.has(key)) return objCache.get(key);
  const o = makeObject(gx, gy);
  objCache.set(key, o);
  return o;
}

function makeObject(gx, gy) {
  const ti = tileInfo(gx, gy), b = ti.b;
  const h = hash(gx * 31 + gy * 17 + 5);
  let id = null;
  if (ti.water) {
    if (!ti.deep && h < 0.11) id = pickFrom(waterTable(b), hash(gx * 7 + gy * 13 + 9));
  } else {
    const dens = b.density * (0.35 + vnoise(ti.cx / 380 + 17, ti.cy / 380 + 41) * 1.5);
    if (h < dens) id = pickFrom(landTable(b), hash(gx * 7 + gy * 13 + 9));
    else if (ti.edges && hash(gx * 19 + gy * 3 + 2) < 0.3) {
      id = b.shoreProps[Math.floor(hash(gx * 5 + gy * 9 + 1) * b.shoreProps.length)];
    }
  }
  if (!id) return null;
  const d = PROP_DEFS[id];
  if (!d) return null;
  const s = 0.85 + hash(gx * 5 + gy * 3 + 1) * 0.45;
  const x = ti.cx + (hash(gx * 23 + gy * 7 + 4) - 0.5) * 30;
  const y = ti.water ? ti.cy + (hash(gx * 17 + gy * 29 + 6) - 0.5) * 20
                     : gy * TILE + TILE - 4 + (hash(gx * 17 + gy * 29 + 6) - 0.5) * 8;
  if (!ti.water && isWater(x, y)) return null;
  if (onRoad(x, y)) return null;
  if (d.solid > 0 && dist(x, y, SPAWN.x, SPAWN.y) < SPAWN_CLEAR + 40) return null;
  if (nearStructure(x, y, 14)) return null;
  return { x, y, id, def: d, s, v: hash(gx * 9 + gy * 5 + 2), b, r: d.solid * s };
}

function drawProp(o, t) {
  ctx.save();
  ctx.translate(o.x, o.y);
  o.def.draw(ctx, o, t);
  ctx.restore();
}

// ---------- shared shape helpers ----------
const sway = (d, t, amp, f) => Math.sin(t * (f || 1.1) + d.v * 20) * amp * d.s;

function trunkP(c, s, col, h, hw) {
  rct(c, -hw * s, -h * s, hw * 2 * s, h * s, col);
  rct(c, -hw * s, -h * s, hw * 0.7 * s, h * s, shade(col, 0.16));
  poly(c, col, [-hw * s - 3 * s, 0, -hw * s, -6 * s, hw * s, -6 * s, hw * s + 3 * s, 0]);
}

function lumpy(c, x, y, r, col) {
  const dk = shade(col, -0.16), lt = shade(col, 0.16);
  circ(c, x - r * 0.55, y + r * 0.2, r * 0.62, dk);
  circ(c, x + r * 0.55, y + r * 0.2, r * 0.62, dk);
  circ(c, x, y + r * 0.05, r * 0.88, col);
  circ(c, x - r * 0.3, y - r * 0.32, r * 0.5, lt);
  circ(c, x + r * 0.18, y - r * 0.5, r * 0.3, lt);
}

function pineP(c, d, t, col, tiers, w, snow, glassy) {
  const s = d.s, sw = sway(d, t, 1);
  rct(c, -3 * s, -12 * s, 6 * s, 12 * s, '#5a4030');
  for (let i = 0; i < tiers; i++) {
    const ww = (w - i * (w / (tiers + 0.7))) * s, yb = (-9 - i * 14) * s, yt = yb - 21 * s;
    const ax = sw * (i + 1) * 0.35;
    const dkc = shade(col, -0.16);
    poly(c, glassy ? 'rgba(40,110,105,.92)' : dkc, [-ww, yb, 0, yb, ax, yt]);
    poly(c, glassy ? 'rgba(95,175,165,.92)' : col, [0, yb, ww, yb, ax, yt]);
    if (glassy) {
      line(c, 'rgba(255,255,255,.55)', 1.2 * s, [ax, yt + 2 * s, ww * 0.55, yb - 3 * s]);
      line(c, 'rgba(255,255,255,.3)', 1 * s, [ax - 1, yt + 6 * s, -ww * 0.4, yb - 3 * s]);
    }
    if (snow) poly(c, '#fbfdff', [-ww * 0.5, yt + (yb - yt) * 0.5, ww * 0.5, yt + (yb - yt) * 0.5, ax, yt]);
  }
  if (glassy) {
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + d.v * 30));
    const ty = (-9 - (tiers - 1) * 14 - 21) * s;
    circ(c, sw * tiers * 0.35, ty, 2.2 * s, `rgba(255,255,255,${a})`);
  }
}

// birch-style trunk with dark dashes
function birchTrunk(c, s, h) {
  trunkP(c, s, '#efeadf', h, 3.2);
  for (let i = 0; i < 5; i++) rct(c, -3.2 * s + (i % 2) * 3 * s, (-6 - i * 8) * s, 3.2 * s, 2 * s, '#3b3b3b');
}
