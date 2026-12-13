"""Explainer-short engine: flat 2D ink-outlined characters in painted parallax scenes.

Pure Python (Pillow + numpy) + ffmpeg. No browser, no GPU, no paid services.
Render canvas is 1440x2560 (supersampled), output 1080x1920 @ 30 fps.

A video is a story module (see videos/*/story.py) that defines:
  SENTENCES  list of dicts {say, tts?, caption?}
  build_shots(tl) -> list[Shot]   (tl = Timeline with word/sentence times)
and calls engine.render.render_video(...).
"""
import math, random
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter

W, H = 1440, 2560          # render canvas
OUT_W, OUT_H = 1080, 1920  # delivered size
FPS = 30
INK = (24, 18, 30, 255)
LW = 6                      # base ink line width at zoom 1
VIEW_ZOOM = 1.22            # global zoom so characters fill the vertical frame
ANCHOR_Y = 0.44             # camera target sits a bit above centre (captions live below)


# ---------------------------------------------------------------- easing / camera
def ease_out(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, t):
    return a + (b - a) * t


class Camera:
    """Hold-then-burst camera. keys: [(time, x, y, zoom)].
    Holds each key until the next key's time, then moves there with an
    ease-out burst (fast start, slow settle), plus a slow push-in while holding."""

    def __init__(self, keys, move=0.5, push=0.018):
        self.keys = sorted(keys, key=lambda k: k[0])
        self.move = move
        self.push = push

    def at(self, t):
        ks = self.keys
        cur = ks[0]
        prev = ks[0]
        for k in ks:
            if k[0] <= t:
                prev, cur = cur, k
        # cur = latest key whose time <= t; prev = the one before it
        if cur is ks[0] or t < ks[0][0]:
            x, y, z = ks[0][1:]
            since = max(0.0, t - ks[0][0])
        else:
            p = ease_out((t - cur[0]) / self.move)
            x = lerp(prev[1], cur[1], p)
            y = lerp(prev[2], cur[2], p)
            z = lerp(prev[3], cur[3], p)
            since = max(0.0, t - cur[0] - self.move)
        z *= 1 + self.push * since
        return x, y, z


class View:
    """World -> screen transform for one frame."""

    def __init__(self, cx, cy, z, dx=0.0, raw=False):
        self.cx, self.cy, self.z, self.dx = cx, cy, (z if raw else z * VIEW_ZOOM), dx

    def p(self, x, y):
        return ((x - self.cx) * self.z + W / 2 + self.dx, (y - self.cy) * self.z + H * ANCHOR_Y)

    def s(self, v):
        return v * self.z

    def lw(self, mult=1.0):
        return max(2, int(round(LW * mult * self.z)))


# ---------------------------------------------------------------- primitives
def poly(d, v, pts, fill, lw=1.0, outline=True):
    sp = [v.p(*q) for q in pts]
    d.polygon(sp, fill=fill, outline=INK if outline else None, width=v.lw(lw) if outline else 0)


def circle(d, v, x, y, r, fill, lw=1.0, outline=True):
    sx, sy = v.p(x, y)
    rr = v.s(r)
    d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], fill=fill,
              outline=INK if outline else None, width=v.lw(lw) if outline else 0)


def ellipse(d, v, x, y, rx, ry, fill, lw=1.0, outline=True):
    sx, sy = v.p(x, y)
    d.ellipse([sx - v.s(rx), sy - v.s(ry), sx + v.s(rx), sy + v.s(ry)], fill=fill,
              outline=INK if outline else None, width=v.lw(lw) if outline else 0)


def stroke(d, v, pts, color, thick, lw=1.0):
    """Thick ink-outlined stroke with round joints/caps (limbs, ropes, cables)."""
    sp = [v.p(*q) for q in pts]
    t = v.s(thick)
    o = v.lw(lw)
    d.line(sp, fill=INK, width=int(t + 2 * o), joint="curve")
    for (x, y) in (sp[0], sp[-1]):
        r = t / 2 + o
        d.ellipse([x - r, y - r, x + r, y + r], fill=INK)
    d.line(sp, fill=color, width=int(t), joint="curve")
    for (x, y) in (sp[0], sp[-1]):
        r = t / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)


def line(d, v, pts, width=1.0, color=INK):
    d.line([v.p(*q) for q in pts], fill=color, width=v.lw(width), joint="curve")


def rrect_pts(x0, y0, x1, y1, r, n=5):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def shadow(d, v, x, y, rx, a=70):
    ellipse(d, v, x, y, rx, rx * 0.18, (20, 10, 40, a), outline=False)


_font_cache = {}


def font(path, size):
    key = (path, int(size))
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(path, int(size))
    return _font_cache[key]


def text(d, v, x, y, s, size, fill=(255, 255, 255, 255), fontpath=None, stroke_w=0.0, anchor="mm"):
    f = font(fontpath, max(8, v.s(size)))
    d.text(v.p(x, y), s, font=f, fill=fill, anchor=anchor,
           stroke_width=int(v.s(stroke_w)), stroke_fill=INK)


