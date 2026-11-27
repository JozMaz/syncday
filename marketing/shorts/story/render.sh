#!/bin/zsh
# The whole story short: voice (cached, FORCE=1 for a new take), timing, frames, video.
# Writes out/story.mp4. Needs Google Chrome, the screens in apps/ios/scripts/store-screenshots/captures,
# and the app filmed by capture-screens.sh in out/screens.
set -e
DIR=${0:A:h}
cd $DIR
PORT=5194
node voice.mjs
node timing.mjs
ls out/screens | python3 -c 'import json, sys; print(json.dumps(sys.stdin.read().split()))' > out/screens.json
python3 ../serve.py $PORT $DIR/../../.. &
server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:$PORT/marketing/shorts/story/story.html; do sleep 0.3; done
PAGE=http://127.0.0.1:$PORT/marketing/shorts/story/story.html node ../capture.mjs
swift encode.swift out/story.mp4
