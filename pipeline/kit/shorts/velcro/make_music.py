"""Music bed for the short, synthesised here (so it is ours, no licence needed): soft plucked chords and a round bass,
100 bpm, I-vi-IV-V in C with a warmer section for the church and a lift for the ending. Quiet by design: sound.py sets it ~20 LU under the voice.
  python make_music.py out.wav seconds [drop_start drop_end ...]   (drops: silence windows in s, e.g. just before the payoff, with 60 ms fades)"""
import sys, wave
import numpy as np
SR = 48000
out, dur = sys.argv[1], float(sys.argv[2])
n = int(SR * dur); y = np.zeros(n)
bpm = 112; beat = 60 / bpm; KEY = 5   # 008: F major, a little quicker (outdoor, bouncy)
def note(f, t0, d, amp, kind="pluck"):
    i0 = int(t0 * SR); L = int(d * SR); t = np.arange(L) / SR
    if i0 >= n: return
    if kind == "pluck": env = np.exp(-t * 5.5) * (1 - np.exp(-t * 400)); s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    else: env = np.exp(-t * 2.2) * (1 - np.exp(-t * 60)); s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)
    e = min(n, i0 + L); y[i0:e] += amp * (s * env)[: e - i0]
hz = lambda m: 440 * 2 ** ((m + KEY - 69) / 12)
prog_a = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]   # C Am F G
prog_b = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]   # church / mechanism colour
t = 0.0; bar = 0
while t < dur:
    sec = t / dur; prog = prog_b if 0.36 < sec < 0.8 else prog_a; ch = prog[bar % 4]
    note(hz(ch[0] - 24), t, beat * 4, 0.35, "bass"); note(hz(ch[0] - 12), t + beat * 2, beat * 2, 0.18, "bass")
    for k in range(8):   # eighth-note arpeggio, lighter on the off-beats
        m = ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + (12 if k in (2, 5) else 0)
        note(hz(m), t + k * beat / 2, beat * 1.5, 0.16 if k % 2 == 0 else 0.1)
    t += beat * 4; bar += 1
y /= np.max(np.abs(y)) * 1.2
f = int(0.4 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
drops = [float(v) for v in sys.argv[3:]]
for a, b in zip(drops[::2], drops[1::2]):   # the music falls silent just before the payoff, then comes back on the hit
    i0, i1, fd = int(a * SR), int(b * SR), int(0.06 * SR); env = np.ones(n); env[i0:i1] = 0
    env[max(0, i0 - fd):i0] = np.linspace(1, 0, i0 - max(0, i0 - fd)); env[i1:min(n, i1 + fd)] = np.linspace(0, 1, min(n, i1 + fd) - i1); y = y * env
st = np.stack([y, np.roll(y, 120)], 1)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print("music", out, dur)
