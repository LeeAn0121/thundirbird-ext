"""Packs the extension into dist/recipient-fill.xpi (a standard ZIP archive)."""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "dist" / "recipient-fill.xpi"
SOURCES = [
    "manifest.json",
    "shared/template-settings.js",
    "background/contacts.js",
    "background/main.js",
    "compose/fill-recipient.js",
    "options/options.html",
    "options/options.css",
    "options/options.js",
]


def main() -> None:
    OUTPUT.parent.mkdir(exist_ok=True)

    with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as archive:
        for source in SOURCES:
            archive.write(ROOT / source, arcname=source)

    print(f"Built {OUTPUT}")


if __name__ == "__main__":
    main()
