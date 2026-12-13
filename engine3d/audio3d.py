"""Synthesized ambience + sound effects, plus Kenney CC0 recordings (assets/sfx/kenney) when present.
Crowd laughs / gasps are built from the local Kokoro voices saying short
syllables, layered and pitch-shifted, so they are original and license-clean."""
import hashlib, os
import numpy as np

SR = 24000


def _lp(x, k):
    k = max(1, int(k))
    return np.convolve(x, np.ones(k) / k, mode="same")


def _env(n, a=0.005, d=0.25):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def noise(n, seed=0):
    return np.random.default_rng(seed).standard_normal(n).astype("float32")


# ---------------------------------------------------------------- ambience beds
def amb_waves(dur, seed=1, level=0.18):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = _lp(noise(n, seed), 30) * 3
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 5.3 + 1) * np.sin(2 * np.pi * t / 3.1)
    lap = np.zeros(n, "float32")
    rng = np.random.default_rng(seed + 5)
    for s in rng.uniform(0, dur, int(dur * 0.9)):
        i = int(s * SR); m = int(0.25 * SR)
        seg = _lp(noise(m, int(s * 100)), 6) * _env(m, 0.02, 0.08)
        lap[i:i + m] += seg[: max(0, n - i)] * 0.5
    return ((x * swell + lap) * level).astype("float32")


def gull(seed=0):
    rng = np.random.default_rng(seed)
    out = []
    for k in range(rng.integers(2, 4)):
        d = rng.uniform(0.16, 0.26)
        n = int(d * SR); t = np.arange(n) / SR
        f = 1300 + 500 * np.sin(np.pi * t / d) - 300 * t / d
        ph = 2 * np.pi * np.cumsum(f) / SR
        y = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.25 * np.sign(np.sin(3 * ph))) * np.sin(np.pi * t / d) ** 0.7
        out.append(y * 0.12); out.append(np.zeros(int(rng.uniform(0.05, 0.12) * SR)))
    return np.concatenate(out).astype("float32")


def amb_harbor(dur, seed=2):
    y = amb_waves(dur, seed, 0.14)
    rng = np.random.default_rng(seed)
    for s in rng.uniform(0.3, dur - 1, max(1, int(dur / 1.6))):
        g = gull(int(s * 10)) * rng.uniform(0.4, 1.0)
        i = int(s * SR); y[i:i + len(g)] += g[: max(0, len(y) - i)]
    y += amb_creak(dur, seed + 3) * 0.6
    return y


def amb_creak(dur, seed=3, rate=0.6):
    n = int(dur * SR)
    y = np.zeros(n, "float32")
    rng = np.random.default_rng(seed)
    for s in rng.uniform(0, dur, max(1, int(dur * rate))):
        d = rng.uniform(0.3, 0.7); m = int(d * SR); t = np.arange(m) / SR
        f = rng.uniform(140, 260) * (1 + 0.15 * np.sin(2 * np.pi * t * 3))
        ph = 2 * np.pi * np.cumsum(f) / SR
        saw = (ph / (2 * np.pi)) % 1.0 * 2 - 1
        grit = (rng.random(m) < 0.25) * 1.0
        seg = saw * grit * np.sin(np.pi * t / d) ** 2 * 0.05
        i = int(s * SR); y[i:i + m] += seg[: max(0, n - i)]
    return _lp(y, 3).astype("float32")


