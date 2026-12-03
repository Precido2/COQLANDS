// ---------- interiors: houses you can enter, the Market and the Bank ----------
// Rooms use their own coordinate space (ROOM_W x ROOM_H). The player's x/y are re-used
// for room coordinates while inside, and restored on the way out.
const ROOM_W = 560, ROOM_H = 380;
const DOOR = { x: ROOM_W / 2, y: ROOM_H - 14 };

const PLACES = {
  marketstall: { title: 'Market', spec: { kind: 'shop', title: 'Market', wall: '#f3e2bf', floor: '#c99d66', keeper: 'shop' } },
  barn:        { title: 'Hay & Coin Bank', spec: { kind: 'bank', title: 'Hay & Coin Bank', wall: '#dfe7ef', floor: '#b9c5d0', keeper: 'bank' } },
};

// Fixed spots for furniture inside a home. block: solid to walk into.
const HOME_SLOTS = {
  desk:     { x: 40,  y: 130, w: 100, h: 60, block: true },
  painting: { x: 200, y: 22,  w: 110, h: 60, wall: true },
  lamp:     { x: 310, y: 120, w: 22,  h: 44, block: false },
  shelf:    { x: 462, y: 110, w: 76,  h: 110, block: true },
  bed:      { x: 370, y: 226, w: 150, h: 92, block: true },
  table:    { x: 200, y: 214, w: 110, h: 60, block: true },
  rug:      { x: 150, y: 296, w: 240, h: 52, flat: true },
};
const ROOM_LABEL = {
  bed: 'Lie down', table: 'Sit at the table', rug: 'Look at the rug', lamp: 'Look at the lamp',
  painting: 'Look at the painting', shelf: 'Read the shelf', desk: 'Check your finances',
};
const FURN_NAME = { rug: 'Woven rug', lamp: 'Lantern lamp', painting: 'Sunset painting' };
const FLAVOR = {
  rug: 'A soft rug, woven with little coqs chasing each other.',
  lamp: 'The lantern flickers warmly. It makes the room feel like yours.',
  painting: 'A sunset over the hills. You feel a little richer just looking at it.',
};

// Every institution is also a room you can walk into, with its keeper behind a counter.
for (const id in INSTITUTIONS) {
  const I = INSTITUTIONS[id];
  PLACES[id] = { title: I.title, spec: { kind: I.keeper, title: I.title, wall: '#eee3c8', floor: '#c9a06a', keeper: I.keeper, civic: true } };
}
for (const id in PLACES) PLACES[id].spec.counter = !!PLACES[id].spec.keeper;

let inside = null;          // the room the player is in, or null in the world
let insideTarget = null;    // what the player can act on inside a room
let fading = false;

function fadeTo(fn) {
  if (fading) return;
  fading = true;
  const f = $('fade');
  f.classList.add('on');
  setTimeout(() => {
    fn();
    setTimeout(() => { f.classList.remove('on'); fading = false; }, 120);
  }, 260);
}

function roomWho(name) { return { kind: 'room', name, role: '' }; }

function enterRoom(spec) {
  if (inside || fading) return;
  const rx = player.x, ry = player.y;
  fadeTo(() => {
    const keeperKind = spec.keeper || null;
    const room = Object.assign({}, spec, { returnX: rx, returnY: ry, t: 0, keeper: null });
    room.wall = room.wall || (room.house ? room.house.look.wall : '#f4e6c8');
    room.floor = room.floor || '#c9a06a';
    room.title = room.title || 'Home';
    inside = room;
    player.x = ROOM_W / 2; player.y = ROOM_H - 60; player.dir = 1;
    keys.clear();
    if (keeperKind) spawnKeeper(room, keeperKind);
  });
}

function spawnKeeper(room, kind) {
  const k = { kind: 'keeper', service: kind, soul: keeperSoul(kind), x: ROOM_W / 2, y: 166, dir: 1, built: null };
  k.name = k.soul.name;
  k.role = k.soul.job;
  room.keeper = k;
  const e = npcs.length ? oneOf(npcs) : null;
  const src = e ? { series: e.series, body: e.body } : (ALL.length ? ALL[Math.floor(Math.random() * ALL.length)] : null);
  if (!src) return;
  buildCoq(series[src.series], src.body, null).then(b => { if (inside && inside.keeper === k) k.built = b; }).catch(() => {});
}

