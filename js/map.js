// ---------- the map: the whole valley, with pins you can follow ----------
const MAP_PX = 560;
const MAP_SAMPLE = 50;                   // world units per sampled colour
const MAP_SCALE = MAP_PX / WORLD;
let mapBase = null, mapStatic = null, mapOpen = false, mapCtx = null, mapEl = null;

function buildMapBase() {
  const cv = document.createElement('canvas');
  cv.width = MAP_PX; cv.height = MAP_PX;
  const c = cv.getContext('2d');
  const n = WORLD / MAP_SAMPLE, cell = MAP_PX / n;
  for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
    const x = gx * MAP_SAMPLE + MAP_SAMPLE / 2, y = gy * MAP_SAMPLE + MAP_SAMPLE / 2;
    const b = biomeAt(x, y);
    c.fillStyle = isWater(x, y) ? b.water : b.ground;
    c.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
  }
  c.fillStyle = 'rgba(232,220,180,.9)';
  for (let r = 0; r < TOWN.rows; r++) for (let col = 0; col < TOWN.cols; col++) {
    const o = blockOrigin(col, r);
    c.fillRect(o.x * MAP_SCALE, o.y * MAP_SCALE, TOWN.bw * MAP_SCALE, TOWN.bh * MAP_SCALE);
  }
  c.fillStyle = '#7d7466';
  for (let i = 0; i < TOWN.cols - 1; i++) c.fillRect((TOWN.x0 + i * STEP_X + TOWN.bw) * MAP_SCALE, TOWN.y0 * MAP_SCALE, TOWN.gap * MAP_SCALE, TOWN_H * MAP_SCALE);
  for (let j = 0; j < TOWN.rows - 1; j++) c.fillRect(TOWN.x0 * MAP_SCALE, (TOWN.y0 + j * STEP_Y + TOWN.bh) * MAP_SCALE, TOWN_W * MAP_SCALE, TOWN.gap * MAP_SCALE);
  return cv;
}

// Houses and landmarks never move, so they are collected once.
function collectMapStatic() {
  const houses = [], lmarks = [], insts = [];
  for (let cx = 0; cx < NCELL; cx++) for (let cy = 0; cy < NCELL; cy++) {
    for (const s of structuresInCell(cx, cy)) {
      if (s.kind === 'house') houses.push(s);
      else if (s.kind === 'lm') {
        if (INSTITUTIONS[s.id]) insts.push(s); else lmarks.push(s);
      }
    }
  }
  return { houses, lmarks, insts };
}

function openMap() {
  if (!mapBase) mapBase = buildMapBase();
  if (!mapStatic) mapStatic = collectMapStatic();
  mapOpen = true;
  keys.clear();
  $('mapview').classList.remove('hidden');
  renderMapSidebar();
}
function closeMap() { mapOpen = false; $('mapview').classList.add('hidden'); }
function toggleMap() { if (mapOpen) closeMap(); else openMap(); }

function houseColour(h) {
  const k = houseKey(h);
  if (econ.homes[k]) return '#ffd76a';
  if (occupants[k]) return '#9aa3ad';
  return '#ffffff';
}

function drawMap() {
  const c = mapCtx;
  if (!c) return;
  c.clearRect(0, 0, MAP_PX, MAP_PX);
  c.drawImage(mapBase, 0, 0);
  for (const s of mapStatic.lmarks) { c.fillStyle = '#5b5346'; c.fillRect(s.x * MAP_SCALE - 1.5, s.y * MAP_SCALE - 1.5, 3, 3); }
  for (const h of mapStatic.houses) { c.fillStyle = houseColour(h); c.fillRect(h.x * MAP_SCALE - 2, h.y * MAP_SCALE - 2, 4, 4); }
  c.font = '600 11px system-ui, sans-serif';
  for (const s of mapStatic.insts) {
    const x = s.x * MAP_SCALE, y = s.y * MAP_SCALE;
    c.fillStyle = '#2e4a70'; c.fillRect(x - 6, y - 6, 12, 12);
    c.fillStyle = '#fbf7ee'; c.fillText(INSTITUTIONS[s.id].title, x + 8, y + 4);
  }
  c.fillStyle = 'rgba(255,255,255,.75)';
  for (const a of npcs) if (!a.hidden) c.fillRect(a.x * MAP_SCALE - 1, a.y * MAP_SCALE - 1, 2, 2);
  if (econ.quest) {
    const o = npcs.find(n => n.id === econ.quest.targetId);
    if (o) { c.fillStyle = '#9fe0ff'; c.beginPath(); c.arc(o.x * MAP_SCALE, o.y * MAP_SCALE, 5, 0, 6.283); c.fill(); }
  }
  if (nav.wp) {
    const x = nav.wp.x * MAP_SCALE, y = nav.wp.y * MAP_SCALE;
    c.strokeStyle = '#ffd76a'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.stroke();
    c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(x, y, 3, 0, 6.283); c.fill();
  }
  const px = (inside ? inside.returnX : player.x) * MAP_SCALE, py = (inside ? inside.returnY : player.y) * MAP_SCALE;
  c.fillStyle = '#ff5a6e'; c.beginPath(); c.arc(px, py, 6, 0, 6.283); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
}

function pinFromMapEvent(e) {
  const r = mapEl.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * WORLD, y = (e.clientY - r.top) / r.height * WORLD;
  setWaypoint(x, y, 'Map pin');
}

function renderMapSidebar() {
  const box = $('map-list');
  box.innerHTML = '';
  const add = (label, x, y, title) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => setWaypoint(x, y, title || label));
    box.appendChild(b);
  };
  for (const id in INSTITUTIONS) {
    const p = INSTITUTION_POS[id];
    if (p) add('Go to ' + INSTITUTIONS[id].title, p.x, p.y, INSTITUTIONS[id].title);
  }
  const hk = firstHomeKey();
  if (hk) add('Go to my home', econ.homes[hk].x, econ.homes[hk].y, 'My home');
  if (econ.quest) {
    const o = npcs.find(n => n.id === econ.quest.targetId);
    if (o) add('Go to parcel recipient', o.x, o.y, econ.quest.targetName);
  }
  add('Town centre (spawn)', SPAWN.x, SPAWN.y, 'Town square');
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = 'Clear pin';
  clear.addEventListener('click', clearWaypoint);
  box.appendChild(clear);
}

function initMap() {
  mapEl = $('map-canvas');
  mapCtx = mapEl.getContext('2d');
  mapEl.addEventListener('click', pinFromMapEvent);
  $('map-close').addEventListener('click', closeMap);
}
