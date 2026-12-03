# Coqlands

Walk a Chikn or Roostr around a procedurally generated world. Make money, buy a house, furnish it,
invest at the bank, and get to know the coqs who live here. Every coq has a name, a job, two
personalities, a dream, and a daily routine.

Open `index.html` in a browser. No build step. Scripts are plain `<script>` tags (not ES modules),
so it also works from `file://`.

## Controls

| key | what |
|---|---|
| WASD / arrows | walk |
| Shift | run |
| E | talk, enter, buy, sleep, leave a room (the prompt on screen shows what E does) |
| P | your life: houses, market, investments, goals, recent events |
| M | the valley map: click to pin a place, and the arrow in the top right points to it |
| 1 to 9 | pick a dialogue reply |
| Esc | close a dialogue or panel |
| T | skip 3 hours of the day/night cycle |

Touch: hold to steer, and tap the prompt to act.

## The town
Streets, house lots and parks are laid out in a grid around the town square. Seven institutions
sit on their own blocks, and every one is a room you can walk into:

- **Town Hall**: pay the tax you owe, vote on the tax policy (every 7 days the coqs vote too).
- **Hay & Coin Bank**: invest.
- **Market**: buy and sell shares, buy furniture.
- **Library**: buy a hint that pins a coq with a rare trait on your map.
- **Post Office**: request a parcel to deliver (the recipient is pinned for you).
- **Clinic**: donate to lift the mood of the whole town.
- **Police Station**: home insurance, so the bank can't take your houses.

## Coqs with needs
Each coq has hunger, energy and company that drift over time, a wallet that wages fill up, and an
opinion of you. Every few seconds it weighs its needs against the time of day and picks a goal:
work at its institution, eat at the market, rest at home, chat with a neighbour, or stroll.
Coqs who meet share what they think of you, so a kind act spreads and a theft gets around too.
Coqs without a home sleep in the street, and rich ones may buy an unclaimed house.

## Map and pins
Press **M** (or the Map button). Click anywhere to drop a pin, or use the buttons to pin an
institution, your home, or a parcel's recipient. The compass in the top right shows the direction
and distance, and a gold pin stands in the world. Press M or Esc to close the map.

## The goal chain

1. Save up 300 coins.
2. Buy your first house.
3. Furnish a home with 3 pieces.
4. Invest 500 coins with a banker.
5. Reach a net worth of 2,000.
6. Own 3 houses.

Coins come from finding traits (30 each), delivering parcels for coqs, and bank returns.
Houses cost tax every morning. Miss too much tax and the bank takes the house back.
Market shares move every day; a friend may give you a tip about tomorrow (usually right).
Your progress saves in the browser (`localStorage`). Use "Start over" in P to erase it.

## Layout
| file | what |
|---|---|
| `index.html` | page shell: HUD, dialogue, panel, script order |
| `css/style.css` | all styling |
| `js/config.js` | constants and the 8 biome definitions (prop tables, ground details, ambient life, landmark weights) |
| `js/util.js` | shared state, helpers, drawing primitives, `shade()` |
| `js/terrain.js` | noise, climate biomes, water, per-tile cache, shorelines, ground details |
| `js/props.js` | prop registry, weighted placement, collision, shared shape helpers |
| `js/props_nature.js` | trees, plants, flowers, water life |
| `js/props_objects.js` | rocks, crystals, lava, camp and farm objects, lights |
| `js/structures.js` | houses (8 roof styles, yards), landmark placement, collision |
| `js/landmarks.js` | 22 set-pieces: windmill, barn, lighthouse, shrine, stone circle, geyser... |
| `js/ambient.js` | day/night, weather, particles, cloud shadows, night glow lights; starts a new day at midnight |
| `js/spine.js`, `js/coqs.js` | Spine skeleton loading, roaming coqs, trait collection |
| `js/economy.js` | coins, houses and tax, furniture, market, bank loans, goals, saving |
| `js/souls.js` | who each coq is: names, jobs, personalities, dreams, what they say |
| `js/npc_ai.js` | daily routine (work, socialise, home, sleep), walking, chatter, speech bubbles |
| `js/dialogue.js` | prompts, dialogue panel, shop, bank, deliveries, house deals, portfolio panel |
| `js/interior.js` | rooms you can walk into: homes, the Market, the Bank |
| `js/render.js` | update loop, world and interior drawing, HUD |
| `js/town.js` | street grid, house lots, parks, the seven institutions |
| `js/government.js` | elections, town hall, library, post office, clinic and police services |
| `js/nav.js` | pins and the direction helper |
| `js/map.js` | the valley map |
| `js/select.js`, `js/input.js`, `js/main.js` | character select, controls, boot |

## Making changes
Adding a prop: `def('name', collisionRadius, (ctx, obj, t) => {...})` in a `props_*.js` file, then add `['name', weight]` to a biome's `props`.

Adding a landmark: `lm('name', footprintW, footprintD, L => {...})` in `landmarks.js`, then add it to a biome's `lm` weights.

Making a landmark enterable: add an entry to `PLACES` in `interior.js` (a title and room colours; `keeper: 'shop'` or `'bank'` puts a shopkeeper inside).

Changing prices, taxes, returns or goals: the constants at the top of `js/economy.js`.

Changing how a coq talks or works: `js/souls.js` (lines) and `js/npc_ai.js` (routine).

## Tests
`node tests/smoke.js` loads the real game scripts into a headless sandbox and runs the economy,
the town layout, elections, the map and pins, NPC needs and goals, dialogue, interiors and saving. It does not draw sprites or check pixels, so do a
quick visual check in a browser after changing rendering.
