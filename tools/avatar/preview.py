"""
Contact sheet of finished characters for eyeballing the art: python build_parts.py --preview
writes tools/avatar/preview.png (showcase row, eyes, mouths, 20 hairstyles, outfits, races,
accessories, skin and cloth swatches, pets).
"""
from PIL import Image, ImageDraw, ImageFont

import shade as SH
import shapes as SHP
from pixel_parts import EYES, MOUTHS, PETS, blank


def apply(im, pal):
    """Swap the 6 key colours of each material for the ramp built from the chosen base colour."""
    im = im.copy()
    px = im.load()
    lut = {}
    for k, base in pal.items():
        if k not in SH.KEYS6:
            continue
        r = SH.ramp(tuple(base), k)
        for i in range(6):
            lut[SH.KEYS6[k][i]] = r[i]
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[3] == 255 and p[:3] in lut:
                px[x, y] = lut[p[:3]] + (255,)
    return im


def compose(parts, spec, pal):
    """spec keys: race, eyes, mouth, blush, hair, outfit, hat, acc, job, beast, horns, frame"""
    layers = []
    back = []
    if spec.get("acc") in ("cape", "wings"):
        back.append("acc_" + spec["acc"])
    if spec.get("race") == "beast":
        back.append("race_beast_tail_" + spec.get("beast", "cat"))
    if spec.get("race") == "demon":
        back.append("race_demon_tail")
    layers += back
    layers += ["body", "eyes_" + spec.get("eyes", "normal"), "mouth_" + spec.get("mouth", "smile")]
    if spec.get("blush"):
        layers.append("blush")
    layers.append("outfit_" + spec.get("outfit", "tunic") + spec.get("frame", ""))
    if spec.get("beard"):
        layers.append("beard_" + spec["beard"])
    elif spec.get("race") == "dwarf" and spec.get("beard") is None:
        pass
    if spec.get("acc") == "scarf":
        layers.append("acc_scarf")
    if spec.get("acc") == "cape":
        layers.append("acc_cape_front")
    layers.append("hair_" + spec.get("hair", "short"))
    if spec.get("race") == "elf":
        layers.append("race_elf_ears")
    if spec.get("race") == "beast":
        layers.append("race_beast_ears_" + spec.get("beast", "cat"))
    if spec.get("race") == "demon":
        layers.append("race_demon_horns_" + spec.get("horns", "small"))
    if spec.get("acc") in ("glasses", "eyepatch", "flower"):
        layers.append("acc_" + spec["acc"])
    if spec.get("hat"):
        layers.append("hat_" + str(spec["hat"]))
    im = blank()
    job = spec.get("job", "warrior")
    w_back = parts["weapon_" + job + "_back"]
    w_front = parts["weapon_" + job]
    behind_name = "hair_" + spec.get("hair", "short") + "_behind"
    first_front = len(back)
    for i, name in enumerate(layers):
        if i == first_front:
            im.alpha_composite(w_back)
            if behind_name in parts:
                im.alpha_composite(apply(parts[behind_name], pal))
        im.alpha_composite(apply(parts[name], pal))
    im.alpha_composite(w_front)
    return im


