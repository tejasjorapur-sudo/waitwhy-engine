#!/usr/bin/env bash
# One-time setup for the Shorts pipeline. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"

echo "== system tools =="
need() { command -v "$1" >/dev/null 2>&1; }
if ! need ffmpeg; then
  if need apt-get; then sudo apt-get update && sudo apt-get install -y ffmpeg; else echo "Install ffmpeg first"; exit 1; fi
fi
need node || { echo "Install Node.js 18+ first (https://nodejs.org)"; exit 1; }
need python3 || { echo "Install Python 3.9+ first"; exit 1; }

echo "== python venv (Piper TTS, numpy) =="
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q -r pipeline/requirements.txt

echo "== voice model (Piper, offline, MIT/CC voices from GitHub releases) =="
mkdir -p models
if [ ! -f models/en-us-ryan-high.onnx ]; then
  curl -fsSL -o models/voice.tar.gz \
    https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-ryan-high.tar.gz
  tar -xzf models/voice.tar.gz -C models && rm models/voice.tar.gz
fi
ls models

echo "== caption font (Luckiest Guy, Apache 2.0, from the google/fonts repo) =="
mkdir -p remotion/public/fonts
[ -f remotion/public/fonts/LuckiestGuy-Regular.ttf ] || curl -fsSL -o remotion/public/fonts/LuckiestGuy-Regular.ttf \
  https://raw.githubusercontent.com/google/fonts/main/apache/luckiestguy/LuckiestGuy-Regular.ttf

echo "== caption font (Nunito Black, OFL, variable font from the google/fonts repo) =="
[ -f remotion/public/fonts/Nunito-Black.ttf ] || curl -fsSL -o remotion/public/fonts/Nunito-Black.ttf \
  "https://raw.githubusercontent.com/google/fonts/main/ofl/nunito/Nunito%5Bwght%5D.ttf"

echo "== node deps (Remotion + Three.js) =="
(cd remotion && npm install --no-audit --no-fund)

echo "== browser for rendering =="
# Remotion needs a Chrome Headless Shell. If none is set in CHROME_PATH, Remotion downloads one itself.
if [ -z "${CHROME_PATH:-}" ]; then
  for c in /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell; do
    [ -x "$c" ] && echo "Found $c (export CHROME_PATH=$c to use it)"
  done
fi
echo "Setup done. Next: ./make_video.sh projects/fosbury-flop"
