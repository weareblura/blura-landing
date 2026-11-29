#!/usr/bin/env python3
"""Render the monogram, favicons and Open Graph image.

Not part of the Netlify build. From the repo root:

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
FONT = ROOT / "site" / "fonts" / "schibsted-grotesk.woff2"
OUT = ROOT / "site"

BG = "#E4E7EC"
INK = "#14181F"
CARD = "#F7F8FA"
ACCENT = "#B42318"


def face(weight: float, dest: Path) -> ImageFont.FreeTypeFont:
    font = TTFont(FONT)
    instance = instantiateVariableFont(font, {"wght": weight}, inplace=False, static=True)
    instance.flavor = None
    instance.save(dest)
    return ImageFont.truetype(dest)


def text_paths(font_path: Path, text: str, size: int, pad: float) -> str:
    font = TTFont(font_path)
    glyphset = font.getGlyphSet()
    cmap = font.getBestCmap()
    tracking = font["head"].unitsPerEm * 0.01
    xmin = ymin = 10**9
    xmax = ymax = -10**9
    cursor = 0.0
    positions: list[float] = []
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
    scale = (size - 2 * pad) / max(xmax - xmin, ymax - ymin)
    left = (size - (xmax - xmin) * scale) / 2
    top = (size - (ymax - ymin) * scale) / 2
    dx = left - scale * xmin
    dy = top + scale * ymax
    commands: list[str] = []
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
    mark_path = tmp / "mark.ttf"
    display = face(680, tmp / "display.ttf")
    medium = face(560, tmp / "medium.ttf")
    face(620, mark_path)

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="{INK}"/>
  <path fill="{CARD}" d="{text_paths(mark_path, "BL", 64, 14)}"/>
</svg>
"""
    (OUT / "monogram.svg").write_text(svg, encoding="utf-8")

    def mark_png(size: int, scale: int, dest: Path) -> None:
        canvas = size * scale
        image = Image.new("RGB", (canvas, canvas), INK)
        draw = ImageDraw.Draw(image)
        sized = ImageFont.truetype(mark_path).font_variant(size=int(canvas * 0.34))
        box = draw.textbbox((0, 0), "BL", font=sized)
        x = (canvas - (box[2] - box[0])) / 2 - box[0]
        y = (canvas - (box[3] - box[1])) / 2 - box[1]
        draw.text((x, y), "BL", font=sized, fill=CARD)
        if scale != 1:
            image = image.resize((size, size), Image.Resampling.LANCZOS)
        image.save(dest)

    mark_png(32, 8, OUT / "favicon-32.png")
    mark_png(180, 2, OUT / "apple-touch-icon.png")
    Image.open(OUT / "favicon-32.png").save(OUT / "favicon.ico", sizes=[(32, 32)])

    image = Image.new("RGB", (1200, 630), BG)
    draw = ImageDraw.Draw(image)
    draw.text((72, 64), "BLURA", font=medium.font_variant(size=28), fill=INK)
    lines = ["See exactly where", "your enquiries", "are leaking."]
    y = 150
    headline = display.font_variant(size=78)
    for line in lines:
        draw.text((72, y), line, font=headline, fill=INK)
        y += 88
    draw.rectangle((72, y + 8, 168, y + 14), fill=ACCENT)
    draw.text(
        (72, 548),
        "Growth diagnostic for UK businesses",
        font=medium.font_variant(size=24),
        fill=INK,
    )
    image.save(OUT / "og.png", "PNG", optimize=True)
    shutil_cleanup(tmp)
    print("Wrote monogram, favicons and og.png")


def shutil_cleanup(tmp: Path) -> None:
    for path in tmp.glob("*.ttf"):
        path.unlink()
    tmp.rmdir()


if __name__ == "__main__":
    main()
