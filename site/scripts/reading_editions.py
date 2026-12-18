# /// script
# requires-python = ">=3.11"
# dependencies = ["reportlab==4.4.10", "fonttools==4.69.1", "brotli==1.2.1", "pillow==13.0.0"]
# ///
"""Typeset the two founding texts. From site/, after npm ci:
uv run scripts/reading_editions.py [--check]

One chapter per page. Both the public site and the press read docs/*.md.
The vector ornaments are illustrations, independent of the research data.
"""

from argparse import ArgumentParser
from calendar import timegm
from hashlib import sha256
from io import BytesIO
import json
from math import cos, sin, pi
import os
from pathlib import Path
import re
import tempfile
from xml.sax.saxutils import escape

from fontTools.ttLib import TTFont as VariableFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

SITE = Path(__file__).resolve().parents[1]
DOCS = SITE.parent / "docs"
ANCHORS = json.loads((SITE / "content/reading-anchors.json").read_text(encoding="utf-8"))
URL = "https://coherence.greenloom.org"
W, H, M = 576, 792, 57
WIDTH = W - 2 * M
PAPER, TEAL, INK, MUTED = "#fbfaf5", "#136361", "#122e34", "#4e666b"
GOLD, MINT = "#f4ca86", "#a1e5cf"


def load_fonts(tmp):
    for alias, family, weight, style in [
        ("Text", "newsreader", 405, "normal"),
        ("Italic", "newsreader", 410, "italic"),
        ("Bold", "newsreader", 610, "normal"),
        ("Title", "newsreader", 365, "normal"),
        ("Swash", "newsreader", 360, "italic"),
        ("Sans", "inter", 550, "normal"),
    ]:
        root = SITE / "node_modules/@fontsource-variable" / family / "files"
        face = VariableFont(root / f"{family}-latin-wght-{style}.woff2", recalcTimestamp=False)
        face.flavor = None
        instantiateVariableFont(face, {"wght": weight}, inplace=True)
        # ReportLab identifies faces by PostScript name. Without a distinct
        # name it silently sets the title and bold passages in the body weight.
        for item in face["name"].names:
            if item.nameID == 6:
                item.string = f"{family.capitalize()}-{weight}-{style}".encode(item.getEncoding())
        file = tmp / (alias + ".ttf")
        face.save(file)
        pdfmetrics.registerFont(TTFont(alias, str(file)))
    pdfmetrics.registerFontFamily(
        "Text", normal="Text", bold="Bold", italic="Italic", boldItalic="Italic"
    )


def line(c, points, color, width):
    path = c.beginPath()
    path.moveTo(*points[0])
    for x, y in points[1:]:
        path.lineTo(x, y)
    c.setLineWidth(width)
    c.setStrokeColor(color)
    c.drawPath(path, stroke=1, fill=0)


def bead(c, x, y, radius, color):
    c.setFillColor(color)
    c.circle(x, y, radius, fill=1, stroke=0)


def seal(c, x, y, color):
    # The same centre, read along several directions.
    for i in range(12):
        a = pi * i / 12
        line(
            c,
            [
                (x + 8 * cos(a + t) + 2.5 * cos(a - t), y + 8 * sin(a + t) + 2.5 * sin(a - t))
                for t in (j * pi / 18 for j in range(37))
            ],
            color,
            0.3,
        )
    bead(c, x, y, 1.65, color)


def waves(c, centre, amplitude, page, dark):
    # A family of waves with common nodes and distinct rates.
    palette = ("#69b49d", "#9bcfbb", GOLD) if dark else ("#a5cbc2", "#699e9b", "#ac6d32")
    for j in range(19):
        phase = j / 18

        def point(x):
            u = x / W
            a = sin(u * 3 * pi + 0.42 * page)
            b = cos(u * 7 * pi - 0.21 * page)
            y = (0.56 + 0.31 * phase) * a * cos(phase * pi) + (0.23 + 0.37 * phase) * b * sin(
                phase * pi
            )
            return x, centre + amplitude * y

        color = palette[2 if j == 13 else int(j < 7)]
        line(c, [point(x) for x in range(0, W + 1, 3)], color, 0.85 if j == 13 else 0.38)
        if j in (3, 13, 17):
            x, y = point(W * (0.18 + ((page * 13 + 11 * j) % 66) / 100))
            bead(c, x, y, 1.8, color)


