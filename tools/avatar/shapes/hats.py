"""Hats 1-5 and the dragon crown unlock."""
from .common import *  # noqa: F401,F403  (CX, FACE, HEAD, Part, X, Y, masks, HR, SH, np, Image, mirror_pts, arm_pose)


def build_hats():
    SH.FIXED.update({"hat_purple": (112, 64, 176), "hat_red": (206, 52, 52), "hat_green": (78, 120, 74), "gem": (220, 40, 60)})
    out = {}
    # 1 witch hat (follows hatColor via "main"; gold band stays gold)
    p = Part()
    p.poly([(24.2, 11.0), (38.8, 11.0), (35.2, 3.8), (38.4, 0.6), (32.0, 1.6)], "main")
    p.poly([(25.0, 8.6), (38.0, 8.6), (38.4, 10.6), (24.6, 10.6)], "gold", flat=0.3)
    p.ellipse(CX, 11.4, 12.6, 2.4, "main")
    out["hat_1"] = p.to_image(glossy=("gold",))
    # 2 small crown (stays gold)
    p = Part()
    p.poly([(25.4, 10.0), (37.6, 10.0), (37.8, 4.4), (35.4, 7.2), (33.6, 3.0), (CX, 6.4), (29.4, 3.0), (27.6, 7.2), (25.2, 4.4)], "gold")
    p.ellipse(CX, 8.2, 1.2, 1.2, "gem")
    out["hat_2"] = p.to_image(glossy=("gold", "gem"))
    # 3 headband with ties (follows hatColor via "main")
    p = Part()
    p.capsule([(39.4, 12.2), (43.0, 14.4), (44.6, 18.6)], [1.2, 1.05, 0.75], "main", bias=1)
    p.capsule([(39.4, 12.4), (44.0, 13.2), (46.6, 15.8)], [1.1, 1.0, 0.65], "main", bias=1)
    p.ellipse(CX, 14.8, 9.3, 8.1, "main", clip=(Y >= 10.8) & (Y <= 13.4))
    out["hat_3"] = p.to_image()
    # 4 travel hood (follows hatColor via "main")
    p = Part()
    p.poly([(22.2, 22.4), (40.8, 22.4), (42.2, 30.0), (20.8, 30.0)], "main", bias=1)
    p.ellipse(CX, 15.8, 10.4, 10.2, "main")
    p.erase(ellipse_mask(CX, 19.2, 7.5, 7.8) & (Y >= 12.0))
    out["hat_4"] = p.to_image()
    # 5 helmet with plume (helmet dome follows hatColor via "main"; plume stays crimson accent)
    p = Part()
    p.capsule([(CX, 5.4), (CX + 2.6, 2.2), (CX + 5.8, 2.4)], [1.65, 1.45, 0.85], "hat_red")
    p.ellipse(CX, 14.6, 9.9, 8.6, "main", clip=Y <= 15.8)
    p.poly([(21.2, 14.2), (41.8, 14.2), (41.8, 16.0), (21.2, 16.0)], "main", bias=1)
    p.poly([(30.6, 15.0), (32.4, 15.0), (32.2, 20.0), (30.8, 20.0)], "main")
    out["hat_5"] = p.to_image(glossy=("main",))
    # dragon crown (unlock)
    p = Part()
    for sgn in (1, -1):
        p.capsule([(CX - sgn * 6.4, 8.8), (CX - sgn * 8.6, 3.8), (CX - sgn * 8.0, 1.0)], [1.3, 0.9, 0.35], "horn")
    p.poly([(24.6, 11.0), (38.4, 11.0), (38.6, 4.4), (36.0, 7.4), (34.2, 2.4), (CX, 6.0), (28.8, 2.4), (27.0, 7.4), (24.4, 4.4)], "gold")
    p.ellipse(CX, 8.6, 1.55, 1.45, "gem")
    out["hat_dragon"] = p.to_image(glossy=("gold", "gem", "horn"))

    def add_walk_back(name, front, back=None):
        b = back if back is not None else front
        s1 = Image.new("RGBA", front.size, (0, 0, 0, 0)); s1.paste(front, (0, -1))
        bs1 = Image.new("RGBA", b.size, (0, 0, 0, 0)); bs1.paste(b, (0, -1))
        out[name] = front; out[name + "_s1"] = s1; out[name + "_s2"] = front
        out[name + "_back"] = b; out[name + "_back_s1"] = bs1; out[name + "_back_s2"] = b

    # beret (tilted artist cap, recoloured via hatColor "main")
    p = Part()
    p.ellipse(CX + 0.6, 8.2, 9.6, 3.8, "main", rot=-0.16)
    p.capsule([(CX + 1.8, 4.6), (CX + 2.4, 2.8)], [0.85, 0.55], "main", bias=1)
    p.ellipse(CX, 11.0, 8.6, 1.5, "charcoal")
    pb = Part()
    pb.ellipse(CX - 0.6, 8.2, 9.6, 3.8, "main", rot=0.16)
    pb.capsule([(CX - 1.8, 4.6), (CX - 2.4, 2.8)], [0.85, 0.55], "main", bias=1)
    pb.ellipse(CX, 11.0, 8.6, 1.5, "charcoal")
    add_walk_back("hat_beret", p.to_image(), pb.to_image())

    # feather ranger cap (recoloured via hatColor "main" + crisp plume feather)
    p = Part()
    p.capsule([(37.4, 8.8), (42.8, 4.4), (45.2, 1.2)], [1.15, 1.45, 0.55], "cloth_white", flat=0.2)
    p.poly([(25.0, 10.6), (38.0, 10.6), (35.8, 5.2), (27.6, 5.6)], "main")
    p.ellipse(CX, 11.0, 11.4, 2.1, "main", bias=1)
    p.ellipse(37.4, 9.4, 1.2, 1.2, "gold")
    pb = Part()
    pb.capsule([(25.6, 8.8), (20.2, 4.4), (17.8, 1.2)], [1.15, 1.45, 0.55], "cloth_white", flat=0.2)
    pb.poly([(25.0, 10.6), (38.0, 10.6), (35.4, 5.6), (27.2, 5.2)], "main")
    pb.ellipse(CX, 11.0, 11.4, 2.1, "main", bias=1)
    add_walk_back("hat_feather", p.to_image(glossy=("gold",)), pb.to_image())

    # forest leaf sprout (great for frog / woodland tribes!)
    p = Part()
    p.capsule([(CX, 9.6), (CX + 0.4, 5.6)], [0.7, 0.55], "hat_green", bias=1)
    p.ellipse(CX - 3.6, 5.0, 3.4, 1.7, "hat_green", rot=0.38)
    p.ellipse(CX + 3.8, 4.8, 3.6, 1.8, "hat_green", rot=-0.35)
    im_leaf = p.to_image()
    add_walk_back("hat_leaf", im_leaf, im_leaf)

    return out
