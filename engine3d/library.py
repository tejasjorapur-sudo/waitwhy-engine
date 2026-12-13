"""Reusable cast archetypes, light presets and small 3D 'unit' meshes for stories."""
import math

from .gl3d import Light, Mesh, prim_box, prim_cyl, prim_sphere, prim_grid, T, S, M
from . import props3d as P
from .rig import Look

# ------------------------------------------------------------------ cast archetypes (all original designs)
# A story's CAST maps its own names to one of these keys or to a Look(...) of its own.
CAST = dict(
    merchant=Look(skin=0, top=(46, 122, 84), coat=True, hat="top", hat_col=(38, 32, 40), legs=(72, 64, 60), hair=(96, 62, 36), scarf=(238, 226, 196)),
    captain=Look(skin=1, top=(38, 58, 122), coat=True, hat="captain", hat_col=(38, 54, 112), beard=(242, 242, 242), hair=(232, 232, 232),
                 buttons=(242, 200, 80), width=1.18),
    cook=Look(skin=2, top=(236, 234, 228), apron=True, hat="toque", width=1.35, legs=(84, 84, 96), hair=(40, 30, 25)),
    sailor_red=Look(skin=3, top=(244, 244, 244), stripes=(206, 52, 52), hat="beanie", hat_col=(204, 62, 52), legs=(52, 72, 124), hair=(30, 25, 20)),
    sailor_blue=Look(skin=1, top=(244, 244, 244), stripes=(40, 70, 160), hat="beanie", hat_col=(70, 74, 86), legs=(96, 82, 66), hair=(150, 90, 40)),
    sailor_brown=Look(skin=4, top=(150, 104, 70), legs=(60, 66, 80), hat="beanie", hat_col=(52, 120, 80), hair=(25, 20, 18)),
    sailor_gold=Look(skin=0, top=(244, 244, 244), stripes=(230, 170, 40), legs=(52, 72, 124), hair=(200, 120, 50), width=0.95),
    worker=Look(skin=2, top=(120, 96, 70), legs=(70, 62, 60), hat="beanie", hat_col=(90, 80, 70), hair=(40, 30, 25), width=1.1),
    worker2=Look(skin=0, top=(170, 70, 60), legs=(60, 60, 70), hair=(120, 70, 40)),
    local_white=Look(skin=3, top=(246, 240, 226), legs=(246, 240, 226), hair=(25, 20, 18), scarf=(220, 120, 50)),
    local_gold=Look(skin=4, top=(240, 200, 90), legs=(246, 240, 226), hair=(25, 20, 18)),
    local_teal=Look(skin=3, top=(80, 140, 170), legs=(246, 240, 226), hair=(25, 20, 18)),
    traveler=Look(skin=0, top=(236, 232, 220), coat=True, hat="sunhat", hat_col=(236, 226, 196), legs=(220, 212, 196), hair=(150, 100, 60)),
    woman_red=Look(skin=1, top=(200, 70, 70), dress=(150, 50, 60), hair=(60, 34, 22), hair_style="long"),
    woman_blue=Look(skin=3, top=(70, 110, 190), dress=(40, 60, 120), hair=(25, 20, 18), hair_style="bun"),
    woman_green=Look(skin=0, top=(90, 160, 110), dress=(60, 110, 80), hair=(210, 160, 80), hair_style="long"),
    scientist=Look(skin=0, top=(246, 246, 246), coat=True, legs=(60, 64, 80), hair=(150, 150, 150), glasses=True, scarf=(80, 120, 180)),
    scientist_w=Look(skin=2, top=(246, 246, 246), coat=True, legs=(60, 64, 80), hair=(40, 30, 25), glasses=True, hair_style="bun", scarf=(180, 80, 90)),
    officer=Look(skin=1, top=(60, 70, 90), coat=True, hat="captain", hat_col=(50, 58, 74), buttons=(220, 200, 120), legs=(50, 56, 70), hair=(60, 40, 30)),
    kid=Look(skin=0, top=(240, 180, 60), legs=(60, 90, 160), hair=(120, 70, 40), height=0.78, width=0.9),
    kid2=Look(skin=3, top=(120, 200, 120), legs=(80, 70, 60), hair=(25, 20, 18), height=0.75, width=0.9, hair_style="bun"),
    boss=Look(skin=1, top=(40, 40, 52), coat=True, legs=(40, 40, 52), hair=(40, 34, 30), scarf=(200, 60, 60), width=1.2, buttons=(220, 220, 220)),
    farmer=Look(skin=2, top=(110, 140, 190), legs=(80, 70, 60), hat="sunhat", hat_col=(220, 190, 120), hair=(100, 70, 40), beard=(110, 80, 50)),
    runner=Look(skin=4, top=(230, 60, 60), legs=(240, 240, 240), hair=(25, 20, 18), width=0.95),
)

