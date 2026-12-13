"""Reusable story runner: turns a story module (script + cast + sets + shots) into finished videos.

A story module (videos/NNN-slug/story.py) defines:
  SENTENCES        list of (text, [highlight words])   (or in script_data.py)
  LOOKS            {name: Look | archetype key in library.CAST}
  SET_BUILDERS     {set name: fn(mesh) -> [meshes]}      (library.SETS has ready ones)
  SHADOW           {set name: (cx, cy, cz, half_size)}
  build_shots()    -> (shots, end) using D.s0/D.s1/D.word anchors; each shot: dict(t0, t1, fn, amb, trans, sfx)
  optional: signs(key) -> PIL image, extra_units() -> {name: Mesh}, VOICE=dict(speed=1.38, gap=0.08), CROWD={kind: (text, voices)}

Run:  python -m engine3d.director videos/NNN-slug            full render (+ iPhone copies)
      python -m engine3d.director videos/NNN-slug --stills 1,5,9
      python -m engine3d.director videos/NNN-slug --sheet       contact sheet, one still per shot
"""
import importlib.util, json, math, os, subprocess, sys, time
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, ROOT)

from engine3d.gl3d import Renderer, Mesh, Obj, Sprite, M, T, S, RX, RY, RZ, normalize
from engine3d import rig as RG
from engine3d.rig import Look, Rig
from engine3d import audio3d as A
from engine3d import library as L

FPS = 30
W, H = 1080, 1920
SZ = 2.3
FONT = os.path.join(ROOT, "assets", "fonts", "Nunito-Variable.ttf")   # OFL, Google Fonts; drawn at its Black weight
KOKORO_DIR = os.path.expanduser("~/.cache/kokoro")

ST = None          # the loaded story module
TMP = "/tmp/story"
_TL = None
_ENV = None        # voice loudness envelope at 100 Hz for lip sync
_W = {}


# ================================================================== math helpers
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease(x):
    x = clamp(x); return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp(x); return 1 - (1 - x) ** 3


def back_out(x, s=1.6):
    """ease out with a small overshoot (animation 'settle')."""
    x = clamp(x) - 1
    return 1 + (s + 1) * x ** 3 + s * x ** 2


def lerp(a, b, k):
    return tuple(np.asarray(a, "f8") + (np.asarray(b, "f8") - np.asarray(a, "f8")) * k)


# ================================================================== timeline anchors
def timeline():
    global _TL
    if _TL is None:
        _TL = json.load(open(os.path.join(TMP, "timeline.json")))
    return _TL


def s0(i):
    return timeline()["sentences"][i]["t0"]


def s1(i):
    return timeline()["sentences"][i]["t1"]


def word(i, w, nth=0):
    import re
    k = 0
    for wd in timeline()["sentences"][i]["words"]:
        if re.sub(r"[^a-z0-9']", "", wd["text"].lower()) == re.sub(r"[^a-z0-9']", "", w.lower()):
            if k == nth:
                return wd["t0"]
            k += 1
    raise KeyError((i, w))


def voice_level(g):
    """0..1 loudness of the narration at global time g (smoothed), used for lip sync."""
    if _ENV is None:
        return 0.0
    i = int(g * 100)
    return float(_ENV[i]) if 0 <= i < len(_ENV) else 0.0


# ================================================================== acting helpers
def pmix(a, b, k):
    """pose blend that allows overshoot (k may go a little past 1)."""
    out = {}
    for key in set(a) | set(b):
        va, vb = a.get(key, RG.BASE.get(key)), b.get(key, a.get(key, RG.BASE.get(key)))
        if isinstance(va, (int, float)) and isinstance(vb, (int, float)) and not isinstance(va, bool) and not isinstance(vb, bool):
            out[key] = va + (vb - va) * k
        else:
            out[key] = vb if k >= 0.5 else va
    return out


def _seq_core(t, keys, xf, squash):
    i = 0
    for k, (ts, _) in enumerate(keys):
        if t >= ts:
            i = k
    ts, fn = keys[i]
    p = fn(max(0.0, t - ts))
    if i > 0 and t - ts < xf:
        u = (t - ts) / xf
        prev = keys[i - 1][1](t - keys[i - 1][0])
        p = pmix(prev, p, back_out(u, 2.2))
        p["squash"] = p.get("squash", 1.0) + squash * math.sin(math.pi * u) * (1 if i % 2 else -0.7)
    return p


ARM_KEYS = ("ua_f", "la_f", "ua_b", "la_b")


def seq(t, keys, xf=0.26, squash=0.16, seed=0.0):
    """Acting timeline. keys: [(start_time, fn(local_t) -> pose), ...] sorted.
    Crossfades each change with an overshooting ease and a squash-and-stretch bump; the forearms
    trail the upper arms (follow-through) so moves read as one fluid, bouncy action."""
    p = _seq_core(t, keys, xf, squash)
    lag = _seq_core(t - 0.09, keys, xf, squash)
    lag2 = _seq_core(t - 0.17, keys, xf, squash)
    for k in ARM_KEYS:
        if isinstance(p.get(k), (int, float)) and isinstance(lag.get(k), (int, float)):
            w = 0.35 if k.startswith("ua") else 0.6
            p[k] = p[k] * (1 - w) + (lag[k] * 0.6 + lag2.get(k, lag[k]) * 0.4) * w
    return life(p, t, seed)


