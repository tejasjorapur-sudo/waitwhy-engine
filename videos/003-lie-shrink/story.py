"""Video 003: "In a world where every lie makes you one inch shorter" (blocky game-world format test).

  python -m engine3d.director videos/003-lie-shrink            # full render
  python -m engine3d.director videos/003-lie-shrink --sheet    # one still per shot
All characters are original block-built avatars (rig style "blocky"); no game logos, UI or assets from any real game.
"""
import math, os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine3d.gl3d import Mesh, M, T, S, RX, RY, RZ, prim_box, prim_cyl, prim_sphere
from engine3d import props3d as P
from engine3d import rig as RG
from engine3d.rig import Look
from engine3d import library as L
from engine3d.director import (act, cam_keys, orbit, punch, jolt, seq, life, hop, walker, flock, dust,
                               s0, s1, word, ease, ease_out, clamp, SZ, FONT)
from script_data import SENTENCES

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = HERE
TMP = "/tmp/v003"
VOICE = dict(voice="am_michael", speed=1.33, gap=0.08)

MAX_S = 6.4          # Max's sprite size (about 4.1 m tall)
MAX_S2 = 6.05        # after the lie
TINY = 0.80          # everyone else (about 0.5 m tall)


def B(**kw):
    kw.setdefault("style", "blocky")
    return Look(**kw)


LOOKS = dict(
    max=B(skin=0, top=(52, 120, 222), legs=(48, 52, 70), shoes=(240, 240, 236), hair=(110, 70, 40)),
    nb=B(skin=1, top=(70, 178, 92), legs=(60, 60, 70), hair=(40, 30, 28)),
    teach=B(skin=2, top=(240, 132, 40), legs=(70, 60, 90), hair=(40, 34, 30), hair_style="long", glasses=True),
    sales=B(skin=0, top=(250, 250, 246), coat=True, top2=(226, 64, 56), tie=(250, 196, 46), legs=(226, 64, 56), hair=(240, 200, 90)),
    pres=B(skin=0, top=(40, 48, 80), coat=True, tie=(226, 64, 56), legs=(40, 48, 80), hat="top", hat_col=(30, 30, 38), beard=(240, 240, 236)),
    rep=B(skin=3, top=(250, 196, 46), legs=(52, 120, 222), hair=(190, 70, 230), hair_style="long"),
    k1=B(skin=0, top=(226, 64, 56), legs=(52, 120, 222), hair=(60, 40, 30)),
    k2=B(skin=2, top=(150, 90, 200), legs=(48, 52, 70), hair=(30, 24, 24), hair_style="long"),
    k3=B(skin=1, top=(250, 196, 46), legs=(70, 178, 92), hair=(120, 70, 40)),
    k4=B(skin=3, top=(70, 178, 92), legs=(226, 64, 56), hair=(30, 24, 24)),
    k5=B(skin=0, top=(240, 132, 40), legs=(60, 60, 70), hair=(230, 190, 90), hair_style="long"),
    k6=B(skin=2, top=(52, 120, 222), legs=(250, 196, 46), bald=True),
)
TOWN = ["k1", "k2", "k3", "k4", "k5", "k6"]
LIGHTS = L.LIGHTS

# ------------------------------------------------------------------ sets
BELL = (-12.37, 1.1, -3.35)        # doorbell of the house at x = -15, z = -3 (door faces +x)
BOX = (2.5, 0.0, -4.0)             # shoebox on the plaza
CAR = (6.0, 0.0, 12.0)             # car on the road
MATCH = (-2.0, 0.0, 2.0)           # the president's matchbox
CUP = (5.8, 1.10, 12.0)            # top of the car's cup holder


