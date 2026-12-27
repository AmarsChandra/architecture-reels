#!/bin/bash
# Run N workers until a deadline (default 105 min), let each finish its current reel, then exit.
# Start it as a tracked background task so the session stays awake; restart it when it exits.
cd "$(dirname "$0")/.."
N=${1:-3}; MINUTES=${2:-105}
export DEADLINE=$(( $(date +%s) + MINUTES * 60 ))
pkill -f "pipeline/worker.sh" 2>/dev/null
for i in $(seq 1 "$N"); do pipeline/worker.sh "$i" & done
wait
echo "supervisor done: $(grep -c PUSHED pipeline/worker.log) pushed in total, queue $(grep -cv '^\s*$' pipeline/queue.txt)"
