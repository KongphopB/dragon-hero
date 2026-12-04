# New backgrounds for the quest films (owner makes them with Gemini, lead 2026-12-04)

Each quest film needs a place that matches its story. Today every quest in a zone reuses one zone backdrop.
Make these with Gemini, giving it the existing zone picture as the style reference (same zone = same reference).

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

## Prompt to paste into Gemini (attach the reference picture; change the last line per row)
```
Make a new background in exactly the same pixel-art style, colours and lighting as the attached picture.
16:9, no characters, no animals, no text. The ground is flat and walkable across the whole width, with feet
at about 73% from the top; the bottom quarter is plain ground with little detail.
Scene: <the "What must be in it" text of the row>
```

When the pictures are ready, put them in `assets/bg/` with the file names above and tell the lead.
