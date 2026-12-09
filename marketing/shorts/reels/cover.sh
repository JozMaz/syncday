#!/bin/zsh
# A reel's cover as a picture: ./cover.sh later writes later/out/later-cover.png
# from later-cover.js, 1080 x 1920 like the reel.
set -e
DIR=${0:A:h}
REEL=$1
PORT=5198
python3 $DIR/../serve.py $PORT $DIR/../../.. &
server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:$PORT/marketing/shorts/reels/cover.html; do sleep 0.3; done
profile=$(mktemp -d)
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1080,1920 --user-data-dir=$profile --virtual-time-budget=4000 \
  --screenshot=$DIR/$REEL/out/$REEL-cover.png "http://127.0.0.1:$PORT/marketing/shorts/reels/cover.html?$REEL" 2> /dev/null
rm -rf $profile
echo "wrote $REEL/out/$REEL-cover.png"