def life(p, t, seed=0.0):
    """secondary motion: blinks, a breathing bounce, a little sway and head drift, eyes looking about."""
    p = dict(p)
    if not p.get("blink"):
        # irregular blinks, roughly every 0.4-2.8 s, 4 frames long
        u = t + seed * 1.7
        cell = math.floor(u / 1.6)
        p["blink"] = 1.0 if 0.0 <= u - cell * 1.6 - _h(cell, seed) * 1.2 < 0.13 else 0.0
    # eye darts: hold a gaze 0.4-0.9 s, then snap to a new one; now and then a quick brow flick
    if p.get("look", 0.0) == 0.0 and not p.get("eyes") in ("happy",):
        u = t + seed * 2.3
        cell = math.floor(u / 0.65)
        a, b = _h(cell, seed + 7) * 0.7 - 0.35, _h(cell + 1, seed + 7) * 0.7 - 0.35
        p["look"] = a + (b - a) * ease(clamp((u - cell * 0.65 - 0.57) / 0.08))
    cellb = math.floor((t + seed * 0.9) / 2.2)
    if _h(cellb, seed + 3) > 0.55:
        ub = (t + seed * 0.9) - cellb * 2.2 - 0.6
        if 0.0 <= ub < 0.35:
            p["brows"] = p.get("brows", 0.0) + 0.35 * math.sin(math.pi * ub / 0.35)
    br = math.sin(t * 2 * math.pi / 2.6 + seed)
    p["bob"] = p.get("bob", 0.0) + 0.0055 * br
    p["squash"] = p.get("squash", 1.0) + 0.018 * br
    p["lean"] = p.get("lean", 0.0) + 1.6 * math.sin(t * 1.9 + seed * 2.1)
    p["head"] = p.get("head", 0.0) + 3.0 * math.sin(t * 1.4 + seed * 1.3)
    return p


def _h(n, seed=0.0):
    """stable hash of an integer cell to 0..1"""
    x = math.sin(n * 127.1 + seed * 311.7) * 43758.5453
    return x - math.floor(x)


def lip(p, g, amount=1.0, start=None, end=None):
    """sync the mouth to the narration loudness at global time g (between start and end if given)."""
    if (start is not None and g < start) or (end is not None and g > end):
        return p
    lv = voice_level(g)
    p = dict(p)
    p["talk"] = max(p.get("talk", 0.0), clamp(lv * 1.3) * amount)
    # talk with the whole body: head nods and a small bounce on the syllables
    beat = math.sin(g * 2 * math.pi * 2.3)
    p["head"] = p.get("head", 0.0) + 7.0 * lv * beat * amount
    p["bob"] = p.get("bob", 0.0) + 0.006 * lv * abs(beat) * amount
    p["squash"] = p.get("squash", 1.0) + 0.03 * lv * abs(beat) * amount
    p["brows"] = p.get("brows", 0.0) + 0.3 * lv * max(0.0, beat) * amount
    p["mouth_w"] = 0.8 + 0.45 * math.sin(g * 17.0) ** 2
    return p


def hop(t, t0, dur=0.45, height=0.35):
    """vertical offset and squash for a hop starting at t0: returns (dy, squash)."""
    u = (t - t0) / dur
    if u < -0.12 or u > 1.12:
        return 0.0, 1.0
    if u < 0:
        return 0.0, 1.0 - 0.18 * math.sin(math.pi * (u + 0.12) / 0.12)    # anticipation crouch
    if u > 1:
        return 0.0, 1.0 - 0.15 * math.sin(math.pi * (u - 1) / 0.12)       # landing squash
    return height * 4 * u * (1 - u), 1.0 + 0.12 * math.sin(math.pi * u)


def path(t, keys):
    """keys: [(time, (x, y, z)), ...]. Returns (pos, speed m/s, dir_x) with eased stops."""
    if t <= keys[0][0]:
        return keys[0][1], 0.0, 0.0
    if t >= keys[-1][0]:
        return keys[-1][1], 0.0, 0.0
    for a, b in zip(keys, keys[1:]):
        if a[0] <= t <= b[0]:
            d = max(1e-6, b[0] - a[0]); u = (t - a[0]) / d
            pa, pb = np.asarray(a[1], "f8"), np.asarray(b[1], "f8")
            e = ease(u)
            pos = pa + (pb - pa) * e
            spd = float(np.linalg.norm(pb - pa)) / d * 6 * u * (1 - u) * 1.0
            return tuple(pos), spd, float(pb[0] - pa[0])
    return keys[-1][1], 0.0, 0.0


def walker(t, keys, act_still=None, seed=0.0, **kw):
    """an actor that walks along path keys and idles when stopped. Returns (pos, pose, dir_x)."""
    pos, spd, dx = path(t, keys)
    still = (act_still or (lambda tt: RG.idle(tt, seed)))(t)
    if spd > 0.05:
        k = clamp(spd / 0.6)
        mv = RG.walk(t, speed=clamp(spd / 1.3, 0.6, 1.4), seed=seed) if spd < 2.6 else RG.run(t, seed)
        p = pmix(still, mv, k)
    else:
        p = still
    p.update(kw)
    return pos, life(p, t, seed), dx


# ================================================================== camera helpers
def cam_keys(t, keys, shake=0.025, seed=0.0, curve=ease):
    """keys: [(time, eye, target, fov[, roll])]. Eased between keys, plus handheld drift."""
    if t <= keys[0][0]:
        k = keys[0]; e, g, f = k[1], k[2], k[3]; r = k[4] if len(k) > 4 else 0.0
    elif t >= keys[-1][0]:
        k = keys[-1]; e, g, f = k[1], k[2], k[3]; r = k[4] if len(k) > 4 else 0.0
    else:
        for a, b in zip(keys, keys[1:]):
            if a[0] <= t <= b[0]:
                u = curve((t - a[0]) / max(1e-6, b[0] - a[0]))
                e = lerp(a[1], b[1], u); g = lerp(a[2], b[2], u); f = a[3] + (b[3] - a[3]) * u
                r = (a[4] if len(a) > 4 else 0.0) * (1 - u) + (b[4] if len(b) > 4 else 0.0) * u
                break
    e = np.asarray(e, "f8") + shake * np.array([math.sin(t * 1.3 + seed), math.sin(t * 1.1 + 2 + seed) * 0.6, math.sin(t * 0.9 + 4 + seed)])
    return dict(eye=tuple(e), target=tuple(g), fov=f, roll=r)