# ------------------------------------------------------------------ light presets
LIGHTS = dict(
    day=Light(sun_dir=(0.55, 0.72, 0.45), sun=(1.0, 0.94, 0.84), amb=(0.56, 0.64, 0.86), shade=(0.76, 0.72, 0.96),
              sky_top=(0.34, 0.60, 0.92), sky_hor=(0.84, 0.90, 0.96), fog=(0.80, 0.86, 0.94), fog_near=30, fog_far=160, clouds=0.6),
    hold_day=Light(sun_dir=(0.12, 1.0, 0.22), sun=(1.15, 1.02, 0.84), amb=(0.40, 0.33, 0.29), shade=(0.85, 0.78, 1.0),
                   sky_top=(0.3, 0.55, 0.9), sky_hor=(0.8, 0.88, 0.95), fog=(0.16, 0.12, 0.10), fog_near=9, fog_far=34, clouds=0.4,
                   pl_pos=(0, 2.6, 0.4), pl_col=(0.65, 0.5, 0.32), pl_rad=9.0, vignette=0.42, sprite_tint=0.5),
    sea=Light(sun_dir=(0.3, 0.88, 0.42), sun=(1.12, 1.0, 0.80), amb=(0.55, 0.64, 0.88), shade=(0.74, 0.70, 0.98),
              sky_top=(0.12, 0.42, 0.88), sky_hor=(0.74, 0.88, 0.96), fog=(0.74, 0.86, 0.95), fog_near=40, fog_far=220, clouds=0.5,
              sat=1.2, gain=(1.04, 1.0, 0.94)),
    hold_night=Light(sun_dir=(0.1, 1.0, 0.2), sun=(0.18, 0.22, 0.38), amb=(0.16, 0.18, 0.32), shade=(0.9, 0.9, 1.0),
                     sky_top=(0.02, 0.03, 0.1), sky_hor=(0.06, 0.08, 0.18), fog=(0.03, 0.04, 0.08), fog_near=5, fog_far=18, clouds=0.0,
                     pl_col=(1.6, 1.1, 0.55), pl_rad=7.0, vignette=0.5, sprite_tint=0.7),
    night=Light(sun_dir=(-0.25, 0.6, -0.75), sun=(0.62, 0.72, 1.0), amb=(0.30, 0.36, 0.60), shade=(0.8, 0.85, 1.0),
                sky_top=(0.03, 0.06, 0.18), sky_hor=(0.14, 0.22, 0.44), fog=(0.10, 0.15, 0.32), fog_near=30, fog_far=150, clouds=0.25,
                cloud=(0.4, 0.48, 0.7), cloud_shade=(0.16, 0.2, 0.36), stars=1.0, sprite_tint=0.45, vignette=0.45,
                lift=(0.02, 0.03, 0.06)),
    hot=Light(sun_dir=(0.55, 0.78, 0.3), sun=(1.16, 1.0, 0.76), amb=(0.62, 0.62, 0.82), shade=(0.82, 0.72, 0.92),
              sky_top=(0.30, 0.56, 0.90), sky_hor=(0.97, 0.92, 0.78), fog=(0.96, 0.90, 0.78), fog_near=24, fog_far=130, clouds=0.35,
              sat=1.18, gain=(1.06, 1.0, 0.9)),
    hot_deck=Light(sun_dir=(0.35, 0.85, 0.42), sun=(1.16, 1.0, 0.76), amb=(0.62, 0.62, 0.82), shade=(0.82, 0.72, 0.92),
                   sky_top=(0.30, 0.56, 0.90), sky_hor=(0.97, 0.92, 0.78), fog=(0.96, 0.90, 0.78), fog_near=24, fog_far=130, clouds=0.35,
                   sat=1.18, gain=(1.06, 1.0, 0.9)),
    studio=Light(sun_dir=(0.35, 0.8, 0.5), sun=(1.05, 1.0, 0.95), amb=(0.42, 0.48, 0.72), shade=(0.8, 0.85, 1.0),
                 sky_top=(0.03, 0.06, 0.18), sky_hor=(0.08, 0.14, 0.34), fog=(0.06, 0.10, 0.25), fog_near=16, fog_far=60, clouds=0.0,
                 stars=0.5, sprite_tint=0.4, vignette=0.42),
    sunset=Light(sun_dir=(0.62, 0.26, 0.74), sun=(1.25, 0.78, 0.48), amb=(0.50, 0.44, 0.72), shade=(0.78, 0.64, 0.95),
                 sky_top=(0.26, 0.30, 0.62), sky_hor=(1.0, 0.64, 0.42), fog=(0.92, 0.62, 0.52), fog_near=24, fog_far=130, clouds=0.55,
                 cloud=(1.0, 0.72, 0.52), cloud_shade=(0.62, 0.45, 0.62), sat=1.2, gain=(1.06, 0.98, 0.9)),
    golden=Light(sun_dir=(0.7, 0.42, 0.55), sun=(1.2, 0.92, 0.62), amb=(0.52, 0.52, 0.76), shade=(0.8, 0.68, 0.94),
                 sky_top=(0.32, 0.52, 0.86), sky_hor=(1.0, 0.82, 0.6), fog=(0.95, 0.82, 0.68), fog_near=28, fog_far=150, clouds=0.5,
                 cloud=(1.0, 0.9, 0.78), sat=1.15),
    overcast=Light(sun_dir=(0.3, 0.9, 0.3), sun=(0.82, 0.84, 0.88), amb=(0.66, 0.68, 0.76), shade=(0.86, 0.86, 0.92),
                   sky_top=(0.56, 0.62, 0.70), sky_hor=(0.80, 0.82, 0.86), fog=(0.78, 0.80, 0.84), fog_near=20, fog_far=110, clouds=0.9,
                   cloud=(0.9, 0.9, 0.92), cloud_shade=(0.66, 0.68, 0.74), sat=0.95),
    room_day=Light(sun_dir=(0.6, 0.65, 0.45), sun=(1.15, 1.02, 0.86), amb=(0.56, 0.54, 0.62), shade=(0.84, 0.78, 0.94),
                   sky_top=(0.4, 0.62, 0.92), sky_hor=(0.85, 0.9, 0.96), fog=(0.3, 0.26, 0.24), fog_near=14, fog_far=40, clouds=0.4,
                   pl_pos=(0, 2.6, 0), pl_col=(0.35, 0.3, 0.22), pl_rad=8.0, sprite_tint=0.35),
    room_night=Light(sun_dir=(0.3, 0.9, 0.3), sun=(0.25, 0.28, 0.4), amb=(0.22, 0.22, 0.32), shade=(0.9, 0.9, 1.0),
                     sky_top=(0.02, 0.04, 0.12), sky_hor=(0.08, 0.12, 0.26), fog=(0.06, 0.05, 0.06), fog_near=12, fog_far=40, clouds=0.0,
                     stars=1.0, pl_pos=(0, 2.3, 0), pl_col=(1.5, 1.1, 0.6), pl_rad=8.0, sprite_tint=0.6, vignette=0.45),
)
# old names used by story 002
LIGHTS.update(boston=LIGHTS["day"], calcutta=LIGHTS["hot"], calc_deck=LIGHTS["hot_deck"], explain=LIGHTS["studio"],
              deck_night=LIGHTS["night"])


