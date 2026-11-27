#!/bin/zsh
# Every screen the slides use, in every language.
DIR=${0:A:h}
for lang in ${=LANGS:-en cs pl}; do
  $DIR/shot.sh 1-today $lang '"SYNCDAY_DEMO_TAB":"today","SYNCDAY_DEMO_MINUTE":"930"'
  $DIR/shot.sh 2-family $lang '"SYNCDAY_DEMO_TAB":"settings","SYNCDAY_DEMO_GROUP":"family"'
  $DIR/shot.sh 3-free $lang '"SYNCDAY_DEMO_SHEET":"team:family"'
  $DIR/shot.sh 4-coming $lang "\"SYNCDAY_DEMO_SHEET\":\"event:Grandma's birthday\""
  $DIR/shot.sh 5-clash $lang '"SYNCDAY_DEMO_SHEET":"event:Football practice"'
  $DIR/shot.sh 6-goals $lang '"SYNCDAY_DEMO_TAB":"today","SYNCDAY_DEMO_SCROLL":"habits","SYNCDAY_DEMO_MINUTE":"930"'
  $DIR/shot.sh 7-club $lang '"SYNCDAY_DEMO_SHEET":"event:Long run"'
done
