// ---------- NPC minds: needs, goals, money, opinions and gossip ----------
// Each coq has needs that drift over time (hunger, energy, company). Every few seconds it
// weighs what it needs against the time of day and picks a goal: work, eat, rest, socialise
// or stroll. Goals take them to real places in town (the market, the bank, their own home).
// NPCs are simulated everywhere, even off-screen; only nearby ones get a skeleton.
const FAR = { x: -1e9, y: -1e9 };   // stands in for the player while they are indoors
const claimedHomes = new Set();     // houseKeys already lived in
const occupants = {};               // houseKey -> npc who lives there
const ACT_EVERY = 4;                // seconds between a coq's decisions

const isDaytime = t => t >= 0.26 && t < 0.79;     // roughly 6:15 to 19:00
const isNight = t => t >= 0.82 || t < 0.2;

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

function homeDoor(a) { return a.home ? { x: a.home.x, y: a.home.y + 8 } : null; }

function initLife(a) {
  a.name = a.soul.name;
  a.role = a.soul.job;
  const home = nearestHouse(a.hx, a.hy, 1400);
  a.home = null;
  if (home && hash(a.k * 5.1) < 0.7) {         // 30% of coqs have no home and sleep in the street
    a.home = home;
    claimedHomes.add(houseKey(home));
    occupants[houseKey(home)] = a;
  }
  a.homeless = !a.home;
  const wp = WORKPLACE[a.soul.job];
  a.workSpot = null;
  if (wp === 'park') a.workSpot = nearestPark(a.hx, a.hy);
  else if (wp && INSTITUTION_POS[wp]) a.workSpot = INSTITUTION_POS[wp];
  a.wage = JOB_WAGE[a.soul.job] || 14;
  a.wallet = a.wage * (2 + hash(a.k * 7.7) * 4);
  a.hunger = 0.2 + hash(a.k * 1.3) * 0.4;
  a.energy = 0.9;
  a.social = 0.4 + hash(a.k * 2.2) * 0.4;
  a.op = 0;                                    // opinion of the player, -1..1
  a.goal = null; a.thinkT = 0;
  a.state = ''; a.hidden = false; a.moved = false;
  a.tx = a.x; a.ty = a.y; a.idleT = Math.random() * 3; a.stuckT = 0;
  a.partner = null; a.partnerT = 0;
  a.bubble = ''; a.bubbleT = 0;
  a.chatT = 4 + hash(a.k) * 10;
  a.ambT = 6 + hash(a.k * 2.3) * 10;
  a.actT = 1; a.oneShot = false;
}

// ----- deciding -----
function scoreGoals(a, t) {
  const day = isDaytime(t), night = isNight(t);
  const s = {};
  s.work = day && a.workSpot && a.energy > 0.2 ? 0.85 + (a.wallet < 60 ? 0.2 : 0) - (a.energy < 0.5 ? 0.2 : 0) : 0;
  if (day && !a.workSpot && a.home) s.work = 0.35;   // tends the garden or shop at home
  s.eat = a.hunger > 0.5 ? (a.hunger - 0.3) * 2.2 : 0;
  s.rest = (1 - a.energy) * 1.3 + (night ? 0.9 : 0) + (a.energy < 0.2 ? 0.8 : 0);
  s.social = a.social < 0.7 && (day || t >= 0.7) ? (1 - a.social) * 1.1 : 0;
  s.stroll = 0.18;
  return s;
}

// Game seconds, measured from the start of the session, for "try again later" timers.
let gameClock = 0;
const clock = () => gameClock;

function pickGoal(a) {
  const s = scoreGoals(a, dayTime);
  if (a.skip && a.skip.until > clock()) s[a.skip.kind] = -1;
  let best = 'stroll', bv = -1;
  for (const k in s) if (s[k] > bv) { bv = s[k]; best = k; }
  if (a.goal && s[a.goal.kind] !== undefined && s[a.goal.kind] + 0.15 >= bv) return;
  setGoal(a, best);
}