# ------------------------------------------------------------------ unit meshes (small props animated per frame)
def unit_meshes():
    u = {}

    def mk(name, fn):
        m = Mesh(); fn(m); u[name] = m
    mk("coin", lambda m: m.add(prim_cyl(0.07, 0.07, 0.018, 14), (242, 196, 64), "metal"))
    mk("egg", lambda m: P.fried_egg(m))
    mk("puff", lambda m: m.add(prim_sphere(0.5, 12, 8), (236, 240, 246), "emissive"))
    mk("smoke", lambda m: m.add(prim_sphere(0.5, 10, 7), (200, 200, 210), "solid"))
    mk("bit", lambda m: m.add(prim_box(1, 1, 1), (214, 172, 112), "sawdust"))
    mk("heat", lambda m: m.add(prim_sphere(0.5, 12, 8), (255, 120, 40), "emissive"))
    mk("spark", lambda m: m.add(prim_sphere(0.5, 6, 4), (255, 255, 240), "emissive"))
    mk("mote", lambda m: m.add(prim_sphere(0.5, 5, 3), (255, 236, 190), "emissive"))

    def bag(m):
        m.add(prim_sphere(0.36, 12, 8, squash=0.85), (170, 128, 80), "cloth")
        m.add(prim_cyl(0.12, 0.08, 0.25, 8), (150, 110, 70), "cloth", T(0, 0.26, 0))
    mk("bag", bag)
    mk("lid", lambda m: P.hatch_lid(m))
    mk("rod", lambda m: m.add(prim_box(1, 1, 1), (126, 88, 52), "wood"))
    mk("line", lambda m: m.add(prim_box(1, 1, 1), (30, 30, 40), "solid"))

    def flt(m):
        m.add(prim_sphere(0.09, 10, 6), (230, 50, 50), "solid"); m.add(prim_sphere(0.091, 10, 6, hemi=True), (250, 250, 250), "solid")
    mk("float", flt)
    mk("mound", lambda m: m.add(prim_sphere(0.5, 16, 6, hemi=True), (214, 172, 112), "sawdust"))
    mk("dash", lambda m: m.add(prim_box(1, 1, 1), (230, 50, 50), "emissive"))
    mk("shipmini", lambda m: P.ship(m, None, sails="full", cargo=False))

    def hat(m):
        m.add(prim_cyl(0.3, 0.26, 0.28, 14), (40, 40, 52), "cloth"); m.add(prim_cyl(0.46, 0.46, 0.03, 14), (40, 40, 52), "cloth")
    mk("hat", hat)
    mk("wavestrip", lambda m: m.add(prim_grid(30, 3, 40, 4), (40, 120, 190), "water"))

    def easel(m):
        m.add(prim_cyl(0.06, 0.06, 1.6, 8), (110, 76, 50), "wood"); m.add(prim_box(1.6, 1.1, 0.08), (40, 46, 44), "solid", T(0, 1.9, 0))
    mk("easel", easel)
    mk("gull", lambda m: P.gull(m))
    mk("ice", lambda m: P.ice_block(m, None, (0, 0, 0), s=(1, 1, 1)))
    mk("crate", lambda m: P.crate(m, None, (0, 0.5, 0), 1.0))
    mk("barrel", lambda m: P.barrel(m, None, (0, 0, 0), 1.0))

    def dolphin(m):
        m.add(prim_sphere(0.5, 14, 8, squash=0.45), (110, 130, 160), "solid", S(0.6, 1, 2.2))
        m.add(prim_box(0.05, 0.4, 0.3), (110, 130, 160), "solid", M(T(0, 0.3, 0.1), S(1, 1, 1)))
        m.add(prim_box(0.6, 0.05, 0.25), (110, 130, 160), "solid", T(0, 0, -1.1))
    mk("dolphin", dolphin)

    def cup(m):
        m.add(prim_cyl(0.05, 0.06, 0.12, 12), (225, 240, 250), "ice")
    mk("cup", cup)
    return u


# ================================================================== reusable sets
# Each builder fills mesh m and returns a list of meshes. SHADOWS gives the shadow-map box for each set.
# Coordinates: ground/quay at y=1.1 for harbour-type sets, y=0 for interiors/fields. Water along +x of the quay.
import numpy as np
from .gl3d import RX, RY, RZ, prim_grid


