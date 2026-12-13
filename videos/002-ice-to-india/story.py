"""Video 002: frozen pond ice shipped from Boston to India (story spec for engine3d.director).

  python -m engine3d.director videos/002-ice-to-india            # full render
  python -m engine3d.director videos/002-ice-to-india --sheet                                        # one still per shot
  python -m engine3d.director videos/002-ice-to-india --stills 3,12                                  # stills at seconds
"""
import math, os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine3d.gl3d import Mesh, M, T, S, RX, RY, RZ, prim_box, prim_sphere
from engine3d import props3d as P
from engine3d import rig as RG
from engine3d import library as L
from engine3d.director import (act, cam_keys, orbit, punch, jolt, seq, life, hop, walker, flock, smoke, dust, beam_xf,
                               s0, s1, word, ease, ease_out, clamp, SZ, FONT)
from script_data import SENTENCES
from engine3d import director as _D

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = HERE
TMP = "/tmp/v002"
VOICE = dict(voice="am_michael", speed=1.33, gap=0.08)

# ------------------------------------------------------------------ cast: story names -> library archetypes
LOOKS = dict(hero="merchant", capt="captain", cook="cook", mate="sailor_red", s1="sailor_blue", s2="sailor_brown", s3="sailor_gold",
             dock1="worker", dock2="worker2", loc1="local_white", loc2="local_gold", loc3="traveler", loc4="local_teal",
             loc5="woman_red", loc6="woman_blue", kid="kid2")
LIGHTS = L.LIGHTS

# background people on the quays (cached cycles, culled near the camera and in front of the subject)
CROWDS = {
    "boston": lambda g: _D.crowd_lane(g, ["dock1", "s2", "loc3", "dock2"], -10.8, -34, -12, 4, seed=1, y=1.1)
    + _D.crowd_lane(g, ["s1", "loc5", "dock1"], -7.9, 12, 34, 3, seed=2, y=1.1),
    "calcutta": lambda g: _D.crowd_lane(g, ["loc1", "loc4", "loc2", "loc6"], -10.6, -34, -12, 4, seed=3, y=1.1)
    + _D.crowd_lane(g, ["loc3", "loc5", "loc4"], -8.0, 12, 34, 3, seed=4, y=1.1),
}
SUN_FOLLOW = ("boston", "calcutta")


# ------------------------------------------------------------------ sets (library sets + one story-specific cutaway)
def build_explain(m):
    L.studio(m)
    P.ice_block(m, None, (0, 1.6, -2.0), s=(3.0, 3.0, 3.0))
    sd = (214, 170, 110)
    m.box((0, 1.8, -4.25), (6.2, 3.6, 1.5), sd, "sawdust")
    m.box((-2.35, 1.8, -1.25), (1.5, 3.6, 4.5), sd, "sawdust")
    m.box((0, 3.85, -2.0), (6.2, 0.5, 6.0), sd, "sawdust")
    m.box((2.35, 0.8, -1.25), (1.5, 1.6, 4.5), sd, "sawdust")
    rng = np.random.default_rng(11)
    for k in range(70):   # magnified sawdust grains with air pockets, at x ~ 9
        x = 9 + rng.uniform(-2.8, 2.8); y = rng.uniform(0.3, 3.5); z = rng.uniform(-0.4, 0.9)
        c = tuple(int(v) for v in rng.uniform([200, 150, 92], [228, 182, 120]))
        m.add(prim_box(rng.uniform(0.7, 1.3), rng.uniform(0.2, 0.32), rng.uniform(0.22, 0.34)), c, "solid",
              M(T(x, y, z), RY(rng.uniform(-0.5, 0.5)), RZ(rng.uniform(-1.2, 1.2))))
    for k in range(18):
        x = 9 + rng.uniform(-2.6, 2.6); y = rng.uniform(0.4, 3.3); z = rng.uniform(0.5, 1.1)
        m.add(prim_sphere(rng.uniform(0.09, 0.17), 12, 8), (215, 240, 255), "emissive", T(x, y, z))
    m.box((9, 0.15, 0.2), (6.4, 0.3, 2.0), (120, 90, 60), "wood")
    return [m]


SET_BUILDERS = dict(boston=L.harbor_cold, hold=L.ship_hold, sea=L.open_sea, calcutta=L.harbor_hot,
                    calc_stall=lambda m: L.harbor_hot(m, stall=True), sea_furled=lambda m: L.open_sea(m, "furled"), explain=build_explain)
SHADOW = dict(boston=(-8, 1, 2, 22), hold=(0, 1, 0, 9), sea=(0, 2, -1, 16), calcutta=(-8, 1, 2, 22), calc_stall=(-8, 1, 5, 14),
              sea_furled=(0, 2, -1, 14), explain=(4.5, 1, -1, 12))

# chimney tops on the Boston warehouses (matches library.harbor_cold)
CHIMNEYS = [(-19.5, 1.1 + 6 + (i * 7 % 3) * 1.6 + 0.6 + 1.6, z + 2.0) for i, z in enumerate(range(-30, 31, 9))]


