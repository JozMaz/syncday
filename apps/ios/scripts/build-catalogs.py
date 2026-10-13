#!/usr/bin/env python3
"""Writes the app's and the widgets' string catalogs from the keys Xcode
extracted and a file of translations.

Usage: build-catalogs.py <translations.json> <app-synced.xcstrings> <app-own-keys.txt>
       <widgets-synced.xcstrings> <debug-keys.json> <manual-keys.json>

translations.json maps an English key to {"cs": str | plural, "pl": ..., "en"?: plural}.
Keys found only in the Swift packages are marked manual, since Xcode extracts
strings from the app target alone and would otherwise call them stale.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("cs", "pl")


def unit(value):
    return {"stringUnit": {"state": "translated", "value": value}}


def localization(value):
    if isinstance(value, str):
        return unit(value)
    return {"variations": {"plural": {form: unit(text) for form, text in value.items()}}}


def build(synced, translations, debug, manual_keys, own_keys):
    out = {"sourceLanguage": "en", "strings": {}, "version": "1.0"}
    entries = dict(synced["strings"])
    for key, comment in manual_keys.items():
        entries.setdefault(key, {"comment": comment})
    for key in sorted(entries, key=str.lower):
        entry = {k: v for k, v in entries[key].items() if k in ("comment", "localizations")}
        if key in debug:
            entry["shouldTranslate"] = False
        elif key in translations:
            found = translations[key]
            localizations = dict(entry.get("localizations", {}))
            for lang in LANGS:
                localizations[lang] = localization(found[lang])
            if isinstance(found.get("en"), dict):
                localizations["en"] = localization(found["en"])
            entry["localizations"] = localizations
        if key not in own_keys:
            entry["extractionState"] = "manual"
        out["strings"][key] = entry
    return out


def main():
    translations_path, app_synced, own_keys_path, widgets_synced, debug_path, manual_path = sys.argv[1:]
    translations = json.loads(Path(translations_path).read_text())
    debug = set(json.loads(Path(debug_path).read_text()))
    manual = json.loads(Path(manual_path).read_text())
    own = set(Path(own_keys_path).read_text().splitlines())

    app = build(json.loads(Path(app_synced).read_text()), translations, debug, manual, own)
    widgets = build(json.loads(Path(widgets_synced).read_text()), translations, debug, {}, own)
    for path, catalog in ((ROOT / "Syncday/Localizable.xcstrings", app), (ROOT / "SyncdayWidgets/Localizable.xcstrings", widgets)):
        path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
        missing = [k for k, v in catalog["strings"].items() if "localizations" not in v and not v.get("shouldTranslate") is False and any(c.isalpha() for c in k)]
        print(f"{path.relative_to(ROOT)}: {len(catalog['strings'])} keys, {len(missing)} untranslated {missing[:10]}")


main()
