"""
Monster parts for the battle stage (puppets), crafted as crisp 16-bit pixel art
matching the game's royal King Slime and pixel-art character style.

    python tools/monsters/build_monsters.py            -> rewrites js/data/monster-parts.js
    python tools/monsters/build_monsters.py --preview  -> also writes tools/monsters/preview.png

Each part is its own 64x64 pixel image (built with supersampled shapes, translucent jelly
lighting, subsurface rim highlights, and coloured outlines).
How parts join and move lives in js/data/monsters/<name>.js: pivots and poses.
ASSEMBLY below mirrors those offsets only to draw the preview.
"""
import base64
import io
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "avatar"))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
from scipy import ndimage  # noqa: E402

ROOT = HERE.parents[1]
OUT = HERE / "out"
BUNDLE = ROOT / "js" / "data" / "monster-parts.js"

N = 64
K = 6
G = N * K
_ys, _xs = np.mgrid[0:G, 0:G]
X = (_xs + 0.5) / K
Y = (_ys + 0.5) / K

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47

# Hand-tuned 16-bit pixel-art ramps (inspired by assets/monsters/spr_slime.webp)
# Each ramp: [highlight, light, mid, shade, deep, outline]
RAMPS = {
    "jelly_blue": [
        (114, 232, 255),  # 0: luminous aqua-cyan top light
        (52, 186, 248),   # 1: bright cerulean
        (24, 136, 224),   # 2: vibrant royal blue midtone
        (18, 92, 184),    # 3: cobalt shade
        (16, 56, 132),    # 4: deep sapphire shadow
        (12, 24, 62),     # 5: dark midnight-blue outline
    ],
    "jelly_green": [
        (178, 252, 174),  # 0: bright lime-mint glow
        (106, 228, 126),  # 1: vibrant emerald-lime
        (52, 184, 96),    # 2: juicy green midtone
        (28, 134, 74),    # 3: forest jelly shade
        (18, 86, 58),     # 4: deep jade shadow
        (12, 38, 30),     # 5: dark pine outline
    ],
    "gold": [
        (255, 246, 168),  # 0: specular gold glint
        (254, 212, 68),   # 1: bright royal gold
        (236, 164, 26),   # 2: rich warm gold
        (186, 106, 18),   # 3: shaded bronze-gold
        (126, 62, 14),    # 4: deep antique gold (back prongs / inner shade)
        (46, 22, 12),     # 5: dark warm outline
    ],
    "gold_back": [
        (210, 146, 36),
        (182, 112, 24),
        (146, 78, 18),
        (110, 52, 14),
        (78, 34, 12),
        (42, 18, 10),
    ],
    "ruby": [
        (255, 196, 212),
        (248, 86, 112),
        (206, 34, 66),
        (144, 18, 46),
        (92, 10, 32),
        (38, 8, 22),
    ],
    "sapphire": [
        (196, 244, 255),
        (82, 196, 255),
        (32, 126, 232),
        (20, 74, 168),
        (14, 42, 112),
        (10, 20, 56),
    ],
}

PARTS = {}


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def downsample_mask(mask_hi, thresh=0.45):
    blk = mask_hi.reshape(N, K, N, K).mean(axis=(1, 3))
    return blk >= thresh


def downsample_scalar(arr_hi, mask_hi):
    out = np.zeros((N, N), dtype=np.float32)
    for y in range(N):
        for x in range(N):
            m = mask_hi[y * K:(y + 1) * K, x * K:(x + 1) * K]
            if m.any():
                out[y, x] = float(arr_hi[y * K:(y + 1) * K, x * K:(x + 1) * K][m].mean())
    return out


def sel_outline(img, dark_col, lit_col=None, inner_only=False):
    """Add crisp 1px coloured pixel-art outline around opaque pixels."""
    arr = np.array(img)
    alpha = arr[:, :, 3] > 0
    out = arr.copy()
    for y in range(N):
        for x in range(N):
            if alpha[y, x]:
                continue
            nb = []
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx_, ny_ = x + dx, y + dy
                if 0 <= nx_ < N and 0 <= ny_ < N and alpha[ny_, nx_]:
                    nb.append((dx, dy))
            if not nb:
                continue
            # top/left outline slightly softer if lit_col provided
            lit = lit_col is not None and any(dx > 0 or dy > 0 for dx, dy in nb) and not any(dx < 0 or dy < 0 for dx, dy in nb)
            col = lit_col if lit else dark_col
            out[y, x] = col + (255,)
    return Image.fromarray(out, "RGBA")


