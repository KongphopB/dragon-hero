"""
Prop sprites for themed FBD questions (the object the forces act on: chest, slime, cage...).

    python tools/props/build_props.py            -> rewrites js/data/prop-sprites.js
    python tools/props/build_props.py --preview  -> also writes tools/props/preview.png

Drawn with the avatar engine (tools/avatar/hires.py + shade.py): smooth shapes on a 64x64 grid,
lit from the top-left, reduced to pixel art with coloured outlines, so props match the characters.
Each prop is a side view centred on the grid; the FBD board draws it centred on the force point.
"""
import base64
import io
import sys
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "avatar"))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

import shade as SH  # noqa: E402
from hires import Part, X, Y, ellipse_mask, rect_mask, poly_mask  # noqa: E402,F401

ROOT = HERE.parents[1]
OUT = HERE / "out"                                   # loose PNGs for inspection (gitignored)
BUNDLE = ROOT / "js" / "data" / "prop-sprites.js"   # what the game loads

SH.FIXED.update({
    "wood": (150, 96, 52),
    "wood_dark": (98, 60, 36),
    "wood_pale": (186, 140, 88),
    "gold": (240, 190, 30),
    "iron": (104, 116, 138),
    "iron_dark": (70, 76, 96),
    "ink": (28, 24, 40),
    "slime": (86, 204, 120),
    "slime_hi": (196, 255, 214),
    "ice": (150, 214, 245),
    "ice_hi": (232, 250, 255),
    "glow_teal": (64, 230, 214),
    "shroom_cap": (122, 84, 214),
    "shroom_stem": (226, 220, 236),
    "oil": (220, 120, 40),
    "flame": (255, 176, 60),
    "ruby": (176, 40, 64),
    "stone": (134, 128, 124),
    "stone_dark": (88, 82, 84),
    "basalt": (70, 56, 58),
    "crystal": (120, 200, 255),
    "crystal_hi": (224, 246, 255),
    "cloth_blue": (60, 110, 200),
    "fur_tan": (210, 160, 100),
    "leaf": (76, 178, 72),
    "leaf_dark": (46, 122, 54),
    "carrot": (238, 124, 38),
    "pumpkin": (244, 148, 36),
    "pumpkin_dark": (186, 92, 22),
    "tomato": (218, 56, 52),
    "sack_tan": (204, 174, 126),
    "water": (68, 168, 236),
    "water_hi": (196, 240, 255),
    "hay": (228, 192, 76),
    "hay_dark": (176, 134, 42),
    "bronze": (214, 158, 54),
    "leather": (132, 76, 44),
    "leather_dark": (84, 46, 26),
    "sand": (196, 160, 102),
    "sand_dark": (146, 114, 68),
    "berry": (128, 56, 172),
    "egg_red": (202, 42, 48),
    "egg_dark": (132, 22, 34),
    "egg_hi": (255, 168, 146),
})

# The stage monsters, taken from the game's own battle sprites (assets/monsters/spr_*.webp).
MONSTERS = {"mon_slime": "spr_slime", "mon_goblin": "spr_gob", "mon_fenrir": "spr_fen",
            "mon_orc": "spr_orc", "mon_dragon": "spr_dragon"}
MON_SIZE = 160          # square canvas; content bottom sits at 57/64 like the drawn props

PROPS = {}


def prop(fn):
    PROPS[fn.__name__] = fn
    return fn


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# ------------------------------------------------------------------ props
@prop
def chest():
    """Treasure / supply chest: arched lid, gold bands and lock."""
    p = Part()
    body = rect_mask(10, 31, 54, 56)
    lid = ellipse_mask(32, 31, 22, 13) & (Y <= 31)
    shape = body | lid
    p.poly(box(10, 31, 54, 56), "wood", round_=0.35)
    p.ellipse(32, 31, 22, 13, "wood_pale", clip=lid, dome=0.6)
    for x0 in (15, 44):
        p.poly(box(x0, 0, x0 + 5, 64), "gold", clip=shape, round_=0.6)
    p.poly(box(9, 29, 55, 33.5), "gold", round_=0.3)
    p.poly(box(27.5, 30, 36.5, 40), "gold", round_=0.4)
    p.stamp(rect_mask(31, 33.5, 33, 37.5), "ink")
    for x in (20, 39):
        p.stamp(rect_mask(x, 40, x + 4, 41.2) & body, "wood_dark")
        p.stamp(rect_mask(x - 2, 48, x + 2, 49.2) & body, "wood_dark")
    return p.to_image(glossy=("gold",))


@prop
def slime():
    """Sleeping slime blob (flat bottom, closed eyes, shine)."""
    p = Part()
    p.ellipse(32, 42, 24, 18, "slime", clip=Y <= 56, dome=0.9)
    p.ellipse(22, 33, 5, 2.6, "slime_hi", rot=-0.5, flat=0.5)
    p.ellipse(42, 49, 2.2, 1.4, "slime_hi", flat=0.5)
    for cx in (25, 39):
        p.capsule([(cx - 3, 42), (cx, 43.6), (cx + 3, 42)], [0.75, 0.75, 0.75], "ink", flat=1.0)
    p.capsule([(30.5, 47.5), (32, 48.3), (33.5, 47.5)], [0.6, 0.6, 0.6], "ink", flat=1.0)
    return p.to_image(glossy=("slime",), soft=())


def _cage(bar, top):
    p = Part()
    p.ellipse(32, 10, 3.2, 3.2, bar)
    p.ellipse(32, 10, 1.5, 1.5, "ink", flat=1.0)
    for x in (14, 21, 28, 36, 43, 50):
        p.capsule([(x, 22), (x, 54)], [1.25, 1.25], bar)
    p.ellipse(32, 22, 20, 9, top, clip=Y <= 22, dome=0.6)
    p.poly(box(11, 21, 53, 24.5), bar, round_=0.3)
    p.poly(box(10, 53, 54, 57.5), bar, round_=0.3)
    return p


@prop
def cage():
    """Iron cage hanging over the lava (the sage's prison)."""
    return _cage("iron", "iron_dark").to_image(glossy=("iron",))


