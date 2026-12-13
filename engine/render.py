"""Timeline (TTS + word timings), audio mix, captions and the parallel frame renderer."""
import hashlib, json, math, os, re, subprocess, sys, time
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageChops

from . import core
from .core import W, H, OUT_W, OUT_H, FPS

SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONT = os.path.join(ROOT, "assets", "fonts", "Inter-ExtraBold.otf")
KOKORO_DIR = os.environ.get("KOKORO_DIR", os.path.expanduser("~/.cache/kokoro"))


# ---------------------------------------------------------------- TTS + timeline
def tts_sentences(sentences, voice="am_michael", speed=1.32, cache_dir="/tmp/tts_cache", gap=0.07):
    """Synthesize each sentence with Kokoro (Apache-2.0, runs on CPU), trim silence,
    and lay them end to end. Returns (audio float32 @24k, timeline dict)."""
    from kokoro_onnx import Kokoro
    import soundfile as sf
    os.makedirs(cache_dir, exist_ok=True)
    k = None
    chunks, tl = [], {"sentences": []}
    cur = 0.0
    for i, s in enumerate(sentences):
        say = s.get("tts", s["say"])
        key = hashlib.md5(f"{voice}|{speed}|{say}".encode()).hexdigest()
        fp = os.path.join(cache_dir, key + ".wav")
        if os.path.exists(fp):
            a, _ = sf.read(fp, dtype="float32")
        else:
            if k is None:
                k = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin"))
            a, sr = k.create(say, voice=voice, speed=speed, lang="en-us")
            a = a.astype("float32")
            sf.write(fp, a, sr)
        thr = 0.02 * float(np.abs(a).max() + 1e-9)
        idx = np.where(np.abs(a) > thr)[0]
        a = a[max(0, idx[0] - int(0.01 * SR)): idx[-1] + int(0.04 * SR)] if len(idx) else a
        dur = len(a) / SR
        words = caption_words(s)
        # word timings: proportional to spoken length of each caption word
        weights = [max(2, len(re.sub(r"[^A-Za-z0-9]", "", w["spoken"]))) + (3 if w["pause"] else 0) for w in words]
        tot = float(sum(weights))
        t = cur
        for w, wt in zip(words, weights):
            w["t0"] = t
            t += dur * wt / tot
            w["t1"] = t
        tl["sentences"].append({"i": i, "t0": cur, "t1": cur + dur, "words": words, "say": s["say"]})
        chunks.append(a)
        chunks.append(np.zeros(int(gap * SR), dtype="float32"))
        cur += dur + gap
    tl["end"] = cur
    return np.concatenate(chunks), tl


def caption_words(s):
    """Caption words for a sentence. 'caption' (if given) is what is shown; the
    spoken length used for timing comes from 'tts'/'say' word lengths aligned by index."""
    shown = s.get("caption", s["say"]).split()
    spoken = s.get("tts", s["say"]).split()
    if len(spoken) != len(shown):
        spoken = shown
    hi = set(re.sub(r"[^A-Za-z0-9'%:]", "", x).lower() for x in s.get("hi", []))
    out = []
    for a, b in zip(shown, spoken):
        clean = re.sub(r"[^A-Za-z0-9'%:]", "", a).lower()
        out.append({"text": a, "spoken": b, "pause": bool(re.search(r"[,.?!:]$", a)) and a not in ("St.", "Mr.", "Dr.", "Mrs."), "hi": clean in hi})
    return out


class Timeline:
    def __init__(self, tl):
        self.tl = tl
        self.end = tl["end"]

    def s(self, i):  # sentence start
        return self.tl["sentences"][i]["t0"]

    def e(self, i):
        return self.tl["sentences"][i]["t1"]

    def w(self, i, j):  # word j of sentence i start time
        ws = self.tl["sentences"][i]["words"]
        j = max(0, min(len(ws) - 1, j if j >= 0 else len(ws) + j))
        return ws[j]["t0"]

    def find(self, i, word):
        for wd in self.tl["sentences"][i]["words"]:
            if re.sub(r"[^a-z0-9']", "", wd["text"].lower()) == word.lower():
                return wd["t0"]
        raise KeyError(f"{word!r} not in sentence {i}")


