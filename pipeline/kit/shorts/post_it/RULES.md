# Rules for this short (every note becomes a test where it can be measured)

1. Hook "He + past-tense verb": the first line starts "He invented". → checks.ts SCRIPT line.
2. 205-235 words (G1). → checks.ts SCRIPT line (`voice_en.txt`, counted like `wc -w`).
3. One big exaggeration: the bookmark burst, peak 3 f before "shoots" (BURST in layout.ts).
4. The ending loops into frame 0: the last shot runs the hook camera into f0 and the strip angle joins (stripTheta). → checks.ts LOOP line.
5. 0-4 short character lines, ≤ 10 words each. → checks.ts SCRIPT line.
6. At most 12 cuts, vertical FOV ≤ 112°, roll ≤ 18°. → checkers/camera_check (CUTS, FOV, ROLL lines).
7. Duration 55-65 s, dead cut 0.10-0.45 s after the last word. → checks.ts SCRIPT line.
8. Music about 20 LU under the voice; mix −14 LUFS / −1 dBTP. → audio/sound.py report.
9. Word-by-word subtitles; no other on-screen text except signs in the world; no call to action.
10. Every fact checked against two sources (PRODUCTION.md, Truth line).
