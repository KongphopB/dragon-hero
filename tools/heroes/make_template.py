"""Hero sheet template for the owner: 3 x 3 frames of 64x64 (columns: left step, stand, right step; rows: front,
back, side facing right). Run: python tools/heroes/make_template.py

Writes art/heroes/template/:
  sheet_guide.png      192x192, transparent, guide lines only: put it under your drawing as a layer, then hide it
  sheet_blank.png      192x192, flat magenta (#FF00FF): the canvas to draw on (or a transparent canvas)
  sheet_preview.png    big labelled picture that explains the guide (for reading, not for drawing on)
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from build_heroes import FEET, GRID, HAND, NECK

COLS, ROWS = 3, 3
HEAD_TOP = 8            # first row of the head (the head is about a third of the hero, like the reference)
CHIN = 25               # last row of the face; row 26 is the neck, the body starts at NECK (27)
HEAD_X = (22, 41)       # head width at its widest (about 20 pixels)
BODY_X = (24, 39)       # shoulders / body width
CENTRE = 32             # the body is centred between columns 31 and 32
OUT = Path(__file__).resolve().parents[2] / "art" / "heroes" / "template"

LINE = {
    "frame": (90, 90, 110, 255),
    "head": (60, 200, 90, 255),
    "chin": (255, 150, 40, 255),
    "neck": (60, 120, 255, 255),
    "feet": (230, 40, 40, 255),
    "centre": (40, 210, 230, 255),
    "box": (160, 160, 180, 255),
    "hand": (255, 220, 0, 255),
}


def frame_guide(row, col):
    im = Image.new("RGBA", (GRID, GRID))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, GRID - 1, GRID - 1], outline=LINE["frame"])
    d.rectangle([HEAD_X[0], HEAD_TOP, HEAD_X[1], CHIN], outline=LINE["box"])
    d.rectangle([BODY_X[0], NECK, BODY_X[1], FEET], outline=LINE["box"])
    d.line([HEAD_X[0] - 3, HEAD_TOP, HEAD_X[1] + 3, HEAD_TOP], fill=LINE["head"])
    d.line([HEAD_X[0] - 3, CHIN, HEAD_X[1] + 3, CHIN], fill=LINE["chin"])
    d.line([BODY_X[0] - 6, NECK, BODY_X[1] + 6, NECK], fill=LINE["neck"])
    d.line([4, FEET, GRID - 5, FEET], fill=LINE["feet"])
    for y in range(2, GRID - 2, 3):
        im.putpixel((CENTRE - 1, y), LINE["centre"])
        im.putpixel((CENTRE, y), LINE["centre"])
    if row == 0 and col == 1:
        hx, hy = int(HAND[0]), int(HAND[1])
        d.rectangle([hx - 1, hy - 1, hx, hy], fill=LINE["hand"])
    return im


def guide():
    sheet = Image.new("RGBA", (GRID * COLS, GRID * ROWS))
    for r in range(ROWS):
        for c in range(COLS):
            sheet.alpha_composite(frame_guide(r, c), (c * GRID, r * GRID))
    return sheet


def font(size):
    for name in ("LeelawUI.ttf", "leelawad.ttf", "tahoma.ttf"):
        try:
            return ImageFont.truetype("C:/Windows/Fonts/" + name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def preview(g, z=6):
    left, top, bottom = 190, 70, 330
    w, h = GRID * COLS * z, GRID * ROWS * z
    im = Image.new("RGBA", (left + w + 20, top + h + bottom), (255, 255, 255, 255))
    im.paste(Image.new("RGBA", (w, h), (255, 0, 255, 255)), (left, top))
    im.alpha_composite(g.resize((w, h), Image.NEAREST), (left, top))
    d = ImageDraw.Draw(im)
    f, small = font(28), font(24)
    for c, t in enumerate(("ก้าวเท้าซ้าย", "ยืน", "ก้าวเท้าขวา")):
        d.text((left + c * GRID * z + GRID * z // 2, top // 2), t, fill=(20, 20, 30), font=f, anchor="mm")
    for r, t in enumerate(("หันหน้า", "หันหลัง", "หันข้าง\n(หันไปทางขวา)")):
        d.multiline_text((left // 2, top + r * GRID * z + GRID * z // 2), t, fill=(20, 20, 30), font=f,
                         anchor="mm", align="center")
    notes = [
        ("head", "เส้นเขียว: บนสุดของหัว (แถว %d)" % HEAD_TOP),
        ("chin", "เส้นส้ม: คาง (แถว %d) · แถว %d คือคอ" % (CHIN, CHIN + 1)),
        ("neck", "เส้นน้ำเงิน: ตัวเริ่มที่แถว %d (ใต้คอ)" % NECK),
        ("feet", "เส้นแดง: พื้นเท้า (แถว %d) ทุกเฟรมเท้าแตะเส้นนี้" % FEET),
        ("centre", "เส้นฟ้าประ: กึ่งกลางตัว"),
        ("box", "กรอบเทา: ขนาดหัวราว 20 ช่อง และความกว้างลำตัว (ประมาณ ไม่ต้องเป๊ะ)"),
        ("hand", "จุดเหลือง: กำมือขวา (ฝั่งขวาของภาพ) ท่ายืนหันหน้า อาวุธจะถือตรงนี้"),
    ]
    y = top + h + 24
    for key, t in notes:
        d.rectangle([left, y + 6, left + 34, y + 22], fill=LINE[key])
        d.text((left + 50, y), t, fill=(20, 20, 30), font=small)
        y += 40
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    g = guide()
    g.save(OUT / "sheet_guide.png")
    Image.new("RGBA", g.size, (255, 0, 255, 255)).save(OUT / "sheet_blank.png")
    preview(g).save(OUT / "sheet_preview.png")
    print("wrote", ", ".join(p.name for p in sorted(OUT.glob("*.png"))), "to", OUT)


if __name__ == "__main__":
    main()
