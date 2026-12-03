// ---------- NPC daily life: routines, walking, chatter, speech bubbles ----------
// NPCs are simulated everywhere in the world, even off-screen, so the town keeps moving.
// Only the ones near the player get a skeleton built and animated.
const FAR = { x: -1e9, y: -1e9 };   // stands in for the player while they are indoors
const claimedHomes = new Set();     // houseKey of houses already lived in
const occupants = {};               // houseKey -> npc who lives there

// dayTime 0..1. Work in the morning, socialise at midday, head home at dusk, sleep at night.
function scheduleOf(t) {
  if (t >= 0.22 && t < 0.42) return 'work';
  if (t >= 0.42 && t < 0.6) return 'social';
  if (t >= 0.6 && t < 0.76) return 'home';
  return 'sleep';
}

function structuresNear(x, y, rad) {
  const out = [];
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  for (let i = -rad; i <= rad; i++) for (let j = -rad; j <= rad; j++) {
    for (const s of structuresInCell(cx + i, cy + j)) out.push(s);
  }
  return out;
}

function nearestHouse(x, y, max) {
  let best = null, bd = max;
  for (const s of structuresNear(x, y, 2)) {
    if (s.kind !== 'house' || claimedHomes.has(houseKey(s))) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function nearestLandmark(x, y, id, max) {
  let best = null, bd = max;
  for (const s of structuresNear(x, y, 2)) {
    if (s.kind !== 'lm' || s.id !== id) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function initLife(a) {
  a.name = a.soul.name;
  a.role = a.soul.job;
  const home = nearestHouse(a.hx, a.hy, 1400);
  if (home) { claimedHomes.add(houseKey(home)); occupants[houseKey(home)] = a; }
  a.home = home;
  const wpId = WORKPLACE[a.soul.job];
  const wp = wpId ? nearestLandmark(a.hx, a.hy, wpId, 1800) : null;
  a.work = wp ? { x: wp.x, y: wp.y + 16 } : null;     // stand in front of the building
  a.state = '';
  a.hidden = false;
  a.moved = false;
  a.partner = null; a.partnerT = 0;
  a.tx = a.x; a.ty = a.y; a.idleT = Math.random() * 3; a.stuckT = 0;
  a.phaseOff = (hash(a.k * 3.91) - 0.5) * 0.05;       // not everyone wakes at the same moment
  a.bubble = ''; a.bubbleT = 0;
  a.chatT = 4 + hash(a.k) * 10;
  a.ambT = 6 + hash(a.k * 2.3) * 10;
  a.actT = 1; a.oneShot = false;
}

// Where an NPC should be heading for the current state.
function anchorFor(a, st) {
  if (st === 'work' && a.work) return a.work;
  if (st === 'social' && a.partner) return { x: a.partner.x, y: a.partner.y };
  if ((st === 'home' || st === 'sleep') && a.home) return { x: a.home.x, y: a.home.y + 8 };
  if (a.home && st === 'work') return { x: a.home.x, y: a.home.y + 24 };
  return { x: a.hx, y: a.hy };
}

function pickPartner(a) {
  let best = null, bd = 500;
  for (const o of npcs) {
    if (o === a || o.hidden) continue;
    const d = dist(a.x, a.y, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

function nearbyAwake(a, r) {
  for (const o of npcs) if (o !== a && !o.hidden && dist(a.x, a.y, o.x, o.y) < r) return o;
  return null;
}

function say(a, text, secs) { a.bubble = text; a.bubbleT = secs; }

function ambientLine(a) {
  const s = a.soul;
  if (a.state === 'work') return oneOf(JOB_LINES[s.job]);
  if (a.state === 'home') return oneOf(HOME_LINES);
  if (a.state === 'social') return oneOf(CHAT_LINES);
  return oneOf(PERSONA_AMBIENT[s.personas[0]]);
}

function updateNpcs(dt, pl) {
  const near = pl.x > -1e8;
  for (const a of npcs) {
    const d = near ? dist(a.x, a.y, pl.x, pl.y) : Infinity;

    // ----- routine -----
    const st = scheduleOf((dayTime + a.phaseOff + 1) % 1);
    if (st !== a.state) {
      a.state = st; a.partner = null; a.partnerT = 0;
      const anc0 = anchorFor(a, st);
      a.tx = anc0.x; a.ty = anc0.y; a.idleT = 0; a.stuckT = 0;
    }
    if (st === 'social') {
      a.partnerT -= dt;
      if (a.partnerT <= 0 || !a.partner || a.partner.hidden) { a.partner = pickPartner(a); a.partnerT = 8 + Math.random() * 6; }
    }
    const anc = anchorFor(a, st);
    const atHome = !!a.home && dist(a.x, a.y, a.home.x, a.home.y + 8) < 16;
    if (st === 'sleep' && atHome) a.hidden = true;
    else if (st !== 'sleep') a.hidden = false;

    // ----- walking and strolling -----
    a.moved = false;
    if (!a.hidden) {
      if (dist(a.tx, a.ty, anc.x, anc.y) > 200) { a.tx = anc.x; a.ty = anc.y; }
      const dx = a.tx - a.x, dy = a.ty - a.y, dd = Math.hypot(dx, dy);
      if (dd > 6) {
        const bx = a.x, by = a.y;
        moveActor(a, dx / dd * NPC_WALK * dt, dy / dd * NPC_WALK * dt, 10);
        a.moved = Math.hypot(a.x - bx, a.y - by) > 0.02;
        if (Math.abs(dx) > 0.2) a.dir = dx < 0 ? -1 : 1;
        a.stuckT = a.moved ? 0 : a.stuckT + dt;
        if (a.stuckT > 1.2) { a.tx = a.x; a.ty = a.y; a.stuckT = 0; a.idleT = 1; }
      } else {
        a.stuckT = 0;
        a.idleT -= dt;
        if (a.idleT <= 0) {
          const R = st === 'social' ? 150 : 110;
          const ang = Math.random() * 6.2832, rr = Math.random() * R;
          const nx = clamp(anc.x + Math.cos(ang) * rr, 40, WORLD - 40);
          const ny = clamp(anc.y + Math.sin(ang) * rr, 40, WORLD - 40);
          if (!blockedAt(nx, ny, 10)) { a.tx = nx; a.ty = ny; }
          a.idleT = 2 + Math.random() * 4;
        }
      }
    }

    // ----- talking -----
    if (a.bubbleT > 0) { a.bubbleT -= dt; if (a.bubbleT <= 0) a.bubble = ''; }
    a.chatT -= dt;
    if (a.chatT <= 0) {
      a.chatT = 8 + Math.random() * 10;
      if (!a.hidden) {
        const o = nearbyAwake(a, 90);
        if (o && a.bubbleT <= 0 && o.bubbleT <= 0) { say(a, oneOf(CHAT_LINES), 4); say(o, oneOf(CHAT_LINES), 4); }
      }
    }
    a.ambT -= dt;
    if (near && !a.hidden && a.ambT <= 0 && d < 170) {
      a.ambT = 14 + Math.random() * 12;
      if (a.bubbleT <= 0) say(a, ambientLine(a), 4);
    }

    // ----- skeleton management and trait collection -----
    if (!a.built) {
      if (!a.hidden && !a.failed && d < ACT_ON) ensureBuilt(a);
    } else if (a.hidden || (d > ACT_OFF && !a.busy)) {
      a.built = null; a.action = ''; a.oneShot = false;
    }
    if (a.built) animateNpc(a, dt);
    if (near && !a.collected && !a.hidden && d < COLLECT_R) collect(a);
  }
}

// Plays walk, idle fidgets, pecks and flaps. Walking is driven by updateNpcs.
function animateNpc(a, dt) {
  if (a.hidden || !a.built) return;
  let next = null, loop = true;
  if (a.moved) {
    next = 'Walk';
    a.oneShot = false;
  } else {
    if (a.oneShot) {
      const cur = a.built.state.getCurrent(0);
      if (!cur || cur.isComplete()) { a.oneShot = false; a.action = ''; a.actT = 0; }
    }
    if (!a.oneShot) {
      a.actT -= dt;
      if (a.actT <= 0) {
        const r = Math.random();
        if (r < 0.7) { next = 'Idle'; a.actT = 2 + Math.random() * 3; }
        else if (r < 0.82) { next = 'Peck'; loop = false; a.actT = 1.5; }
        else if (r < 0.94) { next = 'Hop'; loop = false; a.actT = 1.5; }
        else { next = 'Flap'; a.actT = 1.5; }
      }
    }
  }
  if (next && next !== a.action) setAction(a, next, loop);
  a.built.state.update(dt);
  a.built.state.apply(a.built.skeleton);
  a.built.skeleton.updateWorldTransform(spine.Physics.update);
}

function bubblePath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Speech bubbles float above the coq that is talking.
function drawBubbles() {
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const halfW = W / ZOOM / 2 + 200, halfH = H / ZOOM / 2 + 200;
  for (const a of npcs) {
    if (!a.bubble || a.hidden || a.bubbleT <= 0) continue;
    if (Math.abs(a.x - camX) > halfW || Math.abs(a.y - camY) > halfH) continue;
    const text = a.bubble.length > 44 ? a.bubble.slice(0, 43) + '…' : a.bubble;
    const w = Math.min(280, ctx.measureText(text).width + 20), h = 24;
    const x = a.x - w / 2, y = a.y - COQ_PX - 14 - h;
    ctx.fillStyle = 'rgba(255,250,240,.96)';
    bubblePath(x, y, w, h, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a.x - 5, y + h); ctx.lineTo(a.x + 5, y + h); ctx.lineTo(a.x, y + h + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d1a10';
    ctx.fillText(text, a.x, y + h / 2 + 1);
  }
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}
