#!/usr/bin/env python3
"""Narration v2: natural-paced Piper voice for a short, ready for the edit (replaces make_voice.py + voice_prep.py).

Usage:  python make_voice_v2.py <short_dir> [--ls 1.12] [--ls-quote 1.05] [--voice en-us-ryan-high]

Reads   <short_dir>/voice_en.txt   (one sentence per line; lines starting with " are character lines)
Writes  <short_dir>/audio/voice_raw.wav  (48 kHz mono, unprocessed join of the sentences at raw model level, no levelling)
        <short_dir>/audio/voice_en.wav   (48 kHz mono, one fixed gain to -18 LUFS, true peak <= -1 dBTP)
        <short_dir>/words_en.json        ([{"w","a","b","line"}], seconds of the final voice_en.wav)
        <short_dir>/words.ts             (WORDS array {t,f0,f1,line} at 30 fps)

What changed vs make_voice.py (see audio/VOICE_FIX.md for the measurements):
  * pace: length_scale 1.12 (narrator) / 1.05 (character lines) instead of 0.86 / 0.79, plus real sentence pauses
    (0.42 s, 0.55 s around character lines) instead of 0.20 / 0.32 s -> ~3.1 words/s instead of 3.74.
  * no per-sentence peak normalisation (Piper's normalize_audio pushed every sentence to 0 dBFS, which clipped
    after resampling); the raw model output is used and ONE gain is applied to the whole take.
  * model-default noise (0.667 / 0.8) instead of 0.6 / 0.7: less flat, less mechanical rhythm.
  * gentle per-sentence levelling (half the deviation from the median, max +-3 dB): the model's own level
    varies 7 LU from sentence to sentence.
  * sentence edges: 40 ms pre-roll / 150 ms release with short fades, no hard cuts into digital silence.
Requires: piper-tts, numpy, scipy, ffmpeg; build.py from the shorts pipeline (env PIPELINE_PY, ../../pipeline/pipeline
relative to this file, or /home/user/shorts-pipeline/pipeline).
"""
import argparse
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
for _p in (os.environ.get("PIPELINE_PY", ""), os.path.join(HERE, "..", "..", "pipeline", "pipeline"),
           os.path.join(HERE, "..", "..", "shorts-pipeline", "pipeline"), "/home/user/shorts-pipeline/pipeline"):
    if _p and os.path.exists(os.path.join(_p, "build.py")):
        sys.path.insert(0, os.path.abspath(_p))
        break
import build as B  # noqa: E402  Voice, words_of, align_words, resample, write_wav, SR

sys.path.insert(0, HERE)
from loudness import integrated, stereo, true_peak  # noqa: E402

SR = B.SR
FPS = 30
TARGET_LUFS = -18.0
TP_MAX = -1.0
GAP = 0.42        # pause between narrator sentences
GAP_QUOTE = 0.55  # pause before/after a character line
HEAD, TAIL = 0.05, 0.5


def synth(voice, text, ls, ns, nw):
    """Raw Piper output (no per-sentence peak normalisation), resampled to SR."""
    from piper import SynthesisConfig
    cfg = SynthesisConfig(length_scale=ls, noise_scale=ns, noise_w_scale=nw, normalize_audio=False)
    parts = [voice.v.phoneme_ids_to_audio(voice.v.phonemes_to_ids(p), cfg) for p in voice.v.phonemize(text)]
    a = np.concatenate(parts).astype(np.float32)
    return B.resample(a, voice.sr, SR).astype(np.float64)


def edge_trim(a, thresh_db=-50, pre=0.04, post=0.15):
    """Cut leading/trailing silence, keeping a pre-roll and a release, with fades (no clicks, no clipped onsets)."""
    env = np.abs(a)
    idx = np.where(env > env.max() * 10 ** (thresh_db / 20))[0]
    if not len(idx):
        return a
    s, e = max(0, idx[0] - int(pre * SR)), min(len(a), idx[-1] + int(post * SR))
    a = a[s:e].copy()
    fi, fo = int(0.005 * SR), int(0.03 * SR)
    a[:fi] *= np.linspace(0, 1, fi)
    a[-fo:] *= np.linspace(1, 0, fo)
    return a