def put_px(img, x, y, rgba):
    if 0 <= x < N and 0 <= y < N:
        img.putpixel((x, y), rgba if len(rgba) == 4 else rgba + (255,))


def draw_jelly_blob(cx, cy, rx, ry, bottom_y, ramp_name, bubbles=(), wobble=True):
    """Render a translucent, glossy pixel-art jelly mound with rim bounce light and bubbles."""
    ramp = RAMPS[ramp_name]
    # Organic slightly pear-shaped slime silhouette: slightly narrower near top, plump pooling bottom
    t_y = np.clip((Y - (cy - ry)) / max(1e-6, bottom_y - (cy - ry)), 0.0, 1.0)
    # Pear bulge: narrower at crown (0.88), wider near base (1.06)
    width_mod = 0.88 + 0.22 * (t_y ** 1.35)
    # Subtle soft pooling curves at the very bottom
    base_wave = 0.0
    if wobble:
        base_wave = 0.65 * np.sin((X - cx) * 0.34) * (t_y ** 4)
    dx = (X - cx) / (rx * width_mod)
    dy = (Y - cy) / ry
    # Rounded flat-ish bottom using superellipse blend on lower half
    lower = Y > cy
    r2_top = dx * dx + dy * dy
    dy_bot = np.maximum(0.0, (Y - cy) / np.maximum(1.0, bottom_y + base_wave - cy))
    r2_bot = (np.abs(dx) ** 2.4) + (dy_bot ** 2.6)
    r2 = np.where(lower, r2_bot, r2_top)
    mask_hi = r2 <= 1.0

    # Smooth 3D surface normal for jelly dome
    nx = np.clip(dx * 0.95, -0.98, 0.98)
    ny = np.clip(np.where(lower, (Y - cy) / (ry * 1.15), dy * 0.95), -0.98, 0.98)
    nz = np.sqrt(np.clip(1.0 - nx * nx * 0.72 - ny * ny * 0.72, 0.06, 1.0))
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    nx, ny, nz = nx / nlen, ny / nlen, nz / nlen

    # Key light from upper-left-front
    lx, ly, lz = -0.52, -0.68, 0.52
    ln = math.sqrt(lx * lx + ly * ly + lz * lz)
    lam = np.clip((nx * lx + ny * ly + nz * lz) / ln, 0.0, 1.0)

    # Subsurface translucency: light passes through jelly and glows warmly near lower-right/bottom inner rim
    edge_dist = np.clip(1.0 - np.sqrt(np.clip(r2, 0.0, 1.0)), 0.0, 1.0)
    rim_band = np.exp(-((edge_dist - 0.14) / 0.11) ** 2) * np.clip(t_y * 1.35 - 0.25, 0.0, 1.0)
    # Soft ambient occlusion right at the resting ground contact
    ground_ao = np.clip((Y - (bottom_y - 3.0)) / 3.5, 0.0, 1.0) * 0.24

    val_hi = 0.14 + 0.84 * lam + 0.24 * rim_band - ground_ao

    mask = downsample_mask(mask_hi, 0.44)
    val = downsample_scalar(val_hi, mask_hi)
    # Inner distance on low-res grid for crisp rim highlights & clean borders
    dist_lo = ndimage.distance_transform_edt(mask)

    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    px = img.load()
    for y in range(N):
        for x in range(N):
            if not mask[y, x]:
                continue
            v = val[y, x] + BAYER[y % 4, x % 4] * 0.032
            # Crisp 5-tone pixel banding matching spr_slime.webp
            if v > 0.84 and dist_lo[y, x] >= 1.8:
                lv = 0
            elif v > 0.65:
                lv = 1
            elif v > 0.43:
                lv = 2
            elif v > 0.25:
                lv = 3
            else:
                lv = 4
            # Subtle translucent bottom bounce rim (just inside bottom outline, away from very edge)
            if y > cy + ry * 0.35 and 1.5 <= dist_lo[y, x] <= 2.8 and lv >= 3:
                lv = max(1, lv - 1)
            px[x, y] = ramp[lv] + (255,)

    # Internal translucent jelly bubbles (soft 2x2 rounded droplets, never cross-shaped)
    for bx, by, size in bubbles:
        for dy_ in range(size):
            for dx_ in range(size):
                xx, yy = bx + dx_, by + dy_
                if 0 <= xx < N and 0 <= yy < N and mask[yy, xx] and dist_lo[yy, xx] >= 2.2:
                    if dx_ == 0 and dy_ == 0:
                        px[xx, yy] = ramp[0] + (255,)
                    elif dx_ == size - 1 and dy_ == size - 1 and size >= 2:
                        px[xx, yy] = ramp[2] + (255,)
                    else:
                        px[xx, yy] = ramp[1] + (255,)

    # Crisp dark pixel outline (slightly lighter royal blue on sunlit upper-left edge)
    return sel_outline(img, ramp[5], lit_col=ramp[4])


