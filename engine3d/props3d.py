"""Reusable stylised 3D props built from primitives (all original, procedural)."""
import math
import numpy as np
from .gl3d import (Mesh, M, T, S, RX, RY, RZ, prim_box, prim_cyl, prim_sphere, prim_loft, prim_extrude, prim_grid)
from . import kenney as K
import os as _os
HAVE_KENNEY = _os.path.isdir(K.ROOT)


def kprop(m, base, name, c, height=None, rot=0.0, scale=None, mat="solid", mute=0.82, tint=None):
    """place a Kenney CC0 model (assets/kenney/<name>.glb); silently skipped if the packs are absent."""
    if not HAVE_KENNEY:
        return False
    K.add(m, name, xf=X(base, T(*c), RY(rot)), height=height, scale=scale, mat=mat, mute=mute, tint=tint)
    return True

WOOD = (150, 104, 68)
WOOD_D = (110, 74, 48)
WOOD_L = (188, 140, 92)
ICE = (196, 232, 246)
SAWDUST = (214, 172, 112)
ROPE = (196, 168, 120)


def X(m, *ms):
    return M(m, *ms) if m is not None else M(*ms)


def box(m, base, c, s, col, mat="solid"):
    m.add(prim_box(*s), col, mat, X(base, T(*c)))


def crate(m, base, c, s=1.0, col=WOOD_L):
    box(m, base, c, (s, s, s), col, "wood")
    for dy in (-0.42, 0.42):
        box(m, base, (c[0], c[1] + dy * s, c[2]), (s * 1.02, s * 0.1, s * 1.02), WOOD_D, "wood")


def barrel(m, base, c, h=1.0, col=(140, 95, 60)):
    r = 0.36 * h
    m.add(prim_cyl(r * 0.85, r, h * 0.5, 14), col, "wood", X(base, T(c[0], c[1], c[2])))
    m.add(prim_cyl(r, r * 0.85, h * 0.5, 14), col, "wood", X(base, T(c[0], c[1] + h * 0.5, c[2])))
    for y in (0.12, 0.88):
        m.add(prim_cyl(r * 0.96, r * 0.96, h * 0.06, 14, caps=False), (70, 70, 80), "metal", X(base, T(c[0], c[1] + h * y - 0.03 * h, c[2]), S(1.04, 1, 1.04)))


def ice_block(m, base, c, s=(0.9, 0.9, 0.9), rot=0.0):
    m.add(prim_box(*s), ICE, "ice", X(base, T(*c), RY(rot)))


def sawdust_mound(m, base, c, r=1.0, h=0.5):
    m.add(prim_sphere(r, 16, 6, hemi=True, squash=h / r), SAWDUST, "sawdust", X(base, T(*c)))


def bollard(m, base, c):
    m.add(prim_cyl(0.18, 0.18, 0.5, 12), (50, 50, 58), "metal", X(base, T(*c)))
    m.add(prim_cyl(0.24, 0.24, 0.1, 12), (50, 50, 58), "metal", X(base, T(c[0], c[1] + 0.5, c[2])))


def lamppost(m, base, c, h=4.2):
    m.add(prim_cyl(0.08, 0.06, h, 10), (40, 44, 50), "metal", X(base, T(*c)))
    m.add(prim_cyl(0.22, 0.05, 0.5, 6), (40, 44, 50), "metal", X(base, T(c[0], c[1] + h - 0.05, c[2])))
    m.add(prim_box(0.32, 0.4, 0.32), (255, 230, 160), "emissive", X(base, T(c[0], c[1] + h - 0.25, c[2])))


def rope_coil(m, base, c, r=0.4):
    for k in range(3):
        m.add(prim_cyl(r - k * 0.09, r - k * 0.09, 0.09, 16, caps=False), ROPE, "solid", X(base, T(c[0], c[1] + k * 0.09, c[2])))
        m.add(prim_cyl(r - k * 0.09 - 0.08, r - k * 0.09 - 0.08, 0.09, 16, caps=False), ROPE, "solid", X(base, T(c[0], c[1] + k * 0.09, c[2])))


def ladder(m, base, c, h=3.0, w=0.6, rot=0.0, tilt=0.25):
    b = X(base, T(*c), RY(rot), RX(-tilt))
    for sx in (-w / 2, w / 2):
        m.add(prim_box(0.08, h, 0.08), WOOD_D, "wood", M(b, T(sx, h / 2, 0)))
    n = int(h / 0.35)
    for k in range(1, n):
        m.add(prim_box(w, 0.06, 0.06), WOOD, "wood", M(b, T(0, k * h / n, 0)))