def caption_chunks(tl, max_words=2):
    chunks = []
    for s in tl["sentences"]:
        ws = s["words"]
        i = 0
        while i < len(ws):
            n = 1 if (len(ws[i]["text"]) > 7 or ws[i]["pause"]) else max_words
            grp = ws[i:i + n]
            if len(grp) == 2 and len(grp[0]["text"]) + len(grp[1]["text"]) > 12:
                grp = grp[:1]
            if grp[-1]["text"] in ("St.", "Mr.", "Dr.", "Mrs.") and i + len(grp) < len(ws):
                grp = ws[i:i + len(grp) + 1][-2:] if len(grp) == 2 else ws[i:i + 2]
                if grp[0] is not ws[i]:
                    grp = [ws[i]]
            chunks.append({"t0": grp[0]["t0"], "words": grp})
            i += len(grp)
    for a, b in zip(chunks, chunks[1:]):
        a["t1"] = b["t0"]
    chunks[-1]["t1"] = tl["end"] + 1
    return chunks


# ---------------------------------------------------------------- music + sfx (all synthesized, no samples)
def _env(n, a=0.005, dcy=0.25):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / dcy)


def _tone(f, dur, harm=(1, 0.5, 0.25), dcy=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * f * (k + 1) * t) for k, a in enumerate(harm))
    return (y * _env(n, dcy=dcy)).astype("float32")


def music_bed(dur, bpm=120, seed=4, key=0):
    """Light comedic march: oom-pah bass, off-beat chords, bell melody."""
    rng = np.random.default_rng(seed)
    n = int(dur * SR) + SR
    out = np.zeros(n, dtype="float32")
    beat = 60 / bpm
    base = 174.61 * 2 ** (key / 12)  # F3
    prog = [0, 0, 7, 7, 5, 5, 0, 7]   # I I V V IV IV I V (semitones from root)
    scale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16]
    mel = rng.choice(scale, size=64)
    b = 0
    t = 0.0
    while t < dur + 1:
        bar = int(b // 4) % len(prog)
        root = base * 2 ** (prog[bar] / 12)
        i = int(t * SR)
        if b % 2 == 0:  # oom
            y = _tone(root / 2, beat * 0.9, (1, 0.6, 0.3), 0.18) * 0.5
        else:  # pah: chord
            y = sum(_tone(root * 2 ** (iv / 12), beat * 0.6, (1, 0.3), 0.09) for iv in (0, 4, 7)) * 0.16
            nz = rng.standard_normal(int(0.06 * SR)).astype("float32") * _env(int(0.06 * SR), dcy=0.02) * 0.05
            y[:len(nz)] += nz
        out[i:i + len(y)] += y[:max(0, n - i)]
        if b % 2 == 0 or rng.random() < 0.35:  # bell melody
            f = base * 4 * 2 ** (mel[b % 64] / 12) * 2 ** (prog[bar] / 12 / 4)
            y = _tone(f, beat * 0.8, (1, 0.15, 0.05, 0.02), 0.2) * 0.14
            out[i:i + len(y)] += y[:max(0, n - i)]
        b += 1
        t += beat
    return out[: int(dur * SR)]


def sfx(kind, seed=0):
    rng = np.random.default_rng(seed)
    if kind == "whoosh":
        n = int(0.32 * SR)
        nz = rng.standard_normal(n).astype("float32")
        # crude band sweep: moving average with shrinking window
        y = np.convolve(nz, np.ones(9) / 9, mode="same")
        env = np.sin(np.linspace(0, np.pi, n)) ** 2
        return (y * env * 0.35).astype("float32")
    if kind == "honk":
        t = np.arange(int(0.45 * SR)) / SR
        y = np.sign(np.sin(2 * np.pi * 330 * t)) * 0.12 + np.sign(np.sin(2 * np.pi * 415 * t)) * 0.08
        y[int(0.18 * SR):int(0.24 * SR)] = 0
        return (y * np.minimum(1, t / 0.01)).astype("float32")
    if kind == "zap":
        n = int(0.5 * SR)
        y = rng.standard_normal(n).astype("float32") * (rng.random(n) < 0.3)
        t = np.arange(n) / SR
        y = y * 0.4 + 0.25 * np.sign(np.sin(2 * np.pi * 120 * t))
        return (y * np.exp(-t / 0.2) * 0.6).astype("float32")
    if kind == "pop":
        t = np.arange(int(0.12 * SR)) / SR
        return (np.sin(2 * np.pi * (900 - 4000 * t) * t) * np.exp(-t / 0.03) * 0.5).astype("float32")
    if kind == "ding":
        return _tone(1318.5, 1.2, (1, 0.4, 0.2, 0.1), 0.35) * 0.4
    if kind == "scratch":
        t = np.arange(int(0.35 * SR)) / SR
        f = 800 * np.exp(-t * 6) + 80
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + rng.standard_normal(len(t)) * 0.08).astype("float32") * np.exp(-t / 0.2)
    if kind == "cheer":
        n = int(2.0 * SR)
        nz = rng.standard_normal(n).astype("float32")
        y = np.convolve(nz, np.ones(25) / 25, mode="same")
        t = np.arange(n) / SR
        env = np.minimum(1, t / 0.2) * np.minimum(1, (2.0 - t) / 0.6) * (0.8 + 0.2 * np.sin(2 * np.pi * 5 * t))
        return (y * env * 1.6).astype("float32")
    if kind == "crash":
        n = int(0.6 * SR)
        t = np.arange(n) / SR
        y = rng.standard_normal(n).astype("float32") * np.exp(-t / 0.15) * 0.4 + 0.3 * np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.1)
        return y.astype("float32")
    raise ValueError(kind)


