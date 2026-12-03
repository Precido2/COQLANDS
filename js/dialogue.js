// ---------- interaction: prompts, dialogue panel, services, portfolio panel ----------
const INTERACT_NPC = 74, INTERACT_DOOR = 66;
let target = null;          // what the player can act on right now (world mode)
let promptText = '';
let dlgView = null;         // small viewer that draws the speaker's portrait
let panelOpen = false;
const dlg = { open: false, who: null, node: null };

// ----- finding what is in front of the player -----
function findWorldTarget() {
  let best = null, bd = INTERACT_NPC;
  for (const a of npcs) {
    if (a.hidden) continue;
    const d = dist(a.x, a.y, player.x, player.y);
    if (d < bd) { bd = d; best = { type: 'npc', a }; }
  }
  if (best) return best;
  for (const s of structuresNear(player.x, player.y, 1)) {
    if (s.kind === 'house') {
      if (dist(player.x, player.y, s.x, s.y + 8) < INTERACT_DOOR) return { type: 'house', h: s };
    } else if (s.kind === 'lm' && PLACES[s.id]) {
      if (dist(player.x, player.y, s.x, s.y + 16) < 70) return { type: 'place', L: s };
    }
  }
  return null;
}

function targetLabel(t) {
  if (t.type === 'npc') return `Talk to ${t.a.name}`;
  if (t.type === 'place') return `Enter ${PLACES[t.L.id].title}`;
  const k = houseKey(t.h);
  if (econ.homes[k]) return 'Enter your home';
  if (occupants[k]) return `${occupants[k].name}'s house`;
  return `House for sale · ${fmt(houseValue(t.h))} coins`;
}

function setPrompt(text) {
  if (text === promptText) return;
  promptText = text;
  const b = $('prompt');
  if (!text) { b.classList.add('hidden'); return; }
  b.textContent = 'E · ' + text;
  b.classList.remove('hidden');
}

function updateInteraction() {
  if (dlg.open || panelOpen || fading) { target = null; setPrompt(''); return; }
  if (inside) {
    const t = findInsideTarget();
    insideTarget = t;
    setPrompt(t ? t.label : '');
    return;
  }
  target = findWorldTarget();
  setPrompt(target ? targetLabel(target) : '');
}

function interactNow() {
  if (dlg.open) return closeDialog();
  if (inside) return interactInside();
  if (!target) return;
  if (target.type === 'npc') openDialog(target.a, npcRoot(target.a));
  else if (target.type === 'house') openDialog(houseWho(target.h), houseRoot(target.h));
  else enterRoom(PLACES[target.L.id].spec);
}

// ----- dialogue panel -----
function openDialog(who, node) {
  dlg.open = true;
  dlg.who = who;
  keys.clear();
  $('dialog').classList.remove('hidden');
  $('dlg-name').textContent = who.name || '';
  $('dlg-role').textContent = who.role ? cap(who.role) : '';
  if (!dlgView) dlgView = makeViewer($('dlg-portrait'), 96, 96);
  showNode(node);
}

function showNode(node) {
  dlg.node = node;
  $('dlg-text').textContent = typeof node.text === 'function' ? node.text() : node.text;
  const box = $('dlg-choices');
  box.innerHTML = '';
  node.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = (i + 1) + '. ' + c.label;
    b.addEventListener('click', () => pickChoice(c));
    box.appendChild(b);
  });
}

function pickChoice(c) {
  if (c.close) return closeDialog();
  if (c.run) { closeDialog(); return c.run(); }
  if (c.next) return showNode(c.next());
  if (c.act) {
    const r = c.act();
    if (r && typeof r === 'object') return showNode(r);
    if (typeof r === 'string') return showNode({ text: r, choices: [{ label: 'Goodbye', close: true }] });
    return showNode(dlg.node);
  }
}

function closeDialog() {
  dlg.open = false;
  dlg.who = null;
  $('dialog').classList.add('hidden');
}

function dialogDigit(n) {
  if (!dlg.open || !dlg.node) return;
  const c = dlg.node.choices[n - 1];
  if (c) pickChoice(c);
}

// A reply with an optional Back button and a Goodbye button.
function replyNode(text, back) {
  const choices = [];
  if (back) choices.push({ label: 'Back', next: back });
  choices.push({ label: 'Goodbye', close: true });
  return { text, choices };
}