@prop
def sled():
    """Sled with a load of glowing mushrooms."""
    p = Part()
    for x, h in ((22, 10), (33, 13), (43, 9)):
        p.capsule([(x, 44), (x, 44 - h + 3)], [2.2, 2.0], "shroom_stem")
        p.ellipse(x, 44 - h, 7, 5, "shroom_cap", clip=Y <= 44 - h + 1, dome=0.8)
        p.ellipse(x - 2, 44 - h - 2.5, 1.4, 1.0, "glow_teal", flat=1.0)
        p.ellipse(x + 2.5, 44 - h - 1, 1.0, 0.8, "glow_teal", flat=1.0)
    p.poly(box(10, 44, 54, 50), "wood", round_=0.3)
    p.capsule([(8, 46), (12, 56), (52, 56), (57, 52)], [1.5, 1.6, 1.6, 1.4], "iron")
    for x in (16, 30, 46):
        p.capsule([(x, 50), (x, 55)], [1.1, 1.1], "wood_dark")
    return p.to_image(glossy=("iron",))


@prop
def slime_awake():
    """Slime with open eyes (hanging, soldiers)."""
    p = Part()
    p.ellipse(32, 42, 24, 18, "slime", clip=Y <= 56, dome=0.9)
    p.ellipse(22, 33, 5, 2.6, "slime_hi", rot=-0.5, flat=0.5)
    for cx in (25, 39):
        p.ellipse(cx, 42, 2.4, 3.2, "ink", flat=1.0)
        p.ellipse(cx - 0.8, 41, 0.9, 1.1, "slime_hi", flat=1.0)
    p.capsule([(29, 48), (32, 50), (35, 48)], [0.7, 0.7, 0.7], "ink", flat=1.0)
    return p.to_image(glossy=("slime",), soft=())


@prop
def slime_ko():
    """Knocked-out slime: flattened, X eyes."""
    p = Part()
    p.ellipse(32, 46, 26, 13, "slime", clip=Y <= 56, dome=0.9)
    p.ellipse(21, 40, 5, 2.2, "slime_hi", rot=-0.3, flat=0.5)
    for cx in (25, 39):
        p.capsule([(cx - 2.2, 44), (cx + 2.2, 48)], [0.7, 0.7], "ink", flat=1.0)
        p.capsule([(cx + 2.2, 44), (cx - 2.2, 48)], [0.7, 0.7], "ink", flat=1.0)
    return p.to_image(glossy=("slime",), soft=())


@prop
def cage_wood():
    """Goblin cage of lashed branches."""
    return _cage("wood", "wood_dark").to_image()


@prop
def chest_gold():
    """Dragon hoard chest: dark wood, gold, coins spilling."""
    p = Part()
    body = rect_mask(10, 31, 54, 56)
    lid = ellipse_mask(32, 31, 22, 13) & (Y <= 31)
    shape = body | lid
    p.poly(box(10, 31, 54, 56), "wood_dark", round_=0.35)
    p.ellipse(32, 31, 22, 13, "ruby", clip=lid, dome=0.6)
    for x0 in (15, 44):
        p.poly(box(x0, 0, x0 + 5, 64), "gold", clip=shape, round_=0.6)
    p.poly(box(9, 29, 55, 33.5), "gold", round_=0.3)
    p.poly(box(27.5, 30, 36.5, 40), "gold", round_=0.4)
    p.stamp(rect_mask(31, 33.5, 33, 37.5), "ink")
    for x, y in ((14, 56), (20, 57), (48, 56), (52, 57.5)):
        p.ellipse(x, y, 2.6, 1.6, "gold")
    return p.to_image(glossy=("gold", "ruby"))


@prop
def boulder():
    """Round boulder."""
    p = Part()
    p.ellipse(32, 38, 19, 18, "stone", dome=1.0)
    for x, y, r in ((24, 32, 2.2), (38, 44, 2.6), (40, 30, 1.6), (27, 47, 1.4)):
        p.ellipse(x, y, r, r * 0.7, "stone_dark", flat=0.5)
    return p.to_image()


@prop
def spiked_ball():
    """Goblin spiked ball."""
    import math
    p = Part()
    for k in range(10):
        a = k * math.pi / 5
        tip = (32 + 22 * math.cos(a), 38 + 22 * math.sin(a))
        base = (32 + 13 * math.cos(a), 38 + 13 * math.sin(a))
        p.capsule([base, tip], [2.4, 0.4], "iron")
    p.ellipse(32, 38, 15, 15, "iron_dark", dome=1.0)
    return p.to_image(glossy=("iron", "iron_dark"))


@prop
def iron_ball():
    """Orc wrecking ball with a chain ring on top."""
    p = Part()
    p.ellipse(32, 14, 3.6, 3.6, "iron")
    p.ellipse(32, 14, 1.7, 1.7, "ink", flat=1.0)
    p.ellipse(32, 38, 19, 19, "iron_dark", dome=1.0)
    p.capsule([(14, 38), (50, 38)], [1.2, 1.2], "iron", clip=ellipse_mask(32, 38, 19, 19))
    for x, y in ((24, 30), (40, 30), (24, 46), (40, 46)):
        p.ellipse(x, y, 1.6, 1.6, "iron")
    return p.to_image(glossy=("iron", "iron_dark"))


@prop
def stone_block():
    """Square-cut catapult stone (slides, does not roll)."""
    p = Part()
    p.poly([(12, 22), (50, 20), (54, 56), (10, 56)], "stone", round_=0.45)
    p.capsule([(18, 30), (26, 34)], [0.6, 0.6], "stone_dark", flat=0.7)
    p.capsule([(38, 44), (46, 42), (48, 48)], [0.6, 0.6, 0.6], "stone_dark", flat=0.7)
    return p.to_image()


@prop
def crystal_shard():
    """Shard of the Orb of Balance."""
    p = Part()
    p.poly([(32, 8), (46, 26), (40, 56), (24, 56), (18, 28)], "crystal", round_=0.7)
    p.poly([(32, 10), (38, 26), (32, 52), (26, 26)], "crystal_hi", flat=0.5)
    return p.to_image(glossy=("crystal", "crystal_hi"))


@prop
def lava_rock():
    """Cooling lava rock with glowing cracks."""
    p = Part()
    p.poly([(14, 26), (34, 16), (52, 28), (54, 56), (10, 56)], "basalt", round_=0.5)
    p.capsule([(20, 34), (28, 40), (26, 50)], [0.8, 0.8, 0.7], "flame", flat=1.0)
    p.capsule([(40, 26), (44, 38), (50, 44)], [0.8, 0.8, 0.7], "flame", flat=1.0)
    return p.to_image()


