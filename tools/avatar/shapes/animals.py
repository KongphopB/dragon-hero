"""
Animal heroes (preview stage): the player characters become two-legged animals wearing the same
outfits. Each species adds a muzzle + nose (drawn on the face, under the eyes and mouth), ears
(on top of the hair) and a tail (behind the body). Fur uses the "skin" key colour, so the creator's
skin swatches become fur colours. The body comes without the human side ears.
"""
from .common import *  # noqa: F401,F403  (CX, FACE, HEAD, Part, X, Y, masks, HR, SH, np, Image, mirror_pts, arm_pose)

SPECIES = ["cat", "dog", "fox", "rabbit", "bear", "mouse"]

# Fur colours offered in the creator (replace the human skin tones for animals).
FUR = [[246, 242, 234], [236, 212, 172], [214, 168, 116], [228, 134, 60],
       [148, 96, 58], [92, 64, 50], [152, 154, 164], [66, 64, 76]]


def _mirror_both(p, draw):
    """draw(sign) paints one side; sign=+1 is the left side of the face (x < CX)."""
    for sgn in (1, -1):
        draw(sgn)


def build_animals():
    SH.FIXED.update({
        "muzzle": (248, 236, 218),
        "nose_dark": (44, 36, 44),
        "nose_pink": (236, 124, 146),
        "whisker": (90, 80, 90),
    })
    out = {}

    # ---------------------------------------------------------------- body without human ears
    for frame in ("", "_s1", "_s2"):
        ldx, ldy, lb, rdx, rdy, rb = arm_pose(frame)
        p = Part()
        p.poly([(29.4, 24.8), (33.6, 24.8), (33.8, 30.2), (29.2, 30.2)], "skin", bias=1)
        p.ellipse(CX, 16.4, 9.0, 8.5, "skin")                       # rounder, wider animal head
        p.ellipse(CX, 20.0, 8.2, 6.5, "skin", clip=Y > 18.0)
        p.ellipse(22.4 + ldx, 39.6 + ldy, 2.0, 2.1, "skin", bias=lb)   # paws
        p.ellipse(2 * CX - 22.4 + rdx, 39.6 + rdy, 2.0, 2.1, "skin", bias=rb)
        body = p.to_image(soft=("skin",))
        shadow = Image.new("RGBA", (HR.N, HR.N), (0, 0, 0, 0))
        for y in range(56, 62):
            for x in range(HR.N):
                if ((x + 0.5 - CX) / 8.4) ** 2 + ((y + 0.5 - 59.2) / 1.7) ** 2 <= 1:
                    shadow.putpixel((x, y), (0, 0, 0, 88))
        shadow.alpha_composite(body)
        out["body_animal" + frame] = shadow
        out["body_animal_back" + frame] = shadow

    # ---------------------------------------------------------------- faces (v2: muzzles, cheek fluff, markings)
    # Drawn after the body and before the eyes/mouth. "skin" here is fur, so markings follow the fur colour.
    # (whiskers were tried: at 64 px they read as dark smudges on the cheeks)
    def cheeks(p, spread=1.0, low=0.0):
        for sgn in (1, -1):
            p.poly([(CX - sgn * 7.4, 18.8), (CX - sgn * 10.8 * spread, 21.6 + low), (CX - sgn * 8.6, 22.4 + low),
                    (CX - sgn * 10.0 * spread, 23.6 + low), (CX - sgn * 7.0, 24.0)], "skin", round_=0.6)

    def puffs(p, y, rx, ry, gap):
        for sgn in (1, -1):
            p.ellipse(CX - sgn * gap, y, rx, ry, "muzzle", dome=0.7)

    p = Part()   # cat: cheek fluff, two muzzle puffs, pink triangle nose, tabby stripes
    cheeks(p)
    for x0, x1 in ((-2.8, -2.2), (0.0, 0.0), (2.8, 2.2)):
        p.capsule([(CX + x0, 9.0), (CX + x1, 12.2)], [0.6, 0.45], "skin", bias=2)
    puffs(p, 22.8, 2.3, 1.8, 1.8)
    p.ellipse(CX, 24.5, 1.4, 0.9, "muzzle")
    p.poly([(CX - 1.4, 20.8), (CX + 1.4, 20.8), (CX, 22.1)], "nose_pink", flat=0.4)
    out["animal_face_cat"] = p.to_image(soft=())

    p = Part()   # dog: long wide muzzle, big black nose, tan eyebrow dots
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 4.0, 13.4, 1.1, 0.8, "muzzle", flat=0.4)
    p.ellipse(CX, 23.0, 5.0, 3.5, "muzzle", dome=0.7)
    p.ellipse(CX, 21.0, 2.1, 1.35, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.2), (CX, 23.6)], [0.32, 0.32], "nose_dark", flat=1.0)
    out["animal_face_dog"] = p.to_image(soft=(), glossy=("nose_dark",))

    p = Part()   # fox: pointed cheek fluff, white V cheeks, small black nose
    cheeks(p, spread=1.15, low=-0.4)
    p.poly([(CX - 8.4, 18.4), (CX - 3.2, 19.6), (CX, 21.2), (CX + 3.2, 19.6), (CX + 8.4, 18.4),
            (CX + 6.4, 23.6), (CX, 25.8), (CX - 6.4, 23.6)], "muzzle", round_=0.5)
    p.ellipse(CX, 21.6, 1.3, 0.85, "nose_dark", flat=0.2)
    out["animal_face_fox"] = p.to_image(soft=())

    p = Part()   # rabbit: small puffs, pink nose, buck teeth
    puffs(p, 22.4, 1.9, 1.6, 1.5)
    p.poly([(CX - 1.1, 20.7), (CX + 1.1, 20.7), (CX, 21.7)], "nose_pink", flat=0.4)
    p.poly([(CX - 1.0, 23.4), (CX + 1.0, 23.4), (CX + 1.0, 25.3), (CX - 1.0, 25.3)], "cloth_white", flat=0.6, round_=0.2)
    out["animal_face_rabbit"] = p.to_image(soft=())

    p = Part()   # bear: big round muzzle, big nose, mouth line
    p.ellipse(CX, 22.9, 4.6, 3.5, "muzzle", dome=0.7)
    p.ellipse(CX, 21.1, 2.0, 1.3, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.3), (CX, 23.6)], [0.32, 0.32], "nose_dark", flat=1.0)
    out["animal_face_bear"] = p.to_image(soft=(), glossy=("nose_dark",))

    p = Part()   # mouse: small puffs, round pink nose, soft cheeks
    cheeks(p, spread=0.9, low=0.4)
    puffs(p, 22.6, 1.8, 1.5, 1.4)
    p.ellipse(CX, 21.1, 1.15, 0.95, "nose_pink", flat=0.3)
    out["animal_face_mouse"] = p.to_image(soft=())

    # ---------------------------------------------------------------- ears (on top of hair)
    def tri_ears(p, tri, tip_dark=False):
        for t in (tri, mirror_pts(tri)):
            p.poly(t, "skin")
            cxm = sum(x for x, _ in t) / 3
            cym = sum(y for _, y in t) / 3
            inner = [(cxm + (x - cxm) * 0.5, cym + (y - cym) * 0.5 + 0.5) for x, y in t]
            p.poly(inner, "inner_ear", flat=0.5)
            if tip_dark:
                p.poly(t, "nose_dark", clip=Y < min(y for _, y in t) + 2.4)

    p = Part()
    tri_ears(p, [(24.0, 12.0), (24.6, 3.8), (30.0, 9.0)])
    out["animal_ears_cat"] = p.to_image(soft=("skin",))

    p = Part()
    tri_ears(p, [(23.2, 12.4), (23.0, 1.8), (30.2, 8.8)], tip_dark=True)
    out["animal_ears_fox"] = p.to_image(soft=("skin",))

    p = Part()   # dog: floppy ears hanging at the sides
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 6.6, 10.2), (CX - sgn * 9.2, 14.4), (CX - sgn * 9.4, 19.6)], [2.0, 2.7, 2.2], "skin", bias=1)
    out["animal_ears_dog"] = p.to_image(soft=("skin",))

    p = Part()   # rabbit: long upright ears
    for sgn in (1, -1):
        pts = [(CX - sgn * 3.6, 10.4), (CX - sgn * 4.6, 4.6), (CX - sgn * 5.0, 0.9)]
        p.capsule(pts, [1.9, 2.2, 1.5], "skin")
        p.capsule(pts, [0.8, 1.05, 0.6], "inner_ear", flat=0.5)
    out["animal_ears_rabbit"] = p.to_image(soft=("skin",))

    p = Part()   # bear: round ears
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 6.4, 9.0, 2.9, 2.8, "skin")
        p.ellipse(CX - sgn * 6.4, 9.3, 1.5, 1.4, "muzzle", flat=0.4)
    out["animal_ears_bear"] = p.to_image(soft=("skin",))

    p = Part()   # mouse: big round ears
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 7.6, 9.4, 4.2, 4.0, "skin")
        p.ellipse(CX - sgn * 7.6, 9.6, 2.6, 2.4, "inner_ear", flat=0.5)
    out["animal_ears_mouse"] = p.to_image(soft=("skin",))

    # ---------------------------------------------------------------- tails (behind the body)
    def tail(pts, rad, mat="skin", tip=None, tip_mat="muzzle"):
        p = Part()
        p.capsule(pts, rad, mat)
        if tip is not None:
            p.capsule(pts, rad, tip_mat, clip=Y < tip)
        return p.to_image(soft=())

    out["animal_tail_cat"] = tail([(37.4, 43.2), (43.0, 42.6), (46.8, 38.8), (48.4, 33.4), (47.6, 28.2)], [1.5, 1.4, 1.3, 1.15, 1.0])
    out["animal_tail_fox"] = tail([(37.4, 43.2), (43.6, 43.8), (48.2, 40.0), (50.0, 34.4), (49.0, 29.2)], [1.8, 3.2, 3.7, 3.2, 2.0], tip=32.8)
    out["animal_tail_dog"] = tail([(37.4, 43.2), (41.6, 41.6), (43.8, 37.8), (43.2, 34.6)], [1.6, 1.9, 1.7, 1.2])
    out["animal_tail_mouse"] = tail([(37.4, 43.2), (44.0, 45.0), (49.0, 42.0), (51.0, 37.0), (49.6, 33.0)], [0.9, 0.8, 0.7, 0.6, 0.5], mat="nose_pink")
    p = Part()
    p.ellipse(37.8, 44.0, 2.8, 2.6, "muzzle")
    out["animal_tail_rabbit"] = p.to_image(soft=())
    p = Part()
    p.ellipse(37.4, 44.4, 1.9, 1.8, "skin")
    out["animal_tail_bear"] = p.to_image(soft=("skin",))
    return out