def _water(m, size=500, n=110, col=(46, 116, 150)):
    m.add(prim_grid(size, size, n, n), col, "water")


def _far_shore(m, cols, x=80):
    for k in range(9):
        m.add(prim_sphere(14 + k % 3 * 5, 14, 6, hemi=True, squash=0.35), (110, 150, 110), "leaf", T(x + (k % 2) * 14, -1, -90 + k * 22))
    for k in range(14):
        P.warehouse(m, None, (x - 10 + (k % 3) * 3, 0, -60 + k * 9), w=5, d=5, h=5 + (k * 3 % 4), col=cols[k % 4], rot=-math.pi / 2, windows=False)


def harbor_cold(m, ship=True):
    """Brick wharf on a cool northern harbour: quay x in [-13,-5], water x > -5, warehouses at x=-18.5."""
    _water(m)
    m.box((-9, 0.9, 0), (8, 0.4, 70), (164, 118, 80), "wood")
    for z in range(-32, 33, 4):
        for x in (-12.8, -5.2):
            m.add(prim_cyl(0.26, 0.26, 2.4, 10), (100, 70, 50), "wood", T(x, -1.5, z))
    for z in np.arange(-34, 35, 1.1):   # plank seams
        m.box((-9, 1.105, z), (8, 0.01, 0.04), (130, 92, 62), "wood")
    m.add(prim_box(3.3, 0.1, 1.1), (176, 128, 86), "wood", M(T(-4.15, 1.75, -9.0), RZ(0.50)))
    cols = [(168, 82, 60), (150, 96, 72), (124, 72, 62), (176, 112, 80)]
    for i, z in enumerate(range(-30, 31, 9)):
        hh = 6 + (i * 7 % 3) * 1.6
        P.warehouse(m, None, (-18.5, 1.1, z), w=8.5, d=7, h=hh, col=cols[i % 4], rot=math.pi / 2)
        P.chimney(m, None, (-19.5, 1.1 + hh + 0.6, z + 2.0), h=1.6)
    for i in range(10):
        z = -40 + i * 9
        P.warehouse(m, None, (-29 - (i % 2) * 4, 0, z), w=7, d=6, h=9 + (i * 5 % 4) * 1.5, col=cols[(i + 1) % 4], roof=(60, 64, 76), rot=math.pi / 2)
    P.steeple(m, None, (-44, 0, -12), h=26)
    P.steeple(m, None, (-50, 0, 26), h=22, col=(226, 214, 200))
    for z in range(-26, 27, 6):
        P.bollard(m, None, (-5.7, 1.1, z))
    for z in (-12, 0, 12, 24):
        P.lamppost(m, None, (-12.6, 1.1, z))
    P.cart(m, None, (-12.0, 1.1, -14.0), rot=0.3, load="ice")
    P.cart(m, None, (-11.8, 1.1, 19.0), rot=-0.2, load="sacks")
    P.sack_pile(m, None, (-12.2, 1.1, 11.5), 6, seed=2)
    P.crate_stack(m, None, (-12.0, 1.1, -20.0), 5, seed=1)
    P.fishing_net(m, None, (-13.4, 1.1, 2.5), rot=math.pi / 2)
    # Kenney CC0 dressing (skipped when the packs are absent): a fish crate, a bench by the wall, a tea cup on a barrel
    P.crate(m, None, (-12.3, 1.6, 6.8), 0.9)
    for k in range(4):
        P.kprop(m, None, "food-kit/fish", (-12.55 + 0.17 * k, 2.06, 6.65 + 0.1 * (k % 2)), height=0.14, rot=1.5 + 0.3 * k, scale=None)
    P.kprop(m, None, "furniture-kit/bench", (-13.9, 1.1, -3.5), height=0.55, rot=math.pi / 2, mat="wood", mute=0.7, tint=(150, 115, 85))
    P.kprop(m, None, "food-kit/bag", (-12.0, 1.1, 21.4), height=0.6, rot=0.4)
    P.flag(m, None, (-14.2, 1.1, -8.0), h=6.0, col=(200, 50, 50), col2=(245, 245, 245))
    for z in (5.0, 9.5, 15):
        P.barrel(m, None, (-11.6, 1.1, z), 1.0)
    _far_shore(m, cols)
    out = [m]
    if ship:
        s = Mesh(); P.ship(s, None, sails="furled"); out.append(s)
    return out