# ------------------------------------------------------------------ King Slime parts
@part
def slime_body():
    """Plump translucent royal-blue jelly body with internal bubbles. Pivot = bottom centre (32, 58)."""
    return draw_jelly_blob(
        cx=32.0, cy=38.5, rx=24.5, ry=20.0, bottom_y=57.0,
        ramp_name="jelly_blue",
        bubbles=((45, 45, 2), (17, 47, 2), (48, 39, 1)),
        wobble=True,
    )


@part
def slime_shine():
    """Curved translucent water-drop glossy highlights (upper-left dome). Pivot = centre (32, 32)."""
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    ice_hi = (238, 253, 255, 255)
    ice_mid = (164, 240, 255, 225)
    # Main curved highlight hugging the upper-left jelly curve
    hi_pts = [
        (30, 29), (31, 29), (32, 29), (33, 29),
        (29, 30), (30, 30), (31, 30), (32, 30),
        (28, 31), (29, 31), (30, 31),
        (28, 32), (29, 32),
    ]
    mid_pts = [
        (30, 28), (31, 28), (32, 28), (33, 28), (34, 29),
        (33, 30), (31, 31), (30, 32), (27, 31), (27, 32), (28, 33),
    ]
    for x, y in mid_pts:
        put_px(img, x, y, ice_mid)
    for x, y in hi_pts:
        put_px(img, x, y, ice_hi)
    # Secondary small droplet below-left
    put_px(img, 26, 35, ice_hi)
    put_px(img, 27, 35, ice_mid)
    put_px(img, 26, 36, ice_mid)
    return img


