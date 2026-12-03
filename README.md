# Coqlands

Walk a Chikn or Roostr around a procedurally generated world and find every trait.

Open `index.html` in a browser. No build step. Scripts are plain `<script>` tags (not ES modules) so it also works from `file://`.

## Layout
| file | what |
|---|---|
| `css/style.css` | all styling |
| `js/config.js` | constants and the 8 biome definitions (prop tables, ground details, ambient life, landmark weights) |
| `js/util.js` | shared state, helpers, drawing primitives, `shade()` |
| `js/terrain.js` | noise, climate biomes, water, per-tile cache, shorelines, ground details |
| `js/props.js` | prop registry, weighted placement, collision, shared shape helpers |
| `js/props_nature.js` | trees, plants, flowers, water life |
| `js/props_objects.js` | rocks, crystals, lava, camp and farm objects, lights |
| `js/structures.js` | houses (8 roof styles, yards), landmark placement, collision |
| `js/landmarks.js` | 22 set-pieces: windmill, barn, lighthouse, shrine, stone circle, geyser... |
| `js/ambient.js` | day/night, weather, particles, cloud shadows, night glow lights |
| `js/spine.js`, `js/coqs.js` | Spine skeleton loading, NPC coqs, trait collection |
| `js/render.js` | update loop and depth-sorted world draw |
| `js/select.js`, `js/input.js`, `js/main.js` | character select, controls, boot |

Adding a prop: `def('name', collisionRadius, (ctx, obj, t) => {...})` in a `props_*.js` file, then add `['name', weight]` to a biome's `props`.
Adding a landmark: `lm('name', footprintW, footprintD, L => {...})` in `landmarks.js`, then add it to a biome's `lm` weights.

Press **T** in game to skip 3 hours of the day/night cycle.
