#!/usr/bin/env python3
"""Finds where each catalog key is used in the Swift sources, so a translator
sees what a string does rather than translating it blind.

Usage: string-context.py <catalog.xcstrings> <out.json> <source dir>...
"""
import json
import re
import sys
from pathlib import Path

SPECIFIER = re.compile(r"%(?:\d+\$)?(?:lld|ld|d|@|lf|f|%)")


def pattern_for(key: str) -> re.Pattern:
    """A key as it appears in source: each format specifier is an interpolation."""
    parts = SPECIFIER.split(key.replace("%%", "\x00"))
    escaped = [re.escape(p.replace("\x00", "%").replace('"', '\\"').replace("\n", "\\n")) for p in parts]
    return re.compile(r"\\\(.+?\)".join(escaped))


def main() -> None:
    catalog, out, *roots = sys.argv[1:]
    strings = json.loads(Path(catalog).read_text())["strings"]
    sources = []
    for root in roots:
        for path in Path(root).rglob("*.swift"):
            if any(part in ("Tests", "Debug", "Sample", ".build") for part in path.parts):
                continue
            sources.append((path, path.read_text().splitlines()))

    result = {}
    for key, entry in strings.items():
        if not key.strip() or not re.search(r"[A-Za-z]", key):
            continue
        pattern = pattern_for(key)
        uses = []
        for path, lines in sources:
            for number, line in enumerate(lines):
                if pattern.search(line):
                    start, end = max(0, number - 4), min(len(lines), number + 3)
                    uses.append({"file": str(path).split("apps/ios/")[-1], "line": number + 1, "code": "\n".join(lines[start:end])})
                    if len(uses) >= 3:
                        break
            if len(uses) >= 3:
                break
        result[key] = {"comment": entry.get("comment"), "uses": uses}
    Path(out).write_text(json.dumps(result, ensure_ascii=False, indent=1))
    missing = [k for k, v in result.items() if not v["uses"]]
    print(f"{len(result)} keys, {len(missing)} without a source match")


main()
