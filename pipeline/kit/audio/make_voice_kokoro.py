#!/usr/bin/env python3
"""Narration v3: Kokoro-82M (Apache-2.0), voice am_fenrir, ONE constant speed for the whole video.

Usage:  python make_voice_kokoro.py <short_dir> [--voice am_fenrir] [--speed 1.2]

Reads   <short_dir>/voice_en.txt   (one sentence per line; lines starting with " are character lines)
Writes  <short_dir>/audio/voice_raw.wav, <short_dir>/audio/voice_en.wav (48 kHz mono, processed stem),
        <short_dir>/words_en.json, <short_dir>/words.ts   (same formats as make_voice_v2.py)

Why (research note voice-fix-2026-12-13): the Piper ryan voice slurs when its pace is pushed, its dataset is
CC BY-NC-SA (non-commercial), and espeak reads years badly. Rules applied here:
  * Kokoro-82M via kokoro-onnx, voice am_fenrir (fallback am_puck), lang en-us; models in ~/.cache/kokoro
    (kokoro-v1.0.onnx, voices-v1.0.bin from the kokoro-onnx GitHub release model-files-v1.0).
  * one constant speed (1.2, never above 1.3); no per-sentence speed fit, no atempo, no time-stretch.
  * one model call per line; 0.30 s pause after each line, 0.45 s after lines of 5 words or fewer; 5 ms edge fades.
  * years, decades and % spoken as words before TTS; captions keep the original text.
  * voice stem: highpass 70 Hz, de-esser, 2:1 compressor, loudnorm I=-16 TP=-2 (linear).
"""
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
for _p in (os.environ.get("PIPELINE_PY", ""), os.path.join(HERE, "..", "..", "pipeline", "pipeline"),
           os.path.join(HERE, "..", "..", "shorts-pipeline", "pipeline"), "/home/user/shorts-pipeline/pipeline"):
    if _p and os.path.exists(os.path.join(_p, "build.py")):
        sys.path.insert(0, os.path.abspath(_p)); break
import build as B  # noqa: E402  words_of, align_words, resample, write_wav, SR
sys.path.insert(0, HERE)
from loudness import integrated, stereo, true_peak  # noqa: E402

SR, FPS, HEAD, TAIL = B.SR, 30, 0.05, 0.5
CHAIN = "highpass=f=70,deesser=i=0.4:m=0.5:f=0.5,acompressor=threshold=-20dB:ratio=2:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-2:LRA=11:linear=true"
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")


def year(y):
    a, b = divmod(y, 100)
    if y % 1000 < 10 and y >= 2000:
        return "two thousand" + (" " + ONES[y % 10] if y % 10 else "")
    if b == 0:
        return two(a) + " hundred"
    return two(a) + " " + ("oh-" + ONES[b] if b < 10 else two(b))


def spoken(text):
    """years (1000-2099), decades (1940s), percentages to words for the TTS only"""
    text = re.sub(r"\b(1[0-9]|20)(\d)0s\b", lambda m: year(int(m.group(1) + m.group(2) + "0"))[:-1] + ("ies" if year(int(m.group(1) + m.group(2) + "0")).endswith("y") else "s") if True else "", text)
    text = re.sub(r"\b(1[0-9]\d\d|20\d\d)\b", lambda m: year(int(m.group(1))), text)
    text = re.sub(r"(\d+(?:\.\d+)?)\s?%", r"\1 percent", text)
    text = re.sub(r"\bWD-40\b", "W D forty", text)
    return text


def fade(a, ms=5):
    n = int(ms / 1000 * SR)
    if len(a) > 2 * n:
        a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    return a


def edge_trim(a, thresh_db=-50, pre=0.03, post=0.08):
    env = np.abs(a); idx = np.where(env > env.max() * 10 ** (thresh_db / 20))[0]
    if not len(idx):
        return a
    return fade(a[max(0, idx[0] - int(pre * SR)): min(len(a), idx[-1] + int(post * SR))].copy())