def orbit(t, d, center, radius, height, a0, a1, fov=42, look_h=0.0, curve=ease):
    """arc around center from angle a0 to a1 (degrees, 0 = +z)."""
    a = math.radians(a0 + (a1 - a0) * curve(t / max(1e-6, d)))
    c = np.asarray(center, "f8")
    eye = c + np.array([radius * math.sin(a), height, radius * math.cos(a)])
    return dict(eye=tuple(eye), target=tuple(c + np.array([0, look_h, 0])), fov=fov, roll=0.0)


def punch(cam, t, t_hit, amt=7.0, dur=0.35):
    """quick zoom-in kick on a beat (narrower fov that settles)."""
    u = (t - t_hit) / dur
    if 0 <= u <= 1:
        cam = dict(cam); cam["fov"] = cam["fov"] - amt * math.sin(math.pi * min(1, u * 2)) * (1 - u * 0.3)
    return cam


def jolt(cam, t, t_hit, amt=0.08, dur=0.4):
    """camera shake on an impact."""
    u = (t - t_hit) / dur
    if 0 <= u <= 1:
        k = amt * (1 - u)
        e = np.asarray(cam["eye"], "f8") + k * np.array([math.sin(t * 61), math.sin(t * 53 + 1), 0])
        cam = dict(cam); cam["eye"] = tuple(e)
    return cam


def act(who, x, y, z, pose, facing=None, face_to=None, props=None, size=SZ, px=640, cast=True, right=None, up=None,
        sx=1.0, sy=1.0, speaks=None):
    """place a character. speaks=(g0, g1) lip-syncs it to the narration in that global time window."""
    return dict(who=who, ground=(x, y, z), pose=pose, facing=facing, face_to=face_to, props=props, size=size, px=px, cast=cast,
                right=right, up=up, sx=sx, sy=sy, speaks=speaks)


def beam_xf(p0, p1, th):
    p0, p1 = np.asarray(p0, "f8"), np.asarray(p1, "f8")
    v = p1 - p0; Ln = float(np.linalg.norm(v)) + 1e-9; v /= Ln
    yaw = math.atan2(v[0], v[2]); pitch = math.asin(clamp(v[1], -1, 1))
    return M(T(*((p0 + p1) / 2)), RY(yaw), RX(-pitch), S(th, th, Ln))


def flock(t, center, n=3, r=12, h=9, speed=0.35, seed=0.0):
    """gulls circling: list of ('gull', matrix) extras."""
    c = np.asarray(center, "f8")
    out = []
    for k in range(n):
        a = t * speed + k * 2.1 + seed
        flap = 1.0 + 0.15 * math.sin(t * 9 + k)
        out.append(("gull", M(T(c[0] + r * math.cos(a), h + k + 0.4 * math.sin(t * 2 + k), c[2] + r * math.sin(a)), RY(-a), S(1.3, 1.3 * flap, 1.3))))
    return out


def smoke(t, base, n=6, rise=3.0, period=3.0, size=0.6, seed=0.0, key="smoke"):
    """rising, growing puffs from a chimney or steam source."""
    out = []
    b = np.asarray(base, "f8")
    for k in range(n):
        u = ((t + seed) / period + k / n) % 1.0
        s = size * (0.4 + 1.2 * u)
        p = b + np.array([0.6 * u + 0.15 * math.sin(t + k), rise * u, 0.2 * math.sin(t * 0.7 + k)])
        out.append((key, M(T(*p), S(s * (1 - 0.6 * u ** 3)))))
    return out


def dust(t, center, n=12, spread=(3, 2, 3), seed=0.0):
    """floating light motes (atmosphere for interiors)."""
    rng = np.random.default_rng(int(seed * 100) + 7)
    base = rng.uniform(-1, 1, (n, 3)) * np.asarray(spread) + np.asarray(center)
    out = []
    for k in range(n):
        p = base[k] + np.array([0.2 * math.sin(t * 0.3 + k), 0.15 * math.sin(t * 0.25 + k * 2), 0.2 * math.cos(t * 0.35 + k)])
        out.append(("mote", M(T(*p), S(0.035))))
    return out


# ================================================================== worker rendering
def _look(name):
    v = ST.LOOKS[name]
    return L.CAST[v] if isinstance(v, str) else v


def _worker_init():
    global _ENV
    r = Renderer(W, H, ss=1.5, shadow_res=2048)
    _W["r"] = r
    _W["sets"] = {}
    units = L.unit_meshes()
    if hasattr(ST, "extra_units"):
        units.update(ST.extra_units())
    _W["units"] = {k: r.build(m) for k, m in units.items()}
    _W["sprites"] = {}
    _W["signs"] = {}
    _W["rigs"] = {}
    _W["shots"], _W["end"] = get_shots()
    _W["chunks"] = caption_chunks()
    _W["font"] = {}
    ep = os.path.join(TMP, "envelope.npy")
    if os.path.exists(ep):
        _ENV = np.load(ep)


def _set(name):
    if name not in _W["sets"]:
        m = Mesh()
        parts = ST.SET_BUILDERS[name](m)
        _W["sets"][name] = [_W["r"].build(p) for p in parts]
    return _W["sets"][name]


def _sign(key):
    if key not in _W["signs"]:
        im = ST.signs(key)
        sp = Sprite(_W["r"], im.size[0], im.size[1]); sp.upload(im)
        _W["signs"][key] = sp
    return _W["signs"][key]


NO_SHADOW = {"dash", "spark", "heat", "mote", "puff", "smoke", "wavestrip"}


# ================================================================== crowds (DETAIL_GAP phase 2)
# Cheap background people: each look/mode/facing has a short cycle of cached frames, so a crowd costs
# almost nothing per frame. A story opts in with CROWDS = {set name: fn(g) -> [member]}; a spec can turn
# it off with crowd=False. Members closer than 5 m, or in front of the subject near the frame centre, are dropped.
CROWD_PX = 256
_CYCLES = {"walk": (8, 1 / 1.6), "watch": (8, 2.6), "laugh": (4, 1 / 5.5)}


