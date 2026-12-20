# 1X2 + 2.5 Alt/Üst testi: V3 ve Chrono-X ikiz listesinin ön filtresi olasılık uzayında
# Veri: sitenin İdeal arşivi (ideal.bin: Bet365 açılış 1/X/2 + 2.5 Üst/Alt, İY/MS skor). Tarih yok → rastgele ayrım.
# Yöntemler
#   V3        : sitedeki V3 (power devig → ALR 2B, Gauss çekirdek, HAVUZ_K=1500, sigma=0.7*sqrt(d_k)); zaman ağırlığı yok (arşivde tarih yok, herkes için eşit)
#   V3+2.5    : aynı, ALR'ye 3. boyut olarak 2.5 Üst logit'i (ALR ile aynı ölçeğe getirilmiş)
#   CX0       : sitedeki Chrono-X ikizleri: V2 ham oran bandı (x1.5 genişleme) → bant içinde Chrono-X uzayında en yakın 15/20
#   CX1       : ön filtre olasılık uzayında (ALR'de en yakın 300) → Chrono-X uzayında en yakın 20
#   CX2       : ön filtre olasılık uzayında + 2.5 (3B en yakın 300) → Chrono-X uzayı + 2.5'te en yakın 20
# Not: Chrono-X uzayı (ev/dep gol beklentisi + beraberlik) burada Dixon-Coles gol beklentisiyle yaklaşık kuruldu.
import os, re, sys, zlib, base64, time
import numpy as np

OUT = sys.argv[1] if len(sys.argv) > 1 else 'test_sonuc'
os.makedirs(OUT, exist_ok=True)
NTEST = int(os.environ.get('NTEST', 20000))
M_SHR = 30
t0 = time.time()
log = lambda *a: print(f'[{time.time()-t0:6.0f}s]', *a, flush=True)


def yukle():
    if os.environ.get('SENTETIK'):
        r = np.random.default_rng(3); n = 120000
        lh, la = r.uniform(.5, 2.6, n), r.uniform(.4, 1.9, n)
        S = np.c_[r.poisson(lh * .45), r.poisson(la * .45), np.zeros(n), np.zeros(n)].astype(np.int16)
        S[:, 2] = S[:, 0] + r.poisson(lh * .55); S[:, 3] = S[:, 1] + r.poisson(la * .55)
        ph = np.clip(.45 + .22 * (lh - la), .05, .9); pa = np.clip(.3 - .2 * (lh - la), .04, .9); pd = np.clip(1 - ph - pa, .1, .4)
        tot = (ph + pd + pa) / 1.06; pu = np.clip((lh + la) / 4.4, .15, .85)
        O = np.round(np.c_[tot / ph, tot / pd, tot / pa, 1 / (pu * 1.05), 1 / ((1 - pu) * 1.05)] * 100) / 100
        return O, S
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    from cryptography.hazmat.primitives import hashes
    html = open('index.html', encoding='utf-8').read()
    m = re.search(r"const KILIT=\{tuz:'([^']+)',it:(\d+),s:'([^']+)'\}", html)
    tuz, it, s = base64.b64decode(m.group(1)), int(m.group(2)), base64.b64decode(m.group(3))
    k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=tuz, iterations=it).derive(os.environ['PX_SIFRE'].encode())
    key = AESGCM(k).decrypt(s[:12], s[12:], None)
    b = open('ideal.bin', 'rb').read()
    ham = zlib.decompress(AESGCM(key).decrypt(b[:12], b[12:], None), -15)
    n = int(np.frombuffer(ham, np.uint32, 1, 0)[0])
    O = np.frombuffer(ham, np.uint16, 5 * n, 4).reshape(5, n).T.astype(np.float64) / 100
    S = np.frombuffer(ham, np.int8, 4 * n, 4 + 10 * n).reshape(n, 4).astype(np.int16)
    return O, S


O, S = yukle()
ok = (O > 1.01).all(1) & (S >= 0).all(1) & (S[:, 0] <= S[:, 2]) & (S[:, 1] <= S[:, 3])
O, S = O[ok], S[ok]
n = len(O)
log('maç', n)


def guc(o):  # power devig, satır başına (site guc)
    l = np.log(1 / o); c = np.ones(len(o))
    for _ in range(40):
        p = np.exp(l * c[:, None]); f = p.sum(1) - 1; fp = (p * l).sum(1)
        c = np.clip(c - f / fp, 1e-3, 200)
    p = np.exp(l * c[:, None]); return p / p.sum(1, keepdims=True)