def amb_sea(dur, seed=4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    wind = _lp(noise(n, seed), 60) * 4 * (0.6 + 0.4 * np.sin(2 * np.pi * t / 4.0))
    flap = np.zeros(n, "float32")
    rng = np.random.default_rng(seed)
    for s in rng.uniform(0, dur, int(dur * 0.8)):
        m = int(0.08 * SR); i = int(s * SR)
        flap[i:i + m] += (_lp(noise(m, int(s * 77)), 4) * _env(m, 0.003, 0.03))[: max(0, n - i)] * 0.35
    return (wind * 0.07 + amb_waves(dur, seed, 0.12) + flap + amb_creak(dur, seed, 0.9)).astype("float32")


def amb_hold(dur, seed=5):
    n = int(dur * SR)
    y = amb_creak(dur, seed, 1.2) * 1.2 + _lp(noise(n, seed), 120) * 0.25
    rng = np.random.default_rng(seed)
    for s in rng.uniform(0, dur, int(dur * 0.7)):
        m = int(0.12 * SR); i = int(s * SR); tt = np.arange(m) / SR
        drip = np.sin(2 * np.pi * (1400 + 2400 * tt) * tt) * _env(m, 0.001, 0.02) * 0.08
        y[i:i + m] += drip[: max(0, n - i)]
    return y.astype("float32")


def amb_night(dur, seed=6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = amb_waves(dur, seed, 0.09) + amb_creak(dur, seed, 0.5) * 0.7
    # soft low wind
    y += _lp(noise(n, seed + 1), 200) * 0.4 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 6))
    return y.astype("float32")


def amb_city(dur, seed=7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = amb_waves(dur, seed, 0.08)
    # crowd murmur: band-limited noise with syllable-rate modulation
    mur = np.zeros(n, "float32")
    rng = np.random.default_rng(seed)
    for k in range(6):
        x = _lp(noise(n, seed + k), 9) - _lp(noise(n, seed + k), 40)
        mod = np.clip(np.sin(2 * np.pi * t * rng.uniform(3, 5) + rng.uniform(0, 6)) + rng.uniform(-0.3, 0.3), 0, 1)
        mur += x * mod * 0.09
    y += mur
    for s in rng.uniform(0.3, dur - 1, max(1, int(dur / 1.3))):  # birds
        m = int(0.18 * SR); tt = np.arange(m) / SR
        f = 2600 + 900 * np.sin(2 * np.pi * 14 * tt)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.18) * 0.03
        i = int(s * SR); y[i:i + m] += b[: max(0, n - i)]
    return y.astype("float32")


def amb_explain(dur, seed=8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * f * t + k) for k, f in enumerate((110, 164.8, 220.5))) * 0.012
    shimmer = _lp(noise(n, seed), 4) * 0.01 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 2.5))
    return (pad * (0.7 + 0.3 * np.sin(2 * np.pi * t / 7)) + shimmer).astype("float32")


AMB = dict(harbor=amb_harbor, sea=amb_sea, hold=amb_hold, night=amb_night, city=amb_city, explain=amb_explain,
           street=amb_city, room=amb_hold, field=amb_harbor, studio=amb_explain)


# ---------------------------------------------------------------- one-shots
# Kenney CC0 sound packs (assets/sfx/kenney): recorded impacts and UI ticks used in place of the synth
# versions when present. kind -> (pack, file prefix, gain)
_KSFX = {
    "thud": ("impact-sounds", "impactWood_heavy", 1.0), "bag": ("impact-sounds", "impactSoft_heavy", 1.1),
    "pry": ("impact-sounds", "impactWood_medium", 1.0), "scoop": ("impact-sounds", "impactSoft_medium", 0.9),
    "plop": ("interface-sounds", "drop", 0.8), "pop": ("interface-sounds", "pluck", 0.7), "tiptoe": ("impact-sounds", "footstep_wood", 0.6),
    "coin": ("impact-sounds", "impactMetal_light", 0.8), "tick": ("interface-sounds", "tick", 0.7), "step": ("impact-sounds", "footstep_wood", 0.7),
    "glass": ("impact-sounds", "impactGlass_light", 0.8), "clink": ("impact-sounds", "impactPlate_light", 0.8),
    "punch": ("impact-sounds", "impactPunch_medium", 1.0), "bell": ("impact-sounds", "impactBell_heavy", 0.6),
    "click": ("interface-sounds", "click", 0.7), "switch": ("interface-sounds", "switch", 0.7),
}
_KROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sfx", "kenney")
_KCACHE = {}
USE_SAMPLES = True