def crowd_member(who, pos, mode="watch", heading=None, phase=0.0):
    return dict(who=who, pos=tuple(pos), mode=mode, heading=heading, phase=phase)


def crowd_lane(g, looks, x, z0, z1, n, speed=1.1, seed=0.0, y=0.0):
    """n people walking up and down a lane at x between z0 and z1 (wrapping at the ends)."""
    out = []
    L_ = z1 - z0
    for k in range(n):
        dirn = 1 if k % 2 == 0 else -1
        off = (_h(k, seed) * L_ + dirn * speed * g) % L_
        z = z0 + off
        out.append(crowd_member(looks[k % len(looks)], (x + 0.7 * (_h(k, seed + 1) - 0.5), y, z), "walk", (0, 0, dirn), _h(k, seed + 2)))
    return out


def _crowd_frame(r, who, mode, k, facing):
    key = ("crowd", who, mode, k, facing)
    if key not in _W["sprites"]:
        rig_key = (who, CROWD_PX)
        if rig_key not in _W["rigs"]:
            _W["rigs"][rig_key] = Rig(_look(who), CROWD_PX)
        nfr, per = _CYCLES[mode]
        tt = per * k / nfr
        if mode == "walk":
            pose = RG.walk(tt, blink=0.0)
        elif mode == "laugh":
            pose = RG.laugh(tt)
        else:
            pose = life(RG.idle(tt), tt, 0.0); pose["blink"] = 1.0 if k == 3 else 0.0
        img = _W["rigs"][rig_key].draw(pose, facing=facing, props=None)
        sp = Sprite(r, CROWD_PX, CROWD_PX); sp.upload(img)
        _W["sprites"][key] = sp
    return _W["sprites"][key]


def crowd_sprites(spec, g, cam, right, actors_ground):
    fnc = getattr(ST, "CROWDS", {}).get(spec["set"]) if spec.get("crowd", True) else None
    if not fnc:
        return []
    r = _W["r"]
    eye = np.asarray(cam["eye"], "f8"); tgt = np.asarray(cam["target"], "f8")
    fwd = normalize(tgt - eye); td = float(np.linalg.norm(tgt - eye))
    up = normalize(np.cross(right, fwd))
    f = 1.0 / math.tan(math.radians(cam["fov"]) / 2)
    out = []
    for m in fnc(g):
        p = np.asarray(m["pos"], "f8")
        v = p + np.array([0, 1.0, 0]) - eye
        z = float(np.dot(v, fwd))
        if z < 5.0:
            continue
        sx = float(np.dot(v, right)) / z * f * H / W
        sy = float(np.dot(v, up)) / z * f
        if abs(sx) > 1.3 or abs(sy) > 1.4:
            continue
        if z < td * 0.95 and abs(sx) < 0.45:
            continue
        if any(np.hypot(p[0] - a[0], p[2] - a[2]) < 1.3 for a in actors_ground):
            continue
        if m["heading"] is not None:
            facing = 1 if np.dot(np.asarray(m["heading"], "f8"), right) >= 0 else -1
        else:
            facing = 1 if np.dot(tgt - p, right) >= 0 else -1
        nfr, per = _CYCLES[m["mode"]]
        k = int(((g / per) + m["phase"]) * nfr) % nfr
        sp = _crowd_frame(r, m["who"], m["mode"], k, facing)
        out.append(dict(sprite=sp, pos=(p[0], p[1] - RG.FOOT_Y * SZ, p[2]), w=SZ, h=SZ, cast=True))
    return out


def render_spec(spec, g):
    r = _W["r"]
    objs = list(_set(spec["set"]))
    for key, mat in spec.get("extra", []):
        u = _W["units"][key]
        objs.append(Obj(u.vm, u.vs, mat, cast=key not in NO_SHADOW))
    cam = spec["cam"]
    eye = np.asarray(cam["eye"]); tgt = np.asarray(cam["target"])
    fwd = normalize(tgt - eye); right = normalize(np.cross(fwd, (0, 1, 0)))
    roll = cam.get("roll", 0.0)
    up = normalize(np.array([0, 1, 0]) * math.cos(roll) + right * math.sin(roll))
    cam = dict(eye=tuple(eye), target=tuple(tgt), fov=cam["fov"], up=tuple(up))
    sprites = []
    for idx, a in enumerate(spec.get("actors", [])):
        key = (idx, a["px"])
        if key not in _W["sprites"]:
            _W["sprites"][key] = Sprite(r, a["px"], a["px"])
        sp = _W["sprites"][key]
        rk = (a["who"], a["px"])
        if rk not in _W["rigs"]:
            _W["rigs"][rk] = Rig(_look(a["who"]), a["px"])
        x, y, z = a["ground"]
        f = a["facing"]
        if f is None and a["face_to"] is not None:
            f = 1 if np.dot(np.asarray(a["face_to"]) - np.array([x, y, z]), right) >= 0 else -1
        pose = a["pose"]
        if a.get("speaks"):
            pose = lip(pose, g, 1.0, *a["speaks"])
        img = _W["rigs"][rk].draw(pose, facing=f or 1, props=a["props"])
        sp.upload(img)
        sz = a["size"]
        sx, sy = a.get("sx", 1.0), a.get("sy", 1.0)
        d_ = dict(sprite=sp, pos=(x, y - RG.FOOT_Y * sz, z), w=sz * sx, h=sz * sy, cast=a.get("cast", True))
        if a.get("right") is not None:
            d_["right"] = a["right"]; d_["up"] = a["up"]; d_["pos"] = (x, y, z)
        sprites.append(d_)
    sprites += crowd_sprites(spec, g, cam, right, [a["ground"] for a in spec.get("actors", [])])
    for key, pos, size, rvec in spec.get("signs", []):
        sp = _sign(key)
        sprites.append(dict(sprite=sp, pos=pos, w=size[0], h=size[1], right=rvec, cast=False, tint=0.6))
    sb = ST.SHADOW[spec["set"]]
    return r.render(objs, sprites, cam, spec["light"], g, shadow_box=sb, focus=spec.get("focus"), flash=spec.get("flash", 0.0),
                    dof=spec.get("dof", 1.4), blur_passes=spec.get("blur_passes", 1))