@prop
def shield_sled():
    """A big round shield used as a sled, a wounded friend lying on it."""
    p = Part()
    p.ellipse(32, 52, 24, 5, "wood", dome=0.5)
    p.ellipse(32, 52, 20, 3, "gold", flat=0.4)
    p.capsule([(16, 46), (44, 46)], [3.4, 3.6], "cloth_blue")
    p.ellipse(48, 44, 4.4, 4.2, "fur_tan")
    p.ellipse(50, 39.8, 1.6, 2.4, "fur_tan")
    p.capsule([(28, 43), (36, 43)], [1.2, 1.2], "cloth_white", flat=0.6)
    return p.to_image(glossy=("gold",))


@prop
def goo_ball():
    """Glossy green slime/poison goo blob with drips (no face) for thrown-goo moves."""
    p = Part()
    # Smooth hanging drips drawn first so the main goo orb merges over them seamlessly
    p.capsule([(23, 35), (22, 47.5)], [2.8, 2.3], "slime")
    p.capsule([(31.5, 38), (31.5, 51.5)], [3.2, 2.5], "slime")
    p.capsule([(40, 35), (41, 44.5)], [2.4, 1.9], "slime")
    # Main plump glossy goo orb (drawn over the drip roots for one continuous silhouette)
    p.ellipse(31, 31, 17, 15.5, "slime", dome=0.95)
    # Two tiny flying droplets trailing behind
    p.ellipse(51, 24, 2.8, 2.5, "slime", dome=0.9)
    p.ellipse(53, 35, 2.0, 1.9, "slime", dome=0.9)
    # Glossy highlights (no face!)
    p.ellipse(24, 23.5, 5.4, 2.6, "slime_hi", rot=-0.45, flat=0.55)
    p.ellipse(19.5, 29.5, 1.8, 1.3, "slime_hi", flat=0.55)
    p.ellipse(31.2, 51.2, 1.1, 1.2, "slime_hi", flat=0.55)
    return p.to_image(glossy=("slime",), soft=())


@prop
def cart():
    """Wooden goblin push-cart with spoked wheels (bottom sits on the 57/64 line)."""
    p = Part()
    # Stone cargo peeking above the cart rim
    p.ellipse(25, 24, 7.5, 6.0, "stone", dome=0.9)
    p.ellipse(38, 25, 6.5, 5.5, "stone_dark", dome=0.9)
    p.ellipse(32, 22, 5.5, 4.5, "stone", dome=0.9)
    # Push handles sticking out on the left
    p.capsule([(6, 21), (15, 29)], [1.6, 1.6], "wood_dark")
    # Sloped wooden cart body
    p.poly([(13, 25), (52, 25), (48, 44), (17, 44)], "wood", round_=0.35)
    p.poly(box(12, 24, 53, 27.2), "wood_pale", round_=0.25)
    p.stamp(rect_mask(15, 33, 50, 35.2), "wood_dark")
    for x in (23, 33, 43):
        p.stamp(rect_mask(x, 27, x + 2.2, 43.5), "wood_dark")
    # Iron corner bands
    p.poly(box(15, 42, 49, 45.2), "iron", round_=0.2)
    # Two spoked wheels (bottom at y = 57)
    for cx in (22, 43):
        p.ellipse(cx, 48.5, 8.5, 8.5, "iron_dark", dome=0.6)
        p.ellipse(cx, 48.5, 6.0, 6.0, "wood_dark", dome=0.4)
        p.capsule([(cx - 5.5, 48.5), (cx + 5.5, 48.5)], [1.0, 1.0], "wood_pale")
        p.capsule([(cx, 43.0), (cx, 54.0)], [1.0, 1.0], "wood_pale")
        p.ellipse(cx, 48.5, 2.2, 2.2, "iron")
    return p.to_image(glossy=("iron",))


@prop
def veg_cart():
    """Wooden farm cart piled with cabbages, carrots, and pumpkins (same size/ground line as cart)."""
    p = Part()
    # Vegetable heap peeking above the wooden cart rim (y=12..28)
    # Lush cabbages on the left & back-center
    p.ellipse(22, 22, 7.5, 6.5, "leaf", dome=0.9)
    p.ellipse(21, 20, 4.0, 3.2, "slime_hi", flat=0.5)
    p.ellipse(33, 18.5, 6.5, 5.5, "leaf_dark", dome=0.85)
    p.ellipse(34, 17, 4.5, 3.8, "leaf", dome=0.85)
    # Plump ribbed pumpkin on the right
    p.ellipse(43, 21.5, 7.2, 6.2, "pumpkin", dome=0.95)
    p.capsule([(40, 16.5), (40, 26)], [0.8, 0.8], "pumpkin_dark", flat=0.5)
    p.capsule([(46, 16.5), (46, 26)], [0.8, 0.8], "pumpkin_dark", flat=0.5)
    p.capsule([(43, 13.5), (44.5, 16.5)], [1.3, 1.1], "leaf_dark")
    # Bright orange carrots tucked in the middle
    p.capsule([(26, 15.5), (36, 24.5)], [2.8, 1.9], "carrot")
    p.capsule([(24, 13), (27.5, 16.5)], [1.5, 1.1], "leaf")
    p.capsule([(28, 12.5), (29.5, 16)], [1.3, 1.0], "leaf_dark")
    # Push handles sticking out on the left
    p.capsule([(6, 21), (15, 29)], [1.6, 1.6], "wood_dark")
    # Sloped wooden farm cart body
    p.poly([(13, 25), (52, 25), (48, 44), (17, 44)], "wood", round_=0.35)
    p.poly(box(12, 24, 53, 27.2), "wood_pale", round_=0.25)
    p.stamp(rect_mask(15, 33, 50, 35.2), "wood_dark")
    for x in (23, 33, 43):
        p.stamp(rect_mask(x, 27, x + 2.2, 43.5), "wood_dark")
    # Iron corner bands
    p.poly(box(15, 42, 49, 45.2), "iron", round_=0.2)
    # Two big spoked wooden wheels (bottom at y = 57, matching cart)
    for cx in (22, 43):
        p.ellipse(cx, 48.5, 8.5, 8.5, "wood_dark", dome=0.6)
        p.ellipse(cx, 48.5, 6.2, 6.2, "wood", dome=0.4)
        p.capsule([(cx - 5.8, 48.5), (cx + 5.8, 48.5)], [1.0, 1.0], "wood_pale")
        p.capsule([(cx, 42.8), (cx, 54.2)], [1.0, 1.0], "wood_pale")
        p.ellipse(cx, 48.5, 2.2, 2.2, "iron")
    return p.to_image(glossy=("iron",))