def horizon(c, centre, amplitude, page, dark):
    # The night side of a world, with several independent centres of activity.
    sky, sea, gold = ("#739fae", "#488482", GOLD) if dark else ("#9ebaba", "#bfd0c8", "#a36d36")
    phase = 0.53 * page
    for j in range(17):
        p = j / 16

        def point(x):
            u = (x / W - 0.5) * 2
            h = 0.12 + (0.78 - 0.48 * p) * (1 - u * u) - 0.76 * p
            h += 0.135 * sin(phase + 6 * u + 4 * p) * sin(pi * p)
            return x, centre + amplitude * h

        line(c, [point(x) for x in range(0, W + 1, 4)], sea if j else sky, 0.42 if j else 0.8)
        for q in range(3):
            x, y = point(W * ((j * 143 + q * 311 + page * 47) % 997) / 997)
            bead(c, x, y, 0.9 if j % 3 == 1 else 0.62, sky)
    # With each turn of the page, a few more places on the horizon connect.
    # On the cover, show the complete night sky.
    count = 6 if dark else min(6, 1 + page // 5)
    for j in range(count):

        def flight(t):
            start = 0.035 + 0.57 * ((j * 0.618 + 0.05 * sin(phase) + 0.25) % 1)
            end = start + 0.28 + 0.10 * sin(j + phase)
            x = W * ((1 - t) * start + t * end)
            h = (0.22 + 0.12 * sin(j + phase)) * (1 - t) - 0.36 * t
            return x, centre + amplitude * (h + (0.88 + 0.12 * cos(j)) * sin(t * pi))

        line(c, [flight(k / 100) for k in range(101)], gold, 0.68 if j % 2 else 0.49)
        for t, r in [(0, 1.5), (1, 1.5), (0.5 + 0.32 * sin(phase + j), 2.1)]:
            bead(c, *flight(t), r, gold)


def label(c, text, x, top, color, size=8, spacing=1.35, right=False):
    length = pdfmetrics.stringWidth(text, "Sans", size) + (len(text) - 1) * spacing
    x -= length if right else 0
    assert x > 0 and x + length < W, text
    block = c.beginText(x, H - top)
    block.setFont("Sans", size)
    block.setCharSpace(spacing)
    block.setFillColor(color)
    block.textOut(text)
    block.setCharSpace(0)
    c.drawText(block)


def markup(text, link_color):
    s = escape(text)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"\*([^*]+)\*", r"<i>\1</i>", s)

    def anchor(match):
        caption, url = match.groups()
        if url.startswith("../"):
            url = URL + url[2:]
        assert url.startswith(URL + "/"), url
        return f'<link color="{link_color}" href="{url}"><u>{caption}</u></link>'

    return re.sub(r"\[([^\]]+)\]\(([^)]+)\)", anchor, s)


def typeset(lines, size, first_page):
    paragraphs = []
    height = 0
    for i, raw in enumerate(lines):
        standalone = raw.startswith("**") and raw.endswith("**")
        phrase = first_page and i == 0
        note = raw.startswith("*") and raw.endswith("*") and not standalone
        strong = standalone and raw.endswith(("?**", ".**"))
        multiplier = 1.14 if phrase or strong else 0.88 if note else 1.0
        pt = size * multiplier
        gap = size * (0.82 if standalone else 0.58) if i else 0
        color = (
            (GOLD if strong else PAPER)
            if first_page
            else TEAL
            if standalone
            else MUTED
            if note
            else INK
        )
        style = ParagraphStyle(
            "Reading",
            fontName="Italic" if phrase else "Text",
            fontSize=pt,
            leading=pt * (1.28 if phrase else 1.36),
            textColor=HexColor(color),
            splitLongWords=False,
            spaceAfter=0,
            allowWidows=False,
            allowOrphans=False,
        )
        prose = markup(raw, MINT if first_page else TEAL)
        # Keep the last few words together across line breaks in running text.
        prose = re.sub(
            r" ([\w’]+ [\w’]+[.!?])(?=(?:</[bi]>)?$)",
            lambda m: "\u00a0" + m[1].replace(" ", "\u00a0"),
            prose,
        )
        paragraph = Paragraph(prose, style)
        _, extent = paragraph.wrap(WIDTH, H)
        paragraphs.append((paragraph, extent, gap))
        height += extent + gap
    return paragraphs, height


