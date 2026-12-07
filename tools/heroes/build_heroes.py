"""
Hero builder: turns the owner's Gemini pictures (art/heroes/) into recolourable head and body sprites.

One picture = one whole hero, front view, on flat magenta. The tool keys out the background, scales the figure
onto the 64x64 hero grid (neck on row 27, feet on row 58, neck centred on x 32), cuts down to a small palette,
splits it at the neck into a head (face + hair, long hair included) and a body, and repaints skin / hair /
clothes with the recolour keys of tools/avatar/shade.py so js/ui/avatar-color.js recolours them in the game.

    python tools/heroes/build_heroes.py [--preview]

Reads art/heroes/heroes.json:
  {"heroes": [{"id": "boy_spiky", "file": "boy_spiky.png", "job": "warrior",
               "long_hair": false,  # optional: old long hairstyles (ponytail, long, ...) map to this head
               "neck": null,        # optional: source row of the neck when the guess is wrong
               "colors": null}]}    # optional: {"skin"|"hair"|"main"|"trim": [[r,g,b], ...]} source colours
Weapons: art/weapons/<job>_<id>.png, one upright weapon on magenta; optional art/weapons/weapons.json
  {"warrior_sword": {"angle": -40, "length": 28, "grip": 0.82}} -> sprite hero_weapon_<job>_<id>, grip on HAND.
Writes js/data/hero-sprites.js (GENERATED: never edit by hand) and, with --preview, tools/heroes/preview.png.
Design: docs/superpowers/specs/2026-12-07-hero-redesign-design.md
"""
import base64
import colorsys
import io
import json
import sys
from collections import Counter, deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "avatar"))
from shade import KEYS6, ramp  # noqa: E402

GRID = 64
NECK = 27            # first row of the body piece
FEET = 58            # lowest row of the figure
NECK_X = 32.0        # continuous x of the neck centre (pixel centre 31.5, like the old body)
COLORS = 32          # enough that skin, blond hair and leather stay separate colours
DARK_V = 0.18
HUE_GROUP = 0.06
SAT_GROUP = 0.15
HUE_FILL = 0.1
HEAD_REACH = 3       # head shades this many steps from hair/skin may join it
DEEP_V = 0.45        # a shade this dark joins the hair/skin next to it whatever its hue      # a stray shade joins the colour around it when its hue is this close
SKIN_CORE = 35       # a skin-group colour this close to the face colour is surely skin; the rest only next to it     # one material = close hue AND close saturation (red cloth vs brown leather)
PREVIEW_COLORS = {"skin": (242, 194, 155), "hair": (122, 80, 44), "main": (196, 52, 52), "trim": (150, 96, 52),
                  "eye": (56, 86, 152)}


# ------------------------------------------------------------------ colour helpers
def hsv(c):
    return colorsys.rgb_to_hsv(c[0] / 255, c[1] / 255, c[2] / 255)


def is_dark(c):
    return hsv(c)[2] < DARK_V


def is_skin(c):
    h, s, v = hsv(c)
    return 0.02 <= h <= 0.12 and 0.15 <= s <= 0.65 and v >= 0.55


def hue_near(a, b):
    ha, sa, _ = hsv(a)
    hb, sb, _ = hsv(b)
    if sb < 0.12 or sa < 0.12:
        return sa < 0.12 and sb < 0.12
    d = abs(ha - hb)
    return min(d, 1 - d) <= HUE_GROUP and abs(sa - sb) <= SAT_GROUP


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def dist(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]), abs(a[2] - b[2]))


def opaque_rows(im):
    a = im.getchannel("A").load()
    return [y for y in range(im.height) if any(a[x, y] for x in range(im.width))]


def row_xs(im, y):
    a = im.getchannel("A").load()
    return [x for x in range(im.width) if a[x, y]]