@prop
def veg_crate():
    """Slatted wooden crate overflowing with cabbage, carrots and red veggies."""
    p = Part()
    # Veggies peeking cleanly above the crate rim (y=16..31)
    p.ellipse(21, 25, 8.5, 7.5, "leaf", dome=0.9)
    p.ellipse(20, 23, 4.5, 3.8, "slime_hi", flat=0.5)
    p.ellipse(43, 26, 7.5, 6.8, "leaf_dark", dome=0.85)
    p.ellipse(44, 24, 5.2, 4.8, "leaf", dome=0.85)
    p.capsule([(26, 19), (36, 27)], [3.0, 2.2], "carrot")
    p.capsule([(31, 16), (34, 21)], [1.6, 1.2], "leaf")
    p.ellipse(35, 26, 5.6, 5.2, "tomato", dome=0.9)
    p.ellipse(33, 24, 1.8, 1.3, "egg_hi", flat=0.5)
    # Wooden crate body (y=28..56)
    p.poly(box(10, 28, 54, 56), "wood", round_=0.25)
    for y0 in (34, 42, 50):
        p.stamp(rect_mask(12, y0, 52, y0 + 1.8), "wood_dark")
    p.poly(box(9, 27, 55, 31), "wood_pale", round_=0.2)
    p.poly(box(9, 53, 55, 57), "wood_pale", round_=0.2)
    for x0 in (9, 50):
        p.poly(box(x0, 27, x0 + 5, 57), "wood_pale", round_=0.2)
    return p.to_image(glossy=("tomato",))


@prop
def shop_sign():
    """Hanging wooden guild/shop sign with twin top iron rings and painted emblem."""
    p = Part()
    # Twin iron hanging rings at top corners
    for cx in (18, 46):
        p.ellipse(cx, 13, 3.6, 3.8, "iron")
        p.ellipse(cx, 13, 1.6, 1.8, "ink", flat=1.0)
        p.capsule([(cx, 16), (cx, 22)], [1.3, 1.3], "iron_dark")
    # Hanging signboard frame + plank face
    p.poly(box(8, 20, 56, 53), "iron_dark", round_=0.25)
    p.poly(box(11, 23, 53, 50), "wood_pale", round_=0.3)
    for y0 in (31, 41):
        p.stamp(rect_mask(12, y0, 52, y0 + 1.2), "wood")
    # Bold central guild shield emblem so it reads unmistakably as a sign
    p.poly([(32, 26), (41, 30), (39, 41), (32, 47), (25, 41), (23, 30)], "cloth_blue", round_=0.4)
    p.poly([(32, 28.5), (38, 31.5), (36.8, 39.5), (32, 44), (27.2, 39.5), (26, 31.5)], "gold", flat=0.35)
    return p.to_image(glossy=("iron", "gold"))


@prop
def dragon_egg():
    """Large crimson dragon egg with glossy highlights and golden-dark scale bands."""
    p = Part()
    egg = (
        (ellipse_mask(32, 39, 17.5, 18) & (Y >= 34))
        | (ellipse_mask(32, 34, 16.5, 22) & (Y < 38))
    )
    p.ellipse(32, 39, 17.5, 18, "egg_red", dome=1.0)
    p.ellipse(32, 34, 16.5, 22, "egg_red", clip=Y < 39, dome=0.95)
    # Dark crimson dragon scale speckles / chevrons
    for ex, ey, rx, ry in (
        (24, 34, 3.6, 2.4), (39, 32, 3.8, 2.5), (32, 41, 4.2, 2.8),
        (22, 45, 3.4, 2.3), (41, 45, 3.5, 2.4), (31, 24, 3.2, 2.0),
    ):
        p.ellipse(ex, ey, rx, ry, "egg_dark", clip=egg, flat=0.35)
    # Subtle golden ember flecks
    for ex, ey in ((28, 36), (37, 39), (32, 49)):
        p.ellipse(ex, ey, 1.5, 1.1, "gold", clip=egg, flat=0.4)
    # Crisp glossy highlight
    p.ellipse(25, 25, 4.2, 2.2, "egg_hi", rot=-0.55, flat=0.5)
    return p.to_image(glossy=("egg_red", "gold"))


@prop
def sack():
    """Plump tied burlap supply sack."""
    p = Part()
    # Ruffled open neck above rope tie
    p.poly([(22, 12), (28, 17), (32, 11), (36, 17), (42, 13), (38, 23), (26, 23)], "sack_tan", round_=0.5)
    # Bulging sack belly sitting at y=56
    p.ellipse(32, 41, 18.5, 16, "sack_tan", clip=Y <= 56.5, dome=0.95)
    p.ellipse(32, 32, 13, 10, "sack_tan", dome=0.8)
    # Subtle fold lines
    p.capsule([(21, 35), (24, 48)], [0.8, 0.7], "wood_pale", flat=0.5)
    p.capsule([(43, 35), (40, 48)], [0.8, 0.7], "wood_pale", flat=0.5)
    # Rope tie around neck
    p.capsule([(23.5, 22.5), (32, 24.0), (40.5, 22.5)], [2.1, 2.2, 2.1], "wood_dark")
    p.capsule([(37, 23), (43, 28)], [1.2, 1.0], "wood_dark")
    return p.to_image()


@prop
def water_bucket():
    """Wooden stave water bucket with arched iron handle and blue water inside."""
    p = Part()
    # Arched iron bail handle at top
    p.capsule([(15, 27), (18, 15), (32, 10), (46, 15), (49, 27)], [1.4, 1.4, 1.5, 1.4, 1.4], "iron")
    # Tapered wooden bucket body (y=24..56)
    p.poly([(13, 24), (51, 24), (45, 56), (19, 56)], "wood", round_=0.45)
    for x in (23, 32, 41):
        p.capsule([(x, 27), (32 + (x - 32) * 0.72, 55)], [0.7, 0.7], "wood_dark", flat=0.6)
    # Iron hoops
    p.poly([(14.2, 31), (49.8, 31), (49.1, 34.8), (14.9, 34.8)], "iron", round_=0.4)
    p.poly([(17.0, 46), (47.0, 46), (46.2, 49.8), (17.8, 49.8)], "iron", round_=0.4)
    # Top rim & bright sparkling blue water surface
    p.ellipse(32, 24.5, 19, 5.0, "wood_pale", dome=0.3)
    p.ellipse(32, 24.5, 15.6, 3.4, "water", flat=0.35)
    p.ellipse(27, 23.8, 5.2, 1.2, "water_hi", flat=0.6)
    return p.to_image(glossy=("iron", "water"))


