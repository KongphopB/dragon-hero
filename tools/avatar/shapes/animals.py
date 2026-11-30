"""
Animal tribes, mix-and-match heads/ears/tails, markings (stripes, spots, eyemask,
belly, socks) and horns (small, ram, antlers, dragon) with back views and walk frames.

All species live on the shared 64x64 Slim Stardew grid (CX = 31.5). "skin" doubles as fur
colour so every species mixes cleanly with any hair/outfit/marking hex colour in Look v3.
"""
from .common import *  # noqa: F401,F403  (CX, FACE, HEAD, Part, X, Y, masks, HR, SH, np, Image, mirror_pts, arm_pose)
from .hair import hair_texture

SPECIES = [
    "cat", "dog", "fox", "wolf", "rabbit", "bear", "mouse",
    "tiger", "panda", "raccoon", "goat", "owl", "frog", "dragonkin",
]


def _shift_im(im, dx=0, dy=0):
    """Shift a 64x64 RGBA sprite by integer pixels (transparent fill)."""
    if dx == 0 and dy == 0:
        return im
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.paste(im, (int(dx), int(dy)))
    return out


def _rotate_around(im, deg, pivot=(37, 43)):
    """Rotate sprite lightly around a tail anchor for walk sway."""
    return im.rotate(deg, resample=Image.NEAREST, center=pivot)


def _add_variants(out, name, front, back=None, s1=None, s2=None, bs1=None, bs2=None):
    """Register front, _s1, _s2, _back, _back_s1, _back_s2 cleanly."""
    out[name] = front
    out[name + "_s1"] = s1 if s1 is not None else front
    out[name + "_s2"] = s2 if s2 is not None else front
    b = back if back is not None else front
    out[name + "_back"] = b
    out[name + "_back_s1"] = bs1 if bs1 is not None else b
    out[name + "_back_s2"] = bs2 if bs2 is not None else b


def _base_head(p, rx=8.9, ry=8.4, jaw_rx=8.0, jaw_ry=6.4, mat="skin"):
    """Full animal head oval + jaw covering the bare human side ears at x=22.6."""
    p.ellipse(CX, 16.4, rx, ry, mat)
    p.ellipse(CX, 20.0, jaw_rx, jaw_ry, mat, clip=Y > 17.6)


def _cheeks(p, spread=1.0, low=0.0, mat="skin"):
    for sgn in (1, -1):
        p.poly([
            (CX - sgn * 7.2, 18.4),
            (CX - sgn * 10.9 * spread, 21.2 + low),
            (CX - sgn * 8.6, 22.2 + low),
            (CX - sgn * 10.1 * spread, 23.4 + low),
            (CX - sgn * 6.8, 24.0),
        ], mat, round_=0.6)


def _puffs(p, y, rx, ry, gap, mat="muzzle"):
    for sgn in (1, -1):
        p.ellipse(CX - sgn * gap, y, rx, ry, mat, dome=0.7)


def _tri_ears(p, tri, tip_mat=None, tip_cut=2.5, inner_mat="inner_ear", body_mat="skin"):
    for t in (tri, mirror_pts(tri)):
        p.poly(t, body_mat)
        cxm = sum(x for x, _ in t) / 3
        cym = sum(y for _, y in t) / 3
        if inner_mat:
            inner = [(cxm + (x - cxm) * 0.52, cym + (y - cym) * 0.52 + 0.5) for x, y in t]
            p.poly(inner, inner_mat, flat=0.5)
        if tip_mat:
            p.poly(t, tip_mat, clip=Y < min(y for _, y in t) + tip_cut)