# ------------------------------------------------------------------ steps
def key_out(im):
    """Magenta background and its pinkish anti-aliased fringe -> transparent."""
    im = im.convert("RGBA")
    out = [(0, 0, 0, 0) if (min(p[0], p[2]) - p[1] > 60 and p[2] > 100) or p[3] < 128 else p for p in im.getdata()]
    res = Image.new("RGBA", im.size)
    res.putdata(out)
    return res


def find_neck(im):
    """Source row of the neck: the narrowest row between 18% and 50% of the figure height (ties -> lower row).
    Chibi heroes have big heads: the neck sits at about 43-45% of the height."""
    rows = opaque_rows(im)
    top, bottom = rows[0], rows[-1]
    h = bottom - top + 1
    best, best_w = None, None
    for y in range(top + int(0.18 * h), top + int(0.50 * h) + 1):
        xs = row_xs(im, y)
        if not xs:
            continue
        w = max(xs) - min(xs) + 1
        if best_w is None or w <= best_w:
            best, best_w = y, w
    return best


def normalise(im, neck=None):
    """Scale and place the figure on the 64x64 grid: neck row -> NECK, feet -> FEET, centre of the legs -> NECK_X."""
    if neck is None:
        neck = find_neck(im)
    l, t, r, b = im.getchannel("A").getbbox()
    feet = b - 1
    scale = (FEET - NECK) / (feet - neck)
    # centre on the legs (bottom quarter), not the neck row: long hair beside the neck would pull the hero sideways
    centres = [(min(xs) + max(xs) + 1) / 2 for xs in (row_xs(im, y) for y in range(feet - int(0.25 * (feet - neck)), feet + 1)) if xs]
    ncx = sum(centres) / len(centres)
    crop = im.crop((l, t, r, b))
    w, h = max(1, round(crop.width * scale)), max(1, round(crop.height * scale))
    small = crop.convert("RGBa").resize((w, h), Image.BOX).convert("RGBA")
    small.putdata([p if p[3] >= 128 else (0, 0, 0, 0) for p in small.getdata()])
    small.putdata([(p[0], p[1], p[2], 255) if p[3] else p for p in small.getdata()])
    out = Image.new("RGBA", (GRID, GRID))
    ox = round(NECK_X - (ncx - l) * scale)
    oy = round(NECK - (neck - t) * scale)
    out.alpha_composite(small, (max(ox, 0), max(oy, 0)), (max(-ox, 0), max(-oy, 0)))
    low = opaque_rows(out)[-1]
    if low != FEET:                                   # rounding: nudge the feet onto their row
        moved = Image.new("RGBA", (GRID, GRID))
        moved.alpha_composite(out, (0, max(FEET - low, 0)), (0, max(low - FEET, 0)))
        out = moved
    return out


def palettize(im, n=COLORS):
    """At most n colours (median cut on the opaque pixels), alpha kept."""
    px = list(im.getdata())
    fill = next((p[:3] for p in px if p[3]), (0, 0, 0))
    rgb = Image.new("RGB", im.size)
    rgb.putdata([p[:3] if p[3] else fill for p in px])
    q = rgb.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", im.size)
    out.putdata([(c[0], c[1], c[2], 255) if p[3] else (0, 0, 0, 0) for c, p in zip(q.getdata(), px)])
    return out


def hair_colors(im):
    """Colours of the hair: opaque, non-skin, non-dark colours in the top rows of the head."""
    px = im.load()
    cs = Counter(px[x, y][:3] for y in range(0, 18) for x in range(GRID) if px[x, y][3])
    top = [c for c, _ in cs.most_common() if not is_skin(c) and not is_dark(c)]
    return [c for c in top if hue_near(c, top[0])] if top else []


def is_hair(c, hair):
    """A colour of the hair's colour group (hair = hair_colors(...), most common first)."""
    return bool(hair) and not is_dark(c) and (hue_near(c, hair[0]) or any(dist(c, h) <= 24 for h in hair))