@prop
def barrel():
    """Upright oak supply barrel: bulging staves, two iron hoops, round lid (fort lift, quest day 4)."""
    p = Part()
    top, bot = 17.0, 56.0

    def half(y):   # half-width: bulges in the middle like a real barrel
        t = (y - top) / (bot - top)
        return 14.5 + 4.5 * math.sin(math.pi * t)

    ys = [top + i * (bot - top) / 12 for i in range(13)]
    p.poly([(32 - half(y), y) for y in ys] + [(32 + half(y), y) for y in reversed(ys)], "wood", round_=0.4)
    for k in (-0.62, -0.22, 0.22, 0.62):   # stave joints follow the bulge
        p.capsule([(32 + k * half(y), y) for y in ys[1:-1:2]], [0.7] * len(ys[1:-1:2]), "wood_dark", flat=0.6)
    for y0 in (22.5, 49.5):                # iron hoops
        w0, w1 = half(y0 - 1.8), half(y0 + 1.8)
        p.poly([(32 - w0 - 0.6, y0 - 1.8), (32 + w0 + 0.6, y0 - 1.8), (32 + w1 + 0.6, y0 + 1.8), (32 - w1 - 0.6, y0 + 1.8)],
               "iron", round_=0.3)
    p.ellipse(32, top + 0.5, half(top) + 0.4, 3.6, "wood_pale", dome=0.3)   # lid
    p.ellipse(32, top + 0.5, half(top) - 2.6, 2.2, "wood", flat=0.4)
    return p.to_image(glossy=("iron",))


@prop
def bell():
    """Big gleaming bronze guild/town bell with top ring and clapper."""
    p = Part()
    # Top hanging loop
    p.ellipse(32, 11, 4.0, 4.0, "bronze")
    p.ellipse(32, 11, 1.8, 1.8, "ink", flat=1.0)
    # Clapper peeking below bell skirt
    p.ellipse(32, 53.5, 4.2, 3.8, "iron_dark", dome=0.9)
    # Bell crown + flared skirt
    p.ellipse(32, 23, 12.5, 9.5, "bronze", dome=0.85)
    p.poly([(19.5, 22), (44.5, 22), (51.5, 48), (12.5, 48)], "bronze", round_=0.7)
    p.ellipse(32, 48, 20.5, 5.2, "gold", dome=0.5)
    p.ellipse(32, 49.2, 15.5, 3.2, "wood_dark", flat=0.6)
    p.poly([(16.5, 41), (47.5, 41), (48.5, 44), (15.5, 44)], "gold", flat=0.3)
    return p.to_image(glossy=("bronze", "gold"))


@prop
def lantern():
    """Hanging iron guild lantern with bright glowing amber flame core."""
    p = Part()
    # Top hanging ring
    p.ellipse(32, 10, 3.6, 3.6, "iron")
    p.ellipse(32, 10, 1.6, 1.6, "ink", flat=1.0)
    # Glowing glass chamber
    p.poly([(20, 23), (44, 23), (41, 49), (23, 49)], "flame", flat=0.45)
    p.ellipse(32, 36, 7.2, 9.5, "gold", flat=0.55)
    p.ellipse(32, 35, 3.6, 5.2, "slime_hi", flat=0.7)
    # Iron cage bars & peaked roof & heavy base
    for x0, x1 in ((20, 23), (32, 32), (44, 41)):
        p.capsule([(x0, 23), (x1, 49)], [1.3, 1.3], "iron_dark")
    p.poly([(32, 13), (47, 23), (17, 23)], "iron_dark", round_=0.45)
    p.poly(box(15, 21.5, 49, 25), "iron", round_=0.3)
    p.poly(box(19, 48, 45, 53), "iron_dark", round_=0.35)
    p.poly(box(16, 52, 48, 56.5), "iron", round_=0.3)
    return p.to_image(glossy=("iron", "gold"))


@prop
def anvil():
    """Heavy dark-iron blacksmith anvil with pointed horn on left and broad base."""
    p = Part()
    # Pointed left horn + flat top working face
    p.poly([(6, 26), (22, 22), (56, 22), (56, 31), (48, 35), (20, 35)], "iron", round_=0.35)
    p.poly(box(20, 21, 56, 25), "iron", bias=1, round_=0.2)
    # Narrowed waist & wide flared feet sitting on y=56
    p.poly([(22, 34), (47, 34), (45, 46), (24, 46)], "iron_dark", round_=0.45)
    p.poly([(14, 46), (54, 46), (56, 56.5), (12, 56.5)], "iron_dark", round_=0.35)
    p.poly(box(15, 45.5, 53, 48.5), "iron", round_=0.25)
    return p.to_image(glossy=("iron", "iron_dark"))


@prop
def hay_bale():
    """Golden rectangular hay bale bound with two dark twine straps."""
    p = Part()
    p.poly(box(9, 25, 55, 56), "hay", round_=0.3)
    # Straw texture tufts along edges and face
    for y0 in (29, 36, 43, 50):
        p.capsule([(11, y0), (24, y0 + 0.8)], [0.8, 0.7], "hay_dark", flat=0.5)
        p.capsule([(34, y0 + 1.0), (52, y0)], [0.8, 0.7], "hay_dark", flat=0.5)
    for y0 in (28, 35, 42, 49):
        p.capsule([(7.5, y0), (11, y0 + 1)], [1.1, 0.9], "hay")
        p.capsule([(53, y0 + 1), (56.5, y0)], [0.9, 1.1], "hay")
    # Twin binding ropes
    for x0 in (20, 42):
        p.poly(box(x0, 24.5, x0 + 3.2, 56.5), "wood_dark", round_=0.3)
    return p.to_image()


@prop
def mine_cart():
    """Iron-banded mine cart brimming with ore/crystals on chunky rail wheels."""
    p = Part()
    # Ore & glowing crystal mound peeking above rim
    p.ellipse(24, 24, 8.0, 6.5, "stone_dark", dome=0.9)
    p.ellipse(39, 24, 7.5, 6.2, "stone", dome=0.9)
    p.poly([(31, 14), (37, 22), (33, 28), (27, 22)], "crystal", round_=0.5)
    # Trapezoidal iron mine cart tub
    p.poly([(10, 24), (54, 24), (48, 46), (16, 46)], "iron_dark", round_=0.35)
    p.poly(box(8, 22.5, 56, 26.5), "iron", round_=0.25)
    for x0 in (21, 31, 41):
        p.poly(box(x0, 26.5, x0 + 2.6, 45.5), "iron", round_=0.2)
    p.poly(box(15, 43.5, 49, 47.2), "iron", round_=0.25)
    # Chunky rail wheels (bottom at y=57)
    for cx in (22, 42):
        p.ellipse(cx, 50.5, 6.5, 6.5, "iron", dome=0.6)
        p.ellipse(cx, 50.5, 3.0, 3.0, "iron_dark", dome=0.5)
        p.ellipse(cx, 50.5, 1.4, 1.4, "gold")
    return p.to_image(glossy=("iron", "crystal"))


