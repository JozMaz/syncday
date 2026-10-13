#!/usr/bin/env python3
"""Adds translations to the app's catalog: add-translations.py <file.json>, where the
file maps an English key to {"cs": ..., "pl": ...} (strings or plural objects)."""
import json
import sys
from pathlib import Path

catalog_path = Path(__file__).resolve().parent.parent / "Syncday/Localizable.xcstrings"
catalog = json.loads(catalog_path.read_text())


def localization(value):
    unit = lambda text: {"stringUnit": {"state": "translated", "value": text}}
    if isinstance(value, str):
        return unit(value)
    return {"variations": {"plural": {form: unit(text) for form, text in value.items()}}}


for key, langs in json.loads(Path(sys.argv[1]).read_text()).items():
    entry = catalog["strings"].setdefault(key, {})
    entry.setdefault("localizations", {}).update({lang: localization(value) for lang, value in langs.items()})
catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
