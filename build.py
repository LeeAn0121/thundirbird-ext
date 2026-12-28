"""Packs the extension into dist/recipient-fill.xpi (a standard ZIP archive)."""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "dist" / "recipient-fill.xpi"
INCLUDES = [
    "manifest.json",
    "LICENSE",
    "_locales",
    "icons",
    "shared",
    "background",
    "compose",
    "options",
]


def collect_files() -> list[Path]:
    """Returns every file in INCLUDES, with directories expanded recursively."""
    files = []

    for include in INCLUDES:
        path = ROOT / include

        if path.is_dir():
            files.extend(sorted(item for item in path.rglob("*") if item.is_file()))
        else:
            files.append(path)

    return files


def main() -> None:
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.unlink(missing_ok=True)

    with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as archive:
        for file in collect_files():
            archive.write(file, arcname=file.relative_to(ROOT).as_posix())

    print(f"Built {OUTPUT}")


if __name__ == "__main__":
    main()
