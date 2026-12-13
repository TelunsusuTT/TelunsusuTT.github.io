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
PAGES = {"index.html", "brief.html", "mechanisms.html", "studies.html", "english.html"}
OLD_PAGES = ("workshop.html", "cabinet.html", "arcade.html", "lighttable.html", "press.html")
CODE = {"film-theme.css", "research-model.js", "case-links.js", "lobby.css", "lobby.js", "mechanisms.css", "mechanisms.js", "studies.css", "studies.js", "splicer.js"}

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
        "media/evidence/fps-play.mp4", "media/evidence/board-play.mp4",
        "cheng-tan-portfolio.pdf", "cheng-tan-resume.pdf", "media/showreel.mp4", "media/evidence/portal.mp4", "media/evidence/takeover.mp4",
    }
    files.update(f"media/{name}.jpg" for name in images)
    files.update(f"media/filmstrip/{name}.jpg" for name in ("office", "fps", "bronze", "ray", "research"))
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

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if fields.get("id"):
            self.ids.add(fields["id"])
        for attr in ("src", "href", "poster"):
            if fields.get(attr):
                self.urls.append(fields[attr])


def check_pages(directory, files):
    pages = {}
    for name in sorted(PAGES):
        refs = References()
        refs.feed((directory / name).read_text(encoding="utf-8"))
        refs.close()
        pages[name] = refs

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
            if fragment not in pages[target].ids:
                raise ValueError(f"{name}: missing fragment {raw}")


def write_old_links(directory):
    for name in OLD_PAGES:
        default = "index.html?project=research" if name == "cabinet.html" else "index.html"
        html = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="robots" content="noindex"><title>谭诚 · 放映室</title>
<script>location.replace((location.search ? 'index.html' + location.search : '{default}') + location.hash)</script>
<meta http-equiv="refresh" content="0; url={default}">
<a href="{default}">进入放映室</a></html>"""
        (directory / name).write_text(html, encoding="utf-8")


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
        write_old_links(stage)
        stage.rename(output)
    print(f"Built the screening room and {len(files)} public files in dist/")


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