def town_props(m):
    L.block_town(m)
    # ladder against the neighbour's wall, beside the door
    x0, x1, z = -11.75, -12.40, -3.95
    for dz in (-0.16, 0.16):
        m.add(prim_box(0.06, 1.35, 0.06), (250, 196, 46), "solid", M(T((x0 + x1) / 2, 0.64, z + dz), RZ(0.49)))
    for k in range(5):
        u = 0.12 + 0.19 * k
        m.box((x0 + (x1 - x0) * u, 1.22 * u + 0.02, z), (0.05, 0.04, 0.34), (240, 132, 40), "solid")
    # shoebox (open top) with a tiny chalkboard, lid leaning beside it, kids' block seats in front
    bx, by, bz = BOX
    card = (214, 170, 118)
    m.box((bx, by + 0.02, bz), (1.1, 0.04, 0.62), tuple(int(v * 0.8) for v in card), "wood")
    m.box((bx, by + 0.19, bz - 0.29), (1.1, 0.38, 0.04), card, "wood")
    m.box((bx - 0.53, by + 0.19, bz), (0.04, 0.38, 0.62), card, "wood")
    m.box((bx + 0.53, by + 0.19, bz), (0.04, 0.38, 0.62), card, "wood")
    m.box((bx, by + 0.14, bz + 0.29), (1.1, 0.28, 0.04), card, "wood")
    m.box((bx, by + 0.46, bz - 0.30), (0.6, 0.28, 0.02), (40, 80, 60), "solid")
    m.add(prim_box(1.16, 0.05, 0.68), (226, 64, 56), "solid", M(T(bx + 0.9, 0.33, bz), RZ(1.2)))
    for i in range(3):
        for j in range(2):
            m.box((bx - 0.35 + 0.35 * i, 0.06, bz + 0.85 + 0.4 * j), (0.18, 0.12, 0.18), L.BLOCK_COLS[(i + j) % 6], "solid")
    # convertible car with a cup holder in the middle console
    cx, cy, cz = CAR
    L.block_car(m, CAR, 0.0, col=(52, 120, 222), convertible=True)
    m.box((cx - 0.2, 1.05, cz), (0.6, 0.3, 0.45), (40, 40, 48), "solid")
    m.add(prim_cyl(0.11, 0.11, 0.06, 14), (20, 20, 26), "solid", T(CUP[0], CUP[1] - 0.02, CUP[2]))
    # matchbox and a flag
    mx, my, mz = MATCH
    m.box((mx, 0.09, mz), (0.52, 0.18, 0.34), (226, 64, 56), "solid")
    m.box((mx, 0.09, mz + 0.172), (0.44, 0.10, 0.01), (250, 196, 46), "solid")
    m.box((mx + 0.262, 0.09, mz), (0.01, 0.12, 0.30), (90, 60, 50), "sawdust")
    m.add(prim_cyl(0.02, 0.02, 1.1, 8), (200, 200, 210), "metal", T(mx - 0.45, 0.55, mz - 0.15))
    m.box((mx - 0.27, 0.98, mz - 0.15), (0.34, 0.22, 0.01), (52, 120, 222), "cloth")
    m.box((mx - 0.27, 0.98, mz - 0.14), (0.34, 0.06, 0.01), (250, 250, 246), "cloth")
    return [m]


def tv_studio(m):
    """Bright TV set: floor, curved back wall of coloured panels, a block camera, light rigs, a stack of
    crates the reporter stands on (top at y = 3.3, at x = 1.8, z = 0)."""
    m.box((0, -0.1, 0), (60, 0.2, 60), (40, 46, 70), "metal")
    for i in range(-6, 7):
        a = i * 0.13
        x, z = math.sin(a) * 9, -math.cos(a) * 9 + 1
        col = L.BLOCK_COLS[(i + 6) % 4]
        m.add(prim_box(1.4, 7.0, 0.3), col, "solid", M(T(x, 3.5, z), RY(-a)))
        m.add(prim_box(1.0, 0.12, 0.05), (255, 250, 230), "emissive", M(T(x, 6.2 - (i % 3), z + 0.2), RY(-a)))
    for k in range(4):
        m.box((1.8, 0.4 + 0.8 * k, 0), (1.0 - 0.05 * k, 0.8, 1.0 - 0.05 * k), L.BLOCK_COLS[k], "wood")
    m.box((6.0, 1.4, 6.0), (1.0, 0.8, 1.4), (50, 50, 60), "solid")
    m.add(prim_cyl(0.3, 0.3, 0.5, 14), (30, 30, 36), "solid", M(T(6.0, 1.4, 5.1), RX(math.pi / 2)))
    m.add(prim_cyl(0.07, 0.07, 1.0, 8), (80, 80, 90), "metal", T(6.0, 0.5, 6.0))
    for x in (-6, 6):
        m.add(prim_cyl(0.05, 0.05, 6.0, 8), (80, 80, 90), "metal", T(x, 3.0, 3.0))
        m.box((x, 6.0, 3.0), (0.8, 0.6, 0.6), (255, 246, 210), "emissive")
    return [m]


SET_BUILDERS = dict(town=town_props, studio=tv_studio)
SHADOW = dict(town=(0, 1, 0, 18), studio=(0, 2, 0, 9))


