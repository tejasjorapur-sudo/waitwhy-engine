# RUNBOOK: make one "Wait, Why?" explainer short from scratch

A cold session can follow this file end to end. Everything runs in code: no AI image or video
generation, no OpenArt credits. The engine lives in the private GitHub repo `waitwhy-engine`
(branch `main`); every path below is relative to the clone. The daily routine relies on this layout.

```
waitwhy-engine/
  setup.sh              one-time installs per container
  RUNBOOK.md            this file
  FORMULA.md            story formula (hook, doubt, escalate, "You see," reveal, button)
  engine/               voice (Kokoro TTS) + caption timing   (engine/render.py: tts_sentences)
  engine3d/
    director.py         the runner: voice, shots, rendering, captions, audio mix, mux, iPhone copies
    library.py          reusable CAST archetypes, LIGHTS presets, 8 SETS, unit meshes for animated props
    props3d.py          procedural 3D props (ship, warehouse, stucco house, palm, cart, market stall, ...)
    rig.py              2D character rig + action library (idle, walk, run, laugh, point, shrug, ...)
    gl3d.py             software-GL toon renderer (shadows, ink lines, depth of field, sky)
    audio3d.py          ambience beds + sound effects, all synthesized
  videos/NNN-slug/      one folder per video: script_data.py, story.py, script.md, outputs
```

## 1. Setup (fresh container, 1 to 2 min)

```
git clone https://github.com/tejasjorapur-sudo/waitwhy-engine.git ~/waitwhy-engine
cd ~/waitwhy-engine
bash setup.sh                                     # must end with "GL ok: llvmpipe ..." and "ready"
source /tmp/ttsvenv/bin/activate
```

## 1b. Which topics are done

Every finished video has a folder in `videos/` with its `script.md` (story, true vs invented, sources).
Before picking a topic, run `ls videos/` and `grep -h "^# " videos/*/script.md` and pick a story that is
not there. The next number is one more than the highest `NNN`.

## 2. Pick a story

- A true, surprising event with an underdog and a hidden-physics or hidden-logic reason. Check facts on at
  least two sources; note anything dramatized in script.md.
- Use the structure in FORMULA.md: hook with a number, setup, doubt, escalate (3 to 5 beats), turn,
  "You see," reveal, button.
- Copy the structure and style of the genre only. Never reuse anyone's script, footage, characters or audio.
- **Length: 240 to 260 words.** At the default voice speed (Kokoro speed 1.33, about 3.85 words a second)
  that lands at 62 to 68 seconds, which keeps TikTok Creator Rewards eligible (over 1 minute).
  Kokoro's speed is not linear: 1.35 jumps to about 4.25 words/s, 1.30 drops to about 3.6. Keep 1.33.

## 3. Write the two files

Copy `videos/002-ice-to-india/` to `videos/NNN-new-slug/`, then edit the files below. Set `TMP = "/tmp/vNNN"`
in story.py so two renders never share scratch files.

### script_data.py
```python
SENTENCES = [
  dict(beat="HOOK", say="In 1833, a Boston merchant loads 180 tons of ...",   # caption text
       tts="In eighteen thirty-three, ...",                                   # optional: how the voice reads numbers
       hi=["180", "india"]),                                                 # words shown in yellow
  ...
]
```
One sentence per beat, 12 to 20 words each.

### story.py (the spec)
Module-level names the director reads:

| name | what |
|---|---|
| `TMP` | scratch folder, e.g. `"/tmp/v003"` |
| `VOICE` | `dict(voice="am_michael", speed=1.33, gap=0.08)` |
| `LOOKS` | `{role: archetype}`; archetypes in `library.CAST` (merchant, captain, cook, sailor_red/blue/brown/gold, worker, worker2, local_white/gold/teal, traveler, woman_red/blue/green, scientist, scientist_w, officer, kid, kid2, boss, farmer, runner) or your own `Look(...)` |
| `SET_BUILDERS` | `{name: fn(mesh)}`; use `library.SETS`: harbor_cold, harbor_hot, hold, sea, street, room, field, studio |
| `SHADOW` | `{name: (cx, cy, cz, half)}`; copy from `library.SHADOWS` |
| `signs(key)` | optional, returns a PIL image for number boards/labels (numbers only, no sentences) |
| `build_shots()` | returns `(shots, end)` |

Each shot is a function `fn(t, d, g) -> spec` (t = seconds into the shot, d = shot length, g = video time):
```python
def sh_doubt(t, d, g):
    acts = [act("capt", -8.1, 1.1, 10.4, seq(t, [(0, lambda u: RG.point(u, face="grin")),
                                               (1.2, lambda u: RG.laugh(u))]),
                face_to=(-4, 1, 12), speaks=(g - t, g - t + 1.2))]            # lip-synced while quoting
    return dict(set="boston", light=L.LIGHTS["day"], actors=acts, extra=flock(t, (-4, 0, 2)),
                cam=cam_keys(t, [(0, eye0, target0, fov0), (d, eye1, target1, fov1)]))
```
and `build_shots()` lists `(start_time, fn, ambience, transition, [(seconds_into_shot, sfx), ...])`.
Anchor starts to the narration with `s0(i)` (sentence start), `s1(i)` (end) and `word(i, "word")`.
Ambience: harbor, sea, hold, night, city, explain, street, room, field, studio.
Transitions: cut, whip, dissolve, flash.
SFX: thud, coins, bag, scoop, zip, sizzle, chalk, plop, tiptoe, puff, pry, pop, shine, heat, boing, pour,
slurp, whip, whoosh; crowd: laugh, laugh_c, gasp_c, cheer_c, boo_c, murmur_c.

