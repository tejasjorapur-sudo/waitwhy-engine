"""Procedural sound effects and ambience beds, synthesised with numpy.

Everything is generated from noise and oscillators, so there are no sample
files to license or download. All functions return float32 stereo arrays
shaped (n, 2) at SR, roughly normalised to peak 1.0.
"""
import numpy as np

SR = 48000


def _rng(seed):
    return np.random.default_rng(seed)


def _stereo(m, width=0.0, rng=None):
    if width <= 0:
        return np.stack([m, m], axis=1)
    rng = rng or _rng(1)
    d = int(SR * 0.012 * width)
    r = np.concatenate([np.zeros(d), m[:-d]]) if d > 0 else m
    return np.stack([m, 0.6 * m + 0.4 * r], axis=1)


def _fft_filter(x, lo=None, hi=None, tilt=0.0):
    """Zero-phase band filter in the frequency domain (smooth edges)."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / (1 + (f / hi) ** 4)
    if tilt:
        g *= (np.maximum(f, 20) / 1000.0) ** tilt
    return np.fft.irfft(X * g, n)


def _norm(x, peak=1.0):
    m = np.max(np.abs(x)) + 1e-9
    return x * (peak / m)


def _env(n, a, d, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-4))
    return e


# ---------------------------------------------------------------- one-shots

def whoosh(dur=0.45, seed=3):
    n = int(SR * dur)
    rng = _rng(seed)
    x = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    # sweep a band upward then down
    out = np.zeros(n)
    centers = 300 + 2200 * np.sin(np.pi * t) ** 2
    hop = 1024
    for i in range(0, n, hop):
        seg = x[i:i + hop * 2]
        c = centers[min(i + hop, n - 1)]
        out[i:i + len(seg)] += _fft_filter(seg, lo=c * 0.5, hi=c * 1.6) * np.hanning(len(seg))
    out *= np.sin(np.pi * t) ** 1.5
    return _stereo(_norm(out, 0.9), 0.6)


def thud(dur=0.5, seed=4):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 95 * np.exp(-t * 9) + 45
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    noise = _fft_filter(_rng(seed).standard_normal(n), hi=900) * np.exp(-t * 30) * 0.6
    return _stereo(_norm(body + noise, 1.0))


def softthud(dur=0.6, seed=5):
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = _fft_filter(_rng(seed).standard_normal(n), hi=500) * np.exp(-t * 9)
    body = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 8) * 0.7
    return _stereo(_norm(noise + body, 0.8))


def clank(dur=1.2, seed=6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    partials = [(523, 1.0, 5), (1287, 0.6, 7), (2190, 0.35, 9), (3420, 0.2, 12)]
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in partials)
    hit = _fft_filter(_rng(seed).standard_normal(n), lo=1500) * np.exp(-t * 60) * 0.5
    # a second bounce
    x2 = np.zeros(n)
    k = int(SR * 0.22)
    x2[k:] = 0.45 * x[: n - k]
    return _stereo(_norm(x + hit + x2, 0.85), 0.3)


def steps(dur=1.5, rate=5.5, seed=7):
    """Running footsteps on grass/track."""
    n = int(SR * dur)
    out = np.zeros(n)
    rng = _rng(seed)
    step = int(SR / rate)
    for k, i in enumerate(range(0, n - 2000, step)):
        m = int(SR * 0.09)
        tt = np.arange(m) / SR
        s = _fft_filter(rng.standard_normal(m), lo=150, hi=2500) * np.exp(-tt * 55)
        s += np.sin(2 * np.pi * 80 * tt) * np.exp(-tt * 40) * 0.6
        g = 0.6 + 0.4 * (k / max(1, n / step))  # get louder (closer, faster)
        out[i:i + m] += s[: n - i] * g
    return _stereo(_norm(out, 0.8), 0.2)


def cheer(dur=3.5, seed=8):
    n = int(SR * dur)
    rng = _rng(seed)
    t = np.arange(n) / SR
    base = _fft_filter(rng.standard_normal(n), lo=250, hi=3500, tilt=-0.3)
    # many "voices": amplitude-modulated narrow bands
    voices = np.zeros(n)
    for _ in range(26):
        f0 = rng.uniform(300, 1400)
        vib = 1 + 0.02 * np.sin(2 * np.pi * rng.uniform(3, 7) * t)
        voices += np.sin(2 * np.pi * np.cumsum(f0 * vib) / SR) * rng.uniform(0.1, 0.4) * (0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(0.5, 2) * t + rng.uniform(0, 6)))
    voices = _fft_filter(voices, hi=3000)
    env = np.minimum(1, t / 0.35) * np.exp(-np.maximum(0, t - 0.8) * 0.9)
    claps = np.zeros(n)
    for _ in range(int(dur * 60)):
        i = rng.integers(0, n - 600)
        claps[i:i + 600] += rng.standard_normal(600) * np.exp(-np.arange(600) / 90) * rng.uniform(0.1, 0.4)
    x = base * 0.8 + voices * 0.25 + _fft_filter(claps, lo=800) * 0.5
    return _stereo(_norm(x * env, 0.9), 1.0, rng)


def gasp(dur=0.9, seed=9):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = _fft_filter(_rng(seed).standard_normal(n), lo=600, hi=4000)
    env = np.minimum(1, t / 0.12) * np.exp(-np.maximum(0, t - 0.15) * 4.5)
    return _stereo(_norm(x * env, 0.6), 0.8)


def paper(dur=0.45, seed=10):
    n = int(SR * dur)
    rng = _rng(seed)
    x = np.zeros(n)
    for _ in range(40):
        i = rng.integers(0, n - 800)
        L = rng.integers(200, 800)
        x[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.2, 1)
    x = _fft_filter(x, lo=1800, hi=9000)
    return _stereo(_norm(x, 0.6), 0.4)


def whistle(dur=0.7, seed=11):
    n = int(SR * dur)
    t = np.arange(n) / SR
    trill = 1 + 0.03 * np.sign(np.sin(2 * np.pi * 28 * t))
    x = np.sin(2 * np.pi * np.cumsum(2900 * trill) / SR)
    x += 0.2 * _fft_filter(_rng(seed).standard_normal(n), lo=2500, hi=3500)
    env = np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.08)
    return _stereo(_norm(x * env, 0.45))


def boing(dur=0.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4) + 60 * t
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
    return _stereo(_norm(x, 0.6))


def ding(dur=1.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(1318.5, 1, 2.5), (1975.5, 0.5, 3.5), (2637, 0.25, 5)])
    x *= np.minimum(1, t / 0.004)
    return _stereo(_norm(x, 0.5), 0.5)


def camera(dur=0.35, seed=12):
    n = int(SR * dur)
    rng = _rng(seed)
    x = np.zeros(n)
    for off in (0, int(SR * 0.09)):
        L = 900
        x[off:off + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / 120)
    return _stereo(_norm(_fft_filter(x, lo=1200), 0.55), 0.3)


def chalk(dur=0.8, seed=13):
    n = int(SR * dur)
    rng = _rng(seed)
    t = np.arange(n) / SR
    grit = rng.standard_normal(n) * (0.5 + 0.5 * (np.sin(2 * np.pi * 7 * t) > 0))
    x = _fft_filter(grit, lo=2000, hi=7000) * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.1)
    return _stereo(_norm(x, 0.35), 0.2)


def typing(dur=1.6, seed=14):
    """Manual/electric typewriter: key clacks, occasional carriage bell."""
    n = int(SR * dur)
    rng = _rng(seed)
    x = np.zeros(n)
    t = 0.0
    while t < dur - 0.05:
        i = int(t * SR)
        L = 700
        k = rng.standard_normal(L) * np.exp(-np.arange(L) / 60)
        k += np.sin(2 * np.pi * rng.uniform(1800, 2600) * np.arange(L) / SR) * np.exp(-np.arange(L) / 90) * 0.6
        x[i:i + L] += k[: n - i] * rng.uniform(0.5, 1.0)
        t += rng.uniform(0.07, 0.16)
    x = _fft_filter(x, lo=500)
    return _stereo(_norm(x, 0.6), 0.3)


def pour(dur=2.4, seed=15):
    """Thick liquid pouring: low gurgle bubbles over a soft noise stream."""
    n = int(SR * dur)
    rng = _rng(seed)
    tt = np.arange(n) / SR
    stream = _fft_filter(rng.standard_normal(n), lo=300, hi=2500) * 0.35
    bub = np.zeros(n)
    for _ in range(int(dur * 14)):
        i = rng.integers(0, n - 3000)
        L = rng.integers(800, 2600)
        f = rng.uniform(250, 700)
        tl = np.arange(L) / SR
        bub[i:i + L] += np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * tl)) / SR) * np.exp(-tl * 30) * rng.uniform(0.3, 1)
    env = np.minimum(1, tt / 0.2) * np.minimum(1, (dur - tt) / 0.3)
    return _stereo(_norm((stream + bub) * env, 0.6), 0.5)


def pop(dur=0.25):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t * 40)) / SR) * np.exp(-t * 22)
    return _stereo(_norm(x, 0.5))


def stamp(dur=0.5, seed=16):
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 110 * t) * np.exp(-t * 25) + _fft_filter(_rng(seed).standard_normal(n), hi=2000) * np.exp(-t * 40) * 0.8
    return _stereo(_norm(x, 0.9))


def cash(dur=1.2):
    """Cash-register 'ka-ching' style bell."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(2093, 1, 3), (2637, 0.7, 3.5), (3136, 0.5, 4), (4186, 0.3, 6)])
    x[: int(0.05 * SR)] = 0
    click = np.zeros(n); click[:400] = _rng(3).standard_normal(400) * np.exp(-np.arange(400) / 50)
    return _stereo(_norm(x + _fft_filter(click, lo=1500), 0.5), 0.4)


