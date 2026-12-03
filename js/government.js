// ---------- government and institution services ----------
const TAX_CHOICES = [
  { rate: 4,  name: 'Low taxes',    note: 'cheap to keep a home, fewer services' },
  { rate: 8,  name: 'Balanced',     note: 'the usual deal' },
  { rate: 14, name: 'Big services', note: 'dearer homes, better parks and roads' },
];
const PLAYER_VOTES = 5;     // you count as this many citizens at the ballot box
const VOTE_BY_PERSONA = { kind: 2, greedy: 0, grumpy: 0, shy: 1, cheerful: 2, curious: 1, proud: 1, honest: 1, anxious: 2, adventurous: 1 };
const LIBRARY_HINT_COST = 60;
const CAMPAIGN_COST = 15;

// Each coq votes from its personality. Friends follow your vote.
function npcVote(a) {
  if (friendOf(a.id) >= 3 && econ.gov.playerVote != null) return econ.gov.playerVote;
  const score = [0, 0, 0];
  for (const p of a.soul.personas) score[VOTE_BY_PERSONA[p]] += 1;
  if (a.wallet < 60) score[2] += 0.5;
  if (a.wallet > 300) score[0] += 0.5;
  return score.indexOf(Math.max(...score));
}

function holdElection() {
  const tally = [0, 0, 0];
  tally[econ.gov.playerVote == null ? 1 : econ.gov.playerVote] += PLAYER_VOTES;
  for (const a of npcs) if (a.soul) tally[npcVote(a)] += 1;
  let best = 0;
  for (let i = 1; i < 3; i++) if (tally[i] > tally[best]) best = i;
  econ.taxRate = TAX_CHOICES[best].rate;
  econ.gov.lastVote = econ.day;
  econ.gov.playerVote = null;
  announce(`Election: "${TAX_CHOICES[best].name}" won (${tally.join(' / ')}). Tax per house is now ${econ.taxRate} a day.`);
}

function totalOwed() {
  let n = 0;
  for (const k in econ.homes) n += econ.homes[k].owed;
  return n;
}

function payOwed() {
  const owed = totalOwed();
  if (owed <= 0) return 'Your tax is fully paid. Thank you!';
  const p = Math.min(econ.coins, owed);
  if (p <= 0) return "You have no coins to pay with.";
  econ.coins -= p;
  econ.treasury += p;
  for (const k in econ.homes) {
    const h = econ.homes[k], part = Math.min(h.owed, p);
    h.owed -= part;
  }
  announce(`Paid ${fmt(p)} coins of tax.`);
  afterChange();
  return `Paid ${fmt(p)} coins. ${fmt(totalOwed())} is still owed.`;
}

function daysToElection() { return Math.max(0, ELECTION_EVERY - (econ.day - econ.gov.lastVote)); }

function budgetText() {
  return `The town treasury holds ${fmt(econ.treasury)} coins. Tax is ${econ.taxRate} a day per house. `
    + `${houseCount()} homes are on the books and ${npcs.length} coqs live here. `
    + `The next election is in ${daysToElection()} day${daysToElection() === 1 ? '' : 's'}.`;
}

// ----- town hall -----
function townHallNode(who) {
  const owed = totalOwed();
  return {
    text: `${who.name}: "Welcome to the town hall. Tax is ${econ.taxRate} a day per house. How can I help?"`,
    choices: [
      { label: `Pay what you owe (${fmt(owed)})`, act: () => replyNode(payOwed(), () => townHallNode(who)) },
      { label: 'Vote on the tax policy', next: () => voteNode(who) },
      { label: 'Town budget', act: () => replyNode(budgetText(), () => townHallNode(who)) },
      { label: 'Goodbye', close: true },
    ],
  };
}

function voteNode(who) {
  const choices = TAX_CHOICES.map((t, i) => ({
    label: `${t.name} (${t.rate} a day): ${t.note}`,
    act: () => {
      econ.gov.playerVote = i;
      saveGame();
      return replyNode(`Your vote for "${t.name}" is in. Your ballot counts as ${PLAYER_VOTES} citizens.`, () => townHallNode(who));
    },
  }));
  choices.push({ label: 'Back', next: () => townHallNode(who) });
  return { text: `${who.name}: "Which policy should the town follow?"`, choices };
}

