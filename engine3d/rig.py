"""2D cartoon character rig drawn with Pillow, used as a billboard in the 3D scene.

Look: big round head, dot eyes, simple brows and mouth, thick ink outlines,
flat-colour clothes, two-bone limbs (upper/lower arm, thigh/shin) with
rounded joints. Poses are angle dicts; actions are functions of time that
return poses, so walking, laughing, prying, sneaking etc. are real cycles.

Canvas units: 1.0 = canvas height. Feet touch FOOT_Y. Angles in degrees,
0 = limb hanging straight down, positive = swung toward the facing side.
"""
import math
from PIL import Image, ImageDraw

INK = (24, 19, 33, 255)
FOOT_Y = 0.03
SKIN = [(246, 214, 182), (224, 178, 140), (190, 140, 100), (150, 104, 72), (112, 76, 54)]


def _rad(a):
    return math.radians(a)


class Look:
    def __init__(self, skin=0, top=(60, 120, 70), top2=None, legs=(70, 60, 55), shoes=(45, 35, 30), hat=None,
                 hat_col=(35, 30, 35), beard=None, coat=False, apron=False, stripes=None, width=1.0, hair=(60, 40, 30),
                 bald=False, buttons=None, scarf=None, height=1.0, hair_style="short", dress=None, glasses=False):
        self.skin = SKIN[skin] if isinstance(skin, int) else skin
        self.__dict__.update(top=top, top2=top2 or tuple(int(c * 0.82) for c in top), legs=legs, shoes=shoes, hat=hat,
                             hat_col=hat_col, beard=beard, coat=coat, apron=apron, stripes=stripes, width=width,
                             hair=hair, bald=bald, buttons=buttons, scarf=scarf, height=height, hair_style=hair_style,
                             dress=dress, glasses=glasses)


# ------------------------------------------------------------------ poses
BASE = dict(lean=0.0, bob=0.0, crouch=0.0, head=0.0, ua_f=8, la_f=14, ua_b=-6, la_b=10, th_f=0, sh_f=0, th_b=0, sh_b=0,
            face="smile", brows=0.0, eyes="dot", look=0.0, talk=0.0, blink=0.0, hand_f=None, hand_b=None, mouth_open=0.0,
            squash=1.0, blush=0.0, sweat=0.0, shake=0.0)


def pose(**kw):
    p = dict(BASE); p.update(kw); return p


def mix(a, b, k):
    """Blend two poses (numeric keys interpolate, discrete keys switch at k>=0.5)."""
    k = max(0.0, min(1.0, k))
    out = {}
    for key in a:
        va, vb = a[key], b.get(key, a[key])
        if isinstance(va, (int, float)) and isinstance(vb, (int, float)) and not isinstance(va, bool):
            out[key] = va + (vb - va) * k
        else:
            out[key] = vb if k >= 0.5 else va
    return out