# ---------------------------------------------------------------- transform helper
class Xf:
    """Local transform (translate, scale, rotate) for building rigs."""

    def __init__(self, x, y, s=1.0, rot=0.0, flip=False):
        self.x, self.y, self.s, self.rot, self.flip = x, y, s, math.radians(rot), flip

    def __call__(self, px, py):
        if self.flip:
            px = -px
        c, sn = math.cos(self.rot), math.sin(self.rot)
        rx, ry = px * c - py * sn, px * sn + py * c
        return (self.x + rx * self.s, self.y + ry * self.s)


# ---------------------------------------------------------------- characters
SKINS = [(242, 196, 160, 255), (214, 160, 120, 255), (170, 112, 76, 255), (120, 78, 52, 255)]


class Person:
    """Flat cartoon person. Feet at local (0,0); total height ~ 10 units * s.
    pose: stand | run | lie | cheer | slump | carried | sit
    face: happy | smug | tired | shock | sleep | sick | flat"""

    def __init__(self, skin=0, shirt=(230, 70, 60, 255), shorts=(250, 250, 245, 255),
                 hair=(60, 40, 30, 255), hat=None, hat_color=(40, 40, 50, 255), mustache=False,
                 number=None, long_pants=False, jacket=None, fontpath=None):
        self.skin = SKINS[skin] if isinstance(skin, int) else skin
        self.shirt, self.shorts, self.hair = shirt, shorts, hair
        self.hat, self.hat_color, self.mustache = hat, hat_color, mustache
        self.number, self.long_pants, self.jacket = number, long_pants, jacket
        self.fontpath = fontpath

    def draw(self, d, v, x, y, s=40, pose="stand", face="happy", t=0.0, flip=False,
             rot=0.0, speed=1.0, arm_up=0.0, wobble=0.0, prop=None):
        """prop: optional callable(d, v, hand_xy) drawn in the front hand."""
        X = Xf(x, y, s, rot, flip)
        ph = t * 2 * math.pi * 2.2 * speed
        legc = self.shorts if not self.long_pants else self.shorts
        # joint angles (degrees, 0 = straight down), per pose
        if pose == "run":
            a = math.sin(ph)
            legs = [(35 * a, 15 + 40 * max(0, -a)), (-35 * a, 15 + 40 * max(0, a))]
            arms = [(-45 * a, -70), (45 * a, -70)]
            bob = abs(math.sin(ph)) * 0.35
            lean = 10
        elif pose == "slump":
            a = math.sin(t * 2 * math.pi * 0.9)
            legs = [(12 + 6 * a, 25), (-10 - 6 * a, 30)]
            arms = [(15, -10), (-10, -15)]
            bob = -0.6
            lean = 18 + 6 * a + wobble
        elif pose == "cheer":
            a = math.sin(t * 2 * math.pi * 3)
            legs = [(10, 5), (-10, 5)]
            arms = [(160 + 12 * a, 20), (-160 - 12 * a, -20)]
            bob = abs(a) * 0.3
            lean = 0
        elif pose == "carried":
            a = math.sin(t * 2 * math.pi * 1.6)
            legs = [(20 + 10 * a, 40), (5 - 10 * a, 45)]
            arms = [(95, 0), (-95, 0)]
            bob = 0.0
            lean = 6
        elif pose == "sit":
            legs = [(80, -80), (75, -80)]
            arms = [(30, -40), (-20, -30)]
            bob = -1.6
            lean = 0
        else:  # stand / lie (lie = stand rotated by caller)
            br = math.sin(t * 2 * math.pi * 0.6) * 0.08
            legs = [(6, 0), (-6, 0)]
            arms = [(18 + arm_up, -10), (-18, 10)]
            bob = br
            lean = 0
        if arm_up and pose != "stand":
            arms = [(arms[0][0] + arm_up, arms[0][1]), arms[1]]
        lw = 0.9
        hip = (0, -3.8 + bob * 0.3)
        # lean whole upper body around hip
        L = math.radians(lean)

        def up(px, py):  # rotate upper body around hip
            dx, dy = px - hip[0], py - hip[1]
            return (hip[0] + dx * math.cos(L) - dy * math.sin(L), hip[1] + dx * math.sin(L) + dy * math.cos(L))

        def limb(base, a1, a2, l1, l2, color, thick):
            r1 = math.radians(a1)
            k = (base[0] + math.sin(r1) * l1, base[1] + math.cos(r1) * l1)
            r2 = math.radians(a1 + a2)
            e = (k[0] + math.sin(r2) * l2, k[1] + math.cos(r2) * l2)
            stroke(d, v, [X(*base), X(*k), X(*e)], color, thick * s, lw)
            return e

        shoulder = up(0, -6.7)
        # back arm, back leg
        limb(shoulder, arms[1][0], arms[1][1], 1.9, 1.7, self.skin, 0.62)
        if self.long_pants:
            limb(hip, legs[1][0], legs[1][1], 2.0, 2.0, legc, 0.85)
        else:
            limb(hip, legs[1][0], legs[1][1], 2.0, 2.0, self.skin, 0.7)
        # body
        body = [up(*q) for q in rrect_pts(-1.35, -7.3, 1.35, -3.3, 0.7)]
        poly(d, v, [X(*q) for q in body], self.jacket or self.shirt, lw)
        if self.jacket:  # shirt front strip + tie
            strip = [up(*q) for q in [(-0.35, -7.25), (0.35, -7.25), (0.2, -4.5), (-0.2, -4.5)]]
            poly(d, v, [X(*q) for q in strip], (250, 250, 245, 255), 0.6)
            tie = [up(*q) for q in [(-0.15, -7.0), (0.15, -7.0), (0.22, -5.4), (0, -5.1), (-0.22, -5.4)]]
            poly(d, v, [X(*q) for q in tie], (160, 30, 40, 255), 0.5)
        shorts = [up(*q) for q in rrect_pts(-1.4, -4.4, 1.4, -2.9, 0.35)]
        poly(d, v, [X(*q) for q in shorts], self.shorts, lw)
        if self.number and abs(rot) < 30:
            c = X(*up(0, -5.6))
            bib = [X(*up(*q)) for q in [(-0.85, -6.3), (0.85, -6.3), (0.85, -4.9), (-0.85, -4.9)]]
            d.polygon([v.p(*q) for q in bib], fill=(250, 248, 235, 255), outline=INK, width=v.lw(0.5))
            text(d, v, c[0], c[1], str(self.number), 0.95 * s, (20, 20, 30, 255), self.fontpath)
        # front leg
        if self.long_pants:
            limb(hip, legs[0][0], legs[0][1], 2.0, 2.0, legc, 0.85)
        else:
            limb(hip, legs[0][0], legs[0][1], 2.0, 2.0, self.skin, 0.7)
        # head
        hc = up(0, -8.75)
        hx, hy = X(*hc)
        circle(d, v, hx, hy, 1.55 * s, self.skin, lw)
        self._face(d, v, X, hc, s, face, t)
        hand = limb(shoulder, arms[0][0], arms[0][1], 1.9, 1.7, self.skin, 0.62)
        if prop:
            prop(d, v, X(*hand))

    def _face(self, d, v, X, hc, s, face, t):
        f = -1 if False else 1
        ex = [(hc[0] - 0.55, hc[1] - 0.2), (hc[0] + 0.55, hc[1] - 0.2)]
        # hair / hats
        hx, hy = X(*hc)
        if self.hat == "cap":
            pts = [X(hc[0] + 1.55 * math.cos(a), hc[1] - 0.15 + 1.55 * math.sin(a))
                   for a in [math.pi + i * math.pi / 10 for i in range(11)]]
            pts += [X(hc[0] + 2.4, hc[1] - 0.15), X(hc[0] + 2.4, hc[1] + 0.15), X(hc[0] - 1.55, hc[1] + 0.05)]
            poly(d, v, pts, self.hat_color, 0.8)
        elif self.hat in ("bowler", "top"):
            hgt = 1.1 if self.hat == "bowler" else 2.0
            brim = [X(hc[0] - 2.0, hc[1] - 1.15), X(hc[0] + 2.0, hc[1] - 1.15),
                    X(hc[0] + 2.0, hc[1] - 0.8), X(hc[0] - 2.0, hc[1] - 0.8)]
            crown = [X(*q) for q in rrect_pts(hc[0] - 1.25, hc[1] - 1.1 - hgt, hc[0] + 1.25, hc[1] - 0.95,
                                              0.6 if self.hat == "bowler" else 0.15)]
            poly(d, v, crown, self.hat_color, 0.8)
            poly(d, v, brim, self.hat_color, 0.8)
        else:
            pts = [X(hc[0] + 1.6 * math.cos(a), hc[1] + 1.6 * math.sin(a))
                   for a in [math.pi * 1.05 + i * math.pi * 0.9 / 10 for i in range(11)]]
            pts += [X(hc[0] + 0.8, hc[1] - 0.9), X(hc[0] - 0.6, hc[1] - 0.6)]
            poly(d, v, pts, self.hair, 0.8)
        blink = (t % 3.1) < 0.12
        for (x, y) in ex:
            px, py = X(x, y)
            if face == "sleep" or (blink and face not in ("shock",)):
                line(d, v, [X(x - 0.3, y), X(x + 0.3, y)], 0.8)
            elif face == "shock":
                circle(d, v, px, py, 0.42 * s, (255, 255, 255, 255), 0.6)
                circle(d, v, px, py, 0.14 * s, INK, 0, outline=False)
            elif face in ("tired", "sick"):
                circle(d, v, px, py, 0.3 * s, (255, 255, 255, 255), 0.6)
                circle(d, v, px, py + 0.08 * s, 0.13 * s, INK, 0, outline=False)
                line(d, v, [X(x - 0.38, y - 0.05), X(x + 0.38, y - 0.05)], 0.9)  # heavy lid
            else:
                circle(d, v, px, py, 0.17 * s, INK, 0, outline=False)
        if face == "smug":
            line(d, v, [X(hc[0] - 0.9, hc[1] - 0.75), X(hc[0] - 0.2, hc[1] - 0.6)], 0.7)
            line(d, v, [X(hc[0] + 0.2, hc[1] - 0.6), X(hc[0] + 0.9, hc[1] - 0.75)], 0.7)
        # mouth
        my = hc[1] + 0.65
        if face in ("happy", "smug"):
            pts = [X(hc[0] - 0.55 + 1.1 * i / 8, my + 0.35 * math.sin(math.pi * i / 8)) for i in range(9)]
            line(d, v, pts, 0.8)
        elif face == "shock":
            mx, myy = X(hc[0], my + 0.15)
            ellipse(d, v, mx, myy, 0.3 * s, 0.42 * s, (90, 20, 30, 255), 0.6)
        elif face == "tired":
            mx, myy = X(hc[0], my + 0.1)
            ellipse(d, v, mx, myy, 0.32 * s, 0.22 * s, (90, 20, 30, 255), 0.6)
        elif face == "sick":
            pts = [X(hc[0] - 0.5 + 1.0 * i / 8, my + 0.12 * math.sin(math.pi * i * 1.0)) for i in range(9)]
            line(d, v, pts, 0.8)
        elif face == "sleep":
            mx, myy = X(hc[0], my + 0.1)
            ellipse(d, v, mx, myy, 0.18 * s, 0.14 * s, (90, 20, 30, 255), 0.5)
        else:
            line(d, v, [X(hc[0] - 0.4, my), X(hc[0] + 0.4, my)], 0.8)
        if self.mustache:
            pts = [X(hc[0] - 0.75, my - 0.05), X(hc[0], my - 0.4), X(hc[0] + 0.75, my - 0.05),
                   X(hc[0] + 0.3, my - 0.15), X(hc[0], my - 0.05), X(hc[0] - 0.3, my - 0.15)]
            poly(d, v, pts, self.hair, 0.5)
        if face == "sick":  # green cheeks
            for sx in (-0.95, 0.95):
                cx, cy = X(hc[0] + sx, hc[1] + 0.35)
                ellipse(d, v, cx, cy, 0.35 * s, 0.22 * s, (120, 200, 90, 160), outline=False)