function rootOf(who) {
  if (who.kind === 'npc') return npcRoot(who);
  if (who.kind === 'keeper') return SERVICE_ROOT[who.service](who);
  return houseRoot(who.house);
}

function drawPortrait() {
  if (!dlg.open || !dlgView || !dlg.who || !dlg.who.built) return;
  const v = dlgView, c = v.ctx, cw = v.canvas.width, ch = v.canvas.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cw, ch);
  const s = ch * 0.78 / COQ_H;
  c.setTransform(s, 0, 0, -s, cw / 2, ch * 0.92);
  v.renderer.draw(dlg.who.built.skeleton);
}

// ----- NPC conversation -----
function npcRoot(a) {
  const s = a.soul, friend = friendOf(a.id), choices = [];
  choices.push({ label: 'Say hello', act: () => greet(a) });
  choices.push({ label: 'Tell me about yourself', act: () => replyNode(aboutText(a), () => npcRoot(a)) });
  choices.push({ label: 'Any news?', act: () => replyNode(gossipText(a), () => npcRoot(a)) });
  if (friend >= 3) choices.push({ label: 'Any market tips?', act: () => marketTip(a) });
  if (econ.quest && econ.quest.targetId === a.id) {
    choices.push({ label: `Deliver the parcel from ${econ.quest.giverName}`, act: () => deliverQuest(a) });
  } else if (!econ.quest) {
    choices.push({ label: 'Got any errands for me?', act: () => offerQuest(a) });
  }
  if (s.job === 'banker') choices.push({ label: 'I want to invest', next: () => bankNode(a) });
  if (s.job === 'merchant' || s.job === 'trader') choices.push({ label: 'Show me your shop', next: () => shopNode(a) });
  choices.push({ label: 'Goodbye', close: true });
  let line = `${a.name} looks up. "${oneOf(HELLO[s.personas[0]])}"`;
  if (a.op > 0.5) line += ' They seem glad to see you.';
  else if (a.op < -0.3) line += ' They eye you warily.';
  if (a.hunger > 0.7) line += ` (${a.name} looks famished.)`;
  if (a.energy < 0.25) line += ` (${a.name} yawns.)`;
  return { text: line, choices };
}

function greet(a) {
  if (econ.greeted[a.id] !== econ.day) { econ.greeted[a.id] = econ.day; bumpFriend(a.id, 0.5); }
  a.op = Math.min(1, a.op + 0.1);
  return replyNode(greetingFor(a, friendOf(a.id)), () => npcRoot(a));
}

function marketTip(a) {
  if (econ.tipped[a.id] === econ.day) return replyNode(`${a.name}: "I already told you today. Don't be greedy."`, () => npcRoot(a));
  econ.tipped[a.id] = econ.day;
  const id = oneOf(ASSET_IDS);
  const up = econ.pending[id] >= 0;
  const truthful = Math.random() < 0.75;      // friends are usually right, not always
  const say = (up === truthful) ? 'climb' : 'slip';
  return replyNode(`${a.name}: "Between us, ${ASSETS[id].name} should ${say} tomorrow. Don't tell anyone."`, () => npcRoot(a));
}

// Asks someone (a coq, or the post office) to hand you a parcel to deliver.
function offerQuest(giver, back) {
  back = back || (() => npcRoot(giver));
  if (econ.quest) return replyNode(`${giver.name}: "You're already carrying a parcel, friend."`, back);
  let target = null;
  for (let tries = 0; tries < 20 && !target; tries++) {
    const o = oneOf(npcs);
    if (o.id !== giver.id) target = o;
  }
  if (!target) return replyNode(`${giver.name}: "Nothing for you right now."`, back);
  const reward = 80 + Math.floor(Math.random() * 5) * 15;
  econ.quest = { giverId: giver.id, giverName: giver.name, targetId: target.id, targetName: target.name, reward, day: econ.day };
  logEvent(`Parcel from ${giver.name} for ${target.name} (${reward} coins).`);
  saveGame();
  return replyNode(`${giver.name}: "Take this to ${target.name}. Payment of ${reward} coins when they sign for it."`, back);
}

function deliverQuest(a) {
  const q = econ.quest;
  if (!q || q.targetId !== a.id) return replyNode(`${a.name}: "I don't think that parcel is for me."`, () => npcRoot(a));
  earn(q.reward);
  bumpFriend(a.id, 2);
  a.op = Math.min(1, a.op + 0.3);
  bumpFriend(q.giverId, 1);
  announce(`Parcel delivered to ${a.name}: +${fmt(q.reward)} coins.`);
  econ.quest = null;
  afterChange();
  return replyNode(`${a.name}: "Perfect timing, thank you! Here is your payment."`, () => npcRoot(a));
}