def compose_v3(parts, spec, pal, back=False, frame=""):
    """Compose a Look v3 mix-and-match hero (supports head, ears, tail, horns, coat, markings, hatColor, accColor, markColor)."""
    layers = []
    def add(name, p=None):
        if name and name in parts:
            layers.append((name, p or pal))

    hat_pal = dict(pal, main=pal.get("hat", pal["main"]))
    acc_pal = dict(pal, main=pal.get("acc", pal["main"]))
    mark_pal = dict(pal, main=pal.get("mark", pal["main"]))
    coat_pal = dict(pal, main=pal.get("coat2", pal["main"]), trim=pal.get("coat3", pal["trim"]))
    pt_pal = dict(pal, skin=pal.get("coat2", pal["skin"]))
    head = spec.get("head", "human")
    ears = spec.get("ears", "")
    tail = spec.get("tail", "")
    horns = spec.get("horns", "")
    coat = spec.get("coat", "solid")
    mark = spec.get("markings", "")
    acc = spec.get("acc", "")
    hat = spec.get("hat", "")
    hair = spec.get("hair", "short")
    job = spec.get("job", "warrior")
    w_key = ("weapon_" + job) if job else ""
    is_point = (coat == "point")
    over_outfit = mark in ("belly", "socks", "chest_v")

    def pk(base):
        cand = base + ("_back" if back else "") + frame
        if cand in parts:
            return cand
        return base + ("_back" if back else "")

    if back:
        if w_key:
            add(w_key)
        add(pk("body"))
        if coat and coat != "solid":
            add(pk("coat_" + coat + "_body"), coat_pal)
        if mark and over_outfit:
            add(pk("mark_" + mark), mark_pal)
        oname = "outfit_" + spec.get("outfit", "tunic")
        add(oname + frame if (oname + frame) in parts else oname)
        if head and head != "human":
            add(pk("head_" + head))
        if coat and coat != "solid":
            add(pk("coat_" + coat), coat_pal)
        if mark and not over_outfit:
            add(pk("mark_" + mark), mark_pal)
        if tail:
            add(pk("tail_" + tail), pt_pal if is_point else pal)
        if acc in ("cape", "wings"):
            add(pk("acc_" + acc), acc_pal)
        elif acc in ("ribbon", "bell", "scarf"):
            add(pk("acc_" + acc), acc_pal)
        if hair:
            add("hair_" + hair + "_back")
        if ears:
            add(pk("ears_" + ears), pt_pal if is_point else pal)
        if horns:
            add(pk("horns_" + horns))
        if hat:
            add(pk("hat_" + str(hat)), hat_pal)
        if w_key:
            add(w_key + "_back")
    if not back:
        if acc in ("cape", "wings"):
            add(pk("acc_" + acc), acc_pal)
        if tail:
            add(pk("tail_" + tail), pt_pal if is_point else pal)
        if w_key:
            add(w_key + "_back")
        if hair:
            add("hair_" + hair + "_behind")
        add(pk("body"))
        if coat and coat != "solid":
            add(pk("coat_" + coat + "_body"), coat_pal)
        if mark and over_outfit:
            add(pk("mark_" + mark), mark_pal)
        add(pk("outfit_" + spec.get("outfit", "tunic")))
        if head and head != "human":
            add(pk("head_" + head))
        if coat and coat != "solid":
            add(pk("coat_" + coat), coat_pal)
        if mark and not over_outfit:
            add(pk("mark_" + mark), mark_pal)
        add("eyes_" + spec.get("eyes", "normal"))
        if head not in ("frog", "owl"):
            add("mouth_" + spec.get("mouth", "smile"))
        if spec.get("blush") and head != "frog":
            add("blush")
        if spec.get("beard"):
            add("beard_" + spec["beard"])
        if acc in ("scarf", "ribbon", "bell"):
            add(pk("acc_" + acc), acc_pal)
        if acc == "cape":
            add("acc_cape_front", acc_pal)
        if hair:
            add("hair_" + hair)
        if ears == "elf":
            add(pk("ears_elf"), pt_pal if is_point else pal)
        if acc in ("glasses", "eyepatch", "flower"):
            add(pk("acc_" + acc), acc_pal)
        if ears and ears != "elf":
            add(pk("ears_" + ears), pt_pal if is_point else pal)
        if horns:
            add(pk("horns_" + horns))
        if hat:
            add(pk("hat_" + str(hat)), hat_pal)
        if w_key:
            add(w_key)

    im = blank()
    for name, p in layers:
        layer_im = apply(parts[name], p)
        if not back and head and head != "human" and name == ("hair_" + hair):
            layer_im = layer_im.copy()
            px = layer_im.load()
            for yy in range(14, 24):
                for xx in range(25, 39):
                    px[xx, yy] = (0, 0, 0, 0)
        dy = -4 if (not back and head == "frog" and (name.startswith("eyes_") or name in ("acc_glasses", "acc_eyepatch"))) else 0
        if dy:
            sh = blank()
            sh.paste(layer_im, (0, dy))
            layer_im = sh
        im.alpha_composite(layer_im)
    return im


def _hex(h):
    h = h.lstrip("#")
    return [int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)]


