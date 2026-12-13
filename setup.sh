#!/usr/bin/env bash
# One-time setup per fresh container (about 1 to 2 minutes). Everything is free and needs no account.
set -e
SUDO=""; [ "$(id -u)" = "0" ] || SUDO="sudo"
# software OpenGL (Mesa llvmpipe through EGL) for the 3D renderer, plus ffmpeg
NEED=""
for p in libegl1 libegl-mesa0 libgl1-mesa-dri libgles2 ffmpeg; do dpkg -s "$p" >/dev/null 2>&1 || NEED="$NEED $p"; done
if [ -n "$NEED" ]; then $SUDO apt-get update -q && $SUDO DEBIAN_FRONTEND=noninteractive apt-get install -y -q $NEED; fi
# python packages
[ -x /tmp/ttsvenv/bin/python ] || python3 -m venv /tmp/ttsvenv
/tmp/ttsvenv/bin/pip install -q kokoro-onnx soundfile pillow numpy moderngl
# Kokoro-82M voice model (Apache-2.0), official release files on GitHub (HuggingFace may be blocked)
mkdir -p ~/.cache/kokoro
cd ~/.cache/kokoro
[ -s kokoro-v1.0.onnx ] || curl -sSL -o kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
[ -s voices-v1.0.bin ] || curl -sSL -o voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
# smoke test: the GL context must open
/tmp/ttsvenv/bin/python - <<'PY'
import moderngl
ctx = moderngl.create_standalone_context(backend="egl")
print("GL ok:", ctx.info["GL_RENDERER"])
PY
echo "ready"