@prop
def wooden_beam():
    """Heavy horizontal construction timber beam with iron end brackets."""
    p = Part()
    # Solid timber beam centred vertically (y=26..44) with slight 3D top bevel
    p.poly(box(6, 26, 58, 44), "wood", round_=0.3)
    p.poly(box(6, 24.5, 58, 29), "wood_pale", round_=0.2)
    # Wood grain lines
    p.capsule([(16, 33), (46, 33)], [0.7, 0.7], "wood_dark", flat=0.6)
    p.capsule([(20, 39), (42, 39)], [0.7, 0.7], "wood_dark", flat=0.6)
    # Iron end-straps with bolts
    for x0 in (10, 50):
        p.poly(box(x0, 24.5, x0 + 4.2, 44.5), "iron", round_=0.25)
        for by in (29.5, 39.5):
            p.ellipse(x0 + 2.1, by, 1.1, 1.1, "iron_dark")
    # Visible cut end-grain on right face
    p.poly(box(55.5, 26, 58.5, 44), "wood_dark", round_=0.2)
    return p.to_image(glossy=("iron",))


@prop
def trunk():
    """Sturdy adventurer travel trunk with leather straps and brass corners."""
    p = Part()
    # Top carry handle
    p.capsule([(25, 22), (27, 17.5), (37, 17.5), (39, 22)], [1.4, 1.4, 1.4, 1.4], "leather_dark")
    # Main trunk body (y=22..56)
    p.poly(box(10, 22, 54, 56), "leather", round_=0.3)
    p.poly(box(10, 22, 54, 33), "wood", round_=0.25)
    p.stamp(rect_mask(10, 32, 54, 34.5), "leather_dark")
    # Twin vertical buckled leather straps
    for x0 in (18, 41):
        p.poly(box(x0, 21.5, x0 + 5, 56.5), "leather_dark", round_=0.25)
        p.poly(box(x0 + 0.5, 31, x0 + 4.5, 36.5), "gold", round_=0.3)
    # Brass corner guards & centre clasp
    for cx, cy in ((10, 22), (49, 22), (10, 51), (49, 51)):
        p.poly(box(cx, cy, cx + 5, cy + 5), "gold", round_=0.2)
    p.poly(box(29, 30.5, 35, 37), "gold", round_=0.3)
    p.stamp(rect_mask(31.2, 33, 32.8, 35.5), "ink")
    return p.to_image(glossy=("gold",))


@prop
def fruit_crate():
    """Slatted wooden crate overflowing with apples, oranges, mangoes, berries and leaves."""
    p = Part()
    # Leaves tucked behind fruit mound
    p.ellipse(22, 19.5, 6.2, 4.5, "leaf_dark", dome=0.8)
    p.ellipse(42, 20.5, 6.0, 4.2, "leaf", dome=0.8)
    # Bright forest fruits peeking cleanly above crate rim (y=15..30)
    p.ellipse(21, 24.5, 6.2, 5.8, "tomato", dome=0.95)
    p.ellipse(19, 22, 1.8, 1.3, "egg_hi", flat=0.5)
    p.ellipse(32, 20.5, 6.0, 5.4, "gold", dome=0.95)
    p.ellipse(30, 18.2, 1.8, 1.2, "water_hi", flat=0.5)
    p.ellipse(43, 24.5, 6.0, 5.6, "pumpkin", dome=0.95)
    p.ellipse(41, 22.2, 1.7, 1.2, "egg_hi", flat=0.5)
    for bx, by in ((26.5, 26), (30.5, 27), (37, 26)):
        p.ellipse(bx, by, 3.2, 3.0, "berry", dome=0.9)
    p.capsule([(31, 14.5), (34, 17.5)], [1.1, 0.9], "leaf_dark")
    # Slatted wooden crate body (y=28..57, matching veg_crate)
    p.poly(box(10, 28, 54, 56), "wood", round_=0.25)
    for y0 in (34, 42, 50):
        p.stamp(rect_mask(12, y0, 52, y0 + 1.8), "wood_dark")
    p.poly(box(9, 27, 55, 31), "wood_pale", round_=0.2)
    p.poly(box(9, 53, 55, 57), "wood_pale", round_=0.2)
    for x0 in (9, 50):
        p.poly(box(x0, 27, x0 + 5, 57), "wood_pale", round_=0.2)
    return p.to_image(glossy=("tomato", "gold"))


@prop
def sandbag():
    """Squat, heavy tied burlap sandbag counterweight sitting solidly at y=56."""
    p = Part()
    # Tied ruffled cloth neck at top (y=13..23)
    p.poly([(24, 14), (29, 18), (32, 13), (35, 18), (40, 14), (37, 23), (27, 23)], "sand", round_=0.45)
    # Wide squat sand-filled body (y=24..56.5)
    belly = ellipse_mask(32, 41, 21, 16) & (Y <= 56.5)
    p.ellipse(32, 41, 21, 16, "sand", clip=Y <= 56.5, dome=0.95)
    p.ellipse(32, 31, 13.5, 9.5, "sand", dome=0.8)
    # Weighty dark fold near bottom + stitched canvas band & creases
    p.ellipse(32, 52.5, 17, 4.2, "sand_dark", clip=belly, flat=0.55)
    p.capsule([(17, 39), (47, 39)], [1.1, 1.1], "sand_dark", clip=belly, flat=0.5)
    for sx in (21, 28, 36, 43):
        p.capsule([(sx, 37.5), (sx, 40.5)], [0.7, 0.7], "wood_dark", clip=belly, flat=0.7)
    # Heavy dark rope tie around neck
    p.capsule([(25, 22.5), (32, 24.0), (39, 22.5)], [2.0, 2.1, 2.0], "wood_dark")
    p.capsule([(36, 23), (42, 28)], [1.1, 0.9], "wood_dark")
    return p.to_image()


