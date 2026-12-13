#!/usr/bin/env python3
"""Build stage: script.txt + shots.json  ->  narration, SFX mix, timeline.json.

Usage:  .venv/bin/python pipeline/build.py projects/<name> [--remix]
        --remix rebuilds only mix.wav from the existing narration + timeline
        (use it to tweak SFX after rendering; a full build re-voices and changes timing)

Writes to  remotion/public/projects/<name>/ :
    narration.wav   (48 kHz mono, voice only)
    mix.wav         (48 kHz stereo, voice + ambience + SFX)
    timeline.json   (everything the Remotion renderer needs)
"""
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import sfx  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SR = sfx.SR

LEAD_IN = 0.12      # seconds of breath before each sentence
MIN_TAIL = 0.22     # minimum gap after a sentence before the cut
SHOT_MIN, SHOT_MAX = 4.0, 6.0


def log(*a):
    print("[build]", *a, flush=True)


# ------------------------------------------------------------------ inputs

def read_script(path):
    lines = []
    for raw in Path(path).read_text().splitlines():
        s = raw.strip()
        if s and not s.startswith("#"):
            lines.append(s)
    return lines


def words_of(sentence):
    """Display words with their trailing punctuation kept separately."""
    out = []
    for tok in sentence.split():
        m = re.match(r"^(.*?)([,.;:!?\"')\]]*)$", tok)
        core, punct = m.group(1), m.group(2)
        out.append({"text": core.strip("\"'(["), "punct": punct})
    return [w for w in out if w["text"]]


def spoken_count(sentence):
    """Word count as spoken: '1968' is read as four words, so digits count."""
    n = 0
    for w in words_of(sentence):
        d = sum(c.isdigit() for c in w["text"])
        n += d if d else 1
    return n


# ------------------------------------------------------------------- voice

class Voice:
    def __init__(self, name):
        from piper import PiperVoice
        model = ROOT / "models" / f"{name}.onnx"
        if not model.exists():
            sys.exit(f"Voice model {model} missing. Run ./setup.sh")
        self.v = PiperVoice.load(str(model))
        self.sr = self.v.config.sample_rate

    def say(self, text, length_scale):
        from piper import SynthesisConfig
        cfg = SynthesisConfig(length_scale=length_scale, noise_scale=0.6, noise_w_scale=0.7)
        chunks = list(self.v.synthesize(text, cfg))
        a = np.concatenate([c.audio_float_array for c in chunks]).astype(np.float32)
        return resample(a, self.sr, SR)

    def phoneme_weight(self, word):
        try:
            ph = "".join("".join(p) for p in self.v.phonemize(word))
        except Exception:
            ph = word
        vowels = sum(1 for c in ph if c in "aeiouæɑɐɒɔəɛɜɪʊʌyøœɯɤɘɵɞʉɨ")
        return max(1.0, len([c for c in ph if c.isalpha() or c in "ːˈ"]) * 0.6 + vowels * 1.0)


def resample(a, sr_in, sr_out):
    if sr_in == sr_out:
        return a
    with tempfile.TemporaryDirectory() as d:
        src, dst = Path(d) / "in.wav", Path(d) / "out.raw"
        write_wav(src, a, sr_in)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", f"aresample={sr_out}:resampler=soxr",
                        "-f", "f32le", "-ac", "1", str(dst)], check=True)
        return np.fromfile(dst, dtype=np.float32)


def write_wav(path, a, sr):
    a = np.asarray(a, dtype=np.float32)
    ch = 1 if a.ndim == 1 else a.shape[1]
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def trim(a, thresh_db=-45):
    env = np.abs(a)
    th = np.max(env) * 10 ** (thresh_db / 20)
    idx = np.where(env > th)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(0.01 * SR))
    e = min(len(a), idx[-1] + int(0.04 * SR))
    return a[s:e]


# ------------------------------------------------------------ word timing