def harbor_hot(m, ship=True, stall=False):
    """Bright tropical port with stucco houses, palms, market stalls. Same layout as harbor_cold."""
    _water(m, 500, 110, (52, 120, 140))
    m.box((-9, 0.4, 0), (8, 1.4, 70), (198, 182, 156), "stucco")
    m.box((-9, 1.12, 0), (8.2, 0.06, 70.2), (184, 168, 140), "stone")
    for z in np.arange(-34, 35, 2.0):
        m.box((-5.05, 0.5, z), (0.12, 1.2, 1.9), (176, 160, 132), "stucco")
    m.add(prim_box(3.3, 0.1, 1.1), (176, 128, 86), "wood", M(T(-4.15, 1.75, -9.0), RZ(0.50)))
    cols = [(236, 190, 110), (226, 140, 110), (120, 180, 170), (240, 214, 160), (210, 120, 130), (180, 200, 120)]
    for i, z in enumerate(range(-33, 34, 8)):
        P.stucco_house(m, None, (-18.5, 1.1, z), w=7.5, d=6.5, h=7 + (i * 7 % 3) * 1.8, col=cols[i % 6], rot=math.pi / 2, dome=(i % 3 == 1),
                       dome_col=(244, 236, 220) if i % 2 else (226, 170, 90))
    for i in range(9):
        z = -40 + i * 10
        P.stucco_house(m, None, (-30 - (i % 2) * 5, 0, z), w=8, d=7, h=11 + (i * 5 % 4) * 2, col=cols[(i + 2) % 6], rot=math.pi / 2,
                       dome=(i % 2 == 0), balcony=False)
    for z in range(-30, 31, 7):
        P.palm(m, None, (-12.2, 1.1, z + 1.5), h=6.5 + (z % 3), lean=0.12 * (1 if z % 2 else -1), seed=z + 40)
    for i, z in enumerate((-9, 8, 18)):
        P.awning(m, None, (-14.6, 3.2, z), w=3.4, d=1.6, col=[(220, 70, 60), (60, 140, 120), (230, 170, 40)][i], rot=math.pi / 2)
    for i, (z, goods) in enumerate(((-16, "fruit"), (-2.5, "pots"), (23, "cloth"))):
        P.market_stall(m, None, (-13.6, 1.1, z), rot=math.pi / 2, cloth=[(230, 120, 40), (60, 140, 200), (200, 60, 90)][i], goods=goods)
    P.cart(m, None, (-12.3, 1.1, 14.5), rot=0.25, load="fruit")
    P.sack_pile(m, None, (-11.8, 1.1, -12.5), 5, seed=4)
    for z in range(-24, 25, 8):
        P.bollard(m, None, (-5.7, 1.1, z))
    for z in (12, 14):
        P.barrel(m, None, (-11.0, 1.1, z), 1.0)
    P.crate(m, None, (-11.2, 1.6, -6.0), 1.0)
    for k, z in enumerate((-26, 6, 30)):
        P.flag(m, None, (-15.6, 1.1 + 6.0, z), h=3.0, col=[(240, 140, 40), (40, 140, 90), (230, 60, 80)][k], col2=(250, 250, 250))
    if stall:
        m.box((-9.0, 1.65, 4.2), (1.2, 1.1, 3.2), (150, 104, 68), "wood")
        m.box((-9.0, 2.24, 4.2), (1.4, 0.1, 3.4), (190, 140, 92), "wood")
        for z in (2.7, 5.7):
            for x in (-9.6, -8.4):
                m.add(prim_cyl(0.06, 0.06, 2.4, 8), (110, 76, 50), "wood", T(x, 2.24, z))
        P.awning(m, None, (-9.0, 4.6, 4.2), w=3.6, d=1.8, col=(60, 120, 200), col2=(250, 246, 236), rot=math.pi / 2 - math.pi)
        for k in range(3):
            P.ice_block(m, None, (-9.1, 2.6, 3.2 + k * 0.7), s=(0.6, 0.6, 0.6), rot=0.1 * k)
        P.sawdust_mound(m, None, (-9.1, 2.29, 4.9), r=0.5, h=0.3)
        P.lantern_post(m, None, (-9.9, 1.1, 2.2))
    out = [m]
    if ship:
        s = Mesh(); P.ship(s, None, sails="furled"); out.append(s)
    return out


def ship_hold(m, cargo="ice"):
    """Inside a wooden hold: 10 x 16 m, ceiling 3.3 m, hatch opening above (0, 0.2), ladder at z=-0.75."""
    Lx, Lz, Hh = 10.0, 16.0, 3.3
    m.box((0, -0.1, 0), (Lx, 0.2, Lz), (120, 86, 58), "wood")
    for sx in (-1, 1):
        m.add(prim_box(0.25, 4.2, Lz), (110, 78, 54), "wood", M(T(sx * 4.6, 1.6, 0), RZ(sx * 0.18)))
        for z in np.arange(-7.5, 7.6, 1.25):
            m.add(prim_box(0.3, 4.0, 0.3), (88, 60, 42), "wood", M(T(sx * 4.35, 1.7, z), RZ(sx * 0.18)))
    m.box((0, 1.6, -Lz / 2), (Lx, 3.6, 0.3), (104, 72, 50), "wood")
    m.box((0, 1.6, Lz / 2), (Lx, 3.6, 0.3), (104, 72, 50), "wood")
    for (cx, cz, sx, sz) in ((-3.0, 0.2, 4.0, 2.2), (3.0, 0.2, 4.0, 2.2), (0, -4.15, 10, 6.5), (0, 4.55, 10, 6.5)):
        m.box((cx, Hh + 0.1, cz), (sx, 0.2, sz), (132, 96, 64), "wood")
    for z in np.arange(-7, 7.1, 1.4):
        if abs(z - 0.2) > 1.2:
            m.box((0, Hh - 0.12, z), (Lx, 0.24, 0.26), (92, 64, 44), "wood")
    P.ladder(m, None, (0, 0, -0.75), h=3.5, rot=0.0, tilt=0.22)
    for z in (-5.5, 5.8):   # hanging lanterns
        m.add(prim_box(0.22, 0.3, 0.22), (255, 210, 120), "emissive", T(1.8, 2.7, z))
        m.add(prim_cyl(0.015, 0.015, 0.5, 4), (40, 36, 34), "metal", T(1.8, 3.05, z))
    P.rope_coil(m, None, (3.4, 0, -2.6))
    P.sack_pile(m, None, (3.2, 0, 6.6), 4, seed=7)
    rng = np.random.default_rng(3)
    if cargo == "ice":
        for row in (-2.6, -1.6, 1.6, 2.6):
            for z in np.arange(-6.5, 6.6, 1.0):
                if abs(row) < 2 and -1.6 < z < 2.6:
                    continue
                for lvl in range(3 if abs(row) > 2 else 2):
                    P.ice_block(m, None, (row + rng.uniform(-0.03, 0.03), 0.46 + lvl * 0.92, z), s=(0.88, 0.88, 0.88), rot=rng.uniform(-0.04, 0.04))
                P.sawdust_mound(m, None, (row, 0.0, z + 0.5), r=0.55, h=0.35)
        for x in (-3.5, 3.5):
            for z in np.arange(-6.5, 6.6, 1.6):
                P.sawdust_mound(m, None, (x, 0.0, z), r=0.9, h=1.4)
        P.ice_block(m, None, (0.0, 0.46, 1.2))
        P.ice_block(m, None, (-0.95, 0.46, 1.25))
    else:
        for row in (-2.6, 2.6):
            for z in np.arange(-6.5, 6.6, 1.05):
                P.crate(m, None, (row, 0.5, z), 1.0); P.crate(m, None, (row, 1.5, z), 1.0)
    P.barrel(m, None, (2.4, 0, 4.6), 1.0)
    return [m]