@part
def slime_crown():
    """Regal 3D golden king crown with back prongs and glowing gem. Pivot = band centre (32, 28)."""
    # Build on 64x64 pixel grid directly for ultra-crisp 16-bit jewelry detail (matches spr_slime.webp!)
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    g = RAMPS["gold"]
    gb = RAMPS["gold_back"]
    gem = RAMPS["ruby"]

    def fill_poly(pts, color):
        d = ImageDraw.Draw(img)
        d.polygon(pts, fill=color + (255,))

    # 1. Dark inner hollow of the crown (gives 3D ring depth)
    fill_poly([(24, 24), (40, 24), (39, 27), (25, 27)], (14, 48, 120))

    # 2. Back prongs (darker antique gold behind the front peaks)
    fill_poly([(25, 25), (27, 15), (30, 24)], gb[2])
    fill_poly([(27, 15), (28, 15), (29, 23), (27, 23)], gb[3])
    fill_poly([(34, 24), (37, 15), (39, 25)], gb[2])
    fill_poly([(37, 15), (38, 15), (39, 23), (37, 23)], gb[3])
    # Tiny back orbs
    for bx in (27, 37):
        for dy_ in (-1, 0):
            for dx_ in (-1, 0):
                put_px(img, bx + dx_, 15 + dy_, gb[1] if dx_ < 0 else gb[3])

    # 3. Front crown body (3 tall flared royal peaks + curved band)
    # Build mask on supersampled grid for smooth tapered curves, then shade cleanly
    crown_pts = [
        (22, 29), (20, 17), (26, 23), (32, 13), (38, 23), (44, 17), (42, 29),
    ]
    tmp = Image.new("L", (G, G), 0)
    ImageDraw.Draw(tmp).polygon([(x * K, y * K) for x, y in crown_pts], fill=255)
    mask_hi = np.array(tmp) > 0
    # Slight curved bottom band
    band_curve = ((X - 32.0) / 11.5) ** 2 + ((Y - 28.2) / 3.2) ** 2 <= 1.0
    mask_hi |= band_curve & (Y >= 26.5) & (Y <= 30.8) & (np.abs(X - 32.0) <= 10.6)
    mask = downsample_mask(mask_hi, 0.42)

    px = img.load()
    for y in range(N):
        for x in range(N):
            if not mask[y, x]:
                continue
            # Cylindrical metallic gold lighting: bright left-of-center specular streak, warm mid, deep right
            nx = (x - 31.0) / 11.5
            # Rim band highlight near bottom
            if y == 29:
                lv = 3 if nx > 0.1 else 2
            elif y == 28:
                lv = 2 if nx > 0.25 else (1 if nx > -0.4 else 0)
            elif nx < -0.55:
                lv = 0
            elif nx < -0.15:
                lv = 1
            elif nx < 0.35:
                lv = 2
            else:
                lv = 3
            # Bright top bevel on the center peak
            if y <= 17 and abs(x - 32) <= 1:
                lv = 0 if x <= 32 else 1
            px[x, y] = g[lv] + (255,)

    # 4. Golden tip pearls on the 3 front prongs
    for ox, oy in ((20, 16), (32, 12), (44, 16)):
        put_px(img, ox - 1, oy - 1, g[0])
        put_px(img, ox, oy - 1, g[0])
        put_px(img, ox + 1, oy - 1, g[1])
        put_px(img, ox - 1, oy, g[1])
        put_px(img, ox, oy, g[1])
        put_px(img, ox + 1, oy, g[3])
        put_px(img, ox, oy + 1, g[3])

    # 5. Decorative horizontal groove line on the crown base band
    for x in range(23, 42):
        put_px(img, x, 27, g[3] if x < 35 else g[4])

    # 6. Center ruby jewel in a gold bezel (with crisp white glint)
    bezel = [
        (31, 22), (32, 22), (33, 22),
        (30, 23), (34, 23),
        (30, 24), (34, 24),
        (30, 25), (34, 25),
        (31, 26), (32, 26), (33, 26),
    ]
    for bx, by in bezel:
        put_px(img, bx, by, g[4])
    for y in range(23, 26):
        for x in range(31, 34):
            put_px(img, x, y, gem[2] if y < 25 else gem[3])
    put_px(img, 31, 23, gem[0])  # jewel highlight
    put_px(img, 32, 23, gem[1])
    put_px(img, 31, 24, gem[1])

    # Small side accent sapphires on left & right of band
    for sx in (25, 39):
        put_px(img, sx, 25, RAMPS["sapphire"][1])
        put_px(img, sx, 26, RAMPS["sapphire"][3])

    # Crisp warm dark-bronze outline
    return sel_outline(img, g[5], lit_col=g[4])


