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
| 6 ✅ | `bg_snow_path` | `bg_snow_peak` | Snowy mountain path with a supply rest stop (small hut and campfire) far up on the right. **No forest**: open snowy mountain, at most a few small snowy pines far away. (supply sled quest) |
| 7 ✅ | `bg_ice_lake` | `bg_snow_peak` | Frozen mountain lake with shiny cracked ice as the ground, snow banks at the edges, an overhanging rock ledge at the top left (tip at x ≈ 30%). **No forest**: open snowy mountain, at most a few small snowy pines far away. (Silver Sword trail, snow wolves, Fenrir boss) |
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

## Slopes (owner 2026-12-20): backgrounds with the slope painted in
**Zone 3 (Fenrir) is a snowy mountain** (owner 2026-12-20: a deep forest with an ice slope does not fit, and the
zone's own backdrop changes too). Make **#23 `bg_snow_peak` first** (below), then use it as the reference for #6,
#7, #14, #15 and #16.

A slope scene shows its object resting on a slope. A ramp drawn by the game never matched the backgrounds (pixel size,
landscape), so the slope is part of the picture and the game puts the object and the heroes on it.

**Two pictures to attach in Gemini:** the zone picture as the style reference, and the **layout guide** for the angle,
`handoff/bg-slopes/guide_<angle>.png`. In the guide the flat ground is the white line (feet at 82.6% from the top, the
left 60% of the picture). The slope is the red line, one straight line from there up to the right edge at exactly
that angle. The game measures the picture afterwards, so a slope a little off the guide is fine. It must be **one
straight edge at about the right angle** (within ±3°).

**What the screens show:** the teacher screen and the phones show the middle of a 16:9 picture (about 13%–87% of
the width). Make the picture 16:9 like the guide (1376×768 or 1920×1080).

| # | File | Reference | Guide | What must be in it (the surface matters: the question says smooth or rough) |
| --- | --- | --- | --- | --- |
| 12 ✅ | `bg_slope_gob_wood_37` | `bg_gob` | `guide_37` | Pine forest path at sunset. The slope is a **wooden plank ramp** the goblins built, its planks shiny with spilled dark oil. (stolen goods: hand cart held by a rope) |
| 13 ✅ | `bg_slope_gob_hill_30` | `bg_gob` | `guide_30` | Forest trail with a **rough dirt and grass hillside** rising on the right. (goblin scout: a trap beam resting on the slope) |
| 14 ✅ | `bg_slope_ice_30` | `bg_snow_peak` | `guide_30` | Snowy mountain path. The slope is **smooth shiny blue ice**. **No forest**: open snowy mountain, at most a few small snowy pines far away. (supply sled; ice balls 1 and 2) |
| 15 ✅ | `bg_slope_ice_37` | `bg_snow_peak` | `guide_37` | Frozen mountain lake shore. The slope is **smooth shiny ice** going up from the lake. **No forest**: open snowy mountain, at most a few small snowy pines far away. (snow wolves: a rock sliding down; ice balls 3) |
| 16 ✅ | `bg_slope_moss_37` | `bg_snow_peak` | `guide_37` | Snowy mountainside. The slope is **rough grey rock with patches of green moss**, snow around it. **No forest**: open snowy mountain, at most a few small snowy pines far away. (Silver Sword trail: a chest resting on the slope) |
| 17 ✅ | `bg_slope_fort_30` | `bg_orc` | `guide_30` | Inside the orc fortress. The slope is a **rough stone-block ramp** going up to a tower door on the right. (fort traps: an anvil resting on the ramp) |
| 18 ✅ | `bg_slope_lava_30` | `bg_dragon` | `guide_30` | Dragon's nest inside a volcano. The slope is **rough, matte, porous volcanic rock**. Lava glows in the far background on the left; the flat ground in front is solid dark rock. (hoard: chest dragged up by a chain; egg carrier: egg pushed on the slope) |
| 19 ✅ | `bg_slope_lava_37` | `bg_dragon` | `guide_37` | Volcanic path down to the nest. The slope is **rough porous rock**. (open path: a lava boulder pushed up) |
| 20 ✅ | `bg_slope_lava_53` | `bg_dragon` | `guide_53` | A **steep slope of rough volcanic rock** climbing out of a lava valley (lava on the flat ground far left). (open path: a friend on a shield pulled up by a chain) |
| 21 ✅ | `bg_slope_obsidian_53` | `bg_dragon` | `guide_53` | Inside the dragon's nest. The slope is **smooth glassy black obsidian** with crystal shards. (hoard: a crystal sliding down) |
| 22 ✅ | `bg_slope_cliff_15` | `bg_dragon` | `guide_15` | A **road along a cliff edge whose surface tilts**, rising to the right (a banked curve seen from behind the cart). (bank cart, 3 scenes) |

Until a picture exists, the scene uses the quest's picture and the game's drawn ramp, as now.
After adding a picture, tell the lead: the lead measures where its slope starts and its angle (`slopeBgs` in
`js/data/quest-days.js`) and checks it on both screens. The same goes for a picture with something to hang from
(#3, #4, #5, #9, #10): the lead measures the beam / branch (`hangBgs`) so the ropes end on it.

## Prompt for a slope picture (attach the zone picture first, then the guide; change the last line per row)
The "Strict 2D side-view" paragraph came from T79 (Antigravity's try `_b`, the one that worked).
Fill in `<ANGLE>` and `<END>` from the row's guide (T80: without the end point, 37° came out 25–28° and 53° came out ≤44°):

| Guide | `<ANGLE>` | `<END>` |
| --- | --- | --- |
| `guide_15` | 15 | the right edge, 63% from the top |
| `guide_30` | 30 | the right edge, 41% from the top |
| `guide_37` | 37 | the right edge, 29% from the top |
| `guide_53` | 53 | the top edge, 95% from the left |
```
Make a new background in exactly the same pixel-art style, pixel size, colours and lighting as the first picture.
Use the second picture only as the layout of the ground: the ground is flat along the white line, then rises in ONE
straight slope along the red line up to the right edge, at exactly that angle. Under the slope is solid ground down
to the bottom edge. Nothing stands on the slope or on the flat ground. Do not draw the lines or the flat colours of
the second picture. 16:9, no characters, no animals, no text.
Strict 2D side-view camera (no 3/4 road perspective, no bridge, no second ledge or platform behind or above the
slope). The top of the front ground is ONE sharp continuous edge: flat from the left edge to 60% of the width, then
straight up at exactly <ANGLE> degrees (steep: do not make it flatter), ending at <END>. Everything below that edge is solid ground; the air just
above the slope is open, so the slope edge is easy to see.
Scene: <the "What must be in it" text of the row>
```

## Zone 3 backdrop (owner 2026-12-20): snowy mountain instead of the dark forest
| # | File | Reference | What must be in it |
| --- | --- | --- | --- |
| 23 ✅ | `bg_snow_peak` | `bg_fen` (pixel size and colours only, **not its trees**) | Zone backdrop for the Fenrir zone: a snowy mountain pass near the top, wind-blown snow, grey rocky crags on both sides, the peak far behind in the middle. **Flat snowy ground across the whole width**, feet at about **82% from the top** (the same ground height as `bg_fen`), plain snow in the bottom part. No forest (at most a few small snowy pines far away), no characters, no text. |

It replaces `bg_fen` everywhere in zone 3: fights, the story's "mountain" scenes, solo stage 3, and every zone-3 work
scene without its own picture. After adding it, tell the lead: the lead switches `js/data/stages.js` and
`js/data/scenes.js` to it and checks fights on both screens.