# ------------------------------------------------------------------ signs and props
def _font(sz):
    f = ImageFont.truetype(FONT, sz)
    try:
        f.set_variation_by_name("Black")
    except Exception:
        pass
    return f


def signs(key):
    if key == "honest":
        im = Image.new("RGBA", (1024, 300), (250, 196, 46, 255))
        d = ImageDraw.Draw(im)
        d.rectangle([10, 10, 1013, 289], outline=(38, 22, 44), width=14)
        d.text((512, 150), "HONEST MAX", font=_font(128), fill=(38, 22, 44), anchor="mm")
        return im
    if key == "live":
        im = Image.new("RGBA", (420, 180), (226, 50, 50, 255))
        d = ImageDraw.Draw(im)
        d.ellipse([30, 60, 90, 120], fill=(255, 255, 255))
        d.text((250, 92), "LIVE", font=_font(120), fill=(255, 255, 255), anchor="mm")
        return im
    raise KeyError(key)


def prop_phone():
    def fn(rig, d, pt, g, f):
        x, y = pt
        rig._npoly(d, [(x - 0.012, y - 0.004), (x + 0.012, y - 0.004), (x + 0.012, y + 0.05), (x - 0.012, y + 0.05)], (40, 40, 52), 0.004)
    return fn


def prop_mic():
    def fn(rig, d, pt, g, f):
        x, y = pt
        rig._npoly(d, [(x - 0.006, y - 0.01), (x + 0.006, y - 0.01), (x + 0.006, y + 0.045), (x - 0.006, y + 0.045)], (50, 50, 60), 0.003)
        rig._ncirc(d, (x, y + 0.055), 0.016, (90, 90, 100), 0.004)
    return fn


# ------------------------------------------------------------------ helpers
def tiny(who, x, z, p, face_to, y=0.0, **kw):
    return act(who, x, y, z, p, face_to=face_to, size=TINY, **kw)


def town_crowd(t, center, r=1.6, n=6, mood="cheer", face=(0, 2, 0), seed=0.0):
    out = []
    for k in range(n):
        a = 2 * math.pi * k / n + seed
        x = center[0] + math.cos(a) * r * (0.8 + 0.25 * (k % 2)); z = center[2] + math.sin(a) * r * 0.6 + 0.6
        if mood == "cheer":
            p = seq(t, [(0, lambda u, k=k: RG.cheer(u + k * 0.3, seed=k))], seed=k)
            dy, sq = hop(t % 0.9, 0.05 + 0.1 * (k % 3), dur=0.4, height=0.12)
            p["squash"] = p.get("squash", 1.0) * sq
        elif mood == "gasp":
            p = life(RG.gasp(t + k * 0.05), t, k); dy = 0.0
        else:
            p = life(RG.idle(t, seed=k, face="smile"), t, k); dy = 0.0
        out.append(tiny(TOWN[k % 6], x, z, p, face, y=dy))
    return out


def tiny_walkers(t, d, n=5, z0=-2.0, seed=0.0):
    out = []
    for k in range(n):
        sp = 0.55 + 0.1 * (k % 3)
        dirn = 1 if k % 2 else -1
        x = dirn * (-1.4 + (sp * (t + k * 0.55)) % 2.8)
        z = z0 + k * 0.45
        pose = life(RG.walk(t + k * 0.3, speed=1.2, seed=k), t, k)
        out.append(tiny(TOWN[k % 6], x, z, pose, (x + dirn * 5, 0, z)))
    return out


def max_pose(t, keys, seed=0.0):
    return seq(t, keys, seed=seed)


# ------------------------------------------------------------------ shots: fn(t, d, g) -> spec
def sh_hook(t, d, g):
    tw = word(0, "max") - s0(0)
    mp = max_pose(t, [(0, lambda u: RG.idle(u, face="smile")),
                      (tw, lambda u: RG.idle(u, ua_f=150 + 15 * math.sin(u * 9), la_f=10, face="grin", eyes="happy"))])
    acts = [act("max", 0.0, 0.0, 0.0, mp, face_to=(0, 0, 10), size=MAX_S, px=1000)]
    acts += town_crowd(t, (0, 0, 1.6), r=1.3, n=6, mood="idle" if t < tw else "cheer", face=(0, 3, 0))
    cam = cam_keys(t, [(0, (0.6, 0.35, 5.2), (0.0, 1.8, 0.0), 58), (tw, (0.9, 1.2, 7.2), (0.0, 2.6, 0.0), 50),
                       (d, (2.0, 2.6, 10.5), (0.0, 2.3, 0.0), 46)], curve=ease_out)
    return dict(set="town", light=LIGHTS["toy"], actors=acts, extra=flock(t, (0, 0, -6), n=3, r=10, h=10), cam=cam)