def _eye(right_side):
    """Fierce royal slime eye + molded translucent jelly brow ridge (matching spr_slime.webp).
    Pivot = eye centre (32, 33)."""
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    jb = RAMPS["jelly_blue"]
    deep_eye = (10, 24, 78, 255)
    mid_eye = (18, 48, 128, 255)
    rim_eye = (44, 152, 236, 255)
    brow_hi = (156, 242, 255, 255)
    brow_mid = (46, 178, 244, 255)
    brow_shade = (16, 74, 164, 255)
    brow_line = (14, 54, 134, 255)
    catchlight = (250, 253, 255, 255)
    catch_soft = (164, 228, 255, 255)

    # Recessed angry almond eye socket (9px wide for strong readability at 1x scale)
    socket = [
        ".........",
        ".#######.",
        "#########",
        "#########",
        "#########",
        ".#######.",
        "..#####..",
    ]
    ox, oy = 27, 30
    for row, s in enumerate(socket):
        for col, ch in enumerate(s):
            if ch == "#":
                c = deep_eye if row <= 3 else mid_eye
                put_px(img, ox + col, oy + row, c)
    # Soft translucent lower-lid cheek rim
    for col in range(1, 8):
        put_px(img, ox + col, oy + 7, brow_mid if 2 <= col <= 5 else rim_eye)

    # Crisp bright catchlight (left-leaning gaze toward hero)
    put_px(img, ox + 2, oy + 2, catchlight)
    put_px(img, ox + 3, oy + 2, catchlight)
    put_px(img, ox + 2, oy + 3, catchlight)
    put_px(img, ox + 3, oy + 3, catch_soft)
    put_px(img, ox + 6, oy + 5, catch_soft)

    # Molded fierce jelly brow ridge slanting down toward inner bridge
    brow_rows = [
        (0, -2, brow_hi), (1, -2, brow_hi), (2, -2, brow_hi), (3, -1, brow_hi),
        (4, -1, brow_hi), (5, 0, brow_hi), (6, 0, brow_mid), (7, 1, brow_mid), (8, 1, brow_shade),
        (0, -1, brow_mid), (1, -1, brow_mid), (2, -1, brow_mid), (3, 0, brow_mid),
        (4, 0, brow_mid), (5, 1, brow_mid), (6, 1, brow_shade), (7, 2, brow_shade), (8, 2, deep_eye),
        (1, 0, brow_shade), (2, 0, brow_shade), (3, 1, brow_shade), (4, 1, brow_shade),
        (5, 2, deep_eye), (6, 2, deep_eye), (7, 2, deep_eye),
    ]
    for dx_, dy_, col in brow_rows:
        put_px(img, ox + dx_, oy + dy_, col)
    # Crisp cobalt furrow crease above brow so it stands out even on the sunlit upper-left body
    for dx_, dy_ in ((0, -3), (1, -3), (2, -3), (3, -2), (4, -2), (5, -1), (6, -1), (7, 0)):
        put_px(img, ox + dx_, oy + dy_, brow_line)

    if right_side:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
        arr = np.array(img)
        w_ys, w_xs = np.where((arr[:, :, 0] > 220) & (arr[:, :, 3] > 200))
        for wy, wx in zip(w_ys, w_xs):
            arr[wy, wx] = deep_eye
        img = Image.fromarray(arr, "RGBA")
        rx0 = 64 - (ox + 9)
        put_px(img, rx0 + 2, oy + 2, catchlight)
        put_px(img, rx0 + 3, oy + 2, catchlight)
        put_px(img, rx0 + 2, oy + 3, catchlight)
        put_px(img, rx0 + 3, oy + 3, catch_soft)
        put_px(img, rx0 + 6, oy + 5, catch_soft)
    return img


@part
def slime_eye_l():
    """Left fierce slime eye + molded jelly brow. Pivot = eye centre (32, 33)."""
    return _eye(False)


@part
def slime_eye_r():
    """Right fierce slime eye + molded jelly brow. Pivot = eye centre (32, 33)."""
    return _eye(True)


@part
def slime_mouth():
    """Grumpy/fierce jelly mouth with subtle translucent lip rim. Pivot = centre (32, 32)."""
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    deep = (12, 28, 82, 255)
    mid = (20, 48, 122, 255)
    lip_hi = (74, 198, 250, 255)
    lip_sh = (16, 78, 168, 255)
    # Wavy scowl shape inspired by spr_slime.webp (wider, expressive, readable at 320x180)
    rows = [
        "....####....",
        "..########..",
        ".##########.",
        "############",
        "####....####",
        ".##......##.",
    ]
    ox, oy = 26, 29
    # Upper shadow edge
    for col in range(2, 10):
        put_px(img, ox + col, oy - 1, lip_sh)
    for r, s in enumerate(rows):
        for c, ch in enumerate(s):
            if ch == "#":
                put_px(img, ox + c, oy + r, deep if r <= 2 else mid)
    # Translucent jelly lip highlight along the bottom chin curve
    for c in range(2, 10):
        by = oy + (5 if c in (3, 4, 5, 6, 7, 8) else 6)
        put_px(img, ox + c, by, lip_hi if 4 <= c <= 7 else (42, 152, 232, 255))
    return img


