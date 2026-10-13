#!/bin/zsh
# Pulls new and changed strings from the app, its widgets and the Swift packages
# into the two string catalogs, keeping every translation, and lists what still
# needs Czech or Polish. Xcode only extracts the app target's own sources, so
# run this after changing text in SyncdayCore, SyncdayData or SyncdayUI.
set -euo pipefail
cd "${0:A:h}/.."
derived="${TMPDIR:-/tmp}/syncday-strings"
xcodebuild build -project Syncday.xcodeproj -scheme Syncday -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$derived" SWIFT_EMIT_LOC_STRINGS=YES -quiet
data() { find "$derived" -name '*.stringsdata' -path "*/$1.build/*" | sed 's/^/--stringsdata\n/' }
xcrun xcstringstool sync Syncday/Localizable.xcstrings --skip-marking-strings-stale \
  ${(f)"$(data Syncday; data SyncdayCore; data SyncdayData; data SyncdayUI)"}
xcrun xcstringstool sync SyncdayWidgets/Localizable.xcstrings --skip-marking-strings-stale \
  ${(f)"$(data SyncdayWidgets; data SyncdayCore; data SyncdayUI)"}
python3 - <<'PY'
import json
for path in ("Syncday/Localizable.xcstrings", "SyncdayWidgets/Localizable.xcstrings"):
    strings = json.load(open(path))["strings"]
    todo = [k for k, v in strings.items() if v.get("shouldTranslate") is not False and any(c.isalpha() for c in k)
            and not {"cs", "pl"} <= set(v.get("localizations", {}))]
    print(f"{path}: {len(todo)} to translate", *todo[:20], sep="\n  ")
PY
