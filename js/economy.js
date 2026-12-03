// ---------- economy: coins, houses, market, loans, goals, daily rollover ----------
const SAVE_KEY = 'coqlands.save.v2';
const START_COINS = 200;
const TRAIT_BOUNTY = 30;     // paid the first time you find each trait
const DEBT_LIMIT = 30;       // unpaid tax above this and the bank takes the house back
const RESALE = 0.8;          // selling a house returns this share of its worth
const FURN_RESALE = 0.6;     // selling furniture returns this share of its price
const QUEST_TTL = 3;         // days before an undelivered parcel expires
const ELECTION_EVERY = 7;    // days between tax-policy elections

const FURNITURE = {
  bed:      { name: 'Feather bed',     price: 60 },
  table:    { name: 'Round table',     price: 40 },
  rug:      { name: 'Woven rug',       price: 25 },
  lamp:     { name: 'Lantern lamp',    price: 30 },
  painting: { name: 'Sunset painting', price: 80 },
  shelf:    { name: 'Bookshelf',       price: 50 },
};
const FURN_IDS = Object.keys(FURNITURE);

// Market: each day a price moves by a random amount. The move for the next day is
// rolled in advance so a friend can give you a (sometimes wrong) tip about it.
const ASSETS = {
  grain: { name: 'Grain Index', price: 50, vol: 0.03, drift: 0.002 },
  glow:  { name: 'Glow Shares', price: 30, vol: 0.14, drift: 0 },
  ember: { name: 'Ember Fund',  price: 80, vol: 0.08, drift: -0.001 },
};
const ASSET_IDS = Object.keys(ASSETS);

// Bank plans: higher return, longer wait, more chance the borrower never pays back.
const PLANS = [
  { id: 'savings', name: 'Savings account', rate: 0.05, days: 2, risk: 0.01 },
  { id: 'growth',  name: 'Growth bond',     rate: 0.20, days: 4, risk: 0.15 },
  { id: 'venture', name: 'Venture loan',    rate: 0.60, days: 6, risk: 0.40 },
];

const BIOME_VALUE = { meadow: 1, autumn: 1, blossom: 1.15, glass: 1.1, lagoon: 1.05, frost: 0.9, salt: 0.9, ember: 0.85 };

// Goals are a chain. The first unfinished one is shown to the player.
const OBJECTIVES = [
  { id: 'coins300', text: 'Save up 300 coins',               test: () => econ.coins >= 300 },
  { id: 'house',    text: 'Buy your first house',            test: () => houseCount() >= 1 },
  { id: 'furnish',  text: 'Furnish your home with 3 pieces', test: () => furnitureTotal() >= 3 },
  { id: 'invest',   text: 'Invest 500 coins with a banker',  test: () => econ.totalInvested >= 500 },
  { id: 'networth', text: 'Reach a net worth of 2,000',      test: () => netWorth() >= 2000 },
  { id: 'landlord', text: 'Own 3 houses',                    test: () => houseCount() >= 3 },
];

function freshEcon() {
  const prices = {}, holdings = {}, pending = {};
  for (const id of ASSET_IDS) { prices[id] = ASSETS[id].price; holdings[id] = 0; pending[id] = 0; }
  return {
    coins: START_COINS, day: 1,
    taxRate: 8, treasury: 0, insured: false,      // tax owed per house each morning; town funds; home insurance
    gov: { lastVote: 1, playerVote: null },
    homes: {},                       // houseKey -> { x, y, value, furniture: {id: true}, owed }
    holdings, prices, prevPrices: { ...prices }, pending,
    loans: [], nextLoanId: 1, totalInvested: 0,
    quest: null,                     // { giverId, giverName, targetId, targetName, reward, day }
    friends: {}, greeted: {}, tipped: {},
    done: {}, log: [],
  };
}

let econ = freshEcon();