def _build_heads(out):
    def head_back(sp, cheeks_spread=0.0, cheeks_low=0.0, ridges=False, brow_bumps=False, dark_nape=False):
        p = Part()
        if cheeks_spread:
            _cheeks(p, spread=cheeks_spread, low=cheeks_low)
        _base_head(p)
        if brow_bumps:
            for sgn in (1, -1):
                p.ellipse(CX - sgn * 4.8, 10.6, 2.6, 2.2, "skin")
        if ridges:
            for ry in (11.5, 14.8, 18.2):
                p.capsule([(CX - 1.1, ry), (CX + 1.1, ry)], [0.65, 0.65], "horn", bias=1)
        if dark_nape:
            p.ellipse(CX, 16.4, 8.8, 8.3, "charcoal", clip=Y < 13.8)
        im = p.to_image(soft=("skin",))
        return im

    # 1. cat: rounded skull, cheek fluff, twin fur-matched muzzle puffs, pink triangle nose
    p = Part()
    _cheeks(p, 1.0, 0.0)
    _base_head(p)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 1.75, 22.8, 2.3, 1.75, "skin", dome=0.7, bias=1)
    p.ellipse(CX, 24.4, 1.4, 0.9, "skin", bias=1)
    p.poly([(CX - 1.35, 20.6), (CX + 1.35, 20.6), (CX, 21.9)], "nose_pink", flat=0.4)
    _add_variants(out, "head_cat", p.to_image(soft=("skin",)), head_back("cat", 1.0, 0.0))

    # 2. dog: wide snout, big glossy dark nose, cute tan eyebrow dots
    p = Part()
    _base_head(p)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 3.8, 13.5, 1.15, 0.75, "muzzle", flat=0.4)
    p.ellipse(CX, 22.9, 4.9, 3.4, "muzzle", dome=0.7)
    p.ellipse(CX, 21.0, 2.1, 1.35, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.1), (CX, 23.6)], [0.35, 0.35], "nose_dark", flat=1.0)
    _add_variants(out, "head_dog", p.to_image(soft=("skin",), glossy=("nose_dark",)), head_back("dog"))

    # 3. fox: pointed cheek fluff + bright pale V-cheeks + neat dark nose
    p = Part()
    _cheeks(p, 1.18, -0.3)
    _base_head(p)
    p.poly([
        (CX - 8.2, 18.8), (CX - 3.0, 19.8), (CX, 21.0), (CX + 3.0, 19.8), (CX + 8.2, 18.8),
        (CX + 6.4, 23.8), (CX, 25.8), (CX - 6.4, 23.8),
    ], "muzzle", round_=0.5)
    p.ellipse(CX, 21.5, 1.35, 0.9, "nose_dark", flat=0.2)
    _add_variants(out, "head_fox", p.to_image(soft=("skin",)), head_back("fox", 1.18, -0.3))

    # 4. wolf: sharper angular cheek tufts + pale snout + sharp brow bridge + black nose
    p = Part()
    _cheeks(p, 1.15, 0.2)
    _base_head(p)
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 4.5, 13.8), (CX - sgn * 2.2, 14.5)], [0.75, 0.55], "muzzle", flat=0.3)
    p.ellipse(CX, 22.7, 4.4, 3.1, "muzzle", dome=0.75)
    p.poly([(CX - 1.65, 20.6), (CX + 1.65, 20.6), (CX, 22.3)], "nose_dark", flat=0.2)
    _add_variants(out, "head_wolf", p.to_image(soft=("skin",), glossy=("nose_dark",)), head_back("wolf", 1.15, 0.2))

    # 5. rabbit: soft round cheeks, pink nose, white buck teeth
    p = Part()
    _base_head(p)
    _puffs(p, 22.4, 1.9, 1.6, 1.5)
    p.poly([(CX - 1.1, 20.6), (CX + 1.1, 20.6), (CX, 21.7)], "nose_pink", flat=0.4)
    p.poly([(CX - 1.0, 23.2), (CX + 1.0, 23.2), (CX + 1.0, 25.1), (CX - 1.0, 25.1)], "cloth_white", flat=0.6, round_=0.2)
    _add_variants(out, "head_rabbit", p.to_image(soft=("skin",)), head_back("rabbit"))

    # 6. bear: broad rounded skull, large round bear snout + big dark nose
    p = Part()
    _base_head(p, rx=9.3, ry=8.6, jaw_rx=8.4, jaw_ry=6.7)
    p.ellipse(CX, 22.8, 4.6, 3.5, "muzzle", dome=0.7)
    p.ellipse(CX, 21.1, 2.0, 1.3, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.3), (CX, 23.6)], [0.35, 0.35], "nose_dark", flat=1.0)
    _add_variants(out, "head_bear", p.to_image(soft=("skin",), glossy=("nose_dark",)), head_back("bear"))

    # 7. mouse: soft round cheeks + small muzzle + bright pink round nose
    p = Part()
    _cheeks(p, 0.9, 0.4)
    _base_head(p)
    _puffs(p, 22.6, 1.85, 1.5, 1.4)
    p.ellipse(CX, 21.1, 1.25, 1.0, "nose_pink", flat=0.3)
    _add_variants(out, "head_mouse", p.to_image(soft=("skin",)), head_back("mouse", 0.9, 0.4))

    # 8. tiger: broad tiger cheeks + bold charcoal brow/cheek stripes + wide cream chin/muzzle
    p = Part()
    _cheeks(p, 1.18, 0.2)
    _base_head(p, rx=9.2, ry=8.6, jaw_rx=8.5, jaw_ry=6.6)
    for x0, x1 in ((-2.4, -1.8), (0.0, 0.0), (2.4, 1.8)):
        p.capsule([(CX + x0, 9.2), (CX + x1, 12.6)], [0.65, 0.45], "charcoal", flat=0.3)
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 8.6, 20.6), (CX - sgn * 5.6, 21.3)], [0.6, 0.45], "charcoal", flat=0.3)
    _puffs(p, 22.7, 2.4, 1.8, 1.8)
    p.ellipse(CX, 24.4, 2.2, 1.2, "muzzle")
    p.poly([(CX - 1.5, 20.7), (CX + 1.5, 20.7), (CX, 22.1)], "nose_pink", flat=0.3)
    _add_variants(out, "head_tiger", p.to_image(soft=("skin",)), head_back("tiger", 1.18, 0.2))

    # 9. panda: signature dark oval eye patches + round pale muzzle + black nose
    p = Part()
    _base_head(p, rx=9.2, ry=8.5, jaw_rx=8.4, jaw_ry=6.5)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 4.2, 18.2, 3.0, 2.6, "charcoal", rot=sgn * 0.22, flat=0.25)
    p.ellipse(CX, 22.9, 4.5, 3.2, "muzzle", dome=0.65)
    p.ellipse(CX, 21.1, 1.85, 1.2, "nose_dark", flat=0.2)
    _add_variants(out, "head_panda", p.to_image(soft=("skin",)), head_back("panda", dark_nape=True))

    # 10. raccoon: charcoal bandit mask + white brow bridge & muzzle + black button nose
    p = Part()
    _cheeks(p, 1.12, 0.2)
    _base_head(p)
    p.poly([
        (CX - 8.6, 15.8), (CX + 8.6, 15.8), (CX + 8.2, 20.4),
        (CX + 2.6, 19.8), (CX, 20.6), (CX - 2.6, 19.8), (CX - 8.2, 20.4),
    ], "charcoal", flat=0.3, round_=0.8)
    p.capsule([(CX, 13.8), (CX, 19.4)], [0.85, 0.7], "muzzle", flat=0.4)
    p.ellipse(CX, 22.8, 4.2, 2.9, "muzzle", dome=0.7)
    p.ellipse(CX, 21.2, 1.45, 1.0, "nose_dark", flat=0.2)
    _add_variants(out, "head_raccoon", p.to_image(soft=("skin",)), head_back("raccoon", 1.12, 0.2))

    # 11. goat: slender snout + cream chin tuft + wide goat nostrils
    p = Part()
    _base_head(p, rx=8.4, ry=8.5, jaw_rx=7.0, jaw_ry=6.6)
    p.capsule([(CX, 24.4), (CX, 27.6)], [2.1, 0.85], "muzzle", bias=1)
    p.ellipse(CX, 22.5, 3.6, 2.9, "muzzle", dome=0.7)
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 1.4, 21.2), (CX - sgn * 0.5, 22.2)], [0.42, 0.38], "nose_dark", flat=0.8)
    _add_variants(out, "head_goat", p.to_image(soft=("skin",)), head_back("goat"))

    # 12. owl: dark-rimmed feathered crown + crisp cream heart-disc framing eyes + bold golden beak
    p = Part()
    _cheeks(p, 1.06, -0.4)
    _base_head(p, rx=9.4, ry=8.6, jaw_rx=8.4, jaw_ry=6.4)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 4.0, 18.0, 4.2, 4.2, "muzzle", flat=0.4)
        p.capsule([(CX - sgn * 1.4, 15.6), (CX - sgn * 6.8, 12.4)], [1.1, 0.75], "skin", bias=-1)
    p.poly([(CX - 2.1, 19.6), (CX + 2.1, 19.6), (CX, 24.4)], "beak", flat=0.15)
    p.capsule([(CX - 1.3, 20.1), (CX + 1.3, 20.1)], [0.35, 0.35], "beak", bias=1)
    _add_variants(out, "head_owl", p.to_image(soft=("skin",)), head_back("owl", 1.06, -0.4))

    # 13. frog: wide flat head, big round eye-bumps sitting on top, wide cheerful mouth line, no ears
    p = Part()
    p.ellipse(CX, 19.4, 10.6, 6.2, "skin")                        # wide flat frog head (covers sides cleanly)
    p.ellipse(CX, 22.0, 9.6, 4.6, "skin", clip=Y >= 18.6)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 4.2, 13.4, 3.25, 3.2, "skin")        # big round eye-bumps sitting RIGHT on top!
    p.ellipse(CX, 23.8, 6.4, 2.3, "frog_belly", clip=Y >= 21.8, flat=0.35)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 6.4, 20.8, 1.5, 1.05, "nose_pink", flat=0.45)
    p.capsule([(CX - 6.6, 20.8), (CX - 2.4, 22.4), (CX, 22.7), (CX + 2.4, 22.4), (CX + 6.6, 20.8)],
              [0.42, 0.48, 0.5, 0.48, 0.42], "nose_dark", flat=1.0)
    pb = Part()
    pb.ellipse(CX, 19.4, 10.6, 6.2, "skin")
    pb.ellipse(CX, 22.0, 9.6, 4.6, "skin", clip=Y >= 18.6)
    for sgn in (1, -1):
        pb.ellipse(CX - sgn * 4.2, 13.4, 3.15, 3.1, "skin")
    _add_variants(out, "head_frog", p.to_image(soft=("skin",)), pb.to_image(soft=("skin",)))

    # 14. dragonkin / lizard: ridged scaly skull, protruding snout with dark nostrils & pale jaw
    p = Part()
    for sgn in (1, -1):
        p.poly([(CX - sgn * 7.4, 16.4), (CX - sgn * 10.6, 18.6), (CX - sgn * 10.2, 22.8), (CX - sgn * 7.2, 23.6)], "skin")
    _base_head(p, rx=8.8, ry=8.2, jaw_rx=8.0, jaw_ry=6.2)
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 4.4, 14.2), (CX - sgn * 7.4, 12.8)], [0.9, 0.55], "scale_belly", bias=-1)
    p.ellipse(CX, 11.4, 1.25, 2.2, "scale_belly", bias=-1)         # forehead scale ridge
    p.poly([
        (CX - 5.2, 20.2), (CX + 5.2, 20.2), (CX + 5.8, 24.4),
        (CX + 2.8, 26.8), (CX - 2.8, 26.8), (CX - 5.8, 24.4),
    ], "skin", round_=0.8)                                        # protruding snout bridge
    p.ellipse(CX, 24.8, 4.6, 2.3, "scale_belly", clip=Y >= 23.2, flat=0.2)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 1.7, 22.0, 0.72, 1.0, "nose_dark", rot=sgn * 0.25, flat=0.2)
    _add_variants(out, "head_dragonkin", p.to_image(soft=("skin",)), head_back("dragonkin", ridges=True))

    # 15. cat_fluff: Persian / Scottish Fold — plush wide cheek/chin ruff + soft fluffy crown + flat compact face
    p = Part()
    p.ellipse(CX, 9.6, 5.4, 2.4, "skin", bias=1)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 8.6, 20.8, 3.1, 2.9, "skin", bias=1)
        p.ellipse(CX - sgn * 7.2, 23.6, 2.9, 2.3, "skin", bias=1)
    p.ellipse(CX, 25.2, 5.4, 2.5, "skin", bias=1)
    _base_head(p, rx=9.4, ry=8.4, jaw_rx=9.0, jaw_ry=6.6)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 1.9, 22.0, 2.45, 1.65, "skin", dome=0.75, bias=1)
    p.poly([(CX - 1.15, 20.3), (CX + 1.15, 20.3), (CX, 21.4)], "nose_pink", flat=0.4)
    pb = Part()
    pb.ellipse(CX, 9.6, 5.4, 2.4, "skin", bias=1)
    for sgn in (1, -1):
        pb.ellipse(CX - sgn * 8.6, 20.8, 3.1, 2.9, "skin", bias=1)
        pb.ellipse(CX - sgn * 7.2, 23.6, 2.9, 2.3, "skin", bias=1)
    pb.ellipse(CX, 25.2, 5.4, 2.5, "skin", bias=1)
    _base_head(pb, rx=9.4, ry=8.4, jaw_rx=9.0, jaw_ry=6.6)
    _add_variants(out, "head_cat_fluff", p.to_image(soft=("skin",)), pb.to_image(soft=("skin",)))

    # 16. dog_fluff: Pomeranian / Bangkaew — broad dog skull + HUGE fluffy cloud neck ruff + clear dog muzzle & big dark nose
    p = Part()
    # Big luxurious Pom/Bangkaew cloud neck & cheek ruff framing lower face & upper shoulders
    p.ellipse(CX, 9.4, 5.6, 2.5, "skin", bias=1)
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 9.4, 19.6, 3.1, 3.0, "skin", bias=1)
        p.ellipse(CX - sgn * 9.8, 23.6, 3.6, 3.2, "skin", bias=1)
        p.ellipse(CX - sgn * 6.8, 27.6, 3.9, 3.2, "skin", bias=1)
        p.ellipse(CX - sgn * 2.8, 29.2, 3.6, 2.8, "skin", bias=1)
    p.ellipse(CX, 29.8, 4.8, 2.8, "skin", bias=1)
    _base_head(p, rx=9.5, ry=8.5, jaw_rx=9.0, jaw_ry=6.7)
    # Clear protruding broad canine muzzle + prominent glossy black dog nose
    p.ellipse(CX, 23.0, 4.9, 3.3, "skin", dome=0.75, bias=1)
    p.ellipse(CX, 21.2, 2.25, 1.4, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.4), (CX, 24.0)], [0.38, 0.38], "nose_dark", flat=1.0)
    pb = Part()
    pb.ellipse(CX, 9.4, 5.6, 2.5, "skin", bias=1)
    for sgn in (1, -1):
        pb.ellipse(CX - sgn * 9.4, 19.6, 3.1, 3.0, "skin", bias=1)
        pb.ellipse(CX - sgn * 9.8, 23.6, 3.6, 3.2, "skin", bias=1)
        pb.ellipse(CX - sgn * 6.8, 27.6, 3.9, 3.2, "skin", bias=1)
        pb.ellipse(CX - sgn * 2.8, 29.2, 3.6, 2.8, "skin", bias=1)
    pb.ellipse(CX, 29.8, 4.8, 2.8, "skin", bias=1)
    _base_head(pb, rx=9.5, ry=8.5, jaw_rx=9.0, jaw_ry=6.7)
    _add_variants(out, "head_dog_fluff", p.to_image(soft=("skin",), glossy=("nose_dark",)), pb.to_image(soft=("skin",)))

    # 17. dog_short: Shiba / Corgi — broad rounded canine skull (NO fox cheek spikes!) + wide blocky muzzle + big dark nose
    p = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 7.8, 21.8, 3.1, 2.9, "skin")
    _base_head(p, rx=9.6, ry=8.5, jaw_rx=9.2, jaw_ry=6.8)
    p.ellipse(CX, 23.2, 5.2, 3.4, "skin", dome=0.75, bias=1)
    p.ellipse(CX, 21.2, 2.35, 1.45, "nose_dark", flat=0.2)
    p.capsule([(CX, 22.5), (CX, 24.1)], [0.38, 0.38], "nose_dark", flat=1.0)
    pb = Part()
    for sgn in (1, -1):
        pb.ellipse(CX - sgn * 7.8, 21.8, 3.1, 2.9, "skin")
    _base_head(pb, rx=9.6, ry=8.5, jaw_rx=9.2, jaw_ry=6.8)
    _add_variants(out, "head_dog_short", p.to_image(soft=("skin",), glossy=("nose_dark",)), pb.to_image(soft=("skin",)))

    # 18. dog_long: Husky / Golden / Beagle / Dalmatian / Ridgeback / GSD — broad dog skull + wider, longer blocky dog snout & big nose
    p = Part()
    _base_head(p, rx=9.5, ry=8.5, jaw_rx=8.7, jaw_ry=6.7)
    p.capsule([(CX, 19.0), (CX, 24.4)], [2.9, 4.7], "skin", bias=1)
    p.ellipse(CX, 24.5, 5.3, 3.5, "skin", dome=0.75, bias=1)
    p.ellipse(CX, 21.9, 2.55, 1.55, "nose_dark", flat=0.2)
    p.capsule([(CX, 23.3), (CX, 25.3)], [0.4, 0.4], "nose_dark", flat=1.0)
    pb = Part()
    _base_head(pb, rx=9.5, ry=8.5, jaw_rx=8.7, jaw_ry=6.7)
    _add_variants(out, "head_dog_long", p.to_image(soft=("skin",), glossy=("nose_dark",)), pb.to_image(soft=("skin",)))


