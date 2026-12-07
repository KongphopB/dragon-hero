# Modular Bare-Mannequin Hero Sprite Architecture

Owner-chosen bare-mannequin + modular Stardew-style multi-layer format (`art/heroes/sheets/modular/`).
The base carries **bald head + bare torso + neutral boxer-briefs + bare legs/feet** plus **separate front/back bare arms** (zero fixed shirt, sleeves, pants, or boots on the base), so any clothing, shoes, pants, or hair can layer cleanly on top with zero undershirt/trouser overlap.

## Sheet Inventory (all 64×64 grid cells, transparent PNG, `#140e14` 1-px outer outlines)

| File | Grid / Size | Contents |
| --- | --- | --- |
| `boy_body_walk.png` | 3×4 (`192×256`) | Bald bare-skin head & torso + boxer-briefs + bare legs/feet. Rows: `0` Down (`F-L`, `F-S`, `F-R`), `1` Up (`B-L`, `B-S`, `B-R`), `2` Right (`R-A`, `R-S`, `R-B`), `3` Left (`L-A`, `L-S`, `L-B`). Feet bottom row = `58`. |
| `boy_arms_back.png` | 3×4 (`192×256`) | Far bare arm (drawn **behind** `body`, e.g. side walk far arm). |
| `boy_arms_front.png` | 3×4 (`192×256`) | Near bare arm & left/right front/back bare arms (drawn **in front of** `body`, `pants`, `shirt`, `hair`). |
| `boy_actions_body.png` | 9×1 (`576×64`) | Bare-mannequin action bodies (`0..8`): `atk_windup`, `atk_strike`, `bow_draw`, `cast_raise`, `pull_rope`, `push_crate`, `lift_up`, `hurt`, `win`. Feet bottom row = `58`. |
| `boy_actions_arms_back.png` | 9×1 (`576×64`) | Far bare arms for the 9 actions (drawn behind `actions_body`). |
| `boy_actions_arms_front.png` | 9×1 (`576×64`) | Near/front bare arms for the 9 actions (drawn in front of `shirt`). |
| `sample_pants_walk.png` | 3×4 (`192×256`) | Sample trousers + brown boots aligned 1:1 with `boy_body_walk.png` (`F/B/R/L` 3-frame walk). |
| `sample_pants_actions.png` | 9×1 (`576×64`) | Sample trousers + brown boots aligned 1:1 with `boy_actions_body.png` (`atk_windup..win`). |
| `sample_sleeves_back_walk.png` | 3×4 (`192×256`) | Sample far-arm sleeves aligned 1:1 over `boy_arms_back.png` (drawn after `arms_back`, behind `body`). |
| `sample_sleeves_front_walk.png` | 3×4 (`192×256`) | Sample near/front-arm sleeves aligned 1:1 over `boy_arms_front.png` (drawn on top of `arms_front`). |
| `sample_sleeves_back_actions.png` | 9×1 (`576×64`) | Sample far-arm action sleeves aligned 1:1 over `boy_actions_arms_back.png`. |
| `sample_sleeves_front_actions.png` | 9×1 (`576×64`) | Sample near/front-arm action sleeves aligned 1:1 over `boy_actions_arms_front.png`. |
| `sample_hair_spiky.png` | 4×1 (`256×64`) | Sample spiky hair in 4 static standing directions only (`0` Down, `1` Up, `2` Right, `3` Left) — shifted per frame via offsets below. |
| `sample_shirt_warrior.png` | 4×1 (`256×64`) | Sample crimson warrior torso + belt in 4 static standing directions (`0` Down, `1` Up, `2` Right, `3` Left) — shifted per frame via offsets below; pair with `sample_sleeves_*` for sleeved arms. |
| `preview_x5.png` | showcase | Visual check sheet: bare parts + 12-frame walk + 9 actions (bare top row, sleeved outfit bottom row). |

## Compositing Layer Order (back → front)

1. `weapon_back` / bow limb / shield-back (optional)
2. `arms_back` (`boy_arms_back` / `boy_actions_arms_back`)
3. `sleeves_back` (`sample_sleeves_back_walk` / `sample_sleeves_back_actions` — optional; omit for sleeveless)
4. `body` (`boy_body_walk` / `boy_actions_body`)
5. `pants` (`sample_pants_walk` / `sample_pants_actions` — covers briefs, bare legs & feet with pants/shoes)
6. `shirt` (static 4-dir strip, shifted `(torso_dx, torso_dy)`)
7. `hair` (static 4-dir strip, shifted `(head_dx, head_dy)`)
8. `hat` / `accessories` (static 4-dir strip, shifted `(head_dx, head_dy)`)
9. `arms_front` (`boy_arms_front` / `boy_actions_arms_front` — foreground swinging bare arms & fist grip)
10. `sleeves_front` (`sample_sleeves_front_walk` / `sample_sleeves_front_actions` — optional sleeves/cuffs/gloves over `arms_front`; omit for sleeveless)
11. `weapon_front` (optional — sword / staff / rope / crate anchored to hand)

## Per-Frame `(dx, dy)` Offsets for Static 4-Dir Hair / Hats / Shirts

### Walk (`boy_body_walk.png`)
| Row / Col | `head_dx, head_dy` | `torso_dx, torso_dy` | Notes |
| --- | --- | --- | --- |
| Row `0` (Down), Col `0, 2` (`F-L`, `F-R`) | `(0, +1)` | `(0, +1)` | Step bob down 1 px |
| All other walk cells | `(0, 0)` | `(0, 0)` | — |

### Action Poses (`boy_actions_body.png`)
All 9 action poses match the walk set's slim 2–3 px limb weight, 5-tone skin shading, and sculpted hand/fist silhouettes (`atk_windup..win`).

| Col | Name | Static Dir (`0=D,1=U,2=R,3=L`) | `head_dx, head_dy` | `torso_dx, torso_dy` |
| --- | --- | --- | --- | --- |
| `0` | `atk_windup` | `2` (Right) | `(-1, 0)` | `(0, 0)` |
| `1` | `atk_strike` | `2` (Right) | `(+1, +1)` | `(+1, +1)` |
| `2` | `bow_draw` | `2` (Right) | `(0, 0)` | `(0, 0)` |
| `3` | `cast_raise` | `2` (Right) | `(0, -1)` | `(0, 0)` |
| `4` | `pull_rope` | `2` (Right) | `(-1, +1)` | `(-1, +1)` |
| `5` | `push_crate` | `2` (Right) | `(+1, +1)` | `(+1, +1)` |
| `6` | `lift_up` | `0` (Down) | `(0, +1)` | `(0, +1)` |
| `7` | `hurt` | `0` (Down) | `(0, 0)` | `(0, 0)` |
| `8` | `win` | `0` (Down) | `(0, 0)` | `(0, 0)` |

*Tip for adding future outfits/sleeves/hair/pants:* Draw any new shirt torso or hair across only 4 static 64×64 cells (`256×64`). To give a shirt **sleeves**, either pair or palette-swap the 4 sleeve overlays (`sample_sleeves_*`, which share only `#140e14` + the 3-tone primary fabric ramp `(226,74,64)` / `(186,46,44)` / `(132,28,32)` so recolouring matches the torso automatically), draw custom sleeve sheets (e.g. long sleeves/bracers/pauldrons) on `192×256` & `576×64` over `boy_arms_*`, or omit `sleeves_*` for sleeveless vests. Draw pants on matching walk (`192×256`) and action (`576×64`) grids or derive masks directly from `sample_pants_*.png`.
