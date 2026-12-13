"""Narration for the short: Piper TTS per sentence (male narrator), joined with short pauses, plus word times.
Writes audio/voice_raw.wav and words_en.json ([{"w","a","b"}], seconds). Then run audio/voice_prep.py for the fixed gain.
  python make_voice.py [length_scale]"""
import json, sys, os
import numpy as np
_here = os.path.dirname(os.path.abspath(__file__))
# the older pipeline's build.py (Piper voice + word alignment): in the repo it sits at pipeline/pipeline/, three levels up from kit/shorts/<slug>/
for _p in (os.environ.get("PIPELINE_PY", ""), os.path.join(_here, "..", "..", "..", "pipeline"), "/home/user/shorts-pipeline/pipeline"):
    if _p and os.path.exists(os.path.join(_p, "build.py")): sys.path.insert(0, _p); break
import build as B  # Voice, words_of, align_words, trim, write_wav, SR

HERE = os.path.dirname(os.path.abspath(__file__))
ls = float(sys.argv[1]) if len(sys.argv) > 1 else 0.86
lines = [l.strip() for l in open(os.path.join(HERE, "voice_en.txt")) if l.strip()]
V = B.Voice("en-us-ryan-high")
SR = B.SR
gap = lambda s: np.zeros(int(s * SR), np.float32)
out, words, t = [gap(0.02)], [], 0.02
for i, line in enumerate(lines):
    quote = line.startswith('"')
    a = B.trim(V.say(line.strip('"'), ls * (0.92 if quote else 1.0)))
    ws = B.words_of(line)
    wt = [V.phoneme_weight(w["text"]) for w in ws]
    al = B.align_words(a, ws, wt)
    for w, (s, e) in zip(ws, al):
        words.append({"w": w["text"] + w["punct"].replace('"', ""), "a": round(t + s, 3), "b": round(t + e, 3), "line": i})
    out.append(a); t += len(a) / SR
    p = 0.32 if (quote or (i + 1 < len(lines) and lines[i + 1].startswith('"'))) else 0.2
    if i + 1 < len(lines): out.append(gap(p)); t += p
out.append(gap(0.25)); t += 0.25
audio = np.concatenate(out)
B.write_wav(os.path.join(HERE, "audio", "voice_raw.wav"), audio, SR)
json.dump(words, open(os.path.join(HERE, "words_en.json"), "w"), indent=0)
n = len(words)
print(f"{n} words, {t:.2f} s, {n / t:.2f} w/s, first 5 s: {sum(1 for w in words if w['a'] < 5)} words")