def split(im):
    """Head (rows < NECK plus long hair hanging below, with its outline) and body (the rest)."""
    px = im.load()
    hair = hair_colors(im)
    head = set((x, y) for y in range(NECK) for x in range(GRID) if px[x, y][3])
    seen = set(head)
    q = deque(p for p in head if p[1] == NECK - 1)
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if not (0 <= nx < GRID and NECK <= ny < GRID) or (nx, ny) in seen:
                continue
            c = px[nx, ny]
            if c[3] and is_hair(c[:3], hair):
                seen.add((nx, ny))
                head.add((nx, ny))
                q.append((nx, ny))
    # the long hair's own outline comes along (one step, never spreading into the body's outline)
    for (x, y) in [p for p in head if p[1] >= NECK]:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < GRID and 0 <= ny < GRID and px[nx, ny][3] and is_dark(px[nx, ny][:3]):
                head.add((nx, ny))
    # loose bits of the body (stray strands of long hair) that don't touch the main body go with the head
    rest = set((x, y) for y in range(GRID) for x in range(GRID) if px[x, y][3] and (x, y) not in head)
    parts = []
    while rest:
        seed = rest.pop()
        part, q = {seed}, deque([seed])
        while q:
            x, y = q.popleft()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    p = (x + dx, y + dy)
                    if p in rest:
                        rest.discard(p)
                        part.add(p)
                        q.append(p)
        parts.append(part)
    parts.sort(key=len, reverse=True)
    for part in parts[1:]:
        head |= part
    h_im, b_im = Image.new("RGBA", im.size), Image.new("RGBA", im.size)
    hp, bp = h_im.load(), b_im.load()
    for y in range(GRID):
        for x in range(GRID):
            if px[x, y][3]:
                (hp if (x, y) in head else bp)[x, y] = px[x, y]
    return h_im, b_im


def face_color(im):
    """The face's skin colour: the most common skin-like colour in the middle of the face (rows 12-26)."""
    px = im.load()
    cs = Counter(px[x, y][:3] for y in range(12, NECK) for x in range(24, 41) if px[x, y][3] and is_skin(px[x, y][:3]))
    return cs.most_common(1)[0][0] if cs else None


def _group(colors, base, taken):
    return [c for c in colors if c not in taken and not is_dark(c) and hue_near(c, base)]


PART_MATS = {"head": ("skin", "hair"), "body": ("skin", "main", "trim")}


def materials(im, part, override=None, face=None):
    """{colour: material} for the keyed colours of one piece; unlisted colours stay fixed.
    face: the face colour (face_color of the whole hero); skin = colours of its group, so blond-hair shadows stay hair.
    override {material: [[r,g,b], ...]}: each listed colour takes its whole colour group (an empty list = none)."""
    px = im.load()
    counts = Counter(px[x, y][:3] for y in range(GRID) for x in range(GRID) if px[x, y][3])
    colors = [c for c, _ in counts.most_common()]
    mats = {}
    for c in colors:
        if is_skin(c) and (face is None or hue_near(c, face)):
            mats[c] = "skin"
    if part == "head":
        top = [c for c in hair_colors(im) if c not in mats]
        if top:
            for c in _group(colors, top[0], mats):
                mats[c] = "hair"
    else:
        for mat in ("main", "trim"):
            rest = [c for c in colors if c not in mats and not is_dark(c)]
            if rest:
                for c in _group(colors, rest[0], mats):
                    mats[c] = mat
    for mat, srcs in (override or {}).items():
        if mat not in KEYS6 or mat not in PART_MATS[part]:
            continue
        for c in [c for c, m in mats.items() if m == mat]:
            del mats[c]
        for s in srcs:
            near = min(colors, key=lambda c: dist(c, s), default=None)
            if near is not None and dist(near, s) <= 60:
                mats[near] = mat
                for c in colors:
                    if not is_dark(c) and hue_near(c, near) and mats.get(c) != "skin":
                        mats[c] = mat
    return mats