# ---------------------------------------------------------------- props / fx
def car_1904(d, v, x, y, s=40, t=0.0, moving=True, broken=False, color=(200, 40, 45, 255), driver=None, flip=False):
    """Open early-1900s motor car; wheels at ground y."""
    X = Xf(x, y, s, 0, flip)
    shake = math.sin(t * 40) * 0.06 if moving and not broken else 0.0
    body = [(-4.2, -2.8 + shake), (3.6, -2.8 + shake), (4.2, -1.6 + shake), (4.2, -0.9 + shake), (-4.4, -0.9 + shake), (-4.4, -2.2 + shake)]
    if driver:
        driver(X)
    poly(d, v, [X(*q) for q in body], color, 0.9)
    seat = [(-4.2, -2.8 + shake), (-4.2, -4.4 + shake), (-2.4, -4.4 + shake), (-2.0, -2.8 + shake)]
    poly(d, v, [X(*q) for q in seat], (90, 50, 30, 255), 0.8)
    hood = [(1.6, -2.8 + shake), (3.6, -2.8 + shake), (4.2, -1.6 + shake), (1.6, -1.6 + shake)]
    poly(d, v, [X(*q) for q in hood], (230, 190, 70, 255), 0.7)
    stroke(d, v, [X(0.4, -2.8 + shake), X(0.9, -4.0 + shake)], (60, 60, 60, 255), 0.18 * s, 0.6)
    circle(d, v, *X(0.95, -4.1 + shake), 0.5 * s, (50, 50, 55, 255), 0.6)
    lamp = X(4.3, -2.3 + shake)
    circle(d, v, lamp[0], lamp[1], 0.38 * s, (250, 230, 140, 255), 0.6)
    rot = t * 8 if moving and not broken else 0
    for wx in (-2.6, 2.4):
        c = X(wx, -1.25)
        circle(d, v, c[0], c[1], 1.25 * s, (40, 35, 40, 255), 0.9)
        circle(d, v, c[0], c[1], 0.95 * s, (235, 215, 170, 255), 0.6)
        for k in range(6):
            a = rot + k * math.pi / 3
            line(d, v, [c, (c[0] + math.cos(a) * 0.9 * s, c[1] + math.sin(a) * 0.9 * s)], 0.5)
        circle(d, v, c[0], c[1], 0.22 * s, (40, 35, 40, 255), 0.4)