function exitRoom() {
  if (!inside || fading) return;
  const r = inside;
  fadeTo(() => {
    player.x = r.returnX; player.y = r.returnY;
    camX = player.x; camY = player.y;
    inside = null;
    insideTarget = null;
    keys.clear();
    saveGame();
  });
}

// ----- what's in the room right now -----
function roomTargets() {
  const r = inside, list = [{ id: 'door', x: DOOR.x, y: DOOR.y, r: 80, label: 'Leave the room', run: exitRoom }];
  if (r.keeper) {
    list.push({ id: 'keeper', x: r.keeper.x, y: r.keeper.y + 40, r: 130, label: `Talk to ${r.keeper.name}`,
      run: () => openDialog(r.keeper, rootOf(r.keeper)) });
  }
  if (r.kind === 'home') {
    const home = r.owned ? econ.homes[r.key] : null;
    list.push({ id: 'desk', x: HOME_SLOTS.desk.x + 50, y: HOME_SLOTS.desk.y + 60, r: 90, label: ROOM_LABEL.desk, run: openPanel });
    if (!r.owned) {
      list.push({ id: 'sign', x: ROOM_W - 70, y: ROOM_H - 70, r: 90, label: 'Read the for-sale notice',
        run: () => openDialog(houseWho(r.house), houseRoot(r.house)) });
    }
    if (home) {
      for (const id of Object.keys(home.furniture)) {
        const s = HOME_SLOTS[id];
        if (!s) continue;
        list.push({ id, x: s.x + s.w / 2, y: s.y + s.h, r: 90, label: ROOM_LABEL[id], run: () => furnitureAction(id, r) });
      }
    }
  }
  return list;
}

function furnitureAction(id, r) {
  if (id === 'bed') return openDialog(roomWho('Your bed'), sleepNode());
  if (id === 'table') return openPanel();
  if (id === 'shelf') return openDialog(roomWho('Bookshelf'), replyNode(oneOf(BOOK_LINES), null));
  return openDialog(roomWho(FURN_NAME[id] || 'Your room'), replyNode(FLAVOR[id] || 'Nothing special here.', null));
}

function findInsideTarget() {
  let best = null, bd = 1e9;
  for (const t of roomTargets()) {
    const d = dist(player.x, player.y, t.x, t.y);
    if (d < t.r && d < bd) { bd = d; best = t; }
  }
  return best;
}

function interactInside() {
  if (!insideTarget) return;
  insideTarget.run();
}

// ----- sleep -----
function sleepNode() {
  const night = dayTime >= 0.7 || dayTime < 0.25;
  if (!night) return replyNode("You're not tired yet. Come back in the evening.", null);
  return {
    text: 'Sleep until morning? A new day brings new prices and new deadlines.',
    choices: [
      { label: 'Sleep until morning', run: sleepUntilMorning },
      { label: 'Not yet', close: true },
    ],
  };
}

function sleepUntilMorning() {
  fadeTo(() => {
    setClock(0.25);
    showToast(`Good morning. It is day ${econ.day}.`);
    saveGame();
  });
}

// ----- movement inside -----
function roomBlockers() {
  const r = inside, list = [];
  if (r.counter) list.push({ x: 110, y: 196, w: 340, h: 44 });
  if (r.kind === 'home') {
    list.push(HOME_SLOTS.desk);
    const home = r.owned ? econ.homes[r.key] : null;
    if (home) for (const id of Object.keys(home.furniture)) { const s = HOME_SLOTS[id]; if (s && s.block) list.push(s); }
  }
  return list;
}

function roomBlocked(x, y) {
  if (x < 26 || x > ROOM_W - 26 || y < 104 || y > ROOM_H - 16) return true;
  for (const b of roomBlockers()) {
    if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 14) return true;
  }
  return false;
}

function roomMove(p, dx, dy) {
  if (dx && !roomBlocked(p.x + dx, p.y)) p.x += dx;
  if (dy && !roomBlocked(p.x, p.y + dy)) p.y += dy;
}

function animateActor(a, dt) {
  if (!a.built) return;
  a.built.state.update(dt);
  a.built.state.apply(a.built.skeleton);
  a.built.skeleton.updateWorldTransform(spine.Physics.update);
}