def trim_kit(m, b, w, d, h, trim=(225, 215, 195), dark=(60, 52, 50), floors=(0.3, 0.7), plinth=0.6, cornice=True):
    """facade trim on the +z face of a box building at frame b: plinth, cornice, floor band (the detail that sells a facade)."""
    m.add(prim_box(w + 0.16, plinth, d + 0.16), dark, "stone", M(b, T(0, plinth / 2, 0)))
    if cornice:
        m.add(prim_box(w + 0.5, 0.22, d + 0.5), trim, "stucco", M(b, T(0, h - 0.11, 0)))
        m.add(prim_box(w + 0.3, 0.14, d + 0.3), trim, "stucco", M(b, T(0, h - 0.33, 0)))
    if len(floors) > 1:
        yb = h * (floors[0] + floors[1]) / 2 - 0.45
        m.add(prim_box(w + 0.12, 0.12, d + 0.12), trim, "stucco", M(b, T(0, yb, 0)))


def window(m, b, x, y, z, ww=1.0, wh=1.3, glass=(45, 50, 70), trim=(225, 215, 195), hood=True, shutters=None):
    """window with frame, sill, lintel hood and a cross bar."""
    m.add(prim_box(ww, wh, 0.12), glass, "solid", M(b, T(x, y, z)))
    m.add(prim_box(ww + 0.2, 0.12, 0.12), trim, "stucco", M(b, T(x, y + wh / 2 + 0.06, z + 0.04)))
    m.add(prim_box(ww + 0.2, 0.12, 0.12), trim, "stucco", M(b, T(x, y - wh / 2 - 0.06, z + 0.04)))
    m.add(prim_box(0.1, wh, 0.12), trim, "stucco", M(b, T(x - ww / 2 - 0.05, y, z + 0.04)))
    m.add(prim_box(0.1, wh, 0.12), trim, "stucco", M(b, T(x + ww / 2 + 0.05, y, z + 0.04)))
    m.add(prim_box(0.06, wh, 0.1), trim, "solid", M(b, T(x, y, z + 0.05)))
    m.add(prim_box(ww, 0.06, 0.1), trim, "solid", M(b, T(x, y + wh * 0.12, z + 0.05)))
    m.add(prim_box(ww + 0.45, 0.16, 0.26), trim, "stucco", M(b, T(x, y - wh / 2 - 0.16, z + 0.1)))       # sill
    if hood:
        m.add(prim_box(ww + 0.5, 0.2, 0.3), trim, "stone", M(b, T(x, y + wh / 2 + 0.22, z + 0.1)))       # lintel hood
    if shutters:
        for sx in (-1, 1):
            m.add(prim_box(ww * 0.5, wh, 0.08), shutters, "wood", M(b, T(x + sx * (ww * 0.75 + 0.12), y, z + 0.06)))


def warehouse(m, base, c, w=8, d=6, h=7, col=(165, 80, 58), roof=(70, 62, 66), rot=0.0, windows=True, wall="brick", roof_mat="tile"):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(w, h, d), col, wall, M(b, T(0, h / 2, 0)))
    # gabled roof with tiles and a barge board
    tri = [(-w / 2 - 0.3, 0), (w / 2 + 0.3, 0), (0, h * 0.35)]
    m.add(prim_extrude(tri, d + 0.6), roof, roof_mat, M(b, T(0, h, 0)))
    trim_kit(m, b, w, d, h)
    if windows:
        for i in range(int(w // 2.2)):
            x = -w / 2 + 1.3 + i * 2.2
            for y in (h * 0.3, h * 0.7):
                window(m, b, x, y, d / 2 + 0.02)
    dx = w / 2 - 2.0
    m.add(prim_box(2.2, 3.0, 0.15), (90, 60, 45), "wood", M(b, T(dx, 1.5 + 0.1, d / 2 + 0.03)))
    m.add(prim_box(2.6, 0.25, 0.3), (225, 215, 195), "stone", M(b, T(dx, 3.2, d / 2 + 0.1)))           # door head
    m.add(prim_box(2.6, 0.2, 0.7), (120, 112, 108), "stone", M(b, T(dx, 0.1, d / 2 + 0.35)))           # step
    m.add(prim_box(0.18, 0.18, 0.12), (200, 170, 80), "metal", M(b, T(dx + 0.7, 1.4, d / 2 + 0.13)))   # handle


def arch_shape(w=1.2, h=2.0, seg=10):
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, h - w / 2)]
    for k in range(1, seg):
        a = math.pi * k / seg
        pts.append((math.cos(a) * w / 2, h - w / 2 + math.sin(a) * w / 2))
    pts.append((-w / 2, h - w / 2))
    return pts


