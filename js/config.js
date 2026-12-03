// ---------- constants ----------
const BASE = 'https://assets.chikn.farm/v1/';
const HIDES = { 'Tail.Special': 'Tail', 'Front.Leg.Foot.Special': 'Front.Leg.Foot',
                'Back.Leg.Foot.Special': 'Back.Leg.Foot', 'Head.Special': 'Head.Comb' };
const WORLD = 7000, CELL = 700, NCELL = Math.floor(WORLD / CELL), TILE = 48, GRID = Math.floor(WORLD / TILE);
const COQ_PX = 110, COQ_H = 1600;          // on-screen coq height in world units, and Spine's native height
const WALK = 200, RUN = 420, NPC_WALK = 55, COLLECT_R = 90, ACT_ON = 1100, ACT_OFF = 1700, SPAWN_CLEAR = 260;
const SPAWN = { x: WORLD / 2, y: WORLD / 2 };
const DAY_LENGTH = 300;                    // seconds for one full day/night cycle

const ROOFS = ['gable', 'hip', 'dome', 'pagoda', 'flat', 'thatch', 'mushroom', 'turret'];
const WALLS = ['#f4e6c8', '#e8d6b0', '#cfe3e8', '#f2c7b8', '#d9e8c4', '#e6d0e8', '#f7efe0', '#e9d9a6', '#d3c4ae'];
const ROOFCOL = ['#b4533d', '#3d6a8a', '#6b4a7a', '#3e7a5a', '#8a6a3a', '#8e3b4a', '#4a5a8a', '#c4803a'];
const DOORS = ['#5a3a22', '#2e4a5e', '#7a2e3a', '#2f5a3a'];
const FLOWER_COLS = ['#e96fa0', '#f6d65a', '#ffffff', '#b58cf0', '#ff8a5c', '#7ec8f0'];