def weight(word):
    w = spoken(word).lower()
    vowels = len(re.findall(r"[aeiouy]+", w))
    return max(1.0, len(re.sub(r"[^a-z]", "", w)) * 0.6 + vowels * 1.0)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("short_dir"); ap.add_argument("--voice", default="am_fenrir"); ap.add_argument("--speed", type=float, default=1.2)
    ap.add_argument("--gap", type=float, default=0.30); ap.add_argument("--gap-short", type=float, default=0.45)
    a = ap.parse_args()
    if a.speed > 1.3:
        sys.exit("speed above 1.3 slurs: refuse")
    from kokoro_onnx import Kokoro
    c = os.path.expanduser("~/.cache/kokoro")
    K = Kokoro(os.path.join(c, "kokoro-v1.0.onnx"), os.path.join(c, "voices-v1.0.bin"))
    d = os.path.abspath(a.short_dir)
    lines = [l.strip() for l in open(os.path.join(d, "voice_en.txt"), encoding="utf-8") if l.strip()]
    os.makedirs(os.path.join(d, "audio"), exist_ok=True)
    out, words, t = [np.zeros(int(HEAD * SR))], [], HEAD
    for i, line in enumerate(lines):
        y, sr = K.create(spoken(line.strip('"')), voice=a.voice, speed=a.speed, lang="en-us")
        clip = edge_trim(B.resample(np.asarray(y, dtype=np.float32), sr, SR).astype(np.float64))
        ws = B.words_of(line)
        al = B.align_words(clip.astype(np.float32), ws, [weight(w["text"]) for w in ws])
        for w, (s, e) in zip(ws, al):
            words.append({"w": w["text"] + w["punct"].replace('"', ""), "a": round(t + s, 3), "b": round(t + e, 3), "line": i})
        out.append(clip); t += len(clip) / SR
        if i + 1 < len(lines):
            p = a.gap_short if len(ws) <= 5 else a.gap
            out.append(np.zeros(int(round(p * SR)))); t += p
    out.append(np.zeros(int(TAIL * SR)))
    raw = np.concatenate(out)
    B.write_wav(os.path.join(d, "audio", "voice_raw.wav"), raw, SR)
    with tempfile.TemporaryDirectory() as td:
        src, dst = os.path.join(td, "in.wav"), os.path.join(td, "out.wav")
        sf.write(src, (raw / max(1e-9, np.abs(raw).max()) * 0.5).astype(np.float32), SR, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", CHAIN, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)
        y, _ = sf.read(dst)
    y = y[: len(raw)] if len(y) >= len(raw) else np.concatenate([y, np.zeros(len(raw) - len(y))])
    y = y * 10 ** ((-16.0 - integrated(stereo(y), SR)) / 20)  # single-pass loudnorm lands near, not on, -16: one fixed gain
    sf.write(os.path.join(d, "audio", "voice_en.wav"), y.astype(np.float32), SR, subtype="FLOAT")
    with open(os.path.join(d, "words_en.json"), "w", encoding="utf-8") as fh:
        json.dump(words, fh, indent=0, ensure_ascii=False)
    js = lambda s: json.dumps(s, ensure_ascii=False)
    rows = ",\n".join(f"  {{ t: {js(w['w'])}, f0: {round(w['a'] * FPS)}, f1: {max(round(w['a'] * FPS) + 1, round(w['b'] * FPS))}, line: {w['line']} }}" for w in words)
    with open(os.path.join(d, "words.ts"), "w", encoding="utf-8") as fh:
        fh.write("// GENERATED from words_en.json (audio/make_voice_kokoro.py): every word of the narration with its frames at 30 fps. The clock of everything.\n"
                 "export type W = { t: string; f0: number; f1: number; line: number };\n"
                 f"export const WORDS: W[] = [\n{rows}\n];\n")
    dur = len(y) / SR
    print(f"{a.voice} speed {a.speed}: {len(words)} words, {dur:.2f} s ({round(dur * FPS)} f), {len(words) / dur:.2f} words/s, "
          f"{integrated(stereo(y), SR):.1f} LUFS, true peak {true_peak(stereo(y), SR):.1f} dBTP")


if __name__ == "__main__":
    main()