def mix_audio(voice, tl, sfx_events, out_wav, music_db=-21.0, music_key=0):
    dur = tl["end"] + 0.4
    n = int(dur * SR)
    v = np.zeros(n, dtype="float32")
    v[: min(n, len(voice))] = voice[:n]
    m = music_bed(dur, key=music_key)
    m = m / (np.abs(m).max() + 1e-9) * (10 ** (music_db / 20)) * np.abs(v).max()
    # sidechain duck: music dips ~4 dB under the voice
    env = np.convolve(np.abs(v), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    env = env / (env.max() + 1e-9)
    m = m * (1 - 0.4 * np.clip(env * 3, 0, 1))
    fx = np.zeros(n, dtype="float32")
    for k, (t, kind) in enumerate(sfx_events):
        y = sfx(kind, seed=k) * np.abs(v).max()
        i = int(t * SR)
        if i < n:
            fx[i:i + len(y)] += y[: n - i]
    mix = v + m + fx * 0.8
    fade = int(0.25 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.9
    import soundfile as sf
    sf.write(out_wav, mix, SR)
    return dur


# ---------------------------------------------------------------- captions
def draw_caption(img, chunks, T):
    c = None
    for ch in chunks:
        if ch["t0"] <= T < ch["t1"]:
            c = ch
            break
    if not c:
        return
    d = ImageDraw.Draw(img)
    pop = 1.0 + 0.14 * max(0.0, 1 - (T - c["t0"]) / 0.1)
    size = int(118 * pop)
    f = core.font(FONT, size)
    parts = [w["text"].upper().strip(",.") for w in c["words"]]
    cols = [(255, 214, 40) if w["hi"] else (255, 255, 255) for w in c["words"]]
    space = size * 0.28
    widths = [d.textlength(p, font=f) for p in parts]
    total = sum(widths) + space * (len(parts) - 1)
    x = W / 2 - total / 2
    y = int(H * 0.745)
    for p, wdt, col in zip(parts, widths, cols):
        d.text((x, y), p, font=f, fill=col, anchor="lm", stroke_width=11, stroke_fill=(15, 10, 20))
        x += wdt + space


# ---------------------------------------------------------------- frame renderer
_G = {}


def _init_globals(shots, chunks, end):
    _G["shots"], _G["chunks"], _G["end"] = shots, chunks, end
    _G["vig"] = core.vignette()
    _G["grain"] = core.grain()
    _G["bg"], _G["lut"] = {}, {}


def _bg(shot):
    if shot.name not in _G["bg"]:
        _G["bg"][shot.name] = shot.make_bg()
        _G["lut"][shot.name] = core.make_grade_luts(shot.light)
    return _G["bg"][shot.name], _G["lut"][shot.name]


def _render_shot(shot, T, dx=0.0):
    bg, lut = _bg(shot)
    cx, cy, z = shot.cam.at(T)
    bw, bh = bg.size
    zb = 1 + (z - 1) * 0.3
    ox = bw / 2 + (cx - shot.cam.keys[0][1]) * 0.3 - dx * 0.3
    oy = bh / 2 + (cy - shot.cam.keys[0][2]) * 0.3
    cw, chh = W / zb, H / zb
    sc = min(1.0, bw / cw, bh / chh)          # never ask for more than the layer holds
    cw, chh = cw * sc, chh * sc
    ox = min(max(ox, cw / 2), bw - cw / 2)
    oy = min(max(oy, chh / 2), bh - chh / 2)
    box = (ox - cw / 2, oy - chh / 2, ox + cw / 2, oy + chh / 2)
    img = bg.resize((W, H), Image.BILINEAR, box=box)
    d = ImageDraw.Draw(img, "RGBA")
    shot.draw(d, core.View(cx, cy, z, dx), T)
    img = img.point(lut)
    return img


def render_frame(fi):
    T = fi / FPS
    shots = _G["shots"]
    i = 0
    for k, s in enumerate(shots):
        if s.t0 <= T:
            i = k
    cur = shots[i]
    nxt = shots[i + 1] if i + 1 < len(shots) else None
    WH = 0.13  # whip half-length (s)
    smear = 0
    if cur.trans == "whip" and i > 0 and T < cur.t0 + WH:
        p = (T - cur.t0) / WH
        img = _render_shot(cur, T, dx=W * 0.9 * (1 - p) ** 2)
        smear = int(60 * (1 - p))
    elif nxt is not None and nxt.trans == "whip" and T > nxt.t0 - WH:
        p = (T - (nxt.t0 - WH)) / WH
        img = _render_shot(cur, T, dx=-W * 0.9 * p * p)
        smear = int(60 * p)
    elif cur.trans == "dissolve" and i > 0 and T < cur.t0 + 0.25:
        p = (T - cur.t0) / 0.25
        a = _render_shot(shots[i - 1], T)
        b = _render_shot(cur, T)
        img = Image.blend(a, b, core.ease_in_out(p))
    else:
        img = _render_shot(cur, T)
    if smear > 2:
        img = img.resize((max(8, W // smear), H), Image.BILINEAR).resize((W, H), Image.BILINEAR)
    img = ImageChops.multiply(img, _G["vig"])
    img = ImageChops.multiply(img, _G["grain"])
    draw_caption(img, _G["chunks"], T)
    img = img.resize((OUT_W, OUT_H), Image.LANCZOS)
    return img.tobytes()


def render_video(shots, voice_audio, tl, sfx_events, out_mp4, workers=None, music_db=-21.0, preview_frames=None):
    t_start = time.time()
    chunks = caption_chunks(tl)
    tmp = out_mp4 + ".tmp"
    os.makedirs(tmp, exist_ok=True)
    wav = os.path.join(tmp, "mix.wav")
    dur = mix_audio(voice_audio, tl, sfx_events, wav, music_db=music_db)
    nframes = int(math.ceil(dur * FPS))
    for k, s in enumerate(shots):
        s.idx = k
    _init_globals(shots, chunks, tl["end"])
    if preview_frames:
        os.makedirs(os.path.join(tmp, "preview"), exist_ok=True)
        for fi in preview_frames:
            Image.frombytes("RGB", (OUT_W, OUT_H), render_frame(fi)).save(os.path.join(tmp, "preview", f"f{fi:05d}.jpg"), quality=85)
        return None
    silent = os.path.join(tmp, "video.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-profile:v", "main", "-pix_fmt", "yuv420p",
                           "-movflags", "+faststart", silent], stdin=subprocess.PIPE)
    workers = workers or os.cpu_count()
    with Pool(workers) as pool:
        for k, buf in enumerate(pool.imap(render_frame, range(nframes), chunksize=8)):
            ff.stdin.write(buf)
            if k % 300 == 0:
                print(f"  frame {k}/{nframes}  {time.time() - t_start:.0f}s", flush=True)
    ff.stdin.close()
    ff.wait()
    # final mux with loudness normalization to -14 LUFS (platform target)
    mux(silent, wav, out_mp4)
    took = time.time() - t_start
    print(f"rendered {out_mp4}: {nframes} frames, {dur:.1f}s video in {took:.0f}s", flush=True)
    return {"frames": nframes, "duration": dur, "render_seconds": took}


def mux(silent, wav, out_mp4, target=-14.0):
    """Two-pass loudnorm to the platforms' -14 LUFS target, then mux with the video."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af",
                        f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    af = (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-af", af,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-movflags", "+faststart", "-shortest", out_mp4], check=True)  # faststart: plays on phones


class Shot:
    """One continuous camera setup. draw(d, view, T) paints the world for time T."""

    def __init__(self, name, t0, light, cam_keys, draw, trans="whip", bg=None):
        self.name, self.t0, self.light, self.trans = name, t0, light, trans
        self.cam = core.Camera(cam_keys)
        self.draw = draw
        self._bg_kwargs = bg or {}

    def make_bg(self):
        return core.sky_layer(self.light, **self._bg_kwargs)
