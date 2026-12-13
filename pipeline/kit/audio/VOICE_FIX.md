# Narration voice fix ("sounds weird and broken")

Measured on daily video 004 (`shorts/post_it`, 232 words), Piper `en-us-ryan-high` (22.05 kHz model, soxr to 48 kHz).

## Root causes (measured)

1. **Rushed delivery.** `make_voice.py` used length_scale 0.86 (character lines 0.86 x 0.92 = 0.79). Result:
   62.05 s = **3.74 words/s overall, 4.37 words/s while speaking**. Ryan at the model's own default (1.0) speaks
   3.64-3.71 w/s, so the narration was ~15-20 % faster than the voice was trained to speak. The model compresses
   vowels and comma pauses, not only the gaps, which is what sounds clipped and robotic.
   The old pipeline (videos 001-003, `shorts-pipeline/pipeline/build.py`) was worse: it targeted
   `wordsPerSecond` 4.0 (bubble-wrap 3.8) starting at length_scale 0.72 (clamped 0.5-1.15); no atempo was used
   anywhere (004's voice_prep ran with `--speed 1.0`, `--cut 5`, i.e. only the gain step did anything).
2. **No room between sentences.** Sentences were synthesized separately and butted together with 0.20 s gaps
   (0.32 s around quotes). Measured pauses inside the take: median 0.15 s, max 0.34 s, 14 % of the time is
   silence. Every sentence ends and the next starts on the same breath: choppy, "machine-gun" joins.
   (Per-sentence synthesis itself is not the problem: Piper always synthesizes sentence by sentence internally.)
3. **Hard clipping.** Piper 1.3 peak-normalizes every sentence to exactly 1.0 (`normalize_audio=True`; all 20
   sentences peaked at 1.00). After the 22.05 -> 48 kHz soxr resample the inter-sample overshoot was clipped by
   `write_wav`: **33 samples at full scale, 85 above -0.2 dBFS, true peak +0.1 dBTP** in voice_raw.wav. The fixed
   -18 LUFS gain in voice_prep only turned the distorted take down; the crackles stay in voice_en.wav.
4. **Level jumps.** Sentence loudness in voice_raw spread over **7.1 LU** (std 1.6), e.g. "Not again!" at -7.6
   LUFS vs "So he presses it down again..." at -14.7. This is mostly the model itself (raw output peaks only
   vary 0.50-0.59), so peak normalization was not the cause, but nothing evened it out.
5. Slightly flattened randomness: noise 0.6 / noise_w 0.7 vs the model's trained defaults 0.667 / 0.8, giving a
   more mechanical, even rhythm.

Not the cause (checked): the 10 ms pre-roll in `trim()` does not cut onsets (Piper's lead-in before the -45 dB point
is digital silence); join steps were <= 0.04 of peak; voice_prep did no pause trimming or atempo for 004; no
resampling artefacts beyond the clipping above. Other voices could not be tried: huggingface.co (where Piper
voices are hosted) is blocked, and the local `lessac-medium` is a female voice, so ryan-high stays.

## Fix: `audio/make_voice_v2.py`

- length_scale **1.12** narrator / **1.05** character lines; noise **0.667**, noise_w **0.8** (model defaults).
- raw model output (`normalize_audio=False`), no per-sentence peak normalization -> no clipping.
- sentence edges: 40 ms pre-roll, 150 ms release, 5 ms / 30 ms fades (no hard cuts into digital silence).
- pauses: **0.42 s** between sentences, **0.55 s** before/after a character line, 0.5 s tail.
- gentle sentence levelling: each sentence gets one constant gain = half its deviation from the median (max +-3 dB).
- one gain for the whole take to **-18 LUFS**; a look-ahead limiter only engages if true peak > -1 dBTP
  (it did not need to: -4.5 dBTP). Replaces voice_prep.py for Piper takes.
- words_en.json / words.ts from `build.align_words` per sentence (energy-snapped estimate), in seconds/frames of
  the final voice_en.wav.

## Result (004 script, 232 words)

| | before (voice_en.wav) | after (make_voice_v2) |
|---|---|---|
| duration | 62.0 s | **77.6 s** |
| words/s overall / while speaking | 3.74 / 4.33 | **2.99 / 3.71** |
| clipped samples (raw) / true peak | 33 / +0.1 dBTP (raw) | 0 / -4.5 dBTP |
| sentence loudness spread | 7.1 LU (std 1.6) | 3.4 LU (std 0.8) |
| pause mean / max | 0.14 / 0.34 s | 0.21 / 0.59 s |
| integrated | -18.0 LUFS | -18.0 LUFS |

Microwave script (232 words): 78.3 s, 2.96 w/s. Piper's noise makes each run differ by ~0.2 s.
Note the voice is now ~16 s longer; for a tighter cut use `--ls 1.0` (about 3.2 w/s) rather than atempo.

Before/after clips (first 10 s): `media/voice-tests/004-before.m4a`, `004-after.m4a` on the `test-renders` branch
of waitwhy-engine (commit 81e92487512ed5560ede5eaad567a42fe637c97e).

## Usage

    /home/user/shorts-pipeline/.venv/bin/python /home/user/cartoon-shorts-kit/audio/make_voice_v2.py shorts/<slug> [--ls 1.12] [--ls-quote 1.05]

Writes `<slug>/audio/voice_raw.wav`, `<slug>/audio/voice_en.wav`, `<slug>/words_en.json`, `<slug>/words.ts`.
Do not run voice_prep.py afterwards. Re-check scene timings (layout/acting use WORDS frames) after re-voicing.

## Round 2 (Dec 13, evening): Kokoro-82M, am_fenrir, constant speed 1.2
Research note voice-fix-2026-12-13 (from Tejas's research chat): the Piper ryan-high voice slurs when pushed, the earlier
per-sentence pace fit swung length_scale 0.57-1.04 within one video, espeak reads "1942" as "nineteen hundred forty-two",
and the ryan dataset is CC BY-NC-SA (non-commercial), which is a problem for a monetized channel.
Now: audio/make_voice_kokoro.py. Kokoro-82M (Apache-2.0) via kokoro-onnx, voice am_fenrir, lang en-us, ONE speed 1.2 for
the whole video, one model call per line, 0.30 s after each line and 0.45 s after lines of 5 words or fewer, 5 ms fades,
years/decades/% spoken as words (captions keep the digits), stem chain highpass 70 Hz, de-esser, 2:1 compressor, loudnorm,
then one gain to -16 LUFS. No time-stretch anywhere. Mixes now use a -2 dBTP ceiling and the 720p copy has AAC 128k.
Measured: 004 232 words 65.7 s, 005 225 words 65.7 s, 006 231 words 63.3 s (3.4-3.7 words/s including pauses), -16.0 LUFS,
true peak -4.1 dBTP. Models: ~/.cache/kokoro/kokoro-v1.0.onnx + voices-v1.0.bin (kokoro-onnx release model-files-v1.0).