def open_sea(m, sails="full"):
    """Ship at sea: deck at y=2.2, hatch at (0, 2.56, 0.2), masts at z=3.2 and -3.0."""
    _water(m, 600, 120, (38, 108, 160))
    s = Mesh(); P.ship(s, None, sails=sails)
    for k in range(5):
        m.add(prim_sphere(20 + k * 4, 12, 6, hemi=True, squash=0.3), (90, 140, 110), "leaf", T(-160 + k * 70, -2, -240 + (k % 2) * 30))
    P.ship(m, M(T(-90, 0, -150), RY(0.8), S(0.7)), sails="full", cargo=False)
    # deck dressing
    P.barrel(m, None, (1.4, 2.2, -5.0), 0.9); P.barrel(m, None, (-1.3, 2.2, -5.4), 0.9)
    P.rope_coil(m, None, (1.5, 2.2, 5.4)); P.crate(m, None, (-1.3, 2.7, 5.2), 0.9)
    return [m, s]


def street(m, hot=False):
    """A town street along z: road x in [-3, 3], houses both sides at |x|=8, lamp posts, carts, stalls."""
    m.box((0, -0.1, 0), (120, 0.2, 140), (168, 150, 120) if hot else (140, 132, 124), "stucco")
    m.box((0, 0.0, 0), (6, 0.02, 140), (150, 130, 100) if hot else (110, 104, 100), "solid")
    for z in np.arange(-60, 61, 1.2):
        m.box((0, 0.012, z), (6, 0.01, 0.05), (120, 104, 84) if hot else (90, 86, 82), "solid")
    cols = [(236, 190, 110), (226, 140, 110), (120, 180, 170), (240, 214, 160)] if hot else [(168, 82, 60), (150, 96, 72), (196, 180, 150), (176, 112, 80)]
    for side in (-1, 1):
        for i, z in enumerate(range(-48, 49, 8)):
            if hot:
                P.stucco_house(m, None, (side * 8, 0, z), w=7.5, d=6.5, h=7 + (i * 7 % 3) * 1.8, col=cols[(i + side) % 4],
                               rot=-side * math.pi / 2, dome=(i % 3 == 1), balcony=True)
            else:
                hh = 6 + (i * 5 % 3) * 1.6
                P.warehouse(m, None, (side * 8, 0, z), w=7.5, d=6, h=hh, col=cols[(i + side) % 4], rot=-side * math.pi / 2)
                P.chimney(m, None, (side * 8.6, hh + 0.6, z + 1.5), h=1.4)
        for z in range(-40, 41, 10):
            (P.palm if hot else P.lamppost)(m, None, (side * 3.8, 0, z + side * 2.5), **({"h": 6, "seed": z} if hot else {}))
    P.cart(m, None, (2.0, 0, -6), rot=0.2, load="fruit" if hot else "sacks")
    P.market_stall(m, None, (-4.4, 0, 6), rot=math.pi / 2, goods="fruit")
    P.market_stall(m, None, (4.4, 0, -14), rot=-math.pi / 2, goods="cloth", cloth=(60, 120, 200))
    P.sack_pile(m, None, (-4.0, 0, -9), 5, seed=3)
    P.crate_stack(m, None, (4.2, 0, 12), 4, seed=5)
    return [m]