def _ear_walk(im_front, im_back, dy=-1, tilt=0.0):
    if tilt:
        s1 = _rotate_around(im_front, tilt, (31, 14))
        s2 = _rotate_around(im_front, -tilt, (31, 14))
        bs1 = _rotate_around(im_back, -tilt, (31, 14))
        bs2 = _rotate_around(im_back, tilt, (31, 14))
        return s1, s2, bs1, bs2
    return _shift_im(im_front, 0, dy), im_front, _shift_im(im_back, 0, dy), im_back


def _build_ears(out):
    # Cat, Fox, Wolf — fur uses "skin" so changing fur/skin hex colours the ears cohesively!
    p = Part()
    _tri_ears(p, [(23.6, 12.0), (24.6, 3.6), (29.8, 9.2)])
    pb = Part()
    _tri_ears(pb, [(23.6, 12.0), (24.6, 3.6), (29.8, 9.2)], inner_mat=None)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_cat", im, imb, *_ear_walk(im, imb, dy=-1))

    p = Part()
    _tri_ears(p, [(22.8, 12.4), (22.6, 1.6), (29.8, 9.0)], tip_mat="charcoal", tip_cut=2.5)
    pb = Part()
    _tri_ears(pb, [(22.8, 12.4), (22.6, 1.6), (29.8, 9.0)], tip_mat="charcoal", tip_cut=2.5, inner_mat=None)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_fox", im, imb, *_ear_walk(im, imb, dy=-1))

    p = Part()
    _tri_ears(p, [(23.6, 11.8), (25.8, 2.8), (29.2, 10.0)])
    pb = Part()
    _tri_ears(pb, [(23.6, 11.8), (25.8, 2.8), (29.2, 10.0)], inner_mat=None)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_wolf", im, imb, *_ear_walk(im, imb, dy=-1))

    # Dog: floppy side ears
    def dog_ear(sgn_tilt=0.0):
        q = Part()
        for sgn in (1, -1):
            q.capsule([(CX - sgn * 6.8, 10.2), (CX - sgn * 9.5 - sgn_tilt, 14.6), (CX - sgn * 9.6 - sgn_tilt * 1.4, 20.0)], [2.0, 2.75, 2.25], "skin", bias=1)
        return q.to_image(soft=("skin",))
    im = dog_ear(0.0)
    _add_variants(out, "ears_dog", im, im, dog_ear(0.9), dog_ear(-0.9), dog_ear(-0.9), dog_ear(0.9))

    # Rabbit: tall upright ears
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        pts = [(CX - sgn * 3.6, 10.4), (CX - sgn * 4.6, 4.6), (CX - sgn * 5.0, 0.8)]
        p.capsule(pts, [1.9, 2.2, 1.5], "skin")
        p.capsule(pts, [0.85, 1.05, 0.6], "inner_ear", flat=0.5)
        pb.capsule(pts, [1.9, 2.2, 1.5], "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_rabbit", im, imb, *_ear_walk(im, imb, tilt=3.0))

    # Bear & Panda: round top ears
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 6.5, 9.0, 2.9, 2.8, "skin")
        p.ellipse(CX - sgn * 6.5, 9.3, 1.5, 1.4, "muzzle", flat=0.4)
        pb.ellipse(CX - sgn * 6.5, 9.0, 2.9, 2.8, "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_bear", im, imb, *_ear_walk(im, imb, dy=-1))

    p = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 6.6, 9.0, 3.0, 2.9, "charcoal")
    im = p.to_image()
    _add_variants(out, "ears_panda", im, im, *_ear_walk(im, im, dy=-1))

    # Mouse: big round ears
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 7.8, 9.4, 4.2, 4.0, "skin")
        p.ellipse(CX - sgn * 7.8, 9.6, 2.6, 2.4, "inner_ear", flat=0.5)
        pb.ellipse(CX - sgn * 7.8, 9.4, 4.2, 4.0, "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_mouse", im, imb, *_ear_walk(im, imb, dy=-1))

    # Tiger: rounded ears with white back spot!
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 6.6, 9.2, 2.9, 2.7, "skin")
        p.ellipse(CX - sgn * 6.6, 9.6, 1.5, 1.3, "charcoal", flat=0.3)
        pb.ellipse(CX - sgn * 6.6, 9.2, 2.9, 2.7, "skin")
        pb.ellipse(CX - sgn * 6.6, 9.2, 1.35, 1.2, "muzzle", flat=0.4)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_tiger", im, imb, *_ear_walk(im, imb, dy=-1))

    # Raccoon: rounded dark-rimmed ears with pale inner trim
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.poly([(CX - sgn * 4.2, 10.6), (CX - sgn * 8.4, 5.2), (CX - sgn * 9.0, 11.8)], "charcoal", round_=0.8)
        p.poly([(CX - sgn * 4.8, 10.2), (CX - sgn * 7.8, 6.4), (CX - sgn * 8.0, 11.2)], "muzzle", flat=0.4, round_=0.5)
        pb.poly([(CX - sgn * 4.2, 10.6), (CX - sgn * 8.4, 5.2), (CX - sgn * 9.0, 11.8)], "skin", round_=0.8)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_raccoon", im, imb, *_ear_walk(im, imb, dy=-1))

    # Goat: wide outward drooping ears
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        pts = [(CX - sgn * 7.2, 11.6), (CX - sgn * 12.2, 13.4), (CX - sgn * 14.0, 15.6)]
        p.capsule(pts, [1.5, 1.85, 1.0], "skin")
        p.capsule([(CX - sgn * 8.0, 12.1), (CX - sgn * 12.2, 13.8)], [0.75, 0.65], "inner_ear", flat=0.5)
        pb.capsule(pts, [1.5, 1.85, 1.0], "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_goat", im, imb, *_ear_walk(im, imb, tilt=4.0))

    # Owl: feathered ear tufts ("horns")
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        pts = [(CX - sgn * 5.2, 11.2), (CX - sgn * 8.6, 6.2), (CX - sgn * 10.8, 4.4)]
        p.capsule(pts, [2.0, 1.45, 0.55], "skin")
        p.capsule([(CX - sgn * 8.2, 6.8), (CX - sgn * 10.4, 4.8)], [0.8, 0.35], "muzzle", flat=0.4)
        pb.capsule(pts, [2.0, 1.45, 0.55], "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_owl", im, imb, *_ear_walk(im, imb, dy=-1))

    # Frog: cute cheek gill/fin discs
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.ellipse(CX - sgn * 8.8, 17.8, 2.3, 2.3, "skin")
        p.ellipse(CX - sgn * 8.8, 17.8, 1.25, 1.25, "frog_belly", flat=0.4)
        pb.ellipse(CX - sgn * 8.8, 17.8, 2.3, 2.3, "skin")
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_frog", im, imb, *_ear_walk(im, imb, dy=-1))

    # Dragonkin: small reptilian cheek frills (never look like furry cat/fox ears)
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.poly([(CX - sgn * 8.0, 14.2), (CX - sgn * 12.2, 13.2), (CX - sgn * 12.8, 17.2), (CX - sgn * 11.4, 20.4), (CX - sgn * 8.0, 19.4)], "scale_belly", round_=0.3)
        p.capsule([(CX - sgn * 8.0, 14.2), (CX - sgn * 12.2, 13.2)], [0.9, 0.45], "skin")
        p.capsule([(CX - sgn * 8.2, 16.8), (CX - sgn * 12.8, 17.2)], [0.85, 0.4], "skin")
        p.capsule([(CX - sgn * 8.0, 19.2), (CX - sgn * 11.4, 20.4)], [0.8, 0.35], "skin")
        pb.poly([(CX - sgn * 8.0, 14.2), (CX - sgn * 12.2, 13.2), (CX - sgn * 12.8, 17.2), (CX - sgn * 11.4, 20.4), (CX - sgn * 8.0, 19.4)], "skin", round_=0.3)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_dragonkin", im, imb, *_ear_walk(im, imb, tilt=2.0))

    # Elf ears unified key (keep race_elf_ears too)
    p = Part()
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 8.0, 18.6), (CX - sgn * 12.0, 15.8), (CX - sgn * 14.2, 13.0)], [1.85, 1.15, 0.35], "skin")
    im = p.to_image(soft=("skin",))
    _add_variants(out, "ears_elf", im, im, *_ear_walk(im, im, dy=-1))

    # Cat folded (Scottish Fold): rounded forward-folded ear flaps hugging upper sides of head
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        p.poly([
            (CX - sgn * 4.8, 9.0), (CX - sgn * 8.8, 9.6),
            (CX - sgn * 10.6, 13.6), (CX - sgn * 7.6, 13.2),
        ], "skin", round_=1.0)
        p.capsule([(CX - sgn * 7.6, 12.6), (CX - sgn * 10.0, 13.2)], [0.55, 0.45], "skin", bias=-1)
        pb.poly([
            (CX - sgn * 4.8, 9.0), (CX - sgn * 8.8, 9.6),
            (CX - sgn * 10.4, 13.0), (CX - sgn * 7.2, 12.4),
        ], "skin", round_=1.0)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_cat_fold", im, imb, *_ear_walk(im, imb, dy=-1))

    # Cat big (Oriental / Siamese / Corgi): tall wide prominent flared ears
    p = Part()
    _tri_ears(p, [(21.4, 13.0), (20.6, 1.4), (30.2, 8.6)])
    pb = Part()
    _tri_ears(pb, [(21.4, 13.0), (20.6, 1.4), (30.2, 8.6)], inner_mat=None)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_cat_big", im, imb, *_ear_walk(im, imb, dy=-1))

    # Dog pointed (Shiba / Husky / GSD / Ridgeback / Bangkaew): sturdy broad-based rounded-tip dog ears (not pointy fox/cat!)
    p = Part()
    pb = Part()
    for sgn in (1, -1):
        pts = [(CX - sgn * 8.6, 12.0), (CX - sgn * 7.4, 3.2), (CX - sgn * 5.4, 3.0), (CX - sgn * 2.4, 9.6)]
        p.poly(pts, "skin", round_=1.2)
        p.poly([
            (CX - sgn * 7.2, 10.6), (CX - sgn * 6.5, 5.2),
            (CX - sgn * 5.5, 5.2), (CX - sgn * 3.8, 9.6),
        ], "inner_ear", flat=0.5, round_=0.6)
        pb.poly(pts, "skin", round_=1.2)
    im, imb = p.to_image(soft=("skin",)), pb.to_image(soft=("skin",))
    _add_variants(out, "ears_dog_point", im, imb, *_ear_walk(im, imb, dy=-1))

    # Dog long floppy (Beagle / hound): long velvety pendulous ears past jaw
    def dog_long_ear(sgn_tilt=0.0):
        q = Part()
        for sgn in (1, -1):
            q.capsule([
                (CX - sgn * 6.6, 9.6),
                (CX - sgn * 10.2 - sgn_tilt * 0.7, 14.8),
                (CX - sgn * 11.0 - sgn_tilt * 1.2, 20.8),
                (CX - sgn * 9.6 - sgn_tilt * 1.6, 25.0),
            ], [2.0, 2.85, 3.1, 2.35], "skin", bias=1)
        return q.to_image(soft=("skin",))
    im = dog_long_ear(0.0)
    _add_variants(out, "ears_dog_long", im, im, dog_long_ear(1.0), dog_long_ear(-1.0), dog_long_ear(-1.0), dog_long_ear(1.0))

    # Rabbit lop (Holland Lop): plush long drooping bunny ears
    def rabbit_lop_ear(sgn_tilt=0.0, back=False):
        q = Part()
        for sgn in (1, -1):
            pts = [
                (CX - sgn * 5.8, 9.4),
                (CX - sgn * 9.8 - sgn_tilt * 0.6, 13.6),
                (CX - sgn * 11.2 - sgn_tilt * 1.1, 20.4),
                (CX - sgn * 10.6 - sgn_tilt * 1.5, 26.8),
            ]
            q.capsule(pts, [1.85, 2.55, 2.95, 2.45], "skin", bias=1)
            if not back:
                q.capsule(pts[1:], [1.0, 1.35, 1.1], "inner_ear", flat=0.5)
        return q.to_image(soft=("skin",))
    im, imb = rabbit_lop_ear(0.0, False), rabbit_lop_ear(0.0, True)
    _add_variants(
        out, "ears_rabbit_lop", im, imb,
        rabbit_lop_ear(1.0, False), rabbit_lop_ear(-1.0, False),
        rabbit_lop_ear(-1.0, True), rabbit_lop_ear(1.0, True),
    )


