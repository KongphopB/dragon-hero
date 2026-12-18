"""
Hero builder: turns the owner's Gemini pictures (art/heroes/) into recolourable face, hair and body sprites.

Reads art/heroes/heroes.json:
  {"faces":  [{"id", "file", "label", "gender": "m"|"f", "neck"?, "colors"?}],
   "hair":   [{"id", "face", "file"?, "neck"?, "colors"?}],   # omit "file" to use the face picture's own hair
   "bodies": [{"id", "file", "job", "gender"?, "neck"?, "colors"?}]}   # gender: only for faces of that gender
Weapons: art/weapons/<job>_<id>.png, one upright weapon on magenta; optional art/weapons/weapons.json
  {"warrior_sword": {"angle": -40, "length": 28, "grip": 0.82}} -> sprite hero_weapon_<job>_<id>, grip on HAND.
Writes js/data/hero-sprites.js (GENERATED: never edit by hand) and, with --preview, tools/heroes/preview.png.
Design: docs/superpowers/specs/2026-12-07-hero-face-hair-design.md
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
PAL_KEEP = 40        # a pixel this far from its palette colour keeps its own colour (eye whites, highlights)
DIFF = 60            # channel distance above which a shifted pixel counts as changed (hair vs base)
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


def native_grid(im):
    """Block size k when the picture is pixel art drawn on the game's 64 grid (square, side 64*k, colours change
    only at block borders), else None. Such pictures are read 1:1 (from_grid) instead of being shrunk."""
    w, h = im.size
    if w != h or w % GRID:
        return None
    k = w // GRID
    if k == 1:
        return 1
    px = list(im.convert("RGB").getdata())
    edge = 1 if k >= 4 else 0

    def on_border(b):                        # b: index of the second pixel of a pair
        r = b % k
        return min(r, k - r) <= edge
    inner = total = 0
    for y in range(h):
        row = px[y * w:(y + 1) * w]
        for x in range(w - 1):
            if dist(row[x], row[x + 1]) > 24:
                total += 1
                inner += not on_border(x + 1)
        if y + 1 < h:
            nxt = px[(y + 1) * w:(y + 2) * w]
            if not on_border(y + 1):
                inner += sum(1 for x in range(0, w, max(1, k // 4)) if dist(row[x], nxt[x]) > 24)
    return k if inner <= 0.1 * max(total, 1) else None


def from_grid(im, k):
    """64x64 picture from pixel art blown up k times: each block -> its most common colour (borders skipped)."""
    src = im.convert("RGBA")
    px = src.load()
    out = Image.new("RGBA", (GRID, GRID))
    op = out.load()
    m = 1 if k >= 4 else 0
    for by in range(GRID):
        for bx in range(GRID):
            cs = Counter(px[bx * k + x, by * k + y] for y in range(m, k - m) for x in range(m, k - m))
            op[bx, by] = cs.most_common(1)[0][0]
    return out


def load_pic(path):
    """(keyed picture, on_grid): a 64-grid pixel-art picture comes back already 64x64."""
    im = Image.open(path)
    k = native_grid(im)
    return (key_out(from_grid(im, k)), True) if k else (key_out(im), False)


def fit(im, on_grid, neck=None):
    """Picture -> palettized 64x64 hero: grid pictures stay as drawn, others are scaled and placed."""
    return palettize(im if on_grid else normalise(im, neck))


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
    # a few-pixel colour far from every palette colour (eye whites) is a detail, not noise: it keeps its colour
    out.putdata([((c if dist(c, p[:3]) <= PAL_KEEP else p[:3]) + (255,)) if p[3] else (0, 0, 0, 0)
                 for c, p in zip(q.getdata(), px)])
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


def _row_slice(im, y0, y1):
    out = Image.new("RGBA", im.size)
    sp, op = im.load(), out.load()
    for y in range(max(0, y0), min(im.height, y1)):
        for x in range(im.width):
            if sp[x, y][3]:
                op[x, y] = sp[x, y]
    return out


def align(base, other):
    """Shift (dx, dy) in -2..2 applied to `other` that minimises mean colour dist on base skin rows 10-26."""
    bp, op = base.load(), other.load()
    skin_pts = [(x, y) for y in range(10, NECK) for x in range(GRID) if bp[x, y][3] and is_skin(bp[x, y][:3])]
    best_score, best_shift = None, (0, 0)
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            total, n = 0, 0
            for x, y in skin_pts:
                sx, sy = x - dx, y - dy
                if 0 <= sx < GRID and 0 <= sy < GRID and op[sx, sy][3]:
                    total += dist(bp[x, y][:3], op[sx, sy][:3])
                    n += 1
            if not n:
                continue
            score = (total / n, abs(dx) + abs(dy))
            if best_score is None or score < best_score:
                best_score, best_shift = score, (dx, dy)
    return best_shift


def _redrawn(bp, x, y, p):
    """A light pixel over the base's head that the base has up to 2 px away in the same colour, a colour that is
    not skin: the face redrawn off by Gemini (brows, eye whites, mouth), not hair. Dark pixels (outlines) are left
    to the outline step; skin-coloured ones to key_hair."""
    if is_dark(p[:3]) or not bp[x, y][3]:
        return False
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            if 0 <= x + dx < GRID and 0 <= y + dy < GRID:
                b = bp[x + dx, y + dy]
                if b[3] and not is_skin(b[:3]) and dist(p[:3], b[:3]) <= DIFF / 2:
                    return True
    return False


def hair_layers(base, pic):
    """Unkeyed (front, back) 64x64 hair layers cut from `pic` aligned to `base`."""
    dx, dy = align(base, pic)
    shifted = Image.new("RGBA", (GRID, GRID))
    _paste(shifted, pic, dx, dy)
    bp, sp = base.load(), shifted.load()
    diff = set()
    for y in range(GRID):
        for x in range(GRID):
            p = sp[x, y]
            if p[3] and (not bp[x, y][3] or dist(p[:3], bp[x, y][:3]) > DIFF) and not _redrawn(bp, x, y, p):
                diff.add((x, y))
    keep = {p for p in diff if p[1] < NECK}
    q = deque(keep)
    while q:
        x, y = q.popleft()
        for nx in range(x - 1, x + 2):
            for ny in range(y - 1, y + 2):
                if (nx, ny) in diff and (nx, ny) not in keep:
                    keep.add((nx, ny))
                    q.append((nx, ny))
    # light hair is close to the scalp under it: grow into neighbours of the hair's own colours that still differ
    cols = {sp[x, y][:3] for x, y in keep if y < NECK and not is_dark(sp[x, y][:3])}
    q = deque(keep)
    while q:
        x, y = q.popleft()
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            nx, ny = n
            if 0 <= nx < GRID and 0 <= ny < NECK and n not in keep and sp[nx, ny][3] and sp[nx, ny][:3] in cols and                     (not bp[nx, ny][3] or dist(sp[nx, ny][:3], bp[nx, ny][:3]) > DIFF / 2):
                keep.add(n)
                q.append(n)
    outline = set()
    for x, y in keep:
        if not is_dark(sp[x, y][:3]):
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < GRID and 0 <= ny < GRID and sp[nx, ny][3] and is_dark(sp[nx, ny][:3]):
                    outline.add((nx, ny))
    keep |= outline
    # holes: pixels of the picture that the hair closes in on every side (hair the colour of the head under it)
    out, q = set(), deque((x, y) for y in range(GRID) for x in (0, GRID - 1))
    q.extend((x, y) for x in range(GRID) for y in (0, GRID - 1))
    while q:
        p = q.popleft()
        if p in out or p in keep:
            continue
        out.add(p)
        x, y = p
        q.extend(n for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= n[0] < GRID and 0 <= n[1] < GRID)
    keep |= {(x, y) for y in range(GRID) for x in range(GRID) if (x, y) not in out and sp[x, y][3]}
    front, back = Image.new("RGBA", (GRID, GRID)), Image.new("RGBA", (GRID, GRID))
    fp, kbp = front.load(), back.load()
    for x, y in keep:
        (fp if y < NECK else kbp)[x, y] = sp[x, y]
    return front, back


FIXED_HUE = 0.03     # a "fixed" colour in a hairstyle's colours keeps this close a hue (and SAT_GROUP saturation)


def key_hair(im, override, face, skin_lv):
    """Recolour keys for a hair layer: it holds only hair, so every non-dark colour is hair, except
    - skin shading by the face (skin-like, the face's hue, at the layer's edge where the face shows): the skin level
      of the face shade nearest in brightness (skin_lv {colour: level} of the face), unless the hair is blond;
    - colours of an accessory listed in override {"fixed": [[r,g,b], ...]} and their close shades (a headband)."""
    count = Counter(p[:3] for p in im.getdata() if p[3])
    light = [c for c, _ in count.most_common() if not is_dark(c)]
    fixed = set()
    for f in (override or {}).get("fixed", []):
        for c in light:
            if _hue_dist(c, f) <= FIXED_HUE and abs(hsv(c)[1] - hsv(f)[1]) <= SAT_GROUP:
                fixed.add(c)
    skin_like = lambda c: face is not None and is_skin(c) and hue_near(c, face)  # noqa: E731
    blond = bool(light) and skin_like(light[0])
    mats = {c: "hair" for c in light if c not in fixed}
    level = _levels(im, mats)
    px = im.load()
    out = Image.new("RGBA", im.size)
    op = out.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            c = p[:3]
            if not p[3] or c not in level:
                op[x, y] = p
            elif skin_lv and not blond and skin_like(c) and any(
                    not (0 <= x + dx < w and 0 <= y + dy < h) or not px[x + dx, y + dy][3]
                    for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                # skin-like at the layer's edge, where the face shows through: shading on the face
                ref = min(skin_lv, key=lambda o: abs(lum(o) - lum(c)))
                op[x, y] = tuple(KEYS6["skin"][skin_lv[ref]]) + (255,)
            else:
                op[x, y] = level[c] + (255,)
    return out


def skin_levels(head, override, face):
    """{skin colour: level} of a keyed face, for key_hair."""
    mats = materials(head, "head", override, face)
    lv = _levels(head, mats, face)
    keys = [tuple(k) for k in KEYS6["skin"]]
    return {c: keys.index(lv[c]) for c, m in mats.items() if m == "skin"}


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


LEVEL_GAP = 6        # colours of one material this close in brightness share a shade level (palette near-twins)
SKIN_STEPS = (1.30, 1.14, 1.00, 0.78, 0.58, 0.34)  # brightness of each skin key's ramp colour vs the base (shade.ramp)


def _levels(im, mats, face=None):
    """Shade level per material colour: colours sorted light to dark are grouped while within LEVEL_GAP of the
    group's lightest; the biggest group (for hair: the middle one by pixel count) is level 2 (the player's colour),
    the others step away."""
    count = Counter(p[:3] for p in im.getdata() if p[3])
    level = {}
    for mat in set(mats.values()):
        groups = []
        for c in sorted([c for c, m in mats.items() if m == mat], key=lum, reverse=True):
            if groups and lum(groups[-1][0]) - lum(c) <= LEVEL_GAP:
                groups[-1].append(c)
            else:
                groups.append([c])
        sizes = [sum(count[c] for c in cs) for cs in groups]
        main = max(range(len(groups)), key=lambda g: sizes[g])
        if mat == "skin" and face is not None:
            # skin: the face's own colour is the player's skin colour, and each shade takes the key whose ramp
            # step is as dark as the shade really is (counting steps made soft eyebrows the darkest key)
            for cs in groups:
                ratio = lum(cs[0]) / max(1.0, lum(face))
                lv = min(range(6), key=lambda i: abs(SKIN_STEPS[i] - ratio))
                for c in cs:
                    level[c] = tuple(KEYS6[mat][lv])
            continue
        if mat == "hair":                       # hair pictures have big highlights: the middle shade by pixel count
            run = 0
            for g, n in enumerate(sizes):
                run += n
                if 2 * run >= sum(sizes):
                    main = g
                    break
        for g, cs in enumerate(groups):
            for c in cs:
                level[c] = tuple(KEYS6[mat][max(0, min(5, 2 + g - main))])
    return level


def to_keys(im, part, override=None, face=None):
    """Repaint skin / hair / main / trim colours with the recolour keys (6 levels, middle colour on level 2)."""
    mats = materials(im, part, override, face)
    level = _levels(im, mats, face)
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


# ------------------------------------------------------------------ walking sheets (art/heroes/sheets/modular)
# The Stardew way: the base (body + arms) and pants are drawn in every walk frame (3 columns: left step, stand,
# right step x 4 rows: front, back, right, left); hair and shirts are one stand picture per direction (a strip of
# 4), moved down with the base's step dip. Layers, back to front: ab arms_back, sb sleeves_back, bd body, pt pants,
# sh shirt, hr hair, af arms_front, sf sleeves_front. Sprite names: hero_s_<layer>_<id>_<dir>[_s1|_s2].
SHEET_DIRS = "fbrl"
SHEET_FRAMES = ("_s1", "", "_s2")   # column 0 = left step, 1 = stand, 2 = right step (css/scenes.css stepS1 / stepS2)
# Action poses (art/heroes/sheets/modular/README.md): one 9x1 strip per layer. Hair and shirts have no action
# frames: the stand picture of the pose's facing, moved by the pose's head / torso offset. Sprite names:
# hero_s_<layer>_<id>_<action>. (name, facing, (head dx, dy), (torso dx, dy))
SHEET_ACTIONS = (("atk_windup", "r", (-1, 0), (0, 0)), ("atk_strike", "r", (1, 1), (1, 1)),
                 ("bow_draw", "r", (0, 0), (0, 0)), ("cast_raise", "r", (0, -1), (0, 0)),
                 ("pull_rope", "r", (-1, 1), (-1, 1)), ("push_crate", "r", (1, 1), (1, 1)),
                 ("lift_up", "f", (0, 1), (0, 1)), ("hurt", "f", (0, 0), (0, 0)), ("win", "f", (0, 0), (0, 0)))
# Poses that can also walk (pushing a cart forward, hauling it walking backward): the pose's arms and sleeves on the
# side walk frames, moved back by the pose's torso offset so they sit on the walking torso: <name>_w sprites.
WALK_ACTIONS = ("pull_rope", "push_crate")
OUTFIT_SHEET_COLS, OUTFIT_SHEET_ROWS = 9, 8   # 576x512 master outfit sheet (walk + actions in one file)
OUTFIT_SHEET_SLOTS = {
    "shirt":                 (0, 0, 4, 1, True),
    "pants":                 (0, 1, 3, 4, False),
    "sleeves_back":          (3, 1, 3, 4, False),
    "sleeves_front":         (6, 1, 3, 4, False),
    "pants_actions":         (0, 5, 9, 1, False),
    "sleeves_back_actions":  (0, 6, 9, 1, False),
    "sleeves_front_actions": (0, 7, 9, 1, False),
}


def _clean_sheet(im, cols=OUTFIT_SHEET_COLS, rows=OUTFIT_SHEET_ROWS):
    """Normalise a combined sheet: check grid multiple, shrink to 1:1 if scaled, key opaque magenta backgrounds."""
    im = im.convert("RGBA")
    ew, eh = cols * GRID, rows * GRID
    k = im.width // ew if ew else 1
    if k < 1 or im.size != (ew * k, eh * k):
        raise ValueError("expected %dx%d (or integer multiple) sheet, got %dx%d" % (ew, eh, im.width, im.height))
    if k > 1:
        im = im.resize((ew, eh), Image.NEAREST)
    if im.getchannel("A").getextrema()[0] == 255:
        corners = (im.getpixel((0, 0)), im.getpixel((ew - 1, 0)), im.getpixel((0, eh - 1)), im.getpixel((ew - 1, eh - 1)))
        if any(min(p[0], p[2]) - p[1] > 60 and p[2] > 100 for p in corners):
            im = key_out(im)
    return im


def unpack_outfit_sheet(im):
    """Slice a 576x512 combined outfit PNG into non-empty sub-sheets ({shirt, pants, sleeves_*, *_actions})."""
    im = _clean_sheet(im)
    out = {}
    for name, (c, r, wc, hc, _) in OUTFIT_SHEET_SLOTS.items():
        box = (c * GRID, r * GRID, (c + wc) * GRID, (r + hc) * GRID)
        part = im.crop(box)
        if part.getbbox() is not None:
            out[name] = part
    return out


def pack_outfit_sheet(parts):
    """Assemble separate outfit PNGs ({shirt, pants, sleeves_back, sleeves_front, *_actions}) into one 576x512 sheet."""
    canvas = Image.new("RGBA", (OUTFIT_SHEET_COLS * GRID, OUTFIT_SHEET_ROWS * GRID))
    for name, (c, r, wc, hc, _) in OUTFIT_SHEET_SLOTS.items():
        part = parts.get(name)
        if part is None:
            continue
        im = _clean_sheet(part, wc, hc)
        canvas.alpha_composite(im, (c * GRID, r * GRID))
    return canvas


def sheet_cells(im, strip=False):
    """{(dir, suffix): 64x64 cell}. A strip has one stand picture per direction, used for all three frames."""
    im = im.convert("RGBA")
    out = {}
    for r, d in enumerate(SHEET_DIRS):
        for c, suffix in enumerate(SHEET_FRAMES):
            x, y = (r * GRID, 0) if strip else (c * GRID, r * GRID)
            out[d, suffix] = im.crop((x, y, x + GRID, y + GRID))
    return out


def _shifted(im, dy, dx=0):
    if not dy and not dx:
        return im
    out = Image.new("RGBA", im.size)
    out.paste(im, (dx, dy), im)
    return out


def action_cells(im):
    """{action name: 64x64 cell} from a 9x1 action strip (empty cells left out)."""
    im = _clean_sheet(im, len(SHEET_ACTIONS), 1)
    cells = {a[0]: im.crop((i * GRID, 0, (i + 1) * GRID, GRID)) for i, a in enumerate(SHEET_ACTIONS)}
    return {k: v for k, v in cells.items() if v.getbbox() is not None}


def action_hand(arms_front, facing):
    """Where the front fist is in an action frame (64x64 grid, pixel centres): the arm pixels nearest the edge the
    pose faces (the right edge for side poses, the top for front poses)."""
    box = arms_front.getbbox()
    if box is None:
        return None
    px = [(x, y) for y in range(GRID) for x in range(GRID) if arms_front.getpixel((x, y))[3]]
    if facing == "r":
        tip = [(x, y) for x, y in px if x >= box[2] - 3]
    else:
        tip = [(x, y) for x, y in px if y <= box[1] + 3 and x >= GRID // 2]      # the fist on the viewer's right
    return [round(sum(x for x, _ in tip) / len(tip) + 0.5, 1), round(sum(y for _, y in tip) / len(tip) + 0.5, 1)]


SHEET_HUE = 0.04     # sheets are clean pixel art: one material = hue this close to its commonest colour


def _sheet_near(c, anchor):
    (h, s, _), (ha, sa, _) = hsv(c), hsv(anchor)
    return min(abs(h - ha), 1 - abs(h - ha)) <= SHEET_HUE and abs(s - sa) <= 0.2


def sheet_material(c, kind, anchor=None):
    """Which recolour key a sheet colour takes: 'skin', 'eye', 'hair', 'main' or None (kept as drawn). anchor: the
    commonest saturated colour of the group (the base's skin, the outfit's cloth)."""
    h, s, v = hsv(c)
    if v < 0.15:
        return None                                       # outline
    if kind == "hair":
        return "hair"
    near = s >= 0.35 and anchor is not None and _sheet_near(c, anchor)
    if kind == "base":
        return "skin" if near else ("eye" if s >= 0.3 and 0.5 <= h <= 0.8 else None)
    return "main" if near else None


def _main_colour(ims, ok=lambda c: True):
    count = Counter(p[:3] for im in ims for p in im.getdata() if p[3] and ok(p[:3]))
    return count.most_common(1)[0][0] if count else None


def sheet_levels(ims, kind, colors=None):
    """One key per colour for a group of layers drawn together (all of a base, all of an outfit), so a shade gets
    the same key in every layer. Skin: the commonest skin colour is the player's skin, shades by brightness ratio
    (SKIN_STEPS). Hair / eyes / cloth: the middle shade by pixel count is the player's colour."""
    count = Counter(p[:3] for im in ims for p in im.getdata() if p[3])
    sat = lambda c: hsv(c)[1] >= 0.35 and hsv(c)[2] >= 0.15  # noqa: E731
    anchor = _main_colour(ims, sat) if kind != "hair" else None
    mats = {}
    for c in count:
        m = sheet_material(c, kind, anchor)
        if colors and kind != "hair":
            m = next((k for k, cs in colors.items() if any(tuple(x) == c for x in cs)), m)
        if m:
            mats[c] = m
    level = {}
    for mat in set(mats.values()):
        cols = [c for c, m in mats.items() if m == mat]
        if mat == "skin":
            face = max(cols, key=lambda c: count[c])
            for c in cols:
                ratio = lum(c) / max(1.0, lum(face))
                level[c] = tuple(KEYS6[mat][min(range(6), key=lambda i: abs(SKIN_STEPS[i] - ratio))])
            continue
        groups = []
        for c in sorted(cols, key=lum, reverse=True):
            if groups and lum(groups[-1][0]) - lum(c) <= LEVEL_GAP:
                groups[-1].append(c)
            else:
                groups.append([c])
        sizes = [sum(count[c] for c in cs) for cs in groups]
        run, main = 0, 0
        for g, n in enumerate(sizes):
            run += n
            if 2 * run >= sum(sizes):
                main = g
                break
        for g, cs in enumerate(groups):
            for c in cs:
                level[c] = tuple(KEYS6[mat][max(0, min(5, 2 + g - main))])
    return level


