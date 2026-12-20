# Handikap backtest: ikiz maç (KNN) havuzu 1X2 ile mi, Asya handikapı ile mi daha isabetli?
# Veri: football-data.co.uk ana ligler, 2019/20 - 2025/26 (AHh + Bet365/Pinnacle AH oranları bu dönemde var)
# Eğitim havuzu: 2019/20-2023/24, test: 2024/25-2025/26 (kronolojik, test maçları havuza girmez)
# Yöntemler (hepsi aynı maç kümesinde, aynı k ve aynı shrinkage ile):
#   A  1X2           : marjı alınmış 1X2, ALR uzayı (V3/Chrono-X girdisi)
#   B  AH (B365)     : handikap çizgisi + marjı alınmış AH ev olasılığı (logit)
#   BP AH (Pinnacle) : aynı, Pinnacle fiyatı
#   C  1X2+AH        : A + B birlikte
#   D  AH+2.5        : B + 2.5 Üst olasılığı
#   E  1X2+2.5       : kontrol (kazanç handikaptan mı, sadece ek bilgiden mi?)
# Hedefler: İY/MS 2/1, 1/2, 6+ gol, ters köşe (2/1 veya 1/2), MS skor (7x7 + diğer), İY/MS 9'lu
# Ölçüler: Brier / log-loss (taban oran = havuzun genel oranı), A'ya göre fark + bootstrap %95 GA,
#          en yüksek tahminli %5 / %10 maçta gerçek oran (Radar mantığı), skor için ilk-1 / ilk-3 isabet
import io, sys, os, time, urllib.request
import numpy as np, pandas as pd

LIGLER = ['E0', 'E1', 'E2', 'E3', 'SC0', 'SC1', 'SC2', 'SC3', 'D1', 'D2', 'I1', 'I2', 'SP1', 'SP2', 'F1', 'F2', 'N1', 'B1', 'P1', 'T1', 'G1']
SEZON = ['1920', '2021', '2122', '2223', '2324', '2425', '2526']
TEST_SEZON = {'2425', '2526'}
KLER = [100, 300]
M_SHRINK = 30
OUT = sys.argv[1] if len(sys.argv) > 1 else 'handikap_sonuc'
os.makedirs(OUT, exist_ok=True)


def indir():
    parca = []
    for s in SEZON:
        for d in LIGLER:
            u = f'https://www.football-data.co.uk/mmz4281/{s}/{d}.csv'
            for den in range(3):
                try:
                    raw = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
                    df = pd.read_csv(io.BytesIO(raw), encoding='latin-1', on_bad_lines='skip')
                    df['_sezon'] = s; df['_lig'] = d
                    parca.append(df); break
                except Exception as e:
                    print('hata', u, e); time.sleep(3)
            time.sleep(0.3)
    return pd.concat(parca, ignore_index=True)


if os.path.exists('fd_ah.csv'):
    df = pd.read_csv('fd_ah.csv', low_memory=False)
else:
    df = indir(); df.to_csv('fd_ah.csv', index=False)
df['_sezon'] = df['_sezon'].astype(str).str.zfill(4)

GER = ['FTHG', 'FTAG', 'HTHG', 'HTAG', 'B365H', 'B365D', 'B365A', 'AHh', 'B365AHH', 'B365AHA', 'PAHH', 'PAHA', 'B365>2.5', 'B365<2.5']
eksik = [c for c in GER if c not in df.columns]
if eksik: print('eksik sütun', eksik)
for c in GER: df[c] = pd.to_numeric(df.get(c), errors='coerce')
df = df.dropna(subset=GER)
for c in ['B365H', 'B365D', 'B365A', 'B365AHH', 'B365AHA', 'PAHH', 'PAHA', 'B365>2.5', 'B365<2.5']:
    df = df[df[c] > 1.01]
df = df.reset_index(drop=True)
print('maç', len(df), 'sütun eksik:', eksik)

