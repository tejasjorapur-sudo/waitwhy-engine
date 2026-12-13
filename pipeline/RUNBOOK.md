# Shorts Pipeline Runbook

Vertical 9:16 animated explainer Shorts, made entirely in code.
Three.js builds toon-shaded 3D sets, flat 2D cartoon characters are drawn as SVG on top,
and Remotion renders every frame. Voice is Piper TTS running locally. Sound effects are
synthesised with numpy. No AI image or video generation is used anywhere.

```
projects/<name>/script.txt   one sentence per line  = one shot each
projects/<name>/shots.json   set, camera, actors, overlays, sfx per shot
        |
        v  pipeline/build.py   (Piper TTS, word timing, lip sync curve, SFX + ambience mix)
remotion/public/projects/<name>/timeline.json + mix.wav
        |
        v  remotion/render.mjs (Three.js sets + SVG characters + captions, frame by frame)
out/<name>/video_silent.mp4
        |
        v  pipeline/finish.sh  (mux, loudness -14 LUFS, 720x1280 copy under 7 MB)
out/<name>/<name>_1080x1920.mp4
out/<name>/<name>_720x1280.mp4
```

## 1. Setup (once per machine)

Needs: Linux or macOS, Node 18+, Python 3.9+, ffmpeg, about 1 GB of disk.

```bash
./setup.sh
```

This creates `.venv` with Piper TTS, downloads the `en-us-ryan-high` voice from the Piper
GitHub release, downloads the caption font (Luckiest Guy, Apache 2.0) and installs Remotion
and Three.js. Rendering uses software WebGL (`swangle`), so no GPU is needed. If a
Playwright headless shell is in `/opt/pw-browsers` it is used, otherwise set
`REMOTION_CHROME=/path/to/chrome-headless-shell`, or leave it unset and Remotion downloads one.

## 2. Make a video

```bash
./make_video.sh projects/fosbury-flop            # all three stages
./make_video.sh projects/fosbury-flop --concurrency 8
```

On a 4-core machine with no GPU a 62 second video takes about 15 to 25 minutes to render.

Stages can be run on their own:

```bash
.venv/bin/python pipeline/build.py projects/<name>                    # seconds
(cd remotion && node render.mjs <name> stills /tmp/prev --frames 0,200,900 --scale 0.5)
(cd remotion && node render.mjs <name> video ../out/<name>/video_silent.mp4)
pipeline/finish.sh <name>
```

To change sound effects or ambience after rendering, edit `shots.json` then run
`.venv/bin/python pipeline/build.py projects/<name> --remix` and `pipeline/finish.sh <name>`.
This keeps the existing voice and timing. A normal build re-voices the script (Piper varies
slightly each run), which shifts timing, so the frames must then be rendered again.

Live preview with scrubbing and audio: `cd remotion && npx remotion studio src/index.ts`
then pick the `Short` composition and set the `project` prop.

## 3. Start a new video

```bash
cp -r projects/fosbury-flop projects/my-story
# edit projects/my-story/script.txt and shots.json
./make_video.sh projects/my-story
```

### Story format (about 210 words, 12 to 14 sentences)

A true "hidden-physics underdog" story:

1. Hook: a role and a number ("In 1968, a skinny engineering student flew over a bar seven feet high...")
2. Setup: who they were and what they could not do
3. Doubter: a mocking quote, ideally a real one ("the world's laziest high jumper")
4. Escalation: they keep going anyway, it gets bigger
5. The turn: the big moment
6. Reveal: starts with "You see," and explains the physics in two or three sentences
7. Payoff image: what the world looks like now

Rules the build enforces or warns about:

* Each line of `script.txt` is one shot. Lines starting with `#` are ignored.
* `script.txt` lines and `shots.json` shots must match one to one.
* Speech is tuned per sentence to about 4 words per second (`meta.wordsPerSecond`).
  Digits count as spoken words ("1968" is four).
* Each shot is 4 to 6 seconds. Sentences that would run past 6 s are sped up a little.
  Keep sentences between 12 and 21 words.
* Total length is fitted inside `meta.targetSeconds` (60 to 65). If the script is too
  short or too long the build prints a WARNING; add or cut words.
* Fact check every claim. The pipeline cannot do it for you.

### shots.json reference