# ------------------------------------------------------------------ number sprites (numbers only, on props)
def _font(sz):
    return ImageFont.truetype(FONT, sz)


def signs(key):
    if key == "crate180":
        im = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((256, 256), "180", font=_font(230), fill=(40, 28, 22, 255), anchor="mm")
        return im
    show7, show13 = key in ("board7", "board13"), key == "board13"
    im = Image.new("RGBA", (768, 512), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([8, 8, 760, 504], 18, fill=(38, 64, 52, 255), outline=(120, 84, 50, 255), width=22)
    d.line([(384, 60), (384, 450)], fill=(220, 230, 220, 200), width=6)
    d.ellipse([140, 70, 240, 120], outline=(235, 235, 230, 255), width=6)
    d.rectangle([150, 95, 230, 150], outline=(235, 235, 230, 255), width=6)
    d.line([(560, 70), (560, 150)], fill=(235, 235, 230, 255), width=7)
    d.arc([520, 100, 600, 160], 0, 180, fill=(235, 235, 230, 255), width=7)
    d.line([(540, 82), (580, 82)], fill=(235, 235, 230, 255), width=7)
    if show7:
        d.text((192, 320), "7", font=_font(220), fill=(245, 245, 240, 255), anchor="mm")
    if show13:
        d.text((576, 320), "13", font=_font(200), fill=(245, 245, 240, 255), anchor="mm")
    return im


# ------------------------------------------------------------------ helpers
def wact(who, t, keys, still=None, props=None, seed=0.0, **kw):
    """walking actor: follows path keys, faces where it is heading."""
    pos, pose, dx = walker(t, keys, still, seed=seed)
    nxt = keys[-1][1]
    for tk, pk in keys:
        if tk > t:
            nxt = pk; break
    rest = kw.pop("face_to", None)
    if np.allclose(nxt, pos, atol=0.02) and rest is not None:
        face = rest
    else:
        face = (pos[0] + (nxt[0] - pos[0]) * 5 + 0.001, pos[1], pos[2] + (nxt[2] - pos[2]) * 5 + 0.001)
    return act(who, pos[0], pos[1], pos[2], pose, face_to=face, props=props, **kw)


def carrier_loop(who, t, k, x, z0, z1, period=5.5, y=1.1):
    """dock worker carrying an ice block back and forth along the quay."""
    ph = (t / period + k * 0.37) % 1.0
    z = z0 + (z1 - z0) * (ph * 2 if ph < 0.5 else 2 - ph * 2)
    going = ph < 0.5
    p = life(RG.carry(t + k, seed=k), t, k)
    return act(who, x, y, z, p, face_to=(x, y, z + (5 if (z1 > z0) == going else -5)),
               props={"both": RG.prop_block()} if going else None)


def chim_smoke(t, n=4):
    ex = []
    for k, c in enumerate(CHIMNEYS[:n]):
        ex += smoke(t, c, n=5, rise=3.5, period=3.6, size=0.7, seed=k * 1.3)
    return ex


# ------------------------------------------------------------------ shots: fn(t, d, g) -> spec
def sh_hook_wide(t, d, g):
    acts = [carrier_loop(w, t, k, -7.4 - 0.6 * (k % 2), -5.5, 5.0) for k, w in enumerate(("dock1", "dock2", "s3"))]
    acts.append(act("hero", -9.4, 1.1, 1.0, seq(t, [(0, lambda u: RG.idle(u, face="smirk")), (0.5, lambda u: RG.point(u, up=30, face="smirk"))]),
                    face_to=(0, 3, 0)))
    acts.append(act("capt", -6.2, 1.1, 2.6, life(RG.arms_crossed(t, face="smirk", eyes="smug"), t, 2), face_to=(-8.4, 1, 1.4)))
    acts.append(wact("loc5", t, [(0, (-12.0, 1.1, -6.0)), (d, (-11.8, 1.1, 4.0))], seed=4))
    return dict(set="boston", light=LIGHTS["day"], actors=acts, extra=flock(t, (-4, 0, 2)) + chim_smoke(t),
                cam=cam_keys(t, [(0, (-2.0, 10.0, 22.0), (-8.5, 1.8, -4.0), 46), (d, (-3.6, 4.2, 9.0), (-8.0, 2.2, -2.5), 42)], curve=ease_out))


def sh_hook_180(t, d, g):
    dock = wact("dock1", t, [(0, (-8.4, 1.1, -7.2)), (d, (-8.0, 1.1, -4.6))], still=lambda u: RG.carry(u, walking=False),
                props={"both": RG.prop_block()}, face_to=(-8, 1, 0))
    dock["pose"].update(ua_f=55, la_f=30, ua_b=50, la_b=30)
    acts = [act("hero", -5.75, 1.1, -3.0, seq(t, [(0, lambda u: RG.idle(u, ua_f=40, la_f=120, face="smirk", eyes="smug", head=-6)),
                                                  (d * 0.45, lambda u: RG.point(u, up=-10, face="grin"))]), face_to=(-8, 1, -5)), dock]
    cam = cam_keys(t, [(0, (-6.3, 2.1, 0.6), (-6.9, 1.7, -4.0), 48), (d, (-6.4, 2.0, -0.4), (-6.9, 1.7, -4.0), 44)])
    return dict(set="boston", light=LIGHTS["day"], actors=acts, signs=[("crate180", (-6.9, 1.22, -3.48), (0.9, 0.9), (1, 0, 0))],
                cam=punch(cam, t, 0.0, amt=8))


def sh_hook_ship(t, d, g):
    acts = [carrier_loop(w, t, k, -6.6 - 0.5 * (k % 2), -12.0, -6.0, period=4.5) for k, w in enumerate(("dock1", "dock2", "s3", "s1"))]
    acts.append(act("hero", -7.2, 1.1, -3.4, life(RG.idle(t, ua_f=40, la_f=120, face="smirk", eyes="smug"), t, 3), face_to=(0, 2, 0)))
    return dict(set="boston", light=LIGHTS["day"], actors=acts, extra=flock(t, (0, 0, 0), n=3, r=9, h=12) + chim_smoke(t),
                cam=cam_keys(t, [(0, (5.0, 10.5, 21.0), (-5.0, 2.0, -5.0), 44), (d, (2.0, 7.0, 15.0), (-6.0, 2.2, -6.0), 40)], curve=ease_out))


def sh_bets(t, d, g):
    tb = word(1, "he") - s0(1)
    acts = []
    for k, who in enumerate(("mate", "s1", "s2")):
        z = 5.1 + k * 0.9; x = -9.9 + (k % 2) * 0.35
        tl = 0.9 + k * 0.15
        p = seq(t, [(0, lambda u, k=k: RG.idle(u, ua_f=80, la_f=40, face="grin", mouth_open=1, seed=k)),
                    (tl, lambda u, k=k: RG.laugh(u + k * 0.2))], seed=k)
        acts.append(act(who, x, 1.1, z, p, face_to=(-4, 1, 6), props={"f": RG.prop_coin()} if t < tl else None))
    hp = seq(t, [(0, lambda u: RG.idle(u, face="smile")), (tb, lambda u: RG.idle(u, ua_f=70, la_f=20, face="smirk", eyes="smug"))])
    acts.append(act("hero", -7.4, 1.1, 7.2, hp, face_to=(-9.5, 1, 5)))
    ex = [("hat", T(-8.5, 2.18, 6.15))]
    for k in range(3):
        tt = t - (0.35 + k * 0.25)
        if 0 < tt < 0.55:
            u = tt / 0.55
            p0 = np.array([-9.7, 2.5, 5.1 + k * 0.9]); p1 = np.array([-8.5, 2.3, 6.15])
            pos = p0 + (p1 - p0) * u + np.array([0, 1.2 * math.sin(math.pi * u), 0])
            ex.append(("coin", M(T(*pos), RX(tt * 14), S(1.8))))
    if t > tb:
        u = clamp((t - tb) / 0.25)
        sq = 1.0 + 0.3 * math.sin(clamp((t - tb - 0.25) / 0.3) * math.pi)
        ex.append(("bag", M(T(-8.3, 2.35 + 1.2 * (1 - u) ** 2, 6.4), S(0.6 * sq, 0.6 / sq, 0.6 * sq))))
    cam = cam_keys(t, [(0, (-2.6, 2.9, 6.4), (-8.9, 2.0, 6.0), 48), (tb, (-3.0, 2.8, 6.5), (-8.9, 2.0, 6.1), 46),
                       (tb + 0.4, (-4.0, 2.6, 6.9), (-8.6, 2.2, 6.4), 42), (d, (-4.2, 2.6, 6.9), (-8.6, 2.2, 6.4), 40)])
    return dict(set="boston", light=LIGHTS["day"], actors=acts, extra=ex + chim_smoke(t, 2), cam=jolt(cam, t, tb + 0.25, 0.05))


def sh_captain(t, d, g):
    tq = d * 0.78
    p = seq(t, [(0, lambda u: RG.idle(u, ua_f=100 + 12 * math.sin(u * 4), la_f=20, hand_f="point", face="grin", brows=0.3)),
                (tq, lambda u: RG.laugh(u))])
    acts = [act("capt", -8.1, 1.1, 10.4, p, face_to=(-4, 1, 12), px=900, speaks=(g - t, g - t + tq)),
            act("s1", -10.2, 1.1, 8.4, seq(t, [(0, lambda u: RG.idle(u, face="grin")), (0.5, lambda u: RG.laugh(u + 0.3))], seed=1), face_to=(-4, 1, 12)),
            act("s2", -10.6, 1.1, 12.0, seq(t, [(0, lambda u: RG.idle(u, face="grin")), (0.8, lambda u: RG.laugh(u + 0.6))], seed=2), face_to=(-4, 1, 12))]
    cam = cam_keys(t, [(0, (-4.8, 2.0, 12.0), (-8.1, 2.45, 10.4), 34, 0.0), (d, (-5.6, 1.9, 11.4), (-8.1, 2.5, 10.4), 27, 0.05)])
    return dict(set="boston", light=LIGHTS["day"], actors=acts, cam=punch(cam, t, tq, amt=5))


def sh_sawdust(t, d, g):
    sc = 0.4 + 0.6 * ease(t / d)
    scoop = 0.5 + 0.5 * math.sin(t * 2 * math.pi * 1.1)
    p = life(RG.pose(lean=6 + 10 * scoop, crouch=0.02 * scoop, ua_f=40 + 60 * scoop, la_f=10 + 20 * (1 - scoop), ua_b=-10, la_b=30,
                     face="smile", eyes="happy" if t > d * 0.5 else "dot", head=-4 + 6 * scoop), t, 1)
    acts = [act("hero", 0.95, 0.0, 1.9, p, face_to=(0, 0, 1.2), props={"f": RG.prop_scoop()}),
            act("dock1", -1.4, 0.0, -1.2, life(RG.carry(t, walking=False), t, 3), face_to=(0, 0, 1), props={"both": RG.prop_block()})]
    ex = [("mound", M(T(0.0, 0.0, 1.2), S(1.5 * sc, 1.9 * sc, 1.5 * sc)))]
    rng = np.random.default_rng(int(g * 30) // 3)
    for k in range(10):
        tt = (t * 1.3 + k * 0.1) % 1.0
        x = 0.35 + rng.uniform(-0.25, 0.25) - tt * 0.3
        ex.append(("bit", M(T(x, 1.5 - 1.6 * tt * tt, 1.3 + rng.uniform(-0.3, 0.3)), RY(k), S(0.05, 0.02, 0.04))))
    ex += dust(t, (0.3, 1.8, 1.0), n=14, spread=(1.4, 1.2, 1.4), seed=2)
    return dict(set="hold", light=LIGHTS["hold_day"], actors=acts, extra=ex,
                cam=cam_keys(t, [(0, (0.6, 2.1, 5.7), (0.45, 1.0, 1.4), 46), (d, (0.5, 1.6, 4.5), (0.55, 1.05, 1.45), 44)]))


def sh_equator(t, d, g):
    zl = 26 - 34 * (t / d)
    ex = [("dash", M(T(k * 1.6, 0.35 + 0.1 * math.sin(k + g), zl), S(1.4, 0.12, 0.35))) for k in range(-16, 17) if k % 2 == 0]
    for k in range(2):   # dolphins leaping beside the ship
        u = ((t + k * 0.6) / 1.4) % 1.0
        x = 7.5 + k * 1.6; z = 10 - 14 * ((t + k * 0.6) / d)
        ex.append(("dolphin", M(T(x, -0.4 + 2.2 * 4 * u * (1 - u), z), RX(-1.4 + 2.8 * u), S(0.9))))
    return dict(set="sea", light=LIGHTS["sea"], actors=[], extra=ex,
                cam=cam_keys(t, [(0, (16, 3.2, 26), (0, 6, 2), 46, -0.03), (d, (13, 2.6, 15), (0, 6.5, 0), 48, 0.03)], shake=0.08))


def sh_egg(t, d, g):
    ex = [("egg", M(T(1.3, 2.21, -3.0), S(1.4)))]
    for k in range(5):
        ph = (t * 0.7 + k * 0.2) % 1.0
        ex.append(("puff", M(T(1.3 + 0.15 * math.sin(k * 2 + ph * 3), 2.3 + ph * 0.9, -3.0 + 0.1 * k), S(0.02 + 0.07 * ph))))
    acts = [act("s1", -0.4, 2.2, -5.6, life(RG.idle(t, ua_f=110 + 25 * math.sin(t * 11), la_f=60, face="o", sweat=1, brows=0.6), t, 1), face_to=(3, 2, 0)),
            act("s3", 1.9, 2.2, -6.6, seq(t, [(0, lambda u: RG.idle(u, face="frown", sweat=1)), (0.4, lambda u: RG.shrug(u, face="frown", sweat=1))]),
                face_to=(-3, 2, 0)),
            act("cook", 2.6, 2.2, -4.2, life(RG.point(t, up=-35, face="grin", sweat=1), t, 3), face_to=(1.3, 2.2, -3.0))]
    return dict(set="sea", light=LIGHTS["sea"], actors=acts, extra=ex,
                cam=cam_keys(t, [(0, (2.3, 2.75, -1.3), (1.3, 2.3, -3.0), 38), (d, (2.0, 3.1, -0.9), (1.0, 2.9, -3.4), 44)]),
                focus=2.3)


def sh_board(t, d, g):
    t7 = word(5, "7") - s0(5); t13 = word(5, "13,") - s0(5); tn = word(5, "nobody") - s0(5)
    cook = seq(t, [(0, lambda u: RG.idle(u, face="smile")), (t7 - 0.2, lambda u: RG.point(u, up=10, face="grin")),
                   (tn, lambda u: RG.shrug(u, face="smirk"))])
    mate = seq(t, [(0, lambda u: RG.idle(u + 1, face="smile")), (t13 - 0.2, lambda u: RG.point(u + 1, up=10, face="grin")),
                   (tn, lambda u: RG.laugh(u))], seed=2)
    acts = [act("cook", -2.55, 2.2, -5.2, cook, face_to=(-1.6, 2.2, -5.6)), act("mate", -0.65, 2.2, -5.2, mate, face_to=(-1.6, 2.2, -5.6))]
    board = "board0" if t < t7 else ("board7" if t < t13 else "board13")
    cam = cam_keys(t, [(0, (-1.6, 3.6, 1.2), (-1.6, 3.0, -5.4), 50), (d, (-1.6, 3.4, 0.0), (-1.6, 3.0, -5.4), 46)])
    cam = punch(punch(cam, t, t7, 4), t, t13, 4)
    return dict(set="sea", light=LIGHTS["sea"], actors=acts, extra=[("easel", T(-1.6, 2.2, -5.75))],
                signs=[(board, (-1.6, 3.35, -5.68), (1.55, 1.04), (1, 0, 0))], cam=cam)


def sh_fishing(t, d, g):
    hx, hy, hz = 0.0, 2.56, 0.2
    bob = 0.03 * math.sin(t * 3.0)
    tug = 0.06 * math.sin(t * 1.7) ** 8
    butt = np.array([0.95, 3.1, 1.1]); tip = np.array([0.2, 4.1 - tug, 0.4])
    flt = np.array([hx + 0.05, hy - 0.05 + bob, hz + 0.05])
    ex = [("rod", beam_xf(butt, tip, 0.05)), ("line", beam_xf(tip, flt, 0.012)), ("float", T(*flt))]
    p = life(RG.idle(t, ua_f=60, la_f=40, ua_b=55, la_b=45, face="flat", eyes="smug", head=-4), t, 1)
    if t > d * 0.6:
        p.update(blink=1.0 if (t % 1.2) < 0.15 else 0.0)
    acts = [act("mate", 1.4, 2.2, 1.35, p, face_to=(0, 2, 0)),
            act("s2", -2.0, 2.2, 2.6, life(RG.arms_crossed(t, face="smirk"), t, 4), face_to=(0, 2, 0))]
    return dict(set="sea", light=LIGHTS["sea"], actors=acts, extra=ex,
                cam=orbit(t, d, (0.6, 2.8, 0.8), 5.2, 1.8, 95, 70, fov=42))


def sh_sneak(t, d, g):
    t_floor = d * 0.32
    if t < t_floor:
        u = t / t_floor
        y = 1.7 * (1 - u); z = -0.85 + 0.25 * u
        p = life(RG.idle(t, ua_f=150, la_f=-20, ua_b=120, la_b=10, face="o", brows=0.5, th_f=30 * math.sin(t * 8), th_b=-30 * math.sin(t * 8)), t)
    else:
        u = (t - t_floor) / (d - t_floor)
        y = 0.0; z = -0.6 + 1.6 * ease(u)
        p = life(RG.sneak(t, face="o", eyes="wide" if u > 0.35 else "dot"), t)
    pos = (0.25, y, z)
    acts = [act("cook", *pos, p, face_to=(0.25, 0, 6), props={"f": RG.prop_lantern()}, px=800)]
    lt = LIGHTS["hold_night"].copy(pl_pos=(pos[0] + 0.45, y + 1.5, z + 0.2))
    ex = dust(t, (0.3, 1.5, 0.5), n=10, spread=(1.2, 1.0, 1.2), seed=5)
    if t > t_floor + 0.3:
        for k in range(3):
            ph = ((t - t_floor) * 0.9 + k * 0.33) % 1.0
            ex.append(("puff", M(T(pos[0] + 0.2 + 0.25 * ph, 1.62 + 0.25 * ph, z + 0.25 + 0.4 * ph), S(0.08 + 0.3 * ph))))
    return dict(set="hold", light=lt, actors=acts, extra=ex,
                cam=cam_keys(t, [(0, (0.6, 1.5, 4.9), (0.2, 1.5, -0.3), 48), (d, (0.5, 1.2, 4.6), (0.3, 1.1, 0.6), 42)]))


def sh_climb(t, d, g):
    # night deck, lit by the cook's lantern so the shot never goes dark
    t_out = d * 0.45
    if t < t_out:
        y = 2.2 - 0.75 * (1 - ease(t / t_out)); x = 0.0; z = 0.25
        p = life(RG.shiver(t, eyes="wide", face="flat"), t)
    else:
        k = (t - t_out) / (d - t_out)
        x = 1.3 * ease(k); y = 2.2; z = 0.25 + 0.7 * ease(k)
        p = life(RG.sneak(t, eyes="wide", face="flat"), t)
    acts = [act("cook", x, y, z, p, face_to=(3, 2, 2), props={"f": RG.prop_lantern()})]
    lt = LIGHTS["night"].copy(pl_pos=(x + 0.45, y + 1.5, z + 0.3), pl_col=(1.7, 1.2, 0.6), pl_rad=6.5, amb=(0.34, 0.40, 0.64))
    ex = [("lid", T(-1.6, 2.2, 1.8) @ RY(0.3))]
    for k in range(2):
        ph = (t * 0.8 + k * 0.5) % 1.0
        ex.append(("puff", M(T(x + 0.3 + 0.3 * ph, y + 1.55 + 0.3 * ph, z + 0.3), S(0.06 + 0.25 * ph))))
    return dict(set="sea_furled", light=lt, actors=acts, extra=ex,
                cam=cam_keys(t, [(0, (1.5, 3.7, 5.0), (0.2, 2.9, 0.3), 42), (d, (1.7, 3.4, 4.7), (0.8, 2.9, 0.6), 38)]))


def sh_arrive(t, d, g):
    acts = []
    for k, who in enumerate(("loc1", "loc2", "loc3", "loc4", "dock2", "loc5", "loc6")):
        z = -5 + k * 1.8; x = -8.2 - (k % 2) * 1.4
        if k % 2 == 0:
            p = seq(t, [(0, lambda u, k=k: RG.idle(u + k, face="o")), (0.4 + 0.15 * k, lambda u, k=k: RG.cheer(u + k * 0.3))], seed=k)
        else:
            p = life(RG.idle(t + k, face="o", ua_f=150, la_f=0), t, k)
        acts.append(act(who, x, 1.1, z, p, face_to=(0, 2, 0)))
    acts.append(wact("kid", t, [(0, (-10.5, 1.1, 8.0)), (d, (-8.0, 1.1, 5.4))], still=lambda u: RG.cheer(u), seed=9))
    return dict(set="calcutta", light=LIGHTS["hot"], actors=acts, extra=flock(t, (-4, 0, 4), n=3),
                cam=cam_keys(t, [(0, (16, 15, 30), (-8, 4, -2), 46), (d, (-3.6, 4.4, 11.0), (-8.8, 2.4, 0.5), 44)], curve=ease_out))


def sh_pry(t, d, g):
    hx, hy, hz = 0.0, 2.56, 0.2
    t_pop = d * 0.8
    dy, sq = hop(t, t_pop + 0.05, dur=0.4, height=0.18)
    acts = [act("hero", 1.35, 2.2 + dy, 1.05, seq(t, [(0, lambda u: RG.pry(u)), (t_pop, lambda u: RG.cheer(u))]), face_to=(0, 2, 0.2),
                props={"f": RG.prop_crowbar()} if t < t_pop else None, sy=sq, sx=1 / sq),
            act("capt", -1.45, 2.2, -0.7, seq(t, [(0, lambda u: RG.idle(u, face="o", lean=12, brows=0.5)), (t_pop, lambda u: RG.gasp(u))]),
                face_to=(0, 2, 0.2)),
            act("cook", -1.55, 2.2, 0.55, seq(t, [(0, lambda u: RG.idle(u + 1, face="o", lean=12, eyes="wide")), (t_pop + 0.1, lambda u: RG.gasp(u))]),
                face_to=(0, 2, 0.2)),
            act("mate", -1.25, 2.2, 1.55, seq(t, [(0, lambda u: RG.idle(u + 2, face="flat", lean=10, sweat=1)), (t_pop + 0.15, lambda u: RG.gasp(u))]),
                face_to=(0, 2, 0.2))]
    if t < t_pop:
        lid = M(T(hx, hy + 0.02 * abs(math.sin(t * 9)) * (t / t_pop), hz), RZ(0.03 * math.sin(t * 8.8) * (t / t_pop)))
    else:
        k = ease_out((t - t_pop) / 0.35)
        lid = M(T(hx - 1.05, hy + 0.6 * k, hz), RZ(1.8 * k), T(1.05, 0, 0))
    cam = cam_keys(t, [(0, (5.6, 3.8, 0.4), (0.0, 2.8, 0.3), 46), (d, (4.4, 3.5, 0.4), (0.0, 2.8, 0.3), 42)], shake=0.04)
    return dict(set="calcutta", light=LIGHTS["hot_deck"], actors=acts, extra=[("lid", lid)], cam=jolt(cam, t, t_pop, 0.12))


def sh_reveal_up(t, d, g):
    acts = []
    hc = np.array([0.0, 0.2])
    for k, (who, ang) in enumerate((("capt", 0.0), ("cook", 1.57), ("mate", 3.14), ("hero", 4.71))):
        out = np.array([math.cos(ang), math.sin(ang)])
        reach = 1.05 if abs(out[0]) > 0.5 else 1.15
        head = hc + out * reach * (1 - 0.12 * ease(min(1, t / 0.4)))
        feet = head + out * 0.47 * SZ
        p = life(RG.gasp(t + 0.05 * k, eyes="wide"), t, k)
        acts.append(act(who, feet[0], 3.45, feet[1], p, cast=False, facing=1, right=(out[1], 0.0, -out[0]), up=(-out[0], 0.0, -out[1])))
    lt = LIGHTS["hold_day"].copy(pl_col=(0.9, 0.8, 0.6), pl_rad=10.0)
    return dict(set="hold", light=lt, actors=acts, flash=max(0.0, 0.6 - t * 3),
                cam=cam_keys(t, [(0, (0.1, 1.0, 2.7), (0.0, 3.5, 0.3), 62, 0.0), (d, (0.1, 1.2, 2.4), (0.0, 3.5, 0.3), 56, 0.1)], shake=0.02))


def sh_reveal_ice(t, d, g):
    ex = []
    for k in range(9):
        ph = (t * 1.4 + k * 0.137) % 1.0
        s_ = math.sin(math.pi * ph) * 0.12
        ex.append(("spark", M(T(-2.1 + (k % 3) * 0.05, 0.7 + (k // 3) * 0.8, 2.6 - (k * 1.37 % 5.0)), RY(t * 3 + k), S(s_, s_ * 2.2, s_))))
    ex += dust(t, (-1.0, 2.0, 0.5), n=16, spread=(2.0, 1.2, 2.5), seed=8)
    lt = LIGHTS["hold_day"].copy(pl_pos=(-0.6, 2.9, 0.4), pl_col=(0.95, 0.97, 1.1), pl_rad=11.0, amb=(0.55, 0.55, 0.62), sat=1.25)
    return dict(set="hold", light=lt, extra=ex, actors=[], flash=max(0.0, 0.35 - t * 2),
                cam=cam_keys(t, [(0, (0.5, 3.0, 4.6), (-2.2, 0.9, -0.5), 46), (d, (0.6, 2.7, 3.2), (-2.3, 0.9, -2.0), 42)]))


def sh_explain(t, d, g):
    ex = []
    rng = np.random.default_rng(5)
    for k in range(7):
        x0 = 9 + rng.uniform(-2.4, 2.4); y0 = rng.uniform(0.6, 3.2)
        ph = (t * 0.25 + k / 7) % 1.0
        z = 6.0 - 4.8 * (ph / 0.35) if ph < 0.35 else 1.2 - 0.9 * (ph - 0.35) / 0.65
        jit = 0.1 * math.sin(t * 9 + k) if ph >= 0.35 else 0.0
        ex.append(("heat", M(T(x0 + jit, y0 + jit * 0.5, z), S(0.34))))
    acts = [act("hero", -4.4, 0.0, 0.6, seq(t, [(0, lambda u: RG.point(u, up=20, face="smile")), (d * 0.5, lambda u: RG.shrug(u, face="smirk"))]),
                face_to=(0, 0, -2))]
    return dict(set="explain", light=LIGHTS["studio"], actors=acts, extra=ex,
                cam=cam_keys(t, [(0, (-4.5, 5.0, 9.5), (-1.0, 1.8, -1.0), 40), (d * 0.35, (-3.0, 4.2, 8.2), (0.4, 1.8, -1.6), 40),
                                 (d * 0.75, (7.4, 2.4, 7.2), (9.0, 1.9, 0.4), 44), (d, (8.0, 2.2, 6.2), (9.0, 1.9, 0.5), 42)]))


def sh_crawl(t, d, g):
    ex = []
    for k in range(6):
        x = 9 - 2.6 + 0.35 * t + 0.45 * k - 1.0 * (k % 2)
        ex.append(("heat", M(T(x, 0.8 + (k % 3) * 0.9 + 0.06 * math.sin(t * 7 + k), 0.95), S(0.32))))
    ex.append(("wavestrip", T(9, 4.3, 0.4)))
    sx = 9 - 3.2 + 6.4 * (t / d)
    ex.append(("shipmini", M(T(sx, 4.38, 0.4), RY(math.pi / 2), RZ(0.05 * math.sin(t * 3)), S(0.09))))
    return dict(set="explain", light=LIGHTS["studio"], actors=[], extra=ex,
                cam=cam_keys(t, [(0, (8.0, 2.8, 8.4), (8.6, 2.6, 0.4), 44), (d, (10.0, 2.8, 8.4), (9.4, 2.6, 0.4), 44)]))


def sh_button(t, d, g):
    tg = d * 0.35
    acts = []
    hero = seq(t, [(0, lambda u: RG.idle(u, ua_f=80, la_f=10, face="smile", eyes="happy")), (tg + 0.6, lambda u: RG.idle(u, face="smile", eyes="happy"))])
    acts.append(act("hero", -9.7, 1.1, 4.4, hero, face_to=(-6, 1, 4.4), props={"f": RG.prop_glass()} if t < tg else None))
    cp = seq(t, [(0, lambda u: RG.idle(u, ua_f=60, la_f=20, face="smile")),
                 (tg + 0.4, lambda u: RG.idle(u, ua_f=120, la_f=120, face="grin", eyes="happy", head=-10, blush=1))], xf=0.4)
    acts.append(act("capt", -7.9, 1.1, 4.3, cp, face_to=(-10, 1, 4.3), props={"f": RG.prop_coin() if t < tg else RG.prop_glass()}))
    for k, who in enumerate(("cook", "mate", "s1", "s2", "s3")):
        zq = 5.6 + k * 1.1
        acts.append(wact(who, t, [(0, (-7.5 + 0.2 * (k % 2), 1.1, zq + 1.4)), (0.8 + 0.2 * k, (-7.5 + 0.2 * (k % 2), 1.1, zq))],
                         still=lambda u, k=k: RG.idle(u + k, ua_f=55, la_f=25, face="smile"), props={"f": RG.prop_coin()}, seed=k,
                         face_to=(-10, 1, 4.3)))
    acts.append(wact("loc5", t, [(0, (-12.0, 1.1, -2.0)), (d, (-12.2, 1.1, 8.0))], seed=6))
    return dict(set="calc_stall", light=LIGHTS["sunset"], actors=acts, extra=flock(t, (-6, 0, 4), n=2, h=11),
                cam=cam_keys(t, [(0, (-4.6, 2.4, 2.2), (-8.7, 2.3, 4.5), 40), (d * 0.55, (-4.4, 2.6, 2.0), (-8.5, 2.4, 4.8), 42),
                                 (d, (-1.0, 6.0, -3.5), (-8.0, 2.2, 7.0), 46)]))


# ------------------------------------------------------------------ shot list
def build_shots():
    from engine3d.director import timeline
    end = timeline()["end"] + 1.0
    spec = [
        (0.0, sh_hook_wide, "harbor", "cut", []),
        (word(0, "180") - 0.08, sh_hook_180, "harbor", "whip", [(0.05, "thud")]),
        (word(0, "onto") - 0.05, sh_hook_ship, "harbor", "cut", []),
        (s0(1) - 0.05, sh_bets, "harbor", "cut", [(0.3, "coins"), (0.9, "laugh"), (word(1, "he") - s0(1) + 0.2, "bag")]),
        (s0(2) - 0.05, sh_captain, "harbor", "whip", [(0.1, "laugh_c"), ((s1(2) - s0(2)) * 0.8, "laugh")]),
        (s0(3) - 0.05, sh_sawdust, "hold", "cut", [(0.3, "scoop"), (1.2, "scoop"), (2.1, "scoop"), (3.0, "scoop")]),
        (s0(4) - 0.05, sh_equator, "sea", "whip", [(0.1, "zip"), (0.6, "plop")]),
        (word(4, "deck") - 0.1, sh_egg, "sea", "cut", [(0.05, "sizzle")]),
        (s0(5) - 0.05, sh_board, "sea", "cut", [(word(5, "7") - s0(5), "chalk"), (word(5, "13,") - s0(5), "chalk"),
                                                (word(5, "nobody") - s0(5) + 0.2, "laugh")]),
        (s0(6) - 0.05, sh_fishing, "sea", "whip", [(1.4, "plop")]),
        (s0(7) - 0.05, sh_sneak, "hold", "cut", [(1.4, "tiptoe"), (2.4, "puff")]),
        (s0(8) - 0.05, sh_climb, "night", "cut", [(0.2, "tiptoe")]),
        (s0(9) - 0.05, sh_arrive, "city", "whip", [(0.6, "cheer_c")]),
        (s0(10) - 0.05, sh_pry, "city", "cut", [(0.0, "pry"), (0.8 * (s0(11) - s0(10)), "pop")]),
        (s0(11) - 0.05, sh_reveal_up, "hold", "flash", [(0.0, "shine"), (0.15, "gasp_c")]),
        (word(11, "still") - 0.1, sh_reveal_ice, "hold", "cut", [(0.1, "shine")]),
        (s0(12) - 0.1, sh_explain, "explain", "dissolve", [(1.2, "heat"), (2.4, "boing")]),
        (s0(13) - 0.05, sh_crawl, "explain", "cut", [(0.4, "heat"), (1.6, "heat")]),
        (s0(14) - 0.05, sh_button, "city", "whip", [(0.4, "coins"), (0.35 * (end - s0(14)) + 0.1, "pour"), (0.35 * (end - s0(14)) + 1.0, "slurp")]),
    ]
    shots = []
    for i, (t0, fn, amb, trans, fx) in enumerate(spec):
        t1 = spec[i + 1][0] if i + 1 < len(spec) else end
        shots.append(dict(i=i, t0=max(0.0, t0), t1=t1, fn=fn, amb=amb, trans=trans, sfx=fx))
    return shots, end