// ----- library: hints about where rare traits live -----
function pinUncollectedTrait() {
  const cands = npcs.filter(a => !found.has(a.series + ':' + a.trait));
  if (!cands.length) return 'You have found every trait in the valley. Impressive!';
  const a = oneOf(cands);
  setWaypoint(a.x, a.y, `${prettyTrait(a.trait)} coq`);
  return `Pinned on your map: the coq with the ${prettyTrait(a.trait)} trait. It is ${describeBearing(a.x, a.y)} from you.`;
}

function libraryNode(who) {
  return {
    text: `${who.name}: "Books are full of clues, if you know where to look."`,
    choices: [
      { label: `Buy a trait hint (${LIBRARY_HINT_COST} coins)`, act: () => {
        if (!spend(LIBRARY_HINT_COST)) return replyNode(`A hint costs ${LIBRARY_HINT_COST} coins.`, () => libraryNode(who));
        afterChange();
        return replyNode(pinUncollectedTrait(), () => libraryNode(who));
      } },
      { label: 'Read the town history', act: () => replyNode('The town was laid out in a grid so that no coq ever gets lost. The square at the centre was left empty on purpose.', () => libraryNode(who)) },
      { label: 'Goodbye', close: true },
    ],
  };
}

// ----- post office: parcels -----
function postNode(who) {
  const choices = [];
  if (econ.quest) {
    choices.push({ label: `Pin the parcel's recipient (${econ.quest.targetName})`, act: () => {
      const o = npcs.find(n => n.id === econ.quest.targetId);
      if (o) setWaypoint(o.x, o.y, econ.quest.targetName);
      return replyNode(o ? `Pinned ${econ.quest.targetName}. It is ${describeBearing(o.x, o.y)} from you.` : 'That recipient has moved away.', () => postNode(who));
    } });
  } else {
    choices.push({ label: `Send a parcel request (${CAMPAIGN_COST} coins)`, act: () => {
      if (!spend(CAMPAIGN_COST)) return replyNode(`A request costs ${CAMPAIGN_COST} coins.`, () => postNode(who));
      const r = offerQuest({ id: 'post', name: 'Post Office' }, () => postNode(who));
      afterChange();
      return r;
    } });
  }
  choices.push({ label: 'Goodbye', close: true });
  return { text: `${who.name}: "${econ.quest ? 'One parcel is already out for delivery.' : 'Need something sent? I will find a recipient.'}"`, choices };
}

// ----- clinic: donations lift the mood of the whole town -----
function clinicNode(who) {
  return {
    text: `${who.name}: "We look after every coq who comes through the door. Donations help."`,
    choices: [
      { label: 'Donate 50 coins', act: () => {
        if (!spend(50)) return replyNode('You need 50 coins for that.', () => clinicNode(who));
        for (const a of npcs) if (a.soul) a.op = Math.min(1, a.op + 0.15);
        afterChange();
        return replyNode('Thank you! The whole town is in a brighter mood.', () => clinicNode(who));
      } },
      { label: 'Goodbye', close: true },
    ],
  };
}

// ----- police: home insurance -----
function policeNode(who) {
  const on = econ.insured;
  return {
    text: `${who.name}: "Stay out of trouble. Insurance keeps your home safe from the bank, for ${10} coins a house each morning."`,
    choices: [
      { label: on ? 'Cancel home insurance' : 'Take out home insurance', act: () => {
        econ.insured = !on;
        afterChange();
        return replyNode(econ.insured ? 'Insurance is on. Your homes are safe from repossession.' : 'Insurance cancelled.', () => policeNode(who));
      } },
      { label: 'Goodbye', close: true },
    ],
  };
}

const SERVICE_ROOT = {
  shop: w => shopNode(w), bank: w => bankNode(w), townhall: w => townHallNode(w),
  library: w => libraryNode(w), post: w => postNode(w), clinic: w => clinicNode(w), police: w => policeNode(w),
};