def _load_font(size):
    for path in ("C:/Windows/Fonts/tahoma.ttf", "C:/Windows/Fonts/leelawui.ttf", "C:/Windows/Fonts/arial.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            pass
    return ImageFont.load_default()


def mixed_preview(parts, pals):
    """T36.2 Breed Showcase: all 10 Cat breeds, 11 Dog breeds, and 6 Other breeds (front + back), labelled."""
    def B(label, head, ears, tail, coat, skin, c2, c3, eye, eyes="normal", mouth="smile", hair="", hairC=None, mark="", markC="#f8fafc"):
        spec = {
            "head": head, "ears": ears, "tail": tail, "horns": "", "coat": coat, "markings": mark,
            "hair": hair, "eyes": eyes, "mouth": mouth, "blush": False,
            "outfit": "tunic", "hat": "", "acc": "", "job": "",
        }
        pal = {
            "skin": _hex(skin), "hair": _hex(hairC or skin), "eye": _hex(eye), "mark": _hex(markC),
            "coat2": _hex(c2), "coat3": _hex(c3),
            "main": [64, 84, 120], "trim": [150, 170, 200],
            "hat": [64, 84, 120], "acc": [150, 170, 200],
        }
        return (label, spec, pal)

    sections = [
        ("CATS — แมว (10 สายพันธุ์)", (54, 66, 94, 255), [
            B("แมวส้ม (Ginger Tabby)",       "cat",       "cat",      "cat",   "tabby",  "#e88a38", "#9e4410", "#fae8ce", "#38a056", "normal", "cat"),
            B("วิเชียรมาศ (Siamese)",        "cat",       "cat_big",  "thin",  "point",  "#f0e2c8", "#463024", "#604434", "#38a8f0", "normal", "cat"),
            B("สามสี (Calico)",              "cat",       "cat",      "cat",   "calico", "#f6f5f7", "#e67e28", "#242630", "#d99220", "normal", "cat"),
            B("กระ/เปรอะ (Tortie)",          "cat",       "cat",      "cat",   "tortie", "#262630", "#e47a24", "#e8b454", "#d98818", "normal", "cat"),
            B("เปอร์เซีย (Persian)",         "cat_fluff", "cat",      "fluff", "solid",  "#f4efe8", "#e6dcd0", "#f4efe8", "#d89020", "big",    "cat"),
            B("รัสเซียนบลู (Russian Blue)",  "cat",       "cat_big",  "thin",  "solid",  "#7a8ca0", "#5a6c80", "#9aaaba", "#28b85c", "sharp",  "cat"),
            B("ขาวมณี (Khao Manee)",         "cat",       "cat",      "cat",   "solid",  "#fafafd", "#e6e8f0", "#fafafd", "#eab820", "big",    "cat"),
            B("แมววัว (Tuxedo)",             "cat",       "cat",      "cat",   "tuxedo", "#242632", "#f8f9fb", "#f8f9fb", "#48b058", "normal", "cat"),
            B("สก็อตติชโฟลด์ (Scot. Fold)",  "cat_fluff", "cat_fold", "cat",   "solid",  "#a8aeb8", "#78808c", "#e4e8f0", "#e09424", "big",    "cat"),
            B("แมวดำ (Black Cat)",           "cat",       "cat",      "cat",   "solid",  "#22242e", "#363846", "#22242e", "#eab820", "sharp",  "cat"),
        ]),
        ("DOGS — สุนัข (11 สายพันธุ์)", (52, 74, 88, 255), [
            B("ชิบะ (Shiba)",                "dog_short", "dog_point", "curl",  "urajiro",   "#d87c34", "#faf0de", "#faf0de", "#3e2a1e", "normal", "smile"),
            B("ไซบีเรียน (Husky)",           "dog_long",  "dog_point", "curl",  "husky",     "#545d6e", "#f8f9fc", "#d4dce8", "#42b8f5", "sharp",  "smile"),
            B("โกลเด้น (Golden)",            "dog_long",  "dog",       "fluff", "solid",     "#e2aa4c", "#f4d48e", "#c6882e", "#583820", "happy",  "grin"),
            B("คอร์กี้ (Corgi)",             "dog_short", "cat_big",   "stub",  "tuxedo",    "#de8a38", "#faf9f6", "#faf9f6", "#4e3422", "happy",  "grin"),
            B("ปอมเมอเรเนียน (Pom)",         "dog_fluff", "dog_point", "fluff", "urajiro",   "#e89c4a", "#fcecd4", "#fcecd4", "#34241c", "big",    "smile"),
            B("บีเกิ้ล (Beagle)",            "dog_long",  "dog_long",  "dog",   "saddle",    "#c87a38", "#22242c", "#f8f8fa", "#54341e", "normal", "smile"),
            B("ดัลเมเชียน (Dalmatian)",      "dog_long",  "dog",       "thin",  "dalmatian", "#f6f7fa", "#20222a", "#20222a", "#463022", "normal", "smile"),
            B("ลาบราดอร์ (Labrador)",        "dog_long",  "dog",       "dog",   "solid",     "#ebd09c", "#d8b478", "#f6e6c8", "#4c3220", "normal", "smile"),
            B("หลังอาน (Thai Ridgeback)",    "dog_long",  "dog_point", "thin",  "solid",     "#a84624", "#6e2a14", "#a84624", "#4c2c1a", "sharp",  "flat"),
            B("บางแก้ว (Bangkaew)",          "dog_fluff", "dog_point", "curl",  "calico",    "#f6f5f7", "#784222", "#582e16", "#422c1e", "normal", "smile"),
            B("เยอรมันเชพเพิร์ด (GSD)",      "dog_long",  "dog_point", "fluff", "saddle",    "#d29648", "#22242c", "#282a34", "#50341e", "sharp",  "flat"),
        ]),
        ("RABBIT / FOX / BEAR — กระต่าย จิ้งจอก หมี (6 สายพันธุ์)", (68, 60, 92, 255), [
            B("กระต่ายลอป (Lop)",            "rabbit", "rabbit_lop", "rabbit", "solid",  "#dec09c", "#f6ead8", "#c29c74", "#583c28", "big",    "smile"),
            B("กระต่ายดัตช์ (Dutch)",        "rabbit", "rabbit",     "rabbit", "tuxedo", "#282a36", "#f8f9fb", "#f8f9fb", "#383440", "normal", "smile"),
            B("จิ้งจอกขั้วโลก (Arctic Fox)", "fox",    "dog_point",  "fluff",  "solid",  "#f6f8fc", "#dce4f0", "#f6f8fc", "#54a8e8", "sharp",  "smile"),
            B("จิ้งจอกดำ (Black Fox)",       "fox",    "fox",        "fox",    "point",  "#2c2e3a", "#1a1c26", "#484c5e", "#e8a020", "sharp",  "smile"),
            B("หมีขั้วโลก (Polar Bear)",     "bear",   "bear",       "bear",   "solid",  "#f4f6fa", "#dce2ec", "#f4f6fa", "#2c2832", "normal", "smile"),
            B("หมีควาย (Moon Bear)",         "bear",   "bear",       "bear",   "solid",  "#22242e", "#f8fafc", "#22242e", "#483424", "normal", "smile", "", None, "chest_v", "#f8fafc"),
        ]),
    ]

    cols = 6
    scale = 3
    cell_w, cell_h = 108 * scale, 78 * scale
    hdr_h = 34
    total_h = sum(hdr_h + ((len(items) + cols - 1) // cols) * cell_h for _, _, items in sections) + 12
    sheet = Image.new("RGBA", (cols * cell_w, total_h), (38, 46, 66, 255))
    draw = ImageDraw.Draw(sheet)
    font_hdr = _load_font(20)
    font_lbl = _load_font(15)

    cur_y = 6
    for title, bg_col, items in sections:
        draw.text((14, cur_y + 4), title, fill=(248, 240, 210, 255), font=font_hdr)
        cur_y += hdr_h
        for idx, (label, spec, pal) in enumerate(items):
            col, r = idx % cols, idx // cols
            x0, y0 = col * cell_w, cur_y + r * cell_h
            draw.rounded_rectangle([x0 + 5, y0 + 5, x0 + cell_w - 6, y0 + cell_h - 6], radius=10, fill=bg_col, outline=(88, 102, 134, 255), width=2)
            fr = compose_v3(parts, spec, pal, back=False, frame="")
            bk = compose_v3(parts, spec, pal, back=True, frame="_s1")
            sheet.alpha_composite(fr.resize((64 * scale, 64 * scale), Image.NEAREST), (x0 + 4, y0 + 6))
            sheet.alpha_composite(bk.resize((38 * scale, 38 * scale), Image.NEAREST), (x0 + 66 * scale, y0 + 24 * scale))
            draw.text((x0 + 12, y0 + cell_h - 28), label, fill=(246, 248, 255, 255), font=font_lbl)
        cur_y += ((len(items) + cols - 1) // cols) * cell_h
    return sheet


def preview(parts, pals):
    S, C, H, E = pals["skin"], pals["cloth"], pals["hair"], pals["eye"]
    def P(skin=1, hair=0, main=0, trim=2, eye=0):
        return {"skin": S[skin], "hair": H[hair], "eye": E[eye], "main": C[main], "trim": C[trim]}

    showcase = [
        ({"race": "human", "outfit": "tunic", "hair": "messy", "eyes": "normal", "mouth": "smile", "job": "warrior", "blush": True}, P(1, 1, 0, 2, 0)),
        ({"race": "elf", "outfit": "archer", "hair": "long", "eyes": "big", "mouth": "smile", "job": "archer"}, P(4, 2, 4, 1, 3)),
        ({"race": "dwarf", "beard": "full", "outfit": "knight", "hair": "shaggy", "eyes": "sharp", "mouth": "flat", "job": "knight", "hat": 5}, P(2, 3, 7, 2, 1)),
        ({"race": "beast", "beast": "cat", "outfit": "ninja", "hair": "spiky", "eyes": "happy", "mouth": "cat", "job": "archer", "acc": "scarf"}, P(0, 8, 11, 0, 7)),
        ({"race": "demon", "horns": "small", "outfit": "mage", "hair": "twintails", "eyes": "angry", "mouth": "grin", "job": "mage", "acc": "cape"}, P(6, 9, 9, 10, 6)),
        ({"race": "beast", "beast": "fox", "outfit": "priest", "hair": "bun", "eyes": "sleepy", "mouth": "o", "job": "priest", "acc": "flower", "blush": True}, P(1, 1, 3, 2, 2)),
        ({"race": "demon", "horns": "ram", "outfit": "knight", "hair": "sweep", "eyes": "sharp", "mouth": "smile", "job": "warrior", "acc": "wings"}, P(7, 7, 10, 2, 5)),
        ({"race": "human", "outfit": "archer", "hair": "ponytail", "eyes": "big", "mouth": "grin", "job": "archer", "acc": "glasses", "blush": True}, P(3, 2, 5, 6, 4)),
        ({"race": "beast", "beast": "wolf", "outfit": "tunic", "hair": "band", "eyes": "angry", "mouth": "flat", "job": "warrior", "acc": "eyepatch"}, P(2, 0, 1, 11, 6)),
        ({"race": "elf", "outfit": "mage", "hair": "bob", "eyes": "normal", "mouth": "o", "job": "mage", "hat": "dragon"}, P(5, 9, 8, 2, 8)),
    ]
    scale, cell = 3, 68
    sheet_rows = []

    def row(images, label_h=0):
        sheet_rows.append(images)

    row([compose(parts, s, p) for s, p in showcase])
    base_spec = {"race": "human", "outfit": "tunic", "hair": "short", "job": "warrior"}
    row([compose(parts, dict(base_spec, eyes=e), P()) for e in EYES])
    row([compose(parts, dict(base_spec, mouth=m, blush=(i % 2 == 0)), P()) for i, m in enumerate(MOUTHS)])
    hair_names = list(SHP.HAIR.keys())
    row([compose(parts, dict(base_spec, hair=h), P(1, i % len(H))) for i, h in enumerate(hair_names)])
    outfits = ["tunic", "knight", "archer", "ninja", "mage", "priest"]
    row([compose(parts, dict(base_spec, outfit=o), P(1, 0, (i * 2) % 12, (i * 2 + 5) % 12)) for i, o in enumerate(outfits)])
    races = [
        {"race": "human"}, {"race": "elf"}, {"race": "dwarf", "beard": "full"},
        {"race": "beast", "beast": "cat"}, {"race": "beast", "beast": "fox"}, {"race": "beast", "beast": "wolf"},
        {"race": "demon", "horns": "small"}, {"race": "demon", "horns": "ram"},
    ]
    row([compose(parts, dict(base_spec, **r), P(1 if r["race"] != "demon" else 5 + i % 3, 1)) for i, r in enumerate(races)])
    accs = [None, "glasses", "eyepatch", "scarf", "cape", "flower", "wings"]
    row([compose(parts, dict(base_spec, acc=a), P(1, 0, 7, 0)) for a in accs])
    # skin and cloth swatches drawn as tiny characters
    row([compose(parts, dict(base_spec), P(i, 0, 0, 2)) for i in range(len(S))])
    row([compose(parts, dict(base_spec), P(1, 0, i, (i + 6) % 12)) for i in range(12)])

    cols = max(len(r) for r in sheet_rows)
    pets = [parts["pet_" + n] for n in PETS]
    sheet = Image.new("RGBA", (cols * cell * scale, (len(sheet_rows) + 1) * cell * scale), (52, 63, 86, 255))
    for ry, imgs in enumerate(sheet_rows):
        for cx, im in enumerate(imgs):
            sheet.alpha_composite(im.resize((64 * scale, 64 * scale), Image.NEAREST), (cx * cell * scale + 2 * scale, ry * cell * scale + 2 * scale))
    for cx, im in enumerate(pets):
        pal = {}
        sheet.alpha_composite(apply(im, pal).resize((16 * scale * 2, 16 * scale * 2), Image.NEAREST),
                              (cx * cell * scale + 6 * scale, len(sheet_rows) * cell * scale + 8 * scale))
    return sheet