def dog(d, v, x, y, s=30, t=0.0, flip=False, color=(150, 100, 60, 255)):
    X = Xf(x, y, s, 0, flip)
    ph = t * 2 * math.pi * 3.2
    a = math.sin(ph)
    for (lx, off) in ((-1.4, 0), (1.3, math.pi)):
        sw = math.sin(ph + off) * 0.6
        stroke(d, v, [X(lx, -1.6), X(lx + sw, -0.1)], color, 0.45 * s, 0.7)
    body = rrect_pts(-2.2, -3.0 + a * 0.1, 2.0, -1.4 + a * 0.1, 0.7)
    poly(d, v, [X(*q) for q in body], color, 0.9)
    stroke(d, v, [X(-2.1, -2.6), X(-3.0, -3.6 + a * 0.3)], color, 0.3 * s, 0.6)  # tail
    hc = X(2.4, -3.4 + a * 0.1)
    circle(d, v, hc[0], hc[1], 1.05 * s, color, 0.9)
    ear = [X(1.9, -4.2), X(2.2, -5.0), X(2.6, -4.1)]
    poly(d, v, ear, (110, 70, 40, 255), 0.6)
    snout = [X(2.9, -3.6), X(4.1, -3.3), X(4.1, -2.8), X(2.9, -2.9)]
    poly(d, v, snout, color, 0.7)
    circle(d, v, *X(4.15, -3.2), 0.18 * s, INK, 0, outline=False)
    circle(d, v, *X(2.7, -3.75), 0.14 * s, INK, 0, outline=False)
    # angry open mouth + teeth
    mouth = [X(3.0, -2.9), X(4.0, -2.75), X(3.4, -2.35 - 0.2 * abs(a))]
    poly(d, v, mouth, (130, 30, 40, 255), 0.5)
    line(d, v, [X(2.45, -4.05), X(3.0, -3.85)], 0.8)  # angry brow