def _tail_item(out, name, build_fn, back_build_fn=None):
    im = build_fn()
    imb = back_build_fn() if back_build_fn else _shift_im(im, -4, 0)
    _add_variants(
        out, name, im, imb,
        _rotate_around(im, 7, (37, 43)), _rotate_around(im, -7, (37, 43)),
        _rotate_around(imb, 8, (32, 43)), _rotate_around(imb, -8, (32, 43)),
    )


def _build_tails(out):
    def tube(pts, rad, mat="skin", tip_clip=None, tip_mat="muzzle", bias=0):
        p = Part()
        p.capsule(pts, rad, mat, bias=bias)
        if tip_clip is not None:
            p.capsule(pts, rad, tip_mat, clip=tip_clip)
        return p.to_image(soft=("skin",))

    # 1. cat
    _tail_item(out, "tail_cat", lambda: tube([(37.4, 43.2), (43.0, 42.6), (46.8, 38.8), (48.4, 33.4), (47.6, 28.2)], [1.5, 1.4, 1.3, 1.15, 1.0]))
    # 2. dog (happy curled wagging tail)
    _tail_item(out, "tail_dog", lambda: tube([(37.4, 43.2), (42.0, 41.4), (44.4, 37.2), (43.2, 33.4)], [1.65, 2.0, 1.8, 1.25]))
    # 3. fox (fluffy white-tipped brush)
    _tail_item(out, "tail_fox", lambda: tube([(37.4, 43.2), (43.6, 43.8), (48.2, 40.0), (50.0, 34.4), (49.0, 29.2)], [1.8, 3.2, 3.7, 3.2, 2.0], tip_clip=Y < 32.8))
    # 4. wolf (bushy jagged grey/pale tip)
    _tail_item(out, "tail_wolf", lambda: tube([(37.4, 43.2), (43.6, 44.2), (48.2, 40.6), (50.2, 35.6), (49.8, 31.2)], [1.6, 2.7, 2.9, 2.4, 1.35], tip_clip=Y < 33.5))

    # 5. rabbit (pom-pom: side on front, centred on back!)
    def rab(cx):
        p = Part()
        p.ellipse(cx, 44.0, 2.9, 2.7, "muzzle")
        return p.to_image()
    _tail_item(out, "tail_rabbit", lambda: rab(38.0), lambda: rab(CX))

    # 6. bear (round nub)
    def bear_t(cx):
        p = Part()
        p.ellipse(cx, 44.4, 2.2, 2.0, "skin")
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_bear", lambda: bear_t(37.6), lambda: bear_t(CX))

    # 7. mouse (thin curved pink tail)
    _tail_item(out, "tail_mouse", lambda: tube([(37.4, 43.2), (44.0, 45.0), (49.0, 42.0), (51.0, 37.0), (49.6, 33.0)], [0.9, 0.8, 0.7, 0.6, 0.5], mat="nose_pink"))

    # 8. tiger (long tail with charcoal ring bands)
    def tiger_t():
        pts = [(37.4, 43.2), (43.8, 43.4), (48.0, 39.2), (49.4, 33.6), (48.4, 28.6)]
        p = Part()
        p.capsule(pts, [1.55, 1.5, 1.4, 1.3, 1.1], "skin")
        for ry in (39.5, 34.8):
            p.capsule(pts, [1.55, 1.5, 1.4, 1.3, 1.1], "charcoal", clip=(Y >= ry - 1.0) & (Y <= ry + 1.0))
        p.capsule(pts, [1.55, 1.5, 1.4, 1.3, 1.1], "charcoal", clip=Y < 30.8)
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_tiger", tiger_t)

    # 9. panda (round charcoal pom)
    def pan_t(cx):
        p = Part()
        p.ellipse(cx, 44.2, 2.5, 2.3, "charcoal")
        return p.to_image()
    _tail_item(out, "tail_panda", lambda: pan_t(37.6), lambda: pan_t(CX))

    # 10. raccoon (thick striped bushy tail)
    def rac_t():
        pts = [(37.4, 43.2), (43.6, 44.0), (48.0, 40.4), (49.6, 35.0), (48.8, 30.2)]
        rad = [1.8, 3.0, 3.3, 2.9, 1.8]
        p = Part()
        p.capsule(pts, rad, "skin")
        for clip_cond in ((Y >= 39.4) & (Y <= 41.4), (Y >= 34.6) & (Y <= 36.6), Y < 31.8):
            p.capsule(pts, rad, "charcoal", clip=clip_cond)
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_raccoon", rac_t)

    # 11. goat (perky short tufted tail)
    _tail_item(out, "tail_goat", lambda: tube([(37.2, 43.4), (40.4, 40.2), (41.2, 36.8)], [1.5, 1.8, 1.1], tip_clip=Y < 38.6))

    # 12. owl (fanned layered tail feathers)
    def owl_t(ox=38.0):
        p = Part()
        for ang, dx in ((-0.35, -1.6), (0.0, 0.0), (0.35, 1.6)):
            p.ellipse(ox + 2.2 + dx, 45.4, 1.7, 3.8, "skin", rot=ang)
        p.ellipse(ox + 2.2, 47.4, 3.2, 1.3, "muzzle", flat=0.3)
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_owl", lambda: owl_t(38.0), lambda: owl_t(CX - 2.2))

    # 13. frog (aquatic tadpole-fin tail)
    def frog_t():
        pts = [(37.4, 43.4), (43.2, 43.8), (47.8, 40.4), (49.8, 36.0)]
        p = Part()
        p.capsule([(42.0, 43.6), (48.2, 39.2), (51.0, 34.4)], [2.2, 3.0, 1.8], "frog_belly", flat=0.35)
        p.capsule(pts, [1.4, 1.3, 1.1, 0.7], "skin")
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_frog", frog_t)

    # 14. dragonkin / lizard (thick armored dragon tail with dorsal spikes & pale belly)
    def drag_t():
        pts = [(35.8, 43.4), (43.0, 45.6), (49.4, 43.2), (53.0, 36.8), (52.4, 30.8)]
        p = Part()
        p.capsule([(36.4, 44.6), (43.2, 46.8), (49.6, 44.4)], [1.75, 1.7, 1.2], "scale_belly", flat=0.25)
        p.capsule(pts, [2.7, 2.55, 2.15, 1.55, 0.85], "skin")
        for sx, sy in ((41.8, 42.4), (46.8, 40.6), (50.8, 36.6)):
            p.poly([(sx - 1.3, sy + 1.2), (sx - 0.3, sy - 2.4), (sx + 1.3, sy + 1.0)], "horn")
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_dragonkin", drag_t)

    # 15. demon tail unified key (keep race_demon_tail too)
    def dem_t():
        p = Part()
        p.capsule([(37.4, 43.2), (43.6, 44.8), (47.6, 41.2), (49.2, 35.2), (48.8, 31.4)], [1.05, 1.05, 0.9, 0.8, 0.65], "skin", bias=1)
        p.poly([(48.8, 26.2), (51.6, 30.8), (48.8, 32.8), (46.0, 30.8)], "skin", bias=1)
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_demon", dem_t)

    # 16. thin (Siamese / Russian Blue / Dalmatian / Ridgeback — sleek slender whip tail)
    _tail_item(
        out, "tail_thin",
        lambda: tube([(37.4, 43.2), (43.6, 43.8), (48.0, 39.6), (50.0, 33.4), (51.4, 27.4)], [1.05, 0.95, 0.85, 0.72, 0.58]),
        lambda: tube([(CX, 44.2), (CX + 5.6, 43.6), (CX + 9.6, 39.2), (CX + 11.2, 32.8), (CX + 12.2, 27.0)], [1.05, 0.95, 0.85, 0.72, 0.58]),
    )

    # 17. fluff (Persian / Golden / Pomeranian / GSD — big luxurious plume tail, pure fur)
    _tail_item(
        out, "tail_fluff",
        lambda: tube([(37.2, 43.2), (43.4, 44.2), (48.4, 40.0), (50.6, 33.6), (48.8, 27.8)], [2.0, 3.5, 4.1, 3.7, 2.4]),
        lambda: tube([(CX, 44.2), (CX + 5.8, 44.2), (CX + 10.6, 39.6), (CX + 12.2, 33.2), (CX + 10.4, 27.6)], [2.0, 3.5, 4.1, 3.7, 2.4]),
    )

    # 18. curl (Shiba / Husky / Bangkaew — tight spiral curled-over-back tail)
    def curl_front():
        p = Part()
        p.capsule([(37.2, 43.2), (43.0, 41.6), (46.4, 37.0), (45.0, 32.2), (40.8, 32.2), (39.6, 35.8)], [1.85, 2.35, 2.55, 2.35, 1.9, 1.35], "skin")
        return p.to_image(soft=("skin",))
    def curl_back():
        p = Part()
        p.capsule([(CX, 44.2), (CX + 4.4, 42.6), (CX + 5.6, 37.6), (CX + 2.4, 33.8), (CX - 2.0, 34.6), (CX - 2.6, 38.4)], [2.0, 2.45, 2.55, 2.35, 1.9, 1.4], "skin")
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_curl", curl_front, curl_back)

    # 19. stub (Corgi / short bob tail)
    def stub_front():
        p = Part()
        p.capsule([(37.4, 43.4), (40.6, 41.8)], [2.0, 1.85], "skin")
        return p.to_image(soft=("skin",))
    def stub_back():
        p = Part()
        p.ellipse(CX, 43.6, 2.5, 2.25, "skin")
        return p.to_image(soft=("skin",))
    _tail_item(out, "tail_stub", stub_front, stub_back)


