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

from build_heroes import FEET, GRID, OUTFIT_SHEET_COLS, OUTFIT_SHEET_ROWS, OUTFIT_SHEET_SLOTS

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
MODULAR = Path(__file__).resolve().parents[2] / "art" / "heroes" / "sheets" / "modular"
ACTIONS = ("atk_windup", "atk_strike", "bow_draw", "cast_raise", "pull_rope", "push_crate", "lift_up", "hurt", "win")
FABRIC_RAMP = ((226, 74, 64, 255), (186, 46, 44, 255), (132, 28, 32, 255))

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


def _fade(im, alpha_scale):
    out = im.convert("RGBA").copy()
    r, g, b, a = out.split()
    a = a.point(lambda v: int(v * alpha_scale))
    out.putalpha(a)
    return out


def _load_mod(name):
    p = MODULAR / name
    return Image.open(p).convert("RGBA") if p.exists() else None


def outfit_guide():
    """576x512 master outfit guide layer: grid lines, faint mannequin + arm silhouettes, and colour ramp."""
    sheet = Image.new("RGBA", (OUTFIT_SHEET_COLS * GRID, OUTFIT_SHEET_ROWS * GRID))
    body_w = _load_mod("boy_body_walk.png")
    ab_w = _load_mod("boy_arms_back.png")
    af_w = _load_mod("boy_arms_front.png")
    body_a = _load_mod("boy_actions_body.png")
    ab_a = _load_mod("boy_actions_arms_back.png")
    af_a = _load_mod("boy_actions_arms_front.png")

    if body_w:
        # shirt: 4 stand frames (col 1 of each row in boy_body_walk)
        for r in range(4):
            sheet.alpha_composite(_fade(body_w.crop((GRID, r * GRID, 2 * GRID, (r + 1) * GRID)), 0.28), (r * GRID, 0))
        sheet.alpha_composite(_fade(body_w, 0.25), (0, GRID))             # pants
        sheet.alpha_composite(_fade(body_w, 0.12), (3 * GRID, GRID))         # sleeves_back context
        sheet.alpha_composite(_fade(body_w, 0.12), (6 * GRID, GRID))         # sleeves_front context
    if ab_w:
        sheet.alpha_composite(_fade(ab_w, 0.42), (3 * GRID, GRID))
    if af_w:
        sheet.alpha_composite(_fade(af_w, 0.42), (6 * GRID, GRID))
    if body_a:
        sheet.alpha_composite(_fade(body_a, 0.25), (0, 5 * GRID))
        sheet.alpha_composite(_fade(body_a, 0.12), (0, 6 * GRID))
        sheet.alpha_composite(_fade(body_a, 0.12), (0, 7 * GRID))
    if ab_a:
        sheet.alpha_composite(_fade(ab_a, 0.42), (0, 6 * GRID))
    if af_a:
        sheet.alpha_composite(_fade(af_a, 0.42), (0, 7 * GRID))

    d = ImageDraw.Draw(sheet)
    zone_col = {
        "shirt": (251, 191, 36, 170),
        "pants": (96, 165, 250, 170),
        "sleeves_back": (168, 85, 247, 170),
        "sleeves_front": (52, 211, 153, 170),
        "pants_actions": (96, 165, 250, 170),
        "sleeves_back_actions": (168, 85, 247, 170),
        "sleeves_front_actions": (52, 211, 153, 170),
    }
    for name, (cx, cy, wc, hc, _) in OUTFIT_SHEET_SLOTS.items():
        for rr in range(hc):
            for cc in range(wc):
                x0, y0 = (cx + cc) * GRID, (cy + rr) * GRID
                d.rectangle([x0, y0, x0 + GRID - 1, y0 + GRID - 1], outline=(100, 116, 139, 95))
                d.line([x0 + 6, y0 + FEET, x0 + GRID - 7, y0 + FEET], fill=(230, 40, 40, 90))
        bx0, by0 = cx * GRID, cy * GRID
        bx1, by1 = (cx + wc) * GRID - 1, (cy + hc) * GRID - 1
        d.rectangle([bx0, by0, bx1, by1], outline=zone_col[name], width=1)

    # Unused top-right area (cols 4..8, row 0): 3 fabric swatches + dark outline swatch for eyedropper use.
    sw_x, sw_y = 4 * GRID + 16, 18
    for idx, col in enumerate(FABRIC_RAMP + ((20, 14, 20, 255),)):
        d.rectangle([sw_x + idx * 24, sw_y, sw_x + idx * 24 + 18, sw_y + 18], fill=col, outline=(255, 255, 255, 180))
    return sheet


