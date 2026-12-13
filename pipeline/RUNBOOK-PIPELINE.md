# Daily video runbook (for a fresh cloud session or a scheduled run)

This folder is the whole pipeline that made `media/daily/001-how-super-glue-was-invented.mp4`:
a script plus a shot list go in, and a 1080x1920 master plus a 720x1280 iPhone copy under 7 MB come out.
Everything is code: Piper TTS (offline voice), Three.js toon sets, 2D SVG characters, Remotion renders.
No AI images or video, no downloaded 3D assets. **Nothing here posts anywhere.**

Read first (repo root): `FORMULA.md` (format, length, hook, captions, packaging) and `persona.md`
(narrator voice, comedy patterns). `RUNBOOK.md` in this folder documents every shots.json key.

## 0. What the session needs

* This repo attached with push access (the video is committed to the `test-renders` branch).
* Network: github.com, raw.githubusercontent.com (voice model, fonts) and the npm and PyPI registries.
  The default cloud allowlist has all of them.
* About 2 GB of disk and an hour of wall time: one 70 s video renders in about 40 min (software WebGL,
  4 tabs, ~1 s per frame).
* Chromium: cloud images ship one at `/opt/pw-browsers/...`; `remotion/render.mjs` finds it.

## 1. Install (about 3 min)

```bash
git clone --depth 1 --branch test-renders https://github.com/tejasjorapur-sudo/waitwhy-engine
cd waitwhy-engine/pipeline
./setup.sh            # venv + Piper voice (ryan-high) + fonts + npm install
```

## 2. Pick a story (the part that needs judgement)

1. Format (FORMULA.md): the hidden story behind something people use every day, or a real underdog who
   beat the experts with one trick. Not famous or overdone stories.
2. Not already made: check `STORIES.md` (this folder) and `media/daily/*.txt`.
3. It needs a mechanism you can show (the "You see," beat) and a payoff image readable with the sound off
   (it becomes frame 1).
4. Check every key fact (names, years, numbers, the payoff) against **two reliable sources**
   (encyclopedia, museum, the company's own history page, a major newspaper or science outlet).
   Write the sources in the script header. If a fact can't be confirmed twice, cut or soften it.
5. Pick the search phrase (2 to 5 words a viewer would type, e.g. "how super glue was invented").

## 3. Write the project

```bash
cp -r projects/super-glue projects/<slug>
```

* `projects/<slug>/script.txt`: one sentence (or short beat) per line, 230 to 270 words, lines starting
  with `#` are notes (put the search phrase and the two sources per fact there).
  Beats: hook paradox in line 1 (10 to 16 words, says the search phrase or line 2 does), setting,
  escalation with one rule-of-three or exaggeration joke, "Wait, ...?", "You see," + everyday analogy,
  ironic payoff, last line calls back to line 1. Exactly one self-aware aside.
* `projects/<slug>/make_shots.py`: generates `shots.json` (one entry per script line, same count).
  Each entry: `set`, `setParams`, `camera`, `actors`, `cuts` (sub-shots at `"@word"` anchors),
  `overlay` tags, `sfx`, `emphasis`, optional `hold`. Aim for ~27 to 35 shots a minute.
  Keep the `back_off` rule (character cameras >= 3.5 m from their look point) and the `meta` block.
* Sets available: `lab`, `studio`, `molecules`, `office`, `workshop`, `macro`, `classroom`,
  `townStreet`, `schoolField`, `stadium`, plus whatever later videos added (see `remotion/src/three/`).
  A new story usually needs one new set: copy a builder in `sets3.ts`/`sets4.ts`, register it in
  `sets.ts` `BUILDERS`. Use `inked(geometry, toon(color))`, canvas textures via `tex()`, real window
  walls for sun shadows, `lightBeam` + `dust` for beams, readable labels on props.

## 4. Build, preview, render

```bash
.venv/bin/python projects/<slug>/make_shots.py      # writes shots.json
.venv/bin/python pipeline/build.py projects/<slug>   # voice + timing + mix; prints total seconds (must be 61-75)
cd remotion
# contact sheet: one still per shot (check framing, occlusion, nothing clipped, nobody floating)
FR=$(python3 -c "import json;t=json.load(open('public/projects/<slug>/timeline.json'));print(','.join(str(s['from']+s['durationInFrames']*2//3) for s in t['shots']))")
node render.mjs <slug> stills /tmp/sheet --frames $FR --scale 0.25
cd ..
./make_video.sh projects/<slug>                      # full render + encodes (~40 min)
```

Outputs: `out/<slug>/<slug>_1080x1920.mp4` and `out/<slug>/<slug>_720x1280.mp4` (H.264 yuv420p,
AAC stereo, faststart, under 7 MB). Check with
`ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,channels -of compact out/<slug>/<slug>_720x1280.mp4`.

If the total is over 75 s: raise `meta.wordsPerSecond` (max 4.1), lower `meta.tail`, or cut words.

## 5. Post text and push

Write `out/<slug>/post.txt`:

```
Title: <search phrase + curiosity> <one emoji> #shorts #<topic>      (under 70 characters)

Description: <2 to 3 plain sentences using the search phrase and 2 or 3 related keywords, then a question>

Hashtags: #shorts #<topic>

Search phrase: <search phrase>
Cover frame: <ms> (<what is on screen>)
```

Then push the iPhone copy and the text (never the master, never posts anywhere):

```bash
./push_daily.sh <slug> <NNN>     # e.g. ./push_daily.sh slinky 002
```

It commits `media/daily/<NNN>-<search-phrase-slug>.mp4/.txt` to `test-renders` and prints the raw URLs.
GitHub's raw cache can serve a 404 on the branch URL for a few minutes after a push; the printed
commit URL works at once. Add the story to `STORIES.md` in the same commit if you can.

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Character floats or stands on furniture | an act `y`/`lift` is wrong, or the set needs `userData.noCollide` on scenery people stand inside |
| Legs show through a desk | occlusion needs the 3D mesh to write depth; transparent glass doesn't occlude by design |
| Heads fill the frame | camera too close; keep `back_off` in make_shots.py |
| A sentence sounds garbled | Piper glitch: reword the line |
| Render dies (out of memory) | `--concurrency 2` |