def shin(o):
    q = 1 / o; B = q.sum(1, keepdims=True); lo = np.zeros(len(o)); hi = np.full(len(o), .5)
    for _ in range(30):
        z = ((lo + hi) / 2)[:, None]
        p = (np.sqrt(z * z + 4 * (1 - z) * q * q / B) - z) / (2 * (1 - z))
        kucuk = p.sum(1) < 1; hi = np.where(kucuk, (lo + hi) / 2, hi); lo = np.where(kucuk, lo, (lo + hi) / 2)
    return p / p.sum(1, keepdims=True)


P = guc(O[:, :3])
A1, A2 = np.log(P[:, 0] / P[:, 1]), np.log(P[:, 2] / P[:, 1])
PU = guc(O[:, 3:5])[:, 0]
LG = np.log(PU / (1 - PU))

# ---- Chrono-X uzayı (yaklaşık): Dixon-Coles gol beklentisi ızgarası → (log λh, log λa, logit pX)
from math import lgamma
g = np.exp(np.linspace(np.log(0.05), np.log(6), 170))
LH, LA = np.meshgrid(g, g, indexing='ij'); LH, LA = LH.ravel(), LA.ravel()
k13 = np.arange(13); lf = np.array([lgamma(i + 1) for i in k13])
ph = np.exp(-LH[:, None] + k13 * np.log(LH[:, None]) - lf); pa = np.exp(-LA[:, None] + k13 * np.log(LA[:, None]) - lf)
M = ph[:, :, None] * pa[:, None, :]; rho = -0.08
M[:, 0, 0] *= 1 - LH * LA * rho; M[:, 0, 1] *= 1 + LH * rho; M[:, 1, 0] *= 1 + LA * rho; M[:, 1, 1] *= 1 - rho
M = np.clip(M, 0, None); M /= M.sum((1, 2), keepdims=True)
ust = np.tril(np.ones((13, 13)), -1).astype(bool)
G1, G2 = M[:, ust].sum(1), M[:, ust.T].sum(1)
Bk = 200; best = np.full(Bk * Bk, 1e9); blh = np.zeros(Bk * Bk); bla = np.zeros(Bk * Bk); dolu = np.zeros(Bk * Bk, bool)
a, b = np.floor(G1 * Bk).astype(int), np.floor(G2 * Bk).astype(int)
v = (a < Bk) & (b < Bk)
for i in np.where(v)[0]:
    kk = a[i] * Bk + b[i]; d = (G1[i] * Bk - a[i] - .5) ** 2 + (G2[i] * Bk - b[i] - .5) ** 2
    if d < best[kk]: best[kk] = d; blh[kk] = LH[i]; bla[kk] = LA[i]; dolu[kk] = True
blh, bla, dolu = blh.reshape(Bk, Bk), bla.reshape(Bk, Bk), dolu.reshape(Bk, Bk)
for _ in range(80):
    if dolu.all(): break
    yeni = dolu.copy()
    for du, dv in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        kd = np.roll(dolu, (du, dv), (0, 1)); kh = np.roll(blh, (du, dv), (0, 1)); ka = np.roll(bla, (du, dv), (0, 1))
        al = ~yeni & kd; blh[al] = kh[al]; bla[al] = ka[al]; yeni |= al
    dolu = yeni
PS = shin(O[:, :3])
ia, ib = np.minimum(Bk - 1, (PS[:, 0] * Bk).astype(int)), np.minimum(Bk - 1, (PS[:, 2] * Bk).astype(int))
px = np.clip(PS[:, 1], 1e-4, 1 - 1e-4)
CX = np.c_[np.log(blh[ia, ib]), np.log(bla[ia, ib]), np.log(px / (1 - px))]
log('Chrono-X uzayı hazır')

# ---- hedefler
hh, ha, fh, fa = (S[:, i].astype(int) for i in range(4))
iy, ms = np.sign(hh - ha), np.sign(fh - fa)
BIN = {'İY/MS 2/1': (iy < 0) & (ms > 0), 'İY/MS 1/2': (iy > 0) & (ms < 0), '6+ gol': fh + fa >= 6, 'MS 2.5 Üst': fh + fa >= 3,
       'KG Var': (fh > 0) & (fa > 0), 'İY 1.5 Üst': hh + ha >= 2, 'İY 2-1/1-2/2-2': ((hh == 2) & (ha == 1)) | ((hh == 1) & (ha == 2)) | ((hh == 2) & (ha == 2))}
BN = list(BIN)
htft = (iy + 1) * 3 + (ms + 1)
msk = np.where((fh <= 6) & (fa <= 6), fh * 7 + fa, 49)
iyk = np.where((hh <= 3) & (ha <= 3), hh * 4 + ha, 16)
KAT = {'İY/MS 9lu': (htft, 9), 'MS skor': (msk, 50), 'İY skor': (iyk, 17)}
cols = [np.c_[tuple(BIN[k] for k in BN)].astype(np.float32)]
ofs = {}; c0 = len(BN)
for ad, (c, K) in KAT.items():
    oh = np.zeros((n, K), np.float32); oh[np.arange(n), c] = 1; cols.append(oh); ofs[ad] = (c0, K); c0 += K
