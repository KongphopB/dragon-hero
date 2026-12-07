"""Hero templates for the owner (the Stardew way, modular set: art/heroes/sheets/modular/).
Run: python tools/heroes/make_template.py

Full sheet (base body, arms, pants, sleeves): 3 x 4 frames of 64x64 (columns: left step, stand, right step; rows: front, back, facing right,
facing left: drawn, not mirrored, so one-sided hair and clothes stay right).
Piece strip (hair, shirt without sleeves): 4 frames of 64x64 in the stand pose (front, back, right, left); the game moves a
piece up and down with the base's head / shoulders in each walk frame.

Writes art/heroes/template/:
  sheet_guide.png / sheet_blank.png   192x256 base sheet: guide lines (transparent layer) / magenta canvas
  piece_guide.png / piece_blank.png   256x64 hair or top strip: guide lines / magenta canvas
  sheet_preview.png                   big labelled picture that explains both (for reading, not for drawing on)
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from build_heroes import FEET, GRID

COLS, ROWS = 3, 4
# measured on the modular base (art/heroes/sheets/modular/boy_body_walk.png): a 41-pixel chibi, head about 46% of it
HEAD_TOP = 18           # first row of the head
CHIN = 36               # last row of the face
NECK = 37               # first row of the torso / shirt
HEAD_X = (22, 41)       # head width at its widest (about 20 pixels)
BODY_X = (26, 37)       # torso width (the arms are separate pieces)
HAND = (41.5, 48.0)     # front stand: the right fist (viewer's right); heroes.json "hand"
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
    "shirt": (240, 240, 245, 255),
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


def piece_guide():
    """Hair / top strip: the stand frame of each row (front, back, side), side by side."""
    strip = Image.new("RGBA", (GRID * ROWS, GRID))
    for r in range(ROWS):
        strip.alpha_composite(frame_guide(r, 1), (r * GRID, 0))
    return strip


def font(size):
    for name in ("LeelawUI.ttf", "leelawad.ttf", "tahoma.ttf"):
        try:
            return ImageFont.truetype("C:/Windows/Fonts/" + name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _sheet_on(im, g, x, y, z):
    w, h = g.width * z, g.height * z
    im.paste(Image.new("RGBA", (w, h), (255, 0, 255, 255)), (x, y))
    im.alpha_composite(g.resize((w, h), Image.NEAREST), (x, y))
    return w, h


def preview(g, p, z=6):
    left, top = 190, 130
    w, h = g.width * z, g.height * z
    gap, ph = 150, p.height * z
    im = Image.new("RGBA", (left + max(w, p.width * z) + 20, top + h + gap + ph + 420), (255, 255, 255, 255))
    d = ImageDraw.Draw(im)
    f, small, big = font(28), font(24), font(34)
    d.text((left, 8), "1) แผ่นเต็ม 12 เฟรม: ตัวเปล่า, แขนหลัง, แขนหน้า, กางเกง+รองเท้า, แขนเสื้อ", fill=(20, 20, 30), font=big)
    _sheet_on(im, g, left, top, z)
    for c, t in enumerate(("ก้าวเท้าซ้าย", "ยืน", "ก้าวเท้าขวา")):
        d.text((left + c * GRID * z + GRID * z // 2, top - 30), t, fill=(20, 20, 30), font=f, anchor="mm")
    rows = ("หันหน้า", "หันหลัง", "หันขวา", "หันซ้าย")
    for r, t in enumerate(rows):
        d.multiline_text((left // 2, top + r * GRID * z + GRID * z // 2), t, fill=(20, 20, 30), font=f,
                         anchor="mm", align="center")
    py = top + h + gap
    d.text((left, py - 100), "2) ทรงผม / ตัวเสื้อ (ไม่มีแขน): วาดแค่ 4 รูป ท่ายืน (เกมขยับตามตัวเปล่าเอง)",
           fill=(20, 20, 30), font=big)
    _sheet_on(im, p, left, py, z)
    for r, t in enumerate(rows):
        d.multiline_text((left + r * GRID * z + GRID * z // 2, py - 30), t.replace("\n", " "), fill=(20, 20, 30),
                         font=f, anchor="mm")
    notes = [
        ("head", "เส้นเขียว: บนสุดของหัว (แถว %d)" % HEAD_TOP),
        ("chin", "เส้นส้ม: คาง (แถว %d)" % CHIN),
        ("neck", "เส้นน้ำเงิน: เสื้อเริ่มที่แถว %d" % NECK),
        ("feet", "เส้นแดง: พื้นเท้า (แถว %d) ทุกเฟรมเท้าแตะเส้นนี้" % FEET),
        ("centre", "เส้นฟ้าประ: กึ่งกลางตัว"),
        ("box", "กรอบเทา: ขนาดหัวราว 20 ช่อง และความกว้างลำตัว (ประมาณ ไม่ต้องเป๊ะ)"),
        ("hand", "จุดเหลือง: กำมือขวา (ฝั่งขวาของภาพ) ท่ายืนหันหน้า อาวุธจะถือตรงนี้"),
        ("shirt", "ผมวาดสีเทา เสื้อสีเดียวไล่ 3 เฉด: เกมเปลี่ยนเป็นสีที่ผู้เล่นเลือกให้เอง"),
    ]
    y = py + ph + 30
    for key, t in notes:
        d.rectangle([left, y + 6, left + 34, y + 22], fill=LINE[key])
        d.text((left + 50, y), t, fill=(20, 20, 30), font=small)
        y += 40
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    g, p = guide(), piece_guide()
    g.save(OUT / "sheet_guide.png")
    Image.new("RGBA", g.size, (255, 0, 255, 255)).save(OUT / "sheet_blank.png")
    p.save(OUT / "piece_guide.png")
    Image.new("RGBA", p.size, (255, 0, 255, 255)).save(OUT / "piece_blank.png")
    preview(g, p).save(OUT / "sheet_preview.png")
    print("wrote", ", ".join(p.name for p in sorted(OUT.glob("*.png"))), "to", OUT)


if __name__ == "__main__":
    main()