def to_keys(im, part, override=None, face=None):
    """Repaint skin / hair / main / trim colours with the recolour keys (6 levels, middle colour on level 2)."""
    mats = materials(im, part, override, face)
    level = {}
    for mat in set(mats.values()):
        cs = sorted([c for c, m in mats.items() if m == mat], key=lum, reverse=True)
        mid = (len(cs) - 1) // 2
        for i, c in enumerate(cs):
            level[c] = tuple(KEYS6[mat][max(0, min(5, 2 + i - mid))])
    px = im.load()
    out = Image.new("RGBA", im.size)
    op = out.load()
    mat_at = {}

    def core(x, y):
        return 0 <= x < im.width and 0 <= y < im.height and px[x, y][3] and dist(px[x, y][:3], face) <= SKIN_CORE
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            c = p[:3]
            keyed = p[3] and c in level
            if keyed and face is not None and mats[c] == "skin" and not any(
                    core(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                keyed = False                     # e.g. tan armour of the skin-shadow colour, away from any skin
            op[x, y] = (level[c] + (255,)) if keyed else p
            mat_at[x, y] = mats[c] if keyed else None
    if part == "head" and face is not None:
        _face_fixes(px, op, mat_at, mats, level, face, im.size)
    # stray shades (the hair's deepest strands, shirt folds, cheek shading) join the colour around them, so a new
    # hair or shirt colour leaves no specks of the old one; eyes, belts and other wider shapes keep their colour
    for _ in range(2):
        snap = dict(mat_at)
        for y in range(im.height):
            for x in range(im.width):
                p = px[x, y]
                if not p[3] or snap[x, y] or is_dark(p[:3]) or hsv(p[:3])[1] < 0.15:
                    continue
                near = Counter(snap.get((x + dx, y + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy)
                near.pop(None, None)
                if not near:
                    continue
                mat, n = near.most_common(1)[0]
                own = [c for c, m in mats.items() if m == mat]
                if n < 5 or not any(_hue_dist(p[:3], c) <= HUE_FILL for c in own):
                    continue
                c = min(own, key=lambda c: abs(lum(c) - lum(p)))
                op[x, y] = level[c] + (255,)
                mat_at[x, y] = mat
    if part == "head":
        _join_head_shades(px, op, mat_at, mats, level, im.size)
    return out


def _eye_row(mat_at, size):
    """First row where the face is open (10+ skin pixels): the eyes start here; above it is forehead and bangs."""
    w, _ = size
    for y in range(10, NECK):
        if sum(1 for x in range(w) if mat_at.get((x, y)) == "skin") >= 10:
            return y
    return NECK


def _eye_zone(px, mat_at, size):
    """Pixels next to a dark pupil inside the face (skin within 6 px on both sides of it in its row), from the eye
    row down: one row above, two below, one to each side."""
    w, _ = size
    eye = set()
    for y in range(_eye_row(mat_at, size), NECK):
        for x in range(w):
            if px[x, y][3] and is_dark(px[x, y][:3]) and                     any(mat_at.get((x - d, y)) == "skin" for d in range(1, 7)) and                     any(mat_at.get((x + d, y)) == "skin" for d in range(1, 7)):
                eye.update((x + dx, y + dy) for dx in range(-1, 2) for dy in range(-1, 3))
    return eye


def _face_fixes(px, op, mat_at, mats, level, face, size):
    """Colours the hair shares with the face, decided by place: lashes around the pupils keep their own colour;
    a light hair-coloured pixel touching the face's own skin is cheek shading, and below the eyes a hair-coloured
    pixel between skin and skin or the face outline is jaw shading (a strand beside the face is not boxed in)."""
    w, h = size
    for (x, y) in _eye_zone(px, mat_at, size):
        if 0 <= x < w and 0 <= y < h and mat_at.get((x, y)) == "hair":
            op[x, y] = px[x, y]
            mat_at[x, y] = None
    skin = [o for o, m in mats.items() if m == "skin"]
    if not skin:
        return
    core = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] and dist(px[x, y][:3], face) <= SKIN_CORE  # noqa: E731
    eye_row = _eye_row(mat_at, size)
    flip = []
    for y in range(12, h):
        for x in range(w):
            c = px[x, y][:3]
            if mat_at.get((x, y)) != "hair":
                continue
            light_cheek = is_skin(c) and hue_near(c, face) and any(core(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))
            jaw = y > eye_row + 2 and any(_boxed(px, mat_at, x, y, dx, dy, size) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if light_cheek or jaw:
                flip.append((x, y, c))
    for x, y, c in flip:
        op[x, y] = level[min(skin, key=lambda o: abs(lum(o) - lum(c)))] + (255,)
        mat_at[x, y] = "skin"


def _boxed(px, mat_at, x, y, dx, dy, size):
    """Skin on one side and skin or the dark face outline on the other: a shade inside the face, not a strand."""
    w, h = size
    if mat_at.get((x + dx, y + dy)) != "skin":
        return False
    ox, oy = x - dx, y - dy
    if not (0 <= ox < w and 0 <= oy < h) or not px[ox, oy][3]:
        return False
    return mat_at.get((ox, oy)) == "skin" or (mat_at.get((ox, oy)) != "hair" and is_dark(px[ox, oy][:3]))


def _join_head_shades(px, op, mat_at, mats, level, size):
    """Head only: unkeyed shade pixels up to HEAD_REACH steps from hair or skin join one of the two when their hue
    is close or they are a deep shade (pixel art shifts deep hair shades towards red-brown). Reached by both, the
    pixel joins the one closer in colour. Greyish pixels (eye whites), other hues (a green iris) and the eyes
    themselves (around dark pupils inside the face, where lashes share the deep hair colour) keep their colour."""
    w, h = size
    eye = _eye_zone(px, mat_at, size)

    def free(x, y):
        p = px[x, y]
        return p[3] and not mat_at.get((x, y)) and (x, y) not in eye and not is_dark(p[:3]) and hsv(p[:3])[1] >= 0.15
    depth, reach = {}, {}
    q = deque((x, y, 0) for y in range(h) for x in range(w) if mat_at.get((x, y)) in ("hair", "skin"))
    for x, y, _ in q:
        depth[x, y] = 0
        reach[x, y] = {mat_at[x, y]}
    while q:
        x, y, dep = q.popleft()
        if dep >= HEAD_REACH:
            continue
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if not (0 <= nx < w and 0 <= ny < h) or not free(nx, ny):
                continue
            if (nx, ny) not in depth:
                depth[nx, ny] = dep + 1
                reach[nx, ny] = set(reach[x, y])
                q.append((nx, ny, dep + 1))
            elif depth[nx, ny] == dep + 1:
                reach[nx, ny] |= reach[x, y]
    for (x, y), dep in depth.items():
        if not dep:
            continue
        c = px[x, y][:3]
        best = None
        for mat in reach[x, y]:
            own = [o for o, m in mats.items() if m == mat]
            if own and (any(_hue_dist(c, o) <= HUE_FILL for o in own) or hsv(c)[2] < DEEP_V):
                d = min(dist(c, o) for o in own)
                if best is None or d < best[0]:
                    best = (d, mat, own)
        if not best:
            continue
        _, mat, own = best
        near = min(own, key=lambda o: abs(lum(o) - lum(c)))
        op[x, y] = (level[near] if lum(c) >= min(lum(o) for o in own) else tuple(KEYS6[mat][5])) + (255,)
        mat_at[x, y] = mat


def _hue_dist(a, b):
    d = abs(hsv(a)[0] - hsv(b)[0])
    return min(d, 1 - d)


HAND = (43.5, 43.0)  # centre of the hero's right fist (viewer's right), continuous 64x64 coords: the grip goes here
WEAPON_ALPHA = 40    # weapons: keep a pixel when 16% of it is covered (heroes use 50%)
WEAPON = {"warrior": {"angle": -40, "length": 28}, "knight": {"angle": -20, "length": 34},
          "archer": {"angle": 0, "length": 32}, "mage": {"angle": -10, "length": 36},
          "priest": {"angle": -10, "length": 34}}


def despill(im):
    """Take the magenta tint out of edge pixels (min(r, b) brought down to g). Weapons only: a thin bow string is
    mostly edge, and the art rules forbid pink and purple anyway."""
    def fix(p):
        m = min(p[0], p[2]) - p[1]
        if p[3] and m > 0:
            p = (p[0] - m, p[1], p[2] - m, p[3])
        if p[3] and p[0] > p[1] + 15 and p[2] >= p[1] - 5 and lum(p) > 150:   # light salmon -> cream (bow strings)
            v = lum(p)
            p = (min(255, round(v + 20)), min(255, round(v + 12)), round(v - 10), p[3])
        return p
    out = im.copy()
    out.putdata([fix(p) for p in im.getdata()])
    return out


def weapon_grip(im):
    """Source (x, y) of the grip of an upright weapon: under a cross-guard if there is one, else the middle."""
    l, t, r, b = im.getchannel("A").getbbox()
    widths = {y: len(row_xs(im, y)) for y in range(t, b)}
    med = sorted(w for w in widths.values() if w)[len([w for w in widths.values() if w]) // 2]
    guard = [y for y in range(t + int(0.55 * (b - t)), b) if widths[y] > 1.8 * med]
    gy = (max(guard) + b - 1) / 2 if guard else (t + b - 1) / 2
    xs = row_xs(im, round(gy)) or row_xs(im, (t + b) // 2)
    runs, cur = [], [xs[0]]                       # the thickest run of the row: a bow's wood, not its string
    for x in xs[1:]:
        if x == cur[-1] + 1:
            cur.append(x)
        else:
            runs.append(cur)
            cur = [x]
    runs.append(cur)
    run = max(runs, key=len)
    return (run[0] + run[-1] + 1) / 2, gy


def _paste(dst, src, ox, oy):
    dst.alpha_composite(src, (max(ox, 0), max(oy, 0)), (max(-ox, 0), max(-oy, 0)))


def weapon(im, job, opt=None):
    """64x64 weapon sprite: tilted by opt angle (degrees, negative = tip leans right), scaled so the weapon is
    opt length grid pixels long, grip on HAND. opt overrides: angle, length, grip (fraction of the height from the top)."""
    o = dict(WEAPON.get(job, {"angle": -20, "length": 30}), **(opt or {}))
    im = despill(im)
    l, t, r, b = im.getchannel("A").getbbox()
    gx, gy = weapon_grip(im)
    if o.get("grip") is not None:
        gy = t + o["grip"] * (b - t)
    size = 2 * max(b - t, r - l) + 4
    big = Image.new("RGBA", (size, size))
    _paste(big, im.crop((l, t, r, b)), round(size / 2 - (gx - l)), round(size / 2 - (gy - t)))
    big = big.rotate(o["angle"], resample=Image.NEAREST, center=(size / 2, size / 2))
    n = max(1, round(size * o["length"] / (b - t)))
    small = big.convert("RGBa").resize((n, n), Image.BOX).convert("RGBA")
    # a low cut keeps thin lines (a bow string is a fifth of a grid pixel wide)
    small.putdata([(p[0], p[1], p[2], 255) if p[3] >= WEAPON_ALPHA else (0, 0, 0, 0) for p in small.getdata()])
    out = Image.new("RGBA", (GRID, GRID))
    _paste(out, small, round(HAND[0] - n / 2), round(HAND[1] - n / 2))
    return palettize(out, 16)


def shadow():
    """Ground shadow centred on the feet row (the new heroes stand wider than the old ones)."""
    im = Image.new("RGBA", (GRID, GRID))
    for y in range(FEET - 3, FEET + 4):
        for x in range(GRID):
            if ((x + 0.5 - NECK_X) / 10.0) ** 2 + ((y + 0.5 - (FEET + 0.5)) / 1.6) ** 2 <= 1:
                im.putpixel((x, y), (0, 0, 0, 100))
    return im


def recolour(im, colors=PREVIEW_COLORS):
    lut = {}
    for mat, keys in KEYS6.items():
        r = ramp(colors.get(mat, (128, 128, 128)), "skin" if mat == "skin" else None)
        for i, k in enumerate(keys):
            lut[tuple(k)] = r[i]
    out = Image.new("RGBA", im.size)
    out.putdata([(lut[p[:3]] + (255,)) if p[3] and p[:3] in lut else p for p in im.getdata()])
    return out


def data_url(im):
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


# ------------------------------------------------------------------ build
def build(src, out_js, preview=None, weapons=None):
    """weapons: a folder of <job>_<id>.png upright weapons (+ optional weapons.json {"<job>_<id>": {angle, length, grip}})."""
    src = Path(src)
    spec = json.loads((src / "heroes.json").read_text(encoding="utf-8"))
    sprites = {"hero_shadow": shadow()}
    heads, bodies, long_heads = [], [], []
    for h in spec.get("heroes", []):
        im = key_out(Image.open(src / h["file"]))
        n = palettize(normalise(im, h.get("neck")))
        face = face_color(n)
        head, body = split(n)
        sprites["hero_head_" + h["id"]] = to_keys(head, "head", h.get("colors"), face)
        sprites["hero_body_" + h["id"]] = to_keys(body, "body", h.get("colors"), face)
        heads.append(h["id"])
        if h.get("long_hair"):
            long_heads.append(h["id"])
        bodies.append({"id": h["id"], "job": h.get("job", "")})
    wdir = Path(weapons) if weapons else None
    wopt = json.loads((wdir / "weapons.json").read_text(encoding="utf-8")) if wdir and (wdir / "weapons.json").exists() else {}
    for f in sorted(wdir.glob("*.png")) if wdir and wdir.exists() else []:
        sprites["hero_weapon_" + f.stem] = weapon(key_out(Image.open(f)), f.stem.split("_")[0], wopt.get(f.stem))
    js = ("// GENERATED by tools/heroes/build_heroes.py from art/heroes/: do not edit by hand.\n"
          "window.DH = window.DH || {};\n"
          "window.DH.AVATAR_SPRITES = Object.assign(window.DH.AVATAR_SPRITES || {}, " +
          json.dumps({k: data_url(v) for k, v in sorted(sprites.items())}, indent=0) + ");\n"
          "window.DH.HEROES = " + json.dumps({"heads": heads, "bodies": bodies, "long": long_heads, "hand": list(HAND)}) + ";\n")
    Path(out_js).write_text(js, encoding="utf-8")
    print("wrote %d heroes to %s (%d KB)" % (len(heads), out_js, len(js) // 1024))
    if preview:
        z = 4
        n = max(1, len(heads))
        sheet = Image.new("RGBA", (n * GRID * z, max(1, len(bodies)) * GRID * z), (196, 214, 196, 255))
        for j, b in enumerate(bodies):
            for i, hid in enumerate(heads):
                tile = sprites["hero_shadow"].copy()
                tile.alpha_composite(recolour(sprites["hero_body_" + b["id"]]))
                tile.alpha_composite(recolour(sprites["hero_head_" + hid]))
                wk = next((k for k in sorted(sprites) if k.startswith("hero_weapon_" + b["job"] + "_")), None)
                if wk:
                    tile.alpha_composite(sprites[wk])
                sheet.alpha_composite(tile.resize((GRID * z, GRID * z), Image.NEAREST), (i * GRID * z, j * GRID * z))
        sheet.save(preview)
        print("preview:", preview)


if __name__ == "__main__":
    build(ROOT / "art" / "heroes", ROOT / "js" / "data" / "hero-sprites.js",
          Path(__file__).with_name("preview.png") if "--preview" in sys.argv else None, ROOT / "art" / "weapons")
