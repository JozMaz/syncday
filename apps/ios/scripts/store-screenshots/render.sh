#!/bin/zsh
# Lays each capture into its slide at 1320 x 2868 and writes out/<lang>/<n>.png.
DIR=${0:A:h}
PORT=${PORT:-5192}
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 -m http.server $PORT --bind 127.0.0.1 --directory $DIR > /dev/null 2>&1 &
server=$!
trap 'kill $server' EXIT
until curl -s -o /dev/null http://127.0.0.1:$PORT/compose.html; do sleep 0.3; done
for lang in ${=LANGS:-en cs pl}; do
  mkdir -p $DIR/out/$lang
  for n in ${=SLIDES:-1 2 3 4 5 6 7}; do
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1320,2868 \
      --virtual-time-budget=6000 --screenshot=$DIR/out/$lang/$n.png \
      "http://127.0.0.1:$PORT/compose.html?slide=$n&lang=$lang" 2> /dev/null
  done
done