Acting helpers (director.py):
- `seq(t, [(t0, pose_fn), ...])` blends actions with overshoot and squash-and-stretch; never hard-switch poses.
- `life(pose, t, seed)` adds blinks, breathing and eye drift to a single action.
- `walker(t, [(time, (x,y,z)), ...])` / `wact(...)` (in story 002) walks a character along a path, idles when stopped.
- `hop(t, t0)` returns (height, squash) for jumps; pass `sx`, `sy` to `act` for squash.
- `act(..., speaks=(g0, g1))` syncs the mouth to the voice loudness.
- Rig actions: idle, walk, run, laugh, point, shrug, arms_crossed, carry, pry, sneak, cheer, shiver, gasp;
  props: prop_lantern, prop_rod, prop_crowbar, prop_glass, prop_coin, prop_scoop, prop_block.

Camera helpers: `cam_keys` (eased keyframes + handheld drift), `orbit`, `punch` (zoom kick on a beat),
`jolt` (impact shake). Atmosphere: `flock` (gulls), `smoke`, `dust` (light motes).
Animated props (`extra`): coin, egg, puff, smoke, bit, heat, spark, mote, bag, lid, rod, line, float, mound,
dash, shipmini, hat, wavestrip, easel, gull, ice, crate, barrel, dolphin, cup.

Aim for 14 to 18 shots, a new camera angle every 2 to 4 seconds, each shot with at least one moving
character and one moving background element.

## 4. Check, then render

```
python -m engine3d.director videos/NNN-slug --sheet           # voice + one still per shot -> $TMP/sheet.png (~40 s)
python -m engine3d.director videos/NNN-slug --stills 3.5,12   # specific seconds -> $TMP/still_*.png
python -m engine3d.director videos/NNN-slug --voice --sheet   # force a new voice after script edits
WORKERS=4 python -m engine3d.director videos/NNN-slug         # full render, ~15 to 20 min on 4 CPUs
```
Look at the sheet before the full render. Common faults and fixes:
- black or very dark frame: camera inside geometry (ship hull side is at about |x| = 2.9; keep deck cameras at |x| < 2);
  inside the hold, ice rows stand at x = +-1.6 and +-2.6, so keep hold cameras at |x| < 1.1;
  after a full render, scan for flat frames (see section 5); at night add a point light (`light.copy(pl_pos=..., pl_col=..., pl_rad=...)`).
- characters cut off: vertical video is narrow; horizontal half-width is about distance x tan(fov/2) x 0.56.
- character facing the wrong way: set `face_to` to a point in front of them.

## 5. Outputs (in the video folder, not in git)

| file | use |
|---|---|
| video.mp4 | 1080x1920, one-word captions, -14 LUFS, faststart |
| video-nocaptions.mp4 | same without captions |
| video-iphone.mp4 | 720x1280 under 7 MB, plays on iPhone, fits small upload limits |
| video-nocaptions-iphone.mp4 | same without captions |
| timeline.json, render_info.json | word timings and render stats |

Quick check of a finished render (finds any frame where the camera is inside a wall or prop):
```
ffmpeg -v error -i video.mp4 -vf "fps=0.5,scale=270:480,tile=8x4" -frames:v 1 grid.png   # 32 frames on one image
```

Also write `script.md`: the script, what is true and what is dramatized, and sources.

## 6. Save the video's spec back to GitHub (every run)

Only the spec and the script go into git. MP4s, PNGs, WAVs, timeline.json and render_info.json are
ignored by `.gitignore`; never force-add them.
```
git add videos/NNN-slug/story.py videos/NNN-slug/script_data.py videos/NNN-slug/script.md
git commit -m "Video NNN: <topic>"
git push origin main
```
If the push is refused because the remote moved, run `git pull --rebase origin main` and push again.
Engine fixes made during a run (library.py, director.py, ...) go in their own commit with a one-line reason.

## 7. Publishing (Buffer)

- Buffer organization "My organization", id 6b1d9655eea4e7ad8345938f; channels YouTube, TikTok, Instagram.
- `upload_asset` with `file {name, size}` returns a PUT URL on uploads.buffer.com. In the Dec 12 test this
  environment's network blocked that host (proxy 403), so a local file could not be sent. Re-test each run;
  if still blocked, the video needs a public https URL that Buffer can fetch instead.
- Never publish without Tejas's yes for that post. Prepare drafts only (`saveToDraft`), then ask.
