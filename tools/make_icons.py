"""Draws the extension icon (envelope with a person badge) as PNG files.

Uses only the standard library. Shapes are defined in unit coordinates
(0..1) and rendered with 4x4 supersampling for anti-aliasing.

Usage: python tools/make_icons.py
"""

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SIZES = [16, 32, 48, 96, 128]
SUPERSAMPLE = 4

BLUE = (47, 111, 222, 255)
WHITE = (255, 255, 255, 255)
ORANGE = (245, 158, 11, 255)


def in_rounded_rect(x, y, left, top, right, bottom, radius):
    """Returns True if the point is inside the rounded rectangle."""
    if not (left <= x <= right and top <= y <= bottom):
        return False

    nearest_x = min(max(x, left + radius), right - radius)
    nearest_y = min(max(y, top + radius), bottom - radius)

    return math.hypot(x - nearest_x, y - nearest_y) <= radius


def in_circle(x, y, center_x, center_y, radius):
    """Returns True if the point is inside the circle."""
    return math.hypot(x - center_x, y - center_y) <= radius


def near_segment(x, y, start, end, half_width):
    """Returns True if the point is within half_width of the line segment."""
    (x1, y1), (x2, y2) = start, end
    dx, dy = x2 - x1, y2 - y1
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))

    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)) <= half_width


def color_at(x, y):
    """Returns the RGBA color at a unit-space point. Later shapes paint over earlier ones."""
    color = (0, 0, 0, 0)

    if in_rounded_rect(x, y, 0.04, 0.04, 0.96, 0.96, 0.2):
        color = BLUE

    if in_rounded_rect(x, y, 0.16, 0.26, 0.76, 0.68, 0.04):
        color = WHITE

    flap_left, flap_tip, flap_right = (0.16, 0.28), (0.46, 0.5), (0.76, 0.28)

    if near_segment(x, y, flap_left, flap_tip, 0.03) or near_segment(x, y, flap_tip, flap_right, 0.03):
        color = BLUE

    if in_circle(x, y, 0.72, 0.70, 0.24):
        color = BLUE

    if in_circle(x, y, 0.72, 0.70, 0.20):
        color = ORANGE

        is_head = in_circle(x, y, 0.72, 0.63, 0.06)
        is_body = y >= 0.71 and in_circle(x, y, 0.72, 0.81, 0.11)

        if is_head or is_body:
            color = WHITE

    return color


def render(size):
    """Renders the icon at the given pixel size. Returns raw RGBA rows."""
    rows = []

    for pixel_y in range(size):
        row = bytearray()

        for pixel_x in range(size):
            totals = [0, 0, 0, 0]

            for sub_y in range(SUPERSAMPLE):
                for sub_x in range(SUPERSAMPLE):
                    x = (pixel_x + (sub_x + 0.5) / SUPERSAMPLE) / size
                    y = (pixel_y + (sub_y + 0.5) / SUPERSAMPLE) / size
                    red, green, blue, alpha = color_at(x, y)
                    totals[0] += red * alpha
                    totals[1] += green * alpha
                    totals[2] += blue * alpha
                    totals[3] += alpha

            alpha_sum = totals[3]

            if alpha_sum == 0:
                row += bytes(4)
                continue

            row += bytes([
                round(totals[0] / alpha_sum),
                round(totals[1] / alpha_sum),
                round(totals[2] / alpha_sum),
                round(alpha_sum / SUPERSAMPLE ** 2),
            ])

        rows.append(bytes(row))

    return rows


def write_png(path, size, rows):
    """Writes RGBA rows as a PNG file."""

    def chunk(kind, data):
        body = kind + data

        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    raw = b"".join(b"\x00" + row for row in rows)

    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main():
    icon_dir = ROOT / "icons"
    icon_dir.mkdir(exist_ok=True)

    for size in SIZES:
        path = icon_dir / f"icon-{size}.png"
        write_png(path, size, render(size))
        print(f"Wrote {path}")


if __name__ == "__main__":
    main()