def apple_tree(d, v, x, y, s=60, seed=1, apples=True):
    X = Xf(x, y, s)
    trunk = [(-0.5, 0), (0.5, 0), (0.35, -4.0), (1.4, -5.2), (1.1, -5.5), (0.1, -4.5),
             (-0.9, -5.6), (-1.2, -5.3), (-0.35, -4.0)]
    poly(d, v, [X(*q) for q in trunk], (110, 72, 45, 255), 0.9)
    rnd = random.Random(seed)
    blobs = [(-2.0, -6.0, 2.0), (1.6, -6.2, 2.1), (0, -7.6, 2.3), (-0.4, -5.6, 1.8), (2.6, -5.0, 1.4), (-2.8, -4.9, 1.3)]
    for (bx, by, br) in blobs:
        c = X(bx, by)
        circle(d, v, c[0], c[1], br * s, (70, 150, 60, 255), 0.9)
    for (bx, by, br) in blobs:  # light blobs, no outline
        c = X(bx - br * 0.25, by - br * 0.3)
        circle(d, v, c[0], c[1], br * 0.55 * s, (110, 185, 80, 255), outline=False)
    if apples:
        for i in range(12):
            bx, by, br = blobs[i % len(blobs)]
            ax = bx + rnd.uniform(-br * 0.7, br * 0.7)
            ay = by + rnd.uniform(-br * 0.6, br * 0.6)
            c = X(ax, ay)
            circle(d, v, c[0], c[1], 0.32 * s, (215, 45, 45, 255), 0.6)


def bottle(d, v, x, y, s=30, color=(90, 160, 90, 255), label="", fontpath=None, skull=False, rot=0.0):
    X = Xf(x, y, s, rot)
    body = rrect_pts(-1.0, -3.2, 1.0, 0, 0.35) + []
    poly(d, v, [X(*q) for q in body], color, 0.8)
    neck = [(-0.35, -3.2), (0.35, -3.2), (0.35, -4.4), (-0.35, -4.4)]
    poly(d, v, [X(*q) for q in neck], color, 0.7)
    cork = [(-0.3, -4.4), (0.3, -4.4), (0.25, -4.9), (-0.25, -4.9)]
    poly(d, v, [X(*q) for q in cork], (180, 130, 80, 255), 0.6)
    lab = [(-0.95, -2.5), (0.95, -2.5), (0.95, -0.8), (-0.95, -0.8)]
    poly(d, v, [X(*q) for q in lab], (245, 238, 215, 255), 0.6)
    c = X(0, -1.65)
    if skull:
        circle(d, v, c[0], c[1] - 0.1 * s, 0.45 * s, (255, 255, 255, 255), 0.5)
        circle(d, v, c[0] - 0.17 * s, c[1] - 0.12 * s, 0.1 * s, INK, outline=False)
        circle(d, v, c[0] + 0.17 * s, c[1] - 0.12 * s, 0.1 * s, INK, outline=False)
        line(d, v, [(c[0] - 0.5 * s, c[1] + 0.45 * s), (c[0] + 0.5 * s, c[1] + 0.2 * s)], 0.6)
        line(d, v, [(c[0] - 0.5 * s, c[1] + 0.2 * s), (c[0] + 0.5 * s, c[1] + 0.45 * s)], 0.6)
    elif label:
        text(d, v, c[0], c[1], label, 0.42 * s, (30, 20, 30, 255), fontpath)


def sign(d, v, x, y, s, label, fontpath, board=(240, 225, 180, 255), w=6.0, h=2.2, post=True, size=1.0):
    X = Xf(x, y, s)
    if post:
        stroke(d, v, [X(0, 0), X(0, -h - 2.2)], (120, 80, 50, 255), 0.35 * s, 0.7)
    bd = rrect_pts(-w / 2, -h - 2.4, w / 2, -2.2 if post else 0, 0.3)
    if not post:
        bd = rrect_pts(-w / 2, -h, w / 2, 0, 0.3)
    poly(d, v, [X(*q) for q in bd], board, 0.9)
    c = X(0, (-h / 2 - 2.3) if post else -h / 2)
    text(d, v, c[0], c[1], label, 1.0 * s * size, (40, 25, 25, 255), fontpath)


def battery(d, v, x, y, s=40, t=0.0, spark=True, fontpath=None):
    X = Xf(x, y, s)
    box = rrect_pts(-3, -4, 3, 0, 0.3)
    poly(d, v, [X(*q) for q in box], (50, 55, 70, 255), 0.9)
    top = [(-3, -4), (3, -4), (3, -3.3), (-3, -3.3)]
    poly(d, v, [X(*q) for q in top], (230, 190, 50, 255), 0.7)
    for tx, col in ((-1.8, (220, 50, 50, 255)), (1.8, (40, 40, 45, 255))):
        tb = [(tx - 0.45, -4), (tx + 0.45, -4), (tx + 0.45, -4.6), (tx - 0.45, -4.6)]
        poly(d, v, [X(*q) for q in tb], col, 0.6)
    c = X(0, -1.8)
    text(d, v, c[0], c[1], "+   -", 1.3 * s, (240, 240, 240, 255), fontpath)