def outfit_preview(g, z=3):
    """Labelled cheat-sheet (3x) explaining every section of the 576x512 master outfit sheet."""
    left, top = 160, 115
    gap, act_gap = 42, 68
    w = g.width * z
    cell = GRID * z
    r0_h = cell
    walk_y = top + r0_h + gap
    walk_h = 4 * cell
    act_y = walk_y + walk_h + act_gap
    act_h = 3 * cell
    total_h = act_y + act_h + 185
    im = Image.new("RGBA", (left + w + 40, total_h), (255, 255, 255, 255))
    d = ImageDraw.Draw(im)
    f, small, tiny, big = font(24), font(20), font(16), font(30)
    d.text((left, 14), "Template ชุด 1 ไฟล์จบ (576×512 = 9×8 ช่อง 64×64): วาดทับบนเลเยอร์ใหม่แล้วซ่อนไกด์ก่อนบันทึก",
           fill=(20, 20, 30), font=big)

    def paint_band(src_y0, rows_n, dst_y):
        bw, bh = w, rows_n * cell
        checker = Image.new("RGBA", (bw, bh), (235, 240, 246, 255))
        cd = ImageDraw.Draw(checker)
        for gy in range(rows_n):
            for gx in range(OUTFIT_SHEET_COLS):
                if (gx + gy) % 2 == 0:
                    cd.rectangle([gx * cell, gy * cell, (gx + 1) * cell - 1, (gy + 1) * cell - 1],
                                 fill=(222, 229, 238, 255))
        crop = g.crop((0, src_y0 * GRID, g.width, (src_y0 + rows_n) * GRID)).resize((bw, bh), Image.NEAREST)
        im.alpha_composite(checker, (left, dst_y))
        im.alpha_composite(crop, (left, dst_y))

    paint_band(0, 1, top)
    paint_band(1, 4, walk_y)
    paint_band(5, 3, act_y)

    # Row 0 labels (shirt + swatches)
    d.text((left + 2 * cell, top - 24), "1) ตัวเสื้อ (4 ทิศยืน: หน้า / หลัง / ขวา / ซ้าย)", fill=(180, 83, 9), font=f, anchor="mm")
    for idx, lbl in enumerate(("หน้า", "หลัง", "ขวา", "ซ้าย")):
        d.text((left + idx * cell + cell // 2, top + 10), lbl, fill=(30, 41, 59), font=tiny, anchor="mt")
    d.text((left + 4 * cell + 16 * z, top + 40 * z), "จุดดูดสีผ้า 3 เฉด + ขอบดำ (ช่องนี้ไม่ถูกตัด)",
           fill=(51, 65, 85), font=tiny, anchor="lt")

    # Walk blocks (rows 1..4)
    for col0, title, col_rgb in ((0, "2) กางเกง+รองเท้า (เดิน 3×4)", (29, 78, 216)),
                                 (3, "3) แขนเสื้อหลัง (เดิน 3×4)", (126, 34, 206)),
                                 (6, "4) แขนเสื้อหน้า (เดิน 3×4)", (4, 120, 87))):
        cx = left + col0 * cell + int(1.5 * cell)
        d.text((cx, walk_y - 20), title, fill=col_rgb, font=small, anchor="mm")
    for r, lbl in enumerate(("หันหน้า", "หันหลัง", "หันขวา", "หันซ้าย")):
        d.text((left - 18, walk_y + r * cell + cell // 2), lbl, fill=(20, 20, 30), font=f, anchor="rm")

    # Action rows (rows 5..7)
    d.text((left + 4 * cell + cell // 2, act_y - 42), "5) ท่า Actions (แถว 5–7: วาดเก็บในไฟล์เดียวกันได้เลย)",
           fill=(51, 65, 85), font=small, anchor="mm")
    for row_idx, lbl, col_rgb in ((0, "กางเกง\n(9 ท่า)", (29, 78, 216)),
                                  (1, "แขนหลัง\n(9 ท่า)", (126, 34, 206)),
                                  (2, "แขนหน้า\n(9 ท่า)", (4, 120, 87))):
        ay = act_y + row_idx * cell
        d.multiline_text((left - 18, ay + cell // 2), lbl, fill=col_rgb, font=small, anchor="rm", align="right")
    for c, act in enumerate(ACTIONS):
        d.text((left + c * cell + cell // 2, act_y - 8), act, fill=(71, 85, 105), font=tiny, anchor="mb")

    ny = act_y + act_h + 22
    tips = [
        "- สร้างชุดใหม่: ก๊อป outfit_blank.png (ขนาด 576×512) วางบนเลเยอร์ของ outfit_guide.png แล้ววาดทับบนเลเยอร์เปล่า",
        "- สีเสื้อ (แถว 0) + แขนเสื้อหน้า/หลัง ที่ใช้เฉดสีใกล้กันจะเปลี่ยนสีอัตโนมัติตามสีชุดของผู้เล่น; กางเกง/รองเท้า+เข็มขัดคงสีเดิม",
        "- ชุดแขนกุด: ปล่อยช่องแขนเสื้อว่างไว้ได้; ท่า actions 3 แถวล่าง: ถ้ายังไม่ได้วาดก็ปล่อยว่างไว้ได้ สคริปต์จะข้ามให้",
        '- วิธีใส่เกม: เพิ่ม 1 บรรทัดใน art/heroes/heroes.json ("file": "sheets/modular/ชื่อไฟล์.png") แล้วรัน build_heroes.py --preview',
    ]
    for tip in tips:
        d.text((left, ny), tip, fill=(20, 20, 30), font=small)
        ny += 36
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    g, p = guide(), piece_guide()
    g.save(OUT / "sheet_guide.png")
    Image.new("RGBA", g.size, (255, 0, 255, 255)).save(OUT / "sheet_blank.png")
    p.save(OUT / "piece_guide.png")
    Image.new("RGBA", p.size, (255, 0, 255, 255)).save(OUT / "piece_blank.png")
    preview(g, p).save(OUT / "sheet_preview.png")
    og = outfit_guide()
    og.save(OUT / "outfit_guide.png")
    Image.new("RGBA", og.size, (0, 0, 0, 0)).save(OUT / "outfit_blank.png")
    outfit_preview(og).save(OUT / "outfit_preview.png")
    print("wrote", ", ".join(p.name for p in sorted(OUT.glob("*.png"))), "to", OUT)


if __name__ == "__main__":
    main()