def room(m, wall=(214, 196, 168), floor=(150, 104, 68), night=False):
    """Interior 8 x 8 m, floor y=0, back wall z=-4, window on the back wall, table at (0, 0, -1)."""
    m.box((0, -0.1, 0), (8, 0.2, 8), floor, "wood")
    for z in np.arange(-3.6, 4, 0.5):
        m.box((0, 0.002, z), (8, 0.005, 0.03), tuple(int(c * 0.8) for c in floor), "wood")
    m.box((0, 1.8, -4.0), (8, 3.6, 0.2), wall, "stucco")
    m.box((-4.0, 1.8, 0), (0.2, 3.6, 8), tuple(int(c * 0.92) for c in wall), "stucco")
    m.box((4.0, 1.8, 0), (0.2, 3.6, 8), tuple(int(c * 0.92) for c in wall), "stucco")
    m.box((0, 0.1, -3.85), (8, 0.2, 0.1), (110, 76, 50), "wood")
    P.window_frame(m, None, (1.6, 1.9, -3.88), glass=(40, 60, 110) if night else (170, 210, 240))
    P.table(m, None, (0, 0, -1.0))
    P.chair(m, None, (-1.1, 0, -1.0), rot=math.pi / 2); P.chair(m, None, (1.1, 0, -1.0), rot=-math.pi / 2)
    m.box((-2.6, 1.0, -3.6), (1.6, 2.0, 0.5), (130, 90, 60), "wood")      # shelf
    for k in range(8):
        m.box((-3.2 + 0.18 * k, 1.75, -3.55), (0.12, 0.36, 0.3), [(180, 60, 60), (60, 100, 170), (220, 180, 70), (70, 140, 90)][k % 4], "cloth")
    m.add(prim_sphere(0.16, 10, 8), (255, 220, 150), "emissive", T(0, 3.1, -1.0))
    return [m]


def field(m, col=(110, 170, 90)):
    """Open countryside: grass to the horizon, fence, trees, a farmhouse, hills."""
    m.box((0, -0.1, 0), (400, 0.2, 400), col, "leaf")
    for k in range(14):
        m.add(prim_sphere(30 + k % 4 * 8, 14, 6, hemi=True, squash=0.3), tuple(int(c * (0.85 + 0.03 * (k % 4))) for c in col), "leaf",
              T(-150 + k * 24, -3, -120 - (k % 3) * 20))
    P.fence(m, None, (0, 0, -6), 14)
    for k, (x, z) in enumerate(((-8, -12), (9, -16), (-15, -24), (16, -6), (-20, 4))):
        P.tree_round(m, None, (x, 0, z), h=5 + k % 3)
    P.bush(m, None, (-4, 0, -4)); P.bush(m, None, (5, 0, -3.5), 0.6)
    P.warehouse(m, None, (14, 0, -22), w=7, d=6, h=6, col=(196, 70, 60), roof=(80, 70, 70), rot=-0.4)
    P.cart(m, None, (4, 0, -8), rot=0.6, load="sacks")
    return [m]


def studio(m, col=(30, 46, 92), grid=(52, 74, 140)):
    """Dark 'explainer' void with a glowing floor grid, for diagrams and cutaways."""
    m.box((0, -0.1, 0), (90, 0.2, 90), col, "solid")
    for k in range(-24, 25, 2):
        m.box((k, 0.005, 0), (0.04, 0.01, 90), grid, "emissive")
        m.box((0, 0.005, k), (90, 0.01, 0.04), grid, "emissive")
    return [m]


SETS = dict(harbor_cold=harbor_cold, harbor_hot=harbor_hot, hold=ship_hold, sea=open_sea, street=street, room=room, field=field, studio=studio)
SHADOWS = dict(harbor_cold=(-8, 1, 2, 22), harbor_hot=(-8, 1, 2, 22), hold=(0, 1, 0, 9), sea=(0, 2, -1, 16), street=(0, 0, 0, 18),
               room=(0, 0, -1, 6), field=(0, 0, -6, 18), studio=(0, 1, -1, 12))


# ------------------------------------------------------------------ blocky game-world sets ("In a world where" format)
BLOCK_COLS = [(226, 64, 56), (52, 120, 222), (250, 196, 46), (70, 178, 92), (240, 132, 40), (150, 90, 200), (240, 240, 236)]


def block_house(m, pos, rot=0.0, w=6.0, d=5.0, h=4.0, col=(226, 64, 56), roof=(60, 64, 80), door=(120, 76, 44)):
    """a toy-brick house facing +z in its own frame: body, stepped flat roof, door, framed windows, studs on top."""
    X = M(T(*pos), RY(rot))
    def b(c, s, colr, mat="solid"):
        m.add(prim_box(*s), colr, mat, M(X, T(*c)))
    b((0, h / 2, 0), (w, h, d), col)
    b((0, h + 0.2, 0), (w + 0.6, 0.4, d + 0.6), roof)
    b((0, h + 0.65, 0), (w - 1.0, 0.5, d - 1.0), tuple(int(v * 0.85) for v in roof))
    for sx in np.arange(-w / 2 + 0.9, w / 2 - 0.5, 1.2):                     # studs on the roof edge
        for sz in (-d / 2, d / 2):
            m.add(prim_cyl(0.22, 0.22, 0.2, 12), roof, "solid", M(X, T(sx, h + 0.5, sz)))
    b((0, 1.1, d / 2 + 0.05), (1.2, 2.2, 0.12), door)
    b((0.35, 1.1, d / 2 + 0.13), (0.14, 0.14, 0.06), (250, 210, 80))
    for wx in (-w / 2 + 1.2, w / 2 - 1.2):
        b((wx, h * 0.58, d / 2 + 0.04), (1.3, 1.2, 0.1), (250, 250, 246))
        b((wx, h * 0.58, d / 2 + 0.1), (1.0, 0.9, 0.06), (120, 190, 240), "metal")