def _build_horns(out):
    # small
    p = Part()
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 5.0, 10.2), (CX - sgn * 6.0, 6.4), (CX - sgn * 4.8, 3.8)], [1.6, 1.05, 0.35], "horn")
    im = p.to_image(glossy=("horn",))
    _add_variants(out, "horns_small", im, im, *_ear_walk(im, im, dy=-1))

    # ram (curled spirals)
    p = Part()
    for sgn in (1, -1):
        p.capsule([
            (CX - sgn * 6.0, 10.6), (CX - sgn * 9.4, 8.6), (CX - sgn * 11.8, 11.4),
            (CX - sgn * 11.0, 14.6), (CX - sgn * 8.8, 15.2),
        ], [1.75, 1.65, 1.45, 1.05, 0.5], "horn")
    im = p.to_image(glossy=("horn",))
    _add_variants(out, "horns_ram", im, im, *_ear_walk(im, im, dy=-1))

    # antlers (branching deer antlers)
    p = Part()
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 4.6, 10.0), (CX - sgn * 7.8, 5.2), (CX - sgn * 11.2, 1.2)], [1.25, 1.05, 0.5], "antler")
        p.capsule([(CX - sgn * 6.4, 7.2), (CX - sgn * 6.2, 2.4)], [0.85, 0.45], "antler")
        p.capsule([(CX - sgn * 9.2, 3.6), (CX - sgn * 12.6, 3.4)], [0.75, 0.4], "antler")
    im = p.to_image()
    _add_variants(out, "horns_antlers", im, im, *_ear_walk(im, im, dy=-1))

    # dragon (swept-back ridged horns + gold collar band)
    p = Part()
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 5.2, 10.2), (CX - sgn * 9.0, 5.4), (CX - sgn * 12.4, 2.4)], [1.75, 1.25, 0.45], "horn")
        p.capsule([(CX - sgn * 6.6, 8.6), (CX - sgn * 7.6, 7.2)], [1.55, 1.35], "gold", flat=0.2)
    im = p.to_image(glossy=("horn", "gold"))
    _add_variants(out, "horns_dragon", im, im, *_ear_walk(im, im, dy=-1))


