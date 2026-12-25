"""Build the printable pilot from the same seven steps used by the website.

Prerequisites: python reportlab, pypdf; node + project esbuild; Georgia TTFs.
The artifact operation marker belongs to the authoring workflow, not this build.
"""
from pathlib import Path
from io import BytesIO
import json
import shutil
import subprocess
from xml.sax.saxutils import escape
from urllib.parse import urlsplit

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.private' / 'notebook'
WORK.mkdir(parents=True, exist_ok=True)
subprocess.run(['node', '--input-type=module', '-e', "import {build} from 'esbuild'; import {writeFile} from 'node:fs/promises'; await build({entryPoints:['src/data/journey.ts'],outfile:'.private/notebook/journey.mjs',bundle:true,platform:'node',format:'esm'}); const {journey}=await import('./.private/notebook/journey.mjs'); await writeFile('.private/notebook/journey.json',JSON.stringify(journey));"], cwd=ROOT, check=True)
journey = json.loads((WORK / 'journey.json').read_text(encoding='utf8'))
cards = {card['id']: card for card in json.loads((ROOT / 'src/data/deckSnapshot.json').read_text(encoding='utf8'))['cards']}
font_dir = Path('C:/Windows/Fonts')
for name, file in [('Georgia', 'georgia.ttf'), ('GeorgiaBold', 'georgiab.ttf'), ('GeorgiaItalic', 'georgiai.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(font_dir / file)))

OUT = ROOT / 'output' / 'pdf' / 'cuaderno-siete-pasos.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
W, H = A4
ink, gold, muted = HexColor('#253024'), HexColor('#92713b'), HexColor('#5b6355')
pdf = canvas.Canvas(str(OUT), pagesize=A4, pageCompression=1)
pdf.setTitle('Siete pasos para empezar algo - Cuaderno de Luz Rey')
pdf.setAuthor('Oráculo de Luz Rey')
pdf.setSubject('Muestra gratuita de un cuaderno de reflexión con siete cartas')

def artwork(path):
    # Embed a print-sized JPEG instead of expanding the full-resolution WebP.
    with Image.open(path) as source:
        image = source.convert('RGB')
        image.thumbnail((900, 1350), Image.Resampling.LANCZOS)
        stream = BytesIO()
        image.save(stream, format='JPEG', quality=92, optimize=True)
        stream.seek(0)
        return ImageReader(stream)

def para(text, x, top, width, size=11, font='Georgia', color=ink, max_height=None):
    style = ParagraphStyle('body', fontName=font, fontSize=size, leading=size*1.5, textColor=color, spaceAfter=0)
    block = Paragraph(escape(text), style)
    _, height = block.wrap(width, H)
    if max_height is not None:
        assert height <= max_height, f'Text does not fit: {text[:60]} ({height} > {max_height})'
    block.drawOn(pdf, x, top-height)
    return top-height

def frame(number):
    pdf.setFillColor(gold); pdf.setFont('Georgia', 8)
    pdf.drawString(52, H-43, 'LUZ REY / CUADERNOS')
    pdf.setStrokeColor(HexColor('#cbbb99')); pdf.setLineWidth(.6)
    pdf.line(52, H-54, W-52, H-54)
    pdf.line(52, 51, W-52, 51)
    pdf.setFont('Georgia', 8); pdf.setFillColor(muted)
    pdf.drawString(52, 35, 'oraculoluzrey.com / Siete pasos para empezar algo')
    pdf.drawRightString(W-52, 35, f'{number} / 8')
    pdf.linkURL('https://oraculoluzrey.com/journey', (52, 30, 390, 46), relative=0)

frame(1)
pdf.setFillColor(ink); pdf.setFont('Georgia', 36)
pdf.drawCentredString(W/2, 707, 'Siete pasos')
pdf.setFont('GeorgiaItalic', 31)
pdf.drawCentredString(W/2, 662, 'para empezar algo')
pdf.setFillColor(gold); pdf.setFont('Georgia', 10)
pdf.drawCentredString(W/2, 623, 'UNA IDEA. UNA PRIMERA PRUEBA. TU PROPIO RITMO.')
image = ROOT / 'public/assets/cards/natture/semilla.webp'
pdf.drawImage(artwork(image), W/2-78, 353, width=156, height=234)
para('Este cuaderno acompaña una idea que te gustaría explorar. Cada página propone una carta, una pregunta y una pequeña prueba. Puedes hacer un paso al día, repetirlo o detenerte cuando lo necesites.', 70, 307, W-140, size=11, max_height=80)
para('Cómo usarlo', 70, 221, W-140, size=15)
para('Elige una idea concreta. Anota la fecha de cada paso y escribe lo que te resulte útil. Al terminar, vuelve al comienzo y observa qué ha cambiado. Las cartas ofrecen una lectura simbólica; las decisiones siguen siendo tuyas.', 70, 191, W-140, size=10.5, max_height=80)
para('Muestra gratuita para uso personal. Puedes imprimir solo las páginas que vayas a utilizar. Ilustraciones y textos creados con asistencia de IA y revisión editorial para Oráculo de Luz Rey.', 70, 105, W-140, size=8, color=muted, max_height=40)
pdf.showPage()

for index, step in enumerate(journey['steps']):
    frame(index+2)
    card = cards[step['cardId']]
    pdf.setFillColor(gold); pdf.setFont('Georgia', 40)
    pdf.drawString(52, 724, f'{index+1:02}')
    para(step['title'], 120, 762, W-172, size=23, max_height=78)
    pdf.setFillColor(muted); pdf.setFont('GeorgiaItalic', 10)
    pdf.drawString(52, 699, card['name'])
    relative = urlsplit(card['image'].strip()).path.lstrip('/')
    pdf.drawImage(artwork(ROOT / 'public' / relative), 52, 526, width=94, height=141)
    para(step['intro'], 170, 665, W-222, size=10.6, max_height=143)
    para('Una pregunta para ti', 52, 496, W-104, size=15, color=gold)
    bottom = para(step['question'], 52, 466, W-104, size=12, font='GeorgiaItalic', max_height=55)
    action_top = min(401, bottom-17)
    para('Una prueba pequeña', 52, action_top, W-104, size=14, color=gold)
    action_bottom = para(step['action'], 52, action_top-28, W-104, size=10.4, max_height=80)
    note_top = min(287, action_bottom-26)
    pdf.setFont('Georgia', 9); pdf.setFillColor(muted)
    pdf.drawString(52, note_top, 'Fecha: __________________     Mi cuaderno de este paso:')
    pdf.setStrokeColor(HexColor('#d7d5cc')); pdf.setLineWidth(.45)
    y = note_top-30
    while y >= 135:
        pdf.line(52, y, W-52, y); y -= 24
    para(step['takeaway'], 52, 111, W-104, size=9, font='GeorgiaItalic', color=muted, max_height=45)
    pdf.showPage()

pdf.save()
reader = PdfReader(OUT)
assert len(reader.pages) == 8
for index, step in enumerate(journey['steps']):
    text = reader.pages[index+1].extract_text()
    assert step['title'] in ' '.join(text.split())
    assert 'Una prueba pequeña' in text
public = ROOT / 'public/downloads/cuaderno-siete-pasos.pdf'
public.parent.mkdir(parents=True, exist_ok=True)
shutil.copyfile(OUT, public)
print(json.dumps({'pages':len(reader.pages), 'bytes':OUT.stat().st_size, 'output':str(OUT), 'public':str(public)}, ensure_ascii=False))