def _arm(flip=False):
    """Organic viscous slime pseudopod tendril + rounded glob fist.
    Pivot = shoulder (32, 32); rot 0 hangs down, rot 90 points left."""
    ramp = RAMPS["jelly_blue"]
    # Smoothly tapered tendril (narrow shoulder so it never bulges out like an ear) -> plump slime fist
    d_seg = np.full((G, G), 1e9, dtype=np.float32)
    pts = [(32.0, 32.0, 2.7), (32.0, 37.5, 2.8), (32.0, 42.5, 3.6), (32.0, 46.5, 4.9)]
    nx_a = np.zeros((G, G), dtype=np.float32)
    ny_a = np.zeros((G, G), dtype=np.float32)
    for i in range(len(pts) - 1):
        x0, y0, r0 = pts[i]
        x1, y1, r1 = pts[i + 1]
        vx, vy = x1 - x0, y1 - y0
        l2 = vx * vx + vy * vy or 1e-6
        t = np.clip(((X - x0) * vx + (Y - y0) * vy) / l2, 0.0, 1.0)
        px_, py_ = x0 + t * vx, y0 + t * vy
        ddx, ddy = X - px_, Y - py_
        d = np.sqrt(ddx * ddx + ddy * ddy)
        r = r0 + (r1 - r0) * t
        rel = d / r
        better = rel < d_seg
        d_seg = np.where(better, rel, d_seg)
        nx_a = np.where(better, ddx / (d + 1e-6), nx_a)
        ny_a = np.where(better, ddy / (d + 1e-6), ny_a)

    nub_x = 34.2 if flip else 29.8
    nub = ((X - nub_x) / 2.4) ** 2 + ((Y - 45.2) / 2.2) ** 2
    better_n = np.sqrt(nub) < d_seg
    d_seg = np.where(better_n, np.sqrt(nub), d_seg)

    mask_hi = d_seg <= 1.0
    rel = np.clip(d_seg, 0.0, 1.0)
    nz = np.sqrt(np.clip(1.0 - rel * rel, 0.05, 1.0))
    nx, ny = nx_a * rel, ny_a * rel
    lam = np.clip(-0.55 * nx - 0.50 * ny + 0.67 * nz, 0.0, 1.0)
    val_hi = 0.20 + 0.80 * lam

    mask = downsample_mask(mask_hi, 0.44)
    val = downsample_scalar(val_hi, mask_hi)
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    px = img.load()
    for y in range(N):
        for x in range(N):
            if not mask[y, x]:
                continue
            v = val[y, x] + BAYER[y % 4, x % 4] * 0.025
            if v > 0.82:
                lv = 0
            elif v > 0.62:
                lv = 1
            elif v > 0.42:
                lv = 2
            elif v > 0.25:
                lv = 3
            else:
                lv = 4
            px[x, y] = ramp[lv] + (255,)
    put_px(img, 30, 44, (214, 248, 255, 255))
    return sel_outline(img, ramp[5], lit_col=ramp[4])


@part
def slime_arm_l():
    """Left viscous slime pseudopod arm. Pivot = shoulder (32, 32); rot 90 points left."""
    return _arm(False)


@part
def slime_arm_r():
    """Right viscous slime pseudopod arm. Pivot = shoulder (32, 32)."""
    return _arm(True)


