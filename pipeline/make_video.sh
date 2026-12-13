#!/usr/bin/env bash
# One command: script + shot list -> finished Short.
# Usage: ./make_video.sh projects/<name> [--concurrency N]
set -euo pipefail
cd "$(dirname "$0")"
proj="${1:?usage: ./make_video.sh projects/<name>}"; shift || true
name="$(basename "$proj")"
if [ -f "$proj/make_shots.py" ]; then python3 "$proj/make_shots.py"; fi
echo "== 1/3 build: voice, timing, lip sync, sound =="
.venv/bin/python pipeline/build.py "$proj"
echo "== 2/3 render frames (Remotion + Three.js) =="
mkdir -p "out/$name"
(cd remotion && node render.mjs "$name" video "../out/$name/video_silent.mp4" "$@")
echo "== 3/3 mux + 720p copy =="
pipeline/finish.sh "$name"
