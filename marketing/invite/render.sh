#!/bin/zsh
# Renders card.html to the link preview image the invite page points at.
set -euo pipefail
cd "${0:A:h}"
png="${TMPDIR:-/tmp}/syncday-invite.png"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1200,630 --screenshot="$png" "file://$PWD/card.html" 2>/dev/null
sips -s format jpeg -s formatOptions 88 "$png" --out ../../apps/web/public/img/invite.jpg >/dev/null
