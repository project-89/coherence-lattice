"""Typeset the downloadable Genesis vision from the site's essay and plates.

Build after genesis_portraits.mjs. Dependencies: reportlab, Pillow, fonttools
with brotli, pypdf. All fonts are installed by npm ci in the website checkout.
"""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools.ttLib import TTFont as Font
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader
from reportlab import rl_config
from reportlab.pdfbase import pdfmetrics as font
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
ART = PUBLIC / "images/genesis"
PAGES = json.loads((ROOT / "scripts/genesis_plates.json").read_text())
FRAMES = json.loads((ART / "plates.json").read_text())
TITLE, *SECTIONS = (PUBLIC / "data/genesis/vision.md").read_text().strip().split("\n\n## ")
HOST = "https://coherence.greenloom.org"
DOCUMENT = PUBLIC / "output/pdf/Genesis.pdf"
DOCUMENT.parent.mkdir(parents=True, exist_ok=True)
WIDTH, HEIGHT = 572, 816
NAVY, DARK, SOFT, METAL = "#040b14", "#10242b", "#526669", "#795124"
MINT, GOLD, PAPER = "#075e5d", "#f1c381", "#faf8f1"
LEFT, RIGHT = 45, WIDTH-45
MEASURE = RIGHT-LEFT


def load_fonts(root):
    for alias, name, weight, variant in (
        ("Book", "newsreader", 405, "normal"),
        ("Ital", "newsreader", 370, "italic"),
        ("Sans", "inter", 500, "normal"),
        ("Cap", "inter", 660, "normal"),
    ):
        base = ROOT / "node_modules/@fontsource-variable" / name / "files"
        face = Font(base / f"{name}-latin-wght-{variant}.woff2")
        face.flavor = None
        real = instantiateVariableFont(face, {"wght": weight}, inplace=False)
        path = root / (alias+".ttf")
        real.save(path)
        font.registerFont(TTFont(alias, str(path)))


def put(x, y, text, family="Book", size=14, color=DARK, spacing=0, right=False):
    w = font.stringWidth(text, family, size)+spacing*(len(text)-1)
    start = x-w if right else x
    assert start >= 0 and start+w <= WIDTH+.01, (text, start, w)
    c.setFillColor(color)
    t = c.beginText(start, HEIGHT-y)
    t.setFont(family, size)
    t.setCharSpace(spacing)
    t.textOut(text)
    c.drawText(t)
    return w


def rule(y, ink="#c4ccc3"):
    c.setStrokeColor(ink)
    c.setLineWidth(.55)
    c.line(LEFT, HEIGHT-y, RIGHT, HEIGHT-y)


def background(color):
    c.setFillColor(color)
    c.rect(0, 0, WIDTH, HEIGHT, stroke=0, fill=1)


def frame(x, y, w, plate):
    h = w*.52
    c.drawImage(str(ART / (plate["key"]+".jpg")), x, HEIGHT-y-h, width=w, height=h)
    jump = HOST+FRAMES[plate["key"]]["url"]
    c.linkURL(jump, (x, HEIGHT-y-h, x+w, HEIGHT-y), relative=0, thickness=0)
    return jump


def button(x, y, text, url, ink=MINT):
    w = put(x, y, text, "Cap", 10.15, ink)
    ax = x+w+15
    c.setStrokeColor(ink)
    c.setLineWidth(.84)
    c.line(ax, HEIGHT-y+3, ax+10, HEIGHT-y+3)
    for dy in (-4, 4):
        c.line(ax+6, HEIGHT-y+3+dy, ax+10, HEIGHT-y+3)
    c.linkURL(url,(x,HEIGHT-y-8,ax+17,HEIGHT-y+14),relative=0,thickness=0)


