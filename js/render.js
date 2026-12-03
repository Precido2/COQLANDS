// ---------- update loop and drawing for the world and interiors ----------
let _placeText = '', _clockText = '', _walletText = '', _goalText = '', _parcelText = '';

// Reads keyboard or touch into a movement vector. Dialogues and panels freeze movement.
function readMove() {
  let ix = 0, iy = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) ix -= 1;
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) ix += 1;
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) iy -= 1;
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) iy += 1;
  if (touchVec) { ix = touchVec.x; iy = touchVec.y; }
  if (dlg.open || panelOpen || mapOpen) { ix = 0; iy = 0; }
  return { ix, iy };
}

function animatePlayer(dt, moving, run) {
  const p = player;
  if (!p.built) return;
  const want = !moving ? 'Idle' : run ? 'Run_Fast' : 'Walk';
  if (p.action !== want) setAction(p, want, true);
  p.built.state.update(dt);
  p.built.state.apply(p.built.skeleton);
  p.built.skeleton.updateWorldTransform(spine.Physics.update);
}

function updateWorld(dt) {
  const p = player;
  const { ix, iy } = readMove();
  const len = Math.hypot(ix, iy), moving = len > 0.05, run = keys.has('Shift');
  const speed = run ? RUN : WALK;
  if (moving) {
    const k = Math.min(1, len) / len * speed * dt;
    moveActor(p, ix * k, iy * k, 10);
    if (Math.abs(ix) > 0.1) p.dir = ix < 0 ? -1 : 1;
  }
  animatePlayer(dt, moving, run);
  camX += (p.x - camX) * Math.min(1, dt * 8);
  camY += (p.y - camY) * Math.min(1, dt * 8);
  updateNpcs(dt, p);
}

function update(dt) {
  time += dt;
  if (inside) updateInterior(dt);
  else updateWorld(dt);
  const bx = inside ? inside.returnX : player.x, by = inside ? inside.returnY : player.y;
  updateDayNight(dt);
  updateWeather(dt, biomeAt(bx, by));
  updateInteraction();
  updateHud();
  updateCompass();
}