function updateInterior(dt) {
  inside.t += dt;
  const { ix, iy } = readMove();
  const len = Math.hypot(ix, iy), moving = len > 0.05, run = keys.has('Shift');
  if (moving) {
    const k = Math.min(1, len) / len * WALK * dt;
    roomMove(player, ix * k, iy * k);
    if (Math.abs(ix) > 0.1) player.dir = ix < 0 ? -1 : 1;
  }
  animatePlayer(dt, moving, run);
  if (inside && inside.keeper) animateActor(inside.keeper, dt);
  updateNpcs(dt, FAR);     // the town keeps going while you're inside
}

// ----- drawing -----
function drawShopWall() {
  const c = ctx;
  c.fillStyle = '#8b5a3c'; c.fillRect(40, 26, ROOM_W - 80, 60);
  const cols = ['#e2475f', '#f6d65a', '#7ec8f0', '#8fd49a', '#b58cf0', '#ff8a5c'];
  for (let i = 0; i < 12; i++) {
    c.fillStyle = cols[i % cols.length];
    c.beginPath(); c.ellipse(60 + i * 40, 70, 9, 12, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#3a2418'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'center';
  c.fillText('MARKET', ROOM_W / 2, 20);
  c.textAlign = 'start';
}

function drawBankWall() {
  const c = ctx;
  for (const x of [60, 220, 340, 500]) { c.fillStyle = '#f0f4f8'; c.fillRect(x, 28, 16, 72); c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x + 12, 28, 4, 72); }
  c.fillStyle = '#4a5a6a'; c.beginPath(); c.arc(ROOM_W - 90, 60, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9fb0c0'; c.beginPath(); c.arc(ROOM_W - 90, 60, 24, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2b3642'; c.font = 'bold 20px Georgia, serif'; c.textAlign = 'center';
  c.fillText('HAY & COIN BANK', ROOM_W / 2, 20);
  c.textAlign = 'start';
}

function drawHomeWall(r) {
  const c = ctx, lit = nightLevel > 0.3;
  c.fillStyle = lit ? '#ffd873' : '#9fd3ef';
  c.fillRect(120, 22, 90, 60);
  c.fillStyle = '#fbf7ee'; c.fillRect(163, 22, 4, 60); c.fillRect(120, 50, 90, 4);
}

function drawFurn(id, s) {
  const c = ctx, x = s.x, y = s.y, w = s.w, h = s.h;
  switch (id) {
    case 'bed':
      rct(c, x, y + h * 0.35, w, h * 0.65, '#8b5a3c');
      rct(c, x + 4, y + h * 0.45, w - 8, h * 0.4, '#f4eee2');
      rct(c, x + w * 0.38, y + h * 0.45, w * 0.62 - 4, h * 0.4, '#7fa8d6');
      elp(c, x + w * 0.18, y + h * 0.56, w * 0.11, h * 0.14, '#ffffff');
      break;
    case 'table':
      elp(c, x + w / 2, y + h * 0.22, w / 2, h * 0.2, '#b8864f');
      rct(c, x + w / 2 - 4, y + h * 0.3, 8, h * 0.7, '#7a4f2b');
      break;
    case 'rug':
      rct(c, x, y, w, h, '#b65c4a');
      rct(c, x + 8, y + 6, w - 16, h - 12, '#e8c27a');
      rct(c, x + 20, y + 14, w - 40, h - 28, '#b65c4a');
      break;
    case 'lamp': {
      rct(c, x + w / 2 - 1.5, y + h * 0.4, 3, h * 0.6, '#4a4a4a');
      poly(c, '#f6e2a8', [x, y + h * 0.4, x + w, y + h * 0.4, x + w * 0.7, y, x + w * 0.3, y]);
      if (nightLevel > 0.3) { c.fillStyle = 'rgba(255,210,120,.22)'; c.beginPath(); c.arc(x + w / 2, y + h * 0.5, 46, 0, Math.PI * 2); c.fill(); }
      break;
    }
    case 'painting':
      rct(c, x, y, w, h, '#6b4a2e');
      rct(c, x + 5, y + 5, w - 10, h - 10, '#bfe3f2');
      circ(c, x + w * 0.7, y + h * 0.35, 8, '#ffd76a');
      poly(c, '#7fb86a', [x + 5, y + h - 5, x + w * 0.4, y + h * 0.5, x + w - 5, y + h - 5]);
      break;
    case 'shelf':
      rct(c, x, y, w, h, '#8b5a3c');
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        rct(c, x + 4 + i * 17, y + 6 + row * 34, 12, 26, ['#e2475f', '#f6d65a', '#7ec8f0', '#8fd49a'][(i + row) % 4]);
      }
      break;
    case 'desk':
      rct(c, x, y + h * 0.2, w, h * 0.2, '#a8743f');
      rct(c, x + 6, y + h * 0.4, 8, h * 0.6, '#7a4f2b');
      rct(c, x + w - 14, y + h * 0.4, 8, h * 0.6, '#7a4f2b');
      rct(c, x + w * 0.3, y + h * 0.05, 14, 10, '#fbf7ee');
      break;
  }
}

function drawInsideActor(a) {
  if (!a.built) return;
  drawShadow(a.x, a.y);
  ctx.save();
  ctx.translate(a.x, a.y);
  const s = COQ_PX / COQ_H;
  ctx.scale(s * a.dir, -s);
  gameRenderer.draw(a.built.skeleton);
  ctx.restore();
}

function drawRoom() {
  const r = inside, c = ctx;
  c.fillStyle = r.wall; c.fillRect(0, 0, ROOM_W, 100);
  c.fillStyle = r.floor; c.fillRect(0, 100, ROOM_W, ROOM_H - 100);
  for (let y = 116; y < ROOM_H; y += 28) line(c, 'rgba(0,0,0,.08)', 1.2, [0, y, ROOM_W, y]);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 96, ROOM_W, 5);

  if (r.kind === 'shop') drawShopWall();
  else if (r.kind === 'bank') drawBankWall();
  else if (r.civic) drawCivicWall(r);
  else drawHomeWall(r);

  const home = r.kind === 'home' && r.owned ? econ.homes[r.key] : null;
  if (home && home.furniture.painting) drawFurn('painting', HOME_SLOTS.painting);
  if (home && home.furniture.rug) drawFurn('rug', HOME_SLOTS.rug);

  // everything that stands on the floor is sorted by how far forward it is
  const things = [];
  if (r.kind === 'home') {
    things.push({ y: HOME_SLOTS.desk.y + HOME_SLOTS.desk.h, draw: () => drawFurn('desk', HOME_SLOTS.desk) });
    if (home) {
      for (const id of Object.keys(home.furniture)) {
        const s = HOME_SLOTS[id];
        if (!s || s.wall || s.flat) continue;
        things.push({ y: s.y + s.h, draw: () => drawFurn(id, s) });
      }
    }
  }
  if (r.counter) {
    things.push({ y: 240, draw: () => { c.fillStyle = '#8b5a3c'; c.fillRect(110, 196, 340, 44); c.fillStyle = '#c99d66'; c.fillRect(110, 196, 340, 6); } });
  }
  if (r.keeper) things.push({ y: r.keeper.y, draw: () => drawInsideActor(r.keeper) });
  things.push({ y: player.y, draw: () => drawInsideActor(player) });
  things.sort((p, q) => p.y - q.y);
  for (const t of things) t.draw();

  // exit door
  c.fillStyle = '#3c2a1a'; c.fillRect(DOOR.x - 40, ROOM_H - 24, 80, 24);
  c.fillStyle = '#ffd76a'; c.font = '12px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('EXIT', DOOR.x, ROOM_H - 8);
  c.textAlign = 'start';
}

function drawCivicWall(r) {
  const c = ctx;
  c.fillStyle = '#2b2b2b'; c.font = 'bold 22px Georgia, serif'; c.textAlign = 'center';
  c.fillText(r.title.toUpperCase(), ROOM_W / 2, 40);
  c.textAlign = 'start';
  c.fillStyle = 'rgba(0,0,0,.12)';
  for (let i = 0; i < 5; i++) c.fillRect(60 + i * 100, 56, 60, 34);      // framed notices
  c.fillStyle = '#c4453c'; c.fillRect(ROOM_W - 60, 60, 18, 18);           // a red badge
}
