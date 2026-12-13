#!/usr/bin/env bash
# Push one finished daily video (720p iPhone copy + post text) to the test-renders branch.
# Usage: ./push_daily.sh <project> <NNN>     e.g.  ./push_daily.sh slinky 002
# Needs: out/<project>/<project>_720x1280.mp4 and out/<project>/post.txt (made by make_video.sh + you).
# Never posts anywhere: it only commits files to the repo branch.
set -euo pipefail
cd "$(dirname "$0")"
P="$1"; N="$2"
REPO_URL="${REPO_URL:-https://github.com/tejasjorapur-sudo/waitwhy-engine}"
BRANCH="${BRANCH:-test-renders}"
SLUG="$(grep -m1 '^Search phrase:' "out/$P/post.txt" | sed 's/^Search phrase: *//' | tr 'A-Z ' 'a-z-' | tr -cd 'a-z0-9-')"
[ -n "$SLUG" ] || SLUG="$P"
MP4="out/$P/${P}_720x1280.mp4"
SIZE=$(stat -c %s "$MP4"); [ "$SIZE" -lt 7000000 ] || { echo "720p copy is $SIZE bytes (must be < 7,000,000)"; exit 1; }
WORK="${WORK:-/tmp/waitwhy-push}"
if [ ! -d "$WORK/.git" ]; then git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$WORK"; fi
git -C "$WORK" fetch --depth 1 origin "$BRANCH"
git -C "$WORK" checkout -q -B "$BRANCH" FETCH_HEAD
mkdir -p "$WORK/media/daily"
cp "$MP4" "$WORK/media/daily/$N-$SLUG.mp4"
cp "out/$P/post.txt" "$WORK/media/daily/$N-$SLUG.txt"
git -C "$WORK" add -f "media/daily/$N-$SLUG.mp4" "media/daily/$N-$SLUG.txt"
git -C "$WORK" commit -q -m "Add daily video $N: $SLUG"
git -C "$WORK" -c push.negotiate=true push origin "$BRANCH"
SHA=$(git -C "$WORK" rev-parse HEAD)
OWNER_REPO="${REPO_URL#https://github.com/}"
echo "commit $SHA"
echo "https://raw.githubusercontent.com/$OWNER_REPO/$SHA/media/daily/$N-$SLUG.mp4"
echo "https://raw.githubusercontent.com/$OWNER_REPO/$BRANCH/media/daily/$N-$SLUG.mp4"