@prop
def slime_swing():
    """Small happy slime sitting on a wooden rope-swing seat."""
    p = Part()
    # Top hanging knot/loop at (32, 10) + twin swing ropes down to plank ends
    p.ellipse(32, 10, 3.4, 3.4, "wood")
    p.ellipse(32, 10, 1.5, 1.5, "ink", flat=1.0)
    p.capsule([(31, 13), (16.5, 51)], [1.3, 1.3], "wood_pale")
    p.capsule([(33, 13), (47.5, 51)], [1.3, 1.3], "wood_pale")
    # Cute small smiling green slime seated on the plank (y=29..52)
    p.ellipse(32, 41, 13.5, 11.5, "slime", clip=Y <= 51.5, dome=0.95)
    p.ellipse(26, 35, 3.4, 1.8, "slime_hi", rot=-0.45, flat=0.55)
    for cx in (27.5, 36.5):
        p.ellipse(cx, 41.5, 1.8, 2.4, "ink", flat=1.0)
        p.ellipse(cx - 0.5, 40.5, 0.7, 0.9, "slime_hi", flat=1.0)
    p.capsule([(29.5, 46), (32, 47.4), (34.5, 46)], [0.65, 0.65, 0.65], "ink", flat=1.0)
    # Wooden swing plank seat (y=50.5..56.5) with rope knots
    p.poly(box(12, 51, 52, 56.5), "wood", round_=0.25)
    p.poly(box(12, 50.5, 52, 52.8), "wood_pale", round_=0.2)
    for rx in (16.5, 47.5):
        p.poly(box(rx - 1.8, 49.5, rx + 1.8, 56.8), "wood_dark", round_=0.3)
    return p.to_image(glossy=("slime",), soft=())


@prop
def lift_cage():
    """Orc fortress iron freight-elevator cage with flat girder roof, chain ring and floor deck."""
    p = Part()
    # Top central chain ring & shackle bracket
    p.ellipse(32, 10, 3.6, 3.6, "iron")
    p.ellipse(32, 10, 1.6, 1.6, "ink", flat=1.0)
    p.poly(box(28.5, 13, 35.5, 18), "iron_dark", round_=0.25)
    # Diagonal rear safety cross-brace inside cage (visible open interior)
    p.capsule([(13, 22), (51, 51)], [1.1, 1.1], "iron_dark")
    p.capsule([(51, 22), (13, 51)], [1.1, 1.1], "iron_dark")
    # Vertical structural iron corner posts + slender center bar
    for x0 in (10, 50):
        p.poly(box(x0, 18, x0 + 4, 56), "iron", round_=0.2)
    p.poly(box(30.8, 21, 33.2, 52), "iron_dark", round_=0.15)
    # Flat riveted top girder beam
    p.poly(box(8, 17, 56, 22), "iron_dark", round_=0.25)
    p.poly(box(8, 17, 56, 19.5), "iron", round_=0.2)
    for rx in (13, 23, 32, 41, 51):
        p.ellipse(rx, 19.5, 1.2, 1.2, "gold")
    # Heavy iron elevator platform floor deck (bottom at y=57)
    p.poly(box(8, 51, 56, 57), "iron_dark", round_=0.25)
    p.poly(box(8, 50.5, 56, 53.5), "iron", round_=0.2)
    return p.to_image(glossy=("iron",))


@prop
def fort_gate():
    """Barred iron fortress prison gate with two top chain rings and central lock plate."""
    p = Part()
    # Twin chain rings on top left & right (x=18, 46)
    for cx in (18, 46):
        p.ellipse(cx, 11, 3.6, 3.6, "iron")
        p.ellipse(cx, 11, 1.6, 1.6, "ink", flat=1.0)
        p.poly(box(cx - 1.6, 14, cx + 1.6, 20), "iron_dark", round_=0.2)
    # Vertical prison bars
    for bx in (11, 19, 27, 37, 45, 53):
        p.poly(box(bx - 1.6, 20, bx + 1.6, 54), "iron_dark", round_=0.2)
        p.poly(box(bx - 1.2, 20, bx + 0.6, 54), "iron", round_=0.15)
    # Top, middle and bottom riveted horizontal iron bars
    for y0, y1 in ((18.5, 23.5), (35.5, 40), (52, 57)):
        p.poly(box(8, y0, 56, y1), "iron", round_=0.25)
        for rx in (12, 22, 42, 52):
            p.ellipse(rx, (y0 + y1) / 2, 1.1, 1.1, "iron_dark")
    # Heavy central lock plate
    p.poly(box(27, 33, 37, 43), "iron_dark", round_=0.3)
    p.poly(box(29, 34.5, 35, 37.5), "gold", round_=0.2)
    p.stamp(rect_mask(31, 37, 33, 41), "ink")
    return p.to_image(glossy=("iron", "gold"))


@prop
def egg_basket():
    """Woven wicker basket cradling a red dragon egg, with arched hanging handle."""
    p = Part()
    # Arched rope/wicker carry handle rising to top hanging knot
    p.capsule([(13.5, 33), (17.5, 17.5), (32, 11), (46.5, 17.5), (50.5, 33)],
              [1.5, 1.5, 1.6, 1.5, 1.5], "wood_dark")
    p.ellipse(32, 10.5, 3.2, 3.2, "wood_pale")
    p.ellipse(32, 10.5, 1.3, 1.3, "ink", flat=1.0)
    # Red dragon egg nested snugly inside the basket (y=15..36)
    egg = ellipse_mask(32, 28, 12.2, 14) & (Y <= 36)
    p.ellipse(32, 28, 12.2, 14, "egg_red", clip=Y <= 36, dome=0.95)
    for ex, ey, rx, ry in ((26, 25, 2.8, 1.9), (37.5, 24, 2.8, 2.0), (32, 30, 3.2, 2.0)):
        p.ellipse(ex, ey, rx, ry, "egg_dark", clip=egg, flat=0.35)
    p.ellipse(36, 28.5, 1.3, 1.0, "gold", clip=egg, flat=0.4)
    p.ellipse(27, 20, 3.2, 1.7, "egg_hi", rot=-0.5, flat=0.5)
    # Woven wicker basket bowl (y=32..56.5)
    basket = poly_mask([(11, 32), (53, 32), (46, 56.5), (18, 56.5)])
    p.poly([(11, 32), (53, 32), (46, 56.5), (18, 56.5)], "wood", round_=0.45)
    for wy in (39, 46, 52):
        p.stamp(rect_mask(12, wy, 52, wy + 1.6) & basket, "wood_dark")
    for wx in (22, 32, 42):
        p.capsule([(wx, 34), (32 + (wx - 32) * 0.65, 55)], [0.8, 0.8], "wood_dark", clip=basket, flat=0.6)
    # Thick braided rim & sturdy bottom ring
    p.poly(box(10, 31, 54, 35.5), "wood_pale", round_=0.3)
    p.poly(box(17, 53, 47, 57), "wood_dark", round_=0.25)
    return p.to_image(glossy=("egg_red", "gold"))