```jsonc
{
  "meta": { "voice": "en-us-ryan-high", "wordsPerSecond": 4.0, "targetSeconds": [60, 65],
            "captionColor": "#ffffff", "emphasisColor": "#ffd23f" },
  "characters": {
    "hero": { "height": 1.9, "build": "skinny|normal|round", "skin": "#f4c7a1", "shirt": "#2f9e6e",
              "pants": "#26408b", "shoes": "#fff", "hair": "#8a4b2a",
              "hairStyle": "mop|short|bald|cap|fedora|bun", "cap": "#...", "hat": "#...",
              "glasses": true, "mustache": true, "bowtie": "#e63946", "number": "8",
              "prop": "clipboard|newspaper" }
  },
  "shots": [ {
    "set": "schoolField|stadium|townStreet|classroom",
    "setParams": { "barHeight": 2.24, "pit": "foam|sand|none", "barFallAt": 3.0, "crowd": 1.0,
                   "flags": true, "palette": "college", "tint": "reveal|golden",
                   "headline": "TEXT ON THE NEWSPAPER", "board": "com" },
    "ambience": "birds|wind|crowd|crowdLight|street|room",
    "camera": { "move": "static|dollyIn|dollyOut|push|orbitLeft|orbitRight|trackLeft|trackRight|craneUp|craneDown",
                "target": [x, y, z] or "actorId", "dist": 7, "height": 1.3, "angle": 20,
                "fov": 40, "amount": 2, "focus": "actorId or metres", "aperture": 1 },
    "actors": [ { "id": "hero", "x": 0, "z": 0, "face": 1,
                  "acts": [ { "do": "flop", "t0": 0.3, "t1": 3.6, "x0": -6.5, "x1": 1.6, "timeWarp": "apex|freeze" },
                            { "do": "cheer", "t0": 3.6, "x0": 1.6 } ] } ],
    "talker": "hero",
    "overlay": [ { "type": "tag", "text": "2.24 m", "at": [0, 2.24, -1.6], "t0": "@two" },
                 { "type": "com", "actor": "hero", "t0": 0.4 },
                 { "type": "archArrows", "actor": "hero", "t0": "@hips" } ],
    "emphasis": ["words", "to", "colour"],
    "sfx": [ { "name": "thud", "at": 3.2, "gain": 0.5 }, { "name": "cheer", "at": "@gold" } ]
  } ]
}
```

Times are seconds from the start of the shot, or a word anchor: `"@gold"` is the moment
the narrator starts saying "gold" in that shot, `"@the#2"` is the second "the".

World layout: metres, ground at y = 0. The high jump bar is at x = 0 and runs along z.
The landing pit spans x 0.35 to 3.6 and only exists when the shot sets
`barHeight` (or `pit`); on other sets the floor is flat everywhere. Jumpers run in from negative x. The camera `angle`
is the yaw around the target; 0 looks straight down the -z axis, 25 to 35 shows the bar
nicely in perspective. The frame is narrow (about 3 m wide at 8 m), so stage two
characters in depth (one near the camera, one further back) rather than side by side.

Actions: `idle, watch, talk, point, shrug, worried, shock, facepalm, read, laugh, scold,
cheer, clap, walk, run, flop, straddle, lie` (lie holds the end of the previous act).
Switching acts blends over 0.3 s, so poses never pop.

Lip sync: the character named in `talker` moves its mouth from the narration audio
(opening from loudness, rounding from spectrum). Leave `talker` out for pure narration.

SFX: `whoosh, thud, softthud, clank, steps (dur), cheer, gasp, paper, whistle, boing,
ding, camera, chalk, typing (dur), pour (dur), pop, stamp, cash`. A soft whoosh is added
automatically on every cut. Ambience also has `office`.

### High-detail mode (used by `projects/white-paint`)

Add these to `meta` to get the detailed look: hard sunlight, volumetric beams, bloom,
ambient occlusion and the "bean" character style.

```jsonc
"meta": {
  "charStyle": "bean",          // big shaded white heads, plum outlines, stick limbs, ball hands
  "look": { "ao": 0.9, "bloom": 0.55, "inkColor": "#2a1530", "hardShadows": true,
            "dof": 0.42, "saturation": 1.18 },
  "captionY": 0.63               // caption centre as a fraction of frame height
}
```

Bean characters also take `hairStyle: "bob|curls|slick|short|bald"`, `dress: true`,
`lips`, `earrings`, `tie`, plus the classic keys.

Detailed sets (in `remotion/src/three/sets2.ts`):

* `office`: 1950s typing pool with a blinds window, sun stripes, light beam, dust,
  typewriters (paper shows a circled typo when `setParams.typo` is true), clock, signs,
  calendar, file cabinets. `variant: "exec"` swaps in a big desk with a "NO" memo.
* `workshop`: kitchen bench with a cutting mat, ruler, dial scale, blender, labelled paint
  cans, pegboard, barred window. `pourAt` animates the jug pour. `variant: "garage"`
  adds brick walls, labelled boxes and a crate of bottles.
* `macro`: giant close-up of paper fibres. `paintAt` grows the paint blob, `raysAt`
  animates light rays bouncing off the pigment grains, `painted: true` starts covered.