def sample(kind, seed=0):
    """a Kenney recording for kind (variant picked by seed), mono at SR, or None."""
    if not USE_SAMPLES or kind not in _KSFX:
        return None
    pack, pre, gain = _KSFX[kind]
    import glob
    files = sorted(glob.glob(os.path.join(_KROOT, pack, pre + "_*.ogg")))
    if not files:
        return None
    f = files[seed % len(files)]
    if f not in _KCACHE:
        import soundfile as sf
        y, sr = sf.read(f, dtype="float32", always_2d=True)
        y = y.mean(1)
        n = int(len(y) * SR / sr)
        y = np.interp(np.linspace(0, len(y) - 1, n), np.arange(len(y)), y).astype("float32")
        _KCACHE[f] = y / (np.abs(y).max() + 1e-9) * 0.6 * gain
    return _KCACHE[f]


def sfx(kind, seed=0):
    y = sample(kind, seed)
    if y is not None:
        return y
    rng = np.random.default_rng(seed)
    if kind == "whoosh":
        n = int(0.34 * SR); t = np.arange(n) / SR
        y = noise(n, seed)
        lo, hi = _lp(y, 18), _lp(y, 3)
        sweep = np.clip(t / 0.34, 0, 1)
        y = lo * (1 - sweep) + (hi - _lp(y, 12)) * sweep * 0.8
        return (y * np.sin(np.pi * t / 0.34) ** 2 * 0.55).astype("float32")
    if kind == "whip":
        n = int(0.22 * SR); t = np.arange(n) / SR
        y = noise(n, seed) - _lp(noise(n, seed), 5)
        return (y * np.sin(np.pi * t / 0.22) ** 3 * 0.45).astype("float32")
    if kind == "thud":
        n = int(0.3 * SR); t = np.arange(n) / SR
        y = np.sin(2 * np.pi * (90 - 60 * t) * t) * _env(n, 0.002, 0.08) + _lp(noise(n, seed), 10) * _env(n, 0.001, 0.03)
        return (y * 0.6).astype("float32")
    if kind == "coin":
        n = int(0.5 * SR); t = np.arange(n) / SR
        y = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((3150, 0.5), (4420, 0.35), (5980, 0.2), (2470, 0.25)))
        return (y * _env(n, 0.001, 0.09) * 0.22).astype("float32")
    if kind == "coins":
        out = np.zeros(int(0.7 * SR), "float32")
        for k in range(5):
            c = sfx("coin", seed + k) * rng.uniform(0.5, 1)
            i = int(rng.uniform(0, 0.25) * SR); out[i:i + len(c)] += c[: len(out) - i]
        return out
    if kind == "bag":
        n = int(0.4 * SR)
        a_, b_ = sfx("thud", seed), sfx("coins", seed)
        m_ = min(n, len(a_), len(b_))
        return (a_[:m_] * 0.9 + b_[:m_] * 0.8).astype("float32")
    if kind == "scoop":
        n = int(0.45 * SR); t = np.arange(n) / SR
        y = (noise(n, seed) - _lp(noise(n, seed), 6)) * (rng.random(n) < 0.4)
        return (y * np.sin(np.pi * t / 0.45) * 0.25).astype("float32")
    if kind == "sizzle":
        n = int(2.5 * SR); t = np.arange(n) / SR
        y = (noise(n, seed) - _lp(noise(n, seed), 3)) * (rng.random(n) < 0.08) * 1.5 + (noise(n, seed + 1) - _lp(noise(n, seed + 1), 4)) * 0.15
        return (y * np.minimum(1, t / 0.05) * np.minimum(1, (2.5 - t) / 0.4) * 0.22).astype("float32")
    if kind == "chalk":
        n = int(0.35 * SR); t = np.arange(n) / SR
        y = noise(n, seed) * (np.sin(2 * np.pi * 30 * t) > 0) - _lp(noise(n, seed), 4)
        return (y * 0.12 * np.sin(np.pi * t / 0.35)).astype("float32")
    if kind == "plop":
        n = int(0.25 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (300 + 1800 * t) * t) * _env(n, 0.002, 0.05) * 0.5).astype("float32")
    if kind == "tiptoe":
        out = np.zeros(int(1.6 * SR), "float32")
        for k in range(4):
            m = int(0.05 * SR); c = _lp(noise(m, seed + k), 5) * _env(m, 0.001, 0.012) * 0.5
            i = int(k * 0.38 * SR); out[i:i + m] += c
        return out
    if kind == "puff":
        n = int(0.5 * SR); t = np.arange(n) / SR
        return (_lp(noise(n, seed), 12) * np.sin(np.pi * t / 0.5) ** 2 * 0.35).astype("float32")
    if kind == "pry":
        n = int(1.2 * SR); t = np.arange(n) / SR
        f = 180 + 90 * np.sin(2 * np.pi * 1.4 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        y = ((ph / (2 * np.pi)) % 1 * 2 - 1) * (rng.random(n) < 0.35) * 0.18
        return _lp(y, 3).astype("float32")
    if kind == "pop":
        n = int(0.4 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (120 - 60 * t) * t) * _env(n, 0.001, 0.07) * 0.7 + _lp(noise(n, seed), 3) * _env(n, 0.001, 0.02) * 0.5).astype("float32")
    if kind == "shine":
        n = int(1.6 * SR); t = np.arange(n) / SR
        y = sum(np.sin(2 * np.pi * f * t) * _env(n, 0.002 + k * 0.06, 0.5) for k, f in enumerate((1568, 2093, 2637, 3136)))
        return (y * 0.09).astype("float32")
    if kind == "pour":
        n = int(1.2 * SR); t = np.arange(n) / SR
        y = _lp(noise(n, seed), 3) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
        clink = sfx("coin", seed)[: int(0.3 * SR)] * 0.6
        y[int(0.9 * SR): int(0.9 * SR) + len(clink)] += clink[: n - int(0.9 * SR)]
        return (y * 0.12 * np.minimum(1, t / 0.05)).astype("float32")
    if kind == "slurp":
        n = int(0.6 * SR); t = np.arange(n) / SR
        y = (noise(n, seed) - _lp(noise(n, seed), 8)) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t))
        return (y * np.sin(np.pi * t / 0.6) * 0.18).astype("float32")
    if kind == "heat":
        n = int(0.7 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (220 + 80 * np.sin(2 * np.pi * 6 * t)) * t) * np.sin(np.pi * t / 0.7) * 0.07).astype("float32")
    if kind == "boing":
        n = int(0.5 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (180 + 120 * np.sin(2 * np.pi * 8 * t) * np.exp(-t * 5)) * t) * _env(n, 0.002, 0.2) * 0.4).astype("float32")
    if kind == "zip":
        n = int(0.5 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (500 + 2500 * t) * t) * np.sin(np.pi * t / 0.5) * 0.1).astype("float32")
    raise KeyError(kind)


