#!/bin/bash
# Continuous music map production: pop songs from the queue, fetch, render, push each reel.
# Run via pipeline/supervise.sh (keeps the session awake; workers stop taking new songs at DEADLINE).
# Queue line format (pipeline/queue.txt):
#   Artist|Title|Genre|Country|Year|Label|Album hint (optional)|Blurb (optional)
TOOL=$(cd "$(dirname "$0")/.." && pwd)
REPO=$(cd "$TOOL/../.." && pwd)
Q=$TOOL/pipeline/queue.txt
LOG=$TOOL/pipeline/worker.log
LOCK=$TOOL/pipeline/.lock
id=${1:-1}
touch "$Q"
log() { echo "$(date -u +%FT%TZ) [w$id] $*" >> "$LOG"; }
log "worker started"
while true; do
  if [ -n "$DEADLINE" ] && [ "$(date +%s)" -ge "$DEADLINE" ]; then log "deadline reached, worker exiting"; exit 0; fi
  line=$( (flock 8; l=$(grep -m1 -v '^\s*\(#\|$\)' "$Q"); if [ -n "$l" ]; then grep -vxF -- "$l" "$Q" > "$Q.tmp"; mv "$Q.tmp" "$Q"; fi; echo "$l") 8>"$LOCK.q")
  if [ -z "$line" ]; then sleep 30; continue; fi
  while [ "$(df -Pk "$TOOL" | awk 'NR==2{print $4}')" -lt 3000000 ]; do log "LOW DISK: waiting"; sleep 300; done
  IFS='|' read -r ARTIST TITLE GENRE COUNTRY YEAR LABEL ALBUM BLURB <<< "$line"
  cd "$TOOL"
  args=(--artist "$ARTIST" --title "$TITLE" --genre "$GENRE" --country "$COUNTRY" --year "$YEAR")
  [ -n "$LABEL" ] && args+=(--label "$LABEL"); [ -n "$ALBUM" ] && args+=(--album "$ALBUM"); [ -n "$BLURB" ] && args+=(--blurb "$BLURB")
  out=$(python3 fetch_track.py "$ARTIST $TITLE" "${args[@]}" </dev/null 2>&1); rc=$?
  slug=$(sed -n 's/^SLUG=//p' <<< "$out" | tail -1)
  if [ $rc -ne 0 ] || [ -z "$slug" ]; then
    log "SKIP $ARTIST - $TITLE: $(grep -E 'NO_MATCH|DUPLICATE|!' <<< "$out" | head -1) (rc=$rc)"
    [ -n "$slug" ] && [ ! -f "$REPO/music-map/videos/$slug.mp4" ] && [ $rc -eq 4 ] && rm -rf "tracks/$slug"
    continue
  fi
  if [ -f "$REPO/music-map/videos/$slug.mp4" ]; then
    git -C "$REPO" checkout -q -- "music-map/tool/tracks/$slug" 2>/dev/null   # undo any re-fetch rewrite
    log "SKIP $slug: already published"; continue; fi
  if ! python3 render.py "tracks/$slug" > "tracks/$slug/render.log" 2>&1; then log "FAIL render $slug"; continue; fi
  (
    flock 9
    cd "$REPO"
    if ! cp "$TOOL/tracks/$slug/video.mp4" "music-map/videos/$slug.mp4" \
       || ! cp "$TOOL/tracks/$slug/caption.txt" "music-map/videos/$slug.caption.txt" \
       || [ ! -s "music-map/videos/$slug.caption.txt" ] \
       || [ "$(stat -c %s "music-map/videos/$slug.mp4")" != "$(stat -c %s "$TOOL/tracks/$slug/video.mp4")" ]; then
      rm -f "music-map/videos/$slug.mp4" "music-map/videos/$slug.caption.txt"
      log "FAIL copy $slug (disk full?)"; exit 1
    fi
    title=$(python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));print(d['title']+' ~ '+d['artist'])" "$TOOL/tracks/$slug/track.json")
    git add "music-map/videos/$slug.mp4" "music-map/videos/$slug.caption.txt" "music-map/tool/tracks/$slug/track.json"
    if ! git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "music-map: add reel $title" \
      -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QH9MzxYpzsg7u1sueEGjGz"; then
      git reset -q -- "music-map/videos/$slug.mp4" "music-map/videos/$slug.caption.txt" "music-map/tool/tracks/$slug/track.json"
      rm -f "music-map/videos/$slug.mp4" "music-map/videos/$slug.caption.txt"
      log "FAIL commit $slug"; exit 1
    fi
    for i in 1 2 3 4 5 6; do
      if git -c user.name=Claude -c user.email=noreply@anthropic.com pull -q --rebase --autostash origin claude/reels-factory && git push -q origin claude/reels-factory; then
        log "PUSHED $slug $(git rev-parse --short HEAD)"; rm -f "$TOOL/tracks/$slug/video.mp4"; exit 0
      fi
      git rebase --abort 2>/dev/null; sleep $((i * 10))
    done
    log "FAIL push $slug (committed locally, will go out with the next push)"
  ) 9>"$LOCK.git"
done
