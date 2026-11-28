"""
Preview sheet for the animal heroes (not wired into the game yet):
    python tools/avatar/animal_preview.py  -> tools/avatar/animal_preview.png
Row 1: the six species in different outfits and jobs. Row 2: one cat in every fur colour.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

import pixel_parts as PX  # noqa: E402
import shapes as SHP  # noqa: E402
from shapes.animals import FUR, SPECIES, build_animals  # noqa: E402
from build_parts import build_palettes  # noqa: E402
from preview import apply  # noqa: E402

NAMES = {"cat": "แมว", "dog": "หมา", "fox": "จิ้งจอก", "rabbit": "กระต่าย", "bear": "หมี", "mouse": "หนู"}


def compose(parts, sp, spec, pal):
    layers = ["animal_tail_" + sp]
    if spec.get("acc") == "cape":
        layers.insert(0, "acc_cape")
    job = spec.get("job", "warrior")
    im = PX.blank()
    for n in layers:
        im.alpha_composite(apply(parts[n], pal))
    im.alpha_composite(parts["weapon_" + job + "_back"])
    hair = spec.get("hair")
    if hair and ("hair_" + hair + "_behind") in parts:
        im.alpha_composite(apply(parts["hair_" + hair + "_behind"], pal))
    front = ["body_animal", "animal_face_" + sp, "eyes_" + spec.get("eyes", "normal"), "mouth_" + spec.get("mouth", "smile")]
    if spec.get("blush"):
        front.append("blush")
    front.append("outfit_" + spec.get("outfit", "tunic"))
    if spec.get("acc") == "scarf":
        front.append("acc_scarf")
    if spec.get("acc") == "cape":
        front.append("acc_cape_front")
    if hair:
        front.append("hair_" + hair)
    front.append("animal_ears_" + sp)
    if spec.get("hat"):
        front.append("hat_" + str(spec["hat"]))
    for n in front:
        im.alpha_composite(apply(parts[n], pal))
    im.alpha_composite(parts["weapon_" + job])
    return im


def main():
    pixel = {}
    for fn in (PX.build_faces, PX.build_pets):
        pixel.update(fn())
    pixel.update(PX.build_face_accessories())
    parts = PX.shade_all(pixel)
    parts.update(SHP.build_all(parts))
    parts.update(build_animals())
    pals = build_palettes()
    C, H, E = pals["cloth"], pals["hair"], pals["eye"]

    def P(fur, main=0, trim=2, hair=0, eye=0):
        return {"skin": FUR[fur], "hair": H[hair], "eye": E[eye], "main": C[main], "trim": C[trim]}

    row1 = [
        ("cat", {"outfit": "ninja", "job": "archer", "eyes": "happy", "mouth": "cat", "acc": "scarf"}, P(3, 11, 0)),
        ("dog", {"outfit": "knight", "job": "knight", "eyes": "normal", "mouth": "smile"}, P(2, 7, 2)),
        ("fox", {"outfit": "mage", "job": "mage", "eyes": "sharp", "mouth": "smile", "acc": "cape"}, P(3, 9, 10)),
        ("rabbit", {"outfit": "priest", "job": "priest", "eyes": "big", "mouth": "o", "blush": True}, P(0, 3, 2)),
        ("bear", {"outfit": "tunic", "job": "warrior", "eyes": "angry", "mouth": "grin"}, P(4, 1, 11)),
        ("mouse", {"outfit": "archer", "job": "archer", "eyes": "big", "mouth": "smile", "blush": True}, P(6, 5, 6)),
    ]
    row2 = [("cat", {"outfit": "tunic", "job": "warrior"}, P(i, 0, 2)) for i in range(len(FUR))]
    row3 = [(sp, {"outfit": "tunic", "job": "warrior", "hair": "messy"}, P(2, 4, 6, 1)) for sp in SPECIES]

    scale, cell, label = 4, 66, 26
    rows = [row1, row3, row2]
    cols = max(len(r) for r in rows)
    sheet = Image.new("RGBA", (cols * cell * scale, len(rows) * (cell * scale + label)), (52, 63, 86, 255))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/tahoma.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    for ry, row in enumerate(rows):
        for cx, (sp, spec, pal) in enumerate(row):
            im = compose(parts, sp, spec, pal).resize((64 * scale, 64 * scale), Image.NEAREST)
            x, y = cx * cell * scale, ry * (cell * scale + label)
            sheet.alpha_composite(im, (x + scale, y + scale))
            d.text((x + 10, y + 64 * scale + 2), NAMES[sp] + (" + ผม" if spec.get("hair") else ""), fill=(226, 232, 240, 255), font=font)
    out = HERE / "animal_preview.png"
    sheet.save(out)
    print("preview:", out)


if __name__ == "__main__":
    main()
