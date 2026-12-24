# İkiz maç tablosu + skor olasılıkları (kağıt görünümü) → PNG.  python3 surpriz_gorsel.py veri.json cikti.png
import json, sys, os, glob
from PIL import Image, ImageDraw, ImageFont
g = json.load(open(sys.argv[1], encoding='utf-8'))
def font(b, n):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSansMono%s.ttf' % ('-Bold' if b else ''),):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    raise SystemExit('yazi tipi yok')
W, M = 1080, 60; N, B, K, BB = font(0, 34), font(1, 34), font(0, 28), font(1, 42)
R = g['r']; H = 330 + 60 * (len(R) + 1) + 130 + 56 * 5 + 120
im = Image.new('RGB', (W, H), '#fffdf8'); d = ImageDraw.Draw(im); y = 45
def kis(t, f, w):
    while d.textlength(t, font=f) > w: t = t[:-1]
    return t
def cift(y): d.line((M, y, W - M, y), fill='#111', width=2); d.line((M, y + 6, W - M, y + 6), fill='#111', width=2)
def orta(x, y, t, f, r='#111'): d.text((x - d.textlength(t, font=f) / 2, y), t, font=f, fill=r)
d.text((M, y), g['baslik'], font=B, fill='#9a4a1c'); y += 56
d.text((M, y), kis(g['mac'], BB, W - 2 * M), font=BB, fill='#111'); y += 62
d.text((M, y), kis(g['alt'], K, W - 2 * M), font=K, fill='#444'); y += 52
cift(y); y += 26
ALEV = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'alev.png')).convert('RGBA'); ALEV = ALEV.resize((round(ALEV.width * 40 / ALEV.height), 40), Image.LANCZOS)
d.text((M, y), 'İKİZ MAÇLAR (en benzer %d)' % len(R), font=B, fill='#111'); y += 58
C = [560, 680, 800]; m = [620, 740, 910]; y0 = y
d.text((M + 12, y), 'Ev sahibi', font=N, fill='#111')
for x, t in zip(m, ('İY', 'MS', 'İY/MS')): orta(x, y, t, N)
y += 52; d.line((M, y, W - M, y), fill='#111', width=3); y += 8
for t, a, b, h, alti in R:
    onem = alti or h in ('1/2', '2/1')
    if onem: d.rectangle((M, y, W - M, y + 56), fill='#ffe3c4')
    f = B if onem else N
    d.text((M + 12, y + 8), kis(t, f, C[0] - M - 24), font=f, fill='#111'); orta(m[0], y + 8, a, f); orta(m[1], y + 8, b, f); orta(m[2], y + 8, h, f)
    if onem: im.paste(ALEV, (W - M - 14 - ALEV.width, y + 28 - ALEV.height // 2), ALEV)
    y += 60
for x in C: d.line((x, y0 - 6, x, y), fill='#111', width=3)
y += 12; cift(y); y += 28
for x, ad, L in ((M, 'İY skor olasılığı', g['iy']), (558, 'MS skor olasılığı', g['ms'])):
    d.text((x, y), ad, font=K, fill='#444'); yy = y + 50
    for s, n in L:
        t = '%d maç' % n; z = ' (%%%d)' % round(100 * n / len(R)); e = x + 462
        d.text((x, yy), s, font=N, fill='#111'); w2 = d.textlength(z, font=K); d.text((e - w2, yy + 5), z, font=K, fill='#666'); d.text((e - w2 - d.textlength(t, font=B), yy), t, font=B, fill='#111'); yy += 56
y += 50 + 56 * 5 + 10; cift(y); y += 24; orta(W / 2, y, 'PreCision-X · Oran Hafızası', K, '#9a4a1c')
im = im.crop((0, 0, W, min(H, y + 60)))
# 🎄 01.01.2027 11:00'e (İstanbul) kadar yılbaşı çerçevesi: üstte ışıklar, altta karlı çamlar (hata olursa sade görsel gider)
import time
SIMDI = float(os.environ.get('YB_TEST') or time.time())
if SIMDI < 1798790400:
    try:
        BU = os.path.dirname(os.path.abspath(__file__)); ac = lambda a: Image.open(os.path.join(BU, a)).convert('RGBA')
        ust, alt = ac('yb_ust.png'), ac('yb_alt2.png' if SIMDI >= 1798750800 else 'yb_alt1.png'); yeni = Image.new('RGB', (W, im.height + 50 + alt.height), '#fffdf8')
        yeni.paste(im, (0, 50)); yeni.paste(ust, (0, 0), ust); yeni.paste(alt, (0, 50 + im.height), alt); im = yeni
    except Exception as e: print('yılbaşı çerçevesi atlandı', e)
im.save(sys.argv[2])
