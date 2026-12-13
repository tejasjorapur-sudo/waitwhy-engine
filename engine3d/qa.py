"""Quality checks for a rendered short (DETAIL_GAP phase 1).

    python -m engine3d.qa videos/NNN-slug            # shot checks + checks on videos/NNN-slug/video.mp4
    python -m engine3d.qa videos/NNN-slug --shots    # shot checks only (no video needed)

Shot checks (from the story's cameras, sampled 3 times per shot):
  - caption: the nearest character's head sits in the caption band (y 0.57-0.69 of the frame, middle 70%)
  - tiny:    the nearest character is under 6% of the frame height (reads as a speck on a phone)
Video checks (ffmpeg, 160x284 grey):
  - freeze:  12+ frames with almost no change
  - black:   any black stretch
  - pop:     a single frame that differs from both neighbours while they match each other (a glitch frame)
Writes qa.json next to the video and prints a short report. Warnings are advice, not failures.
"""
import json
import math
import os
import subprocess
import sys

import numpy as np

from engine3d import director as D
from engine3d.gl3d import normalize
from engine3d import rig as RG

CAP_Y = (0.57, 0.69)
CAP_X = (0.15, 0.85)


def _project(cam, p):
    eye = np.asarray(cam["eye"], "f8"); tgt = np.asarray(cam["target"], "f8")
    fwd = normalize(tgt - eye); right = normalize(np.cross(fwd, (0, 1, 0)))
    roll = cam.get("roll", 0.0)
    up0 = normalize(np.cross(right, fwd))
    up = normalize(up0 * math.cos(roll) + right * math.sin(roll)); right = normalize(np.cross(fwd, up))
    v = np.asarray(p, "f8") - eye
    z = float(np.dot(v, fwd))
    if z <= 0.1:
        return None
    f = 1.0 / math.tan(math.radians(cam["fov"]) / 2)
    asp = D.W / D.H
    x = float(np.dot(v, right)) / z * f / asp
    y = float(np.dot(v, up)) / z * f
    return (0.5 + 0.5 * x, 0.5 - 0.5 * y, z)


def shot_checks():
    shots, end = D.get_shots()
    out = []
    for sh in shots:
        d = sh["t1"] - sh["t0"]
        for k in (0.2, 0.5, 0.85):
            t = d * k
            spec = sh["fn"](t, d, sh["t0"] + t)
            cam = spec["cam"]
            best = None
            for a in spec.get("actors", []):
                x, y, z = a["ground"]
                sz = a["size"] * a.get("sy", 1.0)
                foot = _project(cam, (x, y, z)); head = _project(cam, (x, y + 0.78 * sz, z)); top = _project(cam, (x, y + 0.95 * sz, z))
                if not (foot and head and top):
                    continue
                if not (-0.1 < head[0] < 1.1 and -0.1 < head[1] < 1.1):
                    continue
                if best is None or head[2] < best[0][2]:
                    best = (head, abs(foot[1] - top[1]), a["who"])
            if not best:
                continue
            head, h, who = best
            g = round(sh["t0"] + t, 2)
            if CAP_Y[0] < head[1] < CAP_Y[1] and CAP_X[0] < head[0] < CAP_X[1]:
                out.append(dict(kind="caption", shot=sh["i"], t=g, who=who, note="head behind the caption"))
            if h < 0.06:
                out.append(dict(kind="tiny", shot=sh["i"], t=g, who=who, note=f"nearest character {h * 100:.1f}% of frame height"))
    return out, len(shots), end


def _grey_frames(video, w=160, h=284):
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", video, "-vf", f"scale={w}:{h},format=gray", "-f", "rawvideo", "-"],
                       capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, h, w).astype(np.float32)


def video_checks(video, fps=30):
    fr = _grey_frames(video)
    diff = np.abs(fr[1:] - fr[:-1]).mean(axis=(1, 2))
    out = []
    # freezes: 12+ consecutive near-identical frames
    run = 0
    for i, dv in enumerate(diff):
        run = run + 1 if dv < 0.15 else 0
        if run == 12:
            out.append(dict(kind="freeze", t=round((i - 11) / fps, 2), note="12+ frames with no motion"))
    # black
    dark = fr.mean(axis=(1, 2)) < 12
    for i in np.flatnonzero(dark[1:] & ~dark[:-1]):
        out.append(dict(kind="black", t=round((i + 1) / fps, 2), note="black frame"))
    # pop frames: n differs from n-1 and n+1, but n-1 matches n+1
    for i in range(1, len(fr) - 1):
        a, b = diff[i - 1], diff[i]
        if a > 6 and b > 6:
            skip = np.abs(fr[i + 1] - fr[i - 1]).mean()
            if skip < 0.35 * min(a, b):
                out.append(dict(kind="pop", t=round(i / fps, 2), note="single odd frame"))
    return out, len(fr)


def main(argv=None):
    args = list(sys.argv[1:] if argv is None else argv)
    story = args.pop(0)
    D.load(story)
    D._W.clear()
    rep = {}
    issues, n, end = shot_checks()
    rep.update(shots=n, seconds=round(end, 2), shots_per_min=round(n / end * 60, 1))
    if "--shots" not in args:
        video = args[0] if args else os.path.join(story, "video-nocaptions.mp4")
        if not os.path.exists(video):
            video = os.path.join(story, "video.mp4")
        if os.path.exists(video):
            vi, nf = video_checks(video)
            issues += vi; rep["frames"] = nf
    rep["issues"] = issues
    json.dump(rep, open(os.path.join(story, "qa.json"), "w"), indent=1)
    print(f"{n} shots in {end:.1f}s ({rep['shots_per_min']}/min)")
    kinds = {}
    for it in issues:
        kinds[it["kind"]] = kinds.get(it["kind"], 0) + 1
    print("issues:", kinds or "none")
    for it in issues[:30]:
        print(" ", it)


if __name__ == "__main__":
    main()