// Biomes are picked from two smooth noise fields (temperature and moisture).
//   props:      depth-sorted objects scattered on land      [id, weight]
//   details:    tiny flat ground decoration drawn per tile
//   waterProps: objects floating on shallow water tiles
//   shoreProps: objects that grow where land meets water
//   ambDay / ambNight: ambient particle kinds
//   lm:         landmark weights
const BIOMES = [
  { id: 'meadow', name: 'Dew Meadow', ground: '#7fb86a', alt: '#72ad5f', hi: '#8ec877',
    water: '#4f9bd0', deep: '#3a82b8', shore: '#dcd29c', foam: '#eaf7ff',
    leaf: '#4f8f45', leaf2: '#6fb04f', trunk: '#6b4a2e', accent: '#f2b8d0', density: .16,
    props: [['oak', 10], ['birch', 5], ['appletree', 3], ['willow', 1.2], ['bush', 6], ['berrybush', 3], ['flowers', 9],
            ['sunflower', 2.5], ['tulips', 3.5], ['fern', 3], ['tallgrass', 8], ['rock', 3], ['boulder', 1.4], ['stump', 1.5],
            ['log', 1.5], ['mushroom', 2], ['haystack', 1], ['beehive', .5], ['scarecrow', .3], ['fencepiece', .6],
            ['signpost', .25], ['lamppost', .25], ['barrel', .35], ['cairn', .3], ['birdbath', .2], ['bench', .25]],
    details: ['grass', 'grass', 'tuft', 'flower', 'daisy', 'clover', 'pebble', 'twig'],
    waterProps: [['lilypad', 6], ['lotus', 1.5], ['wrock', 1.2], ['ripple', 2.5], ['duck', .6]],
    shoreProps: ['reeds', 'cattail', 'wrock'],
    ambDay: ['butterfly', 'pollen', 'bird'], ambNight: ['firefly'],
    lm: { windmill: 3, well: 3, stonecircle: 2, campsite: 2, watchtower: 1.5, ancienttree: 1.5, marketstall: 2, barn: 2.5,
          fountain: 1.2, coqstatue: 1, farmplot: 3, ruinarch: 1, obelisk: 1 } },

  { id: 'salt', name: 'Salt Flats', ground: '#e6c08f', alt: '#dcb07f', hi: '#efcf9f',
    water: '#3d8fb8', deep: '#2f7aa0', shore: '#f4ead0', foam: '#fffaf0',
    leaf: '#5f8a55', leaf2: '#8aa860', trunk: '#8a6a4a', accent: '#d98b5a', density: .11,
    props: [['cactus', 8], ['barrelcactus', 4], ['agave', 4], ['drybush', 6], ['acacia', 3], ['palm', 2], ['deadtree', 2.5],
            ['sandstone', 3.5], ['rock', 3], ['boulder', 1.5], ['saltcrystal', 3], ['bones', 1], ['termite', 1.2],
            ['tumbleweed', 2.5], ['cairn', .6], ['barrel', .3], ['crate', .3], ['signpost', .3], ['brokenpillar', .7], ['flag', .3]],
    details: ['sand', 'sand', 'crack', 'pebble', 'pebble', 'twig', 'tuft'],
    waterProps: [['lilypad', 1], ['wrock', 3], ['ripple', 3]],
    shoreProps: ['drybush', 'palm', 'saltcrystal'],
    ambDay: ['dust', 'dust', 'bird'], ambNight: ['dust', 'firefly'],
    lm: { caravan: 3, bones: 2.5, well: 2, obelisk: 2, watchtower: 1.5, campsite: 2, ruinarch: 2, stonecircle: 1, marketstall: 1.5,
          coqstatue: .8, totem: 1 } },

  { id: 'glass', name: 'Glass Pines', ground: '#a9c9c4', alt: '#9bbdb7', hi: '#b8d6d1',
    water: '#6fb6d6', deep: '#559fc2', shore: '#d9eeee', foam: '#ffffff',
    leaf: '#3f7f74', leaf2: '#5fa597', trunk: '#5a4a3a', accent: '#bfe9f5', density: .15,
    props: [['glasspine', 10], ['pine', 6], ['tallpine', 4], ['glassboulder', 3], ['glassshards', 4], ['icicles', 2.5],
            ['glowshroom', 3], ['mushroom', 1.5], ['fern', 4], ['icebush', 3.5], ['bush', 2], ['rock', 2], ['stump', 1.2],
            ['log', 1], ['lantern', .5], ['cairn', .4], ['crystals', 1.5], ['birdbath', .15]],
    details: ['grass', 'moss', 'shard', 'pebble', 'tuft', 'snow', 'twig'],
    waterProps: [['lilypad', 3], ['wrock', 2], ['ripple', 3], ['lotus', 1]],
    shoreProps: ['glassboulder', 'icicles', 'reeds'],
    ambDay: ['sparkle', 'sparkle', 'pollen'], ambNight: ['sparkle', 'firefly', 'firefly'],
    lm: { crystalspire: 3, giantmushroom: 2, stonecircle: 2, ancienttree: 1.5, obelisk: 2, shrine: 1.5, campsite: 1.5,
          watchtower: 1, well: 1, lighthouse: .8 } },

  { id: 'ember', name: 'Ember Rift', ground: '#5a3a3f', alt: '#4e3136', hi: '#66444a',
    water: '#e0622f', deep: '#ff9a3d', shore: '#2c1a1f', foam: '#ffd27a',
    leaf: '#ff7a3d', leaf2: '#ffb04d', trunk: '#2c1520', accent: '#ffc2e0', density: .13,
    props: [['crystals', 8], ['lavarock', 6], ['obsidian', 5], ['charredtree', 4], ['embervent', 3], ['lavapool', 2.5],
            ['magmacrack', 4], ['boulder', 2], ['rock', 3], ['bones', 1], ['drybush', 2], ['brokenpillar', 1.2],
            ['torch', 1], ['cairn', .5], ['saltcrystal', 1]],
    details: ['crack', 'ember', 'ember', 'pebble', 'shard', 'sand'],
    waterProps: [['lavarock', 1], ['wrock', 3], ['ripple', 3]],
    shoreProps: ['lavarock', 'obsidian', 'embervent'],
    ambDay: ['ember', 'ember', 'ash'], ambNight: ['ember', 'ember', 'ash'],
    lm: { crystalspire: 3, geyser: 3, obelisk: 2.5, ruinarch: 2, totem: 2, watchtower: 1.5, stonecircle: 1.5, bones: 1.5, campsite: 1 } },

  { id: 'lagoon', name: 'Reed Lagoon', ground: '#9fc68a', alt: '#8fba7b', hi: '#aed39a',
    water: '#3f8fa8', deep: '#2f7890', shore: '#cdd6a0', foam: '#e6fbff',
    leaf: '#8fd49a', leaf2: '#5fb97a', trunk: '#5a4a3a', accent: '#e9a0d0', density: .17,
    props: [['reeds', 9], ['cattail', 5], ['mangrove', 5], ['palm', 3], ['willow', 3], ['bamboo', 4], ['fern', 5], ['tallgrass', 5],
            ['flowers', 3], ['peony', 2], ['bush', 3], ['mushroom', 2], ['glowshroom', 1.5], ['rock', 2], ['log', 2], ['stump', 1],
            ['lantern', .4], ['bench', .15], ['torch', .5]],
    details: ['grass', 'grass', 'tuft', 'moss', 'clover', 'flower', 'pebble'],
    waterProps: [['lilypad', 8], ['lotus', 3], ['wrock', 1], ['ripple', 2], ['duck', 1], ['log', .6]],
    shoreProps: ['reeds', 'cattail', 'mangrove'],
    ambDay: ['dragonfly', 'butterfly', 'pollen'], ambNight: ['firefly', 'firefly', 'firefly'],
    lm: { giantmushroom: 2.5, lighthouse: 2, totem: 2, ancienttree: 2, shrine: 1.5, well: 1.5, campsite: 1.5, fountain: 1,
          ruinarch: 1.5, farmplot: 1.5, marketstall: 1 } },

  { id: 'frost', name: 'Frost Plains', ground: '#e8f1f5', alt: '#dce9ef', hi: '#f6fbfd',
    water: '#8fc4de', deep: '#6aa6c8', shore: '#ffffff', foam: '#ffffff',
    leaf: '#3f6f6a', leaf2: '#5f8f88', trunk: '#5a4036', accent: '#bfe4ff', density: .12,
    props: [['snowpine', 10], ['pine', 3], ['tallpine', 3], ['snowbush', 5], ['icebush', 3], ['iceboulder', 4], ['rock', 2],
            ['snowdrift', 6], ['snowman', .8], ['deadtree', 2], ['icicles', 3], ['stump', 1], ['log', 1], ['lantern', .3],
            ['signpost', .25], ['cairn', .4], ['crystals', .8], ['torch', .3]],
    details: ['snow', 'snow', 'snow', 'pebble', 'twig', 'shard', 'tuft'],
    waterProps: [['iceflow', 7], ['wrock', 2], ['ripple', 2]],
    shoreProps: ['iceboulder', 'snowdrift', 'icicles'],
    ambDay: ['snow', 'snow', 'snow', 'sparkle'], ambNight: ['snow', 'snow', 'sparkle'],
    lm: { igloo: 4, campsite: 2.5, watchtower: 2, geyser: 1.5, stonecircle: 1.5, obelisk: 1.5, ruinarch: 1, lighthouse: 1.5,
          well: 1, ancienttree: 1, crystalspire: 1 } },

  { id: 'autumn', name: 'Amber Grove', ground: '#b99a58', alt: '#ab8c4c', hi: '#c8a966',
    water: '#4a8aa8', deep: '#3a7592', shore: '#d8c08a', foam: '#fff2d6',
    leaf: '#d9822b', leaf2: '#c2452b', trunk: '#5e3d26', accent: '#f2c14e', density: .17,
    props: [['maple', 10], ['redmaple', 6], ['yellowbirch', 5], ['oak', 2], ['pumpkin', 4], ['leafpile', 6], ['bush', 3], ['berrybush', 2],
            ['mushroom', 3], ['fern', 2], ['tallgrass', 4], ['stump', 2], ['log', 2], ['rock', 3], ['boulder', 1.2], ['haystack', 1.5],
            ['scarecrow', .6], ['fencepiece', .8], ['barrel', .4], ['signpost', .25], ['lamppost', .25], ['beehive', .4], ['bench', .2]],
    details: ['leaf', 'leaf', 'leaf', 'grass', 'twig', 'pebble', 'tuft'],
    waterProps: [['lilypad', 3], ['wrock', 2], ['ripple', 2.5], ['log', .8], ['duck', .5]],
    shoreProps: ['reeds', 'cattail', 'leafpile'],
    ambDay: ['leaf', 'leaf', 'leaf', 'bird'], ambNight: ['leaf', 'firefly'],
    lm: { barn: 3, farmplot: 3, windmill: 2.5, campsite: 2, well: 2, marketstall: 2.5, ancienttree: 2, stonecircle: 1.5,
          watchtower: 1.2, coqstatue: .8, shrine: .8 } },

  { id: 'blossom', name: 'Blossom Vale', ground: '#a8d08a', alt: '#9cc67e', hi: '#b8dc9c',
    water: '#5aa7cf', deep: '#448fb8', shore: '#f0e2c8', foam: '#ffffff',
    leaf: '#f4a9c4', leaf2: '#e98bb0', trunk: '#5a3d33', accent: '#fff0f5', density: .16,
    props: [['cherry', 12], ['bamboo', 3], ['peony', 5], ['petalpile', 5], ['flowers', 6], ['tulips', 3], ['bush', 3], ['fern', 2],
            ['tallgrass', 5], ['lantern', 1.5], ['rock', 2], ['boulder', 1], ['stump', 1], ['mushroom', 1.5], ['bench', .5],
            ['birdbath', .5], ['fencepiece', .5], ['cairn', .4], ['torch', .3]],
    details: ['petal', 'petal', 'flower', 'daisy', 'grass', 'clover', 'tuft'],
    waterProps: [['lilypad', 5], ['lotus', 4], ['wrock', 1.5], ['ripple', 2.5], ['duck', .8]],
    shoreProps: ['reeds', 'cattail', 'petalpile'],
    ambDay: ['petal', 'petal', 'butterfly', 'pollen'], ambNight: ['petal', 'firefly', 'firefly'],
    lm: { shrine: 3.5, fountain: 2, ancienttree: 2.5, well: 1.5, marketstall: 2, stonecircle: 1.5, coqstatue: 1, giantmushroom: 1,
          totem: .6, farmplot: 1.5, windmill: 1.2, lighthouse: .5 } },
];
const B = {};
for (const b of BIOMES) B[b.id] = b;