def edition(slug):
    original = (DOCS / (slug.upper() + ".md")).read_text(encoding="utf-8")
    name, credit, *blocks = original.strip().split("\n\n")
    title = name.removeprefix("# ")
    manifesto = slug == "manifesto"
    part = None
    pages = [(part, title, [])]
    for block in blocks:
        assert "\n" not in block, block
        if not manifesto and block.startswith("## "):
            part = block[3:]
        elif block.startswith("## " if manifesto else "### "):
            pages.append((part, block.lstrip("# "), []))
        else:
            pages[-1][2].append(block)
    buffer = BytesIO()
    c = Canvas(
        buffer, pagesize=(W, H), invariant=1, pageCompression=1, initialFontName="Text", lang="en"
    )
    c.setAuthor("Project 89")
    c.setCreator("Coherence Lattice")
    c.setTitle(title)
    c.setSubject(credit.strip("*"))
    c.setKeywords("source-sha256-" + sha256(original.encode()).hexdigest())
    c.setViewerPreference("DisplayDocTitle", "true")
    c.setLineCap(1)
    c.setLineJoin(1)
    for i, (part, heading, body) in enumerate(pages):
        assert body, heading
        cover = i == 0
        field = "#103831" if manifesto else "#0b2336"
        ink, accent, faint = (PAPER, GOLD, "#aecac7") if cover else (INK, TEAL, MUTED)
        c.setFillColor(field if cover else PAPER)
        c.rect(0, 0, W, H, stroke=0, fill=1)
        key = f"page-{i + 1}"
        c.bookmarkPage(key)
        if part and part != pages[i - 1][0]:
            c.bookmarkPage(part)
            c.addOutlineEntry(part, part, level=1, closed=True)
        c.addOutlineEntry(heading, key, level=2 if part else int(not cover), closed=False)
        seal(c, M + 10.5, H - 35, accent)
        label(c, "COHERENCE LATTICE", M + 30, 38, ink)
        label(c, "PROJECT 89", W - M, 38, faint, right=True)
        c.linkURL(URL + "/", (M, H - 50, M + 160, H - 20), relative=0, thickness=0)
        line(c, [(M, H - 58), (W - M, H - 58)], "#547374" if cover else "#a7bfbc", 0.55)
        if cover:
            first, last = title.split(" to the ") if manifesto else title.split(" Planet ")
            last = ("to the " if manifesto else "Planet ") + last
            label(c, credit.strip("*").split(" · ")[0].upper(), M, 86, accent)
            pt = 46 if manifesto else 54
            for j, (text, face) in enumerate([(first, "Title"), (last, "Swash")]):
                length = pdfmetrics.stringWidth(text, face, pt)
                assert length < WIDTH, (text, length)
                c.setFillColor(accent if j else ink)
                c.setFont(face, pt)
                c.drawString(M, H - 140 - j * pt, text)
            start = 140 + pt + 24
        else:
            label(c, part.upper() if part else f"{slug.upper()}    /    {i:02d}", M, 85, accent)
            size = 32
            while pdfmetrics.stringWidth(heading, "Title", size) > WIDTH and size > 25:
                size -= 0.5
            assert pdfmetrics.stringWidth(heading, "Title", size) <= WIDTH, heading
            c.setFont("Title", size)
            c.setFillColor(ink)
            c.drawString(M, H - 130, heading)
            start = 154
        # Preserve a comfortable margin over each engraving. Do not split or
        # truncate a paragraph to fit. The book is intentionally short-form.
        pt = 15.5
        paragraphs, height = typeset(body, pt, cover)
        bottom = H - start - height
        if bottom < 106:
            raise ValueError(f"Shorten the chapter ‘{heading}’ to clear the illustration.")
        y = H - start
        for paragraph, extent, gap in paragraphs:
            y -= extent + gap
            paragraph.drawOn(c, M, y)
        amplitude = min(77, (bottom - 64) * 0.45)
        (waves if manifesto else horizon)(c, 51 + amplitude, amplitude, i + 1, cover)
        label(c, title.upper() if not cover else "COHERENCE.GREENLOOM.ORG", M, H - 23, faint, 7.25, 1)
        label(c, f"{i + 1:02d}    /    {len(pages):02d}", W - M, H - 23, accent, 7.75, 1.35, True)
        url = URL + f"/{slug}/" + ("" if cover else "#" + ANCHORS[slug][heading])
        c.linkURL(url, (M, 12, W - M - 40, 38), relative=0, thickness=0)
        c.showPage()
        print(f"{i + 1:2d}   {pt:.1f}pt   {bottom:5.1f}pt   {heading}")
    c.save()
    return buffer.getvalue()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check", action="store_true", help="Compare both checked-in editions byte for byte"
    )
    args = parser.parse_args()
    rl_config.invariant = True
    # Stable first-edition date, including when the builder has a different TZ.
    os.environ["SOURCE_DATE_EPOCH"] = str(timegm((2026, 12, 15, 12, 0, 0)))
    with tempfile.TemporaryDirectory() as d:
        load_fonts(Path(d))
        # Resolve layout for both books before replacing either edition.
        books = {DOCS / (slug.upper() + ".pdf"): edition(slug) for slug in ("manifesto", "vision")}
        for target, data in books.items():
            if args.check:
                if data != target.read_bytes():
                    raise SystemExit(
                        f"Rebuild {target.name} with uv run scripts/reading_editions.py"
                    )
            else:
                target.write_bytes(data)


if __name__ == "__main__":
    main()
