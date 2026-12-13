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
NOODLE_INK = (38, 22, 44, 255)   # dark plum outline used by the noodle style
STYLE = "noodle"                 # default drawing style for every Look; "classic" = the v2 tube-limb look; "blocky" = box avatars
FOOT_Y = 0.03
SKIN = [(246, 214, 182), (224, 178, 140), (190, 140, 100), (150, 104, 72), (112, 76, 54)]


def _rad(a):
    return math.radians(a)


class Look:
    def __init__(self, skin=0, top=(60, 120, 70), top2=None, legs=(70, 60, 55), shoes=(45, 35, 30), hat=None,
                 hat_col=(35, 30, 35), beard=None, coat=False, apron=False, stripes=None, width=1.0, hair=(60, 40, 30),
                 bald=False, buttons=None, scarf=None, height=1.0, hair_style="short", dress=None, glasses=False,
                 style=None, tie=None, badge=None):
        self.skin = SKIN[skin] if isinstance(skin, int) else skin
        self.__dict__.update(top=top, top2=top2 or tuple(int(c * 0.82) for c in top), legs=legs, shoes=shoes, hat=hat,
                             hat_col=hat_col, beard=beard, coat=coat, apron=apron, stripes=stripes, width=width,
                             hair=hair, bald=bald, buttons=buttons, scarf=scarf, height=height, hair_style=hair_style,
                             dress=dress, glasses=glasses, style=style, tie=tie, badge=badge)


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
             ua_f=-30 * s, la_f=22 + 10 * abs(s), ua_b=30 * s, la_b=22 + 10 * abs(s), bob=0.02 * abs(math.cos(ph)), lean=5,
             squash=1.0 + 0.045 * math.cos(2 * ph), head=3 * math.sin(2 * ph), blink=blink_at(t, seed))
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
        style = self.look.style or STYLE
        if style == "blocky":
            img = self._draw_blocky(p, facing, props)
        elif style == "noodle":
            img = self._draw_noodle(p, facing, props)
        else:
            img = self._draw_classic(p, facing, props)
        sq = p.get("squash", 1.0)
        if abs(sq - 1.0) > 0.004:
            # squash and stretch about the feet, keeping volume
            W0 = self.S
            nh = max(8, int(W0 * sq)); nw = max(8, int(W0 / math.sqrt(sq)))
            st = img.resize((nw, nh), Image.BILINEAR)
            out = Image.new("RGBA", (W0, W0), (0, 0, 0, 0))
            fy = W0 * (1 - FOOT_Y)
            out.paste(st, (int((W0 - nw) / 2), int(fy - fy * nh / W0)), st)
            img = out
        return img.resize((self.px, self.px), Image.LANCZOS) if self.ss != 1 else img

    def _draw_classic(self, p, facing=1, props=None):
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
        return img

    # ============================================================== noodle style
    # Big round pale-shaded head with a thick plum outline, small bean torso, thin noodle
    # limbs that bend in one smooth curve, dot hands, small rounded feet.
    def _noodle_line(self, d, a, j, e, w, col, ow=0.0065):
        """smooth limb through root a, joint j, end e (quadratic curve that passes through j)."""
        cx = 2 * j[0] - (a[0] + e[0]) / 2; cy = 2 * j[1] - (a[1] + e[1]) / 2
        pts = []
        for k in range(17):
            u = k / 16
            x = (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * cx + u * u * e[0]
            y = (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * cy + u * u * e[1]
            pts.append(self.P(x, y))
        for width, c in ((w + 2 * ow, NOODLE_INK), (w, col)):
            W_ = max(2, int(width * self.S))
            d.line(pts, fill=c, width=W_, joint="curve")
            for x, y in (pts[0], pts[-1]):
                r = W_ / 2
                d.ellipse([x - r, y - r, x + r, y + r], fill=c)

    def _ncirc(self, d, c, r, col, ow=0.0075):
        x, y = self.P(*c); R = r * self.S; O = ow * self.S
        if ow > 0:
            d.ellipse([x - R - O, y - R - O, x + R + O, y + R + O], fill=NOODLE_INK)
        d.ellipse([x - R, y - R, x + R, y + R], fill=col)

    def _npoly(self, d, pts, col, ow=0.0075):
        P = [self.P(*p) for p in pts]
        d.polygon(P, fill=col)
        if ow > 0:
            d.line(P + [P[0]], fill=NOODLE_INK, width=max(2, int(ow * self.S)), joint="curve")

    def _draw_noodle(self, p, facing=1, props=None):
        L = self.look
        img = Image.new("RGBA", (self.S, self.S), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        f = facing
        h = L.height
        wid = L.width
        hip = (p["shake"], FOOT_Y + 0.222 * h - p["crouch"] + p["bob"])
        lean = _rad(p["lean"]) * f
        tl = 0.19 * h

        def rot(v, a):
            return (v[0] * math.cos(a) + v[1] * math.sin(a), -v[0] * math.sin(a) + v[1] * math.cos(a))

        def tp(x, y):
            v = rot((x, y), lean)
            return (hip[0] + v[0], hip[1] + v[1])
        neck = tp(0, tl)
        shoulder = tp(0, tl * 0.80)

        def limb(root, a1, a2, l1, l2, base_ang):
            g1 = _rad(a1) * f + base_ang
            j = (root[0] + math.sin(g1) * l1, root[1] - math.cos(g1) * l1)
            g2 = g1 + _rad(a2) * f
            e = (j[0] + math.sin(g2) * l2, j[1] - math.cos(g2) * l2)
            return j, e, g2
        legL = 0.109 * h
        armL = 0.092 * h
        LEG_W = 0.017 * (0.9 + 0.15 * wid)
        ARM_W = 0.0135 * (0.9 + 0.15 * wid)
        dark = lambda c, k=0.82: tuple(int(v * k) for v in c)
        sleeve = L.top2 if L.coat else L.top
        # back leg, back arm
        hb = (hip[0] - 0.03 * f * wid, hip[1])
        kb, fb, _ = limb(hb, p["th_b"], p["sh_b"], legL, legL, 0)
        self._noodle_line(d, hb, kb, fb, LEG_W, dark(L.legs))
        self._nfoot(d, fb, f, dark(L.shoes))
        sb = (shoulder[0] - 0.040 * f * wid, shoulder[1])
        eb_j, eb_e, eb_g = limb(sb, p["ua_b"], p["la_b"], armL, armL, lean)
        self._noodle_line(d, sb, eb_j, eb_e, ARM_W, dark(sleeve))
        self._nhand(d, eb_e, eb_g, f, p.get("hand_b"), props, "b")
        # front leg
        hf = (hip[0] + 0.03 * f * wid, hip[1])
        kf, ff, _ = limb(hf, p["th_f"], p["sh_f"], legL, legL, 0)
        self._noodle_line(d, hf, kf, ff, LEG_W, L.legs)
        self._nfoot(d, ff, f, L.shoes)
        # torso: a bean, wider at the hips
        rx = 0.072 * wid; ry = tl * 0.58; cy = tl * 0.44
        bean = []
        for k in range(36):
            a = 2 * math.pi * k / 36
            sx = math.cos(a); sy = math.sin(a)
            wmul = 1.0 + 0.16 * max(0.0, -sy) - 0.10 * max(0.0, sy)
            bean.append(tp(rx * sx * wmul + 0.006 * f * sy, cy + ry * sy))
        if L.coat:
            # coat tails flare below the hips
            bean = bean[:18] + [tp(rx * 1.25, -0.035 * h), tp(-rx * 1.25, -0.035 * h)] + bean[18:] if False else bean
        self._shaded_poly(img, bean, L.top, f)
        d = ImageDraw.Draw(img)
        if L.dress:
            sk = [tp(-rx * 0.95, cy - ry * 0.55), tp(rx * 0.95, cy - ry * 0.55), tp(rx * 1.6, -0.075 * h), tp(-rx * 1.6, -0.075 * h)]
            self._shaded_poly(img, sk, L.dress, f); d = ImageDraw.Draw(img)
        if L.stripes:
            m = Image.new("L", img.size, 0)
            ImageDraw.Draw(m).polygon([self.P(*q) for q in bean], fill=255)
            st = Image.new("RGBA", img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
            for k in range(-3, 9):
                y0 = hip[1] + k * 0.026
                a_, b_ = self.P(-0.3, y0), self.P(0.3, y0 + 0.011)
                sd.rectangle([a_[0], b_[1], b_[0], a_[1]], fill=L.stripes + (255,))
            img.paste(st, (0, 0), Image.composite(st, Image.new("RGBA", img.size, (0, 0, 0, 0)), m).split()[3])
            d = ImageDraw.Draw(img)
        if L.apron:
            self._npoly(d, [tp(-rx * 0.7, cy + ry * 0.45), tp(rx * 0.7, cy + ry * 0.45), tp(rx * 0.95, -0.02 * h), tp(-rx * 0.95, -0.02 * h)],
                        (250, 250, 245), 0.0055)
        if L.coat:
            d.line([self.P(*tp(0.012 * f, tl * 0.98)), self.P(*tp(0.02 * f, cy - ry * 0.95))], fill=NOODLE_INK, width=int(0.0055 * self.S))
            lap = L.scarf if L.scarf is not None else L.top2
            self._npoly(d, [tp(-0.022 * f, tl * 0.99), tp(0.034 * f, tl * 0.99), tp(0.012 * f, tl * 0.58)], lap, 0.005)
        if L.tie:
            self._npoly(d, [tp(0.010 * f, tl * 0.97), tp(0.024 * f, tl * 0.97), tp(0.026 * f, tl * 0.40), tp(0.017 * f, tl * 0.30), tp(0.008 * f, tl * 0.40)], L.tie, 0.004)
        if L.buttons:
            for k in range(3):
                self._ncirc(d, tp(0.032 * f, tl * (0.78 - 0.2 * k)), 0.0055, L.buttons, 0.0025)
        if L.badge:
            self._star(d, tp(-0.022 * f, tl * 0.70), 0.016, L.badge)
        if L.scarf and not L.coat:
            self._npoly(d, [tp(-rx * 0.75, tl * 1.02), tp(rx * 0.75, tl * 1.02), tp(rx * 0.55, tl * 0.84), tp(-rx * 0.55, tl * 0.84)], L.scarf, 0.005)
        # outline the bean last so overlays sit inside it
        P = [self.P(*q) for q in bean]
        d.line(P + [P[0]], fill=NOODLE_INK, width=int(0.0075 * self.S), joint="curve")
        # head
        hr = 0.14 * (0.9 + 0.1 * h)
        ha = lean + _rad(p["head"]) * f
        hv = rot((0, hr * 0.90), ha)
        hc = (neck[0] + hv[0], neck[1] + hv[1])
        self._nhead(img, hc, hr, ha, f, p)
        d = ImageDraw.Draw(img)
        # front arm on top
        sf = (shoulder[0] + 0.040 * f * wid, shoulder[1])
        ef_j, ef_e, ef_g = limb(sf, p["ua_f"], p["la_f"], armL, armL, lean)
        self._noodle_line(d, sf, ef_j, ef_e, ARM_W, sleeve)
        self._nhand(d, ef_e, ef_g, f, p.get("hand_f"), props, "f")
        if props and "both" in props:
            props["both"](self, d, ef_e, eb_e, f)
        return img

    # ---------------------------------------------------------------- blocky style ("In a world where" shorts)
    # Original block-built avatars: box head, box torso, one-piece box limbs that swing from the shoulder and hip,
    # seen in a slight 3/4 view so every part reads as a solid block. Same pose keys as the other styles.
    def _hull(self, pts):
        pts = sorted(set((round(a, 6), round(b, 6)) for a, b in pts))
        if len(pts) < 3:
            return pts
        def cr(o, a, b):
            return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        lo, up = [], []
        for q in pts:
            while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0:
                lo.pop()
            lo.append(q)
        for q in reversed(pts):
            while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0:
                up.pop()
            up.append(q)
        return lo[:-1] + up[:-1]

    def _block(self, img, quad, col, f, dep=0.020, ow=0.0062, top=True):
        """a box seen at 3/4: quad = 4 front corners (any order around); the back face is offset away from facing and up."""
        d = ImageDraw.Draw(img)
        o = (-f * dep, dep * 0.55)
        back = [(a + o[0], b + o[1]) for a, b in quad]
        hull = self._hull(list(quad) + back)
        side = tuple(int(v * 0.70) for v in col)
        self._npoly(d, hull, side, ow)
        if top:
            # lighter top face: the edge of the front quad with the highest y, joined to its back copy
            ys = sorted(range(4), key=lambda k: -quad[k][1])[:2]
            a, b = quad[ys[0]], quad[ys[1]]
            lite = tuple(min(255, int(v * 1.14) + 10) for v in col)
            self._npoly(d, [a, b, (b[0] + o[0], b[1] + o[1]), (a[0] + o[0], a[1] + o[1])], lite, 0.0)
        self._shaded_poly(img, quad, col, f)
        d = ImageDraw.Draw(img)
        P = [self.P(*q) for q in quad]
        d.line(P + [P[0]], fill=NOODLE_INK, width=max(2, int(ow * self.S)), joint="curve")
        return d

    def _limb_quad(self, root, g, length, w, t0=0.0, t1=1.0):
        """front face of a box limb hanging from root along angle g (from straight down), between t0 and t1 of its length."""
        dx, dy = math.sin(g), -math.cos(g)
        nx, ny = -dy, dx
        a = (root[0] + dx * length * t0, root[1] + dy * length * t0)
        b = (root[0] + dx * length * t1, root[1] + dy * length * t1)
        hw = w / 2
        return [(a[0] + nx * hw, a[1] + ny * hw), (a[0] - nx * hw, a[1] - ny * hw),
                (b[0] - nx * hw, b[1] - ny * hw), (b[0] + nx * hw, b[1] + ny * hw)]

    def _draw_blocky(self, p, facing=1, props=None):
        L = self.look
        img = Image.new("RGBA", (self.S, self.S), (0, 0, 0, 0))
        f = facing
        h = L.height
        wid = L.width
        legL = 0.20 * h
        tl = 0.19 * h
        tw = 0.085 * wid                     # torso half width
        legW = tw * 0.98
        armW = 0.056 * (0.9 + 0.1 * wid)
        armL = 0.185 * h
        hip = (p["shake"], FOOT_Y + legL - p["crouch"] + p["bob"])
        lean = _rad(p["lean"]) * f

        def rot(v, a):
            return (v[0] * math.cos(a) + v[1] * math.sin(a), -v[0] * math.sin(a) + v[1] * math.cos(a))

        def tp(x, y):
            v = rot((x, y), lean)
            return (hip[0] + v[0], hip[1] + v[1])
        dark = lambda c, k=0.84: tuple(int(v * k) for v in c)
        sleeve = L.top2 if L.coat else L.top
        ang_arm = lambda ua, la: _rad(ua + 0.45 * la) * f + lean
        ang_leg = lambda th, sh: _rad(th + 0.35 * sh) * f
        shoulder_y = tl - armW * 0.5
        # back arm, back leg
        sb = tp(-f * (tw + armW * 0.5 + 0.003), shoulder_y)
        gb = ang_arm(p["ua_b"], p["la_b"])
        self._block(img, self._limb_quad(sb, gb, armL, armW, 0.0, 0.72), dark(sleeve), f, 0.016)
        self._block(img, self._limb_quad(sb, gb, armL, armW, 0.72, 1.0), dark(L.skin), f, 0.016, top=False)
        eb = (sb[0] + math.sin(gb) * armL, sb[1] - math.cos(gb) * armL)
        if props and "b" in props:
            props["b"](self, ImageDraw.Draw(img), eb, gb, f)
        hb = (hip[0] - f * legW * 0.5, hip[1])
        gl = ang_leg(p["th_b"], p["sh_b"])
        self._block(img, self._limb_quad(hb, gl, legL, legW, 0.0, 0.82), dark(L.legs), f, 0.018)
        self._block(img, self._limb_quad(hb, gl, legL, legW, 0.82, 1.0), dark(L.shoes), f, 0.018, top=False)
        # front leg
        hf = (hip[0] + f * legW * 0.5, hip[1])
        gl = ang_leg(p["th_f"], p["sh_f"])
        self._block(img, self._limb_quad(hf, gl, legL, legW, 0.0, 0.82), L.legs, f, 0.018)
        self._block(img, self._limb_quad(hf, gl, legL, legW, 0.82, 1.0), L.shoes, f, 0.018, top=False)
        # torso
        tq = [tp(-tw, tl), tp(tw, tl), tp(tw, -0.004), tp(-tw, -0.004)]
        d = self._block(img, tq, L.top, f, 0.024)
        if L.dress:
            self._block(img, [tp(-tw * 1.02, tl * 0.35), tp(tw * 1.02, tl * 0.35), tp(tw * 1.3, -0.06 * h), tp(-tw * 1.3, -0.06 * h)], L.dress, f, 0.02)
            d = ImageDraw.Draw(img)
        if L.stripes:
            for k in range(3):
                yy = tl * (0.25 + 0.25 * k)
                self._npoly(d, [tp(-tw, yy), tp(tw, yy), tp(tw, yy + 0.016), tp(-tw, yy + 0.016)], L.stripes, 0.0)
        if L.coat:
            lap = L.scarf if L.scarf is not None else L.top2
            self._npoly(d, [tp(-tw * 0.15, tl), tp(tw * 0.15, tl), tp(0, tl * 0.45)], (245, 245, 240), 0.004)
            self._npoly(d, [tp(-tw * 0.55, tl), tp(-tw * 0.15, tl), tp(0, tl * 0.45), tp(-tw * 0.35, tl * 0.55)], lap, 0.004)
            self._npoly(d, [tp(tw * 0.55, tl), tp(tw * 0.15, tl), tp(0, tl * 0.45), tp(tw * 0.35, tl * 0.55)], lap, 0.004)
        if L.tie:
            self._npoly(d, [tp(-0.008, tl * 0.98), tp(0.008, tl * 0.98), tp(0.012, tl * 0.40), tp(0, tl * 0.30), tp(-0.012, tl * 0.40)], L.tie, 0.004)
        if L.apron:
            self._npoly(d, [tp(-tw * 0.7, tl * 0.75), tp(tw * 0.7, tl * 0.75), tp(tw * 0.8, 0.0), tp(-tw * 0.8, 0.0)], (250, 250, 245), 0.005)
        if L.scarf and not L.coat:
            self._npoly(d, [tp(-tw * 0.9, tl * 1.0), tp(tw * 0.9, tl * 1.0), tp(tw * 0.9, tl * 0.86), tp(-tw * 0.9, tl * 0.86)], L.scarf, 0.005)
        if L.badge:
            self._star(d, tp(-0.04 * f, tl * 0.72), 0.017, L.badge)
        if L.buttons:
            for k in range(3):
                self._ncirc(d, tp(0.004 * f, tl * (0.80 - 0.22 * k)), 0.006, L.buttons, 0.0025)
        # head: a box, centred on the neck, nodding by position only (stays upright so it reads as a block)
        hw = 0.088 * (0.92 + 0.08 * h)
        hh = hw * 0.96
        ha = lean + _rad(p["head"]) * f
        nv = rot((0, hh + 0.010), ha)
        neck = tp(0, tl)
        hc = (neck[0] + nv[0] + f * 0.004, neck[1] + nv[1])
        x, y = hc
        dep = 0.026
        cx = x + f * dep * 0.5; cy = y - dep * 0.27       # front face centre (box centred on the neck)
        hq = [(cx - hw, cy + hh), (cx + hw, cy + hh), (cx + hw, cy - hh), (cx - hw, cy - hh)]
        d = self._block(img, hq, L.skin, f, dep, 0.0075)
        if not L.bald and L.hat not in ("top", "guard", "captain", "beanie"):
            # hair: a slab on top with a blocky fringe toward the front
            hy = cy + hh * 0.42
            if L.hair_style == "long":
                self._block(img, [(cx - hw * 1.08, cy + hh * 1.1), (cx + hw * 1.08, cy + hh * 1.1), (cx + hw * 1.08, cy - hh * 0.55),
                                  (cx - hw * 1.08, cy - hh * 0.55)], L.hair, f, dep + 0.004, 0.0075)
                d = self._block(img, hq, L.skin, f, 0.0001, 0.0075, top=False)
            fr = [(cx - hw * 1.04, cy + hh * 1.12), (cx + hw * 1.04, cy + hh * 1.12), (cx + hw * 1.04, hy),
                  (cx + f * hw * 0.2, hy), (cx + f * hw * 0.2, hy - hh * 0.18), (cx - f * hw * 0.35, hy - hh * 0.18), (cx - f * hw * 0.35, hy),
                  (cx - hw * 1.04, hy)]
            if f < 0:
                fr = [(2 * cx - a, b) for a, b in fr]
            dd = ImageDraw.Draw(img)
            o = (-f * dep, dep * 0.55)
            top = [(cx - hw * 1.04, cy + hh * 1.12), (cx + hw * 1.04, cy + hh * 1.12),
                   (cx + hw * 1.04 + o[0], cy + hh * 1.12 + o[1]), (cx - hw * 1.04 + o[0], cy + hh * 1.12 + o[1])]
            self._npoly(dd, self._hull(top), tuple(min(255, int(v * 1.2) + 12) for v in L.hair), 0.0062)
            sidex = cx - f * hw * 1.04
            self._npoly(dd, [(sidex, cy + hh * 1.12), (sidex + o[0], cy + hh * 1.12 + o[1]), (sidex + o[0], hy + o[1] - hh * 0.25),
                             (sidex, hy - hh * 0.25)], tuple(int(v * 0.72) for v in L.hair), 0.0062)
            self._npoly(dd, fr, L.hair, 0.0062)
            d = ImageDraw.Draw(img)
        self._nface(d, cx, cy - hh * 0.06, hw * 1.02, f, p, fx_off=0.10, sweat=True)
        if L.hat:
            self._nhat(d, (cx, cy + hh * 0.18), hw * 1.08, ha, f)
            d = ImageDraw.Draw(img)
        # front arm on top
        sf = tp(f * (tw + armW * 0.5 + 0.003), shoulder_y)
        gf = ang_arm(p["ua_f"], p["la_f"])
        self._block(img, self._limb_quad(sf, gf, armL, armW, 0.0, 0.72), sleeve, f, 0.016)
        self._block(img, self._limb_quad(sf, gf, armL, armW, 0.72, 1.0), L.skin, f, 0.016, top=False)
        ef = (sf[0] + math.sin(gf) * armL, sf[1] - math.cos(gf) * armL)
        d = ImageDraw.Draw(img)
        if props and "f" in props:
            props["f"](self, d, ef, gf, f)
        if props and "both" in props:
            props["both"](self, d, ef, eb, f)
        return img

    def _shaded_poly(self, img, pts, col, f):
        """fill a shape with a soft lit-from-front gradient (form shading) and no outline."""
        m = Image.new("L", img.size, 0)
        ImageDraw.Draw(m).polygon([self.P(*q) for q in pts], fill=255)
        bb = m.getbbox()
        if not bb:
            return
        x0, y0, x1, y1 = bb
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; rw = (x1 - x0) / 2; rh = (y1 - y0) / 2
        n = 18
        for k in range(n + 1):
            u = k / n
            kk = 0.80 + 0.26 * u
            c = tuple(min(255, int(v * kk)) for v in col) + (255,)
            sx = cx + f * rw * 0.35 * u; sy = cy - rh * 0.25 * u
            ww = rw * (1.6 - 1.15 * u); hh = rh * (1.6 - 1.15 * u)
            ld.ellipse([sx - ww, sy - hh, sx + ww, sy + hh], fill=c)
        img.paste(lay, (0, 0), m)

    def _star(self, d, c, r, col):
        pts = []
        for k in range(10):
            a = math.pi / 2 + k * math.pi / 5
            rr = r if k % 2 == 0 else r * 0.45
            pts.append((c[0] + math.cos(a) * rr, c[1] + math.sin(a) * rr))
        self._npoly(d, pts, col, 0.003)

    def _nfoot(self, d, pt, f, col):
        x, y = pt
        a = self.P(x - 0.016 + 0.012 * f, y + 0.013); b = self.P(x + 0.016 + 0.012 * f, y - 0.006)
        o = 0.006 * self.S
        d.ellipse([min(a[0], b[0]) - o, a[1] - o, max(a[0], b[0]) + o, b[1] + o], fill=NOODLE_INK)
        d.ellipse([min(a[0], b[0]), a[1], max(a[0], b[0]), b[1]], fill=col)

    def _nhand(self, d, pt, g, f, kind, props, which):
        if props and which in props:
            props[which](self, d, pt, g, f)
        if kind == "point":
            tip = (pt[0] + math.sin(g) * 0.03, pt[1] - math.cos(g) * 0.03)
            self._noodle_line(d, pt, ((pt[0] + tip[0]) / 2, (pt[1] + tip[1]) / 2), tip, 0.006, NOODLE_INK[:3], 0)
        self._ncirc(d, pt, 0.0135, (46, 32, 52), 0.0)

    def _nhead(self, img, c, r, ha, f, p):
        L = self.look
        d = ImageDraw.Draw(img)
        x, y = c
        S = self.S
        skin = L.skin
        if not L.bald and L.hair_style == "long":
            self._npoly(d, [(x - r * 1.02, y + r * 0.1), (x + r * 1.02, y + r * 0.1), (x + r * 1.08 - 0.02 * f, y - r * 1.25),
                            (x - r * 1.08 - 0.02 * f, y - r * 1.25)], L.hair, 0.0075)
        if not L.bald and L.hair_style == "bun":
            self._ncirc(d, (x - 0.62 * r * f, y + 0.78 * r), r * 0.36, L.hair)
        # outline, then a soft radial gradient: lit toward front-top, shaded toward back-bottom
        ow = 0.0095
        X, Y = self.P(x, y); R = r * S; O = ow * S
        d.ellipse([X - R - O, Y - R - O, X + R + O, Y + R + O], fill=NOODLE_INK)
        sh = tuple(int(v * 0.80) for v in skin)
        hi = tuple(min(255, int(v * 1.06) + 6) for v in skin)
        n = 26
        for k in range(n + 1):
            u = k / n
            uu = u ** 0.8
            col = tuple(int(a + (b - a) * uu) for a, b in zip(sh, hi))
            rr = R * (1 - 0.62 * u)
            cx = X + f * R * 0.26 * u; cy = Y - R * 0.30 * u
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=col)
        # hair cap (side part)
        if not L.bald and L.hat not in ("toque", "guard", "captain", "beanie", "top"):
            P = []
            for k in range(18):
                a = math.pi * (0.06 + 0.88 * k / 17)
                P.append((x + math.cos(a) * r * 1.03 * -f, y + math.sin(a) * r * 1.03 + 0.002))
            P += [(x + r * 0.62 * f, y + r * 0.58), (x + r * 0.15 * f, y + r * 0.42), (x - r * 0.35 * f, y + r * 0.55)]
            self._npoly(d, P, L.hair, 0.0075)
            # a light sheen stroke
            a_ = self.P(x - r * 0.55 * f, y + r * 0.92); b_ = self.P(x - r * 0.05 * f, y + r * 0.98)
            d.line([a_, b_], fill=tuple(min(255, int(v * 1.35) + 20) for v in L.hair), width=int(0.006 * S))
        self._nface(d, x, y, r, f, p)
        self._nhat(d, c, r, ha, f)

    def _nface(self, d, x, y, r, f, p, fx_off=0.30, sweat=True):
        """eyes, brows, blush, mouth, beard and sweat for a head centred at (x, y) of size r (shared by noodle and blocky)."""
        L = self.look
        S = self.S
        skin = L.skin
        lk = p["look"]
        fx = x + fx_off * r * f + lk * 0.18 * r * f
        ey = y + 0.05 * r
        sep = 0.40 * r
        ex = [fx - sep * 0.48 * f, fx + sep * 0.52 * f]
        er = 0.095 * r
        eyes = p["eyes"]
        ink = NOODLE_INK
        lw = max(2, int(0.0072 * S))
        for cx in ex:
            if p["blink"] > 0.5 and eyes in ("dot", "wide", "smug"):
                a = self.P(cx - er * 1.2, ey + er * 0.1); b = self.P(cx + er * 1.2, ey - er * 1.0)
                d.arc([a[0], a[1], b[0], b[1]], 20, 160, fill=ink, width=lw)
            elif eyes == "happy" or p["face"] == "laugh":
                a = self.P(cx - er * 1.5, ey + er * 1.3); b = self.P(cx + er * 1.5, ey - er * 1.3)
                d.arc([a[0], a[1], b[0], b[1]], 200, 340, fill=ink, width=lw)
            elif eyes == "wide":
                self._ncirc(d, (cx, ey + er * 0.4), er * 2.1, (255, 255, 255), 0.0045)
                self._ncirc(d, (cx + 0.004 * f, ey + er * 0.3), er * 0.85, ink[:3], 0)
            elif eyes == "smug":
                self._ncirc(d, (cx, ey - er * 0.1), er * 1.05, ink[:3], 0)
                a = self.P(cx - er * 1.5, ey + er * 1.4); b = self.P(cx + er * 1.5, ey + er * 0.0)
                skc = tuple(int(v * 0.97) for v in skin)
                d.rectangle([a[0], a[1], b[0], b[1]], fill=skc)
                d.line([self.P(cx - er * 1.6, ey + er * 0.05), self.P(cx + er * 1.6, ey - er * 0.05)], fill=ink, width=lw)
            else:
                self._ncirc(d, (cx, ey), er, ink[:3], 0)
                self._ncirc(d, (cx + er * 0.3 * f, ey + er * 0.35), er * 0.28, (255, 255, 255), 0)
        if L.glasses:
            for cx in ex:
                X_, Y_ = self.P(cx, ey); R_ = er * 2.5 * S
                d.ellipse([X_ - R_, Y_ - R_, X_ + R_, Y_ + R_], outline=ink, width=lw)
            d.line([self.P(ex[0] + er * 2.5 * (1 if ex[0] < ex[1] else -1), ey), self.P(ex[1] - er * 2.5 * (1 if ex[0] < ex[1] else -1), ey)], fill=ink, width=lw)
        # thick angled brows
        b = p["brows"]
        bw = max(3, int(0.0105 * S))
        for k, cx in enumerate(ex):
            inner = 1 if (k == 1) == (f > 0) else -1
            by = ey + er * 3.0 + b * 0.010
            lift_in = -b * 0.012 if b < 0 else b * 0.004
            lift_out = b * 0.010 if b > 0 else 0.0
            pa = (cx - er * 1.9 * inner * -1, by + lift_out) if False else None
            a_ = (cx - er * 1.9, by + (lift_in if inner < 0 else lift_out))
            b_ = (cx + er * 1.9, by + (lift_in if inner > 0 else lift_out))
            if b < 0:
                if inner > 0:
                    b_ = (b_[0], b_[1] + b * 0.018)
                else:
                    a_ = (a_[0], a_[1] + b * 0.018)
            d.line([self.P(*a_), self.P(*b_)], fill=ink, width=bw)
            for q in (a_, b_):
                X_, Y_ = self.P(*q); rr = bw / 2
                d.ellipse([X_ - rr, Y_ - rr, X_ + rr, Y_ + rr], fill=ink)
        if p["blush"] > 0:
            for cx in ex:
                X_, Y_ = self.P(cx + 0.006 * f, ey - er * 2.6); rr = er * 1.6 * S
                d.ellipse([X_ - rr, Y_ - rr * 0.7, X_ + rr, Y_ + rr * 0.7], fill=(244, 156, 160))
        # mouth
        mx = fx + 0.03 * r * f
        my = y - 0.36 * r
        mw = 0.32 * r
        face = p["face"]
        op = max(p["mouth_open"], p["talk"])
        MOUTH = (110, 30, 44)
        if L.beard and sum(L.beard) > 600:  # white beard: add a chin tuft
            P_ = [(mx + math.cos(a_) * mw * 1.05, my - 0.30 * r + math.sin(a_) * 0.42 * r) for a_ in [math.pi * (1.0 + k / 14) for k in range(15)]]
            self._npoly(d, P_, L.beard, 0.0055)
        if face in ("laugh", "grin") or op > 0.12:
            if face in ("laugh", "grin"):
                hgt = 0.34 * r if face == "laugh" else 0.26 * r
                w2 = mw * 1.25
            else:
                hgt = 0.05 * r + 0.24 * r * op
                w2 = mw * (0.55 if face == "o" else 0.85) * p.get("mouth_w", 1.0)
            a = self.P(mx - w2, my + 0.06 * r + hgt * 0.15); b2 = self.P(mx + w2, my - hgt)
            box = [a[0], a[1] - (b2[1] - a[1]), b2[0], b2[1]]
            if face in ("laugh", "grin") or op > 0.5:
                d.chord(box, 0, 180, fill=MOUTH, outline=ink, width=lw)
                # top teeth band
                tw = (b2[0] - a[0]) * 0.86; tx = (a[0] + b2[0]) / 2; th = (b2[1] - a[1]) * 0.30
                d.rectangle([tx - tw / 2, a[1] + lw * 0.6, tx + tw / 2, a[1] + lw * 0.6 + th], fill=(255, 255, 255))
                if face == "laugh":
                    tg = self.P(mx, my - hgt * 0.78)
                    d.ellipse([tg[0] - w2 * S * 0.45, tg[1] - th * 0.6, tg[0] + w2 * S * 0.45, tg[1] + th * 0.9], fill=(220, 100, 110))
                d.chord(box, 0, 180, outline=ink, width=lw)
            else:
                d.ellipse([a[0], a[1], b2[0], b2[1]], fill=MOUTH, outline=ink, width=lw)
        elif face == "smile":
            a, b2 = self.P(mx - mw, my + 0.14 * r), self.P(mx + mw, my - 0.14 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 15, 165, fill=ink, width=bw)
        elif face == "smirk":
            a, b2 = self.P(mx - mw, my + 0.12 * r), self.P(mx + mw, my - 0.12 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 5 if f > 0 else 95, 85 if f > 0 else 175, fill=ink, width=bw)
            d.line([self.P(mx - mw * 0.9 * f, my + 0.01 * r), self.P(mx, my - 0.01 * r)], fill=ink, width=bw)
        elif face == "frown":
            a, b2 = self.P(mx - mw * 0.8, my), self.P(mx + mw * 0.8, my - 0.24 * r)
            d.arc([a[0], a[1], b2[0], b2[1]], 200, 340, fill=ink, width=bw)
        elif face == "grit":
            a, b2 = self.P(mx - mw * 0.9, my + 0.08 * r), self.P(mx + mw * 0.9, my - 0.08 * r)
            d.rounded_rectangle([a[0], a[1], b2[0], b2[1]], radius=int(0.02 * r * S), fill=(255, 255, 255), outline=ink, width=lw)
            d.line([self.P(mx - mw * 0.9, my), self.P(mx + mw * 0.9, my)], fill=ink, width=max(2, lw // 2))
        elif face == "o":
            self._ncirc(d, (mx, my), 0.08 * r, MOUTH, 0.005)
        else:
            d.line([self.P(mx - mw * 0.6, my), self.P(mx + mw * 0.6, my)], fill=ink, width=bw)
        if L.beard:
            mb = L.beard
            # mustache: one wide soft blob under the nose, curled at the ends
            P_ = []
            for k in range(24):
                a_ = 2 * math.pi * k / 24
                rx_ = mw * 1.05; ry_ = 0.10 * r * (1.0 - 0.35 * abs(math.cos(a_)))
                P_.append((mx + math.cos(a_) * rx_, my + 0.16 * r + math.sin(a_) * ry_ - 0.05 * r * abs(math.cos(a_)) ** 3))
            self._npoly(d, P_, mb, 0.0055)
        if p["sweat"] > 0 and sweat:
            sx, sy = x - 0.78 * r * f, y + 0.35 * r
            self._npoly(d, [(sx, sy + 0.026), (sx - 0.011, sy), (sx, sy - 0.011), (sx + 0.011, sy)], (160, 215, 255), 0.004)

    def _nhat(self, d, c, r, ha, f):
        L = self.look
        x, y = c
        hc = L.hat_col
        lite = tuple(min(255, int(v * 1.25) + 18) for v in hc)
        if L.hat in ("guard", "captain"):
            # dome cap + brim + gold star badge
            P = [(x + math.cos(a) * r * 1.0, y + 0.52 * r + math.sin(a) * r * 0.66) for a in [math.pi * k / 16 for k in range(17)]]
            self._npoly(d, P, hc, 0.0075)
            X_, Y_ = self.P(x - 0.25 * r * f, y + 0.95 * r)
            d.ellipse([X_ - 0.09 * r * self.S, Y_ - 0.05 * r * self.S, X_ + 0.25 * r * self.S, Y_ + 0.05 * r * self.S], fill=lite)
            self._npoly(d, [(x - r * 1.02, y + r * 0.46), (x + r * 1.02, y + r * 0.46), (x + r * 1.02, y + r * 0.60), (x - r * 1.02, y + r * 0.60)],
                        tuple(int(v * 0.7) for v in hc), 0.0065)
            self._npoly(d, [(x + r * 0.1 * f, y + r * 0.50), (x + r * 1.32 * f, y + r * 0.36), (x + r * 1.28 * f, y + r * 0.50), (x + r * 0.2 * f, y + r * 0.60)],
                        (28, 26, 34), 0.006)
            if L.beard is None or L.hat == "guard":
                self._star(d, (x + 0.2 * r * f, y + 0.84 * r), 0.15 * r, (238, 196, 74))
            else:
                self._ncirc(d, (x + 0.2 * r * f, y + 0.84 * r), 0.12 * r, (238, 196, 74), 0.004)
        elif L.hat == "beanie":
            P = [(x + math.cos(a) * r * 1.05, y + 0.2 * r + math.sin(a) * r * 0.92) for a in [math.pi * k / 16 for k in range(17)]]
            self._npoly(d, P, hc, 0.0075)
            self._npoly(d, [(x - r * 1.07, y + r * 0.14), (x + r * 1.07, y + r * 0.14), (x + r * 1.07, y + r * 0.38), (x - r * 1.07, y + r * 0.38)],
                        tuple(int(v * 0.8) for v in hc), 0.0065)
            self._ncirc(d, (x, y + r * 1.15), r * 0.18, tuple(int(v * 0.8) for v in hc), 0.0055)
        else:
            self._hat_classic(d, c, r, ha, f)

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

    def _hat_classic(self, d, c, r, ha, f):
        return self._hat(d, c, r, ha, f)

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
