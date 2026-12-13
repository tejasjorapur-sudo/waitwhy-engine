# Detail and motion gap vs the Rick's Clips style (Dec 13, 2026)

## What the sources say
- The Rick's Clips workflow transcript names no render stack or asset source. It gives: one JSON file per
  video tying every narration word to place, character, pose, face, camera move, SFX and timing; a 15 s
  test clip that Claude reviews frame by frame (tiny characters, captions over faces, hands over heads);
  voice about 22 dB over music; years read as years; 27 shots in 65 s; camera always moving; ~15 SFX,
  25 props, 16 places, crowds, rain, lightning, explosions. Simple white-head characters, rich backgrounds.
  https://sozai.app/transcript/make-videos-like-ricks-clips-claude-workflow/
- Two kits that copy the same look spell out the stack, and both match ours in architecture (3D world,
  2D code-drawn character cards):
  - mr omi's kit: three.js inside Remotion, HD Canvas2D painted textures, recoloured Kenney CC0 props,
    measured ink, lens blur, grade and camera numbers (SKILL.md). https://github.com/mromidev/claude-animated-shorts
  - 2.5D stickman kit: Blender EEVEE on a GPU, sets built from simple shapes by Python, canvas-drawn
    character cutouts, Three.js camera paths, Mixkit/Pixabay SFX, camera moving on 83.5% of frames,
    ~8 SFX per 10 s, expressions changing every 0.3 to 0.8 s.
    https://youmind.com/landing/x-viral-articles/viral-25d-stickman-claude-kit
- So the gap is content and tuning, not the engine design.

## Gap table (ours = video 002 v3)
| Area | Them | Us | Fix |
|---|---|---|---|
| Ink | near-black #030303, 5.1 px near to 3.3 px far, silhouettes + depth jumps + creases | purple-black at 18% strength, 1.6 px | ink_amt 1.0, width by depth, crease threshold 35 deg |
| Surfaces | HD painted canvas textures (brick, plank, stone) with painted seams | procedural noise on flat colours | Pillow-painted texture atlas + UVs in gl3d |
| Buildings | plinths, cornices, sills, window hoods, door steps, chimneys; 7 to 9.8 m houses | plain boxes | facade trim kit in library |
| Props | recoloured Kenney CC0 3D props | ~40 code-built primitives | more code props now; Kenney packs if Tejas adds them |
| Background life | crowd billboards with walk cycles; 3+ characters in 25% of frames | a few extras, blob particles | crowd system per shot (walkers, laughers, watchers) |
| Shot pace | 27 shots / 65 s (2.4 s each) | 19 shots / 64.5 s (3.4 s) | 2 shots per sentence on long lines |
| Camera | always moving; holds creep 0.15 to 0.35%/frame, 0.6% on punch words; 18 to 40 frame smootherstep glides; 4 to 5 deg rolls; shake flips sign, decays over 7 frames | hand-keyed per shot, some near-static holds | automatic creep, roll and shake rules in director |
| Lens blur | radius by shot type: 15 close hook, 12 close, 10 medium, 0 wide | one dof value | shot-type presets |
| Light | sun set per shot relative to camera; day and golden-hour presets; haze 15% past 60 m; contact shadows | fixed LIGHTS presets | per-shot sun + golden preset |
| Faces | 14 expressions, change every 0.3 to 0.8 s, darting eyes, mouth only on spoken lines, blinks 4 frames every 0.5 to 2.3 s | fewer changes per shot | expression scheduler tied to word timings |
| SFX | ~8 per 10 s on the exact action frame | far fewer, synthesized | per-action SFX auto-placement; more synth sounds |
| Output | 1440x2560, CRF 16 | 1080x1920 | optional; Shorts recompresses anyway |
| QA | frozen (12+ frames), black, white and pop frame scan; character size and caption-over-face checks | contact sheet only | add qa script |

## Plan
Phase 1, code only, about one session, no new assets:
1. Ink pass to their values.
2. Camera rules in director: no static hold of 4+ frames, creep, punch-word creep, roll, decaying shake.
3. Split long sentences into 2 shots (target 25 to 28 shots per 65 s).
4. Lens-blur presets by shot type.
5. Expression scheduler and eye darts from word timings.
6. SFX auto-placement to about 8 per 10 s.
7. QA script for frozen and pop frames, character size and captions over faces.

Phase 2, code only, one to two sessions:
8. Pillow-painted texture atlas (brick, plank, stone, tile, cloth) with seams, UV-mapped.
9. Facade trim kit; rebuild harbor, street and room sets with it.
10. Crowd billboards with walk cycles and crowd modes.
11. Per-shot sun and a golden-hour preset.

Phase 3, needs Tejas:
12. Kenney (kenney.nl) props and Mixkit/Pixabay sounds are blocked from this environment. If Tejas downloads
    CC0 Kenney packs (and sound packs whose license allows use) and commits them under assets/, add a GLB/OBJ
    loader and recolour them.
13. Render time: software rendering here runs about 2 fps at 1080p with 4 workers (002: 918 s). Phase 2
    detail will slow it; the daily routine's time budget must allow it.

## Status, Dec 13 (paused before the v4 render)

Built and checked on stills (no full render yet; Tejas asked to move to his Claude Code pipeline):
- World ink: near-black, ~2.5 px near to ~1.6 px far, silhouettes plus creases over ~35 degrees, characters excluded (gl3d WORLD_INK, INK_NEAR/FAR; WORLD_INK = 0 restores the v3 ink-free world).
- Shot finishing in director.finish_shots: coverage cuts on long gentle shots (ice video 19 -> 26 shots), creep on holds, push on highlighted words, whip-in roll, alternating dutch, per-frame impact shake, lens blur by distance.
- Faces: irregular blinks, eye darts, brow flicks.
- Sound: whoosh on every cut, ticks on highlighted words, Kenney recordings for thud/bag/pry/plop/pop/coin and more (audio3d._KSFX).
- QA: python -m engine3d.qa videos/NNN (caption-over-head, tiny characters, freezes, black, glitch frames).
- Materials: brick, stone/cobble, roof tile, vertical wood boards, plus Poly Haven detail maps on brick/wood/plaster/stone (gl3d USE_TEXTURES).
- Facades: props3d.trim_kit and window (plinth, cornice, sills, hoods, door head and step), arch surrounds on stucco houses.
- Kenney props: engine3d/kenney.py loads any .glb with no extra libraries (props3d.kprop); used for stall fruit and pots, a fish crate and bench on the Boston quay. City kits are modern, so unused for 1833.
- Crowds: cached walk cycles in lanes (story CROWDS), culled near the camera and in front of the subject.
- Sun per shot relative to the camera (story SUN_FOLLOW).
Not done: persona rewrite of the 002 script, v4 render.
