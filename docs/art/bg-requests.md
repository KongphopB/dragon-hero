# New backgrounds for the quests (owner makes them with Gemini, lead 2026-12-04, updated 2026-12-06)

Each quest needs a place that matches its story. Classroom quest days already ask for these pictures by file name
(`place` in `js/data/quest-days.js`): until a picture exists the game uses the zone backdrop (the shop sign and the
guild storehouse use the town square `bg_plaza` meanwhile). Make these with Gemini, giving it the existing zone
picture as the style reference (same zone = same reference).

**Where to put them:** `assets/bg/` with the exact file name below, `.webp` (preferred) or `.png`.
Nothing else to change: the next quest-day scene that needs it shows it. Tell the lead to push.

**Make first (the first lesson days):** #3 `bg_guild_side`, #11 `bg_guild_store`, #2 `bg_farm_goo`, #1 `bg_farm_veg`.

## Rules for every picture (the game needs these to place characters)
- **16:9**, same size as the current backgrounds in `assets/bg/` (for example 1920×1080). Save as `.webp` or `.png`.
- **No characters, no monsters, no text, no UI.** The game adds them.
- **Flat walkable ground** across the whole width with feet at about **73% from the top**.
- **Bottom quarter (75–100%)** is plain ground or grass, with no detail. The subtitles cover it.
- Things that something must hang from (beam, branch, pulley, arch) go where the table says, **x = % from the left**,
  roughly 15–30% from the top.
- Same pixel-art style, light and colours as the reference picture.

## The list (file name → where it is used)
| # | File | Reference | What must be in it |
| --- | --- | --- | --- |
| 1 | `bg_farm_veg` | `bg_slime` | Farm field: 3–4 rows of tilled soil with cabbages and carrots across the middle and right, a small barn far away. (slime swarm quest, Slime King boss) |
| 2 | `bg_farm_goo` | `bg_slime` | Farm dirt road with a big shiny green slime puddle on the road at x 50–75%. Fields on both sides. (veg cart quest) |
| 3 | `bg_guild_side` | `bg_plaza` | Town street beside the guild: a shop front and a wooden bracket or beam at the top, at x ≈ 74%, ready to hang a sign. (shop sign quest) |
| 4 | `bg_tree_village` | `bg_gob` | Squirrel tree village: a huge tree on the right with a plank platform high up and a pulley wheel at its edge (x ≈ 80%), rope ladders, small tree houses. (squirrel lift quest) |
| 5 | `bg_forest_branch` | `bg_gob` | Pine forest path: one thick branch reaching in from the top right, its tip at x ≈ 74%. (stolen goods quest) |
| 6 | `bg_snow_path` | `bg_fen` | Snowy mountain path with a supply rest stop (small hut and campfire) far up on the right. (supply sled quest) |
| 7 | `bg_ice_lake` | `bg_fen` | Frozen lake with shiny cracked ice as the ground, snow banks at the edges, an overhanging rock ledge at the top left (tip at x ≈ 30%). (Silver Sword trail, snow wolves, Fenrir boss) |
| 8 | `bg_mine_rails` | `bg_orc` | Rocky track outside the orc fortress: mine rails along the ground ending in a broken buffer on the right. (mine cart quest) |
| 9 | `bg_fort_hall` | `bg_orc` | Inside the orc fortress: dark stone pillars on both sides, an iron beam across the top (x 20–85%), torches. (fort traps, orc guards, Orc Warlord boss) |
| 10 | `bg_lava_nest` | `bg_dragon` | Dragon's nest: a glowing lava pit in the middle of the ground, a rock arch over it (centre at x ≈ 66%). (egg carrier quest, Mother Dragon boss, ending) |
| 11 | `bg_guild_store` | `bg_plaza` | Inside the guild storehouse: wooden walls and shelves of crates and barrels, a big double door on the left; on the right the floor turns into frosty ice by a cold-room door. (guild storehouse quest) |

Quest days that use them: shop sign → 3 · storehouse → 11 · veg cart → 2 (its slime at the town gate uses
`bg_depart_crane`) · slime swarm, Slime King → 1 · squirrel lift → 4 · stolen goods → 5 · supply sled → 6 ·
Silver Sword trail (1st scene), snow wolves, Fenrir → 7 · mine cart → 8 · fort traps, orc guards, Orc Warlord → 9 ·
hoard, egg carrier, Mother Dragon → 10. The rest keep their zone backdrop.

## Prompt to paste into Gemini (attach the reference picture; change the last line per row)
```
Make a new background in exactly the same pixel-art style, colours and lighting as the attached picture.
16:9, no characters, no animals, no text. The ground is flat and walkable across the whole width, with feet
at about 73% from the top; the bottom quarter is plain ground with little detail.
Scene: <the "What must be in it" text of the row>
```

