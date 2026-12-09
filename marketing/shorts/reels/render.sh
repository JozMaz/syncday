#!/bin/zsh
# One reel from its voice: pauses tightened, timing, frames, then the video with
# music and sounds: ./render.sh family (or club, team) writes <reel>/out/<reel>.mp4.
# AT=1.0,4.5 renders only those moments, to <reel>/out/preview. A reel's
# pace.sh can set MAX_GAP (longest pause), RATE (speech sped up) and TAIL (how
# long the end card holds after the last word, 1.7 s).
set -e
DIR=${0:A:h}
REEL=$1
PORT=5195
cd $DIR/$REEL
[[ -f pace.sh ]] && source pace.sh
if [[ ! -f out/speech.json ]]; then
  python3 ../tighten.py
  [[ -n $RATE ]] && swift ../speed.swift $RATE
fi
ALIGNMENT=out/speech.json TAIL=${TAIL:-1.7} node ../../story/timing.mjs > /dev/null
[[ -d ../out/sfx ]] || (cd .. && python3 sfx.py)
python3 ../../serve.py $PORT $DIR/../../.. &
server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:$PORT/marketing/shorts/reels/reel.html; do sleep 0.3; done
PAGE="http://127.0.0.1:$PORT/marketing/shorts/reels/reel.html?$REEL" CUES=out/cues.json node ../../capture.mjs
[[ -n $AT ]] && exit 0
swift ../encode.swift $REEL