function setGoal(a, kind) {
  const g = { kind, x: null, y: null, arrived: false, place: null };
  if (kind === 'work') {
    const p = a.workSpot || homeDoor(a);
    if (p) { g.x = p.x; g.y = p.y; }
  } else if (kind === 'eat') {
    const market = INSTITUTION_POS.market;
    if (market && a.wallet >= 6) { g.x = market.x; g.y = market.y; g.place = 'market'; }
    else { const p = homeDoor(a); if (p) { g.x = p.x; g.y = p.y; g.place = 'home'; } }
    if (g.x === null) { a.hunger = Math.max(0, a.hunger - 0.25); a.goal = null; return; }  // eats wild berries
  } else if (kind === 'rest') {
    const p = homeDoor(a);
    if (p) { g.x = p.x; g.y = p.y; } else { g.x = a.x; g.y = a.y; }
  } else if (kind === 'social') {
    a.partner = pickPartner(a);
    if (!a.partner) { a.goal = null; return; }
  }
  a.goal = g;
  if (Math.random() < 0.35) say(a, oneOf(GOAL_LINES[kind]), 3);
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

function goalTarget(a, g) {
  if (g.kind === 'social') return a.partner ? { x: a.partner.x, y: a.partner.y } : null;
  if (g.kind === 'stroll' || g.x === null) return null;
  return { x: g.x, y: g.y };
}

function onArrive(a, g) {
  if (g.kind === 'eat') {
    if (g.place === 'market' && a.wallet >= 6) { a.wallet -= 6; a.hunger = Math.max(0, a.hunger - 0.7); say(a, 'Mmm, fresh berries!', 4); }
    else { a.hunger = Math.max(0, a.hunger - 0.35); say(a, 'Simple soup at home.', 3); }
    a.goal = null;
    a.thinkT = 0;
  }
}

// Something to say when a coq is in trouble, or about the player.
function ambientLine(a) {
  if (a.hunger > 0.75) return 'I am starving...';
  if (a.energy < 0.25) return 'I need a bed.';
  if (a.op > 0.5) return 'You are one of the good ones.';
  if (a.op < -0.3) return 'Hmph. You took my trait, remember?';
  const g = a.goal ? a.goal.kind : 'stroll';
  if (g === 'work') return oneOf(JOB_LINES[a.soul.job]);
  if (g === 'rest') return oneOf(HOME_LINES);
  if (g === 'social') return oneOf(CHAT_LINES);
  return oneOf(PERSONA_AMBIENT[a.soul.personas[0]]);
}

function say(a, text, secs) { a.bubble = text; a.bubbleT = secs; }

function nearbyAwake(a, r) {
  for (const o of npcs) if (o !== a && !o.hidden && dist(a.x, a.y, o.x, o.y) < r) return o;
  return null;
}

// Homeless coqs with savings buy an unclaimed house. Rare, so the town changes slowly.
function maybeBuyHouse(a) {
  if (a.home || a.wallet < 600 || Math.random() > 0.004) return;
  const h = nearestHouse(a.x, a.y, 1200);
  if (!h || ownsHouseKey(houseKey(h))) return;
  const price = houseValue(h);
  if (a.wallet < price) return;
  a.wallet -= price;
  a.home = h;
  claimedHomes.add(houseKey(h));
  occupants[houseKey(h)] = a;
  a.homeless = false;
}
function ownsHouseKey(k) { return !!econ.homes[k]; }

// ----- one frame of life for every coq -----
function updateNpcs(dt, pl) {
  const near = pl.x > -1e8;
  gameClock += dt;
  for (const a of npcs) {
    const d = near ? dist(a.x, a.y, pl.x, pl.y) : Infinity;

    a.thinkT -= dt;
    if (a.thinkT <= 0 || !a.goal) { pickGoal(a); a.thinkT = ACT_EVERY + Math.random() * 2; }
    const g = a.goal || { kind: 'stroll', x: null, y: null, arrived: false };

    // needs
    a.hunger = clamp(a.hunger + dt / 260, 0, 1);
    a.social = clamp(a.social - dt / 420, 0, 1);
    const tg = goalTarget(a, g);
    const atGoal = tg && dist(a.x, a.y, tg.x, tg.y) < 14;
    if (g.kind === 'rest' && atGoal) a.energy = clamp(a.energy + dt * (a.home ? 0.05 : 0.02), 0, 1);   // a bench rest is worse than a bed
    else a.energy = clamp(a.energy - dt * 0.003, 0, 1);
    if (g.kind === 'work' && atGoal) a.wallet += a.wage * dt / 90;
    if (g.kind === 'social' && a.partner && dist(a.x, a.y, a.partner.x, a.partner.y) < 70) a.social = clamp(a.social + dt * 0.08, 0, 1);
    if (a.wallet > 600) maybeBuyHouse(a);

    // where to, and walking
    const atHome = !!a.home && dist(a.x, a.y, a.home.x, a.home.y + 8) < 16;
    a.hidden = isNight(dayTime) && atHome && g.kind === 'rest';
    a.moved = false;
    if (!a.hidden) {
      const anchor = homeDoor(a) || { x: a.hx, y: a.hy };
      if (tg) { if (dist(a.tx, a.ty, tg.x, tg.y) > 4) { a.tx = tg.x; a.ty = tg.y; } }
      else if (dist(a.tx, a.ty, anchor.x, anchor.y) > 200) { a.tx = anchor.x; a.ty = anchor.y; }

      const dx = a.tx - a.x, dy = a.ty - a.y, dd = Math.hypot(dx, dy);
      if (dd > 6) {
        const bx = a.x, by = a.y;
        moveActor(a, dx / dd * NPC_WALK * dt, dy / dd * NPC_WALK * dt, 10);
        a.moved = Math.hypot(a.x - bx, a.y - by) > 0.02;
        if (Math.abs(dx) > 0.2) a.dir = dx < 0 ? -1 : 1;
        a.stuckT = a.moved ? 0 : a.stuckT + dt;
        if (a.stuckT > 1.5) {                         // blocked: change plan, don't retry the same thing
          a.stuckT = 0;
          if (tg && g.kind === 'rest') { a.goal = { kind: 'rest', x: a.x, y: a.y, arrived: false, place: null }; }   // can't get home: rest here
          else if (tg) { a.skip = { kind: g.kind, until: clock(a) + 25 }; a.goal = null; a.thinkT = 0; }
          else { a.tx = a.x; a.ty = a.y; a.idleT = 1; }
        }
      } else {
        a.stuckT = 0;
        if (tg) {
          if (!g.arrived) { g.arrived = true; onArrive(a, g); }
        } else {
          a.idleT -= dt;
          if (a.idleT <= 0) {
            const R = g.kind === 'social' ? 150 : 110;
            const ang = Math.random() * 6.2832, rr = Math.random() * R;
            const nx = clamp(anchor.x + Math.cos(ang) * rr, 40, WORLD - 40);
            const ny = clamp(anchor.y + Math.sin(ang) * rr, 40, WORLD - 40);
            if (!blockedAt(nx, ny, 10)) { a.tx = nx; a.ty = ny; }
            a.idleT = 2 + Math.random() * 4;
          }
        }
      }
    }

    // talking: coqs who meet share what they think of you
    if (a.bubbleT > 0) { a.bubbleT -= dt; if (a.bubbleT <= 0) a.bubble = ''; }
    a.chatT -= dt;
    if (a.chatT <= 0) {
      a.chatT = 8 + Math.random() * 10;
      if (!a.hidden) {
        const o = nearbyAwake(a, 90);
        if (o) {
          const m = (a.op + o.op) / 2;
          a.op += (m - a.op) * 0.3; o.op += (m - o.op) * 0.3;
          if (a.bubbleT <= 0 && o.bubbleT <= 0) { say(a, oneOf(CHAT_LINES), 4); say(o, oneOf(CHAT_LINES), 4); }
        }
      }
    }
    a.ambT -= dt;
    if (near && !a.hidden && a.ambT <= 0 && d < 170) {
      a.ambT = 14 + Math.random() * 12;
      if (a.bubbleT <= 0) say(a, ambientLine(a), 4);
    }

    // skeleton management and trait collection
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
