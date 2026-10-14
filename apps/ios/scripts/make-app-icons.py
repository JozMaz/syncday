#!/usr/bin/env python3
"""Writes the alternate app icons: every background colour with every colour
for the blocks inside the D, as Icon Composer files next to AppIcon.icon.
The app's colour lists (AppIconChoice.swift) must match the keys here.

Usage: make-app-icons.py   (prints the names for ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES)
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "Syncday"
SOURCE = ROOT / "AppIcon.icon"
OUT = ROOT / "AlternateIcons"

BACKGROUNDS = {
    "blue": "#4A86E4",
    "indigo": "#5B5BD6",
    "pink": "#E2558F",
    "orange": "#EF8A3A",
    "green": "#2FA36B",
    "graphite": "#2C2C30",
}
BLOCKS = {"match": None, "coral": "#FF6B5E", "amber": "#F5B82E", "mint": "#3CC98A"}


def srgb(hex_colour):
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return f"extended-srgb:{r:.5f},{g:.5f},{b:.5f},1.00000"


def name(background, blocks):
    return f"AppIcon-{background}-{blocks}"


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir()
    spec = json.loads((SOURCE / "icon.json").read_text())
    names = []
    for background, bg_hex in BACKGROUNDS.items():
        for blocks, block_hex in BLOCKS.items():
            if (background, blocks) == ("blue", "match") or BACKGROUNDS[background] == block_hex:
                continue
            icon = OUT / f"{name(background, blocks)}.icon"
            (icon / "Assets").mkdir(parents=True)
            fill = block_hex or bg_hex
            (icon / "Assets/layer1-background.svg").write_text(
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><rect width="1024" height="1024" fill="{bg_hex}"/></svg>'
            )
            shutil.copy(SOURCE / "Assets/layer2-D.svg", icon / "Assets/layer2-D.svg")
            (icon / "Assets/layer3-blocks.svg").write_text(
                (SOURCE / "Assets/layer3-blocks.svg").read_text().replace("#4A86E4", fill)
            )
            spec["fill"] = {"automatic-gradient": srgb(bg_hex)}
            (icon / "icon.json").write_text(json.dumps(spec, indent=2) + "\n")
            names.append(name(background, blocks))
    print(" ".join(names))


main()
