#!/usr/bin/env python3
"""Validate and assemble the public portfolio from its reviewed file manifest."""

import argparse
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
EDITIONS = ("workshop", "cabinet", "arcade", "lighttable", "press")
EDITION_PAGES = {f"{edition}.html" for edition in EDITIONS}
PAGES = EDITION_PAGES | {"index.html", "brief.html", "mechanisms.html", "studies.html", "english.html"}
CODE = {
    "cases.js", "case-links.js", "mechanisms.css", "mechanisms.js",
    "studies.css", "studies.js", "clippings.js", "splicer.js", "target-card.js",
}

# Dynamic selections (including model variants and video seeking) need files
# that a crawl of the initial page cannot discover.
def public_files():
    images = {
        "bronze", "coworkers", "fps", "hair-base", "hair-remesh", "keyart",
        "mermaid-back", "office", "plant-base", "plant-remesh", "ray", "research",
    }
    evidence = {
        "fps-aim", "fps-hit", "fps-reload", "pipeline-atlas", "pipeline-output",
        "pipeline-reference", "pipeline-shape", "pipeline-views", "reel-0", "reel-3",
    }
    evidence.update(f"board-{i:02d}" for i in range(1, 7))
    files = PAGES | CODE | {
        "cheng-tan-portfolio.pdf", "media/showreel.mp4", "media/evidence/portal.mp4", "media/evidence/takeover.mp4",
    }
    files.update(f"media/{name}.jpg" for name in images)
    files.update(f"media/preview-{name}.jpg" for name in EDITIONS)
    files.update(f"media/evidence/{name}.jpg" for name in evidence)
    for frame in ("approach", "arrival", "contact", "inherited"):
        files.add(f"media/mechanisms/{frame}.jpg")
    for model in ("original", "regular"):
        files.update((f"media/cabinet/{model}.js", f"media/cabinet/{model}-views.webp"))
    return sorted(files)


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = set()
        self.cards = []

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if fields.get("id"):
            self.ids.add(fields["id"])
        for attr in ("src", "href", "poster"):
            if fields.get(attr):
                self.urls.append(fields[attr])
        if tag == "a" and "card" in (fields.get("class") or "").split():
            self.cards.append(fields.get("href"))


def check_pages(directory, files):
    pages = {}
    for name in sorted(PAGES):
        refs = References()
        refs.feed((directory / name).read_text(encoding="utf-8"))
        refs.close()
        pages[name] = refs

    cards = pages["index.html"].cards
    if len(cards) != len(EDITION_PAGES) or set(cards) != EDITION_PAGES:
        raise ValueError("index.html must link to each of the five public editions exactly once")

    for name, page in pages.items():
        for raw in page.urls:
            url = urlsplit(raw)
            if url.scheme in {"https", "mailto", "data"}:
                continue
            if url.scheme or url.netloc or url.path.startswith("/"):
                raise ValueError(f"{name}: expected a relative site path, found {raw}")
            target = unquote(url.path) or name
            if target not in files:
                raise ValueError(f"{name}: missing public target {raw}")
            fragment = unquote(url.fragment)
            if not fragment or target not in pages:
                continue
            if target == "english.html" and fragment in EDITIONS:
                continue  # The English reader handles these edition routes in JS.
            if fragment not in pages[target].ids:
                raise ValueError(f"{name}: missing fragment {raw}")


def build():
    output = ROOT / "dist"
    if output.is_symlink():
        raise ValueError("refusing to replace a symlink at dist")
    if output.exists():
        shutil.rmtree(output)
    files = public_files()
    with TemporaryDirectory(prefix=".site-build-", dir=ROOT) as tmp:
        stage = Path(tmp) / "dist"
        for name in files:
            source = ROOT / name
            if source.resolve() != source or not source.is_file() or not source.stat().st_size:
                raise ValueError(f"expected a nonempty local source file: {name}")
            if source.suffix in {".html", ".css", ".js"}:
                text = source.read_text(encoding="utf-8")
                if re.search(r"file:///|/Users/|/private/tmp/|https?://(?:localhost|127\.0\.0\.1)\b", text):
                    raise ValueError(f"machine-local path found in {name}")
            target = stage / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
        check_pages(stage, set(files))
        stage.rename(output)
    print(f"Built {len(EDITIONS)} editions and {len(files)} public files in dist/")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list-sources", action="store_true", help="print the public source allowlist")
    if parser.parse_args().list_sources:
        print("\n".join(public_files()))
    else:
        try:
            build()
        except (OSError, ValueError) as error:
            sys.exit(f"Build failed: {error}")
