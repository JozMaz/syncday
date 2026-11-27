#!/bin/zsh
# Opens one screen of the demo on the connected iPhone and saves a screenshot of it.
# Usage: shot.sh <name> <en|cs|pl> '<extra demo variables as JSON members>'
DIR=${0:A:h}
DEV=${DEVICE:-00008110-00161CA1346A801E}
name=$1; lang=$2; extra=$3
case $lang in en) locale=en_GB;; cs) locale=cs_CZ;; pl) locale=pl_PL;; esac
env="{\"SYNCDAY_DEMO\":\"1\",\"SYNCDAY_FORCE_PRO\":\"1\",\"SYNCDAY_DEMO_SCHEME\":\"light\"${extra:+,$extra}}"
xcrun devicectl device process launch --device $DEV --terminate-existing -e "$env" com.josh.Syncday \
  -- -AppleLanguages "($lang)" -AppleLocale $locale -UIPreferredContentSizeCategoryName UICTContentSizeCategoryL \
  > /dev/null 2>&1 || { echo "launch failed: $lang-$name"; exit 1; }
sleep ${WAIT:-6}
xcrun devicectl device capture screenshot --device $DEV --destination $DIR/captures/$lang-$name.png > /dev/null 2>&1 \
  && echo "ok $lang-$name" || echo "capture failed: $lang-$name"
