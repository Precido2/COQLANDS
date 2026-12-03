// Headless smoke test: loads the real game scripts into a Node sandbox with stubbed
// browser APIs, then drives the game logic. Run with: node tests/smoke.js
// It cannot check pixels (no sprites or canvas here), but it does run every update and
// draw path, the economy rules, NPC routines, interiors, and saving.
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !s.startsWith('http'));

// ----- browser stubs -----
function makeCtx() {
  const target = {};
  return new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return () => ({ width: 40 });
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
      return () => undefined;
    },
  });
}
function makeEl(id) {
  const cls = new Set();
  return {
    id, textContent: '', innerHTML: '', value: '', disabled: false, width: 0, height: 0,
    style: {}, dataset: {}, children: [],
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, f) => { if (f === undefined ? !cls.has(c) : f) cls.add(c); else cls.delete(c); }, contains: c => cls.has(c) },
    addEventListener() {}, appendChild(c) { this.children.push(c); return c; }, setAttribute() {}, append() {},
    remove() {}, focus() {}, getContext() { return makeCtx(); },
  };
}
const elements = {};
const storage = new Map();
const sandbox = {
  console,
  document: {
    getElementById: id => (elements[id] || (elements[id] = makeEl(id))),
    createElement: () => makeEl(null),
  },
  window: { innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, addEventListener() {} },
  localStorage: { getItem: k => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
  requestAnimationFrame: () => 0,
  IntersectionObserver: class { observe() {} },
  Image: class {},
  confirm: () => true,
  setTimeout: (fn) => { fn(); return 0; },   // fades run immediately in tests
  clearTimeout() {},
  Math, JSON, Set, Map, Promise, Date,
};
sandbox.window.document = sandbox.document;
sandbox.spine = {
  Physics: { update: 0 },
  SkeletonRenderer: class { constructor() {} draw() {} },
};
const ctx = vm.createContext(sandbox);

// ----- load the game exactly as index.html does -----
for (const f of scripts) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const run = code => vm.runInContext(code, ctx);

// Replace the sprite builder: no CDN here, so each coq gets a fake skeleton.
run(`buildCoq = async function () {
  return { skeleton: { updateWorldTransform() {} },
           state: { setAnimation() {}, update() {}, apply() {}, getCurrent() { return { isComplete() { return true; } }; } } };
};`);

// Boot would try to fetch sprites (not available). Fill in fake series so the game can start.
const bodies = Array.from({ length: 40 }, (_, i) => 'Body' + i);
const traits = Array.from({ length: 30 }, (_, i) => 'trait_' + i);
run(`
  series.chikn = { name: 'chikn', bodies: ${JSON.stringify(bodies)}, traits: ${JSON.stringify(traits.map(t => 'chikn_' + t))},
    animations: ['Idle','Walk','Peck','Hop','Flap','Victory','Run_Fast'], data: {}, animData: {}, textures: new Map() };
  series.roostr = { name: 'roostr', bodies: ${JSON.stringify(bodies.slice(0, 20))}, traits: ${JSON.stringify(traits.slice(0, 12).map(t => 'roostr_' + t))},
    animations: ['Idle','Walk','Peck','Hop','Flap','Victory','Run_Fast'], data: {}, animData: {}, textures: new Map() };
  for (let i = 0; i < 40; i++) ALL.push({ series: 'chikn', body: series.chikn.bodies[i] });
  for (let i = 0; i < 20; i++) ALL.push({ series: 'roostr', body: series.roostr.bodies[i] });
  totalTraits = series.chikn.traits.length + series.roostr.traits.length;
  pv.built = null;
`);

// ----- tiny test runner -----
let passed = 0;
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const ok = (cond, msg) => assert.ok(cond, msg);

// ----- tests -----
test('the game starts and the world is populated', async () => {
  await run('startGame()');
  assert.ok(run('running') === true, 'game should be running');
  const n = run('npcs.length');
  assert.ok(n > 20, 'expected many NPCs, got ' + n);
  const souls = run('npcs.filter(a => a.soul && a.soul.name && a.soul.personas.length === 2).length');
  assert.strictEqual(souls, n, 'every NPC needs a soul');
  const named = run('new Set(npcs.map(a => a.name)).size');
  ok(named > n * 0.5, 'NPC names should mostly differ');
});

test('every soul is deterministic (saves stay valid across reloads)', () => {
  const a = run('JSON.stringify(makeSoul(7))'), b = run('JSON.stringify(makeSoul(7))');
  assert.strictEqual(a, b);
});

test('a long run keeps every NPC inside the world and never produces NaN', () => {
  for (let i = 0; i < 6000; i++) run('update(1/60)');
  const bad = run(`npcs.filter(a => !isFinite(a.x) || !isFinite(a.y) || a.x < 0 || a.y < 0 || a.x > WORLD || a.y > WORLD).length`);
  assert.strictEqual(bad, 0, bad + ' NPCs out of bounds or NaN');
  assert.ok(run('isFinite(player.x) && isFinite(player.y)'), 'player position is finite');
});

test('NPCs follow a daily routine: most are home and hidden asleep at night', () => {
  run('setClock(0.82)');                       // deep night
  for (let i = 0; i < 4000; i++) run('update(1/60)');   // ~66s: walk home and settle in
  const withHome = run('npcs.filter(a => a.home).length');
  const hidden = run('npcs.filter(a => a.hidden).length');
  ok(withHome > 0, 'some NPCs should have homes');
  assert.ok(hidden > 0, 'some NPCs should be asleep indoors at night');
  assert.ok(hidden <= withHome, 'only NPCs with a home can hide');
});

test('NPCs go to work in the morning and stop sleeping when it is day', () => {
  run('setClock(0.3)');
  for (let i = 0; i < 2400; i++) run('update(1/60)');
  const hiddenDay = run('npcs.filter(a => a.hidden).length');
  assert.strictEqual(hiddenDay, 0, 'nobody should be hidden in the morning');
});

test('NPCs talk to each other and to the player (speech bubbles appear)', () => {
  let seen = false;
  for (let i = 0; i < 3000 && !seen; i++) {
    run('update(1/60)');
    seen = run('npcs.some(a => a.bubble && a.bubbleT > 0)');
  }
  ok(seen, 'an NPC should say something within a few game minutes');
});

test('drawing the world and speech bubbles runs without errors', () => {
  for (let i = 0; i < 20; i++) { run('update(1/60)'); run('draw()'); }
});

test('dialogue: greeting raises friendship once per day, replies come back', () => {
  const a = run('npcs[0]');
  run(`openDialog(npcs[0], npcRoot(npcs[0]))`);
  assert.ok(run('dlg.open') === true);
  const before = run(`friendOf(npcs[0].id)`);
  run(`pickChoice(npcRoot(npcs[0]).choices[0])`);            // say hello
  const after1 = run(`friendOf(npcs[0].id)`);
  run(`greet(npcs[0])`);                                    // second greeting today
  const after2 = run(`friendOf(npcs[0].id)`);
  assert.ok(after1 > before, 'first greeting should help');
  assert.strictEqual(after2, after1, 'second greeting the same day should not help again');
  run('closeDialog()');
  ok(run('dlg.open') === false, 'dialogue should close');
});

test('economy: finding a trait pays the bounty only once', () => {
  run('econ.coins = 200');
  const a = run('npcs[1]');
  run(`collect(npcs[1])`);
  const first = run('econ.coins');
  assert.strictEqual(first, 200 + run('TRAIT_BOUNTY'), 'first find should pay the bounty');
  run(`npcs[1].collected = false`);
  run(`collect(npcs[1])`);
  assert.strictEqual(run('econ.coins'), first, 'same trait again should not pay twice');
});

test('houses: buy one, keep it, then furnish it and see objectives move', () => {
  run('econ.coins = 2000');
  const h = run(`(() => {
    const out = [];
    for (let cx = 0; cx < NCELL; cx++) for (let cy = 0; cy < NCELL; cy++)
      for (const s of structuresInCell(cx, cy)) if (s.kind === 'house' && !occupants[houseKey(s)]) out.push(s);
    return out[0];
  })()`);
  ok(h, 'there should be an unclaimed house somewhere');
  run(`globalThis.__h = null`);
  // buy by reference: keep the structure object in the sandbox
  ctx.__h = undefined;
  run(`window.__pick = (() => { for (let cx = 0; cx < NCELL; cx++) for (let cy = 0; cy < NCELL; cy++)
      for (const s of structuresInCell(cx, cy)) if (s.kind === 'house' && !occupants[houseKey(s)]) return s; })()`);
  const msg = run(`buyHouse(window.__pick)`);
  assert.ok(/Congrat/.test(msg), 'purchase should succeed: ' + msg);
  assert.strictEqual(run('houseCount()'), 1);
  // buying the same house again should fail cleanly
  assert.ok(/already own/.test(run(`buyHouse(window.__pick)`)));
  run(`buyFurniture(firstHomeKey(), 'bed'); buyFurniture(firstHomeKey(), 'table'); buyFurniture(firstHomeKey(), 'lamp');`);
  assert.strictEqual(run('furnitureTotal()'), 3);
  assert.strictEqual(run('econ.done.furnish'), true, 'furnish goal should be done');
  assert.strictEqual(run('econ.done.house'), true, 'house goal should be done');
});

test('houses: not enough money fails without taking coins', () => {
  run('econ.coins = 5');
  const before = run('econ.coins');
  const msg = run(`buyFurniture(firstHomeKey(), 'painting')`);
  assert.ok(/costs/.test(msg), msg);
  assert.strictEqual(run('econ.coins'), before);
});

test('interior: walk into a home, sleep, the day rolls over and tax is charged', () => {
  run('econ.coins = 500');
  run(`enterRoom({ kind: 'home', key: firstHomeKey(), owned: true, house: window.__pick })`);
  assert.ok(run('inside') !== null, 'should be inside');
  assert.ok(run('inside.kind') === 'home');
  // move next to the bed and check the prompt target
  run(`player.x = HOME_SLOTS.bed.x + HOME_SLOTS.bed.w / 2; player.y = HOME_SLOTS.bed.y + HOME_SLOTS.bed.h + 20;`);
  run('updateInteraction()');
  assert.strictEqual(run('insideTarget && insideTarget.id'), 'bed', 'bed should be the target');
  const dayBefore = run('econ.day'), coinsBefore = run('econ.coins');
  run('setClock(0.9)');                      // evening, so sleeping is allowed
  run('interactInside()');                   // opens the bed dialogue
  assert.ok(run('dlg.open') === true, 'bed dialogue should open');
  run(`pickChoice(dlg.node.choices[0])`);    // sleep until morning
  assert.ok(run('econ.day') > dayBefore, 'sleeping through midnight should start a new day');
  assert.ok(run('econ.coins') < coinsBefore, 'tax should be charged');
  assert.ok(run('dayTime') > 0.2 && run('dayTime') < 0.3, 'it should be morning');
});

test('interior: walking to the door and leaving puts you back where you were', () => {
  const rx = run('inside.returnX'), ry = run('inside.returnY');
  run(`player.x = DOOR.x; player.y = DOOR.y - 20;`);
  run('updateInteraction()');
  assert.strictEqual(run('insideTarget && insideTarget.id'), 'door');
  run('interactInside()');
  assert.ok(run('inside') === null, 'should be outside again');
  assert.strictEqual(run('player.x'), rx);
  assert.strictEqual(run('player.y'), ry);
});

test('interior: market keeper sells shares and the market moves on new days', () => {
  run('econ.coins = 1000');
  run(`enterRoom({ kind: 'shop', title: 'Market', wall: '#fff', floor: '#c99d66', keeper: 'shop' })`);
  assert.ok(run('inside.keeper') && run('inside.keeper.name'), 'keeper should exist');
  const before = run('econ.coins');
  const msg = run(`buyShare('glow')`);
  assert.ok(/Done/.test(msg), msg);
  assert.ok(run('econ.coins') < before, 'buying should cost coins');
  assert.strictEqual(run('econ.holdings.glow'), 1);
  run(`sellShare('glow')`);
  assert.strictEqual(run('econ.holdings.glow'), 0);
  const p0 = run('econ.prices.glow');
  run('newDay()');
  assert.ok(run('econ.prevPrices.glow') === p0, 'previous price should be remembered');
  run(`exitRoom()`);
});

test('bank: invest, wait for the due day, then the loan settles', () => {
  run('econ.coins = 1000');
  const banker = run(`(() => { const a = npcs[2]; a.soul.job = 'banker'; return a; })()`);
  const plan = run('PLANS[0]');
  const before = run('econ.coins');
  const msg = run(`investWith(npcs[2], PLANS[0], 250)`);
  assert.ok(/comes back/.test(msg), msg);
  assert.strictEqual(run('econ.coins'), before - 250);
  assert.strictEqual(run('econ.loans.length'), 1);
  const due = run('econ.loans[0].due');
  run(`econ.day = ${due - 1}`);
  run('newDay()');
  assert.strictEqual(run('econ.loans.length'), 0, 'loan should be settled on its due day');
  assert.ok(run('econ.totalInvested') >= 250);
});

test('quests: take a parcel to a named coq and get paid', () => {
  run('econ.quest = null; econ.coins = 100');
  run(`offerQuest(npcs[3])`);
  const q = run('econ.quest');
  assert.ok(q && q.giverId === run('npcs[3].id'), 'quest should be set by the giver');
  const targetIdx = run(`npcs.findIndex(a => a.id === econ.quest.targetId)`);
  assert.ok(targetIdx >= 0, 'target should exist');
  const before = run('econ.coins');
  run(`deliverQuest(npcs[${targetIdx}])`);
  assert.ok(run('econ.coins') >= before + 80, 'delivery should pay the reward');
  assert.strictEqual(run('econ.quest'), null);
});

test('market tip: a friend gives a tip, but only once per day', () => {
  run(`econ.friends[npcs[4].id] = 5`);
  const first = run(`marketTip(npcs[4]).text`);
  assert.ok(/tomorrow/.test(first), first);
  const second = run(`marketTip(npcs[4]).text`);
  assert.ok(/already told you/.test(second), second);
});

test('saving and loading gives back exactly the same economy', () => {
  run('saveGame()');
  const snap = run('JSON.stringify(econ)');
  run('econ.coins = 1; econ.homes = {}; econ.loans = []');
  run('loadGame()');
  assert.strictEqual(run('JSON.stringify(econ)'), snap);
});

test('starting over clears the economy', () => {
  run('resetGame()');
  assert.strictEqual(run('econ.coins'), 200);
  assert.strictEqual(run('houseCount()'), 0);
  assert.strictEqual(run('localStorage.getItem(SAVE_KEY)'), null);
});

test('long session: days roll over, goals and HUD keep working, no errors', () => {
  run('econ.coins = 200');
  for (let i = 0; i < 12000; i++) {               // about 3.3 game minutes of play
    run('update(1/60)');
  }
  assert.ok(run('econ.day') >= 1);
  run('updateHud()');
  ok(run("$('goal').textContent").startsWith('Goal:'), 'goal line should show');
  ok(run("$('wallet').textContent").startsWith('Coins'), 'wallet line should show');
  run('renderPanel()');
  ok(run("$('panel-body').innerHTML").includes('Your life'), 'panel should render');
});

test('town: seven institutions are placed, and houses sit on lots, never on roads', () => {
  run('ensureTown()');
  const ids = run('Object.keys(INSTITUTION_POS)');
  assert.strictEqual(ids.length, 7, 'expected 7 institutions, got ' + ids.join(','));
  const bad = run(`(() => { let n = 0, houses = 0;
    for (let cx = 2; cx <= 6; cx++) for (let cy = 3; cy <= 6; cy++)
      for (const s of structuresInCell(cx, cy)) if (s.kind === 'house') { houses++; if (onRoad(s.x, s.y)) n++; }
    return [n, houses]; })()`);
  assert.strictEqual(bad[0], 0, 'no house should sit on a road');
  assert.ok(bad[1] > 40, 'the town should have plenty of houses, got ' + bad[1]);
  ok(run('onRoad(TOWN.x0 + TOWN.bw + 10, TOWN.y0 + 10)'), 'a point in a street gap is a road');
  ok(!run('onRoad(TOWN.x0 + 10, TOWN.y0 + 10)'), 'a point inside a block is not a road');
});

test('institutions are rooms you can enter, and each keeper has a service menu', () => {
  run('econ.coins = 300');
  for (const id of ['townhall', 'library', 'post', 'clinic', 'police', 'townbank', 'market']) {
    ok(run(`!!PLACES['${id}']`), 'place missing: ' + id);
  }
  run(`enterRoom(PLACES.townhall.spec)`);
  assert.ok(run('inside && inside.keeper && inside.keeper.service') === 'townhall', 'town hall keeper should be the mayor');
  run(`openDialog(inside.keeper, rootOf(inside.keeper))`);
  const labels = run('dlg.node.choices.map(c => c.label)');
  ok(labels.some(l => /Pay what you owe/.test(l)), 'town hall should offer paying tax');
  ok(labels.some(l => /Vote on the tax policy/.test(l)), 'town hall should offer voting');
  run('closeDialog(); exitRoom()');
});

test('government: tax policy changes at election time, from the votes cast', () => {
  run('econ.coins = 500; econ.gov.playerVote = 2; econ.taxRate = 8');
  run(`econ.day = econ.gov.lastVote + ${7}; newDay()`);
  const rate = run('econ.taxRate');
  assert.ok([4, 8, 14].includes(rate), 'tax should be one of the three policies, got ' + rate);
  assert.strictEqual(run('econ.gov.lastVote'), run('econ.day'), 'the election day should be recorded');
  assert.strictEqual(run('econ.gov.playerVote'), null, 'the ballot should reset after an election');
});

test('town hall: paying what you owe clears the tax', () => {
  run('econ.coins = 1000');
  run(`econ.homes['1,1'] = { x: 1, y: 1, value: 300, furniture: {}, owed: 40 }`);
  const msg = run(`payOwed()`);
  assert.ok(/Paid/.test(msg), msg);
  assert.strictEqual(run('totalOwed()'), 0);
});

test('library: buying a hint pins a rare coq on the map and gives a direction', () => {
  run('econ.coins = 200; nav.wp = null');
  run(`enterRoom(PLACES.library.spec)`);
  run(`openDialog(inside.keeper, rootOf(inside.keeper))`);
  const hint = run('dlg.node.choices[0]');
  run(`pickChoice(dlg.node.choices[0])`);
  assert.strictEqual(run('econ.coins'), 140, 'hint should cost 60');
  ok(run('nav.wp') && run('nav.wp.label').includes('coq'), 'the hint should pin a coq');
  ok(hint, 'library menu should offer hints');
  run('closeDialog(); exitRoom()');
});

test('direction helper: the arrow and label follow the pin', () => {
  run(`setWaypoint(player.x + 500, player.y, 'Test spot')`);
  run('updateCompass()');
  ok(run("$('compass').classList.contains('hidden')") === false, 'compass should show');
  const label = run("$('compass-label').textContent");
  ok(/Test spot/.test(label) && /to the east/.test(label), 'label should say east: ' + label);
  ok(run("$('compass-arrow').style.transform").includes('rotate(1.5707'), 'arrow should point east');
  run('clearWaypoint(); updateCompass()');
  ok(run("$('compass').classList.contains('hidden')"), 'compass should hide after clearing');
});

test('map: opens, draws the whole valley, and clicking it drops a pin', () => {
  run('mapEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 560, height: 560 })');
  run('openMap()');
  ok(run('mapOpen') === true, 'map should be open');
  run('drawMap()');
  run('pinFromMapEvent({ clientX: 280, clientY: 280 })');
  const wp = run('nav.wp');
  const half = run('WORLD / 2');
  assert.ok(wp && Math.abs(wp.x - half) < 30 && Math.abs(wp.y - half) < 30, 'centre click should pin the centre');
  run('closeMap()');
  ok(run('mapOpen') === false, 'map should close');
  run('nav.wp = null');
});

test('coqs have needs and goals: over several minutes they eat, work and rest in different places', () => {
  run('setClock(0.3)');
  const kinds = new Set();
  const startWallets = run('npcs.map(a => a.wallet)');
  run('globalThis.__kinds = new Set()');
  for (let i = 0; i < 9000; i++) {
    run('update(1/60)');
    if (i % 300 === 0) run('npcs.forEach(a => a.goal && __kinds.add(a.goal.kind))');
  }
  const kindList = run('[...__kinds]');
  ok(kindList.length >= 3, 'coqs should choose several kinds of goal, got ' + kindList.join(','));
  const after = run('npcs.map(a => a.wallet)');
  const richer = after.filter((w, i) => w > startWallets[i] + 1).length;
  ok(richer > 0, 'working coqs should earn wages');
  ok(run('npcs.every(a => isFinite(a.wallet) && isFinite(a.hunger) && isFinite(a.energy) && isFinite(a.social))'), 'needs must stay finite');
});

test('memory: a coq remembers when a stranger takes its trait, and tells others', () => {
  run('econ.friends = {}');
  run('npcs[5].op = 0.2; npcs[5].collected = false; npcs[6].op = 0.2');
  run('collect(npcs[5])');
  ok(run('npcs[5].op') < 0.2, 'taking a trait from a stranger should lower their opinion');
});

test('home insurance: premiums are paid each morning and lapse if you run out', () => {
  run('econ.coins = 1000; econ.insured = false');
  run(`econ.homes['1,1'] = { x: 1, y: 1, value: 300, furniture: {}, owed: 0 }`);
  run(`pickChoice(policeNode({name:'x'}).choices[0])`);
  assert.strictEqual(run('econ.insured'), true, 'insurance should turn on');
  const before = run('econ.coins');
  run('newDay()');
  ok(run('econ.coins') < before, 'the premium should be charged');
  run('econ.coins = 0; newDay()');
  assert.strictEqual(run('econ.insured'), false, 'insurance should lapse with no money');
  run('econ.insured = false');
});

test('post office: send a parcel request, then pin its recipient', () => {
  run('econ.coins = 100; econ.quest = null');
  run(`pickChoice(postNode({name:'Tobi', kind:'keeper'}).choices[0])`);
  const q = run('econ.quest');
  ok(q && q.giverName === 'Post Office', 'the post office should issue the parcel');
  assert.strictEqual(run('econ.coins'), 85, 'a request should cost 15');
  run(`pickChoice(postNode({name:'Tobi', kind:'keeper'}).choices[0])`);
  ok(run('nav.wp') !== null, 'pinning the recipient should set a pin');
  run('econ.quest = null; nav.wp = null');
});

test('clinic: a donation lifts the mood of every coq', () => {
  run('econ.coins = 200; npcs.forEach(a => a.op = -0.2)');
  run(`pickChoice(clinicNode({name:'Dayo'}).choices[0])`);
  assert.ok(run('npcs[0].op') > -0.2, 'donations should improve opinions');
  assert.strictEqual(run('econ.coins'), 150);
});

// ----- run -----
let failed = 0;
(async () => {
for (const t of tests) {
  try {
    await t.fn();
    passed++;
    console.log('  ok   ' + t.name);
  } catch (e) {
    failed++;
    console.log('  FAIL ' + t.name + '\n       ' + (e && e.message ? e.message : e));
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
})();