def bolt(d, v, x, y, s, seed=0, color=(255, 236, 90, 255)):
    rnd = random.Random(seed)
    pts = [(0, 0)]
    for i in range(5):
        pts.append((pts[-1][0] + rnd.uniform(-0.8, 0.8), pts[-1][1] - 1.0))
    X = Xf(x, y, s)
    stroke(d, v, [X(*q) for q in pts], color, 0.35 * s, 0.6)


def spark_burst(d, v, x, y, s, t, color=(255, 230, 80, 255), n=8):
    for k in range(n):
        a = k * 2 * math.pi / n + t * 3
        r0, r1 = 0.6 * s, (1.4 + 0.4 * math.sin(t * 20 + k)) * s
        line(d, v, [(x + math.cos(a) * r0 / v.z * v.z, y + math.sin(a) * r0),
                    (x + math.cos(a) * r1, y + math.sin(a) * r1)], 1.6, color)


def star(pts_c, r1, r2, n=5, rot=-90):
    cx, cy = pts_c
    out = []
    for i in range(n * 2):
        r = r1 if i % 2 == 0 else r2
        a = math.radians(rot + i * 180 / n)
        out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def puff(d, v, x, y, r, a=200, color=(235, 220, 190)):
    for (ox, oy, k) in ((0, 0, 1.0), (-0.7, 0.2, 0.7), (0.7, 0.15, 0.75), (0.1, -0.45, 0.65)):
        circle(d, v, x + ox * r, y + oy * r, r * k, color + (a,), 0.6)


def speech(d, v, x, y, s, msg, fontpath, tail=(-1, 1)):
    f = font(fontpath, v.s(s))
    sx, sy = v.p(x, y)
    bb = d.textbbox((sx, sy), msg, font=f, anchor="mm")
    pad = v.s(s * 0.45)
    box = [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad]
    tip = [(sx + tail[0] * v.s(s * 0.6), box[3] - 2), (sx + tail[0] * v.s(s * 0.2), box[3] - 2),
           (sx + tail[0] * v.s(s * 1.4), box[3] + v.s(s * 1.0) * tail[1])]
    d.polygon(tip, fill=(255, 255, 255, 255), outline=INK, width=v.lw(0.9))
    d.rounded_rectangle(box, radius=v.s(s * 0.5), fill=(255, 255, 255, 255), outline=INK, width=v.lw(0.9))
    d.polygon([(tip[0][0] + 3, tip[0][1] - 4), (tip[1][0] - 3, tip[1][1] - 4), tip[2]], fill=(255, 255, 255, 255))
    d.text((sx, sy), msg, font=f, fill=(25, 20, 30, 255), anchor="mm")


def sweat(d, v, x, y, s, t, n=3):
    for k in range(n):
        ph = (t * 1.6 + k / n) % 1.0
        px = x + (k - 1) * s * 0.9
        py = y + ph * s * 2.2
        a = int(255 * (1 - ph))
        pts = [(px, py - s * 0.45), (px + s * 0.25, py), (px, py + s * 0.2), (px - s * 0.25, py)]
        d.polygon([v.p(*q) for q in pts], fill=(140, 200, 255, a), outline=(24, 18, 30, a), width=v.lw(0.5))


def zzz(d, v, x, y, s, t, fontpath):
    for k in range(3):
        ph = (t * 0.6 + k / 3) % 1.0
        a = int(255 * min(1, 2 * (1 - ph)))
        text(d, v, x + ph * s * 3 + k * 0.2 * s, y - ph * s * 4, "Z", s * (0.8 + 0.5 * ph),
             (255, 255, 255, a), fontpath, stroke_w=s * 0.08)


def stink(d, v, x, y, s, t):
    for k in range(3):
        ph = (t * 0.9 + k / 3) % 1.0
        a = int(220 * (1 - ph))
        pts = [(x + (k - 1) * s + math.sin(ph * 6 + j * 0.9) * s * 0.3, y - ph * s * 2 - j * s * 0.3) for j in range(6)]
        d.line([v.p(*q) for q in pts], fill=(120, 190, 70, a), width=v.lw(1.6), joint="curve")


def speed_lines(d, v, x, y, s, t, n=6, direction=-1):
    rnd = random.Random(int(t * 15))
    for k in range(n):
        yy = y + (k - n / 2) * s * 0.7 + rnd.uniform(-s * 0.2, s * 0.2)
        xx = x + direction * rnd.uniform(0, s)
        line(d, v, [(xx, yy), (xx + direction * s * rnd.uniform(1.5, 3.0), yy)], 1.0, (255, 255, 255, 220))


def confetti(d, v, x, y, s, t, seed=3, n=40):
    rnd = random.Random(seed)
    cols = [(255, 90, 90), (255, 210, 60), (90, 180, 255), (120, 220, 120), (230, 120, 255)]
    for i in range(n):
        vx = rnd.uniform(-1, 1) * s * 6
        vy = rnd.uniform(-1.6, -0.6) * s * 8
        px = x + vx * t
        py = y + vy * t + 0.5 * s * 30 * t * t
        sz = s * rnd.uniform(0.2, 0.35)
        a = rnd.uniform(0, 6) + t * 8
        c = cols[i % len(cols)]
        pts = [(px + math.cos(a) * sz, py + math.sin(a) * sz * 0.5), (px - math.sin(a) * sz * 0.5, py + math.cos(a) * sz),
               (px - math.cos(a) * sz, py - math.sin(a) * sz * 0.5), (px + math.sin(a) * sz * 0.5, py - math.cos(a) * sz)]
        d.polygon([v.p(*q) for q in pts], fill=c + (255,))


