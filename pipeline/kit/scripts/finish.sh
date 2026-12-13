#!/usr/bin/env bash
# Finish a kit render: mux the silent video with the mix, then make the two upload copies.
# Usage: scripts/finish.sh <silent.mp4> <mix_en.wav> <outdir> <name>
#   writes <outdir>/<name>_master.mp4 (video copied, AAC 192k), <name>_1080.mp4 (1080x1920 ~8 Mbps, < 100 MB) and <name>_720x1280.mp4 (< 7 MB)
set -euo pipefail
V="$1"; A="$2"; O="$3"; N="$4"; mkdir -p "$O"
ffmpeg -v error -y -i "$V" -i "$A" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$O/${N}_master.mp4"
ffmpeg -v error -y -i "$O/${N}_master.mp4" -c:v libx264 -preset medium -b:v 8M -maxrate 10M -bufsize 16M -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 192k "$O/${N}_1080.mp4"
ffmpeg -v error -y -i "$O/${N}_master.mp4" -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -b:v 640k -maxrate 900k -bufsize 1800k -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k "$O/${N}_720x1280.mp4"
ls -la "$O"/${N}_*.mp4