ONESHOTS = {
    "whoosh": whoosh, "thud": thud, "softthud": softthud, "clank": clank, "steps": steps,
    "cheer": cheer, "gasp": gasp, "paper": paper, "whistle": whistle, "boing": boing,
    "ding": ding, "camera": camera, "chalk": chalk, "typing": typing, "pour": pour, "pop": pop,
    "stamp": stamp, "cash": cash,
}

# ------------------------------------------------------------------ ambience


def _bird_chirps(n, rng, density=0.8):
    x = np.zeros(n)
    k = int(n / SR * density)
    for _ in range(k):
        i = rng.integers(0, max(1, n - SR // 2))
        notes = rng.integers(2, 6)
        f0 = rng.uniform(2800, 5200)
        pos = i
        for _ in range(notes):
            L = int(SR * rng.uniform(0.04, 0.09))
            tt = np.arange(L) / SR
            sweep = f0 * (1 + rng.uniform(-0.25, 0.25) * tt / tt[-1])
            c = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.sin(np.pi * tt / tt[-1]) ** 2
            if pos + L < n:
                x[pos:pos + L] += c * rng.uniform(0.2, 0.6)
            pos += L + int(SR * rng.uniform(0.02, 0.08))
    return x


def ambience(kind, dur, seed=20):
    n = int(SR * dur) + 1
    rng = _rng(seed)
    t = np.arange(n) / SR
    wind = _fft_filter(rng.standard_normal(n), lo=60, hi=700)
    wind *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1.0) * np.sin(2 * np.pi * 0.07 * t)
    if kind == "birds":
        x = 0.5 * _norm(wind) + 0.35 * _norm(_bird_chirps(n, rng, 1.2))
    elif kind == "wind":
        x = 0.7 * _norm(wind) + 0.1 * _norm(_bird_chirps(n, rng, 0.3))
    elif kind in ("crowd", "crowdLight"):
        murmur = _fft_filter(rng.standard_normal(n), lo=200, hi=2200, tilt=-0.4)
        murmur *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * t)
        voices = np.zeros(n)
        for _ in range(14):
            f0 = rng.uniform(150, 600)
            g = (np.sin(2 * np.pi * rng.uniform(0.3, 1.5) * t + rng.uniform(0, 6)) > 0.3).astype(float)
            g = _fft_filter(g, hi=8)
            voices += np.sin(2 * np.pi * f0 * t + 3 * np.sin(2 * np.pi * 5 * t)) * g
        voices = _fft_filter(voices, hi=1800)
        x = _norm(murmur) * 0.8 + _norm(voices) * 0.2
        if kind == "crowdLight":
            x = x * 0.55 + 0.4 * _norm(wind)
    elif kind == "street":
        rumble = _fft_filter(rng.standard_normal(n), lo=30, hi=250)
        cars = np.zeros(n)
        for _ in range(max(1, int(dur / 3))):
            c = int(rng.uniform(0, n))
            L = int(SR * 2.5)
            w = np.zeros(n)
            lo, hi = max(0, c - L // 2), min(n, c + L // 2)
            w[lo:hi] = np.hanning(hi - lo) if hi > lo else 0
            cars += _fft_filter(rng.standard_normal(n), lo=80, hi=1200) * w
        x = 0.5 * _norm(rumble) + 0.4 * _norm(cars) + 0.15 * _norm(_bird_chirps(n, rng, 0.3))
    elif kind == "office":
        tone = _fft_filter(rng.standard_normal(n), lo=90, hi=500)
        clacks = np.zeros(n)
        tc = 0.0
        while tc < dur - 0.1:
            i = int(tc * SR)
            L = 500
            clacks[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / 50) * rng.uniform(0.2, 1)
            tc += rng.uniform(0.08, 0.2) if (tc % 4) < 2.6 else rng.uniform(0.4, 0.9)
        clacks = _fft_filter(clacks, lo=1200, hi=6000)
        x = 0.5 * _norm(tone) + 0.25 * _norm(clacks)
    elif kind == "room":
        tone = _fft_filter(rng.standard_normal(n), lo=80, hi=400)
        tick = np.zeros(n)
        for i in range(0, n - 400, SR):
            tick[i:i + 400] += rng.standard_normal(400) * np.exp(-np.arange(400) / 40)
        x = 0.6 * _norm(tone) + 0.15 * _norm(_fft_filter(tick, lo=2000))
    else:
        x = np.zeros(n)
    return _stereo(_norm(x, 1.0), 1.0, rng).astype(np.float32)
