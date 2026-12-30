# Telegram resimlerinin ortak çizimi (sitedeki maç raporu görünümü). surpriz_gorsel.py ve devre_gorsel.py kullanır.
import json, sys, os, time, runpy
BU = os.path.dirname(os.path.abspath(__file__))


def ciz(g, cikti):
    from PIL import Image, ImageDraw, ImageFont
    kat = 2  # yuvarlak köşeler pürüzsüz olsun diye iki kat büyük çizilip küçültülür
    yt = {}
    def F(w, n):
        if (w, n) not in yt: yt[w, n] = ImageFont.truetype(os.path.join(BU, '..', 'yazi', 'inter-%d.ttf' % w), n * kat)
        return yt[w, n]
    YZ, MU, CZ, BA = '#1b1f25', '#5f6771', '#e4e7ea', '#a86235'
    simdi = float(os.environ.get('YB_TEST') or time.time()); yb = simdi < 1798790400  # 🎄 01.01.2027 11:00'e (İstanbul) kadar
    ac = lambda a: Image.open(os.path.join(BU, a)).convert('RGBA'); ust = alt = None
    if yb:
        try: ust, alt = ac('yb_ust.png'), ac('yb_alt2.png' if simdi >= 1798750800 else 'yb_alt1.png')
        except Exception as e: print('yılbaşı çerçevesi atlandı', e); ust = alt = None
    R = []
    devre = 'skor' in g  # devre arası alarmı: başlıkta devre skoru, üstte döndü/berabere/kaybetti çubuğu
    for t, a, b, h, *_ in g['r']:
        i, m = [[int(q) for q in z.split('-')] for z in (a, b)]; j = [m[0] - i[0], m[1] - i[1]]
        R.append((t, a, b, h, sum(m) >= 6, bool(i[0] and i[1] and j[0] > 0 and j[1] > 0), sum(i) > 1 and sum(j) > 1))
    kg, us = sum(r[5] for r in R), sum(r[6] for r in R); iki = kg or us
    W, M, SY = 1080, 52, 62; E = W - M; ub = 44 if ust else 0; BH = ub + 206; ns = 2 if devre else max(len(g['iy']), len(g['ms'])); MAC = g['mac'] if devre else [g['mac']]; BH += 62 * (len(MAC) - 1); OZ = 250 if devre else 0
    H = BH + OZ + 44 + 58 + 56 + SY * len(R) + (62 if iki else 18) + 44 + 58 + 72 * ns + 84
    im = Image.new('RGB', (W * kat, H * kat), '#ffffff'); d = ImageDraw.Draw(im); resim = []
    en = lambda t, f: d.textlength(t, font=f) / kat
    def yz(t, x, y, f, r=YZ, yer='ls'): d.text((x * kat, y * kat), t, font=f, fill=r, anchor=yer)
    def kis(t, f, w):
        if en(t, f) <= w: return t
        while t and en(t + '…', f) > w: t = t[:-1]
        return t.strip() + '…'
    def kut(x, y, w, h, q=0, r=None, c=None): d.rounded_rectangle((x * kat, y * kat, (x + w) * kat, (y + h) * kat), q * kat, fill=r, outline=c, width=round(2.5 * kat))
    cizgi = lambda y: d.rectangle((M * kat, y * kat, E * kat, (y + 2) * kat - 1), fill=CZ)
    kut(0, 0, W, BH, 0, '#22262c')
    yz(kis(g['baslik'], F(500, 30), E - M), M, ub + 62, F(500, 30), '#e0a273')
    sw = en(g['skor'], F(700, 92)) + 50 if devre else 0; bf = 54
    while bf > 40 and max(en(t, F(700, bf)) for t in MAC) > E - M - sw: bf -= 2
    for n, t in enumerate(MAC): yz(kis(t, F(700, bf), E - M - sw), M, ub + 122 + 62 * n, F(700, bf), '#ffffff')
    yz(kis(g['alt'], F(400, 30), E - M - sw), M, BH - 36, F(400, 30), '#b9bec6'); y = BH
    if devre:
        yz(g['skor'], E, ub + 150, F(700, 92), '#ffffff', 'rs'); yz('devre', E - (sw - 50) / 2, ub + 194, F(400, 30), '#b9bec6', 'ms')
        y += 82; yz(kis('%s gibi geride olan %d takım' % (g['geri'], len(R)), F(700, 40), E - M), M, y, F(700, 40)); y += 32; x = M
        for ad, n, r, yr in zip(('Döndü', 'Berabere', 'Kaybetti'), g['say'], (BA, '#e9d3c3', '#eceef1'), ('#ffffff', YZ, YZ)):
            if not n: continue
            w = max(150, (E - M) * n / len(R)) if min(k for k in g['say'] if k) * (E - M) / len(R) < 150 else (E - M) * n / len(R)
            kalan = E - x - sum(150 for k in g['say'][('Döndü', 'Berabere', 'Kaybetti').index(ad) + 1:] if k); w = min(w, kalan) if ad != 'Kaybetti' else E - x
            kut(x, y, w - 5, 104, 14, r); yz(ad, x + w / 2 - 3, y + 42, F(400, 27), yr, 'ms'); yz(str(n), x + w / 2 - 3, y + 84, F(700, 38), yr, 'ms'); x += w
    y = BH + OZ + 44 + 38; yz('Aynı oran + devre ' + g['skor'] if devre else 'İkiz maçlar', M, y, F(700, 40)); yz('en benzer %d' % len(R), E, y, F(400, 28), MU, 'rs'); y += 58
    O = (612, 728, 858); yz('Ev sahibi', M + 12, y, F(400, 28), MU)
    for x, t in zip(O, ('İY', 'MS', 'İY/MS')): yz(t, x, y, F(400, 28), MU, 'ms')
    y += 18; cizgi(y); y += 2; em = {}
    for ad, dosya, b in (('alev', 'alev.png', 36), ('kg', 'em_kale.png', 24), ('us', 'em_hedef.png', 30)):
        i = ac(dosya); em[ad] = i.resize((round(i.width * b / i.height), b), Image.LANCZOS)
    for t, a, b, h, alti, k1, k2 in R:
        dn, bx = h in ('1/2', '2/1'), h in ('1/X', '2/X'); o = dn if devre else alti or dn; tb = y + 41; f = F(600 if o else 400, 32)
        if o: kut(M, y, E - M, SY - 2, 12, '#f6ebe4')
        yz(kis(t, f, O[0] - 60 - M - 14), M + (16 if o else 12), tb, f); yz(a, O[0], tb, f, yer='ms')
        if alti: kut(O[1] - 46, y + 8, 92, SY - 18, 10, '#1f7046')
        yz(b, O[1], tb, F(700, 32) if alti else f, '#ffffff' if alti else YZ, 'ms')
        if dn: kut(O[2] - 46, y + 8, 92, SY - 18, 10, BA)
        elif bx: kut(O[2] - 46, y + 8, 92, SY - 18, 10, None, MU)
        yz(h, O[2], tb, F(700, 32), '#ffffff' if dn else YZ, 'ms'); X = 918
        for v, ad, gen in ((o, 'alev', 34), (k1, 'kg', 37), (k2, 'us', 37)):
            if v: resim.append((em[ad], X, y + 30 - em[ad].height // 2)); X += gen
        y += SY - 2; cizgi(y); y += 2
    if iki:
        y += 44; x = M + 4
        for ad, t in (('kg', 'İki yarıda KG: %d/%d' % (kg, len(R))), ('us', 'İki yarıda 1.5 üst: %d/%d' % (us, len(R)))):
            resim.append((em[ad], x, y - 10 - em[ad].height // 2)); x += 44; yz(t, x, y, F(400, 28), MU); x += round(en(t, F(400, 28))) + 34
    y += 18 + 44 + 22
    for x, ad, L in ((M, 'En sık biten skorlar', g['ms'][0:4:2]), (M + 508, '', g['ms'][1:4:2])) if devre else ((M, 'İY skor olasılığı', g['iy']), (M + 508, 'MS skor olasılığı', g['ms'])):
        yz(ad, x, y, F(700, 34)); e = x + 468
        for n, (s, k) in enumerate(L):
            Y = y + 58 + 72 * n; p = round(100 * k / len(R)); z = '(%%%d)' % p
            yz(s, x, Y, F(400, 32)); yz(z, e, Y, F(400, 27), MU, 'rs'); yz('%d maç' % k, e - en(z, F(400, 27)) - 10, Y, F(700, 32), yer='rs')
            kut(x, Y + 14, 468, 8, 0, '#eceef1'); kut(x, Y + 14, 468 * p / 100, 8, 0, BA)
    y += 58 + 72 * ns + 16; yz('PreCision-X · Oran Hafızası', W / 2, y, F(500, 28), '#8f4f27', 'ms')
    im = im.resize((W, H), Image.LANCZOS)
    for i, x, Y in resim: im.paste(i, (round(x), round(Y)), i)
    if ust: im.paste(ust, (0, 0), ust)
    if alt:
        tam = Image.new('RGB', (W, H + alt.height - 20), '#ffffff'); tam.paste(im, (0, 0)); tam.paste(alt, (0, H - 20), alt); im = tam
    im.save(cikti)