E = np.hstack(cols)

rng = np.random.default_rng(11)
perm = rng.permutation(n); te, tr = np.sort(perm[:NTEST]), np.sort(perm[NTEST:])
Etr = E[tr]; base = Etr.mean(0)
log('eğitim', len(tr), 'test', len(te))


def v3(F, K=1500, chunk=24):
    Ftr, Fte = F[tr], F[te]; out = np.zeros((len(te), E.shape[1]), np.float32); ne = np.zeros(len(te))
    for s in range(0, len(te), chunk):
        q = Fte[s:s + chunk]
        d2 = np.zeros((len(q), len(Ftr)))
        for j in range(F.shape[1]): d2 += (Ftr[None, :, j] - q[:, j, None]) ** 2
        kth = np.partition(d2, K - 1, axis=1)[:, K - 1]
        sig = np.maximum(0.7 * np.sqrt(kth), 0.004)
        w = np.exp(-d2 / (2 * sig[:, None] ** 2))
        sw, sq = w.sum(1), (w * w).sum(1)
        out[s:s + chunk] = (w.astype(np.float32) @ Etr) / sw[:, None]
        ne[s:s + chunk] = sw * sw / sq
        if s % (chunk * 200) == 0: log('  v3', s)
    return (ne[:, None] * out + M_SHR * base) / (ne[:, None] + M_SHR)


def liste_tahmin(sec):  # sec: test başına seçilen eğitim indeksleri (liste)
    out = np.zeros((len(te), E.shape[1]), np.float32)
    for i, ix in enumerate(sec):
        out[i] = (Etr[ix].sum(0) + M_SHR * base) / (len(ix) + M_SHR)
    return out


def v2filtre(o1, ox, o2):
    fav = min(o1, o2); ev = o1 < o2
    ana = 0.05 if fav <= 1.45 else fav * 0.06 if fav <= 2 else fav * 0.08 if fav <= 3 else fav * 0.10
    if ev: f1 = ana; f2 = o2 * 0.10 if o2 > 3 else o2 * 0.08
    else: f2 = ana; f1 = o1 * 0.10 if o1 > 3 else o1 * 0.08
    fd = ox * 0.08 if ox <= 3.4 else ox * 0.12
    return round(f1, 2), round(fd, 2), round(f2, 2)


Otr = O[tr]; srt = np.argsort(Otr[:, 0], kind='stable'); o1s = Otr[srt, 0]
CXtr = CX[tr]


def cx0():
    sec = []
    for t in te:
        o1, ox, o2 = O[t, :3]; f1, fd, f2 = v2filtre(o1, ox, o2); c = 1.0; e = 1e-9
        for gnis in range(4):
            lo, hi = np.searchsorted(o1s, o1 - f1 * c - e, 'left'), np.searchsorted(o1s, o1 + f1 * c + e, 'right')
            cand = srt[lo:hi]; oo = Otr[cand]
            idx = cand[(np.abs(oo[:, 1] - ox) <= fd * c + e) & (np.abs(oo[:, 2] - o2) <= f2 * c + e)]
            if len(idx) >= 8 or gnis == 3: break
            c *= 1.5
        if not len(idx): sec.append(np.array([], int)); continue
        d = ((CXtr[idx] - CX[t]) ** 2).sum(1)
        h = len(idx); k = h if h < 15 else 15
        if h >= 45: k = 20
        sec.append(idx[np.argsort(d, kind='stable')[:k]])
    return sec


def cx_olas(Fpre, Fsir, pool=300, k=20, chunk=64):
    sec = []; Ftr, Fte = Fpre[tr], Fpre[te]
    for s in range(0, len(te), chunk):
        q = Fte[s:s + chunk]; d2 = np.zeros((len(q), len(Ftr)))
        for j in range(Fpre.shape[1]): d2 += (Ftr[None, :, j] - q[:, j, None]) ** 2
        cand = np.argpartition(d2, pool, axis=1)[:, :pool]
        for r in range(len(q)):
            c = cand[r]; d = ((Fsir[tr][c] - Fsir[te[s + r]]) ** 2).sum(1)
            sec.append(c[np.argsort(d, kind='stable')[:k]])
    return sec