// ----- bank -----
function bankNode(who) {
  const choices = PLANS.map(p => ({
    label: `${p.name}: ${Math.round(p.rate * 100)}% in ${p.days} days`,
    next: () => amountNode(who, p),
  }));
  choices.push({ label: 'My investments', act: () => replyNode(loanReport(), () => bankNode(who)) });
  choices.push({ label: 'Goodbye', close: true });
  return { text: `${who.name}: "What would you like to put to work? Higher returns wait longer, and carry more risk."`, choices };
}

function amountNode(who, plan) {
  const amounts = [100, 250, 500].filter(v => v <= econ.coins);
  if (!amounts.length) return replyNode(`${who.name}: "You need at least 100 coins to invest."`, () => bankNode(who));
  const choices = amounts.map(v => ({
    label: `${fmt(v)} coins`,
    act: () => replyNode(investWith(who, plan, v), () => bankNode(who)),
  }));
  choices.push({ label: 'Back', next: () => bankNode(who) });
  return { text: `${who.name}: "How much goes into the ${plan.name.toLowerCase()}?"`, choices };
}

function loanReport() {
  if (!econ.loans.length) return 'You have no investments right now.';
  return econ.loans.map(l => `${l.who}: ${fmt(l.principal)} in a ${l.planName.toLowerCase()}, pays ${fmt(l.payout)} on day ${l.due}.`).join(' ');
}

// ----- shop: market shares and furniture -----
function shopNode(who) {
  return {
    text: `${who.name}: "${oneOf(SHOP_LINES)}"`,
    choices: [
      { label: 'Buy market shares', next: () => marketNode(who, 'buy') },
      { label: 'Sell market shares', next: () => marketNode(who, 'sell') },
      { label: 'Browse furniture', next: () => furnNode(who) },
      { label: 'Goodbye', close: true },
    ],
  };
}

function marketNode(who, mode) {
  const choices = [];
  for (const id of ASSET_IDS) {
    const p = econ.prices[id], ch = priceChange(id) * 100;
    const tag = `${ASSETS[id].name} · ${p.toFixed(2)} (${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%)`;
    if (mode === 'buy') {
      choices.push({ label: tag, act: () => replyNode(buyShare(id), () => shopNode(who)) });
    } else if (econ.holdings[id] > 0) {
      choices.push({ label: `${tag} · you own ${econ.holdings[id]}`, act: () => replyNode(sellShare(id), () => shopNode(who)) });
    }
  }
  if (!choices.length) return replyNode('You have no shares to sell.', () => shopNode(who));
  choices.push({ label: 'Back', next: () => shopNode(who) });
  return { text: mode === 'buy' ? 'Which market would you like to buy into? One share at a time.' : 'Which shares should I sell?', choices };
}

function furnNode(who) {
  const hk = firstHomeKey();
  if (!hk) return replyNode("Deliveries go to a house, and you don't own one yet.", () => shopNode(who));
  const home = econ.homes[hk];
  const choices = FURN_IDS.filter(id => !home.furniture[id]).map(id => ({
    label: `${FURNITURE[id].name} · ${FURNITURE[id].price} coins`,
    act: () => replyNode(buyFurniture(hk, id), () => furnNode(who)),
  }));
  if (!choices.length) return replyNode('Your first home is already fully furnished.', () => shopNode(who));
  choices.push({ label: 'Back', next: () => shopNode(who) });
  return { text: 'Pick a piece. It will be delivered to your first home.', choices };
}

// ----- houses -----
function houseWho(h) {
  const k = houseKey(h);
  let name = 'House for sale';
  if (econ.homes[k]) name = 'Your home';
  else if (occupants[k]) name = occupants[k].name + "'s house";
  return { kind: 'house', name, role: '', house: h };
}

