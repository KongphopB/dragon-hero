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


# ------------------------------------------------------------------ output
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    imgs = {}
    for name, fn in PROPS.items():
        im = fn()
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