# ---------------------------------------------------------------- voices for crowd reactions
def _shift(y, semis):
    r = 2 ** (semis / 12)
    idx = np.arange(0, len(y) - 1, r)
    return np.interp(idx, np.arange(len(y)), y).astype("float32")


def crowd(text, voices, kokoro_dir, cache="/tmp/tts_cache", seed=0, spread=0.18, speed=1.25):
    """Several Kokoro voices saying the same short reaction, offset and detuned."""
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = None
    rng = np.random.default_rng(seed)
    layers = []
    for v in voices:
        key = hashlib.md5(f"crowd|{v}|{speed}|{text}".encode()).hexdigest()
        fp = os.path.join(cache, key + ".wav")
        if os.path.exists(fp):
            a, _ = sf.read(fp, dtype="float32")
        else:
            if k is None:
                k = Kokoro(os.path.join(kokoro_dir, "kokoro-v1.0.onnx"), os.path.join(kokoro_dir, "voices-v1.0.bin"))
            a, _ = k.create(text, voice=v, speed=speed, lang="en-us")
            a = a.astype("float32"); os.makedirs(cache, exist_ok=True); sf.write(fp, a, SR)
        a = _shift(a, rng.uniform(-2.5, 2.5))
        layers.append((int(rng.uniform(0, spread) * SR), a * rng.uniform(0.6, 1.0)))
    n = max(o + len(a) for o, a in layers)
    out = np.zeros(n, "float32")
    for o, a in layers:
        out[o:o + len(a)] += a
    out = out - _lp(out, 40) * 0.3
    return (out / (np.abs(out).max() + 1e-9) * 0.5).astype("float32")