# ---------------------------------------------------------------- environments
LIGHTS = {
    # sky top, sky bottom, grade multiply (r,g,b), grade add, sun color
    "noon": ((95, 170, 240), (200, 230, 250), (1.04, 1.0, 0.94), (6, 2, -4), (255, 240, 170)),
    "hot": ((120, 180, 240), (250, 225, 170), (1.08, 0.99, 0.86), (12, 4, -10), (255, 225, 120)),
    "afternoon": ((110, 160, 230), (250, 210, 160), (1.06, 0.97, 0.88), (10, 0, -8), (255, 210, 120)),
    "sunset": ((70, 80, 170), (250, 150, 100), (1.08, 0.9, 0.85), (14, -2, 4), (255, 170, 90)),
    "night": ((20, 25, 70), (60, 70, 150), (0.75, 0.82, 1.08), (-6, 0, 22), (230, 235, 255)),
}


def sky_layer(light, w=int(W * 2.2), h=int(H * 1.5), seed=1, hills=True, sun=True, blur=6):
    top, bot, _, _, sunc = LIGHTS[light]
    img = Image.new("RGB", (w, h))
    px = Image.linear_gradient("L").resize((w, h))
    a = Image.new("RGB", (w, h), top)
    b = Image.new("RGB", (w, h), bot)
    img = Image.composite(b, a, px)
    d = ImageDraw.Draw(img, "RGBA")
    rnd = random.Random(seed)
    if light == "night":
        for _ in range(140):
            x, y = rnd.uniform(0, w), rnd.uniform(0, h * 0.55)
            r = rnd.uniform(1.5, 4)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 240, rnd.randint(120, 255)))
    if sun:
        sx, sy = w * 0.72, h * (0.22 if light != "sunset" else 0.5)
        for k, a_ in ((260, 40), (190, 70), (130, 255)):
            d.ellipse([sx - k, sy - k, sx + k, sy + k], fill=sunc + (a_,))
    for _ in range(7):  # painted clouds
        cx, cy = rnd.uniform(0, w), rnd.uniform(h * 0.08, h * 0.4)
        cc = (255, 255, 255, 200) if light != "night" else (120, 130, 190, 120)
        if light == "sunset":
            cc = (255, 200, 170, 210)
        for k in range(5):
            r = rnd.uniform(70, 150)
            d.ellipse([cx + k * 90 - r, cy - r * 0.6, cx + k * 90 + r, cy + r * 0.6], fill=cc)
    if hills:
        hy = h * 0.62
        cols = [(150, 175, 120), (120, 150, 95), (95, 125, 80)]
        if light == "night":
            cols = [(50, 60, 110), (40, 48, 95), (30, 38, 80)]
        if light == "sunset":
            cols = [(170, 120, 120), (140, 100, 105), (110, 80, 95)]
        for li, col in enumerate(cols):
            pts = [(0, h)]
            ph = rnd.uniform(0, 6)
            for i in range(0, w + 40, 40):
                y = hy + li * 60 - 90 * math.sin(i / (420 - li * 70) + ph) - 40 * math.sin(i / 130 + ph * 2)
                pts.append((i, y))
            pts.append((w, h))
            d.polygon(pts, fill=col + (255,), outline=(40, 30, 50, 255), width=4)
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    return img


