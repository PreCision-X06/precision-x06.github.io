# Devre arası tablosu (Canlı sekmesi hesabı, kağıt görünümü) → PNG.  python3 devre_gorsel.py veri.json cikti.png
import json, sys, os, time
from PIL import Image, ImageDraw, ImageFont
g = json.load(open(sys.argv[1], encoding='utf-8')); BU = os.path.dirname(os.path.abspath(__file__))
def font(b, n): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono%s.ttf' % ('-Bold' if b else ''), n)
W, M = 1080, 60; N, B, K, KB, BB, SK = font(0, 34), font(1, 34), font(0, 28), font(1, 28), font(1, 42), font(1, 64)
R = g['r']; im = Image.new('RGB', (W, 2600), '#fffdf8'); d = ImageDraw.Draw(im); y = 45
def kis(t, f, w):
    while d.textlength(t, font=f) > w: t = t[:-1]
    return t
def cift(y): d.line((M, y, W - M, y), fill='#111', width=2); d.line((M, y + 6, W - M, y + 6), fill='#111', width=2)
def orta(x, y, t, f, r='#111'): d.text((x - d.textlength(t, font=f) / 2, y), t, font=f, fill=r)
d.text((M, y), g['baslik'], font=B, fill='#9a4a1c'); y += 56
sw = d.textlength(g['skor'], font=SK); d.text((W - M - sw, y - 4), g['skor'], font=SK, fill='#9a4a1c'); orta(W - M - sw / 2, y + 68, 'devre', K, '#444')
for t in g['mac']: d.text((M, y), kis(t, BB, W - 2 * M - sw - 40), font=BB, fill='#111'); y += 54
y += 4; d.text((M, y), kis(g['alt'], K, W - 2 * M - 40), font=K, fill='#444'); y += 52
cift(y); y += 28
# özet: geride olan takım gözünden
d.text((M, y), kis('%s gibi geride olan %d takım' % (g['geri'], len(R)), B, W - 2 * M), font=B, fill='#111'); y += 62
RENK = ('#c27a4b', '#ead2bd', '#e4e1da'); x = M; tw = W - 2 * M
for n, r in zip(g['say'], RENK):
    if n: w = tw * n / len(R); d.rectangle((x, y, x + w - 4, y + 46), fill=r); x += w
y += 64
for i, (ad, n, r) in enumerate(zip(('Döndü', 'Berabere', 'Kaybetti'), g['say'], RENK)):
    x = M + i * 330; d.rectangle((x, y + 6, x + 24, y + 30), fill=r); d.text((x + 38, y), ad, font=K, fill='#444'); d.text((x + 48 + d.textlength(ad, font=K), y), str(n), font=KB, fill='#111')
y += 62; cift(y); y += 26
ALEV = Image.open(os.path.join(BU, 'alev.png')).convert('RGBA'); ALEV = ALEV.resize((round(ALEV.width * 40 / ALEV.height), 40), Image.LANCZOS)
d.text((M, y), 'AYNI ORAN + DEVRE %s (en benzer %d)' % (g['skor'], len(R)), font=B, fill='#111'); y += 58
C = [560, 680, 800]; m = [620, 740, 910]; y0 = y; d.text((M + 12, y), 'Ev sahibi', font=N, fill='#111')
for x, t in zip(m, ('İY', 'MS', 'İY/MS')): orta(x, y, t, N)
y += 52; d.line((M, y, W - M, y), fill='#111', width=3); y += 8
for t, a, b, h in R:
    on = h in ('1/2', '2/1'); ber = h in ('1/X', '2/X'); f = B if on else N
    if on or ber: d.rectangle((M, y, W - M, y + 56), fill='#ffe3c4' if on else '#fbf1e6')
    d.text((M + 12, y + 8), kis(t, f, C[0] - M - 24), font=f, fill='#111'); orta(m[0], y + 8, a, f); orta(m[1], y + 8, b, f); orta(m[2], y + 8, h, f)
    if on: im.paste(ALEV, (W - M - 14 - ALEV.width, y + 28 - ALEV.height // 2), ALEV)
    y += 60
for x in C: d.line((x, y0 - 6, x, y), fill='#111', width=3)
y += 12; cift(y); y += 28
d.text((M, y), 'En sık biten skorlar', font=K, fill='#444'); y += 50
for i, (s, n) in enumerate(g['ms'][:4]):
    x = M + (i % 2) * 498; e = x + 462; t = '%d maç' % n
    d.text((x, y), s, font=N, fill='#111'); d.text((e - d.textlength(t, font=B), y), t, font=B, fill='#111')
    if i % 2 or i == len(g['ms'][:4]) - 1: y += 56
y += 10; cift(y); y += 24; orta(W / 2, y, 'PreCision-X · Oran Hafızası', K, '#9a4a1c'); im = im.crop((0, 0, W, y + 60))
SIMDI = float(os.environ.get('YB_TEST') or time.time()) # 🎄 01.01.2027 11:00'e kadar yılbaşı çerçevesi
if SIMDI < 1798790400:
    try:
        ac = lambda a: Image.open(os.path.join(BU, a)).convert('RGBA')
        ust, alt = ac('yb_ust.png'), ac('yb_alt2.png' if SIMDI >= 1798750800 else 'yb_alt1.png'); yeni = Image.new('RGB', (W, im.height + 50 + alt.height), '#fffdf8')
        yeni.paste(im, (0, 50)); yeni.paste(ust, (0, 0), ust); yeni.paste(alt, (0, 50 + im.height), alt); im = yeni
    except Exception as e: print('yılbaşı çerçevesi atlandı', e)
im.save(sys.argv[2])