# ---------- özellikler
ih, ix, ia = 1 / df.B365H, 1 / df.B365D, 1 / df.B365A
s = ih + ix + ia
p1, px, p2 = ih / s, ix / s, ia / s          # (orantılı marj alma; ALR'de power ile fark küçük)
f_1x2 = np.c_[np.log(p1 / px), np.log(p2 / px)]
qa = (1 / df.B365AHH) / (1 / df.B365AHH + 1 / df.B365AHA)
qp = (1 / df.PAHH) / (1 / df.PAHH + 1 / df.PAHA)
lg = lambda q: np.log(q / (1 - q))
f_ah = np.c_[df.AHh.values, lg(qa)]
f_ahp = np.c_[df.AHh.values, lg(qp)]
po = (1 / df['B365>2.5']) / (1 / df['B365>2.5'] + 1 / df['B365<2.5'])
f_ou = lg(po).values[:, None]
YONT = {
    'A_1X2': f_1x2,
    'B_AH_B365': f_ah,
    'BP_AH_Pinn': f_ahp,
    'C_1X2+AH': np.c_[f_1x2, f_ah],
    'D_AH+2.5': np.c_[f_ah, f_ou],
    'E_1X2+2.5': np.c_[f_1x2, f_ou],
}

# ---------- hedefler
hg, ag, hh, ha = df.FTHG.values.astype(int), df.FTAG.values.astype(int), df.HTHG.values.astype(int), df.HTAG.values.astype(int)
sgn = lambda a, b: np.sign(a - b)  # 1 ev, 0 X, -1 dep
iy, ms = sgn(hh, ha), sgn(hg, ag)
Y = {
    '2/1': ((iy == -1) & (ms == 1)).astype(float),
    '1/2': ((iy == 1) & (ms == -1)).astype(float),
    '6+ gol': ((hg + ag) >= 6).astype(float),
    'ters kose': (((iy == -1) & (ms == 1)) | ((iy == 1) & (ms == -1))).astype(float),
    'IY 2-1/1-2/2-2': (((hh == 2) & (ha == 1)) | ((hh == 1) & (ha == 2)) | ((hh == 2) & (ha == 2))).astype(float),
}
skor = np.where((hg <= 6) & (ag <= 6), hg * 7 + ag, 49)           # 50 sınıf
htft = (iy + 1) * 3 + (ms + 1)                                     # 9 sınıf

test = df['_sezon'].isin(TEST_SEZON).values
tr, te = np.where(~test)[0], np.where(test)[0]
print('eğitim', len(tr), 'test', len(te))


def komsular(F, k):
    mu, sd = F[tr].mean(0), F[tr].std(0) + 1e-9
    Z = (F - mu) / sd
    A, B = Z[tr], Z[te]
    out = np.empty((len(te), k), dtype=np.int64)
    for i in range(0, len(te), 400):
        b = B[i:i + 400]
        d = (b ** 2).sum(1)[:, None] + (A ** 2).sum(1)[None, :] - 2 * b @ A.T
        idx = np.argpartition(d, k, axis=1)[:, :k]
        out[i:i + 400] = tr[idx]
    return out


def ikili_tahmin(nb, y):
    base = y[tr].mean()
    return (y[nb].sum(1) + M_SHRINK * base) / (nb.shape[1] + M_SHRINK)


def cok_tahmin(nb, c, K):
    base = np.bincount(c[tr], minlength=K) / len(tr)
    cnt = np.zeros((nb.shape[0], K))
    for j in range(nb.shape[1]): np.add.at(cnt, (np.arange(nb.shape[0]), c[nb[:, j]]), 1)
    return (cnt + M_SHRINK * base) / (nb.shape[1] + M_SHRINK)


rng = np.random.default_rng(7)
BOOT = rng.integers(0, len(te), size=(400, len(te)))


def ga(fark):  # fark: maç başına (yöntem kaybı - A kaybı); negatif = yöntem daha iyi
    m = fark[BOOT].mean(1)
    return fark.mean(), np.percentile(m, 2.5), np.percentile(m, 97.5)


