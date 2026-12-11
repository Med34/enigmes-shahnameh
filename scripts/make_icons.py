"""App icons: a round, gold-rimmed medallion on a parchment background.

Usage: python3 -I scripts/make_icons.py   (from the repository root)
Source: the face of Afrasiyab (Shahnama of Shah Tahmasp, public domain).
Writes public/icons/icon-192.png, icon-512.png and apple-touch-icon.png (180 px).
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs/superpowers/mockups/faces/Afrasiyab.jpg"
OUT = ROOT / "public/icons"

PARCHMENT = (0xF3, 0xE6, 0xC8)
GOLD = (0xD4, 0xA4, 0x3A)
WALL = (0x5B, 0x3B, 0x1A)
SS = 4  # supersampling for smooth edges


def medallion(size: int) -> Image.Image:
    big = size * SS
    img = Image.new("RGB", (big, big), PARCHMENT)
    draw = ImageDraw.Draw(img)
    margin = round(big * 0.07)        # iOS rounds the icon's corners
    ring = round(big * 0.045)         # width of the gold ring
    outer = (margin, margin, big - margin, big - margin)
    draw.ellipse(outer, fill=WALL)
    draw.ellipse((outer[0] + SS, outer[1] + SS, outer[2] - SS, outer[3] - SS), fill=GOLD)
    inner = margin + ring
    face_box = (inner, inner, big - inner, big - inner)
    d = face_box[2] - face_box[0]
    face = Image.open(SOURCE).convert("RGB").resize((d, d), Image.LANCZOS)
    mask = Image.new("L", (d, d), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, d - 1, d - 1), fill=255)
    img.paste(face, face_box[:2], mask)
    draw.ellipse(face_box, outline=WALL, width=SS)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)):
        medallion(size).save(OUT / name, optimize=True)
        print(f"{OUT / name} ({size} px)")


if __name__ == "__main__":
    main()
