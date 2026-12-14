"""Generate KeepAlive app icons (favicon PNGs, Apple touch icon, PWA icons).

Pure standard library — no Pillow needed. Run:  python scripts/make-icons.py
Design: primary-green rounded tile + dark pulse line (matches the in-app logo).
"""
import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "..", "public")

GREEN = (22, 163, 74)   # --color-primary
INK = (15, 23, 42)      # --color-background

# Pulse polyline in 0..1 space (activity-icon style).
PTS = [(0.12, 0.50), (0.32, 0.50), (0.40, 0.30),
       (0.55, 0.70), (0.63, 0.50), (0.88, 0.50)]


def dist_to_seg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def render(size, square):
    segs = [((ax * size, ay * size), (bx * size, by * size))
            for (ax, ay), (bx, by) in zip(PTS, PTS[1:])]
    thick = size * 0.085
    r = size * 0.24
    buf = bytearray(size * size * 4)
    for y in range(size):
        cy = y + 0.5
        for x in range(size):
            cx = x + 0.5
            if not square:
                nx = min(max(cx, r), size - r)
                ny = min(max(cy, r), size - r)
                if (cx - nx) ** 2 + (cy - ny) ** 2 > r * r:
                    continue  # transparent corner
            d = min(dist_to_seg(cx, cy, ax, ay, bx, by) for (ax, ay), (bx, by) in segs)
            c = INK if d <= thick / 2 else GREEN
            o = (y * size + x) * 4
            buf[o:o + 4] = bytes((c[0], c[1], c[2], 255))
    return bytes(buf)


def chunk(tag, data):
    c = tag + data
    return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)


def write_png(name, size, square):
    px = render(size, square)
    rows = b"".join(b"\x00" + px[y * size * 4:(y + 1) * size * 4] for y in range(size))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    blob = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))
    path = os.path.join(PUBLIC, name)
    with open(path, "wb") as f:
        f.write(blob)
    print(f"wrote {path} ({len(blob) // 1024} KB)")


if __name__ == "__main__":
    os.makedirs(PUBLIC, exist_ok=True)
    write_png("favicon-16x16.png", 16, square=False)
    write_png("favicon-32x32.png", 32, square=False)
    write_png("apple-touch-icon.png", 180, square=True)   # iOS masks corners itself
    write_png("icon-192.png", 192, square=True)           # PWA / Android
    write_png("icon-512.png", 512, square=True)
