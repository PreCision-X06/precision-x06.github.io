# V3 + Chrono-X birleşim testi (ortak kısım oran25_backtest.py ile aynı)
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



import json, subprocess
sd = lambda x: x[tr].std()
ALR = np.c_[A1, A2]; olc = (sd(A1) + sd(A2)) / 2
ALR3 = np.c_[A1, A2, LG * olc / sd(LG)]
json.dump(O[te, :3].round(2).tolist(), open('/tmp/cx_in.json', 'w'))
log('Chrono-X modeli (node)')
subprocess.run(['node', 'veri/chrono_toplu.mjs', '/tmp/cx_in.json', '/tmp/cx_out.json'], check=True)
CXP = np.array(json.load(open('/tmp/cx_out.json')), np.float64)
assert CXP.shape == (len(te), E.shape[1]), CXP.shape
log('V3'); V = v3(ALR).astype(np.float64)
log('V3+2.5'); V25 = v3(ALR3).astype(np.float64)
Ete = E[te].astype(np.float64)
# Chrono-X kategorik dağılımları normalize (ızgara kesimi)
for ad, (o0, K) in ofs.items():
    CXP[:, o0:o0+K] = np.clip(CXP[:, o0:o0+K], 1e-6, None); CXP[:, o0:o0+K] /= CXP[:, o0:o0+K].sum(1, keepdims=True)
CXP[:, :len(BN)] = np.clip(CXP[:, :len(BN)], 1e-5, 1 - 1e-5)

yar = np.zeros(len(te), bool); yar[rng.permutation(len(te))[:len(te)//2]] = True
WG = np.round(np.arange(0, 1.01, 0.1), 1)
def kayip_bin(p, y): return (p - y) ** 2
def kayip_kat(p, c): return -np.log(np.clip(p[np.arange(len(c)), c], 1e-9, None))
def karistir(A, Bm, kayipf, hedef):  # çapraz: w bir yarıda seçilir, öbür yarıda uygulanır
    out = np.zeros(len(te)); ws = []
    for m in (yar, ~yar):
        best = min(WG, key=lambda w: kayipf(w * A[m] + (1 - w) * Bm[m], hedef[m]).mean()); ws.append(best)
        out[~m] = kayipf(best * A[~m] + (1 - best) * Bm[~m], hedef[~m])
    return out, ws
B = rng.integers(0, len(te), size=(400, len(te)))
def ga(f):
    m = f[B].mean(1); lo, hi = np.percentile(m, [2.5, 97.5]); return f.mean(), lo, hi
def isr(lo, hi): return ' ✔ anlamlı iyi' if hi < 0 else (' ✘ anlamlı kötü' if lo > 0 else '')
R = [f'V3 + Chrono-X birleşim testi — İdeal arşivi, {n:,} maç; test {len(te):,} rastgele maç (havuz {len(tr):,})',
     'Karışım = w*V3 + (1-w)*Chrono-X; w her hedef için testin bir yarısında seçilir, öbür yarısında ölçülür (çapraz).',
     'Küçük Brier/log-loss = iyi. ilk%5/%10 = en yüksek tahminli maçlarda gerçekleşme oranı.',
     'Not: Chrono-X kalibrasyonu Bet365 açılış arşivinde eğitildi; bu arşivle örtüşebilir, yani Chrono-X burada biraz avantajlı olabilir.', '']
YT = {'V3 (1X2)': V, 'V3 + 2.5': V25, 'Chrono-X': CXP}
for j, ad in enumerate(BN):
    y = Ete[:, j]; R.append(f'--- {ad}  (genel oran %{100*base[j]:.2f})')
    R.append(f'{"yöntem":26s} {"Brier":>9s} {"tabana göre":>11s} {"ilk%5":>7s} {"ilk%10":>7s}  w(V3 payı)')
    L = {}; P = {}
    for m, Pm in YT.items(): P[m] = Pm[:, j]; L[m] = kayip_bin(P[m], y)
    for a_ in ('V3 (1X2)', 'V3 + 2.5'):
        l, ws = karistir(P[a_], P['Chrono-X'], kayip_bin, y); L[a_ + ' + Chrono-X'] = l
        # sıralama için karışım tahmini (iki yarının w ortalaması)
        w = np.where(yar, ws[1], ws[0]); P[a_ + ' + Chrono-X'] = w * P[a_] + (1 - w) * P['Chrono-X']; P[a_ + ' + Chrono-X', 'w'] = [float(x) for x in ws]
    bb = ((base[j] - y) ** 2).mean()
    for m in L:
        o = np.argsort(-P[m], kind='stable'); wtxt = str(P.get((m, 'w'), ''))
        R.append(f'{m:26s} {L[m].mean():9.5f} {100*(1-L[m].mean()/bb):+10.2f}% {100*y[o[:len(o)//20]].mean():6.2f}% {100*y[o[:len(o)//10]].mean():6.2f}%  {wtxt}')
    for a_, b_ in [('Chrono-X', 'V3 (1X2)'), ('V3 (1X2) + Chrono-X', 'V3 (1X2)'), ('V3 (1X2) + Chrono-X', 'Chrono-X'), ('V3 + 2.5 + Chrono-X', 'V3 + 2.5'), ('V3 + 2.5 + Chrono-X', 'Chrono-X')]:
        f, lo, hi = ga(L[a_] - L[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.6f} [{lo:+.6f},{hi:+.6f}]{isr(lo, hi)}')
    R.append('')
for ad, (o0, K) in ofs.items():
    c = KAT[ad][0][te]; R.append(f'--- {ad}  (taban log-loss {-np.log(base[o0:o0+K][c]).mean():.4f})')
    R.append(f'{"yöntem":26s} {"log-loss":>9s} {"ilk-1":>7s} {"ilk-3":>7s}  w(V3 payı)')
    L = {}; P = {}
    for m, Pm in YT.items():
        q = Pm[:, o0:o0+K].astype(np.float64); q = q / q.sum(1, keepdims=True); P[m] = q; L[m] = kayip_kat(q, c)
    for a_ in ('V3 (1X2)', 'V3 + 2.5'):
        l, ws = karistir(P[a_], P['Chrono-X'], kayip_kat, c); L[a_ + ' + Chrono-X'] = l
        w = np.where(yar, ws[1], ws[0])[:, None]; P[a_ + ' + Chrono-X'] = w * P[a_] + (1 - w) * P['Chrono-X']; P[a_ + ' + Chrono-X', 'w'] = [float(x) for x in ws]
    for m in L:
        top = np.argsort(-P[m], 1, kind='stable')
        R.append(f'{m:26s} {L[m].mean():9.5f} {100*(top[:,0]==c).mean():6.2f}% {100*(top[:,:3]==c[:,None]).any(1).mean():6.2f}%  {P.get((m, "w"), "")}')
    for a_, b_ in [('Chrono-X', 'V3 (1X2)'), ('V3 (1X2) + Chrono-X', 'V3 (1X2)'), ('V3 (1X2) + Chrono-X', 'Chrono-X'), ('V3 + 2.5 + Chrono-X', 'V3 + 2.5'), ('V3 + 2.5 + Chrono-X', 'Chrono-X')]:
        f, lo, hi = ga(L[a_] - L[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.5f} [{lo:+.5f},{hi:+.5f}]{isr(lo, hi)}')
    R.append('')
open(f'{OUT}/birlesim.txt', 'w').write('\n'.join(R)); print('\n'.join(R)); log('bitti')
