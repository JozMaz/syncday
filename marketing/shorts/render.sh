#!/bin/zsh
# Voice, frames and video in one go: VOICE="Ava (Premium)" RATE=190 ./render.sh
# Writes out/short.mp4. KEEP_VOICE=1 reuses out/voice (e.g. a recording dropped in there).
set -e
DIR=${0:A:h}
cd $DIR
PORT=5193
node voice.mjs
python3 -m http.server $PORT --bind 127.0.0.1 --directory $DIR/../.. > /dev/null 2>&1 &
server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:$PORT/marketing/shorts/short.html; do sleep 0.3; done
node capture.mjs
swift encode.swift out/short.mp4