def _keyed(im, level):
    out = Image.new("RGBA", im.size)
    out.putdata([(level[p[:3]] + (255,)) if p[3] and p[:3] in level else p for p in im.getdata()])
    return out


def build_sheets(spec, src, sprites):
    """Reads heroes.json "sheets" ({bases, hair, outfits}); adds the sprites; returns (faces, hair, bodies) entries."""
    spec = spec or {}
    faces, hair, bodies = [], [], []
    pic = lambda rel: Image.open(src / rel).convert("RGBA")  # noqa: E731
    dips = {}
    for b in spec.get("bases", []):
        layers = {k: sheet_cells(pic(b[f])) for k, f in (("ab", "arms_back"), ("bd", "body"), ("af", "arms_front"))
                  if b.get(f)}
        level = sheet_levels([im for cells in layers.values() for im in cells.values()], "base", b.get("colors"))
        for k, cells in layers.items():
            for (d, suffix), im in cells.items():
                sprites["hero_s_%s_%s_%s%s" % (k, b["id"], d, suffix)] = _keyed(im, level)
        dips[b["id"]] = {d: dict(zip(SHEET_FRAMES, dy)) for d, dy in (b.get("step_dy") or {}).items()}
        acts = {}
        if b.get("actions_body"):
            alayers = {k: action_cells(pic(b[f])) for k, f in (("ab", "actions_arms_back"), ("bd", "actions_body"),
                                                               ("af", "actions_arms_front")) if b.get(f)}
            torso = {a[0]: a[3] for a in SHEET_ACTIONS}
            for k, cells in alayers.items():
                for name, im in cells.items():
                    sprites["hero_s_%s_%s_%s" % (k, b["id"], name)] = _keyed(im, level)
                    if k != "bd" and name in WALK_ACTIONS:
                        tx, ty = torso[name]
                        sprites["hero_s_%s_%s_%s_w" % (k, b["id"], name)] = _shifted(_keyed(im, level), -ty, -tx)
            for name, facing, _, (tx, ty) in SHEET_ACTIONS:
                if name in alayers.get("bd", {}):
                    hand = action_hand(alayers["af"][name], facing) if name in alayers.get("af", {}) else None
                    acts[name] = dict({"dir": facing}, **({"hand": hand} if hand else {}))
                    if name in WALK_ACTIONS and hand:
                        acts[name]["walk"] = [round(hand[0] - tx, 1), round(hand[1] - ty, 1)]   # the fist when walking
        faces.append(dict({"id": b["id"], "label": b.get("label", b["id"]), "gender": b.get("gender", "m"), "sheet": True,
                           "hand": list(b.get("hand") or HAND)}, **({"actions": acts} if acts else {})))
    dip = (lambda d, suffix: max(dy.get(d, {}).get(suffix, 0) for dy in dips.values())) if dips else (lambda d, s: 0)
    for h in spec.get("hair", []):
        cells = sheet_cells(_clean_sheet(pic(h["file"]), 4, 1), strip=True)
        level = sheet_levels(list(cells.values()), "hair")
        for (d, suffix), im in cells.items():
            bd = dips.get(h["base"], {})
            sprites["hero_s_hr_%s_%s%s" % (h["id"], d, suffix)] = _shifted(_keyed(im, level), bd.get(d, {}).get(suffix, 0))
        for name, facing, (hx, hy), _ in SHEET_ACTIONS:      # hair on the action poses: the stand picture, moved
            sprites["hero_s_hr_%s_%s" % (h["id"], name)] = _shifted(_keyed(cells[facing, ""], level), hy, hx)
        hair.append({"id": h["id"], "face": h["base"]})
    for o in spec.get("outfits", []):
        sheet_path = o.get("file") or o.get("sheet")
        combined = unpack_outfit_sheet(pic(sheet_path)) if sheet_path else {}
        layers = {}
        for k, f, strip in (("sb", "sleeves_back", False), ("pt", "pants", False), ("sh", "shirt", True),
                            ("sf", "sleeves_front", False)):
            src_im = pic(o[f]) if o.get(f) else combined.get(f)
            if src_im is not None:
                layers[k] = sheet_cells(src_im, strip)
        cloth = [im for k, cells in layers.items() if k != "pt" for im in cells.values()]
        level = sheet_levels(cloth, "cloth", o.get("colors"))
        for k, cells in layers.items():
            for (d, suffix), im in cells.items():
                keyed = im if k == "pt" else _keyed(im, level)     # trousers and boots keep their drawn colours
                sprites["hero_s_%s_%s_%s%s" % (k, o["id"], d, suffix)] = _shifted(keyed, dip(d, suffix) if k == "sh" else 0)
        for k, f in (("sb", "sleeves_back_actions"), ("pt", "pants_actions"), ("sf", "sleeves_front_actions")):
            src_im = pic(o[f]) if o.get(f) else combined.get(f)
            for name, im in (action_cells(src_im) if src_im is not None else {}).items():
                sprites["hero_s_%s_%s_%s" % (k, o["id"], name)] = im if k == "pt" else _keyed(im, level)
                if k != "pt" and name in WALK_ACTIONS:
                    tx, ty = next(a[3] for a in SHEET_ACTIONS if a[0] == name)
                    sprites["hero_s_%s_%s_%s_w" % (k, o["id"], name)] = _shifted(_keyed(im, level), -ty, -tx)
        if "sh" in layers:                                     # the shirt on the action poses: stand picture, moved
            for name, facing, _, (tx, ty) in SHEET_ACTIONS:
                sprites["hero_s_sh_%s_%s" % (o["id"], name)] = _shifted(_keyed(layers["sh"][facing, ""], level), ty, tx)
        bodies.append(dict({"id": o["id"], "job": o.get("job", ""), "sheet": True},
                           **({"gender": o["gender"]} if o.get("gender") else {})))
    return faces, hair, bodies