satir = []
rapor = []
for k in KLER:
    P = {ad: komsular(F, k) for ad, F in YONT.items()}
    rapor.append(f'\n================ k = {k} ================')
    for hedef, y in Y.items():
        yt = y[te]; base = y[tr].mean()
        bri_base = ((base - yt) ** 2).mean()
        kay = {}
        rapor.append(f'\n--- {hedef}  (test oranı %{100*yt.mean():.2f}, taban Brier {bri_base:.5f})')
        rapor.append(f'{"yöntem":12s} {"Brier":>9s} {"tabana göre":>11s} {"A ya fark (GA95)":>30s} {"ilk%5 oran":>10s} {"ilk%10 oran":>11s}')
        for ad, nb in P.items():
            p = ikili_tahmin(nb, y)
            b = (p - yt) ** 2; kay[ad] = b
            o = np.argsort(-p)
            t5, t10 = yt[o[:len(o) // 20]].mean(), yt[o[:len(o) // 10]].mean()
            if ad == 'A_1X2': fs = '-'
            else:
                f, lo, hi = ga(b - kay['A_1X2']); fs = f'{f:+.6f} [{lo:+.6f},{hi:+.6f}]' + (' *' if hi < 0 else (' x' if lo > 0 else ''))
            rapor.append(f'{ad:12s} {b.mean():9.5f} {100*(1-b.mean()/bri_base):+10.2f}% {fs:>30s} {100*t5:9.2f}% {100*t10:10.2f}%')
            satir.append(dict(k=k, hedef=hedef, yontem=ad, brier=b.mean(), taban_brier=bri_base, ilk5=t5, ilk10=t10, test_oran=yt.mean()))
    for hedef, (c, K) in {'MS skor': (skor, 50), 'IY/MS 9lu': (htft, 9)}.items():
        ct = c[te]
        base = np.bincount(c[tr], minlength=K) / len(tr)
        ll_base = -np.log(base[ct]).mean()
        rapor.append(f'\n--- {hedef}  (taban log-loss {ll_base:.5f})')
        rapor.append(f'{"yöntem":12s} {"logloss":>9s} {"tabana göre":>11s} {"A ya fark (GA95)":>30s} {"ilk-1":>7s} {"ilk-3":>7s}')
        kay = {}
        for ad, nb in P.items():
            pr = cok_tahmin(nb, c, K)
            ll = -np.log(pr[np.arange(len(ct)), ct]); kay[ad] = ll
            top = np.argsort(-pr, 1)
            h1 = (top[:, 0] == ct).mean(); h3 = (top[:, :3] == ct[:, None]).any(1).mean()
            if ad == 'A_1X2': fs = '-'
            else:
                f, lo, hi = ga(ll - kay['A_1X2']); fs = f'{f:+.5f} [{lo:+.5f},{hi:+.5f}]' + (' *' if hi < 0 else (' x' if lo > 0 else ''))
            rapor.append(f'{ad:12s} {ll.mean():9.5f} {100*(1-ll.mean()/ll_base):+10.2f}% {fs:>30s} {100*h1:6.2f}% {100*h3:6.2f}%')
            satir.append(dict(k=k, hedef=hedef, yontem=ad, brier=ll.mean(), taban_brier=ll_base, ilk5=h1, ilk10=h3))

bas = [f'Handikap backtest — football-data, {len(df)} maç (eğitim {len(tr)}, test {len(te)} = 2024/25-2025/26)',
       'Açıklama: "*" = yöntem 1X2 (A) yönteminden anlamlı derecede iyi (GA tamamen 0 altında), "x" = anlamlı derecede kötü.',
       'Brier/log-loss küçük = iyi. "tabana göre" = genel orana göre iyileşme. ilk%5/%10 = en yüksek tahmin edilen maçlarda gerçekleşme oranı (Radar mantığı).',
       'Not: football-data oranları maç öncesi (kapanışa yakın) Bet365/Pinnacle fiyatlarıdır; açılış değildir.']
open(f'{OUT}/backtest.txt', 'w').write('\n'.join(bas + rapor))
pd.DataFrame(satir).to_csv(f'{OUT}/backtest.csv', index=False)
print('\n'.join(bas + rapor))
