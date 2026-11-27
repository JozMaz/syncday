#!/bin/zsh
# Films the app on the connected iPhone (a Debug build): Today and Settings
# scrolled point by point, finer where a scroll speeds up or settles, Focus as
# the Now card opens it, and Settings in each accent and theme the story taps.
# Writes out/screens/*.png and skips what is already there (FORCE=1 takes
# everything again).
DIR=${0:A:h}
DEV=${DEVICE:-00008110-00161CA1346A801E}
OUT=$DIR/out/screens
mkdir -p $OUT

shot() {
  local name=$1 extra=$2
  [[ -f $OUT/$name.png && -z $FORCE ]] && return
  local env="{\"SYNCDAY_DEMO\":\"1\",\"SYNCDAY_FORCE_PRO\":\"1\",\"SYNCDAY_DEMO_SCHEME\":\"light\",\"SYNCDAY_DEMO_STATUSBAR\":\"hidden\",$extra}"
  xcrun devicectl device process launch --device $DEV --terminate-existing -e "$env" com.josh.Syncday \
    -- -AppleLanguages "(en)" -AppleLocale en_GB -UIPreferredContentSizeCategoryName UICTContentSizeCategoryL \
    > /dev/null 2>&1 || { echo "launch failed: $name"; return 1 }
  sleep ${WAIT:-4}
  xcrun devicectl device capture screenshot --device $DEV --destination $OUT/$name.png > /dev/null 2>&1 \
    && echo "ok $name" || echo "capture failed: $name"
}

today() { shot today-$(printf %04d $1) "\"SYNCDAY_DEMO_TAB\":\"today\",\"SYNCDAY_DEMO_MINUTE\":\"930\",\"SYNCDAY_DEMO_OFFSET\":\"$1\""; }
settings() { shot settings-$(printf %04d $1)${2:+-$2} "\"SYNCDAY_DEMO_TAB\":\"settings\",\"SYNCDAY_DEMO_OFFSET\":\"$1\"${3:+,$3}"; }

for o in $(seq 0 10 400) $(seq 350 2 390) $(seq 405 15 1395) $(seq 1400 10 1680) $(seq 1630 2 1680); do today $o; done
shot focus-now '"SYNCDAY_DEMO_TAB":"today","SYNCDAY_DEMO_MINUTE":"930","SYNCDAY_DEMO_SHEET":"focus:now"'
for o in $(seq 0 10 60) $(seq 75 15 1110) $(seq 1120 10 1230) $(seq 1190 2 1230); do settings $o; done
for accent in purple pink orange green; do settings 1230 $accent "\"SYNCDAY_DEMO_ACCENT\":\"$accent\""; done
for pair in midnight:indigo paper:orange forest:green; do
  settings 1230 ${pair%%:*} "\"SYNCDAY_DEMO_THEME\":\"${pair%%:*}\",\"SYNCDAY_DEMO_ACCENT\":\"${pair##*:}\""
done
echo done