SHEET_ORDER = ("ab", "sb", "bd", "pt", "sh", "hr", "af", "sf")


def sheet_frame(sprites, base, hair_id, outfit, d, suffix, colors=PREVIEW_COLORS):
    """One assembled walk frame (for previews), back to front."""
    tile = Image.new("RGBA", (GRID, GRID))
    for k in SHEET_ORDER:
        pid = base if k in ("ab", "bd", "af") else (hair_id if k == "hr" else outfit)
        name = "hero_s_%s_%s_%s%s" % (k, pid, d, suffix)
        if pid and name in sprites:
            tile.alpha_composite(recolour(sprites[name], colors))
    return tile


# ------------------------------------------------------------------ build
def build(src, out_js, preview=None, weapons=None):
    """weapons: a folder of <job>_<id>.png upright weapons (+ optional weapons.json {"<job>_<id>": {angle, length, grip}})."""
    src = Path(src)
    spec = json.loads((src / "heroes.json").read_text(encoding="utf-8"))
    sprites = {"hero_shadow": shadow()}
    faces, hair, bodies = [], [], []
    base_info, own_back, src_neck, skin_lv = {}, {}, {}, {}
    hair_entries = spec.get("hair", [])
    own_hair_faces = {h["face"] for h in hair_entries if not h.get("file")}
    for f in spec.get("faces", []):
        im, grid = load_pic(src / f["file"])
        base_n = fit(im, grid, f.get("neck"))
        fc = face_color(base_n)
        base_info[f["id"]] = (f, base_n, fc)
        # Gemini keeps the hero in place across pictures: hair and body pictures reuse this neck (long hair fools
        # the guess), unless their own entry sets one
        src_neck.setdefault(f["id"], None if grid else (f.get("neck") or find_neck(im)))
        if f["id"] in own_hair_faces:
            head, _ = split(base_n)
            keyed_head = to_keys(head, "head", f.get("colors"), fc)
            face_im = _row_slice(keyed_head, 0, NECK)
            own_back[f["id"]] = _row_slice(keyed_head, NECK, GRID)
        else:
            ov = {"hair": [], **(f.get("colors") or {})}
            face_im = to_keys(_row_slice(base_n, 0, NECK), "head", ov, fc)
            skin_lv[f["id"]] = skin_levels(_row_slice(base_n, 0, NECK), ov, fc)
        if opaque_rows(face_im):
            sprites["hero_face_" + f["id"]] = face_im
        faces.append({"id": f["id"], "label": f.get("label", f["id"]), "gender": f.get("gender", "m")})
    for h in hair_entries:
        hid, fid = h["id"], h["face"]
        if not h.get("file"):
            back = own_back.get(fid)
            if back is not None and opaque_rows(back):
                sprites["hero_hairb_" + hid] = back
        else:
            _, base_n, fc = base_info[fid]
            pic_n = fit(*load_pic(src / h["file"]), h.get("neck") or src_neck[fid])
            front, back = hair_layers(base_n, pic_n)
            both = Image.alpha_composite(back, front)
            keyed = key_hair(both, h.get("colors"), fc, skin_lv.get(fid, {}))
            kf, kb = _row_slice(keyed, 0, NECK), _row_slice(keyed, NECK, GRID)
            if opaque_rows(kf):
                sprites["hero_hairf_" + hid] = kf
            if opaque_rows(kb):
                sprites["hero_hairb_" + hid] = kb
        hair.append({"id": hid, "face": fid})
    for b in spec.get("bodies", []):
        n = fit(*load_pic(src / b["file"]), b.get("neck") or next(iter(src_neck.values()), None))
        fc = face_color(n)
        _, body = split(n)
        body_im = to_keys(body, "body", b.get("colors"), fc)
        if opaque_rows(body_im):
            sprites["hero_body_" + b["id"]] = body_im
        bodies.append(dict({"id": b["id"], "job": b.get("job", "")}, **({"gender": b["gender"]} if b.get("gender") else {})))
    sheet_faces, sheet_hair, sheet_bodies = build_sheets(spec.get("sheets"), src, sprites)
    faces, hair, bodies = sheet_faces + faces, sheet_hair + hair, sheet_bodies + bodies   # walking heroes first
    wdir = Path(weapons) if weapons else None
    wopt = json.loads((wdir / "weapons.json").read_text(encoding="utf-8")) if wdir and (wdir / "weapons.json").exists() else {}
    for f in sorted(wdir.glob("*.png")) if wdir and wdir.exists() else []:
        sprites["hero_weapon_" + f.stem] = weapon(key_out(Image.open(f)), f.stem.split("_")[0], wopt.get(f.stem))
    js = ("// GENERATED by tools/heroes/build_heroes.py from art/heroes/: do not edit by hand.\n"
          "window.DH = window.DH || {};\n"
          "window.DH.AVATAR_SPRITES = Object.assign(window.DH.AVATAR_SPRITES || {}, " +
          json.dumps({k: data_url(v) for k, v in sorted(sprites.items())}, indent=0) + ");\n"
          "window.DH.HEROES = " + json.dumps({"faces": faces, "hair": hair, "bodies": bodies, "hand": list(HAND)}) + ";\n")
    Path(out_js).write_text(js, encoding="utf-8")
    print("wrote %d faces, %d hair, %d bodies to %s (%d KB)" % (len(faces), len(hair), len(bodies), out_js, len(js) // 1024))
    if preview:
        z = 4
        combos = [(f["id"], h["id"]) for f in faces for h in ([x for x in hair if x["face"] == f["id"]] or [{"id": None}])]
        cols, rows = max(1, len(combos)), max(1, len(bodies))
        sheet = Image.new("RGBA", (cols * GRID * z, rows * GRID * z), (196, 214, 196, 255))
        for j, b in enumerate(bodies):
            for i, (fid, hid) in enumerate(combos):
                tile = sprites["hero_shadow"].copy()
                if hid and ("hero_hairb_" + hid) in sprites:
                    tile.alpha_composite(recolour(sprites["hero_hairb_" + hid]))
                if ("hero_body_" + b["id"]) in sprites:
                    tile.alpha_composite(recolour(sprites["hero_body_" + b["id"]]))
                if ("hero_face_" + fid) in sprites:
                    tile.alpha_composite(recolour(sprites["hero_face_" + fid]))
                if hid and ("hero_hairf_" + hid) in sprites:
                    tile.alpha_composite(recolour(sprites["hero_hairf_" + hid]))
                wk = next((k for k in sorted(sprites) if k.startswith("hero_weapon_" + b["job"] + "_")), None)
                if wk:
                    tile.alpha_composite(sprites[wk])
                sheet.alpha_composite(tile.resize((GRID * z, GRID * z), Image.NEAREST), (i * GRID * z, j * GRID * z))
        sheet.save(preview)
        print("preview:", preview)
        walkers = [(f["id"], h["id"], b["id"]) for f in sheet_faces for h in sheet_hair if h["face"] == f["id"]
                   for b in sheet_bodies if not b.get("gender") or b["gender"] == f["gender"]]
        if walkers:
            walk = Image.new("RGBA", (12 * GRID * z, len(walkers) * GRID * z), (196, 214, 196, 255))
            for j, (fid, hid, bid) in enumerate(walkers):
                for i, (d, suffix) in enumerate((d, s) for d in SHEET_DIRS for s in SHEET_FRAMES):
                    tile = sprites["hero_shadow"].copy()
                    tile.alpha_composite(sheet_frame(sprites, fid, hid, bid, d, suffix))
                    walk.alpha_composite(tile.resize((GRID * z, GRID * z), Image.NEAREST), (i * GRID * z, j * GRID * z))
            out = Path(preview).with_name("preview_walk.png")
            walk.save(out)
            print("preview:", out)


if __name__ == "__main__":
    build(ROOT / "art" / "heroes", ROOT / "js" / "data" / "hero-sprites.js",
          Path(__file__).with_name("preview.png") if "--preview" in sys.argv else None, ROOT / "art" / "weapons")