def limit(x, ceiling_db):
    """Gentle peak limiter (1.5 ms attack, 60 ms release) on the 4x-oversampled envelope; only acts above the ceiling."""
    from scipy import signal
    c = 10 ** (ceiling_db / 20)
    env = np.abs(signal.resample_poly(x, 4, 1))[::4][: len(x)] if len(x) else x
    env = np.maximum(env, np.abs(x))
    g = np.minimum(1.0, c / np.maximum(env, 1e-9))
    # look-ahead: spread each reduction backwards over the attack window, then release smoothly
    from scipy.ndimage import minimum_filter1d
    att = int(0.0015 * SR)
    g = minimum_filter1d(g, size=2 * att + 1, mode="nearest")
    rel = np.exp(-1 / (0.06 * SR))
    out = np.empty_like(g)
    cur = 1.0
    for i, v in enumerate(g):
        cur = v if v < cur else v + (cur - v) * rel
        out[i] = cur
    return x * out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("short_dir")
    ap.add_argument("--voice", default="en-us-ryan-high")
    ap.add_argument("--ls", type=float, default=1.12, help="length_scale for narrator lines (default 1.12)")
    ap.add_argument("--ls-quote", type=float, default=1.05, help="length_scale for character lines (default 1.05)")
    ap.add_argument("--gap", type=float, default=GAP, help="pause between narrator sentences (s)")
    ap.add_argument("--gap-quote", type=float, default=GAP_QUOTE, help="pause around a character line (s)")
    ap.add_argument("--noise", type=float, default=0.667)
    ap.add_argument("--noise-w", type=float, default=0.8)
    a = ap.parse_args()

    d = os.path.abspath(a.short_dir)
    lines = [l.strip() for l in open(os.path.join(d, "voice_en.txt"), encoding="utf-8") if l.strip()]
    os.makedirs(os.path.join(d, "audio"), exist_ok=True)
    V = B.Voice(a.voice)

    out, words, t, clips_lufs, clip_idx = [np.zeros(int(HEAD * SR))], [], HEAD, [], []
    for i, line in enumerate(lines):
        quote = line.startswith('"')
        clip = edge_trim(synth(V, line.strip('"'), a.ls_quote if quote else a.ls, a.noise, a.noise_w))
        clips_lufs.append(integrated(stereo(clip), SR) if len(clip) > 0.45 * SR else np.nan)
        ws = B.words_of(line)
        al = B.align_words(clip.astype(np.float32), ws, [V.phoneme_weight(w["text"]) for w in ws])
        for w, (s, e) in zip(ws, al):
            words.append({"w": w["text"] + w["punct"].replace('"', ""), "a": round(t + s, 3), "b": round(t + e, 3), "line": i})
        clip_idx.append(len(out))
        out.append(clip)
        t += len(clip) / SR
        if i + 1 < len(lines):
            p = a.gap_quote if (quote or lines[i + 1].startswith('"')) else a.gap
            out.append(np.zeros(int(round(p * SR))))
            t += len(out[-1]) / SR
    out.append(np.zeros(int(TAIL * SR)))
    B.write_wav(os.path.join(d, "audio", "voice_raw.wav"), np.concatenate(out), SR)
    # gentle sentence levelling: halve each sentence's loudness deviation from the median (max +-3 dB, one
    # constant gain per sentence, so nothing pumps inside a phrase). Shouted lines stay louder, just not 7 LU louder.
    med = np.nanmedian(clips_lufs)
    for k, L in zip(clip_idx, clips_lufs):
        if np.isfinite(L):
            out[k] = out[k] * 10 ** (float(np.clip(-0.5 * (L - med), -3, 3)) / 20)
    raw = np.concatenate(out)

    y = raw * 10 ** ((TARGET_LUFS - integrated(stereo(raw), SR)) / 20)
    if true_peak(stereo(y), SR) > TP_MAX:
        y = limit(y, TP_MAX - 0.3)
    lufs, tp = integrated(stereo(y), SR), true_peak(stereo(y), SR)
    import soundfile as sf
    sf.write(os.path.join(d, "audio", "voice_en.wav"), y.astype(np.float32), SR, subtype="FLOAT")

    with open(os.path.join(d, "words_en.json"), "w", encoding="utf-8") as fh:
        json.dump(words, fh, indent=0, ensure_ascii=False)
    js = lambda s: json.dumps(s, ensure_ascii=False)
    rows = ",\n".join(f"  {{ t: {js(w['w'])}, f0: {round(w['a'] * FPS)}, f1: {max(round(w['a'] * FPS) + 1, round(w['b'] * FPS))}, line: {w['line']} }}" for w in words)
    with open(os.path.join(d, "words.ts"), "w", encoding="utf-8") as fh:
        fh.write("// GENERATED from words_en.json (audio/make_voice_v2.py): every word of the narration with its frames at 30 fps. The clock of everything.\n"
                 "export type W = { t: string; f0: number; f1: number; line: number };\n"
                 f"export const WORDS: W[] = [\n{rows}\n];\n")

    dur = len(y) / SR
    span = words[-1]["b"] - words[0]["a"]
    print(f"{len(words)} words, total {dur:.2f} s ({round(dur * FPS)} f), {len(words) / dur:.2f} words/s "
          f"({len(words) / span:.2f} first-to-last word), {lufs:.1f} LUFS, true peak {tp:.1f} dBTP")
    print(f"wrote {d}/audio/voice_raw.wav, {d}/audio/voice_en.wav, {d}/words_en.json, {d}/words.ts")


if __name__ == "__main__":
    main()
