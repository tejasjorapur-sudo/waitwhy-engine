# Daily video runbook (for a fresh cloud session or a scheduled run)

> **From 004 on, every daily run follows the cartoon-shorts-kit (`pipeline/kit/`, start at `kit/SKILL.md`).**
> The older pipeline below (sections 0 to 9) made 001 to 003 and stays here for reference and for its
> story-picking rules (section 2), which still apply. The kit section right below is the procedure to use.

## Daily run with the kit (004 and later)

The kit's own `SKILL.md` is the rulebook: script rules, production sheet, sets built once from reusable
functions, 2D cards on a 3D skeleton with planted feet, pure-function poses and camera, checkers, flaw scan,
sound mix, word-by-word subtitles, no other on-screen text, no call to action. Approval stops in SKILL.md are
skipped for the daily run: Tejas approves at the post step. **Nothing here posts anywhere.** Push only to
`test-renders` (`media/daily/`), never `main`.

`kit/shorts/post_it/` is the worked example and the template (004, the Post-it note).

### Setup in a fresh cloud session (about 5 min)

```bash
git clone --depth 1 --branch test-renders https://github.com/tejasjorapur-sudo/waitwhy-engine
cd waitwhy-engine/pipeline
./setup.sh                                   # Python venv (numpy, scipy, soundfile)
../.venv/bin/pip install kokoro-onnx          # narrator voice; models into ~/.cache/kokoro (kokoro-onnx release model-files-v1.0)
cd kit && npm install && npm run typecheck && npm run check     # must print RESULT: PASS
# HDRI: dl.polyhaven.org is blocked in the cloud. Use the CC0 Poly Haven file from the drei-assets GitHub mirror:
mkdir -p public/sky && curl -sL -o public/sky/st_fagans_interior_1k.hdr \
  https://raw.githubusercontent.com/pmndrs/drei-assets/master/hdri/st_fagans_interior_1k.hdr
# Subtitle font (OFL) ships in public/fonts/Inter-ExtraBold.otf (Montserrat is not reachable from the cloud).
# Sound effects: Kenney CC0 packs (impact + interface sounds) into kit/sfx/, then index them:
python3 audio/sfxlib.py build-index sfx
```

Chrome: Remotion's own Chrome download (remotion.media) is blocked. Always pass the preinstalled shell:

```bash
CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)
```

Use `../.venv/bin/python` for the Python tools (it has scipy, pillow and soundfile: `pip install scipy pillow soundfile` if not).

### Steps for daily video 00N

1. Pick and verify the story exactly as in section 2 below (two reliable sources per fact; check `STORIES.md`).
2. `cp -r shorts/post_it shorts/<slug>` and rewrite: `voice_en.txt` (hook "He/She + past-tense verb",
   205-235 words, one big exaggeration, an ending that loops into frame 0, 0-4 short character lines),
   `PRODUCTION.md` (production sheet), `layout.ts` (marks, beats, SHOTS: at most 12 cuts, FOV <= 112, roll <= 18),
   `cast.ts`, `acting.ts`, `sets.ts`, `world.ts`, `cues.ts`, `checks.ts`.
0. From 007 on (views check, see SPRINT_LOG.md): 40-45 s, 135-160 words; payoff image in the first 1.5 s and the most
   surprising fact before 15 s; a new visual beat or twist every 5-7 s; the last spoken line is a one-word or either/or
   question about the story, over a shot that loops back to the opening shot.
3. Voice: `../.venv/bin/python audio/make_voice_kokoro.py shorts/<slug>` (Kokoro-82M am_fenrir, one speed 1.2,
   writes audio/voice_en.wav, words_en.json and words.ts). Never run voice_prep or any time-stretch afterwards.
   Fit the length with the script, not the speed.
4. Cost test first: `node scripts/stills.mjs shorts/<slug>/index.ts <Comp> out/cost 0.5 $(seq 0 10 90)`.
5. `npx tsx shorts/<slug>/checks.ts` must print `RESULT: PASS`.
6. Contact sheet: `node scripts/stills.mjs shorts/<slug>/index.ts <Comp> out/sheet 0.25 <33 frames>`; a separate
   reviewer subagent judges it; at most 2 fix rounds; checks must stay PASS after each round.
7. Flaw scan: render the no-captions comp at `--scale=0.5` to `out/clean.mp4`, `npx tsx shorts/<slug>/make_flaw_meta.ts`,
   then `python3 checkers/flaw_scan.py out/clean.mp4 out/flaws --meta shorts/<slug>/flaw_meta.json` and look at every sheet.
8. Sound: `cues.ts` writes audio/cues.json; `make_music.py` writes the music bed; then
   `audio/sound.py --voice ... --cues ... --sfx-lib sfx --music ... --music-lu 15.5`: target -14 LUFS, -1 dBTP,
   music about 20 LU under the voice (adjust --music-lu until the report says so).
9. Full render: `npx remotion render shorts/<slug>/index.ts <Comp> out/<slug>_silent.mp4 --crf=16 --gl=swangle
   --concurrency=4 --timeout=240000 --browser-executable=$CH` (about 25 min for 62 s), mux with the mix,
   make the 720x1280 copy under 7 MB, write `post.txt` (Title, Description, Hashtags, Search phrase, Cover frame).
10. Push with `push_daily.sh` (copy the two files into `out/<slug>/` as `<slug>_720x1280.mp4` and `post.txt`).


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
* Sets available: `lab` (year 1942/1951/1968), `studio`, `molecules`, `office`, `workshop`, `macro`, `classroom`,
  `townStreet`, `schoolField`, `stadium`; from 002: `springShop`, `toyDept`, `slinkyStage` (sets4.ts,
  with an animated walking/dropping coil); from 003: `plasticShop`, `bubbleHome`, `greenhouse`,
  `computerRoom`, `bubbleStage` (sets5.ts, with `bubbleSheet`); from 004: `lab68`, `church`, `office78`,
  `kitchen`, `noteStage` (sets6.ts). Look at `projects/*/make_shots.py` for working camera coordinates.
  Extra acts added along the way: `bounce` (`base`, `amp`), `hang`, `conga`, `walk` with `x1`.
  Set params whose name ends in `At` (walkAt, dropAt, popAt, peelAt, ...) accept `"@word"` anchors.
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
commit URL works at once. Set `COMMIT_TRAILERS` to add trailer lines (for example your session's
attribution) to that commit. Then add the story to `STORIES.md` and push the updated `pipeline/` copy
(`pipeline/STORIES.md` plus any new sets) so the next run sees it.

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Character floats or stands on furniture | an act `y`/`lift` is wrong, or the set needs `userData.noCollide` on scenery people stand inside |
| Legs show through a desk | occlusion needs the 3D mesh to write depth; transparent glass doesn't occlude by design |
| Heads fill the frame | camera too close; keep `back_off` in make_shots.py |
| A sentence sounds garbled | Piper glitch: reword the line |
| Render dies (out of memory) | `--concurrency 2` |