# ================================================================== shot finishing (DETAIL_GAP phase 1)
# Applied to every story's shots: coverage splits, camera creep on holds, pushes on highlighted words,
# whip-in roll, alternating dutch, per-frame impact shake and lens blur by distance. A shot can opt out with
# nosplit=True or camfx=False in its dict, and a spec can set its own dof / blur_passes.
SPLIT_MAX = 3.3
IMPACT = {"thud", "bag", "pop", "boing", "plop", "pry", "coins", "coin", "scoop", "punch"}


def _all_words():
    return [w for sn in timeline()["sentences"] for w in sn["words"]]


def _cam_moved(fn, D):
    """how far a shot's own camera travels, relative to its subject distance (designed moves are not split)."""
    try:
        a = fn(0.0, D, 0.0)["cam"]; b = fn(D, D, 0.0)["cam"]
        ea, eb, ta, tb = (np.asarray(x, "f8") for x in (a["eye"], b["eye"], a["target"], b["target"]))
        dist = max(0.5, float(np.linalg.norm(ea - ta)))
        return float(np.linalg.norm(ea - eb) + np.linalg.norm(ta - tb)) / dist + abs(a["fov"] - b["fov"]) / a["fov"]
    except Exception:
        return 1.0


def finish_shots(shots, end):
    words = _all_words()
    out = []
    for sh in shots:
        D = sh["t1"] - sh["t0"]
        pieces = [(sh["t0"], sh["t1"], 0.0, 0)]
        if D > SPLIT_MAX and not sh.get("nosplit") and sh.get("camfx", True) and _cam_moved(sh["fn"], D) < 1.0:
            mid = sh["t0"] + D * 0.5
            cands = [w["t0"] for w in words if sh["t0"] + 1.3 < w["t0"] < sh["t1"] - 1.3]
            if cands:
                tc = min(cands, key=lambda x: abs(x - mid)) - 0.04
                pieces = [(sh["t0"], tc, 0.0, 0), (tc, sh["t1"], tc - sh["t0"], 1)]
        imp = [sh["t0"] + dt for dt, kind in sh["sfx"] if kind in IMPACT]
        for k, (a, b, off, alt) in enumerate(pieces):
            n = dict(sh)
            n.update(t0=a, t1=b, _fn=sh["fn"], _off=off, _D=D, _alt=alt)
            if k > 0:
                n["trans"] = "cut"; n["sfx"] = []
            n["impacts"] = [x - a for x in imp if a <= x < b]
            out.append(n)
    for i, n in enumerate(out):
        n["i"] = i
        n["hits"] = [w["t0"] - n["t0"] for w in words if w.get("hi") and n["t0"] <= w["t0"] < n["t1"]]
        n["fn"] = _wrap(n)
    return out, end


def _alt_cam(cam, alt, i, spec=None):
    if not alt:
        return cam
    if spec is not None and not spec.get("actors"):
        c = dict(cam); c["fov"] = cam["fov"] * 0.86     # diagram / object shots: a gentle zoom only
        return c
    eye = np.asarray(cam["eye"], "f8"); tgt = np.asarray(cam["target"], "f8")
    v = eye - tgt
    if i % 2 == 0:
        v = v * 0.72                                    # push in for the coverage cut
    else:
        a = math.radians(15 if i % 4 == 1 else -15)     # step round the subject, a little closer
        v = np.array([v[0] * math.cos(a) + v[2] * math.sin(a), v[1], -v[0] * math.sin(a) + v[2] * math.cos(a)]) * 0.85
    c = dict(cam); c["eye"] = tuple(tgt + v)
    return c


def _is_hold(n, g):
    key = ("hold", n["i"])
    if key not in _W:
        try:
            a = n["_fn"](n["_off"], n["_D"], n["t0"] + 0.0)["cam"]
            b = n["_fn"](n["_off"] + (n["t1"] - n["t0"]), n["_D"], n["t1"])["cam"]
            ea, eb = np.asarray(a["eye"]), np.asarray(b["eye"])
            ta, tb = np.asarray(a["target"]), np.asarray(b["target"])
            dist = max(0.5, float(np.linalg.norm(ea - ta)))
            moved = (np.linalg.norm(ea - eb) + np.linalg.norm(ta - tb)) / dist
            _W[key] = moved < 0.12 and abs(a["fov"] - b["fov"]) / a["fov"] < 0.06
        except Exception:
            _W[key] = False
    return _W[key]


def cam_rules(cam, t, d, n, g, spec=None):
    cam = _alt_cam(cam, n["_alt"], n["i"], spec)
    if not n.get("camfx", True):
        return cam
    cam = dict(cam)
    f = cam["fov"]
    if _is_hold(n, g):
        f *= 1.0 - min(0.0022 * t * FPS, 0.13) * 0.8
    push = sum(0.035 * ease(clamp((t - th) / 0.25)) for th in n["hits"] if t >= th)
    f *= 1.0 - min(push, 0.10)
    cam["fov"] = f
    r = cam.get("roll", 0.0)
    if n["i"] % 3 == 1:
        r += math.radians(1.2)
    elif n["i"] % 3 == 2:
        r -= math.radians(1.2)
    if n["trans"] == "whip" and n["i"] > 0:
        r += math.radians(4.0) * (1 if n["i"] % 2 else -1) * (1 - ease(clamp(t / 0.5)))
    cam["roll"] = r
    fr_t = int(round(t * FPS))
    for ti in n["impacts"]:
        fr = fr_t - int(round(ti * FPS))
        if 0 <= fr < 7:
            eye = np.asarray(cam["eye"], "f8"); tgt = np.asarray(cam["target"], "f8")
            dist = float(np.linalg.norm(eye - tgt))
            fwd = (tgt - eye) / max(dist, 1e-6)
            rt = np.cross(fwd, (0, 1, 0)); rt = rt / max(np.linalg.norm(rt), 1e-6)
            amp = 0.010 * dist * (1 - fr / 7) * (1 if fr % 2 == 0 else -1)
            off = rt * amp + np.array([0, 1, 0]) * amp * -0.5
            cam["eye"] = tuple(eye + off); cam["target"] = tuple(tgt + off)
    return cam


