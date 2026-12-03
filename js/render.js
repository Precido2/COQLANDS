// ---------- game update ----------
let _placeText = '', _clockText = '';

function update(dt) {
  time += dt;
  const p = player;

  let ix = 0, iy = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) ix -= 1;
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) ix += 1;
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) iy -= 1;
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) iy += 1;
  if (touchVec) { ix = touchVec.x; iy = touchVec.y; }

  const len = Math.hypot(ix, iy);
  const moving = len > 0.05;
  const run = keys.has('Shift');
  const speed = run ? RUN : WALK;
  if (moving) {
    const k = Math.min(1, len) / len * speed * dt;
    moveActor(p, ix * k, iy * k, 10);
    if (Math.abs(ix) > 0.1) p.dir = ix < 0 ? -1 : 1;
  }

  if (p.built) {
    const want = !moving ? 'Idle' : run ? 'Run_Fast' : 'Walk';
    if (p.action !== want) setAction(p, want, true);
    p.built.state.update(dt);
    p.built.state.apply(p.built.skeleton);
    p.built.skeleton.updateWorldTransform(spine.Physics.update);
  }

  camX += (p.x - camX) * Math.min(1, dt * 8);
  camY += (p.y - camY) * Math.min(1, dt * 8);

  for (const a of npcs) {
    const d = dist(a.x, a.y, p.x, p.y);
    if (!a.built) {
      if (d < ACT_ON && !a.failed) ensureBuilt(a);
      continue;
    }
    if (d > ACT_OFF && !a.busy) { a.built = null; continue; }

    if (a.action === '') setAction(a, 'Idle', true);
    const cur = a.built.state.getCurrent(0);
    if (a.oneShot && (!cur || cur.isComplete())) setAction(a, 'Idle', true);

    if (a.action === 'Walk') {
      const dx = a.tx - a.x, dy = a.ty - a.y, dd = Math.hypot(dx, dy);
      if (dd < 6) {
        setAction(a, 'Idle', true); a.timer = 1.5;
      } else {
        const bx = a.x, by = a.y;
        moveActor(a, dx / dd * NPC_WALK * dt, dy / dd * NPC_WALK * dt, 10);
        if (Math.abs(dx) > 0.2) a.dir = dx < 0 ? -1 : 1;
        if (Math.hypot(a.x - bx, a.y - by) < 0.01) { setAction(a, 'Idle', true); a.timer = 1.5; }
      }
    }
    a.timer -= dt;
    if (a.timer <= 0 && !a.oneShot) pickAction(a);

    if (!a.collected && d < COLLECT_R) collect(a);

    a.built.state.update(dt);
    a.built.state.apply(a.built.skeleton);
    a.built.skeleton.updateWorldTransform(spine.Physics.update);
  }

  const biome = biomeAt(p.x, p.y);
  updateDayNight(dt);
  updateWeather(dt, biome);

  const weather = biome.id === 'frost' ? ' · Snowfall' : rainLevel > 0.35 ? ' · Rain' : '';
  const place = biome.name, clock = timeLabel() + weather;
  if (place !== _placeText) { $('place').textContent = place; _placeText = place; }
  if (clock !== _clockText) { $('clock').textContent = clock; _clockText = clock; }
  $('progress').textContent = `${found.size} / ${totalTraits} traits found`;
}

// ---------- game draw ----------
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
    if (a.built && a.x > vx0 && a.x < vx1 && a.y > vy0 && a.y < vy1) items.push({ y: a.y, k: 2, a });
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