def _build_markings(out):
    # All markings paint with "main" so Look v3 look.markColor tints them freely!
    # 1. stripes (bold tiger/tabby stripes on forehead, cheeks & arms — readable on ALL 14 animal heads incl. frog/dragonkin/owl!)
    def mk_stripes(frame, back=False):
        ldx, ldy, lb, rdx, rdy, rb = arm_pose(frame)
        p = Part()
        if not back:
            for x0, x1 in ((-2.4, -1.9), (0.0, 0.0), (2.4, 1.9)):
                p.capsule([(CX + x0, 8.8), (CX + x1, 13.0)], [0.8, 0.5], "main", flat=0.35)
            for sgn in (1, -1):
                p.capsule([(CX - sgn * 9.4, 19.8), (CX - sgn * 6.0, 20.6)], [0.75, 0.48], "main", flat=0.35)
                p.capsule([(CX - sgn * 9.2, 22.2), (CX - sgn * 6.2, 22.8)], [0.68, 0.42], "main", flat=0.35)
        else:
            for y0 in (11.2, 14.8, 18.4):
                p.capsule([(CX - 4.0, y0), (CX + 4.0, y0)], [0.7, 0.7], "main", flat=0.35)
        for sgn, dx, dy in ((1, ldx, ldy), (-1, rdx, rdy)):
            p.capsule([(CX - sgn * 7.6 + dx * 0.5, 34.4 + dy * 0.5), (CX - sgn * 9.8 + dx, 36.2 + dy)], [0.85, 0.6], "main", flat=0.35)
        return p.to_image(soft=())
    _add_variants(
        out, "mark_stripes",
        mk_stripes("", False), mk_stripes("", True),
        mk_stripes("_s1", False), mk_stripes("_s2", False),
        mk_stripes("_s1", True), mk_stripes("_s2", True),
    )

    # 2. spots (asymmetrical bold spots on brow, wide cheeks & arms — readable on every species head)
    def mk_spots(frame, back=False):
        ldx, ldy, _, rdx, rdy, _ = arm_pose(frame)
        p = Part()
        if not back:
            p.ellipse(27.2, 11.4, 1.75, 1.4, "main", flat=0.35)
            p.ellipse(36.4, 13.2, 1.35, 1.1, "main", flat=0.35)
            p.ellipse(23.6, 20.4, 1.65, 1.35, "main", flat=0.35)
            p.ellipse(38.8, 19.6, 1.5, 1.35, "main", flat=0.35)
        else:
            p.ellipse(27.6, 13.0, 1.85, 1.45, "main", flat=0.35)
            p.ellipse(35.8, 15.6, 1.6, 1.35, "main", flat=0.35)
            p.ellipse(29.8, 19.4, 1.35, 1.15, "main", flat=0.35)
        p.ellipse(22.4 + ldx, 37.8 + ldy, 1.3, 1.2, "main", flat=0.35)
        p.ellipse(2 * CX - 22.4 + rdx, 36.6 + rdy, 1.2, 1.15, "main", flat=0.35)
        return p.to_image(soft=())
    _add_variants(
        out, "mark_spots",
        mk_spots("", False), mk_spots("", True),
        mk_spots("_s1", False), mk_spots("_s2", False),
        mk_spots("_s1", True), mk_spots("_s2", True),
    )

    # 3. eyemask (frames eyes cleanly, sits under eyes; back shows head-band tie)
    p = Part()
    p.poly([
        (CX - 8.4, 15.6), (CX + 8.4, 15.6), (CX + 8.2, 20.5),
        (CX + 2.4, 19.8), (CX, 20.6), (CX - 2.4, 19.8), (CX - 8.2, 20.5),
    ], "main", flat=0.3, round_=0.8)
    pb = Part()
    pb.ellipse(CX, 16.8, 8.2, 6.0, "main", clip=(Y >= 15.8) & (Y <= 18.8), flat=0.3)
    im, imb = p.to_image(soft=()), pb.to_image(soft=())
    _add_variants(out, "mark_eyemask", im, imb, *_ear_walk(im, imb, dy=-1))

    # 4. belly (fluffy throat/neck collar fur visible only above outfit neckline — never paints over clothes!)
    def mk_belly(frame, back=False):
        p = Part()
        if not back:
            p.poly([(28.6, 25.0), (34.4, 25.0), (34.6, 29.4), (CX, 30.0), (28.4, 29.4)], "main", flat=0.25, round_=0.8)
        else:
            p.poly([(29.0, 25.2), (34.0, 25.2), (34.0, 29.2), (29.0, 29.2)], "main", flat=0.25, round_=0.6)
        im = p.to_image(outline=False, sep=False, soft=())
        return _shift_im(im, 0, -1) if frame == "_s1" else im
    _add_variants(
        out, "mark_belly",
        mk_belly("", False), mk_belly("", True),
        mk_belly("_s1", False), mk_belly("_s2", False),
        mk_belly("_s1", True), mk_belly("_s2", True),
    )

    # 5. socks (exposed paw mitts on hands synced to arm_pose — never paints over shoes/boots!)
    def mk_socks(frame):
        ldx, ldy, lb, rdx, rdy, rb = arm_pose(frame)
        p = Part()
        p.ellipse(22.4 + ldx, 39.6 + ldy, 1.9, 2.0, "main", bias=lb)
        p.ellipse(2 * CX - 22.4 + rdx, 39.6 + rdy, 1.9, 2.0, "main", bias=rb)
        return p.to_image(outline=False, sep=False, soft=())
    s0, s1, s2 = mk_socks(""), mk_socks("_s1"), mk_socks("_s2")
    _add_variants(out, "mark_socks", s0, s0, s1, s2, s1, s2)

    # 6. chest_v (bold white V crescent right on exposed throat/collar fur — Asiatic Black Bear หมีควาย, never covers shirt!)
    def mk_chest_v(frame, back=False):
        p = Part()
        if not back:
            p.capsule([(CX - 3.6, 25.8), (CX, 29.6), (CX + 3.6, 25.8)], [1.15, 1.25, 1.15], "main", flat=0.25)
        else:
            p.capsule([(CX - 2.6, 26.8), (CX + 2.6, 26.8)], [0.8, 0.8], "main", flat=0.25)
        im = p.to_image(outline=False, sep=False, soft=())
        return _shift_im(im, 0, -1) if frame == "_s1" else im
    _add_variants(
        out, "mark_chest_v",
        mk_chest_v("", False), mk_chest_v("", True),
        mk_chest_v("_s1", False), mk_chest_v("_s2", False),
        mk_chest_v("_s1", True), mk_chest_v("_s2", True),
    )