def block_tree(m, pos, h=3.2, col=(60, 170, 80)):
    x, y, z = pos
    m.box((x, y + h * 0.35, z), (0.5, h * 0.7, 0.5), (130, 86, 50), "wood")
    m.box((x, y + h * 0.85, z), (2.0, 1.4, 2.0), col, "leaf")
    m.box((x, y + h * 0.85 + 1.0, z), (1.3, 0.9, 1.3), tuple(min(255, int(v * 1.1)) for v in col), "leaf")


def block_car(m, pos, rot=0.0, col=(226, 64, 56), convertible=False):
    """toy car facing +x: body, cabin (or open seats), glass, block wheels."""
    X = M(T(*pos), RY(rot))
    def b(c, s, colr, mat="solid"):
        m.add(prim_box(*s), colr, mat, M(X, T(*c)))
    b((0, 0.75, 0), (4.2, 0.9, 2.0), col)
    if convertible:
        for sz in (-0.5, 0.5):
            b((-0.7, 1.35, sz), (0.7, 0.5, 0.7), (250, 240, 226))
            b((-1.0, 1.7, sz), (0.15, 0.7, 0.7), (250, 240, 226))
        b((0.9, 1.4, 0), (0.06, 0.4, 1.7), (150, 210, 245), "metal")
    else:
        b((-0.3, 1.55, 0), (2.2, 0.8, 1.8), tuple(int(v * 0.9) for v in col))
        b((0.82, 1.55, 0), (0.06, 0.66, 1.6), (150, 210, 245), "metal")
    for wx in (-1.3, 1.3):
        for wz in (-1.0, 1.0):
            b((wx, 0.45, wz), (0.9, 0.9, 0.35), (40, 40, 48))
            b((wx, 0.45, wz * 1.08), (0.4, 0.4, 0.1), (200, 200, 210), "metal")
    b((2.12, 0.85, 0.6), (0.08, 0.25, 0.4), (255, 246, 200), "emissive")
    b((2.12, 0.85, -0.6), (0.08, 0.25, 0.4), (255, 246, 200), "emissive")


def block_town(m):
    """Bright toy-brick town on a checkered green baseplate. Plaza (light tiles) x,z in [-8, 8]; road along x at z = 12;
    houses ring the plaza at |x| = 14 and z = -14; trees between."""
    m.box((0, -0.12, 0), (400, 0.2, 400), (86, 170, 72), "leaf")
    for i in range(-12, 12):
        for j in range(-12, 12):
            if (i + j) % 2 == 0:
                m.box((i * 4 + 2, -0.015, j * 4 + 2), (4, 0.01, 4), (96, 182, 80), "leaf")
    for i in range(-4, 4):
        for j in range(-4, 4):
            c = (226, 222, 210) if (i + j) % 2 == 0 else (206, 202, 192)
            m.box((i * 2 + 1, 0.0, j * 2 + 1), (2, 0.04, 2), c, "stucco")
    m.box((0, 0.0, 12), (200, 0.05, 5), (76, 80, 92), "solid")
    for x in range(-60, 61, 4):
        m.box((x, 0.03, 12), (2.0, 0.02, 0.25), (250, 210, 70), "solid")
    k = 0
    for z in (-10, -3, 4):
        for side in (-1, 1):
            block_house(m, (side * 15, 0, z), rot=-side * math.pi / 2, w=6, d=5, h=3.5 + (k % 3) * 1.4,
                        col=BLOCK_COLS[k % 6], roof=BLOCK_COLS[(k + 3) % 6] if k % 2 else (66, 70, 88))
            k += 1
    for x in (-7, 0, 7):
        block_house(m, (x, 0, -16), rot=0.0, w=6, d=5, h=4 + (k % 3) * 1.2, col=BLOCK_COLS[k % 6], roof=(66, 70, 88))
        k += 1
    for x, z in ((-10.5, -14), (10.5, -14), (-11, 8), (11, 8), (-4, -12), (4.5, -12), (-20, 20), (22, 18)):
        block_tree(m, (x, 0, z), h=3.0 + (abs(x) % 3) * 0.4)
    for x in (-13.5, -4.5, 4.5, 13.5):                                     # street lamps (kept off the plaza's centre line)
        m.add(prim_cyl(0.12, 0.12, 3.2, 8), (60, 60, 70), "metal", T(x, 1.6, 9.6))
        m.box((x, 3.3, 9.6), (0.5, 0.35, 0.5), (255, 236, 170), "emissive")
    for i in range(8):                                                     # distant blocky hills
        m.box((-140 + i * 40, 4 + (i % 3) * 3, -120 - (i % 2) * 30), (34, 8 + (i % 3) * 6, 20), (70 + (i % 3) * 10, 150, 80), "leaf")
    return [m]

# bright, saturated game-world daylight (the global grade mutes sat by 0.8, so this lands near 1.1)
LIGHTS["toy"] = Light(sun_dir=(0.45, 0.82, 0.55), sun=(1.12, 1.04, 0.92), amb=(0.62, 0.68, 0.88), shade=(0.80, 0.78, 0.98),
                      sky_top=(0.22, 0.56, 0.98), sky_hor=(0.78, 0.90, 1.0), fog=(0.80, 0.90, 1.0), fog_near=40, fog_far=200,
                      clouds=0.6, sat=1.38, contrast=1.10, gain=(1.03, 1.02, 1.0), vignette=0.22, bloom=0.30)
LIGHTS["toy_studio"] = LIGHTS["toy"].copy(sun_dir=(0.2, 0.9, 0.6), fog_near=18, fog_far=60, vignette=0.34)