def _wrap(n):
    def fn(t, d, g):
        spec = dict(n["_fn"](t + n["_off"], n["_D"], g))
        spec["cam"] = cam_rules(spec["cam"], t, d, n, g, spec)
        if spec["set"] in getattr(ST, "SUN_FOLLOW", ()) and not spec.get("sun_fixed"):
            # key light per shot: sun from behind the camera, 60 degrees to the side, keeping the preset's height
            c = spec["cam"]; Ld = spec["light"]
            fw = np.asarray(c["target"], "f8") - np.asarray(c["eye"], "f8"); fw[1] = 0.0
            fw = fw / max(np.linalg.norm(fw), 1e-6)
            sd = np.asarray(Ld.sun_dir, "f8"); hy = sd[1]; hr = math.sqrt(max(1e-6, 1 - hy * hy))
            a = math.radians(60 if n.get("sun_side", 1) > 0 else -60)
            bx, bz = -fw[0], -fw[2]
            hx, hz = bx * math.cos(a) - bz * math.sin(a), bx * math.sin(a) + bz * math.cos(a)
            spec["light"] = Ld.copy(sun_dir=(hx * hr, hy, hz * hr))
        if "dof" not in spec:
            c = spec["cam"]
            dist = spec.get("focus") or float(np.linalg.norm(np.asarray(c["eye"]) - np.asarray(c["target"])))
            if n["i"] == 0 and dist < 9:
                spec["dof"], spec["blur_passes"] = 0.45, 2
            elif dist < 5:
                spec["dof"], spec["blur_passes"] = 0.55, 2
            elif dist < 11:
                spec["dof"], spec["blur_passes"] = 0.9, 1
            elif dist < 25:
                spec["dof"], spec["blur_passes"] = 1.8, 1
            else:
                spec["dof"], spec["blur_passes"] = 6.0, 1
        return spec
    return fn


def get_shots():
    return finish_shots(*ST.build_shots())


def shot_at(g):
    shots = _W["shots"]
    i = max(k for k, s in enumerate(shots) if s["t0"] <= g + 1e-9)
    return i, shots[i]


def frame_at(g):
    shots = _W["shots"]
    i, sh = shot_at(g)
    t = g - sh["t0"]
    img = render_spec(sh["fn"](t, sh["t1"] - sh["t0"], g), g).astype(np.float32)
    if i > 0 and sh["trans"] in ("whip", "dissolve", "flash"):
        dur = {"whip": 0.16, "dissolve": 0.3, "flash": 0.18}[sh["trans"]]
        if t < dur:
            u = t / dur
            if sh["trans"] == "flash":
                img = img + (255 - img) * (1 - u) ** 2 * 0.85
            else:
                prev = shots[i - 1]
                pim = render_spec(prev["fn"](g - prev["t0"], prev["t1"] - prev["t0"], g), g).astype(np.float32)
                if sh["trans"] == "dissolve":
                    img = pim * (1 - ease(u)) + img * ease(u)
                else:
                    off_a = int(-W * 0.6 * ease(u)); off_b = int(W * 0.6 * (1 - ease(u)))
                    a = _smear(np.roll(pim, off_a, axis=1), 60); b = _smear(np.roll(img, off_b, axis=1), 60)
                    img = a * (1 - ease(u)) + b * ease(u)
    return np.clip(img, 0, 255).astype(np.uint8)


