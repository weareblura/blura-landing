#!/usr/bin/env python3
"""Render the favicon, monogram and Open Graph image from the self-hosted fonts.

Not part of the Netlify build. Re-run from the repo root if the wordmark changes:

    python3 scripts/render_assets.py
"""

from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = ROOT / "site" / "fonts"
OUT = ROOT / "site"

PAPER = "#F2EFE6"
INK = "#141210"
MUTED = "#5A544C"
WAX = "#7C2D29"


def instance(src: Path, axes: dict, dest: Path) -> None:
    font = TTFont(src)
    inst = instantiateVariableFont(font, axes, inplace=False, static=True)
    inst.flavor = None
    inst.save(dest)


def load_fonts(tmp: Path) -> dict:
    tmp.mkdir(parents=True, exist_ok=True)
    paths = {
        "display": tmp / "bodoni-display.ttf",
        "mark": tmp / "bodoni-mark.ttf",
        "plex": tmp / "plex-medium.ttf",
        "plex-regular": tmp / "plex-regular.ttf",
    }
    instance(FONT_DIR / "bodoni-moda.woff2", {"opsz": 72}, paths["display"])
    instance(FONT_DIR / "bodoni-moda.woff2", {"opsz": 18}, paths["mark"])
    instance(FONT_DIR / "ibm-plex-sans.woff2", {"wght": 500}, paths["plex"])
    instance(FONT_DIR / "ibm-plex-sans.woff2", {"wght": 400}, paths["plex-regular"])
    return {name: ImageFont.truetype(path) for name, path in paths.items()}


def text_paths(font_path: Path, text: str, size: int, pad: float) -> str:
    font = TTFont(font_path)
    glyphset = font.getGlyphSet()
    cmap = font.getBestCmap()
    tracking = font["head"].unitsPerEm * 0.02

    xmin = ymin = 10**9
    xmax = ymax = -10**9
    cursor = 0.0
    positions = []
    for index, char in enumerate(text):
        glyph = glyphset[cmap[ord(char)]]
        bounds = BoundsPen(glyphset)
        glyph.draw(bounds)
        positions.append(cursor)
        if bounds.bounds:
            x0, y0, x1, y1 = bounds.bounds
            xmin = min(xmin, cursor + x0)
            xmax = max(xmax, cursor + x1)
            ymin = min(ymin, y0)
            ymax = max(ymax, y1)
        cursor += glyph.width
        if index < len(text) - 1:
            cursor += tracking

    width = xmax - xmin
    height = ymax - ymin
    avail = size - 2 * pad
    scale = avail / max(width, height)
    left = (size - width * scale) / 2
    top = (size - height * scale) / 2
    dx = left - scale * xmin
    dy = top + scale * ymax

    commands = []
    for cursor, char in zip(positions, text):
        pen = SVGPathPen(glyphset)
        transform = Transform(scale, 0, 0, -scale, dx + cursor * scale, dy)
        glyphset[cmap[ord(char)]].draw(TransformPen(pen, transform))
        path = pen.getCommands()
        if path:
            commands.append(path)
    return " ".join(commands)


def write_monogram(font_path: Path) -> None:
    path = text_paths(font_path, "BL", 64, 12)
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="{INK}"/>
  <path fill="{PAPER}" fill-rule="nonzero" d="{path}"/>
</svg>
"""
    (OUT / "monogram.svg").write_text(svg)


def render_png_mark(font: ImageFont.FreeTypeFont, size: int, dest: Path, scale: int = 1) -> None:
    canvas = size * scale
    image = Image.new("RGB", (canvas, canvas), INK)
    draw = ImageDraw.Draw(image)
    text = "BL"
    # Optical size is baked into the mark face; scale type to the tile.
    font_size = int(canvas * 0.46)
    sized = font.font_variant(size=font_size)
    box = draw.textbbox((0, 0), text, font=sized)
    text_w = box[2] - box[0]
    text_h = box[3] - box[1]
    x = (canvas - text_w) / 2 - box[0]
    y = (canvas - text_h) / 2 - box[1] - canvas * 0.03
    draw.text((x, y), text, font=sized, fill=PAPER)
    if scale != 1:
        image = image.resize((size, size), Image.Resampling.LANCZOS)
    image.save(dest, "PNG")


def render_og(fonts: dict) -> None:
    width, height = 1200, 630
    image = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, width, 14), fill=INK)

    display = fonts["display"].font_variant(size=86)
    plex = fonts["plex"].font_variant(size=26)
    small = fonts["plex-regular"].font_variant(size=24)

    draw.text((80, 58), "BLURA LTD", font=plex, fill=INK)

    lines = [
        "Find where a UK",
        "business is losing",
        "leads and revenue.",
    ]
    y = 150
    for line in lines:
        draw.text((80, y), line, font=display, fill=INK)
        y += 96

    draw.line((80, 520, 1120, 520), fill="#D4CBBC", width=1)
    meta = "Growth diagnostics and implementation   ·   London   ·   Companies House 17502031"
    draw.text((80, 548), meta, font=small, fill=INK)
    image.save(OUT / "og.png", "PNG", optimize=True)


def main() -> None:
    tmp = ROOT / "scripts" / ".font-instances"
    fonts = load_fonts(tmp)
    write_monogram(tmp / "bodoni-mark.ttf")
    render_png_mark(fonts["mark"], 32, OUT / "favicon-32.png", scale=8)
    render_png_mark(fonts["mark"], 180, OUT / "apple-touch-icon.png", scale=2)
    Image.open(OUT / "favicon-32.png").save(OUT / "favicon.ico", sizes=[(32, 32)])
    render_og(fonts)
    # Drop the large intermediate instances; the woff2 files are the source of truth.
    for path in tmp.glob("*.ttf"):
        path.unlink()
    tmp.rmdir()
    print("Wrote monogram.svg, favicon-32.png, favicon.ico, apple-touch-icon.png, og.png")


if __name__ == "__main__":
    main()