// ----- small helpers -----
function houseKey(h) { return Math.round(h.x) + ',' + Math.round(h.y); }
function houseCount() { return Object.keys(econ.homes).length; }
function furnitureTotal() {
  let n = 0;
  for (const k in econ.homes) n += Object.keys(econ.homes[k].furniture).length;
  return n;
}
function firstHomeKey() { const ks = Object.keys(econ.homes); return ks.length ? ks[0] : null; }
function houseValue(h) {
  return Math.round((180 + h.w * 1.2 + h.d * 2) * (BIOME_VALUE[biomeAt(h.x, h.y).id] || 1));
}
function homeWorth(home) {
  let n = home.value;
  for (const id in home.furniture) n += FURNITURE[id].price * FURN_RESALE;
  return n;
}
function netWorth() {
  let n = econ.coins;
  for (const k in econ.homes) n += homeWorth(econ.homes[k]);
  for (const id of ASSET_IDS) n += econ.holdings[id] * econ.prices[id];
  for (const l of econ.loans) n += l.principal;
  return Math.round(n);
}
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function spend(n) { if (econ.coins < n) return false; econ.coins -= n; return true; }
function earn(n) { econ.coins += n; }
function logEvent(msg) { econ.log.unshift({ day: econ.day, msg }); if (econ.log.length > 25) econ.log.length = 25; }
function announce(msg) { logEvent(msg); showToast(msg); }
function friendOf(id) { return (id && econ.friends[id]) || 0; }
function bumpFriend(id, d) { if (id) econ.friends[id] = (econ.friends[id] || 0) + d; }

// ----- market -----
function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function rollPending() {
  for (const id of ASSET_IDS) econ.pending[id] = ASSETS[id].drift + gauss() * ASSETS[id].vol;
}
function applyMarket() {
  for (const id of ASSET_IDS) {
    econ.prevPrices[id] = econ.prices[id];
    econ.prices[id] = Math.max(1, econ.prices[id] * (1 + econ.pending[id]));
  }
  rollPending();
}
function priceChange(id) { return econ.prices[id] / econ.prevPrices[id] - 1; }

function buyShare(id) {
  const cost = Math.ceil(econ.prices[id]);
  if (!spend(cost)) return `One ${ASSETS[id].name} share costs ${fmt(cost)}. You have ${fmt(econ.coins)}.`;
  econ.holdings[id]++;
  announce(`Bought 1 ${ASSETS[id].name} for ${fmt(cost)}.`);
  afterChange();
  return `Done. You now hold ${econ.holdings[id]} ${ASSETS[id].name}.`;
}
function sellShare(id) {
  if (econ.holdings[id] <= 0) return "You don't hold any of those.";
  const got = Math.floor(econ.prices[id]);
  econ.holdings[id]--;
  earn(got);
  announce(`Sold 1 ${ASSETS[id].name} for ${fmt(got)}.`);
  afterChange();
  return `Sold. ${fmt(got)} coins in your pocket.`;
}

// ----- houses and furniture -----
function buyHouse(h) {
  const key = houseKey(h), price = houseValue(h);
  if (econ.homes[key]) return 'You already own this house.';
  if (!spend(price)) return `You need ${fmt(price)} coins. You have ${fmt(econ.coins)}.`;
  econ.homes[key] = { x: Math.round(h.x), y: Math.round(h.y), value: price, furniture: {}, owed: 0 };
  announce(`You bought a house for ${fmt(price)} coins.`);
  afterChange();
  return 'Congratulations! The keys are yours.';
}
function sellHouse(h) {
  const key = houseKey(h), home = econ.homes[key];
  if (!home) return 'You do not own this house.';
  const got = Math.round(homeWorth(home) * RESALE);
  delete econ.homes[key];
  earn(got);
  announce(`Sold your house for ${fmt(got)} coins.`);
  afterChange();
  return 'Sold. The new owners wave hello.';
}
function buyFurniture(homeKey, id) {
  const home = econ.homes[homeKey];
  if (!home) return 'There is no home to deliver to.';
  if (home.furniture[id]) return 'You already have that.';
  const cost = FURNITURE[id].price;
  if (!spend(cost)) return `That costs ${fmt(cost)}. You have ${fmt(econ.coins)}.`;
  home.furniture[id] = true;
  announce(`Delivered: ${FURNITURE[id].name}.`);
  afterChange();
  return `${FURNITURE[id].name} delivered to your home.`;
}

