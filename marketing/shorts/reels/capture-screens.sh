#!/bin/zsh
# Films the app on the connected iPhone (a Debug build) for the three reels:
# Today with the pickup that is yours, the family's page, the club's long run
# before and after your answer, and the team's availability scrolled to its
# free times. Writes out/screens/*.png and skips what is already there
# (FORCE=1 takes everything again).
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

shot family-today '"SYNCDAY_DEMO_TAB":"today","SYNCDAY_DEMO_MINUTE":"920"'
shot family-today-now '"SYNCDAY_DEMO_TAB":"today","SYNCDAY_DEMO_MINUTE":"935"'
shot family-group '"SYNCDAY_DEMO_TAB":"settings","SYNCDAY_DEMO_GROUP":"family"'
shot club-before '"SYNCDAY_DEMO_SHEET":"event:Long run","SYNCDAY_DEMO_EMPTY":"answers"'
shot club-after '"SYNCDAY_DEMO_SHEET":"event:Long run"'
shot team-free '"SYNCDAY_DEMO_SHEET":"team:team"'
echo done