* `tint: "golden"` warms any of them.

Any `setParams` key ending in `At` accepts a word anchor such as `"@poured"`.

Camera extras: `move: "topDown"` for overhead prop close-ups, `roll` / `rollTo` in degrees
for dutch angles, and explicit `from` / `to` / `lookFrom` / `lookTo` points override the
automatic path.

New actions for bean scenes: `type, sitType, paint, pour, stir, carry, think, tada,
proud, holdUp`. Act changes now blend with a little overshoot, and characters squash and
stretch from their vertical speed.

Light beams and dust: `lightBeam(from, dir, width, height, length, {stripes, stripeAxis,
intensity})` and `dust(center, size)` in `engine.ts` can be added to any set.


### Fast cutting, occlusion and staging (used by `projects/super-glue`)

* **Cuts inside a sentence.** A shot can split into sub-shots at word anchors:
  `"cuts": [{"at": "@word", "camera": {...}, "set": "...", "actors": [...], "overlay": [...], "sfx": [...]}]`.
  A cut inherits everything from its sentence except overlays, and overrides only the keys it
  names. Times inside a cut are relative to the cut. Aim for about 27 shots a minute.
* **Tight pacing.** `meta.sentenceMin`, `sentenceMax`, `leadIn`, `tail` and `noPad` control
  sentence length; a shot's `"hold": 0.4` lets a reaction breathe after its words.
* **Characters are hidden by what is in front of them.** After each 3D frame the engine reads
  back a half-res depth map; every character is layered between copies of the frame masked to
  the pixels nearer than it, so desks, benches and props cover legs correctly.
* **Collision.** Standing characters are pushed out of furniture footprints (any mesh between
  0.3 m and 0.9 m high, under 4.5 m wide) and kept 0.5 m apart. Mark scenery with
  `userData.noCollide = true` to let people stand inside it (the lift rig does). Seated acts
  (`sit`, `sitType`) are not pushed. Contact shadows sit under every character.
* **Camera distance.** 9:16 frames are narrow and bean heads are about 0.7 m wide; keep
  character cameras 3.5 m or more from their look point (`projects/super-glue/make_shots.py`
  does it automatically).
* **New pieces:** sets `lab` (`year: 1942|1951`, `shelved`, `glued`, `product`, `tint`),
  `studio` (TV studio with the lift rig, `gripY`) and `molecules` (`linkAt`, `linked`);
  acts `hang` (`lift`, `held`), `conga` and a `walk` that travels to `x1`; captions
  `meta.captionStyle: "nunito"` (lowercase as spoken, punctuation kept, Nunito Black).
* `projects/super-glue/make_shots.py` generates that project's shots.json; edit it and rerun.

## 4. Extending

* New set: add a builder in `remotion/src/three/sets.ts` (or `sets2.ts` for the detailed
  style) and register it in `BUILDERS`. Keep ceilings from overhanging past window walls,
  or they block the sun patches.
  Use `inked(geometry, toon(color))` for meshes with ink outlines.
* New action: add a function to `ACTIONS` in `remotion/src/actors.ts`. Return a pose
  (joint angles, see the comment at the top of the file) and optional lift, rot, expr.
* New sound: add a function to `pipeline/sfx.py` and register it in `ONESHOTS`.
* New voice: drop any Piper `.onnx` + `.onnx.json` into `models/` and set `meta.voice`.

## 5. Output specs

| File | Spec |
| --- | --- |
| `<name>_1080x1920.mp4` | H.264 High, yuv420p, 30 fps, CRF 16, AAC 192k stereo 48 kHz, -14 LUFS, faststart |
| `<name>_720x1280.mp4`  | H.264 High two-pass, yuv420p, 30 fps, AAC 96k stereo, faststart, under 7 MB |

Check a file: `ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,channels -of compact out/<name>/<name>_720x1280.mp4`

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Voice model ... missing` | run `./setup.sh` |
| Black or empty 3D layer | try `--gl angle` (GPU) or `--gl swiftshader` on the render command |
| Render very slow | lower `--concurrency` if RAM is short, or use `--scale 0.5` for drafts |
| Caption falls on the wrong word | check punctuation in the sentence: pauses at commas anchor the timing |
| Character off screen | move the actor's x closer to the camera target, or raise `fov` / `dist` |
| `anchor @word not found` | the anchor word must appear in that shot's sentence |
| Character floats above the floor | an old shot may rely on the high-jump pit; set `"pit": "none"` |
| Sentence sounds garbled or stretched | Piper can glitch on some phrasings; reword the sentence |
| Total length warning | add or remove words; shots are clamped to 4 to 6 s each |

Nothing in this pipeline uploads or posts anything.
