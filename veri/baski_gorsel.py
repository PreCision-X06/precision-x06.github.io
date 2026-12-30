# 🚨 Canlı gol sinyali (saha görünümü) → PNG.  python3 baski_gorsel.py veri.json cikti.png
# Yeni görünümde bir hata olursa eski kart (baski_gorsel_eski.py) çizilir.
import json, sys, os, runpy
BU = os.path.dirname(os.path.abspath(__file__))


def ciz(g, cikti):
    from PIL import Image, ImageDraw, ImageFont
    Q = 2; W, M = 1080, 52; E = W - M; Z, SOLUK, TUR = '#173a29', '#b7d3c3', '#f0a86c'; yt = {}
    def F(w, n):
        if (w, n) not in yt: yt[w, n] = ImageFont.truetype(os.path.join(BU, '..', 'yazi', 'inter-%d.ttf' % w), n * Q)
        return yt[w, n]
    HS = 560; SY = 264; y0 = SY + HS; H = y0 + 40 + 62 * len(g['satir']) + 28 + 124 + 92
    im = Image.new('RGB', (W * Q, H * Q), Z); d = ImageDraw.Draw(im)
    en = lambda s, f: d.textlength(s, font=f) / Q
    def t(x, y, s, f, r='#ffffff', h='l'): d.text((x * Q, y * Q), str(s), font=f, fill=r, anchor={'l': 'ls', 'r': 'rs', 'o': 'ms'}[h])
    def sig(s, w, n, e, alt=28):  # sığana kadar küçült, yine sığmazsa kısalt
        while en(s, F(w, n)) > e and n > alt: n -= 2
        if en(s, F(w, n)) > e:
            while s and en(s + '…', F(w, n)) > e: s = s[:-1]
            s = s.strip() + '…'
        return s, F(w, n)
    dk = '%d. dakika' % g['dk']; t(E, 78, dk, F(700, 31), h='r'); s, f = sig(g['lig'], 400, 31, E - M - en(dk, F(700, 31)) - 30, 24); t(M, 78, s, f, SOLUK)
    sk = '%d-%d' % tuple(g['sk']); fs = F(700, 132); sw = en(sk, fs); t(W / 2, 216, sk, fs, h='o'); e = (W - sw) / 2 - M - 28
    for ad, x, h in zip(g['tk'], (M, E), 'lr'):
        p = ad.split(' '); L = [ad]
        if en(ad, F(700, 40)) > e and len(p) > 1:  # uzun ad iki satıra
            n = min(range(1, len(p)), key=lambda i: abs(len(' '.join(p[:i])) - len(' '.join(p[i:])))); L = [' '.join(p[:n]), ' '.join(p[n:])]
        bf = min(((sig(q, 700, 50 if len(L) == 1 else 42, e)[1].size // Q) for q in L))
        for i, q in enumerate(L): s, f = sig(q, 700, bf, e); t(x, 186 + (0 if len(L) == 1 else (i * 2 - 1) * 25), s, f, h=h)
    # saha: yüklenen takım rakip kaleye doğru; renk rakip kaleye yaklaştıkça koyulaşır
    k = 0 if g['pay'][0] >= g['pay'][1] else 1; yon = 1 if k == 0 else -1; SW = E - M; X = lambda v: M + v * SW
    sah = Image.new('RGB', (SW * Q, HS * Q)); sd = ImageDraw.Draw(sah)
    for i in range(10): sd.rectangle((i * SW * Q / 10, 0, (i + 1) * SW * Q / 10, HS * Q), fill='#1f4d37' if i % 2 else '#235740')
    mas = Image.new('L', (SW * Q, 1)); mas.putdata([round(242 * max(0, ((x if k == 0 else SW * Q - 1 - x) / (SW * Q) - .42) / .58)) for x in range(SW * Q)]); sah.paste('#e8893f', (0, 0), mas.resize(sah.size))
    # yarı saydam çizgi ve oklar
    ust = Image.new('RGBA', sah.size, (0, 0, 0, 0)); ud = ImageDraw.Draw(ust); c = (255, 255, 255, 102); q = lambda *a: tuple(v * Q for v in a); w = 4 * Q; o = HS / 2
    ud.line(q(SW / 2, 0, SW / 2, HS), c, w); ud.ellipse(q(SW / 2 - 82, o - 82, SW / 2 + 82, o + 82), outline=c, width=w)
    for b, h in ((150, 150), (56, 68)): ud.rectangle(q(-9, o - h, b, o + h), outline=c, width=w); ud.rectangle(q(SW - b, o - h, SW + 9, o + h), outline=c, width=w)
    ok = Image.new('RGBA', sah.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ok)
    for i in range(3):
        x = SW / 2 + (i * 92 + 30) * yon; P = [(x, o - 52), (x + 44 * yon, o), (x, o + 52)]; r = (255, 255, 255, round(255 * (.35 + .3 * i)))
        od.line([q(*n) for n in P], r, 16 * Q, joint='curve')
        for n in P: od.ellipse(q(n[0] - 8, n[1] - 8, n[0] + 8, n[1] + 8), fill=r)
    sah = Image.alpha_composite(Image.alpha_composite(sah.convert('RGBA'), ust), ok).convert('RGB')
    km = Image.new('L', sah.size, 0); ImageDraw.Draw(km).rounded_rectangle((0, 0, SW * Q - 1, HS * Q - 1), 12 * Q, fill=255); im.paste(sah, (M * Q, SY * Q), km)
    d.rounded_rectangle((M * Q, SY * Q, E * Q - 1, (SY + HS) * Q - 1), 12 * Q, outline='#74897d', width=w)
    x = X(.28 if k == 0 else .72); t(x, SY + o - 2, '%%%d' % g['pay'][k], F(700, 92), h='o'); t(x, SY + o + 48, 'son %d dk baskı' % g['pen'] if g['pen'] else 'maçtaki baskı', F(500, 30), h='o')
    y = y0 + 40 + 40
    for ad, v, ek in g['satir']:
        t(W / 2, y, ad, F(400, 31), SOLUK, 'o'); f = F(700, 42); t(M, y + 3, v[0], f); t(E, y + 3, v[1], f, h='r')
        if ek and ek[0]: t(M + en(str(v[0]), f) + 14, y + 1, '+%s' % ek[0], F(600, 28), TUR)
        if ek and ek[1]: t(E - en(str(v[1]), f) - 14, y + 1, '+%s' % ek[1], F(600, 28), TUR, 'r')
        y += 62
    y = y0 + 40 + 62 * len(g['satir']) + 28; d.rounded_rectangle((M * Q, y * Q, E * Q, (y + 124) * Q), 24 * Q, fill='#ffffff')
    t(M + 38, y + 74, g['baslik'], F(500, 34), Z); t(E - 38, y + 83, g['hedef'], F(700, 60), Z, 'r'); t(W / 2, y + 176, 'PreCision-X · Oran Hafızası', F(500, 28), SOLUK, 'o')
    im.resize((W, H), Image.LANCZOS).save(cikti)


try: ciz(json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2])
except Exception as e:
    print('saha görünümü çizilemedi, eski kart kullanılıyor:', repr(e), file=sys.stderr); runpy.run_path(os.path.join(BU, 'baski_gorsel_eski.py'), run_name='__main__')