// ----- bank -----
function investWith(who, plan, amt) {
  if (!spend(amt)) return `You don't have ${fmt(amt)} coins.`;
  const rel = who.soul ? who.soul.reliability : 0.9;
  const loan = {
    id: econ.nextLoanId++, who: who.name, npcId: who.id || null,
    plan: plan.id, planName: plan.name,
    principal: amt, payout: Math.round(amt * (1 + plan.rate)),
    due: econ.day + plan.days, risk: plan.risk * (1.5 - rel),
  };
  econ.loans.push(loan);
  econ.totalInvested += amt;
  bumpFriend(who.id, 1);
  announce(`Invested ${fmt(amt)} with ${who.name}.`);
  afterChange();
  return `${who.name} put your ${fmt(amt)} to work. ${fmt(loan.payout)} comes back on day ${loan.due}.`;
}

// ----- goals -----
function checkObjectives() {
  for (const o of OBJECTIVES) {
    if (econ.done[o.id] || !o.test()) continue;
    econ.done[o.id] = true;
    announce('Goal complete: ' + o.text);
  }
}
function currentObjective() { return OBJECTIVES.find(o => !econ.done[o.id]) || null; }
function afterChange() { checkObjectives(); saveGame(); }

// ----- the day turns over at midnight -----
function newDay() {
  econ.day++;
  applyMarket();

  for (const key of Object.keys(econ.homes)) {
    const home = econ.homes[key];
    home.owed += econ.taxRate;
    const paid = Math.min(econ.coins, home.owed);
    econ.coins -= paid;
    econ.treasury += paid;
    home.owed -= paid;
    if (home.owed > DEBT_LIMIT && !econ.insured) {
      delete econ.homes[key];
      announce(`A house was taken back over unpaid tax (${fmt(home.owed)} owed).`);
    } else if (home.owed > 0) {
      logEvent(`Tax still owed on a house: ${fmt(home.owed)} coins.`);
    }
  }

  if (econ.insured) {
    const cost = 10 * houseCount();
    if (cost > 0) {
      const p = Math.min(econ.coins, cost);
      econ.coins -= p; econ.treasury += p;
      if (p < cost) { econ.insured = false; announce('Home insurance lapsed: you could not pay the premium.'); }
    }
  }

  for (const loan of econ.loans.slice()) {
    if (loan.due > econ.day) continue;
    econ.loans.splice(econ.loans.indexOf(loan), 1);
    if (Math.random() < loan.risk) {
      announce(`${loan.who} couldn't pay back your ${loan.planName}. ${fmt(loan.principal)} is gone.`);
    } else {
      earn(loan.payout);
      announce(`${loan.who} repaid your ${loan.planName}: +${fmt(loan.payout - loan.principal)} profit.`);
      bumpFriend(loan.npcId, 1);
    }
  }

  if (econ.day - econ.gov.lastVote >= ELECTION_EVERY) holdElection();

  if (econ.quest && econ.day - econ.quest.day >= QUEST_TTL) {
    logEvent(`The parcel for ${econ.quest.targetName} expired.`);
    econ.quest = null;
  }
  afterChange();
}

// Moves the clock to v (0..1). Crossing midnight starts a new day.
function setClock(v) {
  if (v < dayTime) newDay();
  dayTime = v;
}

// ----- saving (localStorage; quietly does nothing if storage is blocked) -----
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ econ, dayTime })); } catch (e) { /* play on without saving */ }
}
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || !d.econ) return false;
    econ = Object.assign(freshEcon(), d.econ);
    if (typeof d.dayTime === 'number') dayTime = d.dayTime;
    return true;
  } catch (e) { return false; }
}
function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing to clear */ }
  econ = freshEcon();
  rollPending();
  dayTime = 0.45;
}
rollPending();