sd = lambda x: x[tr].std()
ALR = np.c_[A1, A2]
olc = (sd(A1) + sd(A2)) / 2
ALR3 = np.c_[A1, A2, LG * olc / sd(LG)]
cxo = CX[tr].std(0).mean()
CX4 = np.c_[CX, LG * cxo / sd(LG)]
# Üst ve Alt ayrı ayrı (marj dahil ham oranların logu), her biri ALR / CX ölçeğine getirilmiş
LU, LA_ = np.log(O[:, 3]), np.log(O[:, 4])
ALR4 = np.c_[A1, A2, LU * olc / sd(LU), LA_ * olc / sd(LA_)]
CX5 = np.c_[CX, LU * cxo / sd(LU), LA_ * cxo / sd(LA_)]

TAH = {}
log('V3'); TAH['V3 (1X2)'] = v3(ALR)
log('V3+2.5'); TAH['V3 + 2.5'] = v3(ALR3)
log('CX0'); TAH['CX0 ham bant (bugün)'] = liste_tahmin(cx0())
log('V3+UA'); TAH['V3 + Üst + Alt'] = v3(ALR4)
log('CX2'); TAH['CX2 olasılık + 2.5'] = liste_tahmin(cx_olas(ALR3, CX4))
log('CX3'); TAH['CX3 olas. + Üst + Alt'] = liste_tahmin(cx_olas(ALR4, CX5))

# ---- değerlendirme
Ete = E[te]
B = rng.integers(0, len(te), size=(400, len(te)))
def ga(f):
    m = f[B].mean(1); lo, hi = np.percentile(m, [2.5, 97.5]); return f.mean(), lo, hi
def isaret(lo, hi): return ' ✔ anlamlı iyi' if hi < 0 else (' ✘ anlamlı kötü' if lo > 0 else '')

CIFT = [('V3 + 2.5', 'V3 (1X2)'), ('V3 + Üst + Alt', 'V3 (1X2)'), ('V3 + Üst + Alt', 'V3 + 2.5'), ('CX3 olas. + Üst + Alt', 'CX0 ham bant (bugün)'), ('CX3 olas. + Üst + Alt', 'CX2 olasılık + 2.5')]
R = [f'1X2 + 2.5 Alt/Üst testi — İdeal arşivi (Bet365 açılış), {n:,} maç; test {len(te):,} rastgele maç, havuz {len(tr):,}',
     'Küçük Brier/log-loss = iyi. "fark" = yeni yöntem - eski yöntem (negatif = yeni daha iyi), [%95 güven aralığı].',
     'ilk%5/ilk%10 = o olay için en yüksek tahmin verilen maçlarda gerçekleşme oranı (Radar mantığı).', '']
for j, ad in enumerate(BN):
    y = Ete[:, j]; R.append(f'--- {ad}  (genel oran %{100*base[j]:.2f})')
    R.append(f'{"yöntem":24s} {"Brier":>9s} {"tabana göre":>11s} {"ilk%5":>7s} {"ilk%10":>7s}')
    los = {}
    for m, p in TAH.items():
        pj = p[:, j]; l = (pj - y) ** 2; los[m] = l; o = np.argsort(-pj, kind='stable')
        R.append(f'{m:25s} {l.mean():9.5f} {100*(1-l.mean()/((base[j]-y)**2).mean()):+10.2f}% {100*y[o[:len(o)//20]].mean():6.2f}% {100*y[o[:len(o)//10]].mean():6.2f}%')
    for a_, b_ in CIFT:
        f, lo, hi = ga(los[a_] - los[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.6f} [{lo:+.6f},{hi:+.6f}]{isaret(lo, hi)}')
    R.append('')
for ad, (o0, K) in ofs.items():
    c = KAT[ad][0][te]; R.append(f'--- {ad}  (taban log-loss {-np.log(base[o0:o0+K][c]).mean():.4f})')
    R.append(f'{"yöntem":24s} {"log-loss":>9s} {"ilk-1":>7s} {"ilk-3":>7s}')
    los = {}
    for m, p in TAH.items():
        q = p[:, o0:o0 + K]; q = q / q.sum(1, keepdims=True); l = -np.log(q[np.arange(len(c)), c]); los[m] = l
        top = np.argsort(-q, 1, kind='stable')
        R.append(f'{m:25s} {l.mean():9.5f} {100*(top[:,0]==c).mean():6.2f}% {100*(top[:,:3]==c[:,None]).any(1).mean():6.2f}%')
    for a_, b_ in CIFT:
        f, lo, hi = ga(los[a_] - los[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.5f} [{lo:+.5f},{hi:+.5f}]{isaret(lo, hi)}')
    R.append('')
open(f'{OUT}/oran25_ust_alt.txt', 'w').write('\n'.join(R))
print('\n'.join(R)); log('bitti')