def _smear(img, n):
    c = np.cumsum(img, axis=1)
    out = (c[:, n:] - c[:, :-n]) / n
    return np.pad(out, ((0, 0), (n // 2, n - n // 2), (0, 0)), mode="edge")


# ================================================================== captions (one word at a time)
def caption_chunks():
    """one or two words at a time, lowercase as spoken, punctuation kept (the reference style)."""
    words = []
    for sn in timeline()["sentences"]:
        for w in sn["words"]:
            words.append(dict(t0=w["t0"], t1=w["t1"], text=w["text"].strip(), hi=w["hi"]))
    out = []
    i = 0
    while i < len(words):
        w = dict(words[i])
        # pair a short word with the next one when they fit on one line and nothing ends the phrase
        if i + 1 < len(words):
            nx = words[i + 1]
            core = w["text"].strip('"')
            if (len(core) <= 4 and not core[-1:] in ",.!?;:" and len(core) + len(nx["text"]) <= 11
                    and nx["t0"] - w["t1"] < 0.12):
                w["text"] = w["text"] + " " + nx["text"]; w["t1"] = nx["t1"]; w["hi"] = w["hi"] or nx["hi"]
                i += 1
        out.append(w); i += 1
    for a, b in zip(out, out[1:]):
        a["t1"] = min(b["t0"], a["t1"] + 0.35) if b["t0"] - a["t1"] > 0.35 else b["t0"]
    return out


def _cap_font(size):
    if size not in _W["font"]:
        f = ImageFont.truetype(FONT, size)
        try:
            f.set_variation_by_name("Black")
        except Exception:
            pass
        _W["font"][size] = f
    return _W["font"][size]


def draw_caption(arr, g):
    c = None
    for ch in _W["chunks"]:
        if ch["t0"] <= g < ch["t1"]:
            c = ch; break
    if not c:
        return arr
    im = Image.fromarray(arr).convert("RGBA")
    pop = 1.0 + 0.12 * max(0.0, 1 - (g - c["t0"]) / 0.08)
    txt = c["text"].lower().strip('"')
    size = int(96 * pop)
    font = _cap_font(size)
    while font.getlength(txt) > W * 0.86 and size > 50:
        size -= 6; font = _cap_font(size)
    cx, cy = W // 2, int(H * 0.63)
    # soft drop shadow
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((cx + 4, cy + 9), txt, font=font, fill=(0, 0, 0, 150), anchor="mm", stroke_width=12, stroke_fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(9))
    im.alpha_composite(sh)
    d = ImageDraw.Draw(im)
    d.text((cx, cy), txt, font=font, fill=(255, 255, 255), anchor="mm", stroke_width=11, stroke_fill=(14, 10, 18))
    return np.asarray(im.convert("RGB"))


def render_range(args):
    f0, f1, out_clean, out_cap = args
    if "r" not in _W:
        _worker_init()
    enc = ["-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "main", "-pix_fmt", "yuv420p"]
    src = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    pa = subprocess.Popen(src + enc + [out_clean], stdin=subprocess.PIPE)
    pb = subprocess.Popen(src + enc + [out_cap], stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        g = fi / FPS
        img = frame_at(g)
        pa.stdin.write(img.tobytes())
        pb.stdin.write(draw_caption(img, g).tobytes())
    pa.stdin.close(); pb.stdin.close(); pa.wait(); pb.wait()
    return f1 - f0


# ================================================================== audio
CROWD = {
    "laugh": ("Ha ha ha ha!", ["am_adam", "am_echo", "am_eric", "bm_george", "am_puck"], dict(seed=3, speed=1.3)),
    "laugh_c": ("Ha ha ha ha!", ["am_adam", "am_echo", "am_eric", "bm_george", "am_puck"], dict(seed=3, speed=1.3)),
    "gasp_c": ("Whoa!", ["am_adam", "am_echo", "am_eric", "bm_george", "am_puck", "bm_lewis"], dict(seed=4, speed=1.0)),
    "cheer_c": ("Hey! Hooray!", ["am_adam", "af_bella", "am_eric", "bf_emma", "am_puck", "af_nicole"], dict(seed=5, spread=0.4)),
    "boo_c": ("Boo! No way!", ["am_adam", "am_echo", "am_eric", "bm_george", "am_puck"], dict(seed=6)),
    "murmur_c": ("Hmm. What?", ["am_adam", "af_bella", "am_eric", "bf_emma", "am_puck"], dict(seed=7, speed=0.9)),
}


def build_audio(voice, shots, end, out_wav):
    import soundfile as sf
    n = int((end + 0.2) * A.SR)
    mix = np.zeros(n, "float32")
    v = np.zeros(n, "float32"); v[: len(voice)] = voice[:n]
    vpk = np.abs(v).max()
    beds = {}
    for sh in shots:
        k = sh["amb"]
        if k not in beds:
            beds[k] = A.AMB[k](end + 1, seed=hash(k) % 100)
            beds[k] = beds[k] / (np.abs(beds[k]).max() + 1e-9)
        i0, i1 = int(sh["t0"] * A.SR), min(n, int(sh["t1"] * A.SR))
        fade = int(0.08 * A.SR)
        seg = beds[k][i0:i1 + fade].copy()
        env = np.ones(len(seg), "float32"); env[:fade] = np.linspace(0, 1, fade); env[-fade:] = np.linspace(1, 0, fade)
        mix[i0:i0 + len(seg)] += (seg * env)[: n - i0] * 0.16
    crowd_lines = dict(CROWD); crowd_lines.update(getattr(ST, "CROWD", {}))
    cache = {}
    events = []
    for k, sh in enumerate(shots):
        if k > 0 and sh["trans"] != "cut":
            events.append((sh["t0"] - 0.12, "whip" if sh["trans"] == "whip" else "whoosh", 0.8))
        elif k > 0:
            events.append((sh["t0"] - 0.04, "whoosh", 0.3))     # soft swish on every hard cut
        for (dt, kind) in sh["sfx"]:
            events.append((sh["t0"] + dt, kind, 1.0))
    # light pops on highlighted words where nothing else is sounding (aim ~8 sounds per 10 s)
    taken = sorted(e[0] for e in events)
    for w in _all_words():
        if w.get("hi") and all(abs(w["t0"] - x) > 0.35 for x in taken):
            events.append((w["t0"], "tick", 0.35)); taken.append(w["t0"])
    for t, kind, gain in events:
        if kind in crowd_lines:
            if kind not in cache:
                txt, voices, kw = crowd_lines[kind]
                cache[kind] = A.crowd(txt, voices, KOKORO_DIR, **kw)
            y = cache[kind] * (0.55 if kind == "laugh" else 0.7)
        else:
            y = A.sfx(kind, seed=int(t * 100))
        i = max(0, int(t * A.SR))
        mix[i:i + len(y)] += (y * gain)[: max(0, n - i)] * 0.9
    envv = np.convolve(np.abs(v), np.ones(int(0.15 * A.SR)) / int(0.15 * A.SR), mode="same")
    duck = 1 - 0.45 * np.clip(envv / (envv.max() * 0.25 + 1e-9), 0, 1)
    mix = mix * duck * vpk * 0.9
    out = v + mix
    out = out / (np.abs(out).max() + 1e-9) * 0.95
    sf.write(out_wav, np.stack([out, out], axis=1), A.SR)


def _loudnorm_af(wav, target=-14.0):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    js = json.loads(r[r.rindex("{"): r.rindex("}") + 1])
    return (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
            f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")


def mux(video, wav, out, af):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", wav, "-af", af, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-ar", "48000", "-ac", "2", "-movflags", "+faststart", "-shortest", out], check=True)


def iphone_copy(src, out, max_mb=6.6):
    """720x1280 H.264 Main, yuv420p, AAC stereo, faststart; bitrate picked to land under max_mb."""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                               capture_output=True, text=True).stdout.strip())
    vk = int(max(350, (max_mb * 8 * 1024 * 0.94) / dur - 96))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264",
                    "-profile:v", "main", "-preset", "slow", "-b:v", f"{vk}k", "-maxrate", f"{int(vk * 1.25)}k", "-bufsize", f"{vk * 2}k",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", out], check=True)
    return os.path.getsize(out)


def make_voice():
    from engine import render as R
    import soundfile as sf
    os.makedirs(TMP, exist_ok=True)
    vc = dict(voice="am_michael", speed=1.33, gap=0.08)
    vc.update(getattr(ST, "VOICE", {}))
    a, tl = R.tts_sentences(ST.SENTENCES, voice=vc["voice"], speed=vc["speed"], gap=vc["gap"])
    sf.write(os.path.join(TMP, "voice.wav"), a, A.SR)
    json.dump(tl, open(os.path.join(TMP, "timeline.json"), "w"), indent=1)
    json.dump(tl, open(os.path.join(ST.OUT, "timeline.json"), "w"), indent=1)
    # lip-sync envelope, 100 Hz, 0..1
    hop_ = A.SR // 100
    nfr = len(a) // hop_
    rms = np.sqrt(np.mean(a[: nfr * hop_].reshape(nfr, hop_) ** 2, axis=1))
    rms = np.convolve(rms, np.ones(4) / 4, mode="same")
    np.save(os.path.join(TMP, "envelope.npy"), (rms / (np.percentile(rms, 95) + 1e-9)).astype("float32"))
    return a, tl


# ================================================================== loading + CLI
def load(story_dir):
    global ST, TMP, _TL
    story_dir = os.path.abspath(story_dir)
    sys.path.insert(0, story_dir)
    spec = importlib.util.spec_from_file_location("story", os.path.join(story_dir, "story.py"))
    mod = importlib.util.module_from_spec(spec)
    sys.modules["story"] = mod
    spec.loader.exec_module(mod)
    if not hasattr(mod, "OUT"):
        mod.OUT = story_dir
    if not hasattr(mod, "SENTENCES"):
        from script_data import SENTENCES
        mod.SENTENCES = SENTENCES
    ST = mod
    TMP = getattr(mod, "TMP", "/tmp/" + os.path.basename(story_dir))
    _TL = None
    os.makedirs(TMP, exist_ok=True)
    return mod


def main(argv=None):
    global _ENV
    args = list(sys.argv[1:] if argv is None else argv)
    load(args.pop(0))
    if "--voice" in args or not os.path.exists(os.path.join(TMP, "timeline.json")) or not os.path.exists(os.path.join(TMP, "envelope.npy")):
        _, tl = make_voice()
        print(f"voice: {tl['end']:.2f}s, {sum(len(s['words']) for s in tl['sentences'])} words", flush=True)
    if "--stills" in args or "--sheet" in args:
        _worker_init()
        if "--sheet" in args:
            ts = [(s["t0"] + s["t1"]) / 2 for s in _W["shots"]]
        else:
            ts = [float(x) for x in args[args.index("--stills") + 1].split(",")]
        ims = []
        for g in ts:
            im = Image.fromarray(draw_caption(frame_at(g), g))
            im.save(os.path.join(TMP, f"still_{g:05.2f}.png")); ims.append(im)
            print("still", round(g, 2), flush=True)
        if "--sheet" in args:
            cols = 6; tw, th = 270, 480
            rows = math.ceil(len(ims) / cols)
            sheet = Image.new("RGB", (cols * tw, rows * th), (20, 20, 24))
            for k, im in enumerate(ims):
                sheet.paste(im.resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
            sheet.save(os.path.join(TMP, "sheet.png")); print("sheet", os.path.join(TMP, "sheet.png"))
        return
    t0 = time.time()
    import soundfile as sf
    voice, _ = sf.read(os.path.join(TMP, "voice.wav"), dtype="float32")
    shots, end = get_shots()
    nf = int(end * FPS)
    workers = int(os.environ.get("WORKERS", "4"))
    step = math.ceil(nf / workers)
    jobs = [(k, min(nf, k + step), os.path.join(TMP, f"seg{k:05d}.mp4"), os.path.join(TMP, f"segc{k:05d}.mp4")) for k in range(0, nf, step)]
    with Pool(workers, initializer=_worker_init) as pool:
        done = 0
        for n in pool.imap_unordered(render_range, jobs):
            done += n
            print(f"frames {done}/{nf}  {time.time() - t0:.0f}s", flush=True)
    for tag in ("clean", "cap"):
        lst = os.path.join(TMP, f"{tag}.txt")
        open(lst, "w").write("".join(f"file '{j[2] if tag == 'clean' else j[3]}'\n" for j in jobs))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", os.path.join(TMP, f"{tag}.mp4")], check=True)
    wav = os.path.join(TMP, "mix.wav")
    build_audio(voice, shots, end, wav)
    af = _loudnorm_af(wav)
    out = ST.OUT
    mux(os.path.join(TMP, "cap.mp4"), wav, os.path.join(out, "video.mp4"), af)
    mux(os.path.join(TMP, "clean.mp4"), wav, os.path.join(out, "video-nocaptions.mp4"), af)
    s1_ = iphone_copy(os.path.join(out, "video.mp4"), os.path.join(out, "video-iphone.mp4"))
    s2_ = iphone_copy(os.path.join(out, "video-nocaptions.mp4"), os.path.join(out, "video-nocaptions-iphone.mp4"))
    info = dict(seconds=round(end, 2), frames=nf, render_seconds=round(time.time() - t0, 1), workers=workers, shots=len(shots),
                iphone_bytes=s1_, iphone_nocaptions_bytes=s2_)
    json.dump(info, open(os.path.join(out, "render_info.json"), "w"), indent=1)
    print(info)


if __name__ == "__main__":
    # run through the importable module so story files and the runner share one state
    from engine3d import director as _D
    _D.main()
