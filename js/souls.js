// ---------- souls: who each coq is, what they want, and how they talk ----------
const FIRST_NAMES = ['Bram', 'Pip', 'Olu', 'Mira', 'Tobi', 'Nell', 'Kofi', 'Sable', 'Jun', 'Rook', 'Ada', 'Fenn', 'Wren',
  'Dayo', 'Ife', 'Kemi', 'Zuri', 'Otto', 'Brog', 'Lio', 'Hana', 'Teo', 'Mabel', 'Ravi', 'Sol', 'Iris', 'Dune', 'Yaw',
  'Mochi', 'Clem', 'Pepper', 'Juno', 'Remy', 'Ezra', 'Nuru', 'Tessa', 'Gus', 'Lark', 'Biko', 'Ines', 'Quill'];
const SURNAMES = ['of Dew', 'Ashgrove', 'Lark', 'Tallwind', 'Brook', 'Coalfeather', 'Moss', 'Ember', 'Sunny', 'Glim', 'Pebblecap', 'Hollow'];
const JOBS = ['farmer', 'baker', 'banker', 'merchant', 'guard', 'gardener', 'fisher', 'scholar', 'trader', 'builder', 'clerk', 'courier', 'nurse'];
const PERSONAS = ['kind', 'greedy', 'grumpy', 'shy', 'cheerful', 'curious', 'proud', 'honest', 'anxious', 'adventurous'];
const LIKES = ['sunsets', 'berries', 'gossip', 'money', 'music', 'rain', 'quiet', 'sweets'];
const DREAMS = {
  farmer: 'grow the biggest pumpkin in Amber Grove',
  baker: 'open a bakery with a view of the sea',
  banker: 'become the richest coq in the valley',
  merchant: 'sell a Glow Share to the king of Ember Rift',
  guard: 'see what lies past the Salt Flats',
  gardener: 'plant a garden that never stops blooming',
  fisher: 'catch a fish made of glass',
  scholar: 'write down every trait in the valley',
  trader: 'buy the whole of Salt Flats',
  builder: 'build a windmill taller than the lighthouse',
  clerk: 'run the town hall one day',
  courier: 'deliver a parcel to every coq in the valley',
  nurse: 'open a clinic by the lake',
  mayor: 'keep every street tidy and every coq happy',
};
// Which place a worker walks to during the day (see npc_ai.js).
const WORKPLACE = { banker: 'townbank', merchant: 'market', trader: 'market', clerk: 'townhall', courier: 'post',
  nurse: 'clinic', guard: 'police', scholar: 'library', gardener: 'park' };
const JOB_WAGE = { banker: 30, merchant: 22, trader: 24, clerk: 20, courier: 18, nurse: 22, guard: 16, scholar: 18,
  farmer: 14, baker: 16, gardener: 12, fisher: 14, builder: 20, mayor: 40 };

const JOB_LINES = {
  farmer: ['The harvest is looking good this year.', 'Mind the furrows, they are sneaky.'],
  baker: ['Fresh bread in the oven, smell that?', 'Too much flour on my beak again.'],
  banker: ['Money makes the valley go round.', 'Savings now, sunshine later.'],
  merchant: ['Come see my wares, friend.', 'Prices change faster than weather.'],
  guard: ['Quiet watch today.', 'Nothing dangerous, just a very big cloud.'],
  gardener: ['These flowers will not water themselves.', 'Tulips are gossiping again.'],
  fisher: ['The lake gave me three fish this morning.', 'Patience. The fish will come.'],
  scholar: ['I am writing down every trait I hear of.', 'Old books say a rare trait lives near the cliffs.'],
  trader: ['Buy low, sell high, that is the whole secret.', 'The Glow Shares are restless today.'],
  builder: ['I am always building something new.', 'Need a wall? I can have one up by dinner.'],
  clerk: ['Stamp, stamp, stamp. Next, please.', 'The forms never end.'],
  courier: ['Parcels! Who ordered parcels?', 'Shortest route? I know them all.'],
  nurse: ['Drink water and get some rest, friend.', 'A bandage fixes almost anything.'],
  mayor: ['Good tax policy keeps this town humming.', 'Welcome to the town hall.'],
};
const HOME_LINES = ['Dinner smells good tonight.', 'Time to put my feet up.', 'Another long day is done.'];
const CHAT_LINES = ['Lovely weather for a walk.', 'Have you seen the sunset yet?', 'My feet are tired.',
  'I could really use a nap.', 'Berries are ripe by the lake!', 'Nobody tells me the news.',
  'Did you hear someone found a rare trait?', 'Shall we walk together a while?'];