function houseRoot(h) {
  const key = houseKey(h), home = econ.homes[key], occ = occupants[key];
  if (home) {
    return {
      text: 'Your home. Everything is right where you left it.',
      choices: [
        { label: 'Go inside', run: () => enterRoom({ kind: 'home', key, owned: true, house: h }) },
        { label: 'Sell this house', next: () => sellConfirm(h) },
        { label: 'Leave', close: true },
      ],
    };
  }
  if (occ) {
    return {
      text: `${occ.name} lives here. The curtains are drawn.`,
      choices: [
        { label: 'Knock', act: () => replyNode(`${occ.name} calls out: "Not today, I'm busy!"`, () => houseRoot(h)) },
        { label: 'Leave', close: true },
      ],
    };
  }
  const price = houseValue(h);
  return {
    text: `For sale for ${fmt(price)} coins. You have ${fmt(econ.coins)}.`,
    choices: [
      { label: `Buy it for ${fmt(price)} coins`, act: () => replyNode(buyHouse(h), () => houseRoot(h)) },
      { label: 'Look inside', run: () => enterRoom({ kind: 'home', key, owned: false, house: h }) },
      { label: 'Leave', close: true },
    ],
  };
}

function sellConfirm(h) {
  const home = econ.homes[houseKey(h)];
  if (!home) return houseRoot(h);
  const got = Math.round(homeWorth(home) * RESALE);
  return {
    text: `Sell for about ${fmt(got)} coins? The furniture goes with the house.`,
    choices: [
      { label: 'Yes, sell it', act: () => replyNode(sellHouse(h), null) },
      { label: 'No, keep it', next: () => houseRoot(h) },
    ],
  };
}

// ----- portfolio panel (P key) -----
function togglePanel() { if (panelOpen) closePanel(); else openPanel(); }
function openPanel() { renderPanel(); $('panel').classList.remove('hidden'); panelOpen = true; }
function closePanel() { $('panel').classList.add('hidden'); panelOpen = false; }

function renderPanel() {
  const e = econ;
  const homes = Object.keys(e.homes).map(k => {
    const h = e.homes[k], n = Object.keys(h.furniture).length;
    const owed = h.owed > 0 ? ` · <span class="warn">tax owed ${fmt(h.owed)}</span>` : '';
    return `<li>House at ${h.x}, ${h.y} · worth ${fmt(homeWorth(h))} · ${n} piece${n === 1 ? '' : 's'} of furniture${owed}</li>`;
  });
  const mkt = ASSET_IDS.map(id => {
    const ch = priceChange(id) * 100;
    return `<li>${ASSETS[id].name}: ${e.prices[id].toFixed(2)} (${ch >= 0 ? '+' : ''}${ch.toFixed(1)}% today) · you hold ${e.holdings[id]}</li>`;
  });
  const loans = e.loans.map(l => `<li>${l.who}: ${fmt(l.principal)} in a ${l.planName.toLowerCase()}, pays ${fmt(l.payout)} on day ${l.due}</li>`);
  const goals = OBJECTIVES.map(o => `<li class="${e.done[o.id] ? 'done' : ''}">${e.done[o.id] ? '✓' : '○'} ${o.text}</li>`);
  const log = e.log.slice(0, 8).map(l => `<li>Day ${l.day}: ${l.msg}</li>`);
  $('panel-body').innerHTML = `
    <h2>Your life</h2>
    <p>Coins ${fmt(e.coins)} · Net worth ${fmt(netWorth())} · Day ${e.day}</p>
    <h3>Houses</h3><ul>${homes.join('') || '<li>You have no house yet.</li>'}</ul>
    <h3>Market</h3><ul>${mkt.join('')}</ul>
    <h3>Investments</h3><ul>${loans.join('') || '<li>Nothing invested.</li>'}</ul>
    <h3>Goals</h3><ul class="goals">${goals.join('')}</ul>
    <h3>Recent</h3><ul>${log.join('') || '<li>Nothing yet.</li>'}</ul>`;
}

function initUI() {
  $('prompt').addEventListener('click', interactNow);
  $('panel-close').addEventListener('click', closePanel);
  $('panel-reset').addEventListener('click', () => {
    if (!confirm('Start over? Your coins, houses and investments will be erased.')) return;
    resetGame();
    renderPanel();
    showToast('Started over. Good luck.');
  });
}

// Compass direction and rough distance from the player to a named coq.
function compassTo(id) {
  const o = npcs.find(n => n.id === id);
  if (!o) return 'unknown';
  const px = inside ? inside.returnX : player.x, py = inside ? inside.returnY : player.y;
  const dx = o.x - px, dy = o.y - py;
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round((((Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4))) % 8;
  return `${names[idx]}, about ${Math.round(Math.hypot(dx, dy) / 10) * 10} m`;
}
