#!/usr/bin/env python3
"""Render the monogram, favicons and Open Graph image.

Not part of the Netlify build. From the repo root:

    python3 scripts/render_assets.py
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT / "site" / "fonts" / "bricolage-grotesque.woff2"
OUT = ROOT / "site"
NAVY = "#070A12"
INK = "#F4F7FF"
BLUE = "#6B9BFF"


def static_font(weight: float, dest: Path) -> None:
    font = TTFont(FONT)
    instance = instantiateVariableFont(font, {"wght": weight, "opsz": 96}, inplace=False, static=True)
    instance.flavor = None
    instance.save(dest)


def text_paths(font_path: Path, text: str, size: int, pad: float) -> str:
    font = TTFont(font_path)
    glyphset = font.getGlyphSet()
    cmap = font.getBestCmap()
    xmin = ymin = 10**9
    xmax = ymax = -10**9
    cursor = 0.0
    positions = []
    for char in text:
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
    scale = (size - 2 * pad) / max(xmax - xmin, ymax - ymin)
    left = (size - (xmax - xmin) * scale) / 2
    top = (size - (ymax - ymin) * scale) / 2
    dx = left - scale * xmin
    dy = top + scale * ymax
    commands = []
    for cursor, char in zip(positions, text):
        pen = SVGPathPen(glyphset)
        glyphset[cmap[ord(char)]].draw(
            TransformPen(pen, Transform(scale, 0, 0, -scale, dx + cursor * scale, dy))
        )
        path = pen.getCommands()
        if path:
            commands.append(path)
    return " ".join(commands)


def main() -> None:
    tmp = ROOT / "scripts" / ".font-instances"
    tmp.mkdir(parents=True, exist_ok=True)
    mark = tmp / "mark.ttf"
    display = tmp / "display.ttf"
    static_font(720, mark)
    static_font(680, display)
    face = ImageFont.truetype(display)

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="{NAVY}"/>
  <path fill="{INK}" d="{text_paths(mark, "BL", 64, 16)}"/>
</svg>
'''
    (OUT / "monogram.svg").write_text(svg, encoding="utf-8")

    def mark_png(size: int, scale: int, dest: Path) -> None:
        canvas = size * scale
        image = Image.new("RGB", (canvas, canvas), NAVY)
        draw = ImageDraw.Draw(image)
        sized = ImageFont.truetype(mark).font_variant(size=int(canvas * 0.32))
        box = draw.textbbox((0, 0), "BL", font=sized)
        x = (canvas - (box[2] - box[0])) / 2 - box[0]
        y = (canvas - (box[3] - box[1])) / 2 - box[1]
        draw.text((x, y), "BL", font=sized, fill=INK)
        if scale != 1:
            image = image.resize((size, size), Image.Resampling.LANCZOS)
        image.save(dest)

    mark_png(32, 8, OUT / "favicon-32.png")
    mark_png(180, 2, OUT / "apple-touch-icon.png")
    Image.open(OUT / "favicon-32.png").save(OUT / "favicon.ico", sizes=[(32, 32)])

    image = Image.new("RGB", (1200, 630), NAVY)
    draw = ImageDraw.Draw(image)
    draw.text((72, 64), "BLURA", font=face.font_variant(size=28), fill=INK)
    lines = [("See exactly where", INK), ("your enquiries are", INK), ("leaking.", BLUE)]
    y = 168
    headline = face.font_variant(size=84)
    for line, color in lines:
        draw.text((72, y), line, font=headline, fill=color)
        y += 92
    draw.rectangle((72, y + 12, 168, y + 18), fill=BLUE)
    draw.text((72, 548), "Growth diagnostic for UK businesses", font=face.font_variant(size=24), fill=INK)
    image.save(OUT / "og.png", "PNG", optimize=True)
    for path in tmp.glob("*.ttf"):
        path.unlink()
    tmp.rmdir()
    print("Wrote monogram, favicons and og.png")


if __name__ == "__main__":
    main()