def ground(d, v, light, horizon=1500, road=True, grass=(120, 170, 80), dirt=(214, 176, 120), seed=2, fence=True):
    if light == "night":
        grass, dirt = (55, 80, 90), (90, 85, 110)
    if light == "sunset":
        grass, dirt = (130, 140, 80), (210, 150, 110)
    x0, x1 = v.cx - W / v.z, v.cx + W / v.z
    poly(d, v, [(x0, horizon), (x1, horizon), (x1, 6000), (x0, 6000)], grass + (255,), 1.0)
    if road:
        poly(d, v, [(x0, horizon + 260), (x1, horizon + 260), (x1, horizon + 760), (x0, horizon + 760)], dirt + (255,), 1.0)
        rnd = random.Random(seed)
        k0 = int(x0 // 180) - 1
        for k in range(k0, k0 + int((x1 - x0) // 180) + 3):
            r2 = random.Random(k * 7 + seed)
            px = k * 180 + r2.uniform(0, 120)
            py = horizon + 300 + r2.uniform(0, 420)
            ellipse(d, v, px, py, r2.uniform(14, 34), r2.uniform(5, 10), tuple(max(0, c - 30) for c in dirt) + (255,), outline=False)
    if fence:
        k0 = int(x0 // 320) - 1
        rail = []
        for k in range(k0, k0 + int((x1 - x0) // 320) + 3):
            px = k * 320
            poly(d, v, rrect_pts(px - 14, horizon + 40, px + 14, horizon + 200, 4, 2), (230, 225, 210, 255), 0.7)
        line(d, v, [(x0, horizon + 80), (x1, horizon + 80)], 1.0)
        line(d, v, [(x0, horizon + 140), (x1, horizon + 140)], 1.0)
    # grass tufts
    k0 = int(x0 // 140) - 1
    for k in range(k0, k0 + int((x1 - x0) // 140) + 3):
        r2 = random.Random(k * 13 + seed)
        px, py = k * 140 + r2.uniform(0, 80), horizon + (1040 if road else 400) + r2.uniform(0, 500)
        gc = tuple(max(0, c - 35) for c in grass) + (255,)
        for j in (-1, 0, 1):
            line(d, v, [(px + j * 10, py), (px + j * 22, py - 36)], 1.2, gc)


def stadium(d, v, light, horizon=1500, banner="", fontpath=None, crowd_t=None, seed=5):
    """Wooden grandstand with a crowd behind the finish line."""
    x0, x1 = v.cx - W / v.z - 200, v.cx + W / v.z + 200
    top = horizon - 700
    poly(d, v, [(x0, top), (x1, top), (x1, horizon + 40), (x0, horizon + 40)], (165, 110, 70, 255), 1.0)
    for r in range(6):
        y = top + 80 + r * 105
        line(d, v, [(x0, y), (x1, y)], 0.9)
    poly(d, v, [(x0, top - 120), (x1, top - 120), (x1, top), (x0, top)], (235, 235, 225, 255), 1.0)
    k0 = int(x0 // 200)
    for k in range(k0, k0 + int((x1 - x0) // 200) + 2):  # bunting
        px = k * 200
        c = [(220, 60, 60, 255), (250, 250, 250, 255), (60, 90, 200, 255)][k % 3]
        poly(d, v, [(px, top - 120), (px + 200, top - 120), (px + 100, top - 40)], c, 0.7)
    # crowd heads
    rnd = random.Random(seed)
    cols = [(240, 200, 160), (200, 150, 110), (150, 100, 70), (110, 70, 50)]
    shirts = [(200, 60, 60), (60, 90, 170), (230, 200, 80), (80, 150, 90), (240, 240, 235), (140, 80, 150)]
    k0 = int(x0 // 70)
    for r in range(6):
        for k in range(k0, k0 + int((x1 - x0) // 70) + 2):
            r2 = random.Random(k * 31 + r * 7 + seed)
            px = k * 70 + (r % 2) * 35 + r2.uniform(-8, 8)
            py = top + 60 + r * 105
            jump = 0
            if crowd_t is not None:
                jump = abs(math.sin(crowd_t * 7 + r2.uniform(0, 6))) * 18
            poly(d, v, rrect_pts(px - 26, py - jump + 10, px + 26, py - jump + 70, 12, 2), shirts[r2.randrange(6)] + (255,), 0.6)
            circle(d, v, px, py - jump, 24, cols[r2.randrange(4)] + (255,), 0.6)
            if r2.random() < 0.3:  # straw boater hats
                poly(d, v, [(px - 34, py - jump - 16), (px + 34, py - jump - 16), (px + 22, py - jump - 30), (px - 22, py - jump - 30)],
                     (235, 210, 140, 255), 0.5)
    if banner:
        c = (v.cx, top - 300)
        poly(d, v, rrect_pts(c[0] - 520, c[1] - 110, c[0] + 520, c[1] + 110, 20), (250, 240, 210, 255), 1.2)
        text(d, v, c[0], c[1], banner, 130, (170, 30, 40, 255), fontpath)


def finish_tape(d, v, x, horizon=1500, broken=0.0, t=0.0):
    for px in (x - 700, x + 700):
        stroke(d, v, [(px, horizon + 900), (px, horizon + 100)], (245, 245, 245, 255), 30, 0.8)
    if broken <= 0:
        line(d, v, [(x - 700, horizon + 260), (x + 700, horizon + 260)], 2.4, (230, 40, 40, 255))
    else:
        k = min(1.0, broken)
        line(d, v, [(x - 700, horizon + 260), (x - 120 - 200 * k, horizon + 300 + 300 * k)], 2.4, (230, 40, 40, 255))
        line(d, v, [(x + 700, horizon + 260), (x + 120 + 200 * k, horizon + 300 + 300 * k)], 2.4, (230, 40, 40, 255))


# ---------------------------------------------------------------- grade / finish
def make_grade_luts(light):
    _, _, mul, add, _ = LIGHTS[light]
    luts = []
    for ch in range(3):
        lut = []
        for i in range(256):
            x = i / 255.0
            x = x * x * (3 - 2 * x) * 0.35 + x * 0.65   # gentle S-curve for punchy contrast
            val = x * 255 * mul[ch] + add[ch]
            lut.append(int(max(0, min(255, val))))
        luts += lut
    return luts


def vignette(w=W, h=H, strength=0.32):
    g = Image.radial_gradient("L").resize((w, int(h * 1.0)))
    g = g.point(lambda p: int(255 - strength * 255 * (p / 255) ** 1.6))
    return Image.merge("RGB", (g, g, g))


def grain(w=W, h=H, seed=9, amt=10):
    import numpy as np
    rng = np.random.default_rng(seed)
    n = (255 - rng.integers(0, amt, size=(h // 2, w // 2), dtype=np.uint8)).astype("uint8")
    img = Image.fromarray(n, "L").resize((w, h), Image.BILINEAR)
    return Image.merge("RGB", (img, img, img))
