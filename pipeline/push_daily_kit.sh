#!/usr/bin/env bash
# Push one finished kit daily video to the test-renders branch: the 720p iPhone copy, the full-quality 1080x1920 upload copy and the post text.
# Usage: ./push_daily_kit.sh <dir with ...720x1280.mp4, ..._1080.mp4 and post.txt> <NNN>
#   e.g. ./push_daily_kit.sh ../kit/out/microwave 005
# Never posts anywhere: it only commits files to the repo branch (never main).
set -euo pipefail
D="$1"; N="$2"
REPO_URL="${REPO_URL:-https://github.com/tejasjorapur-sudo/waitwhy-engine}"
BRANCH="${BRANCH:-test-renders}"
[ "$BRANCH" != "main" ] || { echo "refusing to push to main"; exit 1; }
SLUG="$(grep -m1 '^Search phrase:' "$D/post.txt" | sed 's/^Search phrase: *//' | tr 'A-Z ' 'a-z-' | tr -cd 'a-z0-9-')"
SMALL="$(ls "$D"/*720x1280.mp4 | head -1)"; BIG="$(ls "$D"/*_1080.mp4 | head -1)"
S1=$(stat -c %s "$SMALL"); [ "$S1" -lt 7000000 ] || { echo "720p copy is $S1 bytes (must be < 7,000,000)"; exit 1; }
S2=$(stat -c %s "$BIG"); [ "$S2" -lt 100000000 ] || { echo "1080 copy is $S2 bytes (must be < 100 MB)"; exit 1; }
WORK="${WORK:-/tmp/waitwhy-push}"
if [ ! -d "$WORK/.git" ]; then git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$WORK"; fi
git -C "$WORK" fetch --depth 1 origin "$BRANCH"
git -C "$WORK" checkout -q -B "$BRANCH" FETCH_HEAD
mkdir -p "$WORK/media/daily"
cp "$SMALL" "$WORK/media/daily/$N-$SLUG.mp4"; cp "$BIG" "$WORK/media/daily/$N-${SLUG}_1080.mp4"; cp "$D/post.txt" "$WORK/media/daily/$N-$SLUG.txt"
git -C "$WORK" add -f "media/daily/$N-$SLUG.mp4" "media/daily/$N-${SLUG}_1080.mp4" "media/daily/$N-$SLUG.txt"
git -C "$WORK" commit -q -m "Add daily video $N: $SLUG (kit build)" ${COMMIT_TRAILERS:+-m "$COMMIT_TRAILERS"}
for i in 1 2 3 4; do git -C "$WORK" -c push.negotiate=true push origin "$BRANCH" && break; sleep $((2 ** i)); git -C "$WORK" fetch --depth 1 origin "$BRANCH"; git -C "$WORK" rebase -q FETCH_HEAD; done
SHA=$(git -C "$WORK" rev-parse HEAD); OWNER_REPO="${REPO_URL#https://github.com/}"
echo "commit $SHA"
for f in "$N-$SLUG.mp4" "$N-${SLUG}_1080.mp4" "$N-$SLUG.txt"; do echo "https://raw.githubusercontent.com/$OWNER_REPO/$SHA/media/daily/$f"; done
