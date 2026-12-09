"""Tests for tools/heroes/build_heroes.py.  Run: python -m unittest tools/heroes/test_build_heroes.py -v"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "avatar"))
import build_heroes as BH  # noqa: E402
from shade import KEYS6  # noqa: E402

MAGENTA = (255, 0, 255)
SKIN = (240, 196, 160)
HAIR = (120, 76, 36)
RED = (200, 40, 40)
LEGS = (60, 62, 74)
BLACK = (16, 14, 20)
KEYED = {tuple(c) for m in KEYS6.values() for c in m}


def figure(scale=1.0, dx=0, ponytail=False):
    """A simple hero on magenta (400x600 at scale 1): outlined head, hair cap, narrow neck, red body, legs.
    Neck rows 200..229 (20 px wide), feet on row 559. A 4-px blended magenta/red fringe rings the body."""
    w, h = 400, 600
    im = Image.new("RGB", (int(w * max(scale, 1)) + abs(dx) * 2, int(h * max(scale, 1))), MAGENTA)
    d = ImageDraw.Draw(im)
    s = lambda v: round(v * scale)  # noqa: E731
    ox = (im.width - s(w)) // 2 + dx
    oy = 0
    def box(x0, y0, x1, y1, c):
        d.rectangle([ox + s(x0), oy + s(y0), ox + s(x1) - 1, oy + s(y1) - 1], fill=c)
    box(126, 226, 274, 424, (227, 20, 147))           # anti-aliased fringe
    box(130, 230, 270, 420, RED)                       # body
    box(140, 420, 190, 560, LEGS)                      # legs
    box(210, 420, 260, 560, LEGS)
    box(190, 196, 210, 230, SKIN)                      # neck
    d.ellipse([ox + s(120), oy + s(40), ox + s(280) - 1, oy + s(200) - 1], fill=SKIN, outline=BLACK, width=max(1, s(14)))
    d.rectangle([ox + s(134), oy + s(50), ox + s(266) - 1, oy + s(92) - 1], fill=HAIR)   # hair cap
    if ponytail:
        box(262, 80, 300, 450, HAIR)                   # a tail from the head down past the shoulders
    return im


def _shift_jitter(im, dx=0, jitter=0):
    if not dx and not jitter:
        return im
    out = Image.new("RGBA", im.size)
    sp, dp = im.load(), out.load()
    for y in range(im.height):
        for x in range(im.width):
            nx = x + dx
            if 0 <= nx < im.width and sp[x, y][3]:
                r, g, b, a = sp[x, y]
                dp[nx, y] = (min(255, r + jitter), min(255, g + jitter), min(255, b + jitter), a)
    return out


def bald(dx=0, jitter=0):
    """64x64 normalised-style hero: skin head rows 8-26 with two dark pupils at rows 18-19, red body rows 27-58."""
    im = Image.new("RGBA", (64, 64))
    d = ImageDraw.Draw(im)
    d.rectangle([21, 7, 42, 26], fill=SKIN + (255,), outline=BLACK + (255,))
    d.rectangle([27, 18, 27, 19], fill=BLACK + (255,))
    d.rectangle([36, 18, 36, 19], fill=BLACK + (255,))
    d.rectangle([21, 27, 42, 46], fill=RED + (255,), outline=BLACK + (255,))
    d.rectangle([22, 47, 29, 58], fill=LEGS + (255,))
    d.rectangle([34, 47, 41, 58], fill=LEGS + (255,))
    return _shift_jitter(im, dx, jitter)


def with_hair(dx=0, jitter=0):
    """Same hero as bald() with a brown cap (rows 4-14, outlined) and a brown tail (x 44-47, rows 14-45)."""
    im = bald()
    d = ImageDraw.Draw(im)
    d.rectangle([20, 4, 43, 14], fill=HAIR + (255,), outline=BLACK + (255,))
    d.rectangle([44, 14, 47, 45], fill=HAIR + (255,))
    return _shift_jitter(im, dx, jitter)


def with_hair_pic():
    """Tall magenta-background picture matching figure(), with a contrasting blue cap and tail."""
    im = figure()
    d = ImageDraw.Draw(im)
    blue = (60, 120, 200)
    d.rectangle([110, 20, 290, 96], fill=blue, outline=BLACK, width=10)
    d.rectangle([85, 80, 128, 450], fill=blue)
    return im


def on_grid(im, k, noise=False):
    """A 64x64 hero drawn as pixel art on magenta, blown up k times (each pixel a k x k block), the way the owner
    makes heroes now. noise: the block borders get in-between colours, like an AI picture."""
    flat = Image.new("RGBA", im.size, MAGENTA + (255,))
    flat.alpha_composite(im)
    big = flat.convert("RGB").resize((im.width * k, im.height * k), Image.NEAREST)
    if noise:
        px = big.load()
        for y in range(0, big.height, k):
            for x in range(big.width):
                p, q = px[x, y], px[x, max(0, y - 1)]
                px[x, y] = tuple((a + b) // 2 for a, b in zip(p, q))
    return big


def read_sprites(js):
    import base64
    import io
    import re
    return {k: Image.open(io.BytesIO(base64.b64decode(v.split(",")[1]))).convert("RGBA")
            for k, v in re.findall(r'"(hero_[a-z0-9_]+)": "(data:image/png;base64,[^"]+)"', js)}


def opaque_rows(im):
    a = im.getchannel("A")
    return [y for y in range(im.height) if any(a.getpixel((x, y)) for x in range(im.width))]


def row_width(im, y):
    a = im.getchannel("A")
    xs = [x for x in range(im.width) if a.getpixel((x, y))]
    return (max(xs) - min(xs) + 1) if xs else 0, xs


class HeroBuilderTest(unittest.TestCase):
    def test_no_magenta_fringe(self):
        im = BH.key_out(figure())
        for p in im.getdata():
            if p[3]:
                self.assertFalse(p[0] > 200 and p[2] > 120 and p[1] < 80 and min(p[0], p[2]) - p[1] > 60, p)

    def test_normalised_rows(self):
        for sc, dx in ((0.5, -80), (1.3, 60)):
            n = BH.normalise(BH.key_out(figure(sc, dx)), None)
            self.assertEqual(n.size, (64, 64))
            rows = opaque_rows(n)
            self.assertEqual(rows[-1], 58, (sc, dx))
            self.assertIn(BH.find_neck(n), (26, 27, 28), (sc, dx))
            _, xs = row_width(n, 27)
            self.assertTrue(30 <= (min(xs) + max(xs)) / 2 <= 33, (sc, dx, xs))

    def test_neck_override(self):
        src = BH.key_out(figure())
        self.assertEqual(BH.find_neck(src), 229)                     # the guess: lowest of the narrow neck rows
        n = BH.normalise(src, 205)                                   # the owner says the neck is higher
        self.assertEqual(opaque_rows(n)[-1], 58)
        self.assertLessEqual(row_width(n, 27)[0], 4)                 # row 27 is now the neck (2 px), not shoulders
        self.assertLessEqual(row_width(n, 29)[0], 4)
        self.assertGreater(row_width(n, 20)[0], 10)                  # the head is above

    def test_split(self):
        n = BH.palettize(BH.normalise(BH.key_out(figure()), None))
        head, body = BH.split(n)
        self.assertTrue(all(y <= 26 for y in opaque_rows(head)))
        self.assertTrue(all(y >= 27 for y in opaque_rows(body)))
        both = Image.alpha_composite(body, head)
        self.assertEqual(list(both.getdata()), list(n.getdata()))

    def test_ponytail_stays_with_head(self):
        n = BH.palettize(BH.normalise(BH.key_out(figure(ponytail=True)), 229))
        head, body = BH.split(n)
        self.assertGreater(max(opaque_rows(head)), 35)               # the tail came along with the head
        hair_in_body = [p for p in body.getdata() if p[3] and abs(p[0] - HAIR[0]) < 30 and abs(p[1] - HAIR[1]) < 30 and abs(p[2] - HAIR[2]) < 30]
        self.assertEqual(hair_in_body, [])
        reds = [p for p in body.getdata() if p[3] and p[0] > 150 and p[1] < 90]
        self.assertGreater(len(reds), 50)

    def test_loose_bits_go_with_the_head(self):
        n = BH.palettize(BH.normalise(BH.key_out(figure()), None))
        px = n.load()
        px[60, 40] = (16, 14, 20, 255)                               # a stray dark speck of hair outline
        head, body = BH.split(n)
        self.assertEqual(body.getpixel((60, 40))[3], 0)
        self.assertEqual(head.getpixel((60, 40))[3], 255)

    def test_outline_stays_fixed(self):
        n = BH.palettize(BH.normalise(BH.key_out(figure()), None))
        head, _ = BH.split(n)
        k = BH.to_keys(head, "head", None)
        darks = [(x, y) for y in range(64) for x in range(64) if head.getpixel((x, y))[3] and max(head.getpixel((x, y))[:3]) < 46]
        self.assertTrue(darks)
        for xy in darks:
            self.assertNotIn(k.getpixel(xy)[:3], KEYED)
        face = k.getpixel((31, 20))[:3]
        self.assertIn(face, {tuple(c) for c in KEYS6["skin"]})

    def test_override_colors(self):
        n = BH.palettize(BH.normalise(BH.key_out(figure()), None))
        _, body = BH.split(n)
        k = BH.to_keys(body, "body", {"main": [[200, 40, 40]]})
        self.assertIn(k.getpixel((31, 40))[:3], {tuple(c) for c in KEYS6["main"]})

    def test_red_cloth_and_brown_leather_differ(self):
        self.assertFalse(BH.hue_near((188, 50, 49), (115, 69, 52)))   # red shirt vs brown belt: not one material
        self.assertTrue(BH.hue_near((188, 50, 49), (107, 25, 38)))    # light and dark red: one material

    def test_hair_is_one_colour_group(self):
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 0, 44, 10], fill=(241, 206, 107, 255))          # blond hair, most common
        d.rectangle([20, 11, 44, 12], fill=(104, 67, 53, 255))           # brown band / outline
        self.assertEqual(BH.hair_colors(im), [(241, 206, 107)])
        self.assertTrue(BH.is_hair((206, 167, 90), BH.hair_colors(im)))  # a darker gold strand is hair too
        self.assertFalse(BH.is_hair((104, 67, 53), BH.hair_colors(im)))

    def test_blond_shadow_is_not_skin(self):
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 0, 44, 11], fill=(245, 211, 108, 255))          # blond hair
        d.rectangle([20, 12, 22, 26], fill=(225, 187, 99, 255))          # hair shadow beside the face
        d.rectangle([24, 12, 40, 26], fill=(245, 186, 149, 255))         # the face
        face = BH.face_color(im)
        self.assertEqual(face, (245, 186, 149))
        m = BH.materials(im, "head", None, face)
        self.assertEqual(m[(245, 186, 149)], "skin")
        self.assertEqual(m.get((225, 187, 99)), "hair")

    def test_override_takes_the_colour_group(self):
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 27, 44, 40], fill=(104, 67, 53, 255))           # brown armour (most common)
        d.rectangle([20, 41, 44, 45], fill=(107, 141, 76, 255))          # green tunic
        d.rectangle([20, 46, 44, 48], fill=(85, 97, 62, 255))            # green tunic, shadow
        m = BH.materials(im, "body", {"main": [[107, 141, 76]], "trim": []})
        self.assertEqual(m.get((107, 141, 76)), "main")
        self.assertEqual(m.get((85, 97, 62)), "main")
        self.assertIsNone(m.get((104, 67, 53)))                          # the armour stays a fixed colour

    def test_neck_of_a_big_head(self):
        im = Image.new("RGBA", (60, 100))
        d = ImageDraw.Draw(im)
        d.rectangle([15, 0, 44, 44], fill=(240, 196, 160, 255))         # chibi head: the neck is at 45% of the height
        d.rectangle([27, 45, 32, 47], fill=(240, 196, 160, 255))
        d.rectangle([15, 48, 44, 99], fill=(200, 40, 40, 255))
        self.assertIn(BH.find_neck(im), (45, 46, 47))

    def test_override_skips_the_other_piece(self):
        im = Image.new("RGBA", (64, 64))
        ImageDraw.Draw(im).rectangle([20, 0, 44, 11], fill=(245, 211, 108, 255))   # blond hair
        ImageDraw.Draw(im).rectangle([24, 14, 40, 15], fill=(107, 141, 76, 255))   # green eyes on a head
        self.assertIsNone(BH.materials(im, "head", {"main": [[107, 141, 76]]}).get((107, 141, 76)))

    def test_long_hair_does_not_shift_the_hero(self):
        n = BH.normalise(BH.key_out(figure(ponytail=True)), 229)
        _, xs = row_width(n, 56)                                     # the legs
        self.assertTrue(31 <= (min(xs) + max(xs) + 1) / 2 <= 33, xs)

    def test_skin_only_next_to_real_skin(self):
        face, armour = (245, 186, 149), (182, 126, 88)              # tan armour shares the skin shadow colour
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 30, 44, 38], fill=armour + (255,))          # armour plate, far from any skin
        d.rectangle([40, 42, 43, 44], fill=face + (255,))            # a hand
        d.rectangle([44, 42, 44, 44], fill=armour + (255,))          # its shadow
        k = BH.to_keys(im, "body", None, face).load()
        skin = {tuple(c) for c in KEYS6["skin"]}
        self.assertIn(k[41, 43][:3], skin)
        self.assertIn(k[44, 43][:3], skin)
        self.assertEqual(k[30, 34][:3], armour)

    def test_weapon_handle_in_the_hand(self):
        im = Image.new("RGB", (300, 700), MAGENTA)
        d = ImageDraw.Draw(im)
        d.rectangle([140, 50, 160, 500], fill=(160, 170, 180))      # blade
        d.rectangle([90, 500, 210, 520], fill=(230, 190, 40))        # cross-guard
        d.rectangle([140, 520, 160, 640], fill=(110, 70, 40))        # grip
        w = BH.weapon(BH.key_out(im), "warrior", {"angle": 0})
        self.assertEqual(w.size, (64, 64))
        hx, hy = int(BH.HAND[0]), int(BH.HAND[1])
        near = [w.getpixel((hx + dx, hy + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
        self.assertTrue(any(c[3] and abs(c[0] - 110) < 30 and abs(c[2] - 40) < 30 for c in near), near)  # grip on the hand
        self.assertTrue(any(w.getpixel((hx, y))[3] for y in range(0, hy - 10)))      # the blade points up
        tilted = BH.weapon(BH.key_out(im), "warrior", {"angle": -40})
        top = min(y for y in range(64) for x in range(64) if tilted.getpixel((x, y))[3])
        tip_x = [x for x in range(64) if tilted.getpixel((x, top))[3]]
        self.assertGreater(min(tip_x), hx)                                           # tilted: tip leans out to the right

    def bow(self):
        im = Image.new("RGB", (300, 700), MAGENTA)
        d = ImageDraw.Draw(im)
        d.rectangle([100, 20, 103, 680], fill=(249, 198, 208))     # thin pale string on the left (real colours)
        d.rectangle([99, 20, 99, 680], fill=(255, 181, 232))       # its edges, blended with the magenta
        d.rectangle([104, 20, 104, 680], fill=(243, 134, 216))
        d.rectangle([180, 20, 205, 680], fill=(150, 95, 50))       # the bow's wood, grip in the middle
        return BH.key_out(im)

    def test_bow_grip_is_on_the_wood(self):
        gx, gy = BH.weapon_grip(self.bow())
        self.assertTrue(180 <= gx <= 206, gx)
        self.assertTrue(330 <= gy <= 370, gy)

    def test_thin_string_survives(self):
        w = BH.weapon(self.bow(), "archer", {"angle": 0})
        light = [w.getpixel((x, y)) for y in range(64) for x in range(64)
                 if w.getpixel((x, y))[3] and BH.lum(w.getpixel((x, y))) > 170]
        self.assertGreater(len(light), 15)                          # a visible string line, not gone
        pink = [p for p in w.getdata() if p[3] and min(p[0], p[2]) - p[1] > 8]
        self.assertEqual(pink, [])                                  # and not pink
        self.assertTrue(all(p[2] < p[1] for p in light), light[:4])  # cream, not salmon

    def test_build_writes_weapons(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            (t / "heroes.json").write_text('{"faces": [], "hair": [], "bodies": []}', encoding="utf-8")
            (t / "weapons").mkdir()
            im = Image.new("RGB", (100, 400), MAGENTA)
            ImageDraw.Draw(im).rectangle([45, 20, 55, 380], fill=(150, 100, 60))
            im.save(t / "weapons" / "archer_bow.png")
            BH.build(t, t / "h.js", None, t / "weapons")
            js = (t / "h.js").read_text(encoding="utf-8")
            self.assertIn("hero_weapon_archer_bow", js)
            self.assertIn('"hand": [', js)

    def test_stray_shades_join_their_colour(self):
        hair, deep, face, iris = (110, 65, 47), (55, 24, 32), (251, 194, 156), (107, 141, 76)
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([16, 2, 47, 12], fill=hair + (255,))
        for x in (20, 26, 33, 40):
            d.point((x, 7), fill=deep + (255,))                     # the hair's darkest strands
        d.rectangle([20, 13, 43, 26], fill=face + (255,))
        d.rectangle([27, 18, 28, 18], fill=iris + (255,))            # an eye in the face
        k = BH.to_keys(im, "head", None, face).load()
        hair_keys, skin_keys = {tuple(c) for c in KEYS6["hair"]}, {tuple(c) for c in KEYS6["skin"]}
        for x in (20, 26, 33, 40):
            self.assertIn(k[x, 7][:3], hair_keys)
        self.assertEqual(k[27, 18][:3], iris)                        # the eye stays its own colour
        self.assertIn(k[22, 20][:3], skin_keys)

    def test_lashes_under_the_bangs_stay_out_of_the_hair(self):
        hair, lash, face, pupil = (110, 65, 47), (76, 43, 38), (251, 194, 156), (16, 14, 20)   # boy_spiky's real colours
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([16, 2, 47, 14], fill=hair + (255,))             # bangs down to row 14
        d.rectangle([20, 15, 43, 26], fill=face + (255,))
        d.rectangle([30, 13, 31, 14], fill=pupil + (255,))           # a dark strand in the bangs is no pupil
        d.rectangle([26, 15, 29, 15], fill=lash + (255,))            # lashes right under the bangs (same colour as deep hair)
        d.rectangle([27, 16, 28, 17], fill=pupil + (255,))
        d.point((24, 24), fill=hair + (255,))                        # jaw shading in the hair's colour, touching skin
        d.point((21, 20), fill=(214, 150, 120, 255))                 # cheek shading at the face edge
        d.point((42, 21), fill=(144, 94, 76, 255))                   # cheek shadow that matches the hair's colours
        k = BH.to_keys(im, "head", None, face).load()
        hair_keys, skin_keys = {tuple(c) for c in KEYS6["hair"]}, {tuple(c) for c in KEYS6["skin"]}
        self.assertTrue(all(k[x, 15][:3] not in hair_keys for x in range(26, 30)), [k[x, 15] for x in range(26, 30)])
        self.assertIn(k[21, 20][:3], skin_keys)
        self.assertIn(k[42, 21][:3], skin_keys)
        self.assertIn(k[24, 24][:3], skin_keys)
        self.assertIn(k[30, 12][:3], hair_keys)                      # the bangs around the dark strand stay hair
        ImageDraw.Draw(im).point((19, 20), fill=(122, 76, 59, 255))  # a mid-brown sideburn strand touching the face
        k = BH.to_keys(im, "head", None, face).load()
        self.assertIn(k[19, 20][:3], hair_keys)

    def test_blond_hair_dark_bands_join_the_hair(self):
        blond, band, face = (245, 211, 108), (97, 59, 51), (245, 186, 149)   # pixel art shifts deep hair shades to red-brown
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([16, 2, 47, 14], fill=blond + (255,))
        d.rectangle([24, 6, 33, 8], fill=band + (255,))              # a 3-px band of deep shade inside the hair
        d.rectangle([20, 15, 43, 26], fill=face + (255,))
        k = BH.to_keys(im, "head", None, face).load()
        hair_keys = {tuple(c) for c in KEYS6["hair"]}
        self.assertTrue(all(k[x, y][:3] in hair_keys for x in range(24, 34) for y in range(6, 9)))

    def test_shirt_folds_join_the_shirt(self):
        shirt, fold, belt = (188, 50, 49), (55, 24, 32), (115, 69, 52)
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 28, 44, 45], fill=shirt + (255,))
        d.rectangle([20, 38, 44, 40], fill=belt + (255,))           # a 3-px belt stays leather
        for x in (24, 30, 36):
            d.point((x, 32), fill=fold + (255,))
        k = BH.to_keys(im, "body", {"trim": []}, None).load()      # like boy_spiky: the belt is fixed leather
        main = {tuple(c) for c in KEYS6["main"]}
        for x in (24, 30, 36):
            self.assertIn(k[x, 32][:3], main)
        self.assertEqual(k[30, 39][:3], belt)

    def test_shadow_under_the_feet(self):
        sh = BH.shadow()
        rows = [y for y in range(64) if any(sh.getpixel((x, y))[3] for x in range(64))]
        self.assertLessEqual(abs((rows[0] + rows[-1] + 1) / 2 - (BH.FEET + 0.5)), 0.6, rows)   # the feet sit in its middle

    def test_build_writes_bundle(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            figure().save(t / "a.png")
            figure(ponytail=True).save(t / "b.png")
            with_hair_pic().save(t / "h1.png")
            (t / "heroes.json").write_text(json.dumps({
                "faces": [
                    {"id": "a", "file": "a.png", "label": "ชาย", "gender": "m"},
                    {"id": "b", "file": "b.png", "label": "หญิง", "gender": "f", "neck": 229},
                ],
                "hair": [
                    {"id": "b_own", "face": "b"},
                    {"id": "a_h1", "face": "a", "file": "h1.png"},
                ],
                "bodies": [
                    {"id": "a", "file": "a.png", "job": "warrior"},
                    {"id": "b", "file": "b.png", "job": "archer", "neck": 229},
                ],
            }), encoding="utf-8")
            out = t / "hero-sprites.js"
            BH.build(t, out, t / "preview.png")
            js = out.read_text(encoding="utf-8")
            for name in ("hero_face_a", "hero_face_b", "hero_hairb_b_own", "hero_hairf_a_h1", "hero_hairb_a_h1",
                         "hero_body_b", "hero_shadow", "window.DH.HEROES"):
                self.assertIn(name, js)
            self.assertTrue((t / "preview.png").exists())

    def test_build_with_no_heroes(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            (t / "heroes.json").write_text('{"faces": [], "hair": [], "bodies": []}', encoding="utf-8")
            BH.build(t, t / "h.js", None)
            js = (t / "h.js").read_text(encoding="utf-8")
            self.assertIn('"faces": []', js)
            self.assertIn("hero_shadow", js)

    def test_hair_aligned_to_base(self):
        self.assertEqual(BH.align(bald(), with_hair(dx=1)), (-1, 0))

    def test_face_stays_out_of_hair(self):
        front, _ = BH.hair_layers(bald(), with_hair())
        for y in range(5, 14):
            for x in range(21, 43):
                self.assertTrue(front.getpixel((x, y))[3], (x, y))
        for y in range(15, 27):
            for x in range(22, 42):
                self.assertEqual(front.getpixel((x, y))[3], 0, (x, y))

    def test_redrawn_face_bits_stay_out_of_hair(self):
        # Gemini redraws the face too: a brow 1 px off touches the bangs but is no hair (it would turn hair-coloured)
        brow = (150, 110, 120)
        base, pic = bald(), with_hair()
        base.putpixel((28, 15), brow + (255,))
        pic.putpixel((29, 15), brow + (255,))
        front, _ = BH.hair_layers(base, pic)
        self.assertEqual(front.getpixel((29, 15))[3], 0)
        self.assertTrue(front.getpixel((29, 14))[3])                 # the bangs right above stay

    def test_holes_inside_the_hair_are_filled(self):
        # hair the same colour as the bald head under it (its brown outline) is still hair when hair surrounds it
        base, pic = bald(), with_hair()
        base.putpixel((30, 9), HAIR + (255,))
        front, _ = BH.hair_layers(base, pic)
        self.assertTrue(front.getpixel((30, 9))[3])
        self.assertEqual(front.getpixel((30, 20))[3], 0)               # the open face below stays out

    def test_light_hair_edge_close_to_the_scalp_is_hair(self):
        # light hair differs from the scalp under it by less than DIFF: a hair-coloured pixel next to the hair is hair
        base, pic = bald(), with_hair()
        base.putpixel((30, 15), (150, 110, 70, 255))
        pic.putpixel((30, 15), HAIR + (255,))
        front, _ = BH.hair_layers(base, pic)
        self.assertTrue(front.getpixel((30, 15))[3])

    def test_face_redrawn_two_px_off_stays_out_of_hair(self):
        mouth = (120, 60, 70)
        base, pic = bald(), with_hair()
        for x in range(26, 32):
            base.putpixel((x, 17), mouth + (255,))
            pic.putpixel((x + 2, 15), mouth + (255,))              # moved 2 px, touching the bangs
        front, _ = BH.hair_layers(base, pic)
        self.assertEqual([x for x in range(28, 34) if front.getpixel((x, 15))[3]], [])

    def test_tail_goes_behind(self):
        front, back = BH.hair_layers(bald(), with_hair())
        for y in range(27, 46):
            for x in range(44, 48):
                self.assertTrue(back.getpixel((x, y))[3], (x, y))
                self.assertEqual(front.getpixel((x, y))[3], 0, (x, y))

    def test_jitter_is_not_hair(self):
        front, back = BH.hair_layers(bald(), with_hair(jitter=20))
        for layer in (front, back):
            reds = [p for p in layer.getdata() if p[3] and p[0] > 150 and p[1] < 90]
            self.assertEqual(reds, [])

    def test_build_faces_hair_bodies(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            (t / "faces").mkdir()
            (t / "hair").mkdir()
            figure(ponytail=True).save(t / "faces" / "f1.png")
            with_hair_pic().save(t / "hair" / "h_file.png")
            figure().save(t / "body1.png")
            (t / "heroes.json").write_text(json.dumps({
                "faces": [{"id": "f1", "file": "faces/f1.png", "label": "หญิง", "gender": "f", "neck": 229}],
                "hair": [
                    {"id": "f1_own", "face": "f1"},
                    {"id": "f1_alt", "face": "f1", "file": "hair/h_file.png", "neck": 229},
                ],
                "bodies": [{"id": "b1", "file": "body1.png", "job": "warrior"},
                           {"id": "b2", "file": "body1.png", "job": "", "gender": "f"}],
            }), encoding="utf-8")
            out = t / "h.js"
            BH.build(t, out, t / "preview.png")
            js = out.read_text(encoding="utf-8")
            self.assertIn('{"id": "b2", "job": "", "gender": "f"}', js)     # a uniform for one gender only
            self.assertIn('{"id": "b1", "job": "warrior"}', js)
            for k in ("hero_face_f1", "hero_hairb_f1_own", "hero_hairf_f1_alt", "hero_hairb_f1_alt", "hero_body_b1"):
                self.assertIn(k, js)
            for k in ('"faces"', '"hair"', '"bodies"'):
                self.assertIn(k, js)
            self.assertTrue((t / "preview.png").exists())

    def test_near_same_skin_shades_share_a_level(self):
        # the palette keeps several almost equal skin colours on a big bald scalp: they must not become 3 levels
        face, shades = (252, 190, 147), [(252, 190, 147), (250, 191, 148), (251, 190, 148), (250, 188, 147)]
        im = Image.new("RGBA", (64, 64))
        px = im.load()
        for y in range(6, 27):
            for x in range(20, 44):
                px[x, y] = shades[(x + 2 * y) % 4] + (255,)
        for y in range(6, 27):
            px[19, y] = px[44, y] = (182, 129, 110, 255)            # shaded edge
        k = BH.to_keys(im, "head", {"hair": []}, face).load()
        self.assertEqual(len({k[x, y] for y in range(6, 27) for x in range(20, 44)}), 1)
        self.assertNotEqual(k[19, 10], k[30, 10])

    def _layer(self, colors):
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        for i, c in enumerate(colors):
            d.rectangle([20 + 4 * i, 6, 23 + 4 * i, 14], fill=c + (255,))
        d.rectangle([18, 5, 19, 14], fill=(30, 10, 30, 255))          # outline
        return im

    def test_hair_layer_is_all_hair(self):
        # every shade of a hairstyle picture recolours, even the dull browns far from the main hair colour
        face = (252, 190, 147)
        k = BH.key_hair(self._layer([(141, 71, 36), (141, 71, 36), (129, 88, 80), (79, 40, 36)]), None, face, {}).load()
        hair_keys = {tuple(c) for c in KEYS6["hair"]}
        for x in (21, 29, 33):
            self.assertIn(k[x, 10][:3], hair_keys)
        self.assertEqual(k[18, 10][:3], (30, 10, 30))                  # the outline stays

    def test_hair_colour_is_the_middle_shade(self):
        # a picture with a big highlight: the player's colour goes on the middle shade (by pixel count), so the
        # hair does not come out paler than the colour the player picked
        face = (252, 190, 147)
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 4, 43, 9], fill=(200, 150, 90, 255))        # highlight: the most common shade (144 px)
        d.rectangle([20, 10, 43, 13], fill=(150, 100, 50, 255))      # mid (96 px)
        d.rectangle([20, 14, 43, 17], fill=(110, 70, 35, 255))       # shadow (96 px)
        k = BH.key_hair(im, None, face, {}).load()
        self.assertEqual(k[30, 11][:3], tuple(KEYS6["hair"][2]))
        self.assertEqual(k[30, 5][:3], tuple(KEYS6["hair"][1]))

    def test_hair_layer_fixed_colours_stay(self):
        face = (252, 190, 147)
        k = BH.key_hair(self._layer([(141, 71, 36), (141, 71, 36), (156, 29, 39), (123, 21, 36)]),
                        {"fixed": [[156, 29, 39]]}, face, {}).load()
        self.assertEqual(k[29, 10][:3], (156, 29, 39))                 # a red headband keeps its colour
        self.assertEqual(k[33, 10][:3], (123, 21, 36))
        self.assertIn(k[21, 10][:3], {tuple(c) for c in KEYS6["hair"]})

    def test_hair_layer_skin_shading_follows_the_skin(self):
        face, shade = (252, 190, 147), (189, 138, 119)
        skin_lv = {(252, 190, 147): 2, (232, 173, 139): 3, (182, 129, 110): 4}
        k = BH.key_hair(self._layer([(141, 71, 36), (141, 71, 36), shade]), None, face, skin_lv).load()
        self.assertEqual(k[31, 10][:3], tuple(KEYS6["skin"][4]))       # at the edge, where the face shows: nearest face shade

    def test_light_strand_inside_the_hair_stays_hair(self):
        # a highlight of skin-like colour with hair all around is hair, not a hole showing skin
        face, hl = (252, 190, 147), (189, 138, 119)
        im = Image.new("RGBA", (64, 64))
        ImageDraw.Draw(im).rectangle([20, 4, 40, 14], fill=(141, 71, 36, 255))
        im.putpixel((30, 9), hl + (255,))
        k = BH.key_hair(im, None, face, {(252, 190, 147): 2, (182, 129, 110): 4}).load()
        self.assertIn(k[30, 9][:3], {tuple(c) for c in KEYS6["hair"]})

    def test_blond_hair_layer_stays_hair(self):
        face, blond = (252, 190, 147), (245, 211, 108)
        k = BH.key_hair(self._layer([blond, blond, (225, 187, 99)]), None, face, {(252, 190, 147): 2}).load()
        self.assertIn(k[21, 10][:3], {tuple(c) for c in KEYS6["hair"]})

    def test_pixel_grid_found(self):
        # a picture drawn on the game's 64 grid (any clean block size) is read 1:1; a normal picture is not
        self.assertEqual(BH.native_grid(on_grid(bald(), 10)), 10)
        self.assertEqual(BH.native_grid(on_grid(bald(), 16, noise=True)), 16)
        self.assertEqual(BH.native_grid(on_grid(bald(), 1)), 1)
        self.assertIsNone(BH.native_grid(figure()))
        smooth = Image.new("RGB", (640, 640))
        smooth.putdata([(x % 256, y % 256, (x * y) % 256) for y in range(640) for x in range(640)])
        self.assertIsNone(BH.native_grid(smooth))

    def test_grid_picture_read_one_to_one(self):
        # every block becomes exactly its own pixel: no shrinking blur, nothing moved
        want = bald()
        got = BH.key_out(BH.from_grid(on_grid(want, 10, noise=True), 10))
        self.assertEqual(list(got.getdata()), [p if p[3] else (0, 0, 0, 0) for p in want.getdata()])

    def test_build_reads_grid_pictures(self):
        # faces, hair and bodies drawn on the 64 grid keep every pixel where it was drawn: eye whites stay
        face = bald()
        face.putpixel((26, 19), (255, 255, 255, 255))
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            on_grid(face, 8).save(t / "f.png")
            on_grid(with_hair(), 8).save(t / "h.png")
            on_grid(bald(), 8).save(t / "b.png")
            (t / "heroes.json").write_text(json.dumps({
                "faces": [{"id": "f", "file": "f.png", "label": "ชาย", "gender": "m"}],
                "hair": [{"id": "h", "face": "f", "file": "h.png"}],
                "bodies": [{"id": "b", "file": "b.png", "job": "warrior"}],
            }), encoding="utf-8")
            BH.build(t, t / "h.js")
            spr = read_sprites((t / "h.js").read_text(encoding="utf-8"))
        f = spr["hero_face_f"]
        self.assertEqual(f.getpixel((26, 19)), (255, 255, 255, 255))
        self.assertEqual(f.getpixel((27, 18)), BLACK + (255,))
        self.assertEqual(opaque_rows(f)[0], 7)
        self.assertEqual(opaque_rows(spr["hero_hairf_h"])[0], 4)
        self.assertEqual(opaque_rows(spr["hero_body_b"])[-1], 58)

    def test_palette_keeps_small_eye_whites(self):
        # eye whites are only 2-4 pixels on the 64 grid: cutting to 32 colours must not melt them into the skin
        im = Image.new("RGBA", (64, 64))
        px = im.load()
        for y in range(64):
            for x in range(64):
                px[x, y] = (150 + x + (y % 8) * 4, 110 + x, 80 + y, 255)   # many skin-like shades
        px[26, 21] = px[37, 21] = (225, 215, 211, 255)                     # eye whites
        out = BH.palettize(im).load()
        self.assertLessEqual(BH.dist(out[26, 21][:3], (225, 215, 211)), 10)
        self.assertLessEqual(BH.dist(out[37, 21][:3], (225, 215, 211)), 10)

    def test_light_face_shading_stays_light(self):
        # soft eyebrows and eye shadows a little darker than the face must stay near the face colour: counting
        # shade steps turned them into the darkest skin key, so a pale face got grey rings round the eyes
        face = (240, 190, 150)
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([20, 8, 43, 26], fill=face + (255,))
        d.rectangle([22, 16, 25, 16], fill=(232, 182, 142, 255))      # 4% darker
        d.rectangle([22, 17, 25, 17], fill=(222, 172, 132, 255))      # 9% darker
        d.rectangle([22, 18, 25, 18], fill=(210, 160, 120, 255))      # 15% darker: one step, not three
        k = BH.to_keys(im, "head", {"hair": []}, face).load()
        self.assertEqual(k[23, 16][:3], tuple(KEYS6["skin"][2]))
        self.assertEqual(k[23, 17][:3], tuple(KEYS6["skin"][2]))
        self.assertEqual(k[23, 18][:3], tuple(KEYS6["skin"][3]))

    def test_body_skin_level_follows_the_face(self):
        # arms of the face's colour are level 2 even when darker arm shading has more pixels in the body piece
        face = (250, 185, 144)
        im = Image.new("RGBA", (64, 64))
        d = ImageDraw.Draw(im)
        d.rectangle([14, 30, 17, 44], fill=(214, 159, 133, 255))      # shaded arm: 60 px
        d.rectangle([18, 30, 19, 44], fill=face + (255,))              # lit arm: 30 px
        d.rectangle([24, 30, 40, 44], fill=(60, 90, 200, 255))         # shirt
        k = BH.to_keys(im, "body", {"trim": []}, face).load()
        self.assertEqual(k[18, 35][:3], tuple(KEYS6["skin"][2]))

    def test_hair_and_bodies_use_the_face_neck(self):
        # Gemini keeps the hero in place across pictures, but long hair fools the neck guess: hair pictures use
        # their face's neck and bodies the first face's neck, unless their own entry sets one.
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            (t / "faces").mkdir()
            (t / "hair").mkdir()
            figure().save(t / "faces" / "f1.png")
            with_hair_pic().save(t / "hair" / "h1.png")
            figure().save(t / "body1.png")
            figure().save(t / "body2.png")
            (t / "heroes.json").write_text(json.dumps({
                "faces": [{"id": "f1", "file": "faces/f1.png", "gender": "m"}],
                "hair": [{"id": "h1", "face": "f1", "file": "hair/h1.png"}],
                "bodies": [{"id": "b1", "file": "body1.png", "job": "warrior"},
                           {"id": "b2", "file": "body2.png", "job": "mage", "neck": 200}],
            }), encoding="utf-8")
            calls, real = [], BH.normalise
            BH.normalise = lambda im, neck=None: calls.append(neck) or real(im, neck)
            try:
                BH.build(t, t / "h.js")
            finally:
                BH.normalise = real
            face_neck = BH.find_neck(BH.key_out(figure()))
            self.assertEqual(calls, [None, face_neck, face_neck, 200])


# ------------------------------------------------------------------ walking sheets (art/heroes/sheets/modular)
OUT = (20, 14, 20)
TAN = (244, 156, 102)          # the base's skin
TAN_SH = (198, 110, 84)        # its shadow (the far arm is drawn only in this)
EYE = (24, 28, 56)
BRIEFS = (216, 222, 232)
GREY = (146, 150, 158)         # hair is drawn grey and tinted in the game
GREY_SH = (88, 92, 100)
VEST, VEST_SH, VEST_HI = (186, 46, 44), (132, 28, 32), (226, 74, 64)
BELT = (112, 68, 42)
TROUSERS = (54, 54, 60)
DIRS = "fbrl"


def sheet(draw, cols=3, rows=4):
    """A sheet of 64x64 cells; draw(d, ox, oy, row, col) paints one cell."""
    im = Image.new("RGBA", (64 * cols, 64 * rows))
    d = ImageDraw.Draw(im)
    for r in range(rows):
        for c in range(cols):
            draw(d, c * 64, r * 64, r, c)
    return im


def sheet_set(t):
    """A tiny modular hero in folder t: body, arms, a hair strip and one outfit; returns the heroes.json dict."""
    def body(d, ox, oy, r, c):
        lift = 1 if (r == 0 and c != 1) else 0                               # front step frames dip 1 px
        d.rectangle([ox + 22, oy + 18 + lift, ox + 41, oy + 36 + lift], fill=TAN + (255,), outline=OUT + (255,))
        d.point([(ox + 27, oy + 28 + lift), (ox + 36, oy + 28 + lift)], fill=EYE + (255,))
        d.rectangle([ox + 24, oy + 37, ox + 39, oy + 50], fill=TAN + (255,), outline=OUT + (255,))
        d.rectangle([ox + 25, oy + 47, ox + 38, oy + 50], fill=BRIEFS + (255,))
        d.rectangle([ox + 25, oy + 51, ox + 30, oy + 58], fill=TAN_SH + (255,))
        d.rectangle([ox + 33, oy + 51, ox + 38, oy + 58 - (2 if c == 0 else 0)], fill=TAN_SH + (255,))

    def arms_back(d, ox, oy, r, c):
        d.rectangle([ox + 20, oy + 39, ox + 22, oy + 47], fill=TAN_SH + (255,))

    def arms_front(d, ox, oy, r, c):
        d.rectangle([ox + 40, oy + 39, ox + 42, oy + 48], fill=TAN + (255,), outline=OUT + (255,))

    def hair(d, ox, oy, r, c):
        d.rectangle([ox + 21, oy + 15, ox + 42, oy + 22], fill=GREY + (255,), outline=OUT + (255,))
        d.rectangle([ox + 23, oy + 16, ox + 40, oy + 17], fill=GREY_SH + (255,))

    def shirt(d, ox, oy, r, c):
        d.rectangle([ox + 24, oy + 37, ox + 39, oy + 46], fill=VEST + (255,), outline=OUT + (255,))
        d.rectangle([ox + 25, oy + 38, ox + 38, oy + 39], fill=VEST_HI + (255,))
        d.rectangle([ox + 25, oy + 42, ox + 38, oy + 43], fill=VEST_SH + (255,))
        d.rectangle([ox + 25, oy + 45, ox + 38, oy + 45], fill=BELT + (255,))

    def pants(d, ox, oy, r, c):
        d.rectangle([ox + 25, oy + 47, ox + 38, oy + 58], fill=TROUSERS + (255,))

    def sleeves(d, ox, oy, r, c):
        d.rectangle([ox + 40, oy + 39, ox + 42, oy + 41], fill=VEST_HI + (255,))

    sheet(body).save(t / "body.png")
    sheet(arms_back).save(t / "ab.png")
    sheet(arms_front).save(t / "af.png")
    sheet(hair, 4, 1).save(t / "hair.png")
    sheet(shirt, 4, 1).save(t / "shirt.png")
    sheet(pants).save(t / "pants.png")
    sheet(sleeves).save(t / "sf.png")
    return {"faces": [], "hair": [], "bodies": [], "sheets": {
        "bases": [{"id": "mb", "label": "ชาย", "gender": "m", "body": "body.png", "arms_back": "ab.png",
                   "arms_front": "af.png", "hand": [41.5, 48], "step_dy": {"f": [1, 0, 1]}}],
        "hair": [{"id": "mb_spiky", "base": "mb", "file": "hair.png"}],
        "outfits": [{"id": "m_vest", "job": "warrior", "shirt": "shirt.png", "pants": "pants.png",
                     "sleeves_front": "sf.png"}]}}


def build_sheets(spec_fn=None):
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        spec = sheet_set(t)
        if spec_fn:
            spec_fn(spec)
        (t / "heroes.json").write_text(json.dumps(spec), encoding="utf-8")
        BH.build(t, t / "h.js")
        js = (t / "h.js").read_text(encoding="utf-8")
    import re
    heroes = json.loads(re.search(r"window.DH.HEROES = (\{.*\});", js).group(1))
    return read_sprites(js), heroes


class SheetHeroTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.spr, cls.heroes = build_sheets()

    def test_every_layer_has_three_walk_frames_per_direction(self):
        for code, pid in (("bd", "mb"), ("ab", "mb"), ("af", "mb"), ("hr", "mb_spiky"), ("sh", "m_vest"),
                          ("pt", "m_vest"), ("sf", "m_vest")):
            for d in DIRS:
                for suffix in ("", "_s1", "_s2"):
                    name = "hero_s_%s_%s_%s%s" % (code, pid, d, suffix)
                    self.assertIn(name, self.spr)
                    self.assertEqual(self.spr[name].size, (64, 64))
        self.assertNotIn("hero_s_sb_m_vest_f", self.spr)          # no back sleeves in this outfit: no layer

    def test_walk_frames_come_from_the_right_cells(self):
        # the left step (column 0) of the front row has the shorter right leg: its lowest skin row is 56, not 58
        legs = lambda im: max(y for y in range(64) if im.getpixel((35, y))[3])  # noqa: E731
        self.assertEqual(legs(self.spr["hero_s_bd_mb_f_s1"]), 56)
        self.assertEqual(legs(self.spr["hero_s_bd_mb_f"]), 58)
        self.assertEqual(legs(self.spr["hero_s_bd_mb_f_s2"]), 58)

    def test_hair_and_shirt_follow_the_front_step_dip(self):
        top = lambda im: opaque_rows(im)[0]  # noqa: E731
        self.assertEqual(top(self.spr["hero_s_hr_mb_spiky_f"]), 15)
        self.assertEqual(top(self.spr["hero_s_hr_mb_spiky_f_s1"]), 16)
        self.assertEqual(top(self.spr["hero_s_hr_mb_spiky_f_s2"]), 16)
        self.assertEqual(top(self.spr["hero_s_hr_mb_spiky_b_s1"]), 15)
        self.assertEqual(top(self.spr["hero_s_sh_m_vest_f_s1"]), 38)
        self.assertEqual(top(self.spr["hero_s_sh_m_vest_r_s1"]), 37)

    def test_colours_become_recolour_keys(self):
        body = self.spr["hero_s_bd_mb_f"]
        self.assertEqual(body.getpixel((30, 25))[:3], tuple(KEYS6["skin"][2]))     # the face colour = player skin
        self.assertEqual(body.getpixel((22, 18))[:3], OUT)                        # outline stays
        self.assertEqual(body.getpixel((30, 48))[:3], BRIEFS)                     # briefs stay
        self.assertIn(body.getpixel((27, 28))[:3], [tuple(k) for k in KEYS6["eye"]])
        hair = self.spr["hero_s_hr_mb_spiky_f"]
        self.assertEqual(hair.getpixel((30, 20))[:3], tuple(KEYS6["hair"][2]))
        self.assertEqual(hair.getpixel((30, 16))[:3], tuple(KEYS6["hair"][3]))     # darker grey = darker key
        shirt = self.spr["hero_s_sh_m_vest_f"]
        self.assertEqual(shirt.getpixel((30, 40))[:3], tuple(KEYS6["main"][2]))
        self.assertEqual(shirt.getpixel((30, 42))[:3], tuple(KEYS6["main"][3]))
        self.assertEqual(shirt.getpixel((30, 38))[:3], tuple(KEYS6["main"][1]))
        self.assertEqual(shirt.getpixel((30, 45))[:3], BELT)                      # leather belt keeps its colour
        self.assertEqual(self.spr["hero_s_pt_m_vest_f"].getpixel((30, 50))[:3], TROUSERS)

    def test_one_shade_gets_one_key_in_every_layer(self):
        # the far arm is drawn only in the skin shadow: it must get the same key as the legs' shadow on the body
        arm = self.spr["hero_s_ab_mb_f"].getpixel((21, 40))[:3]
        leg = self.spr["hero_s_bd_mb_f"].getpixel((27, 55))[:3]
        self.assertEqual(arm, leg)
        self.assertIn(arm, [tuple(k) for k in KEYS6["skin"]])
        self.assertNotEqual(arm, tuple(KEYS6["skin"][2]))
        # the sleeve's light red is the vest's light red key
        self.assertEqual(self.spr["hero_s_sf_m_vest_f"].getpixel((41, 40))[:3], tuple(KEYS6["main"][1]))

    def test_sheet_heroes_listed_first_and_marked(self):
        f = self.heroes["faces"][0]
        self.assertEqual((f["id"], f["sheet"], f["gender"], f["hand"]), ("mb", True, "m", [41.5, 48]))
        self.assertEqual(self.heroes["hair"][0], {"id": "mb_spiky", "face": "mb"})
        self.assertEqual(self.heroes["bodies"][0], {"id": "m_vest", "job": "warrior", "sheet": True})

    def test_real_modular_set_builds(self):
        # the owner's set in the repo: every walk frame's feet on row 58
        spec = json.loads((BH.ROOT / "art" / "heroes" / "heroes.json").read_text(encoding="utf-8"))
        self.assertTrue(spec.get("sheets", {}).get("bases"), "heroes.json has no sheets.bases")
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            only = {"faces": [], "hair": [], "bodies": [], "sheets": spec["sheets"]}
            for b in only["sheets"]["bases"]:
                for k in ("body", "arms_back", "arms_front"):
                    b[k] = str(BH.ROOT / "art" / "heroes" / b[k])
            for h in only["sheets"]["hair"]:
                h["file"] = str(BH.ROOT / "art" / "heroes" / h["file"])
            for o in only["sheets"]["outfits"]:
                for k in ("file", "sheet", "shirt", "pants", "sleeves_back", "sleeves_front"):
                    if o.get(k):
                        o[k] = str(BH.ROOT / "art" / "heroes" / o[k])
            (t / "heroes.json").write_text(json.dumps(only), encoding="utf-8")
            BH.build(t, t / "h.js")
            spr = read_sprites((t / "h.js").read_text(encoding="utf-8"))
        bid = spec["sheets"]["bases"][0]["id"]
        for d in DIRS:
            for suffix in ("", "_s1", "_s2"):
                self.assertEqual(opaque_rows(spr["hero_s_bd_%s_%s%s" % (bid, d, suffix)])[-1], 58)

    def test_combined_outfit_sheet_builds_identical_sprites(self):
        # 576x512 combined outfit PNG (row 0 shirt, rows 1-4 pants/sleeves walk, rows 5-7 actions) slices
        # cleanly into the same walk sprites as separate files, skips empty sleeves/actions, and handles magenta.
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            spec = sheet_set(t)
            parts = {k: Image.open(t / fn).convert("RGBA")
                     for k, fn in (("shirt", "shirt.png"), ("pants", "pants.png"), ("sleeves_front", "sf.png"))}
            act_strip = Image.new("RGBA", (9 * 64, 64))
            act_strip.putpixel((20, 40), TROUSERS + (255,))
            parts["pants_actions"] = act_strip
            packed = BH.pack_outfit_sheet(parts)
            unpacked = BH.unpack_outfit_sheet(packed)
            self.assertEqual(set(unpacked.keys()), {"shirt", "pants", "sleeves_front", "pants_actions"})
            for k, im in parts.items():
                self.assertEqual(list(unpacked[k].getdata()), list(im.getdata()))
            packed.save(t / "outfit.png")
            # also verify magenta background at 2x scale cleans identically
            mag = Image.new("RGBA", (packed.width * 2, packed.height * 2), MAGENTA + (255,))
            mag.alpha_composite(packed.resize((packed.width * 2, packed.height * 2), Image.NEAREST))
            unpacked_mag = BH.unpack_outfit_sheet(mag)
            self.assertEqual(set(unpacked_mag.keys()), set(unpacked.keys()))
            for k, im in parts.items():
                self.assertEqual(list(unpacked_mag[k].getdata()), list(im.getdata()))

            spec["sheets"]["outfits"] = [{"id": "m_vest", "job": "warrior", "file": "outfit.png"}]
            (t / "heroes.json").write_text(json.dumps(spec), encoding="utf-8")
            BH.build(t, t / "h.js")
            combined_spr = read_sprites((t / "h.js").read_text(encoding="utf-8"))
        for name, im in self.spr.items():
            self.assertEqual(list(combined_spr[name].getdata()), list(im.getdata()), name)
        self.assertNotIn("hero_s_sb_m_vest_f", combined_spr)


if __name__ == "__main__":
    unittest.main()