def ease(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def blink_at(t, seed=0.0):
    ph = (t + seed * 1.7) % 3.3
    return 1.0 if ph < 0.11 else 0.0


# action library: each returns a pose for local time t (seconds)
def idle(t, seed=0.0, **kw):
    b = math.sin(t * 2.1 + seed) * 0.004
    p = pose(bob=b, ua_f=6 + 3 * math.sin(t * 1.3 + seed), ua_b=-5 + 3 * math.sin(t * 1.1 + seed + 1), head=2 * math.sin(t * 0.9 + seed),
             blink=blink_at(t, seed))
    p.update(kw); return p


def walk(t, speed=1.0, seed=0.0, **kw):
    ph = t * 2 * math.pi * 1.6 * speed + seed
    s = math.sin(ph)
    p = pose(th_f=28 * s, sh_f=-20 * max(0, -math.cos(ph)) - 5, th_b=-28 * s, sh_b=-20 * max(0, math.cos(ph)) - 5,
             ua_f=-24 * s, la_f=22, ua_b=24 * s, la_b=22, bob=0.012 * abs(math.cos(ph)), lean=4, blink=blink_at(t, seed))
    p.update(kw); return p


def run(t, seed=0.0, **kw):
    ph = t * 2 * math.pi * 2.6 + seed
    s = math.sin(ph)
    p = pose(th_f=48 * s, sh_f=-55 * max(0, -math.cos(ph)) - 10, th_b=-48 * s, sh_b=-55 * max(0, math.cos(ph)) - 10,
             ua_f=-50 * s, la_f=80, ua_b=50 * s, la_b=80, bob=0.02 * abs(math.cos(ph)), lean=12, blink=blink_at(t, seed))
    p.update(kw); return p


def laugh(t, seed=0.0, **kw):
    sh = math.sin(t * 2 * math.pi * 5.5)
    p = pose(lean=-10 + 3 * sh, head=-14 + 5 * sh, bob=0.006 * abs(sh), ua_f=25, la_f=95, ua_b=20, la_b=95, face="laugh",
             eyes="happy", brows=0.4, blush=0.8, mouth_open=1.0)
    p.update(kw); return p


def point(t, seed=0.0, up=20, **kw):
    p = idle(t, seed)
    p.update(ua_f=95 + up, la_f=8, hand_f="point")
    p.update(kw); return p


def shrug(t, seed=0.0, **kw):
    k = ease(min(1, t / 0.3))
    p = mix(idle(t, seed), pose(ua_f=-35, la_f=120, ua_b=-35, la_b=120, head=8, brows=0.6, face="smirk", lean=-3), k)
    p.update(kw); return p


def arms_crossed(t, seed=0.0, **kw):
    p = idle(t, seed)
    p.update(ua_f=25, la_f=115, ua_b=25, la_b=115)
    p.update(kw); return p


def carry(t, seed=0.0, walking=True, **kw):
    p = walk(t, 0.8, seed) if walking else idle(t, seed)
    p.update(ua_f=55, la_f=30, ua_b=50, la_b=30, lean=-4)
    p.update(kw); return p


def pry(t, seed=0.0, **kw):
    c = 0.5 + 0.5 * math.sin(t * 2 * math.pi * 1.4)
    p = pose(lean=-6 - 14 * c, crouch=0.03, ua_f=70 + 30 * c, la_f=30 + 20 * c, ua_b=60 + 30 * c, la_b=40, th_f=25, sh_f=-30,
             th_b=-20, sh_b=-5, face="grit", brows=-0.4, blink=blink_at(t, seed))
    p.update(kw); return p


def sneak(t, seed=0.0, **kw):
    ph = t * 2 * math.pi * 0.9 + seed
    s = math.sin(ph)
    p = pose(crouch=0.05, lean=18, th_f=35 + 15 * s, sh_f=-55, th_b=10 - 15 * s, sh_b=-45, ua_f=110, la_f=-30, ua_b=40, la_b=70,
             head=-6, face="o", brows=0.5, look=0.3, bob=0.006 * abs(math.cos(ph)))
    p.update(kw); return p


def cheer(t, seed=0.0, **kw):
    s = math.sin(t * 2 * math.pi * 2.5 + seed)
    p = pose(ua_f=170 + 10 * s, la_f=-10, ua_b=140 - 10 * s, la_b=-20, bob=0.012 * abs(s), face="grin", eyes="happy", head=-6,
             mouth_open=1.0)
    p.update(kw); return p


def shiver(t, seed=0.0, **kw):
    s = math.sin(t * 2 * math.pi * 9)
    p = pose(ua_f=35, la_f=120, ua_b=35, la_b=120, shake=0.004 * s, face="o", brows=0.6, crouch=0.01, blink=blink_at(t, seed))
    p.update(kw); return p


def gasp(t, seed=0.0, **kw):
    k = ease(min(1, t / 0.2))
    p = mix(idle(t, seed), pose(ua_f=40, la_f=125, ua_b=40, la_b=125, face="o", eyes="wide", brows=0.9, lean=-6, mouth_open=1.0, head=-5), k)
    p.update(kw); return p


def talk(p, t, amount=1.0):
    p = dict(p)
    p["talk"] = amount * (0.5 + 0.5 * math.sin(t * 2 * math.pi * 4.2)) * (0.6 + 0.4 * math.sin(t * 7.3))
    return p


# ------------------------------------------------------------------ drawing
class Rig:
    def __init__(self, look, px=640, ss=2):
        self.look = look
        self.px = px
        self.ss = ss
        self.S = px * ss

    # unit -> pixel
    def P(self, x, y):
        return (self.S / 2 + x * self.S, self.S - y * self.S)

    def _seg(self, d, a, b, w, col, ow):
        ax, ay = self.P(*a); bx, by = self.P(*b)
        W = w * self.S; O = ow * self.S
        for width, c in ((W + 2 * O, INK), (W, col)):
            d.line([(ax, ay), (bx, by)], fill=c, width=int(width))
            for x, y in ((ax, ay), (bx, by)):
                r = width / 2
                d.ellipse([x - r, y - r, x + r, y + r], fill=c)

    def _circ(self, d, c, r, col, ow=0.010, ink=True):
        x, y = self.P(*c); R = r * self.S; O = ow * self.S
        if ink:
            d.ellipse([x - R - O, y - R - O, x + R + O, y + R + O], fill=INK)
        d.ellipse([x - R, y - R, x + R, y + R], fill=col)

    def _poly(self, d, pts, col, ow=0.010):
        P = [self.P(*p) for p in pts]
        d.polygon(P, fill=col, outline=INK, width=max(2, int(ow * self.S)))

    def draw(self, p, facing=1, props=None):
        L = self.look
        img = Image.new("RGBA", (self.S, self.S), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        f = facing
        h = L.height
        wid = L.width
        crouch = p["crouch"]
        hip = (p["shake"], FOOT_Y + 0.255 * h - crouch + p["bob"])
        lean = _rad(p["lean"]) * f
        tl = 0.20 * h * (1 - 0.15 * (p["squash"] - 1))

        def rot(v, a):
            return (v[0] * math.cos(a) + v[1] * math.sin(a), -v[0] * math.sin(a) + v[1] * math.cos(a))
        up = rot((0, 1), lean)
        neck = (hip[0] + up[0] * tl, hip[1] + up[1] * tl)
        shoulder = (hip[0] + up[0] * tl * 0.86, hip[1] + up[1] * tl * 0.86)

        def limb(root, a1, a2, l1, l2, base_ang):
            # a measured from straight down, + toward facing
            g1 = _rad(a1) * f + base_ang
            j = (root[0] + math.sin(g1) * l1, root[1] - math.cos(g1) * l1)
            g2 = g1 + _rad(a2) * f
            e = (j[0] + math.sin(g2) * l2, j[1] - math.cos(g2) * l2)
            return j, e, g2
        LW = 0.042 * (0.9 + 0.2 * wid)
        OW = 0.011
        armL = 0.105 * h
        legL = 0.122 * h
        ang = lean
        # --- back limbs
        kb, fb, _ = limb((hip[0] - 0.02 * f * wid, hip[1]), p["th_b"], -p["sh_b"] * -1 if False else p["sh_b"], legL, legL, 0)
        eb_j, eb_e, eb_g = limb((shoulder[0] - 0.035 * f * wid, shoulder[1]), p["ua_b"], p["la_b"], armL, armL, ang)
        self._seg(d, (hip[0] - 0.02 * f * wid, hip[1]), kb, LW * 1.1, tuple(int(c * 0.85) for c in L.legs), OW)
        self._seg(d, kb, fb, LW * 1.05, tuple(int(c * 0.85) for c in L.legs), OW)
        self._shoe(d, fb, f, tuple(int(c * 0.85) for c in L.shoes))
        sleeve_b = tuple(int(c * 0.82) for c in (L.top2 if L.coat else L.top))
        self._seg(d, (shoulder[0] - 0.035 * f * wid, shoulder[1]), eb_j, LW, sleeve_b, OW)
        self._seg(d, eb_j, eb_e, LW * 0.95, sleeve_b, OW)
        self._hand(d, eb_e, eb_g, f, p.get("hand_b"), props, "b")
        # --- front leg
        kf, ff, _ = limb((hip[0] + 0.02 * f * wid, hip[1]), p["th_f"], p["sh_f"], legL, legL, 0)
        self._seg(d, (hip[0] + 0.02 * f * wid, hip[1]), kf, LW * 1.1, L.legs, OW)
        self._seg(d, kf, ff, LW * 1.05, L.legs, OW)
        self._shoe(d, ff, f, L.shoes)
        # --- torso
        sw = 0.085 * wid  # half width at shoulders
        hw = 0.092 * wid
        bottom = -0.06 if L.coat else -0.01

        def tp(x, y):
            v = rot((x, y), lean)
            return (hip[0] + v[0], hip[1] + v[1])
        torso = [tp(-sw, tl * 0.95), tp(sw, tl * 0.95), tp(hw * 1.05, tl * 0.35), tp(hw * (1.12 if L.coat else 1.0), bottom * h),
                 tp(-hw * (1.12 if L.coat else 1.0), bottom * h), tp(-hw * 1.05, tl * 0.35)]
        self._poly(d, torso, L.top)
        # cel shade on the back half of the torso so the body reads as round, not flat paper
        shade = [tp(-sw * f * 0.98, tl * 0.93), tp(-sw * f * 0.35, tl * 0.93), tp(-hw * f * 0.45, bottom * h + 0.006),
                 tp(-hw * f * (1.08 if L.coat else 0.97), bottom * h + 0.006), tp(-hw * f * 1.02, tl * 0.35)]
        d.polygon([self.P(*q) for q in shade], fill=tuple(int(c * 0.84) for c in L.top) + (255,))
        d.polygon([self.P(*q) for q in torso], outline=INK, width=int(OW * self.S))
        if L.dress:
            sk = [tp(-hw * 1.0, 0.0), tp(hw * 1.0, 0.0), tp(hw * 1.55, -0.115 * h), tp(-hw * 1.55, -0.115 * h)]
            self._poly(d, sk, L.dress)
            d.polygon([self.P(*q) for q in [tp(-hw * 1.0 * f, 0.0), tp(-hw * 0.3 * f, 0.0), tp(-hw * 0.5 * f, -0.113 * h), tp(-hw * 1.5 * f, -0.113 * h)]],
                      fill=tuple(int(c * 0.84) for c in L.dress) + (255,))
        if L.stripes:
            # horizontal stripes clipped to torso via mask
            m = Image.new("L", img.size, 0)
            ImageDraw.Draw(m).polygon([self.P(*q) for q in torso], fill=255)
            st = Image.new("RGBA", img.size, (0, 0, 0, 0))
            sd = ImageDraw.Draw(st)
            for k in range(-2, 9):
                y0 = hip[1] + k * 0.032
                a, b = self.P(-0.3, y0), self.P(0.3, y0 + 0.014)
                sd.rectangle([a[0], b[1], b[0], a[1]], fill=L.stripes + (255,))
            img.paste(st, (0, 0), Image.composite(st, Image.new("RGBA", img.size, (0, 0, 0, 0)), m).split()[3])
            d = ImageDraw.Draw(img)
            d.polygon([self.P(*q) for q in torso], outline=INK, width=int(OW * self.S))
        if L.coat:
            # lapels + front opening
            self._poly(d, [tp(-0.025 * f, tl * 0.95), tp(0.04 * f, tl * 0.95), tp(0.012 * f, tl * 0.45)], L.top2 if L.scarf is None else L.scarf, 0.006)
            d.line([self.P(*tp(0.015 * f, tl * 0.45)), self.P(*tp(0.02 * f, bottom * h))], fill=INK, width=int(0.006 * self.S))
        if L.apron:
            self._poly(d, [tp(-hw * 0.75, tl * 0.55), tp(hw * 0.75, tl * 0.55), tp(hw * 0.95, -0.07 * h), tp(-hw * 0.95, -0.07 * h)], (250, 250, 245), 0.007)
        if L.buttons:
            for k in range(3):
                self._circ(d, tp(0.045 * f, tl * (0.75 - 0.22 * k)), 0.007, L.buttons, 0.003)
        if L.scarf and not L.coat:
            self._poly(d, [tp(-sw * 0.8, tl * 1.0), tp(sw * 0.8, tl * 1.0), tp(sw * 0.5, tl * 0.82), tp(-sw * 0.5, tl * 0.82)], L.scarf, 0.006)
        # --- head
        hr = 0.118 * (0.92 + 0.08 * h)
        ha = lean + _rad(p["head"]) * f
        hv = rot((0, hr * 0.95), ha)
        hc = (neck[0] + hv[0], neck[1] + hv[1])
        self._head(d, hc, hr, ha, f, p)
        # --- front arm
        ef_j, ef_e, ef_g = limb((shoulder[0] + 0.035 * f * wid, shoulder[1]), p["ua_f"], p["la_f"], armL, armL, ang)
        sleeve = L.top2 if L.coat else L.top
        self._seg(d, (shoulder[0] + 0.035 * f * wid, shoulder[1]), ef_j, LW, sleeve, OW)
        self._seg(d, ef_j, ef_e, LW * 0.95, sleeve, OW)
        self._hand(d, ef_e, ef_g, f, p.get("hand_f"), props, "f")
        if props and "both" in props:
            props["both"](self, d, ef_e, eb_e, f)
        out = img.resize((self.px, self.px), Image.LANCZOS) if self.ss != 1 else img
        return out

    def _shoe(self, d, pt, f, col):
        x, y = pt
        self._poly(d, [(x - 0.022 * f, y + 0.012), (x + 0.035 * f, y + 0.012), (x + 0.045 * f, y - 0.006), (x - 0.025 * f, y - 0.008)], col, 0.008)

    def _hand(self, d, pt, g, f, kind, props, which):
        L = self.look
        if props and which in props:
            props[which](self, d, pt, g, f)
        if kind == "point":
            tip = (pt[0] + math.sin(g) * 0.04, pt[1] - math.cos(g) * 0.04)
            self._seg(d, pt, tip, 0.011, L.skin, 0.007)
        self._circ(d, pt, 0.022, L.skin, 0.008)

    def _head(self, d, c, r, ha, f, p):
        L = self.look
        x, y = c
        # hair back (behind head)
        if not L.bald and L.hair_style == "long":
            self._poly(d, [(x - r * 1.05, y + r * 0.2), (x + r * 1.05, y + r * 0.2), (x + r * 1.15 - 0.03 * f, y - r * 1.55),
                           (x - r * 1.15 - 0.03 * f, y - r * 1.55)], L.hair, 0.009)
        if not L.bald and L.hair_style == "bun":
            self._circ(d, (x - 0.55 * r * f, y + 0.9 * r), r * 0.42, L.hair, 0.009)
        if not L.bald and L.hat not in ("toque",):
            self._circ(d, (x - 0.012 * f, y + 0.012), r * 1.0, L.hair, 0.010)
        self._circ(d, c, r, L.skin, 0.010)
        R_ = r * self.S; X_, Y_ = self.P(x, y)
        d.chord([X_ - R_, Y_ - R_, X_ + R_, Y_ + R_], 128 if f > 0 else -52, 232 if f > 0 else 52,
                fill=tuple(int(v * 0.9) for v in L.skin) + (255,))
        if not L.bald:
            # side-swept hair cap
            P = []
            for k in range(14):
                a = math.pi * (0.12 + 0.86 * k / 13)
                P.append((x + math.cos(a) * r * 1.02 * -f + 0.0, y + math.sin(a) * r * 1.02 + 0.004))
            P.append((x + r * 0.5 * f, y + r * 0.45))
            self._poly(d, P, L.hair, 0.008)
        if L.beard:
            P = []
            for k in range(16):
                a = math.pi * (1.05 + 0.9 * k / 15)
                P.append((x + math.cos(a) * r * 1.05 + 0.01 * f, y + math.sin(a) * r * 1.15 - 0.01))
            P.append((x + r * 0.7 + 0.01 * f, y - r * 0.15)); P.append((x - r * 0.7 + 0.01 * f, y - r * 0.15))
            self._poly(d, P[:16] + [(x + 0.95 * r, y - 0.2 * r), (x + 0.3 * r, y - 0.35 * r), (x - 0.3 * r, y - 0.35 * r), (x - 0.95 * r, y - 0.2 * r)], L.beard, 0.008)
        # face features
        lk = p["look"]
        fx = x + 0.30 * r * f + lk * 0.2 * r * f
        ey = y + 0.10 * r
        sep = 0.36 * r
        ex = [fx - sep * 0.45 * f, fx + sep * 0.55 * f]
        er = 0.085 * r
        eyes = p["eyes"]
        for k, cx in enumerate(ex):
            if p["blink"] > 0.5 and eyes in ("dot", "wide"):
                d.line([self.P(cx - er, ey), self.P(cx + er, ey)], fill=INK, width=int(0.007 * self.S))
            elif eyes == "happy" or p["face"] == "laugh":
                a = self.P(cx - er * 1.3, ey + er * 1.2); b = self.P(cx + er * 1.3, ey - er * 1.2)
                d.arc([a[0], a[1], b[0], b[1]], 200, 340, fill=INK, width=int(0.008 * self.S))
            elif eyes == "wide":
                self._circ(d, (cx, ey), er * 1.9, (255, 255, 255), 0.006)
                self._circ(d, (cx + 0.01 * f, ey), er * 0.8, INK[:3], 0, ink=False)
            elif eyes == "smug":
                self._circ(d, (cx, ey - er * 0.2), er, INK[:3], 0, ink=False)
                d.line([self.P(cx - er * 1.5, ey + er * 0.4), self.P(cx + er * 1.5, ey + er * 0.4)], fill=INK, width=int(0.007 * self.S))
            else:
                self._circ(d, (cx, ey), er, INK[:3], 0, ink=False)
        if L.glasses:
            for cx in ex:
                self._circ(d, (cx, ey), er * 2.4, (235, 245, 255), 0.006)
                self._circ(d, (cx, ey), er, INK[:3], 0, ink=False)
            d.line([self.P(ex[0] + er * 2.4 * (1 if ex[0] < ex[1] else -1), ey), self.P(ex[1] - er * 2.4 * (1 if ex[0] < ex[1] else -1), ey)], fill=INK, width=int(0.006 * self.S))
        # brows
        b = p["brows"]
        for k, cx in enumerate(ex):
            inner = 1 if (k == 1) == (f > 0) else -1  # toward the other eye
            tilt = b * 0.05 * r * 3
            a = (cx - er * 2.0, ey + er * 2.6 + (tilt if inner < 0 else -tilt) * 0.3)
            bb = (cx + er * 2.0, ey + er * 2.6 + (tilt if inner > 0 else -tilt) * 0.3)
            if inner < 0:
                a, bb = (a[0], ey + er * 2.6 + b * 0.02), (bb[0], ey + er * 2.6 - b * 0.0)
            else:
                a, bb = (a[0], ey + er * 2.6 - b * 0.0), (bb[0], ey + er * 2.6 + b * 0.02)
            if b < 0:  # angry: inner end down
                if inner > 0:
                    bb = (bb[0], bb[1] + b * 0.03)
                else:
                    a = (a[0], a[1] + b * 0.03)
            d.line([self.P(*a), self.P(*bb)], fill=INK, width=int(0.008 * self.S))
        # cheeks
        if p["blush"] > 0:
            for cx in ex:
                self._circ(d, (cx + 0.01 * f, ey - er * 2.4), er * 1.4, (240, 140, 140), 0, ink=False)
        # mouth
        mx = fx + 0.02 * r * f
        my = y - 0.38 * r
        mw = 0.30 * r
        face = p["face"]
        op = max(p["mouth_open"], p["talk"])
        S = self.S
        if face in ("laugh", "grin") or op > 0.15:
            hgt = 0.06 * r + (0.22 * r * (op if face not in ("laugh", "grin") else 1.0))
            box = [self.P(mx - mw, my + 0.04 * r), self.P(mx + mw, my - hgt)]
            if face in ("laugh", "grin"):
                d.chord([box[0][0], box[0][1] - (box[1][1] - box[0][1]), box[1][0], box[1][1]], 0, 180, fill=(120, 30, 40), outline=INK, width=int(0.007 * S))
                tb = [box[0][0] + mw * S * 0.25, box[0][1] - 2, box[1][0] - mw * S * 0.25, box[0][1] + 0.025 * r * S]
                d.rectangle([tb[0], tb[1] + 3, tb[2], tb[3]], fill=(255, 255, 255))
            else:
                w2 = mw * (0.55 if face == "o" else 0.8) * p.get("mouth_w", 1.0)
                bx = [self.P(mx - w2, my + 0.03 * r + hgt * 0.3), self.P(mx + w2, my - hgt * 0.7)]
                d.ellipse([bx[0][0], bx[0][1], bx[1][0], bx[1][1]], fill=(120, 30, 40), outline=INK, width=int(0.007 * S))
        elif face == "smile":
            a, b2 = self.P(mx - mw, my + 0.12 * r), self.P(mx + mw, my - 0.12 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 20, 160, fill=INK, width=int(0.008 * S))
        elif face == "smirk":
            a, b2 = self.P(mx - mw * 0.9, my + 0.1 * r), self.P(mx + mw * 0.9, my - 0.1 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 10 if f > 0 else 90, 90 if f > 0 else 170, fill=INK, width=int(0.008 * S))
            d.line([self.P(mx - mw * 0.9 * f, my), self.P(mx, my - 0.02 * r)], fill=INK, width=int(0.008 * S))
        elif face == "frown":
            a, b2 = self.P(mx - mw * 0.8, my - 0.02 * r), self.P(mx + mw * 0.8, my - 0.22 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 200, 340, fill=INK, width=int(0.008 * S))
        elif face == "grit":
            a, b2 = self.P(mx - mw * 0.8, my + 0.06 * r), self.P(mx + mw * 0.8, my - 0.06 * r)
            d.rectangle([a[0], a[1], b2[0], b2[1]], fill=(255, 255, 255), outline=INK, width=int(0.006 * S))
            d.line([self.P(mx - mw * 0.8, my), self.P(mx + mw * 0.8, my)], fill=INK, width=int(0.004 * S))
        elif face == "o":
            self._circ(d, (mx, my), 0.07 * r, (120, 30, 40), 0.006)
        else:  # flat
            d.line([self.P(mx - mw * 0.6, my), self.P(mx + mw * 0.6, my)], fill=INK, width=int(0.008 * S))
        if p["sweat"] > 0:
            sx, sy = x - 0.75 * r * f, y + 0.4 * r
            self._poly(d, [(sx, sy + 0.03), (sx - 0.012, sy), (sx, sy - 0.012), (sx + 0.012, sy)], (150, 210, 255), 0.005)
        self._hat(d, c, r, ha, f)

    def _hat(self, d, c, r, ha, f):
        L = self.look
        x, y = c
        hc = L.hat_col
        if L.hat == "top":
            self._poly(d, [(x - r * 1.15, y + r * 0.72), (x + r * 1.15, y + r * 0.72), (x + r * 1.15, y + r * 0.86), (x - r * 1.15, y + r * 0.86)], hc, 0.008)
            self._poly(d, [(x - r * 0.72, y + r * 0.84), (x + r * 0.72, y + r * 0.84), (x + r * 0.78, y + r * 2.0), (x - r * 0.78, y + r * 2.0)], hc, 0.008)
            self._poly(d, [(x - r * 0.72, y + r * 0.86), (x + r * 0.72, y + r * 0.86), (x + r * 0.73, y + r * 1.06), (x - r * 0.73, y + r * 1.06)], (150, 40, 40), 0.006)
        elif L.hat == "captain":
            self._poly(d, [(x - r * 1.0, y + r * 0.55), (x + r * 1.0, y + r * 0.55), (x + r * 1.18, y + r * 1.1), (x - r * 1.18, y + r * 1.1)], hc, 0.008)
            self._poly(d, [(x - r * 1.0, y + r * 0.55), (x + r * 1.0, y + r * 0.55), (x + r * 1.0, y + r * 0.7), (x - r * 1.0, y + r * 0.7)], (25, 25, 30), 0.006)
            self._poly(d, [(x + r * 0.1 * f, y + r * 0.55), (x + r * 1.25 * f, y + r * 0.42), (x + r * 1.2 * f, y + r * 0.56)], (25, 25, 30), 0.006)
            self._circ(d, (x + 0.15 * r * f, y + r * 0.88), r * 0.13, (235, 190, 70), 0.005)
        elif L.hat == "beanie":
            P = [(x + math.cos(a) * r * 1.06, y + 0.25 * r + math.sin(a) * r * 0.95) for a in [math.pi * k / 12 for k in range(13)]]
            self._poly(d, P, hc, 0.008)
            self._poly(d, [(x - r * 1.08, y + r * 0.2), (x + r * 1.08, y + r * 0.2), (x + r * 1.08, y + r * 0.42), (x - r * 1.08, y + r * 0.42)], tuple(int(v * 0.8) for v in hc), 0.007)
        elif L.hat == "toque":
            self._poly(d, [(x - r * 0.8, y + r * 0.55), (x + r * 0.8, y + r * 0.55), (x + r * 0.85, y + r * 1.05), (x - r * 0.85, y + r * 1.05)], (252, 252, 248), 0.008)
            for k in (-0.55, 0.0, 0.55):
                self._circ(d, (x + k * r, y + r * 1.3), r * 0.5, (252, 252, 248), 0.008)
        elif L.hat == "sunhat":
            self._poly(d, [(x - r * 1.5, y + r * 0.6), (x + r * 1.5, y + r * 0.6), (x + r * 1.3, y + r * 0.75), (x - r * 1.3, y + r * 0.75)], hc, 0.008)
            P = [(x + math.cos(a) * r * 0.85, y + 0.7 * r + math.sin(a) * r * 0.6) for a in [math.pi * k / 10 for k in range(11)]]
            self._poly(d, P, hc, 0.008)


# ------------------------------------------------------------------ hand props (drawn in canvas units)
def prop_lantern(lit=True):
    def fn(rig, d, pt, g, f):
        rig = _Scaled(rig, pt, 1.45)
        x, y = pt
        rig._seg(d, (x, y), (x, y - 0.03), 0.004, (60, 50, 40), 0.003)
        rig._poly(d, [(x - 0.028, y - 0.03), (x + 0.028, y - 0.03), (x + 0.032, y - 0.10), (x - 0.032, y - 0.10)], (255, 214, 110) if lit else (150, 150, 150), 0.007)
        rig._poly(d, [(x - 0.034, y - 0.10), (x + 0.034, y - 0.10), (x + 0.034, y - 0.115), (x - 0.034, y - 0.115)], (70, 55, 40), 0.006)
        rig._poly(d, [(x - 0.03, y - 0.022), (x + 0.03, y - 0.022), (x + 0.025, y - 0.034), (x - 0.025, y - 0.034)], (70, 55, 40), 0.006)
        rig._circ(d, (x, y - 0.066), 0.011, (255, 250, 200), 0, ink=False)
    return fn


def prop_rod(length=0.55, bend=0.0):
    def fn(rig, d, pt, g, f):
        x, y = pt
        a = math.radians(55) * f
        tip = (x + math.sin(a) * length, y + math.cos(a) * length * 0.9)
        rig._seg(d, (x - math.sin(a) * 0.05, y - math.cos(a) * 0.05), tip, 0.008, (130, 90, 50), 0.004)
        d.line([rig.P(*tip), rig.P(tip[0] + 0.02 * f, FOOT_Y - 0.05)], fill=(40, 40, 50, 255), width=max(2, int(0.003 * rig.S)))
    return fn


def prop_crowbar():
    def fn(rig, d, pt, g, f):
        x, y = pt
        a = g + math.radians(-30) * f
        e = (x + math.sin(a) * 0.22, y - math.cos(a) * 0.22)
        s = (x - math.sin(a) * 0.08, y + math.cos(a) * 0.08)
        rig._seg(d, s, e, 0.012, (110, 110, 120), 0.005)
        rig._seg(d, e, (e[0] + 0.03 * f, e[1] + 0.02), 0.012, (110, 110, 120), 0.005)
    return fn


def prop_glass(ice=True, drink=(220, 160, 70)):
    def fn(rig, d, pt, g, f):
        rig = _Scaled(rig, pt, 1.7)
        x, y = pt
        rig._poly(d, [(x - 0.026, y + 0.045), (x + 0.026, y + 0.045), (x + 0.02, y - 0.03), (x - 0.02, y - 0.03)], (225, 240, 250), 0.006)
        rig._poly(d, [(x - 0.022, y + 0.02), (x + 0.022, y + 0.02), (x + 0.019, y - 0.025), (x - 0.019, y - 0.025)], drink, 0.0)
        if ice:
            rig._poly(d, [(x - 0.016, y + 0.035), (x + 0.0, y + 0.038), (x + 0.002, y + 0.018), (x - 0.015, y + 0.016)], (235, 250, 255), 0.004)
            rig._poly(d, [(x + 0.003, y + 0.03), (x + 0.019, y + 0.032), (x + 0.018, y + 0.012), (x + 0.004, y + 0.012)], (235, 250, 255), 0.004)
    return fn


def prop_coin():
    def fn(rig, d, pt, g, f):
        rig = _Scaled(rig, pt, 1.5)
        rig._circ(d, (pt[0] + 0.01 * f, pt[1] + 0.03), 0.016, (245, 200, 60), 0.006)
    return fn


def prop_scoop():
    def fn(rig, d, pt, g, f):
        x, y = pt
        a = g
        e = (x + math.sin(a) * 0.16, y - math.cos(a) * 0.16)
        rig._seg(d, (x, y), e, 0.010, (140, 100, 60), 0.004)
        rig._poly(d, [(e[0] - 0.04, e[1]), (e[0] + 0.04, e[1]), (e[0] + 0.03, e[1] - 0.05), (e[0] - 0.03, e[1] - 0.05)], (150, 150, 160), 0.006)
        rig._circ(d, (e[0], e[1] - 0.005), 0.03, (215, 175, 110), 0.004)
    return fn


def prop_block(color=(205, 238, 250)):
    """Ice block held between both hands."""
    def fn(rig, d, pf, pb, f):
        cx, cy = (pf[0] + pb[0]) / 2, (pf[1] + pb[1]) / 2 + 0.01
        s = 0.07
        rig._poly(d, [(cx - s, cy - s), (cx + s, cy - s), (cx + s, cy + s), (cx - s, cy + s)], color, 0.009)
        rig._poly(d, [(cx - s, cy + s), (cx + s, cy + s), (cx + s * 0.7, cy + s * 1.35), (cx - s * 1.3, cy + s * 1.35)], (235, 250, 255), 0.008)
        d.line([rig.P(cx - s * 0.6, cy + s * 0.5), rig.P(cx - s * 0.1, cy - s * 0.1)], fill=(255, 255, 255, 255), width=int(0.008 * rig.S))
        rig._circ(d, pf, 0.022, rig.look.skin, 0.008)
    return fn


class _Scaled:
    """Wrap a rig so a prop drawn around `pt` comes out `k` times larger."""
    def __init__(self, rig, pt, k):
        self.r, self.pt, self.k = rig, pt, k
        self.S = rig.S
        self.look = rig.look

    def _m(self, q):
        return (self.pt[0] + (q[0] - self.pt[0]) * self.k, self.pt[1] + (q[1] - self.pt[1]) * self.k)

    def P(self, x, y):
        return self.r.P(*self._m((x, y)))

    def _poly(self, d, pts, col, ow=0.010):
        self.r._poly(d, [self._m(p) for p in pts], col, ow)

    def _circ(self, d, c, r, col, ow=0.010, ink=True):
        self.r._circ(d, self._m(c), r * self.k, col, ow, ink)

    def _seg(self, d, a, b, w, col, ow):
        self.r._seg(d, self._m(a), self._m(b), w * self.k, col, ow)
