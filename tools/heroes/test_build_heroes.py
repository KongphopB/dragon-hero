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
            (t / "heroes.json").write_text('{"heroes": []}', encoding="utf-8")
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
            figure(0.8, 20).save(t / "b.png")
            (t / "heroes.json").write_text(json.dumps({"heroes": [
                {"id": "a", "file": "a.png", "job": "warrior"},
                {"id": "b", "file": "b.png", "job": "archer", "long_hair": True}]}), encoding="utf-8")
            out = t / "hero-sprites.js"
            BH.build(t, out, t / "preview.png")
            js = out.read_text(encoding="utf-8")
            for name in ("hero_head_a", "hero_body_b", "hero_shadow", "window.DH.HEROES"):
                self.assertIn(name, js)
            self.assertIn('"long": ["b"]', js)                       # long-hair heads (old long hairstyles map here)
            self.assertTrue((t / "preview.png").exists())

    def test_build_with_no_heroes(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            (t / "heroes.json").write_text('{"heroes": []}', encoding="utf-8")
            BH.build(t, t / "h.js", None)
            js = (t / "h.js").read_text(encoding="utf-8")
            self.assertIn('"heads": []', js)
            self.assertIn("hero_shadow", js)


if __name__ == "__main__":
    unittest.main()