def frame_db(a, hop=0.01):
    h = int(SR * hop)
    n = len(a) // h
    r = np.sqrt(np.mean(a[: n * h].reshape(n, h) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(r / (np.max(r) + 1e-12))


def align_words(audio, words, weights):
    """Estimate per-word [start, end] seconds inside one sentence clip.

    Durations are spread in proportion to phoneme weight, then every
    punctuation boundary is snapped to the nearest real pause found in the
    audio energy, so captions land on the spoken words.
    """
    db = frame_db(audio)
    hop = 0.01
    voiced = db > -32
    idx = np.where(voiced)[0]
    s0, s1 = (idx[0] * hop, (idx[-1] + 1) * hop) if len(idx) else (0, len(audio) / SR)
    # pauses: runs of non-voiced frames >= 60 ms inside the speech span
    pauses = []
    run = None
    for i in range(int(s0 / hop), int(s1 / hop)):
        if not voiced[i]:
            run = i if run is None else run
        elif run is not None:
            if (i - run) * hop >= 0.06:
                pauses.append((run * hop, i * hop))
            run = None
    # expected timing by weight, with punctuation pauses allotted extra weight
    pw = []
    for w, wt in zip(words, weights):
        extra = 2.5 if any(c in w["punct"] for c in ",;:") else 0
        pw.append((wt, extra))
    total = sum(a + b for a, b in pw)
    t = s0
    bounds = []
    for wt, extra in pw:
        d = (s1 - s0) * wt / total
        p = (s1 - s0) * extra / total
        bounds.append([t, t + d])
        t += d + p
    # snap punctuation boundaries to detected pauses
    anchors = [(0, s0)]
    used = set()
    for i, w in enumerate(words[:-1]):
        if any(c in w["punct"] for c in ",;:.!?"):
            exp_end = bounds[i][1]
            best, bd = None, 0.45
            for k, (ps, pe) in enumerate(pauses):
                if k in used:
                    continue
                if abs(ps - exp_end) < bd:
                    best, bd = k, abs(ps - exp_end)
            if best is not None:
                used.add(best)
                anchors.append((i + 1, pauses[best][1], pauses[best][0]))
    anchors.append((len(words), s1, s1))
    out = [None] * len(words)
    for (ia, ta, *_), nxt in zip(anchors[:-1], anchors[1:]):
        ib, tb_start_next = nxt[0], nxt[2] if len(nxt) > 2 else nxt[1]
        seg = words[ia:ib]
        if not seg:
            continue
        ws = weights[ia:ib]
        tot = sum(ws)
        tt = ta
        span = max(0.05, tb_start_next - ta)
        for j, wt in enumerate(ws):
            d = span * wt / tot
            out[ia + j] = [round(tt, 3), round(tt + d, 3)]
            tt += d
    return out


# ------------------------------------------------------------ mouth curve

def mouth_curve(voice_track, fps):
    """Per video frame: open (0-100) and round (0-100) for lip sync."""
    hop = SR // fps
    n = len(voice_track) // hop + 1
    pad = np.concatenate([voice_track, np.zeros(hop * (n + 2) - len(voice_track))])
    opens, rounds = [], []
    win = np.hanning(hop * 2)
    for i in range(n):
        seg = pad[i * hop: i * hop + hop * 2] * win
        rms = np.sqrt(np.mean(seg ** 2) + 1e-12)
        spec = np.abs(np.fft.rfft(seg))
        f = np.fft.rfftfreq(len(seg), 1 / SR)
        low = spec[(f > 200) & (f < 900)].sum()
        high = spec[(f > 1500) & (f < 4000)].sum()
        opens.append(rms)
        rounds.append(low / (low + high + 1e-9))
    o = np.array(opens)
    o = o / (np.percentile(o, 98) + 1e-9)
    o = np.clip((o - 0.06) / 0.8, 0, 1) ** 0.7
    # light smoothing: fast attack, slower release
    sm = np.zeros_like(o)
    for i in range(len(o)):
        prev = sm[i - 1] if i else 0
        k = 0.75 if o[i] > prev else 0.45
        sm[i] = prev + k * (o[i] - prev)
    r = np.clip((np.array(rounds) - 0.45) / 0.4, 0, 1)
    return [int(v * 100) for v in sm], [int(v * 100) for v in r]


# -------------------------------------------------------------- resolve

def resolve_time(v, shot_words, default=None):
    """Seconds (number) or '@word' / '@word#2' anchors -> seconds from shot start."""
    if v is None:
        return default
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str) and v.startswith("@"):
        key, _, nth = v[1:].partition("#")
        nth = int(nth or 1)
        c = 0
        for w in shot_words:
            if w["text"].lower().strip(".,'") == key.lower():
                c += 1
                if c == nth:
                    return w["start"]
        log(f"  warning: anchor {v} not found in shot text, using start")
        return 0.0
    raise ValueError(f"bad time value {v!r}")


# ------------------------------------------------------------------ main

def make_mix(narration, timeline_shots, fps, total_frames, amb_gain=0.10, sfx_gain=0.42):
    """Ambience beds + one-shot SFX under the voice, ducked while the narrator speaks."""
    mix = np.zeros((len(narration), 2), dtype=np.float32)
    amb_cache = {}
    xf = int(0.25 * SR)
    for sh in timeline_shots:
        kind = sh.get("ambience")
        a0 = int(sh["from"] / fps * SR)
        a1 = int((sh["from"] + sh["durationInFrames"]) / fps * SR)
        if kind:
            if kind not in amb_cache:
                amb_cache[kind] = sfx.ambience(kind, total_frames / fps + 1, seed=hash(kind) % 1000)
            seg = amb_cache[kind][a0:a1 + xf].copy()
            ramp = np.ones(len(seg))
            ramp[:xf] = np.linspace(0, 1, xf)
            ramp[-xf:] = np.linspace(1, 0, xf)
            end = min(len(mix), a0 + len(seg))
            mix[a0:end] += (seg[: end - a0] * ramp[: end - a0, None]) * amb_gain
        # soft whoosh on every cut except the first
        events = list(sh.get("sfx", []))
        if sh["index"] > 0 and not sh.get("noWhoosh"):
            events.append({"name": "whoosh", "at": -0.12, "gain": 0.35 if sh.get("sub", 0) == 0 else 0.18})
        for e in events:
            fn = sfx.ONESHOTS.get(e["name"])
            if fn is None:
                log(f"  warning: unknown sfx {e['name']!r} (known: {', '.join(sfx.ONESHOTS)})")
                continue
            clip = fn(e["dur"]) if "dur" in e else fn()
            st = int((sh["from"] / fps + e["at"]) * SR)
            st = max(0, st)
            end = min(len(mix), st + len(clip))
            mix[st:end] += clip[: end - st] * float(e.get("gain", sfx_gain))

    # duck the beds under the voice a little
    env = np.abs(narration)
    k = int(0.05 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")
    duck = 1 - 0.35 * np.clip(env / (np.percentile(env, 95) + 1e-9), 0, 1)
    mix *= duck[:, None]
    mix += narration[:, None]
    peak = np.max(np.abs(mix))
    mix = mix / max(1.0, peak / 0.95)

    return mix


def remix(name):
    """Rebuild only the sound mix from an existing timeline + narration (keeps sync with rendered frames)."""
    out = ROOT / "remotion" / "public" / "projects" / name
    tl = json.loads((out / "timeline.json").read_text())
    with wave.open(str(out / "narration.wav")) as w:
        narration = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32767
    mix = make_mix(narration, tl["shots"], tl["fps"], tl["durationInFrames"])
    write_wav(out / "mix.wav", mix, SR)
    log(f"remixed {out}/mix.wav")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    proj = Path(sys.argv[1]).resolve()
    name = proj.name
    if "--remix" in sys.argv:
        return remix(name)
    sentences = read_script(proj / "script.txt")
    spec = json.loads((proj / "shots.json").read_text())
    meta = spec["meta"]
    shots = spec["shots"]
    fps = int(meta.get("fps", 30))
    if len(sentences) != len(shots):
        sys.exit(f"script has {len(sentences)} sentences but shots.json has {len(shots)} shots; they must match 1:1")
    total_words = sum(len(words_of(s)) for s in sentences)
    log(f"{name}: {len(sentences)} sentences, {total_words} words")

    global SHOT_MIN, SHOT_MAX, LEAD_IN, MIN_TAIL
    SHOT_MIN = float(meta.get("sentenceMin", SHOT_MIN))
    SHOT_MAX = float(meta.get("sentenceMax", SHOT_MAX))
    LEAD_IN = float(meta.get("leadIn", LEAD_IN))
    MIN_TAIL = float(meta.get("tail", MIN_TAIL))
    voice = Voice(meta.get("voice", "en-us-ryan-high"))
    target_wps = float(meta.get("wordsPerSecond", 4.0))
    t_lo, t_hi = meta.get("targetSeconds", [60, 65])

    # 1) synthesise each sentence, adapting speed to hit the target pace
    clips, scales = [], []
    for i, s in enumerate(sentences):
        nw = spoken_count(s)
        ls = 0.72
        a = trim(voice.say(s, ls))
        for _ in range(3):
            wps = nw / (len(a) / SR)
            # duration scales with length_scale, so pace scales with its inverse.
            # Never let a single sentence overflow the 6 s shot cap.
            need = min(wps / target_wps, (SHOT_MAX - LEAD_IN - MIN_TAIL) / (len(a) / SR))
            if abs(need - 1) < 0.04:
                break
            ls = float(np.clip(ls * need, 0.5, 1.15))
            a = trim(voice.say(s, ls))
        clips.append(a)
        scales.append(ls)
        log(f"  shot {i + 1:2d}: {nw:2d} words  {len(a) / SR:4.2f}s  {nw / (len(a) / SR):.2f} w/s  (length_scale {ls:.2f})")

    # 2) shot durations: lead-in + speech + tail, clamped to 4-6 s, total fitted to target
    speech = [len(a) / SR for a in clips]
    # optional per-sentence 'hold' (seconds) lets a reaction or punchline breathe after the words
    base = [min(SHOT_MAX, max(SHOT_MIN, LEAD_IN + d + MIN_TAIL + float(sh.get('hold', 0)))) for d, sh in zip(speech, shots)]
    total = sum(base)
    goal = (t_lo + t_hi) / 2
    if total < goal and not meta.get("noPad"):
        room = [SHOT_MAX - b for b in base]
        extra = min(goal - total, sum(room))
        base = [b + extra * r / max(1e-9, sum(room)) for b, r in zip(base, room)]
    durs_f = [max(1, round(b * fps)) for b in base]
    total = sum(durs_f) / fps
    log(f"  total {total:.2f}s ({sum(durs_f)} frames); effective pace {total_words / sum(speech):.2f} w/s while speaking")
    if not (t_lo <= total <= t_hi):
        log(f"  WARNING: total {total:.1f}s is outside target {t_lo}-{t_hi}s; edit the script length")

    # 3) assemble narration track + word timings
    n_total = int(sum(durs_f) / fps * SR) + SR
    narration = np.zeros(n_total, dtype=np.float32)
    timeline_shots, all_words = [], []
    frame = 0
    for i, (s, a, df, shot) in enumerate(zip(sentences, clips, durs_f, shots)):
        t0 = frame / fps
        off = int((t0 + LEAD_IN) * SR)
        narration[off:off + len(a)] += a * 0.95
        ws = words_of(s)
        weights = [voice.phoneme_weight(w["text"]) for w in ws]
        spans = align_words(a, ws, weights)
        emph = {e.lower() for e in shot.get("emphasis", [])}
        shot_words = []
        for w, (ws_, we_) in zip(ws, spans):
            rec = {"text": w["text"], "punct": w.get("punct", ""), "start": round(LEAD_IN + ws_, 3), "end": round(LEAD_IN + we_, 3),
                   "emph": w["text"].lower().strip(".,'") in emph}
            shot_words.append(rec)
            all_words.append({**rec, "shot": i, "start": round(t0 + rec["start"], 3), "end": round(t0 + rec["end"], 3)})
        # split the sentence into sub-shots at "cuts" (fast cutting), then resolve anchors per sub-shot
        base = json.loads(json.dumps(shot))
        cuts = base.pop("cuts", [])
        segs = [(0.0, {})]
        for c in cuts:
            at = resolve_time(c.get("at"), shot_words, 0.0)
            at = max(0.0, at - float(c.get("lead", 0.06)))
            segs.append((at, {k: v for k, v in c.items() if k not in ("at", "lead")}))
        segs.sort(key=lambda x: x[0])
        bounds = [min(df, max(0, round(a * fps))) for a, _ in segs] + [df]
        base_sfx = [dict(e, at=resolve_time(e.get("at", 0), shot_words)) for e in base.pop("sfx", [])]
        for j, (a_s, ov) in enumerate(segs):
            f0, f1 = bounds[j], bounds[j + 1]
            if f1 - f0 < 6:
                log(f"  warning: sentence {i + 1} cut {j} is only {f1 - f0} frames, skipped")
                continue
            off = f0 / fps
            res = json.loads(json.dumps(base))
            if j > 0 and "overlay" not in ov:
                res["overlay"] = []  # labels belong to the sub-shot they were written for
            for k, v in ov.items():
                res[k] = json.loads(json.dumps(v))
            sw = [dict(w, start=round(w["start"] - off, 3), end=round(w["end"] - off, 3)) for w in shot_words]
            for actor in res.get("actors", []):
                for act in actor.get("acts", []):
                    for k in ("t0", "t1"):
                        if k in act:
                            act[k] = resolve_time(act[k], sw) if (isinstance(act[k], str) or k in ov.get("_abs", [])) else (act[k] - (0 if "actors" in ov else off))
            for o in res.get("overlay", []):
                if "t0" in o:
                    o["t0"] = resolve_time(o["t0"], sw) if isinstance(o["t0"], str) else o["t0"] - (0 if "overlay" in ov else off)
            sp = res.get("setParams", {})
            for k in list(sp):
                if k.endswith("At"):  # barFallAt, pourAt, paintAt, raysAt ...
                    sp[k] = resolve_time(sp[k], sw) if isinstance(sp[k], str) else sp[k] - (0 if "setParams" in ov else off)
            ev = [dict(e, at=round(e["at"] - off, 3)) for e in base_sfx if off <= e["at"] < f1 / fps or (j == 0 and e["at"] < 0)]
            for e in ov.get("sfx", []):
                ev.append(dict(e, at=resolve_time(e.get("at", 0), sw)))
            res["sfx"] = ev
            res.update({"index": len(timeline_shots), "sentence": i, "sub": j, "text": s, "from": frame + f0,
                        "durationInFrames": f1 - f0, "seconds": round((f1 - f0) / fps, 3), "words": sw})
            timeline_shots.append(res)
        frame += df

    total_frames = frame
    narration = narration[: int(total_frames / fps * SR)]

    # 4) ambience + SFX
    mix = make_mix(narration, timeline_shots, fps, total_frames)

    # 5) lip-sync data
    mo, mr = mouth_curve(narration, fps)
    mo, mr = mo[:total_frames], mr[:total_frames]

    out = ROOT / "remotion" / "public" / "projects" / name
    out.mkdir(parents=True, exist_ok=True)
    write_wav(out / "narration.wav", narration, SR)
    write_wav(out / "mix.wav", mix, SR)
    timeline = {
        "name": name, "meta": meta, "fps": fps, "width": meta.get("width", 1080), "height": meta.get("height", 1920),
        "durationInFrames": total_frames, "characters": spec.get("characters", {}),
        "shots": timeline_shots, "words": all_words, "mouth": {"open": mo, "round": mr},
        "audio": f"projects/{name}/mix.wav",
    }
    (out / "timeline.json").write_text(json.dumps(timeline))
    log(f"wrote {out}/timeline.json, mix.wav  ({total_frames} frames @ {fps} fps = {total_frames / fps:.2f}s)")


if __name__ == "__main__":
    main()