def _build_coats(out):
    """
    9 non-solid coat patterns working on every furry head + exposed neck & paws (front, back, walk).
    Rendered UNDER outfit_* so clothes and shoes always sit cleanly on top of fur.
    Uses 'main' (= look.coatColor2) and 'trim' (= look.coatColor3); ears & tail also tint to
    coatColor2 automatically when look.coat == 'point'.
    """
    HEAD_CLIP = (
        (((X - CX) / 8.8) ** 2 + ((Y - 16.4) / 8.15) ** 2 <= 1.0)
        | ((((X - CX) / 8.3) ** 2 + ((Y - 20.4) / 6.3) ** 2 <= 1.0) & (Y > 17.6))
    )
    NO_NOSE = (((X - CX) / 2.65) ** 2 + ((Y - 21.55) / 1.65) ** 2) > 1.0
    CLIP = HEAD_CLIP & NO_NOSE

    def add_hands(p, frame, mat_l="main", mat_r=None):
        ldx, ldy, lb, rdx, rdy, rb = arm_pose(frame)
        p.ellipse(22.4 + ldx, 39.6 + ldy, 1.9, 2.0, mat_l, bias=lb)
        p.ellipse(2 * CX - 22.4 + rdx, 39.6 + rdy, 1.9, 2.0, mat_r or mat_l, bias=rb)

    def add_neck(p, mat="main", back=False):
        if not back:
            p.poly([(29.0, 25.0), (34.0, 25.0), (34.2, 29.8), (28.8, 29.8)], mat, flat=0.25, round_=0.5)
        else:
            p.poly([(29.2, 25.2), (33.8, 25.2), (33.8, 29.6), (29.2, 29.6)], mat, flat=0.25, round_=0.5)

    def reg_coat(cid, head_fn, body_fn):
        hf, hb = head_fn(False), head_fn(True)
        _add_variants(out, "coat_" + cid, hf, hb, *_ear_walk(hf, hb, dy=-1))
        _add_variants(
            out, "coat_" + cid + "_body",
            body_fn("", False), body_fn("", True),
            body_fn("_s1", False), body_fn("_s2", False),
            body_fn("_s1", True), body_fn("_s2", True),
        )

    # 1. tabby: classic M forehead stripes + twin cheek stripes + back head stripes + pale neck & paws
    def tabby_head(back):
        p = Part()
        if not back:
            p.ellipse(CX, 24.4, 3.8, 2.0, "trim", clip=CLIP, flat=0.35)
            p.capsule([(CX, 8.6), (CX, 13.8)], [0.85, 0.55], "main", clip=HEAD_CLIP, flat=0.3)
            for sgn in (1, -1):
                p.capsule([(CX - sgn * 3.0, 9.0), (CX - sgn * 1.9, 13.4)], [0.8, 0.5], "main", clip=HEAD_CLIP, flat=0.3)
                p.capsule([(CX - sgn * 1.9, 13.2), (CX - sgn * 0.4, 10.6)], [0.5, 0.45], "main", clip=HEAD_CLIP, flat=0.3)
                p.capsule([(CX - sgn * 8.6, 19.6), (CX - sgn * 5.2, 20.5)], [0.75, 0.45], "main", clip=HEAD_CLIP, flat=0.3)
                p.capsule([(CX - sgn * 8.2, 22.0), (CX - sgn * 5.2, 22.6)], [0.7, 0.42], "main", clip=HEAD_CLIP, flat=0.3)
        else:
            for y0 in (10.8, 14.2, 17.6, 21.0):
                p.capsule([(CX - 4.8, y0), (CX + 4.8, y0)], [0.75, 0.75], "main", clip=HEAD_CLIP, flat=0.3)
            p.capsule([(CX, 9.2), (CX, 22.6)], [0.72, 0.72], "main", clip=HEAD_CLIP, flat=0.3)
        return p.to_image(outline=False, sep=False, soft=())

    def tabby_body(frame, back):
        p = Part()
        add_neck(p, "trim" if not back else "main", back)
        add_hands(p, frame, "trim")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("tabby", tabby_head, tabby_body)

    # 2. point (colour-point: Siamese dark diamond face mask + dark hands; ears & tail also auto-tint to coatColor2!)
    def point_head(back):
        p = Part()
        if not back:
            p.ellipse(CX, 20.0, 5.8, 4.4, "main", clip=HEAD_CLIP, flat=0.2)
            p.ellipse(CX, 17.8, 5.2, 3.0, "main", clip=HEAD_CLIP, flat=0.2)
            p.ellipse(CX, 22.8, 3.8, 2.4, "main", clip=HEAD_CLIP, flat=0.2)
        else:
            p.ellipse(CX, 24.4, 5.4, 2.0, "main", clip=HEAD_CLIP, flat=0.3)
        return p.to_image(outline=False, sep=False, soft=())

    def point_body(frame, back):
        p = Part()
        add_hands(p, frame, "main")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("point", point_head, point_body)

    # 3. calico: bold asymmetric orange ('main') & black ('trim') patches on face + mismatched paws
    def calico_head(back):
        p = Part()
        if not back:
            p.ellipse(CX - 5.2, 12.6, 5.4, 4.8, "main", clip=CLIP, flat=0.25)
            p.ellipse(CX - 6.8, 19.6, 3.8, 4.2, "main", clip=CLIP, flat=0.25)
            p.ellipse(CX + 5.2, 13.4, 5.2, 4.6, "trim", clip=CLIP, flat=0.25)
            p.ellipse(CX + 6.6, 21.8, 3.4, 3.2, "trim", clip=CLIP, flat=0.25)
        else:
            p.ellipse(CX - 4.6, 13.2, 5.8, 5.4, "main", clip=HEAD_CLIP, flat=0.25)
            p.ellipse(CX + 4.4, 18.8, 5.8, 5.2, "trim", clip=HEAD_CLIP, flat=0.25)
            p.ellipse(CX + 5.0, 11.4, 3.8, 3.4, "trim", clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def calico_body(frame, back):
        p = Part()
        add_hands(p, frame, "main", "trim")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("calico", calico_head, calico_body)

    # 4. tortie (tortoiseshell mottled 'main' orange + 'trim' gold flecks over dark coat + mottled paws)
    def tortie_head(back):
        p = Part()
        if not back:
            for ex, ey, rx, ry, m in (
                (CX - 3.8, 11.4, 3.2, 2.5, "main"),
                (CX + 1.8, 10.6, 2.4, 1.9, "trim"),
                (CX + 5.6, 14.4, 2.8, 2.4, "main"),
                (CX - 6.4, 18.8, 2.7, 2.3, "trim"),
                (CX + 6.2, 20.6, 2.9, 2.5, "main"),
                (CX - 3.2, 23.4, 2.8, 2.1, "main"),
                (CX + 3.0, 23.6, 2.5, 1.9, "trim"),
                (CX - 0.6, 14.4, 1.9, 1.6, "trim"),
            ):
                p.ellipse(ex, ey, rx, ry, m, clip=CLIP, flat=0.25)
        else:
            for ex, ey, rx, ry, m in (
                (CX - 4.4, 12.2, 3.4, 2.7, "main"),
                (CX + 3.2, 12.8, 3.0, 2.5, "trim"),
                (CX - 2.6, 17.6, 3.2, 2.6, "trim"),
                (CX + 4.8, 19.2, 3.2, 2.7, "main"),
                (CX - 5.2, 21.4, 2.8, 2.2, "main"),
                (CX + 0.6, 22.2, 2.6, 2.0, "trim"),
            ):
                p.ellipse(ex, ey, rx, ry, m, clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def tortie_body(frame, back):
        p = Part()
        add_hands(p, frame, "trim", "main")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("tortie", tortie_head, tortie_body)

    # 5. tuxedo: white blaze + crisp white lower muzzle/chin + white neck fur + white hands (never covers shirt/shoes!)
    def tuxedo_head(back):
        p = Part()
        if not back:
            p.poly([(CX - 1.15, 11.4), (CX + 1.15, 11.4), (CX + 2.2, 20.6), (CX - 2.2, 20.6)], "main", clip=CLIP, flat=0.25, round_=0.5)
            p.poly([
                (CX - 5.6, 20.8), (CX + 5.6, 20.8), (CX + 6.0, 24.6),
                (CX, 26.6), (CX - 6.0, 24.6),
            ], "main", clip=CLIP, flat=0.25, round_=0.8)
        else:
            p.ellipse(CX, 25.0, 6.2, 2.2, "main", clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def tuxedo_body(frame, back):
        p = Part()
        add_neck(p, "main", back)
        add_hands(p, frame, "main")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("tuxedo", tuxedo_head, tuxedo_body)

    # 6. husky: widow's-peak dark cap + crisp white eye-frames, cheeks, muzzle, brow pips, neck & hands
    def husky_head(back):
        p = Part()
        if not back:
            p.poly([
                (CX - 8.8, 18.6), (CX + 8.8, 18.6), (CX + 8.0, 24.6),
                (CX, 26.8), (CX - 8.0, 24.6),
            ], "main", clip=CLIP, flat=0.25, round_=0.8)
            for sgn in (1, -1):
                p.ellipse(CX - sgn * 4.1, 17.6, 3.5, 2.8, "main", clip=CLIP, flat=0.25)
                p.ellipse(CX - sgn * 3.1, 13.2, 1.35, 0.95, "main", clip=HEAD_CLIP, flat=0.25)
            p.capsule([(CX, 15.8), (CX, 20.6)], [1.15, 1.5], "main", clip=CLIP, flat=0.25)
        else:
            p.ellipse(CX, 24.4, 7.6, 2.8, "main", clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def husky_body(frame, back):
        p = Part()
        add_neck(p, "main", back)
        add_hands(p, frame, "main")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("husky", husky_head, husky_body)

    # 7. urajiro (Shiba/Pom cream underside: warm cheeks/muzzle/jaw + maro brow dots + cream neck & hands)
    def urajiro_head(back):
        p = Part()
        if not back:
            p.poly([
                (CX - 8.8, 20.2), (CX - 4.4, 20.4), (CX, 21.4), (CX + 4.4, 20.4), (CX + 8.8, 20.2),
                (CX + 8.2, 24.8), (CX, 26.8), (CX - 8.2, 24.8),
            ], "main", clip=CLIP, flat=0.25, round_=0.8)
            for sgn in (1, -1):
                p.ellipse(CX - sgn * 3.6, 13.4, 1.35, 0.9, "main", clip=HEAD_CLIP, flat=0.25)
        else:
            p.ellipse(CX, 24.8, 7.2, 2.4, "main", clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def urajiro_body(frame, back):
        p = Part()
        add_neck(p, "main", back)
        add_hands(p, frame, "main")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("urajiro", urajiro_head, urajiro_body)

    # 8. saddle (Beagle tri-colour & GSD black-and-tan):
    # 'main' (coatColor2) = dark back-of-head & nape saddle
    # 'trim' (coatColor3) = blaze + muzzle + neck & hands (white on Beagle, dark muzzle mask on GSD)
    def saddle_head(back):
        p = Part()
        if not back:
            p.poly([(CX - 1.15, 11.4), (CX + 1.15, 11.4), (CX + 2.0, 20.6), (CX - 2.0, 20.6)], "trim", clip=CLIP, flat=0.25, round_=0.5)
            p.ellipse(CX, 23.8, 5.2, 3.1, "trim", clip=CLIP, flat=0.25)
        else:
            p.ellipse(CX, 15.2, 7.4, 5.8, "main", clip=HEAD_CLIP & (Y < 20.6), flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def saddle_body(frame, back):
        p = Part()
        add_neck(p, "trim" if not back else "main", back)
        add_hands(p, frame, "trim")
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("saddle", saddle_head, saddle_body)

    # 9. dalmatian: clean crisp outline-free Dalmatian spots over head, neck & hands
    def dal_head(back):
        p = Part()
        if not back:
            for ex, ey, rx, ry in (
                (CX - 4.8, 11.4, 1.55, 1.3),
                (CX + 3.0, 10.6, 1.25, 1.1),
                (CX - 0.8, 13.8, 1.1,  0.95),
                (CX + 6.2, 15.0, 1.5,  1.3),
                (CX - 6.8, 19.8, 1.55, 1.35),
                (CX + 6.4, 21.8, 1.4,  1.2),
                (CX - 3.6, 24.4, 1.25, 1.05),
            ):
                p.ellipse(ex, ey, rx, ry, "main", clip=CLIP, flat=0.25)
        else:
            for ex, ey, rx, ry in (
                (CX - 4.8, 12.0, 1.7,  1.4),
                (CX + 3.6, 11.4, 1.4,  1.25),
                (CX - 0.8, 15.6, 1.5,  1.3),
                (CX + 5.6, 17.6, 1.6,  1.35),
                (CX - 5.4, 20.0, 1.5,  1.3),
                (CX + 1.8, 22.0, 1.4,  1.2),
            ):
                p.ellipse(ex, ey, rx, ry, "main", clip=HEAD_CLIP, flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())

    def dal_body(frame, back):
        ldx, ldy, _, rdx, rdy, _ = arm_pose(frame)
        p = Part()
        p.ellipse(22.4 + ldx, 39.6 + ldy, 1.25, 1.15, "main", flat=0.25)
        p.ellipse(2 * CX - 22.4 + rdx, 39.2 + rdy, 1.2, 1.1, "main", flat=0.25)
        return p.to_image(outline=False, sep=False, soft=())
    reg_coat("dalmatian", dal_head, dal_body)


def build_animals():
    SH.FIXED.update({
        "muzzle": (248, 236, 218),
        "nose_dark": (44, 36, 44),
        "nose_pink": (236, 124, 146),
        "whisker": (90, 80, 90),
        "antler": (166, 118, 72),
        "beak": (244, 178, 44),
        "scale_belly": (186, 224, 168),
        "frog_belly": (196, 234, 140),
    })
    out = {}
    _build_heads(out)
    _build_ears(out)
    _build_tails(out)
    _build_horns(out)
    _build_markings(out)
    _build_coats(out)
    return out