# ------------------------------------------------------------------ small slime (beat 4)
@part
def mini_slime():
    """Cute-yet-mischievous translucent emerald mini-slime. Pivot = bottom centre (32, 56)."""
    img = draw_jelly_blob(
        cx=32.0, cy=46.5, rx=11.5, ry=9.5, bottom_y=55.5,
        ramp_name="jelly_green",
        bubbles=((39, 50, 2),),
        wobble=False,
    )
    # Glossy upper-left shine droplet
    put_px(img, 25, 41, (238, 255, 236, 255))
    put_px(img, 26, 41, (238, 255, 236, 255))
    put_px(img, 25, 42, (216, 255, 214, 255))
    put_px(img, 24, 43, (186, 252, 182, 255))

    # Crisp pixel-art dark-pine eyes with bright white catchlights (clean, no muddy cross outline)
    eye_dark = (14, 34, 28, 255)
    eye_hi = (246, 255, 248, 255)
    for ex in (28, 35):
        put_px(img, ex, 46, eye_dark)
        put_px(img, ex + 1, 46, eye_dark)
        put_px(img, ex, 47, eye_dark)
        put_px(img, ex + 1, 47, eye_dark)
        put_px(img, ex, 48, eye_dark)
        put_px(img, ex + 1, 48, eye_dark)
        put_px(img, ex, 46, eye_hi)  # bright specular eye sparkle

    # Subtle cute mischievous smile
    put_px(img, 31, 50, eye_dark)
    put_px(img, 32, 51, eye_dark)
    put_px(img, 33, 50, eye_dark)
    return img


# Offsets mirrored from js/data/monsters/king-slime.js (used only to assemble the preview).
PIVOTS = {
    "slime_body": (32, 58), "slime_shine": (32, 32), "slime_crown": (32, 28),
    "slime_eye_l": (32, 33), "slime_eye_r": (32, 33), "slime_mouth": (32, 32),
    "slime_arm_l": (32, 32), "slime_arm_r": (32, 32),
}
ASSEMBLY = [
    ("slime_arm_l", (-19, -18)), ("slime_arm_r", (19, -18)),
    ("slime_body", (0, 0)), ("slime_shine", (-11, -30)),
    ("slime_eye_l", (-9, -22)), ("slime_eye_r", (7, -22)),
    ("slime_mouth", (-1, -11)), ("slime_crown", (0, -35)),
]


def assemble(imgs):
    canvas = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    fx, fy = 48, 86
    for name, (dx, dy) in ASSEMBLY:
        px, py = PIVOTS[name]
        canvas.alpha_composite(imgs[name], (fx + dx - px, fy + dy - py))
    return canvas


def write_bundle(imgs):
    lines = ["// Generated by tools/monsters/build_monsters.py - do not edit by hand.",
             "// Monster puppet parts (64x64 pixel art). How they join and move: js/data/monsters/*.js",
             "window.DH = window.DH || {};",
             "window.DH.MONSTER_PARTS = {"]
    for name, im in imgs.items():
        buf = io.BytesIO()
        im.save(buf, format="PNG", optimize=True)
        lines.append('  %s: "data:image/png;base64,%s",' % (name, base64.b64encode(buf.getvalue()).decode()))
    lines[-1] = lines[-1].rstrip(",")
    lines.append("};")
    BUNDLE.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def preview(imgs):
    s, pad = 4, 10
    tiles = list(imgs.items()) + [("assembled", assemble(imgs))]
    cols = 5
    rows = (len(tiles) + cols - 1) // cols
    cell = 96 * s
    sheet = Image.new("RGBA", (cols * (cell + pad) + pad, rows * (cell + pad + 26) + pad), (24, 32, 48, 255))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/tahoma.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    for i, (name, im) in enumerate(tiles):
        x = pad + (i % cols) * (cell + pad)
        y = pad + (i // cols) * (cell + pad + 26)
        d.rectangle([x, y, x + cell - 1, y + cell - 1], fill=(40, 52, 74, 255))
        big = im.resize((im.width * s, im.height * s), Image.NEAREST)
        sheet.alpha_composite(big, (x + (cell - big.width) // 2, y + (cell - big.height) // 2))
        d.text((x + 6, y + cell + 2), name, fill=(226, 232, 240, 255), font=font)
    sheet.save(HERE / "preview.png")
    print("preview", HERE / "preview.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    imgs = {}
    for name, fn in PARTS.items():
        imgs[name] = fn()
        imgs[name].save(OUT / (name + ".png"))
    write_bundle(imgs)
    print("%d parts -> %s" % (len(imgs), BUNDLE.relative_to(ROOT).as_posix()))
    if "--preview" in sys.argv:
        preview(imgs)


if __name__ == "__main__":
    main()