def stucco_house(m, base, c, w=7, d=6, h=8, col=(235, 196, 120), trim=(250, 245, 230), rot=0.0, dome=False, dome_col=(240, 240, 235),
                 balcony=True, shade=(70, 60, 80)):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(w, h, d), col, "stucco", M(b, T(0, h / 2, 0)))
    m.add(prim_box(w + 0.4, 0.4, d + 0.4), trim, "stucco", M(b, T(0, h + 0.2, 0)))
    trim_kit(m, b, w, d, h, trim=trim, dark=tuple(int(v * 0.72) for v in col), floors=(0.0, 1.0), plinth=0.5, cornice=False)
    n = max(1, int(w // 2.0))
    for i in range(n):
        x = -w / 2 + w / n * (i + 0.5)
        m.add(prim_extrude(arch_shape(1.1, 2.4), 0.12), shade, "solid", M(b, T(x, 0.0, d / 2 + 0.02)))
        m.add(prim_extrude(arch_shape(1.35, 2.62), 0.1), trim, "stucco", M(b, T(x, 0.0, d / 2 - 0.01)))   # arch surround
        m.add(prim_extrude(arch_shape(0.9, 1.6), 0.12), shade, "solid", M(b, T(x, h * 0.55, d / 2 + 0.02)))
        m.add(prim_extrude(arch_shape(1.12, 1.78), 0.1), trim, "stucco", M(b, T(x, h * 0.55 - 0.05, d / 2 - 0.01)))
        m.add(prim_box(1.1, 0.12, 0.3), trim, "stucco", M(b, T(x, h * 0.55, d / 2 + 0.12)))
    if balcony:
        m.add(prim_box(w * 0.8, 0.15, 0.9), trim, "stucco", M(b, T(0, h * 0.5, d / 2 + 0.45)))
        for k in range(int(w * 0.8 / 0.4) + 1):
            m.add(prim_box(0.06, 0.7, 0.06), trim, "solid", M(b, T(-w * 0.4 + k * 0.4, h * 0.5 + 0.4, d / 2 + 0.85)))
        m.add(prim_box(w * 0.8, 0.08, 0.1), trim, "solid", M(b, T(0, h * 0.5 + 0.78, d / 2 + 0.85)))
    if dome:
        m.add(prim_cyl(min(w, d) * 0.32, min(w, d) * 0.32, 0.8, 18), trim, "stucco", M(b, T(0, h + 0.4, 0)))
        m.add(prim_sphere(min(w, d) * 0.33, 18, 8, hemi=True, squash=1.1), dome_col, "stucco", M(b, T(0, h + 1.2, 0)))
        m.add(prim_cyl(0.06, 0.0, 1.0, 8), (230, 190, 80), "metal", M(b, T(0, h + 1.2 + min(w, d) * 0.36, 0)))


def awning(m, base, c, w=3, d=1.6, col=(220, 70, 60), col2=(250, 240, 225), rot=0.0):
    b = X(base, T(*c), RY(rot))
    n = 6
    for i in range(n):
        m.add(prim_box(w / n, 0.06, d), col if i % 2 == 0 else col2, "cloth", M(b, T(-w / 2 + w / n * (i + 0.5), 0, d / 2), RX(0.35)))


def palm(m, base, c, h=7.0, lean=0.15, seed=0):
    rng = np.random.default_rng(seed)
    b = X(base, T(*c))
    n = 7
    pts = []
    for k in range(n + 1):
        y = h * k / n
        x = lean * (y ** 1.5) / (h ** 0.5)
        pts.append((x, y))
    for k in range(n):
        (x0, y0), (x1, y1) = pts[k], pts[k + 1]
        ang = math.atan2(x1 - x0, y1 - y0)
        L = math.hypot(x1 - x0, y1 - y0)
        r0 = 0.28 - 0.1 * k / n
        m.add(prim_cyl(r0, r0 * 0.9, L * 1.02, 9), (130, 100, 70) if k % 2 else (112, 86, 60), "wood", M(b, T(x0, y0, 0), RZ(-ang)))
    tx, ty = pts[-1]
    for k in range(9):
        a = 2 * math.pi * k / 9 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(2.6, 3.4)
        # frond as drooping strip of segments
        prev = (tx, ty, 0.0)
        for s in range(5):
            u = (s + 1) / 5
            nx = tx + math.cos(a) * L * u
            nz = math.sin(a) * L * u
            ny = ty + 0.6 * u - 1.6 * u * u
            seg_len = math.dist(prev, (nx, ny, nz))
            mid = ((prev[0] + nx) / 2, (prev[1] + ny) / 2, (prev[2] + nz) / 2)
            yaw = -a
            pitch = math.atan2(ny - prev[1], math.hypot(nx - prev[0], nz - prev[2]))
            wdt = 0.9 * math.sin(math.pi * (u * 0.8 + 0.1))
            m.add(prim_box(seg_len * 1.05, 0.04, wdt), (60, 150, 70) if k % 2 else (45, 125, 60), "leaf",
                  M(b, T(*mid), RY(yaw), RZ(pitch)))
            prev = (nx, ny, nz)


def tree_round(m, base, c, h=5.0, col=(70, 140, 70)):
    b = X(base, T(*c))
    m.add(prim_cyl(0.25, 0.2, h * 0.5, 9), (110, 80, 55), "wood", b)
    for dx, dy, dz, r in ((0, 0.65, 0, 0.32), (0.3, 0.55, 0.2, 0.24), (-0.3, 0.58, -0.1, 0.25)):
        m.add(prim_sphere(h * r, 12, 8), col, "leaf", M(b, T(dx * h, dy * h, dz * h)))


def steeple(m, base, c, h=18, col=(240, 236, 226)):
    b = X(base, T(*c))
    m.add(prim_box(3, h * 0.55, 3), col, "stucco", M(b, T(0, h * 0.275, 0)))
    m.add(prim_box(2.2, h * 0.15, 2.2), col, "stucco", M(b, T(0, h * 0.625, 0)))
    m.add(prim_cyl(1.5, 0.0, h * 0.35, 8, smooth=False), (80, 90, 100), "solid", M(b, T(0, h * 0.7, 0)))


def gull(m):
    """Unit gull, wings as separate objects are overkill: wings flap via vertex sway (mat cloth)."""
    m.add(prim_sphere(0.18, 8, 6, squash=0.6), (250, 250, 250), "solid", S(1.6, 1, 1))
    m.add(prim_box(0.9, 0.03, 0.22), (240, 240, 240), "cloth", M(T(0.0, 0.05, 0), RZ(0.0)))
    m.add(prim_cyl(0.04, 0.0, 0.14, 6), (240, 170, 60), "solid", M(T(0.3, 0, 0), RZ(-math.pi / 2)))


HULL_L, HULL_W, DECK_Y = 22.0, 6.6, 2.2


def hull_hw(u):
    """Half-width of the hull at fraction u along its length (0 stern, 1 bow)."""
    if u > 0.55:
        wf = max(0.0, math.cos((u - 0.55) / 0.45 * math.pi / 2)) ** 0.75
    else:
        wf = 0.84 + 0.16 * math.sin(u / 0.55 * math.pi / 2)
    return HULL_W / 2 * wf


def hull_top(u):
    return DECK_Y + 0.95 + 0.7 * ((2 * u - 1) ** 2) + 0.9 * u ** 8


def hull_sections(n=24, k=10):
    secs = []
    for i in range(n + 1):
        u = i / n
        z = -HULL_L / 2 + HULL_L * u
        hw = max(hull_hw(u), 0.03)
        top = hull_top(u)
        bot = -1.5 + 0.8 * max(0, u - 0.8) / 0.2
        ring = []
        for j in range(k + 1):
            a = math.pi * j / k
            x = -math.cos(a) * hw * (0.55 + 0.45 * (1 - math.sin(a) ** 3))
            y = top - (math.sin(a) ** 0.55) * (top - bot)
            ring.append((x, y, z))
        secs.append(np.array(ring, "f4"))
    return secs


def beam(m, base, p0, p1, th, col, mat="wood"):
    p0, p1 = np.asarray(p0, "f8"), np.asarray(p1, "f8")
    v = p1 - p0
    L = float(np.linalg.norm(v))
    if L < 1e-6:
        return
    v /= L
    yaw = math.atan2(v[0], v[2])
    pitch = math.asin(max(-1, min(1, v[1])))
    m.add(prim_box(th, th, L), col, mat, X(base, T(*((p0 + p1) / 2)), RY(yaw), RX(-pitch)))


def ship(m, base, sails="full", hatch=True, cargo=True, hull_col=(60, 46, 40), stripe=(225, 200, 120)):
    """Brig-style two-masted ship. Waterline y=0, deck y=2.2, bow toward +z. Returns anchor dict."""
    secs = hull_sections()
    m.add(prim_loft(secs), hull_col, "wood", base)
    # stripe band
    st = [s * np.array([1.015, 1, 1.0], "f4") for s in secs]
    band = []
    for s in st:
        band.append(np.array([s[0] + (0, -0.45, 0), s[0] + (0, -0.1, 0)], "f4"))
    for side in (0, -1):
        rows = []
        for s in secs:
            p = s[side] * np.array([1.02, 1, 1], "f4")
            rows.append(np.array([p + (0, -0.55, 0), p + (0, -0.2, 0)], "f4"))
        m.add(prim_loft(rows, closed_ends=False), stripe, "solid", base)
    deck_y = DECK_Y
    n = 24
    rows = []
    for i in range(n + 1):
        u = 0.02 + 0.95 * i / n
        z = -HULL_L / 2 + HULL_L * u
        hw = hull_hw(u) * 0.97
        rows.append(np.array([(-hw, deck_y, z), (hw, deck_y, z)], "f4"))
    m.add(prim_loft(rows, closed_ends=False), (196, 146, 96), "wood", base)
    # cap rail along the bulwark top
    for side in (-1, 1):
        for i in range(n):
            u0, u1 = i / n, (i + 1) / n
            p0 = (side * hull_hw(u0), hull_top(u0), -HULL_L / 2 + HULL_L * u0)
            p1 = (side * hull_hw(u1), hull_top(u1), -HULL_L / 2 + HULL_L * u1)
            beam(m, base, p0, p1, 0.2, WOOD_D)
    # stern cabin
    m.add(prim_box(5.2, 1.8, 3.2), (150, 100, 66), "wood", X(base, T(0, deck_y + 0.9, -8.2)))
    m.add(prim_box(5.5, 0.18, 3.5), WOOD_D, "wood", X(base, T(0, deck_y + 1.85, -8.2)))
    for x in (-1.5, 0, 1.5):
        m.add(prim_box(0.7, 0.6, 0.08), (250, 220, 140), "emissive", X(base, T(x, deck_y + 1.0, -6.58)))
    # helm wheel
    m.add(prim_cyl(0.06, 0.06, 1.1, 8), WOOD_D, "wood", X(base, T(0, deck_y + 1.9, -7.4)))
    m.add(prim_cyl(0.45, 0.45, 0.08, 12, caps=True), WOOD_D, "wood", X(base, T(0, deck_y + 3.0, -7.4), RX(math.pi / 2)))
    # bowsprit
    m.add(prim_cyl(0.13, 0.06, 6, 8), WOOD_D, "wood", X(base, T(0, deck_y + 0.8, 9.2), RX(math.pi / 2 - 0.25)))
    anchors = dict(deck_y=deck_y)
    # masts + yards + sails
    for mz, mh in ((3.2, 16.0), (-3.0, 17.5)):
        m.add(prim_cyl(0.2, 0.12, mh, 10), (120, 84, 54), "wood", X(base, T(0, deck_y, mz)))
        for k, (yh, yw) in enumerate(((0.42, 8.0), (0.66, 6.4), (0.86, 4.6))):
            y = deck_y + mh * yh
            m.add(prim_cyl(0.09, 0.09, yw, 8), (110, 76, 50), "wood", X(base, T(-yw / 2, y, mz), RZ(-math.pi / 2)))
            if sails == "full":
                sh = mh * (0.22 if k == 0 else 0.19)
                grid = []
                for gi in range(7):
                    v = gi / 6
                    row = []
                    for gj in range(7):
                        u = gj / 6
                        x = (-0.5 + u) * yw * (0.95 + 0.1 * v)
                        bulge = 0.9 * math.sin(math.pi * u) * math.sin(math.pi * (0.15 + 0.85 * v))
                        row.append((x, -v * sh, bulge))
                    grid.append(np.array(row, "f4"))
                m.add(prim_loft(grid, closed_ends=False), (246, 238, 220), "cloth", X(base, T(0, y - 0.1, mz + 0.1)))
            elif sails == "furled":
                m.add(prim_cyl(0.22, 0.22, yw * 0.9, 8), (236, 226, 205), "cloth", X(base, T(-yw * 0.45, y - 0.25, mz), RZ(-math.pi / 2)))
        # rigging
        for sx in (-3.0, 3.0):
            for dz in (-1.0, 0.0, 1.0):
                p0 = np.array([sx, deck_y + 1.0, mz + dz]); p1 = np.array([0, deck_y + mh * 0.85, mz])
                beam(m, base, p0, p1, 0.05, (60, 50, 40), "solid")
    # flag
    m.add(prim_box(0.02, 0.9, 1.5), (200, 50, 50), "cloth", X(base, T(0, deck_y + 17.3, -3.8)))
    # hatch frame
    if hatch:
        hx, hz = 0.0, 0.2
        m.add(prim_box(2.4, 0.35, 2.4), WOOD_D, "wood", X(base, T(hx, deck_y + 0.17, hz)))
        m.add(prim_box(2.0, 0.36, 2.0), (18, 14, 20), "solid", X(base, T(hx, deck_y + 0.19, hz)))
        anchors["hatch"] = (hx, deck_y + 0.36, hz)
    if cargo:
        barrel(m, base, (1.8, deck_y, 5.8), 1.0)
        barrel(m, base, (2.1, deck_y, 4.9), 1.0)
        crate(m, base, (-1.9, deck_y + 0.45, 6.0), 0.9)
        rope_coil(m, base, (-1.8, deck_y, -2.0))
    return anchors


def hatch_lid(m):
    m.add(prim_box(2.1, 0.12, 2.1), (170, 122, 80), "wood", T(0, 0.06, 0))
    for x in (-0.6, 0, 0.6):
        m.add(prim_box(0.12, 0.14, 2.05), WOOD_D, "wood", T(x, 0.13, 0))


def fried_egg(m):
    m.add(prim_cyl(0.32, 0.30, 0.03, 18), (255, 255, 250), "solid", S(1.0, 1, 0.8))
    m.add(prim_sphere(0.11, 12, 6, hemi=True, squash=0.7), (255, 190, 30), "solid", T(0.03, 0.03, 0.0))


def number_board(img_size=(512, 384)):
    return img_size


# ---------------------------------------------------------------- set dressing added for richer scenes
def sack(m, base, c, s=1.0, col=(196, 170, 120), rot=0.0):
    b = X(base, T(*c), RY(rot), S(s))
    m.add(prim_sphere(0.36, 12, 8, squash=0.7), col, "cloth", M(b, T(0, 0.25, 0), S(1.0, 1.0, 0.8)))
    m.add(prim_cyl(0.12, 0.07, 0.18, 8), col, "cloth", M(b, T(0, 0.5, 0)))
    m.add(prim_cyl(0.13, 0.13, 0.04, 8), ROPE, "cloth", M(b, T(0, 0.48, 0)))


def sack_pile(m, base, c, n=5, seed=0):
    rng = np.random.default_rng(seed)
    pts = [(0, 0, 0), (0.6, 0, 0.1), (-0.6, 0, 0.05), (0.3, 0.42, 0.05), (-0.3, 0.42, 0.0), (0, 0.8, 0.05)]
    for k in range(min(n, len(pts))):
        p = pts[k]
        col = tuple(int(v) for v in rng.uniform([180, 150, 100], [214, 190, 140]))
        sack(m, base, (c[0] + p[0], c[1] + p[1], c[2] + p[2]), 1.0, col, rot=rng.uniform(-0.5, 0.5))


def cart(m, base, c, rot=0.0, col=(150, 96, 60), load=None):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(1.4, 0.12, 2.2), col, "wood", M(b, T(0, 0.7, 0)))
    for sx in (-1, 1):
        m.add(prim_box(0.08, 0.4, 2.2), col, "wood", M(b, T(sx * 0.68, 0.95, 0)))
        m.add(prim_cyl(0.42, 0.42, 0.1, 16), (90, 60, 40), "wood", M(b, T(sx * 0.78, 0.42, 0.3), RZ(math.pi / 2)))
        m.add(prim_cyl(0.1, 0.1, 0.14, 8), (60, 50, 44), "metal", M(b, T(sx * 0.84, 0.42, 0.3), RZ(math.pi / 2)))
    for sx in (-0.45, 0.45):
        m.add(prim_box(0.08, 0.08, 1.6), col, "wood", M(b, T(sx, 0.75, -1.8), RX(-0.25)))
    if load == "ice":
        for k in range(3):
            ice_block(m, b, (-0.35 + 0.35 * (k % 2), 1.05 + 0.32 * (k // 2), -0.5 + 0.5 * k), s=(0.5, 0.5, 0.5), rot=0.1 * k)
    elif load == "sacks":
        for k in range(3):
            sack(m, b, (-0.3 + 0.3 * k, 0.76, -0.3 + 0.3 * (k % 2)), 0.8)
    elif load == "fruit":
        for k in range(14):
            m.add(prim_sphere(0.12, 8, 6), [(240, 150, 40), (220, 60, 50), (240, 210, 70)][k % 3], "solid",
                  M(b, T(-0.45 + 0.13 * (k % 7), 0.88, -0.4 + 0.3 * (k // 7))))


def flag(m, base, c, h=4.0, col=(220, 60, 60), col2=(250, 250, 250)):
    b = X(base, T(*c))
    m.add(prim_cyl(0.05, 0.05, h, 8), (220, 220, 220), "metal", M(b, T(0, h / 2, 0)))
    m.add(prim_box(1.2, 0.35, 0.03), col, "cloth", M(b, T(0.62, h - 0.2, 0)))
    m.add(prim_box(1.2, 0.35, 0.03), col2, "cloth", M(b, T(0.62, h - 0.55, 0)))


def market_stall(m, base, c, rot=0.0, cloth=(230, 120, 40), cloth2=(250, 240, 220), goods="fruit"):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(2.4, 0.9, 1.1), (150, 104, 68), "wood", M(b, T(0, 0.45, 0)))
    m.add(prim_box(2.6, 0.08, 1.3), (190, 140, 92), "wood", M(b, T(0, 0.94, 0)))
    for sx in (-1.15, 1.15):
        for sz in (-0.5, 0.5):
            m.add(prim_cyl(0.05, 0.05, 2.4, 8), (110, 76, 50), "wood", M(b, T(sx, 1.2, sz)))
    awning(m, b, (0, 2.4, -0.7), w=2.8, d=1.5, col=cloth, col2=cloth2)
    rng = np.random.default_rng(int(abs(c[2]) * 10) % 97)
    pal = {"fruit": [(240, 150, 40), (220, 60, 50), (240, 210, 70), (120, 190, 80)],
           "pots": [(190, 100, 60), (160, 80, 50), (210, 140, 90)],
           "cloth": [(200, 60, 90), (60, 120, 200), (240, 190, 60), (90, 170, 120)]}[goods]
    if HAVE_KENNEY and goods in ("fruit", "pots"):
        names = (["food-kit/orange", "food-kit/pineapple", "food-kit/banana", "food-kit/coconut", "food-kit/lemon", "food-kit/watermelon",
                  "food-kit/apple", "food-kit/pear"] if goods == "fruit" else
                 ["food-kit/pot-stew", "food-kit/tajine", "food-kit/mortar", "food-kit/pot", "food-kit/plate-deep", "food-kit/honey"])
        hts = {"food-kit/pineapple": 0.42, "food-kit/watermelon": 0.3, "food-kit/banana": 0.16, "food-kit/coconut": 0.24}
        for k in range(14 if goods == "fruit" else 7):
            x = -1.0 + 2.0 * (k + rng.uniform(-0.2, 0.2)) / (14 if goods == "fruit" else 7); z = rng.uniform(-0.35, 0.35)
            nm = names[k % len(names)]
            kprop(m, b, nm, (x, 0.98, z), height=hts.get(nm, 0.2 if goods == "fruit" else 0.32), rot=rng.uniform(0, 6.28), mute=0.9)
        return
    for k in range(22 if goods == "fruit" else 8):
        x = rng.uniform(-1.05, 1.05); z = rng.uniform(-0.4, 0.4)
        col = pal[k % len(pal)]
        if goods == "fruit":
            m.add(prim_sphere(0.11, 8, 6), col, "solid", M(b, T(x, 1.06, z)))
        elif goods == "pots":
            m.add(prim_cyl(0.14, 0.18, 0.3, 10), col, "solid", M(b, T(x, 1.13, z)))
        else:
            m.add(prim_box(0.4, 0.12, 0.35), col, "cloth", M(b, T(x, 1.03 + 0.12 * (k % 2), z)))


def crate_stack(m, base, c, n=4, seed=0):
    rng = np.random.default_rng(seed)
    spots = [(0, 0, 0), (1.02, 0, 0.05), (0.5, 1.0, 0.02), (-1.02, 0, -0.04), (-0.5, 1.0, 0.0), (0.0, 2.0, 0.0)]
    for k in range(min(n, len(spots))):
        p = spots[k]
        crate(m, base, (c[0] + p[0], c[1] + 0.5 + p[1], c[2] + p[2]), 1.0, col=tuple(int(v) for v in rng.uniform([170, 120, 80], [200, 150, 100])))


def fishing_net(m, base, c, w=3.0, h=2.2, rot=0.0):
    b = X(base, T(*c), RY(rot))
    for k in range(9):
        m.add(prim_box(0.025, h, 0.025), (90, 80, 60), "solid", M(b, T(-w / 2 + w * k / 8, h / 2, 0)))
    for k in range(7):
        m.add(prim_box(w, 0.025, 0.025), (90, 80, 60), "solid", M(b, T(0, h * k / 6, 0)))
    for sx in (-w / 2, w / 2):
        m.add(prim_cyl(0.06, 0.06, h + 0.4, 8), WOOD_D, "wood", M(b, T(sx, (h + 0.4) / 2, 0)))


def chimney(m, base, c, h=1.4, col=(130, 70, 56)):
    m.add(prim_box(0.6, h, 0.6), col, "stucco", X(base, T(c[0], c[1] + h / 2, c[2])))
    m.add(prim_box(0.72, 0.14, 0.72), (90, 80, 76), "solid", X(base, T(c[0], c[1] + h, c[2])))


def table(m, base, c, w=1.6, d=0.9, col=WOOD):
    b = X(base, T(*c))
    m.add(prim_box(w, 0.08, d), col, "wood", M(b, T(0, 0.78, 0)))
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.add(prim_box(0.07, 0.76, 0.07), WOOD_D, "wood", M(b, T(sx * (w / 2 - 0.08), 0.38, sz * (d / 2 - 0.08))))


def chair(m, base, c, rot=0.0, col=WOOD):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(0.48, 0.06, 0.48), col, "wood", M(b, T(0, 0.46, 0)))
    m.add(prim_box(0.48, 0.55, 0.05), col, "wood", M(b, T(0, 0.75, -0.22)))
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.add(prim_box(0.05, 0.45, 0.05), WOOD_D, "wood", M(b, T(sx * 0.2, 0.23, sz * 0.2)))


def window_frame(m, base, c, w=1.4, h=1.6, col=(240, 236, 226), glass=(170, 210, 240), rot=0.0):
    b = X(base, T(*c), RY(rot))
    m.add(prim_box(w, h, 0.04), glass, "emissive", M(b, T(0, 0, 0)))
    for dx in (-w / 2, 0, w / 2):
        m.add(prim_box(0.08, h + 0.08, 0.1), col, "solid", M(b, T(dx, 0, 0.03)))
    for dy in (-h / 2, 0, h / 2):
        m.add(prim_box(w + 0.08, 0.08, 0.1), col, "solid", M(b, T(0, dy, 0.03)))


def lantern_post(m, base, c, h=2.6):
    b = X(base, T(*c))
    m.add(prim_cyl(0.05, 0.05, h, 8), (50, 46, 44), "metal", M(b, T(0, h / 2, 0)))
    m.add(prim_box(0.26, 0.34, 0.26), (255, 214, 130), "emissive", M(b, T(0, h + 0.15, 0)))
    m.add(prim_cyl(0.2, 0.02, 0.18, 4), (50, 46, 44), "metal", M(b, T(0, h + 0.4, 0)))


def bush(m, base, c, r=0.7, col=(80, 150, 80)):
    for k, (dx, dy, s) in enumerate(((0, 0, 1.0), (0.5 * r, -0.1, 0.7), (-0.5 * r, -0.1, 0.75))):
        m.add(prim_sphere(r * s, 10, 7), col, "leaf", X(base, T(c[0] + dx, c[1] + r * 0.6 + dy, c[2])))


def fence(m, base, c, length=6.0, rot=0.0, col=(200, 180, 150)):
    b = X(base, T(*c), RY(rot))
    n = int(length / 0.6)
    for k in range(n + 1):
        m.add(prim_box(0.1, 1.0, 0.08), col, "wood", M(b, T(-length / 2 + k * length / n, 0.5, 0)))
    for y in (0.35, 0.8):
        m.add(prim_box(length, 0.08, 0.06), col, "wood", M(b, T(0, y, 0.05)))