// ----- HUD -----
function setText(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

function updateHud() {
  const biome = biomeAt(player.x, player.y);
  const place = inside ? inside.title : biome.name;
  const weather = inside ? '' : biome.id === 'frost' ? ' · Snowfall' : rainLevel > 0.35 ? ' · Rain' : '';
  setText('place', place);
  setText('clock', timeLabel() + ' · Day ' + econ.day + weather);
  setText('progress', `${found.size} / ${totalTraits} traits found`);
  setText('wallet', `Coins ${fmt(econ.coins)} · Net worth ${fmt(netWorth())}`);

  const obj = currentObjective();
  setText('goal', obj ? 'Goal: ' + obj.text : 'Goal: all done. Play freely and grow your empire.');
  setText('parcel', econ.quest ? `Parcel for ${econ.quest.targetName} · ${compassTo(econ.quest.targetId)}` : '');
}

// ----- world drawing -----
function drawShadow(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(x, y, COQ_PX * 0.22, COQ_PX * 0.06, 0, 0, Math.PI * 2); ctx.fill();
}

function drawActor(a) {
  if (!a.built) return;
  drawShadow(a.x, a.y);
  ctx.save();
  ctx.translate(a.x, a.y);
  const s = COQ_PX / COQ_H;
  ctx.scale(s * a.dir, -s);
  gameRenderer.draw(a.built.skeleton);
  ctx.restore();
}

function worldTransform(z) {
  ctx.setTransform(DPR * z, 0, 0, DPR * z, (W / 2 - camX * z) * DPR, (H / 2 - camY * z) * DPR);
}

function draw() {
  if (inside) drawInterior();
  else drawWorld();
}

function drawInterior() {
  const sc = Math.min(W / ROOM_W, H / ROOM_H) * 0.94;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#17130f';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(DPR * sc, 0, 0, DPR * sc, DPR * (W - ROOM_W * sc) / 2, DPR * (H - ROOM_H * sc) / 2);
  drawRoom();
}

function drawWorld() {
  const z = ZOOM;
  lights.length = 0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1b2a22';
  ctx.fillRect(0, 0, W, H);
  worldTransform(z);

  const halfW = W / (2 * z) + 160, halfH = H / (2 * z) + 160;
  const vx0 = camX - halfW, vx1 = camX + halfW, vy0 = camY - halfH, vy1 = camY + halfH;
  const gx0 = Math.max(0, Math.floor(vx0 / TILE)), gx1 = Math.min(GRID - 1, Math.floor(vx1 / TILE));
  const gy0 = Math.max(0, Math.floor(vy0 / TILE)), gy1 = Math.min(GRID - 1, Math.floor(vy1 / TILE));

  // ground
  for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) drawTile(tileInfo(gx, gy), time);
  drawRoads(vx0, vx1, vy0, vy1);

  // structures in view; flat landmark layers go straight onto the ground
  const structs = [];
  for (let cx = Math.floor(vx0 / CELL) - 1; cx <= Math.floor(vx1 / CELL) + 1; cx++)
    for (let cy = Math.floor(vy0 / CELL) - 1; cy <= Math.floor(vy1 / CELL) + 1; cy++)
      for (const s of structuresInCell(cx, cy)) structs.push(s);
  for (const s of structs) {
    if (!s.ground) continue;
    ctx.save(); ctx.translate(s.x, s.y); s.ground(ctx, time); ctx.restore();
  }

  // things that get depth-sorted: houses, landmark parts, props, coqs
  const items = [];
  for (const s of structs) {
    if (s.kind === 'house') items.push({ y: s.y, k: 0, h: s });
    else for (const p of s.parts) items.push({ y: s.y + p.dy, k: 3, L: s, p });
  }
  for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
    const o = objectAt(gx, gy);
    if (o) items.push({ y: o.y, k: 1, o });
  }
  for (const a of npcs) {
    if (a.built && !a.hidden && a.x > vx0 && a.x < vx1 && a.y > vy0 && a.y < vy1) items.push({ y: a.y, k: 2, a });
  }
  items.push({ y: player.y, k: 2, a: player });

  items.sort((p, q) => p.y - q.y);
  for (const it of items) {
    if (it.k === 0) drawHouse(it.h);
    else if (it.k === 1) drawProp(it.o, time);
    else if (it.k === 3) {
      ctx.save(); ctx.translate(it.L.x + it.p.dx, it.L.y + it.p.dy); it.p.draw(ctx, time, it.L); ctx.restore();
    } else drawActor(it.a);
  }

  worldTransform(z);
  drawBubbles();
  drawWaypoint(time);
  drawEntrances(z);
  drawClouds(time);
  drawAmbient(time);

  // night tint, then glow lights on top of it, then rain
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawTint();
  worldTransform(z);
  drawLights(z);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawRain(time);
}

// Small signs over houses and places you can walk into.
function drawEntrances(z) {
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const near = [];
  for (const s of structuresNear(player.x, player.y, 1)) {
    if (s.kind === 'house' && dist(player.x, player.y, s.x, s.y + 8) < 150) near.push({ s, label: targetLabel({ type: 'house', h: s }) });
    else if (s.kind === 'lm' && PLACES[s.id] && dist(player.x, player.y, s.x, s.y + 16) < 180) near.push({ s, label: PLACES[s.id].title });
  }
  for (const n of near) {
    const w = ctx.measureText(n.label).width + 16;
    const y = n.s.y - (n.s.kind === 'house' ? n.s.look.wh + n.s.look.rh + 26 : INSTITUTIONS[n.s.id] ? 200 : 110);
    ctx.fillStyle = 'rgba(12,18,26,.72)';
    bubblePath(n.s.x - w / 2, y - 12, w, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#fbf7ee';
    ctx.fillText(n.label, n.s.x, y + 4);
  }
  ctx.textAlign = 'start';
}