def cover():
    background(NAVY)
    put(LEFT, 47, "COHERENCE LATTICE", "Cap", 9, GOLD, 1.85)
    put(RIGHT, 47, "A VISION FOR THE OPEN LABORATORY", "Sans", 8.4, "#ccdbdf", 1, True)
    rule(65, "#3f5360")
    put(LEFT,136, "Genesis", "Ital", 38, GOLD)
    put(LEFT-1,216,"A world you", "Book", 72, PAPER)
    put(LEFT-1,286,"can question", "Book", 72, PAPER)
    jump = frame(0,347,WIDTH,PAGES[0])
    put(LEFT,693,"Every illustration in this essay opens the experiment that made it.", "Book", 14, "#c1d0d3")
    rule(726, "#3f5360")
    button(LEFT,761,PAGES[0]["label"],jump,GOLD)
    put(RIGHT,761,"PROJECT 89    /    2026", "Cap", 8.6, PAPER, 1.1,True)
    c.showPage()


def body(n, section, plate):
    headline, *paras = section.strip().split("\n\n")
    background(PAPER)
    c.bookmarkPage(plate["key"])
    c.addOutlineEntry(headline,plate["key"])
    jump = frame(0,0,WIDTH,plate)
    put(LEFT,317,"FIG. "+str(n).zfill(2),"Cap",8,METAL,.75)
    note = simpleSplit(plate["note"],"Sans",8.6,MEASURE-53)
    for j,line in enumerate(note):
        put(LEFT+53,317+11*j,line,"Sans",8.6,SOFT)
    rule(342)
    size = min(33, MEASURE/font.stringWidth(headline,"Book",1))
    put(LEFT,387,headline,"Book",size,DARK)
    # Fixed margins. Reduce type only at paragraphs that cannot fit the page.
    for tenth in range(146,125,-1):
        pt = tenth/10
        lines=[simpleSplit(p,"Book",pt,MEASURE) for p in paras]
        dy=pt*1.34
        if 422+dy*(sum(map(len,lines))-1)+10*(len(lines)-1)<715:
            break
    y=422
    for rows in lines:
        for line in rows:
            put(LEFT,y,line,"Book",pt,DARK)
            y+=dy
        y+=10
    assert y-10-dy<716,(headline,y)
    rule(733)
    button(LEFT,759,plate["label"],jump)
    put(RIGHT,759,f"{n:02d}   /   {len(SECTIONS):02d}","Sans",9,SOFT,1,True)
    put(LEFT,788,"GENESIS     /     COHERENCE LATTICE", "Cap",7.6,SOFT,1)
    put(RIGHT,788,"coherence.greenloom.org/genesis/", "Sans",8.4,MINT,0,True)
    c.linkURL(HOST+"/genesis/",(RIGHT-155,21,RIGHT,42),relative=0,thickness=0)
    c.showPage()


with TemporaryDirectory(prefix="genesis-press-") as work:
    load_fonts(Path(work))
    # Keep each camera JPEG in its native binary stream. ASCII85 adds
    # 25 percent to image sizes and creates spurious URL-like strings.
    rl_config.useA85 = False
    c=Canvas(str(DOCUMENT), pagesize=(WIDTH, HEIGHT), invariant=1, pageCompression=1)
    c.setTitle("Genesis | A world you can question")
    c.setAuthor("Coherence Lattice / Project 89")
    c.setSubject("A vision for the open laboratory")
    cover()
    for i,(section,plate) in enumerate(zip(SECTIONS,PAGES[1:],strict=True),1):
        body(i,section,plate)
    c.save()
book=PdfReader(DOCUMENT)
assert len(book.pages)==len(PAGES)==len(SECTIONS)+1
for i,(page,plate) in enumerate(zip(book.pages,PAGES,strict=True)):
    links=[a.get_object()["/A"]["/URI"] for a in page["/Annots"]]
    assert links.count(HOST+FRAMES[plate["key"]]["url"])==2
    if i:
        section=" ".join(SECTIONS[i-1].split())
        assert section in " ".join(page.extract_text().split())
print("Verified",len(book.pages),"pages and all figure links")