const PERSONA_AMBIENT = {
  kind: ['Hello, friend! Need anything?', 'Lovely to see a familiar face.'],
  greedy: ['Got any coins to spare?', 'Time is money, friend.'],
  grumpy: ['Hmph. Keep walking.', 'Not in the mood today.'],
  shy: ['Oh! Hello...', 'I did not see you there.'],
  cheerful: ['What a glorious day!', 'Hiya! The sun feels so nice!'],
  curious: ['Where did you come from?', 'Know any new traits?'],
  proud: ['You may greet me now.', 'I am the finest in the valley.'],
  honest: ['I will be straight with you.', 'Let us keep it simple.'],
  anxious: ['Is it going to rain again?', 'Sorry, I am a bit jumpy.'],
  adventurous: ['I walked to the far hills once!', 'Hey, wanderer!'],
};
const HELLO = {
  kind: ['Hello, friend! Lovely to see you.', 'Oh, welcome! What can I do for you?'],
  greedy: ['Ah, a friend. Got any coins?', 'Hello. Talk quick, time is money.'],
  grumpy: ['Mm. What now?', 'Hrmph. Hello, I suppose.'],
  shy: ['Oh! Um... hi.', 'I-I did not see you coming.'],
  cheerful: ['What a glorious day to meet you!', 'Hiya! Isn\'t it a lovely day?'],
  curious: ['Ooh, you are new! Where did you come from?', 'Hello! Know any good traits?'],
  proud: ['Greetings. You speak to the finest coq here.', 'Hm. You may greet me.'],
  honest: ['Hi. I will be straight with you.', 'Hello. Let us keep it simple.'],
  anxious: ['Oh! Hello... is it going to rain?', 'Hi! Sorry, I am a bit jumpy today.'],
  adventurous: ['Hey! I just got back from the far hills!', 'Hi there, wanderer!'],
};
const LIKE_LINE = {
  sunsets: 'I am happiest when the sun goes down.',
  berries: 'I could eat berries all day.',
  gossip: 'I love hearing the news.',
  money: 'A good deal makes my whole week.',
  music: 'I hum all day long.',
  rain: 'I love a rainy afternoon.',
  quiet: 'I need quiet to think.',
  sweets: 'I will trade almost anything for a sweet.',
};
const GOSSIP = {
  kind: 'shared their lunch with a stranger',
  greedy: 'counted their coins three times today',
  grumpy: 'shouted at a butterfly',
  shy: 'has not left their porch in days',
  cheerful: 'is dancing with the tulips',
  curious: 'is collecting every trait they can find',
  proud: 'bragged about their lovely house',
  honest: 'returned a lost parcel without being asked',
  anxious: 'is worried about the clouds',
  adventurous: 'walked all the way to the Salt Flats',
};
const SHOP_LINES = ['Everything is fresh and fairly priced.', 'What can I get for you today?', 'Pick carefully, friend, prices move fast.'];
const BOOK_LINES = ['A book about traits. The last page is torn out.', 'A book of market charts, all going up and down.'];

const oneOf = arr => arr[Math.floor(Math.random() * arr.length)];

// Builds a permanent personality for coq number k. Same k always gives the same soul.
function makeSoul(k) {
  const r = i => hash(k * 13.37 + i * 7.1 + 3);
  const from = (arr, i) => arr[Math.floor(r(i) * arr.length) % arr.length];
  const job = from(JOBS, 2);
  const p1 = from(PERSONAS, 3);
  let p2 = from(PERSONAS, 4);
  if (p2 === p1) p2 = PERSONAS[(PERSONAS.indexOf(p1) + 3) % PERSONAS.length];
  const first = from(FIRST_NAMES, 1);
  return {
    first, name: first + ' ' + from(SURNAMES, 8), job, personas: [p1, p2],
    dream: DREAMS[job], like: from(LIKES, 5), age: 18 + Math.floor(r(6) * 40),
    reliability: 0.8 + r(7) * 0.2,      // bankers with high reliability default less often
  };
}

// Staff inside each institution.
const KEEPERS = {
  shop:     { first: 'Mabel', name: 'Mabel Moss', job: 'merchant', personas: ['honest', 'cheerful'], like: 'sweets', age: 36, reliability: 0.95 },
  bank:     { first: 'Ola', name: 'Ola Lark', job: 'banker', personas: ['honest', 'proud'], like: 'money', age: 41, reliability: 0.98 },
  townhall: { first: 'Brogan', name: 'Brogan Oak', job: 'mayor', personas: ['proud', 'kind'], like: 'quiet', age: 58, reliability: 0.9 },
  library:  { first: 'Nell', name: 'Nell Ash', job: 'scholar', personas: ['curious', 'shy'], like: 'quiet', age: 44, reliability: 0.9 },
  post:     { first: 'Tobi', name: 'Tobi Quill', job: 'courier', personas: ['cheerful', 'adventurous'], like: 'gossip', age: 29, reliability: 0.9 },
  clinic:   { first: 'Dayo', name: 'Dayo Brook', job: 'nurse', personas: ['kind', 'honest'], like: 'quiet', age: 33, reliability: 0.95 },
  police:   { first: 'Rook', name: 'Sgt Rook Tallwind', job: 'guard', personas: ['honest', 'grumpy'], like: 'music', age: 47, reliability: 0.92 },
};
function keeperSoul(kind) {
  const k = KEEPERS[kind] || KEEPERS.shop;
  return { ...k, dream: DREAMS[k.job] };
}

function greetingFor(a, friend) {
  const line = oneOf(HELLO[a.soul.personas[0]]);
  return friend >= 3 ? line + ' Good to see you again.' : line;
}
function aboutText(a) {
  const s = a.soul;
  return `I'm ${s.first}, ${s.age} years old, and I work as a ${s.job}. ${oneOf(JOB_LINES[s.job])} `
    + `Deep down I want to ${s.dream}. ${LIKE_LINE[s.like]}`;
}
function gossipText(a) {
  const others = npcs.filter(o => o !== a && o.soul);
  if (!others.length) return 'It has been quiet around here.';
  const o = oneOf(others);
  const weather = rainLevel > 0.35 ? 'It has been raining, so the berries should be sweet.' : 'The weather has been lovely.';
  return `Have you heard? ${o.soul.name} is a ${o.soul.job} who wants to ${o.soul.dream}, and they ${GOSSIP[o.soul.personas[0]]}. ${weather}`;
}

// What a coq says when it starts a new activity (shown as a speech bubble).
const GOAL_LINES = {
  work: ['Back to it.', 'Time to earn my keep.'],
  eat: ['I am getting hungry.', 'Lunch time, I think.'],
  rest: ['I need a little rest.', 'My eyes are heavy.'],
  social: ['Anyone up for a chat?', 'Let us catch up!'],
  stroll: ['Just taking a walk.', 'Such a pretty day.'],
};
