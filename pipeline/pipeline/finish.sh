#!/usr/bin/env bash
# Mux the silent render with the mix, then make a small 720x1280 upload copy.
# Usage: pipeline/finish.sh <project-name>
set -euo pipefail
cd "$(dirname "$0")/.."
name="$1"
OUT="out/$name"
MIX="remotion/public/projects/$name/mix.wav"
[ -f "$OUT/video_silent.mp4" ] || { echo "missing $OUT/video_silent.mp4"; exit 1; }

# Full quality 1080x1920: copy video, loudness-normalise audio to -14 LUFS (Shorts level), AAC stereo.
ffmpeg -v error -y -i "$OUT/video_silent.mp4" -i "$MIX" \
  -map 0:v:0 -map 1:a:0 -vf "scale=in_range=full:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf 17 -profile:v high -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 192k -ac 2 \
  -shortest -movflags +faststart "$OUT/${name}_1080x1920.mp4"

# Small copy: 720x1280, H.264 yuv420p, AAC stereo, faststart, under 7 MB (7,000,000 bytes).
# Two-pass at a bitrate computed from the duration so it always fits the budget.
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/${name}_1080x1920.mp4")
abr=96
vbr=$(python3 -c "print(int((6.2*8*1000*1000/ $dur)/1000 - $abr))")
echo "[finish] duration ${dur}s -> video ${vbr}k + audio ${abr}k"
P="$OUT/x264pass"
ffmpeg -v error -y -i "$OUT/${name}_1080x1920.mp4" -vf "scale=720:1280:flags=lanczos" -c:v libx264 -preset slow \
  -b:v ${vbr}k -pass 1 -passlogfile "$P" -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -v error -y -i "$OUT/${name}_1080x1920.mp4" -vf "scale=720:1280:flags=lanczos" -c:v libx264 -preset slow \
  -b:v ${vbr}k -maxrate $((vbr*2))k -bufsize $((vbr*2))k -pass 2 -passlogfile "$P" -pix_fmt yuv420p -profile:v high -level 4.0 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a ${abr}k -ac 2 -ar 48000 -movflags +faststart "$OUT/${name}_720x1280.mp4"
rm -f "$P"*
ls -la "$OUT"/*.mp4
