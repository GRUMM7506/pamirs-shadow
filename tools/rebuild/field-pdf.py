"""Bundle the 11 diagram sheets into a mobile-readable, bookmarked PDF."""
from pathlib import Path
import json
import sys

from PIL import Image
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[2] / "docs"
DATA = json.loads((ROOT / "WORLD_4_EXPEDITION.json").read_text())
REGIONS = "city varzob lake ruins caves pamir hisor tugai asht under".split()
sheets = [("world", "Вся экспедиция", ROOT / "WORLD_4_EXPEDITION.png")]
sheets += [(key, DATA["zones"][key], ROOT / "expedition" / f"{key}.png") for key in REGIONS]
target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "WORLD_4_EXPEDITION.pdf"
pdf = Canvas(str(target), pageCompression=1)
pdf.setTitle("Тень Памира 4.0 — Атлас всей экспедиции")
for i, (key, title, path) in enumerate(sheets):
    with Image.open(path) as source:
        w, h = source.size
        pagew = 842 if i == 0 else 760
        pageh = pagew*h/w
        pdf.setPageSize((pagew, pageh))
        pdf.bookmarkPage(key)
        pdf.addOutlineEntry(title, key, level=0 if i == 0 else 1)
        pdf.drawImage(ImageReader(source.convert("RGB")), 0, 0, width=pagew, height=pageh)
        pdf.showPage()
pdf.save()
