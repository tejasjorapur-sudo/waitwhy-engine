# Explainer engine ("Wait, Why?" shorts)
Code-rendered animated shorts, 1080x1920 @ 30 fps. No AI image or video generation, no paid services.
**Start with RUNBOOK.md**. Renders (MP4s) are not kept in git; each video's folder keeps its story spec and script.md: it takes a cold session from setup to a finished video.

- engine3d/ (current engine): director.py (runner and acting/camera helpers), library.py (cast, lights, 8 sets,
  animated props), props3d.py, rig.py (2D characters + actions), gl3d.py (toon 3D renderer), audio3d.py (ambience, SFX)
- engine/ (voice + captions, and the older flat 2D engine used by video 001)
- videos/NNN-slug/: script_data.py (narration) + story.py (shot spec) + outputs
- FORMULA.md: the story format we follow
- persona.md: the narrator voice and comedy patterns every script uses
- MONETIZE.md: what YouTube reviewers check, and the pre-apply checklist
- MONEY.md: every way channels like this earn, in order, with platform-rule risks
- DETAIL_GAP.md: what the Rick's Clips style has that our renders lack, and the plan to close it

    ./setup.sh
    /tmp/ttsvenv/bin/python -m engine3d.director videos/002-ice-to-india --sheet   # quick check, ~40 s
    /tmp/ttsvenv/bin/python -m engine3d.director videos/002-ice-to-india           # full render, ~15-20 min
