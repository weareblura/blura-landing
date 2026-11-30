#!/usr/bin/env python3
"""Copy site/ to dist/ and apply site/config.json.

Unconfirmed commercial terms stay in config.json (price £[TBC], duration
[X] working days, bookingUrl #book). The published pages receive the public
wording until those values are filled in.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
DIST = ROOT / "dist"
TEXT_SUFFIXES = {".html", ".txt", ".xml", ".md"}


def unfinished(value: str) -> bool:
    return any(marker in value for marker in ("TBC", "[X]", "TODO", "placeholder", "["))


def shown(raw: str, public: str) -> str:
    return public if unfinished(raw) else raw


def main() -> None:
    config = json.loads((SITE / "config.json").read_text(encoding="utf-8"))
    origin = os.environ.get("SITE_ORIGIN", config["siteOrigin"]).rstrip("/")
    replacements = {
        "__SITE_ORIGIN__": origin,
        "__BOOKING_URL__": config["bookingUrl"],
        "__PRICE_PUBLIC__": shown(config["price"], config["pricePublic"]),
        "__DURATION_PUBLIC__": shown(config["duration"], config["durationPublic"]),
    }

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SITE, DIST, ignore=shutil.ignore_patterns("config.json"))

    for path in DIST.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        text = path.read_text(encoding="utf-8")
        for key, value in replacements.items():
            text = text.replace(key, value)
        if "__" in text:
            raise SystemExit(f"Unreplaced token left in {path.relative_to(DIST)}")
        path.write_text(text, encoding="utf-8")

    home = (DIST / "index.html").read_text(encoding="utf-8")
    marker = 'type="application/ld+json">'
    start = home.index(marker) + len(marker)
    end = home.index("</script>", start)
    digest = base64.b64encode(hashlib.sha256(home[start:end].encode("utf-8")).digest()).decode("ascii")
    csp = (
        "default-src 'self'; "
        f"script-src 'self' 'sha256-{digest}'; "
        "style-src 'self'; "
        "style-src-attr 'unsafe-inline'; "
        "font-src 'self'; img-src 'self'; "
        "base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    )
    (DIST / "_headers").write_text(
        "\n".join(
            [
                "/*",
                f"  Content-Security-Policy: {csp}",
                "  X-Frame-Options: DENY",
                "  X-Content-Type-Options: nosniff",
                "  Referrer-Policy: strict-origin-when-cross-origin",
                "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
                "",
                "/llms.txt",
                "  Content-Type: text/plain; charset=utf-8",
                "",
                "/index.md",
                "  Content-Type: text/markdown; charset=utf-8",
                "",
            ]
        ),
        encoding="utf-8",
    )

    banned = ("placeholder", "[tbc]", "[x] working")
    problems = []
    for path in DIST.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        lowered = path.read_text(encoding="utf-8").lower()
        for word in banned:
            if word in lowered:
                problems.append(f"{path.relative_to(DIST)} contains {word}")
    if problems:
        raise SystemExit("Refusing to publish unfinished wording:\n" + "\n".join(problems))

    print(f"Built {DIST}")
    print(f"Origin {origin}")
    print(f"CSP sha256-{digest}")


if __name__ == "__main__":
    main()