@prop
def cart_back():
    """Wooden treasure/escape cart seen squarely from behind for banked-curve questions."""
    p = Part()
    # Cargo peeking over top rim (gold treasure & dragon egg crest)
    p.ellipse(24.5, 22.5, 5.2, 3.8, "gold", dome=0.85)
    p.ellipse(35.5, 21, 6.2, 6.2, "egg_red", clip=Y <= 26, dome=0.9)
    p.ellipse(33.5, 18.5, 1.8, 1.1, "egg_hi", flat=0.5)
    # Edge-on left & right spoked wheels (bottom at y=57)
    for wx0 in (9.5, 48.5):
        p.poly(box(wx0, 38, wx0 + 6, 57), "iron_dark", round_=0.45)
        p.poly(box(wx0 + 1.2, 40, wx0 + 4.8, 55), "wood", round_=0.3)
    # Rear iron axle & hub caps connecting wheels
    p.poly(box(10, 46, 54, 50.5), "iron", round_=0.25)
    # Square wooden tailgate panel (x=15..49, y=24..47)
    p.poly(box(15, 24, 49, 47), "wood", round_=0.25)
    p.poly(box(14, 23, 50, 27), "wood_pale", round_=0.2)
    for py in (32.5, 39.5):
        p.stamp(rect_mask(16, py, 48, py + 1.6), "wood_dark")
    # Vertical iron tailgate brace straps & center latch
    for sx in (20, 41):
        p.poly(box(sx, 23, sx + 3.2, 47.5), "iron", round_=0.2)
    p.poly(box(28.5, 26.5, 35.5, 31.5), "iron_dark", round_=0.25)
    p.ellipse(32, 29, 1.3, 1.3, "gold")
    # Rear push handles projecting nicely from upper corners
    for hx in (18, 43):
        p.poly(box(hx, 21.5, hx + 3, 25), "wood_dark", round_=0.25)
    return p.to_image(glossy=("iron", "gold", "egg_red"))


# ------------------------------------------------------------------ output
DRAWN = ROOT / "art" / "props"   # T81: a drawn picture art/props/<name>.png wins over the coded shape


def fit_drawn(name, coded):
    """A drawn picture of the prop, fitted into the coded sprite's box: same width/height limit, same floor line
    (57/64), centred like the coded one. Area-averaged down to 64x64 so its shading and texture survive."""
    path = DRAWN / (name + ".png")
    if not path.exists():
        return coded
    src = Image.open(path).convert("RGBA")
    box_ = src.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    cb = coded.getchannel("A").getbbox()
    if not box_ or not cb:
        return coded
    src = src.crop(box_)
    bw, bh = cb[2] - cb[0], cb[3] - cb[1]
    k = min(bw / src.width, bh / src.height)
    w, h = max(1, round(src.width * k)), max(1, round(src.height * k))
    small = src.resize((w, h), Image.BOX)
    small.putalpha(small.getchannel("A").point(lambda a: 255 if a >= 110 else 0))   # crisp pixel edges
    out = Image.new("RGBA", coded.size, (0, 0, 0, 0))
    out.alpha_composite(small, (cb[0] + (bw - w) // 2, cb[3] - h))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    imgs = {}
    for name, fn in PROPS.items():
        im = fit_drawn(name, fn())
        im.save(OUT / (name + ".png"))
        imgs[name] = im
    for name, im in monster_sprites().items():
        im.save(OUT / (name + ".png"))
        imgs[name] = im
    write_bundle(imgs)
    print("%d props -> %s" % (len(imgs), BUNDLE.relative_to(ROOT).as_posix()))
    if "--preview" in sys.argv:
        preview(imgs)


def monster_sprites():
    """Battle sprites shrunk onto the prop canvas (bottom on the 57/64 line, centred)."""
    out = {}
    floor = MON_SIZE * 57 / 64
    for key, name in MONSTERS.items():
        im = Image.open(ROOT / "assets" / "monsters" / (name + ".webp")).convert("RGBA")
        im = im.crop(im.getbbox())
        k = min((MON_SIZE - 8) / im.width, (floor - 4) / im.height)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        canvas = Image.new("RGBA", (MON_SIZE, MON_SIZE), (0, 0, 0, 0))
        canvas.alpha_composite(im, ((MON_SIZE - im.width) // 2, round(floor - im.height)))
        out[key] = canvas
    return out


def write_bundle(imgs):
    """Sprites as data URLs (like avatar-sprites.js) so they also work from file:// and on phones."""
    lines = ["// Generated by tools/props/build_props.py - do not edit by hand.",
             "// Prop sprites (64x64 pixel art) drawn on the FBD board for themed questions (q.ob).",
             "window.DH = window.DH || {};",
             "window.DH.PROP_SPRITES = {"]
    for name, im in imgs.items():
        buf = io.BytesIO()
        if name.startswith("mon_"):     # painted sprites: lossy WebP keeps the bundle small
            im.save(buf, format="WEBP", quality=88)
            mime = "image/webp"
        else:
            im.save(buf, format="PNG", optimize=True)
            mime = "image/png"
        lines.append('  %s: "data:%s;base64,%s",' % (name, mime, base64.b64encode(buf.getvalue()).decode()))
    lines[-1] = lines[-1].rstrip(",")
    lines.append("};")
    BUNDLE.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def preview(imgs):
    s, pad = 4, 12
    cols = 9
    rows = (len(imgs) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * (64 * s + pad) + pad, rows * (64 * s + pad + 28) + pad), (24, 32, 48, 255))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/tahoma.ttf", 16)
    except OSError:
        font = ImageFont.load_default()
    for i, (name, im) in enumerate(imgs.items()):
        x = pad + (i % cols) * (64 * s + pad)
        y0 = pad + (i // cols) * (64 * s + pad + 28)
        d.rectangle([x, y0, x + 64 * s - 1, y0 + 64 * s - 1], fill=(40, 52, 74, 255))
        sheet.alpha_composite(im.resize((64 * s, 64 * s), Image.NEAREST if im.width == 64 else Image.LANCZOS), (x, y0))
        d.text((x + 4, y0 + 64 * s + 4), name, fill=(226, 232, 240, 255), font=font)
    sheet.save(HERE / "preview.png")
    print("preview", HERE / "preview.png")


if __name__ == "__main__":
    main()