def sh_tiny(t, d, g):
    acts = tiny_walkers(t, d, n=6, z0=3.0)
    mp = life(RG.idle(t, face="smile"), t, 0)
    acts.append(act("max", -1.2, 0.0, -1.0, mp, face_to=(3, 0, 6), size=MAX_S, px=900))
    cam = cam_keys(t, [(0, (1.2, 0.28, 6.8), (0.0, 0.35, 2.0), 44), (d, (-0.4, 0.3, 6.8), (-0.6, 0.4, 2.0), 44)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam, focus=4.6)


def sh_ladder(t, d, g):
    tb = d * 0.72
    x0, x1 = -11.85, -12.22
    u = clamp(t / (tb - 0.1))
    x = x0 + (x1 - x0) * u; y = 0.12 + 0.62 * ease(u)
    climb = lambda uu: RG.idle(uu, ua_f=150 + 20 * math.sin(uu * 10), la_f=10, ua_b=150 - 20 * math.sin(uu * 10), la_b=10,
                               th_f=40 * max(0, math.sin(uu * 10)), th_b=40 * max(0, -math.sin(uu * 10)), face="grit", sweat=1)
    p = seq(t, [(0, climb), (tb, lambda uu: RG.point(uu, up=5, face="grin", eyes="happy"))])
    acts = [tiny("nb", x, -3.95, p, (-20, y, -3.95), y=y)]
    cam = cam_keys(t, [(0, (-8.6, 0.8, -1.2), (-12.1, 0.7, -3.8), 42), (d, (-9.4, 1.0, -1.8), (-12.2, 0.95, -3.7), 38)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=jolt(cam, t, tb + 0.1, 0.03))


def sh_shoebox(t, d, g):
    bx, by, bz = BOX
    tp = seq(t, [(0, lambda u: RG.point(u, up=15 + 10 * math.sin(u * 3), face="open", mouth_open=0.6)),
                 (d * 0.5, lambda u: RG.idle(u, ua_f=120, la_f=30, face="grin", eyes="happy"))])
    acts = [tiny("teach", bx - 0.2, bz - 0.1, tp, (bx + 2, 0, bz + 3), y=0.04)]
    for i in range(3):
        for j in range(2):
            k = i * 2 + j
            kp = life(RG.idle(t, seed=k, face="smile", look=0.2, crouch=0.04), t, k)
            acts.append(tiny(TOWN[k % 6], bx - 0.35 + 0.35 * i, bz + 0.92 + 0.4 * j, kp, (bx, 0.3, bz), y=0.10))
    cam = cam_keys(t, [(0, (bx + 0.9, 1.7, bz + 3.6), (bx, 0.22, bz + 0.3), 42), (d, (bx + 0.5, 1.4, bz + 3.0), (bx, 0.25, bz + 0.3), 40)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam, focus=3.6)


def sh_car(t, d, g):
    cx, cy, cz = CUP
    p = seq(t, [(0, lambda u: RG.idle(u, ua_f=150 + 18 * math.sin(u * 8), la_f=10, face="grin", eyes="happy")),
                (d * 0.55, lambda u: RG.point(u, up=-15, face="smirk", eyes="smug"))])
    acts = [tiny("sales", cx, cz, p, (cx + 3, 1, cz + 4), y=cy)]
    acts.append(tiny("k3", cx + 1.0, cz + 2.5, life(RG.idle(t, face="o", eyes="wide"), t, 3), (cx, 1, cz)))
    cam = cam_keys(t, [(0, (cx + 1.6, 2.7, cz + 2.8), (cx, 1.2, cz), 42), (d, (cx + 1.1, 2.2, cz + 2.0), (cx, 1.3, cz), 38)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam, focus=2.4)


def sh_matchbox(t, d, g):
    mx, my, mz = MATCH
    p = seq(t, [(0, lambda u: RG.idle(u, ua_f=110 + 30 * math.sin(u * 5), la_f=20, face="open", mouth_open=0.7, brows=0.4)),
                (d * 0.5, lambda u: RG.point(u, up=40, face="grin"))])
    acts = [tiny("pres", mx, mz, p, (mx + 0.5, 0, mz + 4), y=0.18)]
    acts += town_crowd(t, (mx, 0, mz + 1.4), r=1.1, n=6, mood="cheer", face=(mx, 0.3, mz))
    cam = cam_keys(t, [(0, (mx + 0.4, 0.4, mz + 3.2), (mx, 0.45, mz), 40), (d, (mx + 0.1, 0.32, mz + 2.4), (mx, 0.48, mz), 36)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam, focus=2.4)


def sh_famous(t, d, g):
    mp = max_pose(t, [(0, lambda u: RG.idle(u, ua_f=150, la_f=10, ua_b=150, la_b=10, face="grin", eyes="happy"))])
    acts = [act("max", 0.0, 0.0, 0.0, mp, face_to=(0, 0, 10), size=MAX_S, px=900)]
    acts += town_crowd(t, (0, 0, 1.8), r=2.6, n=6, mood="cheer", face=(0, 3, 0))
    fl = max(0.0, 0.35 - (t * 2.7) % 0.8) if t > 0.2 else 0.0
    cam = cam_keys(t, [(0, (0.0, 2.0, 11.5), (0.0, 2.6, 0.0), 46), (d, (0.0, 2.6, 9.5), (0.0, 2.8, 0.0), 46)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam, flash=fl, signs=[("honest", (0.0, 0.45, 3.2), (1.7, 0.5), (1, 0, 0))])


def rep_pose(t, d, ask=None):
    keys = [(0, lambda u: RG.idle(u, ua_f=110, la_f=40, face="smile", props=None))]
    if ask is not None:
        keys.append((ask, lambda u: RG.point(u, up=70, face="grin", eyes="happy", head=-6)))
    return seq(t, keys, seed=5)


def sh_reporter(t, d, g):
    ta = word(7, "points") - s0(7)
    tq = word(7, "\"do") - s0(7)
    acts = [act("rep", 1.8, 3.2, 0.0, rep_pose(t, d, ta), face_to=(0, 3.2, 0), size=TINY * 1.7, px=800,
                props={"b": prop_mic()}, speaks=(g - t + tq, g - t + d)),
            act("max", -0.2, 0.0, -0.4, life(RG.idle(t, face="smile"), t, 1), face_to=(4, 0, 0), size=MAX_S, px=1100)]
    cam = cam_keys(t, [(0, (0.7, 3.5, 9.0), (0.6, 3.3, 0.0), 40), (tq, (0.9, 3.55, 7.6), (0.7, 3.45, 0.0), 38),
                       (d, (1.0, 3.6, 7.0), (0.8, 3.5, 0.0), 36)])
    return dict(set="studio", light=LIGHTS["toy_studio"], actors=acts, cam=cam,
                signs=[("live", (-3.5, 5.6, -6.5), (1.3, 0.56), (1, 0, 0))])


def sh_stare(t, d, g):
    k = clamp(t / d)
    mp = life(RG.idle(t, face="flat", eyes="wide", brows=0.6 * k, sweat=1 if t > d * 0.4 else 0, look=0.25), t, 1)
    mp["head"] = 4.0
    acts = [act("max", -0.2, 0.0, -0.4, mp, face_to=(4, 0, 0), size=MAX_S, px=1300),
            act("rep", 1.8, 3.2, 0.0, life(RG.idle(t, ua_f=110, la_f=40, face="grin", eyes="happy"), t, 5), face_to=(0, 3.2, 0),
                size=TINY * 1.7, px=800, props={"b": prop_mic()})]
    cam = cam_keys(t, [(0, (2.4, 3.65, 3.6), (0.1, 3.55, -0.4), 30), (d, (1.8, 3.6, 2.6), (0.0, 3.55, -0.4), 22)], shake=0.0)
    return dict(set="studio", light=LIGHTS["toy_studio"], actors=acts, cam=cam, focus=3.0)


def sh_pop(t, d, g):
    tl = word(9, "\"i") - s0(9)
    tp_ = word(9, "pop.") - s0(9)
    u = clamp((t - tp_) / 0.25)
    size = MAX_S + (MAX_S2 - MAX_S) * ease_out(u)
    mp = max_pose(t, [(0, lambda uu: RG.idle(uu, face="grin", eyes="happy")),
                      (tp_, lambda uu: RG.gasp(uu, face="o"))])
    if 0 < t - tp_ < 0.5:
        mp["squash"] = mp.get("squash", 1.0) * (1 - 0.14 * math.sin(math.pi * (t - tp_) / 0.5))
    acts = [act("max", -0.2, 0.0, -0.4, mp, face_to=(4, 0, 0), size=size, px=1100, speaks=(g - t + tl, g - t + tl + 0.9)),
            act("rep", 1.8, 3.2, 0.0, seq(t, [(0, lambda uu: RG.idle(uu, ua_f=110, la_f=40, face="grin", eyes="happy")),
                                               (tp_ + 0.15, lambda uu: RG.gasp(uu))], seed=5),
                face_to=(0, 3.2, 0), size=TINY * 1.7, px=800, props={"b": prop_mic()})]
    ex = dust(t, (-0.2, 0.15, 0.4), n=10, spread=(1.2, 0.1, 0.6), seed=3) if t > tp_ else []
    cam = cam_keys(t, [(0, (2.4, 3.2, 8.5), (0.3, 3.0, 0.0), 40), (d, (2.6, 3.0, 9.5), (0.3, 2.8, 0.0), 42)])
    return dict(set="studio", light=LIGHTS["toy_studio"], actors=acts, extra=ex, cam=punch(cam, t, tp_, amt=6))


def sh_button(t, d, g):
    mx, my, mz = MATCH
    tc = word(10, "\"welcome") - s0(10)
    pp = seq(t, [(0, lambda u: RG.idle(u, ua_b=150, la_b=60, face="smirk", eyes="smug")),
                 (tc, lambda u: RG.idle(u, ua_b=150, la_b=60, ua_f=150 + 15 * math.sin(u * 9), la_f=10, face="grin", eyes="happy"))])
    acts = [tiny("pres", mx, mz, pp, (mx - 3, 0, mz + 4), y=0.18, props={"b": prop_phone()}, speaks=(g - t + tc, g - t + d))]
    mp = life(RG.idle(t, ua_f=150, la_f=60, face="flat", sweat=1), t, 2)
    acts.append(act("max", 3.0, 0.0, -8.0, mp, face_to=(0, 0, 4), size=MAX_S2, px=800, props={"f": prop_phone()}))
    cam = cam_keys(t, [(0, (mx - 0.9, 0.38, mz + 2.4), (mx + 0.55, 1.0, mz - 2.0), 46), (d, (mx - 0.7, 0.42, mz + 2.1), (mx + 0.6, 1.1, mz - 2.2), 44)])
    return dict(set="town", light=LIGHTS["toy"], actors=acts, cam=cam)


# ------------------------------------------------------------------ shot list
def build_shots():
    from engine3d.director import timeline
    end = timeline()["end"] + 1.0
    spec = [
        (0.0, sh_hook, "city", "cut", [(word(0, "max") - 0.1, "cheer_c")]),
        (s0(1) - 0.05, sh_tiny, "city", "whip", [(0.3, "tiptoe"), (1.1, "tiptoe")]),
        (s0(2) - 0.05, sh_ladder, "city", "cut", [(0.4, "tiptoe"), ((s1(2) - s0(2)) * 0.72 + 0.1, "boing")]),
        (s0(3) - 0.05, sh_shoebox, "city", "whip", [(0.6, "chalk"), (1.3, "chalk")]),
        (s0(4) - 0.05, sh_car, "city", "cut", [(0.4, "coins")]),
        (s0(5) - 0.05, sh_matchbox, "city", "whip", [(0.5, "cheer_c")]),
        (s0(6) - 0.05, sh_famous, "city", "cut", [(0.2, "cheer_c"), (0.9, "shine")]),
        (s0(7) - 0.05, sh_reporter, "explain", "whip", []),
        (s0(8) - 0.05, sh_stare, "explain", "cut", [(0.5, "tiptoe")]),
        (s0(9) - 0.05, sh_pop, "explain", "cut", [(word(9, "pop.") - s0(9), "pop"), (word(9, "pop.") - s0(9) + 0.25, "gasp_c")]),
        (s0(10) - 0.05, sh_button, "city", "whip", [(0.4, "boing")]),
    ]
    shots = []
    for i, (t0, fn, amb, trans, fx) in enumerate(spec):
        t1 = spec[i + 1][0] if i + 1 < len(spec) else end
        shots.append(dict(i=i, t0=max(0.0, t0), t1=t1, fn=fn, amb=amb, trans=trans, sfx=fx))
    return shots, end
