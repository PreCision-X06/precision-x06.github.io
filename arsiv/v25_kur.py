# V3 Plus / Prx için 2.5 açılış arşivi: İdeal arşivindeki (b365_Alt_Ust) 2.5 Üst/Alt açılış oranlarını
# sitenin Bet365 açılış arşivine (D, index.html'de gömülü) bağlar → şifreli v25.bin
# Eşleme anahtarı: açılış 1/X/2 + İY/MS skor. Aynı anahtarlı maçlar grup içinde sırayla eşlenir
# (aynı oran + aynı skorlu maçlarda 2.5 oranı birbirine çok yakındır).
# v25.bin içeriği (deflate-raw + AES-GCM, sitedeki diğer arşivlerle aynı): Uint16 Üst[N] + Uint16 Alt[N] (x100, 0 = yok)
# Ayrıca (isteğe bağlı, --test) Prx / Panorama / V3 / V3 Plus backtesti: test_sonuc/prx.txt
import os, re, sys, zlib, base64, collections
import numpy as np
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

html = open('index.html', encoding='utf-8').read()
m = re.search(r"const KILIT=\{tuz:'([^']+)',it:(\d+),s:'([^']+)'\}", html)
tuz, it, s = base64.b64decode(m.group(1)), int(m.group(2)), base64.b64decode(m.group(3))
k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=tuz, iterations=it).derive(os.environ['PX_SIFRE'].encode())
KEY = AESGCM(k).decrypt(s[:12], s[12:], None)
coz = lambda b: zlib.decompress(AESGCM(KEY).decrypt(b[:12], b[12:], None), -15)
def sifrele(veri):
    c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(veri) + c.flush()
    iv = os.urandom(12); return iv + AESGCM(KEY).encrypt(iv, z, None)

N = int(re.search(r'const N=(\d+)', html).group(1))
raw = coz(base64.b64decode(re.search(r'const N=\d+,DB="([^"]+)"', html).group(1)))
u = np.frombuffer(raw, np.uint16, 5 * N, 0).reshape(5, N)
D1, DX, D2, DT = u[0], u[1], u[2], u[3]
SD = np.frombuffer(raw, np.int8, 4 * N, 10 * N).reshape(4, N).T  # İY ev, İY dep, MS ev, MS dep

ham = coz(open('ideal.bin', 'rb').read())
nI = int(np.frombuffer(ham, np.uint32, 1, 0)[0])
OI = np.frombuffer(ham, np.uint16, 5 * nI, 4).reshape(5, nI)
SI = np.frombuffer(ham, np.int8, 4 * nI, 4 + 10 * nI).reshape(nI, 4)

grupI = collections.defaultdict(list)
for i, kk in enumerate(zip(OI[0].tolist(), OI[1].tolist(), OI[2].tolist(), *(SI[:, j].tolist() for j in range(4)))):
    if OI[3, i] > 100 and OI[4, i] > 100: grupI[kk].append(i)
U = np.zeros((2, N), np.uint16)
for i, kk in enumerate(zip(D1.tolist(), DX.tolist(), D2.tolist(), *(SD[:, j].tolist() for j in range(4)))):
    g = grupI.get(kk)
    if g:
        j = g.pop(0); U[0, i], U[1, i] = OI[3, j], OI[4, j]
dolu = int((U[0] > 0).sum())
print(f'D {N} maç, 2.5 bağlanan {dolu} (%{100*dolu/N:.1f})')
open('v25.bin', 'wb').write(sifrele(U.tobytes()))
os.makedirs('test_sonuc', exist_ok=True)
open('test_sonuc/v25_ozet.txt', 'w').write(f'D {N} maç, 2.5 açılış bağlanan {dolu} (%{100*dolu/N:.1f})\n')
if '--test' not in sys.argv: sys.exit()

# ---------------- Prx backtesti ----------------
dl = np.frombuffer(coz(open('oa.bin', 'rb').read()), np.int16).reshape(N, 3).astype(np.float64)
O = np.c_[D1, DX, D2].astype(np.float64) / 100
K = O + dl / 100
ok = (dl[:, 0] != -32768) & (U[0] > 100) & (U[1] > 100) & (O > 1.01).all(1) & (K > 1.01).all(1) & (DT >= 16436) & (SD >= 0).all(1)
print('Prx için uygun maç', int(ok.sum()))
def guc(o):
    l = np.log(1 / o); c = np.ones(len(o))
    for _ in range(40):
        p = np.exp(l * c[:, None]); f = p.sum(1) - 1; fp = (p * l).sum(1); c = np.clip(c - f / fp, 1e-3, 200)
    p = np.exp(l * c[:, None]); return p / p.sum(1, keepdims=True)
ix = np.where(ok)[0]
P, PK = guc(O[ix]), guc(K[ix])
A1, A2 = np.log(P[:, 0] / P[:, 1]), np.log(P[:, 2] / P[:, 1])
H1, H2 = np.log(PK[:, 0] / PK[:, 1]) - A1, np.log(PK[:, 2] / PK[:, 1]) - A2
PU = guc(U[:, ix].T.astype(np.float64) / 100)[:, 0]; LG = np.log(PU / (1 - PU))
t = DT[ix].astype(np.float64); Z = 0.5 ** ((t.max() - t) / 365.25 / 8)
S = SD[ix].astype(int); hh, ha, fh, fa = S.T
iy, ms = np.sign(hh - ha), np.sign(fh - fa)
BIN = {'İY/MS 2/1': (iy < 0) & (ms > 0), 'İY/MS 1/2': (iy > 0) & (ms < 0), '6+ gol': fh + fa >= 6, 'MS 2.5 Üst': fh + fa >= 3,
       'KG Var': (fh > 0) & (fa > 0), 'İY 1.5 Üst': hh + ha >= 2, 'MS 1': ms > 0, 'MS X': ms == 0, 'MS 2': ms < 0}
BN = list(BIN)
htft = (iy + 1) * 3 + (ms + 1); msk = np.where((fh <= 6) & (fa <= 6), fh * 7 + fa, 49); iyk = np.where((hh <= 3) & (ha <= 3), hh * 4 + ha, 16)
KAT = {'İY/MS 9lu': (htft, 9), 'MS skor': (msk, 50), 'İY skor': (iyk, 17)}
n = len(ix); cols = [np.c_[tuple(BIN[b] for b in BN)].astype(np.float32)]; ofs = {}; c0 = len(BN)
for ad, (c, KK) in KAT.items():
    oh = np.zeros((n, KK), np.float32); oh[np.arange(n), c] = 1; cols.append(oh); ofs[ad] = (c0, KK); c0 += KK
E = np.hstack(cols)
rng = np.random.default_rng(5); perm = rng.permutation(n); te, tr = np.sort(perm[:20000]), np.sort(perm[20000:])
Etr = E[tr]; base = Etr.mean(0); Ztr = Z[tr]
sd = lambda x: x[tr].std(); olc = (sd(A1) + sd(A2)) / 2; L3 = LG * olc / sd(LG); W = 3.5
F = {'V3 (açılış 1X2)': np.c_[A1, A2], 'V3 Plus (açılış 1X2+2.5)': np.c_[A1, A2, L3],
     'Panorama (açılış+kapanış 1X2)': np.c_[A1, A2, W * H1, W * H2], 'Prx (Panorama + açılış 2.5)': np.c_[A1, A2, W * H1, W * H2, L3]}
def v3(Fm, KK=1500, chunk=24):
    Ftr, Fte = Fm[tr], Fm[te]; out = np.zeros((len(te), E.shape[1]), np.float32); ne = np.zeros(len(te))
    for s0 in range(0, len(te), chunk):
        q = Fte[s0:s0 + chunk]; d2 = np.zeros((len(q), len(Ftr)))
        for j in range(Fm.shape[1]): d2 += (Ftr[None, :, j] - q[:, j, None]) ** 2
        kth = np.partition(d2, KK - 1, axis=1)[:, KK - 1]; sig = np.maximum(0.7 * np.sqrt(kth), 0.004)
        w = np.exp(-d2 / (2 * sig[:, None] ** 2)) * Ztr[None, :]; sw, sq = w.sum(1), (w * w).sum(1)
        out[s0:s0 + chunk] = (w.astype(np.float32) @ Etr) / sw[:, None]; ne[s0:s0 + chunk] = sw * sw / sq
    return (ne[:, None] * out + 30 * base) / (ne[:, None] + 30)
TAH = {}
for ad, Fm in F.items(): print('kernel', ad, flush=True); TAH[ad] = v3(Fm)
Ete = E[te]; Bt = rng.integers(0, len(te), size=(400, len(te)))
def ga(f):
    mm = f[Bt].mean(1); lo, hi = np.percentile(mm, [2.5, 97.5]); return f.mean(), lo, hi
isr = lambda lo, hi: ' ✔ anlamlı iyi' if hi < 0 else (' ✘ anlamlı kötü' if lo > 0 else '')
ad = list(F)
CIFT = [(ad[1], ad[0]), (ad[3], ad[2]), (ad[2], ad[0]), (ad[3], ad[1])]
R = [f'Prx testi — Bet365 açılış arşivi (2015+), açılış+kapanış 1X2 ve açılış 2.5 olan {n:,} maç; test {len(te):,} rastgele maç',
     'Hepsi aynı çekirdek (V3: Gauss, HAVUZ_K=1500, zaman ağırlığı 8 yıl yarı ömür, m=30 yumuşatma). Küçük Brier/log-loss = iyi.', '']
for j, b in enumerate(BN):
    y = Ete[:, j]; R.append(f'--- {b}  (genel %{100*base[j]:.2f})'); R.append(f'{"yöntem":32s} {"Brier":>9s} {"tabana göre":>11s} {"ilk%5":>7s} {"ilk%10":>7s}')
    L = {}
    for mth, p in TAH.items():
        pj = p[:, j]; l = (pj - y) ** 2; L[mth] = l; o = np.argsort(-pj, kind='stable')
        R.append(f'{mth:32s} {l.mean():9.5f} {100*(1-l.mean()/((base[j]-y)**2).mean()):+10.2f}% {100*y[o[:len(o)//20]].mean():6.2f}% {100*y[o[:len(o)//10]].mean():6.2f}%')
    for a_, b_ in CIFT:
        f, lo, hi = ga(L[a_] - L[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.6f} [{lo:+.6f},{hi:+.6f}]{isr(lo, hi)}')
    R.append('')
for b, (o0, KK) in ofs.items():
    c = KAT[b][0][te]; R.append(f'--- {b}'); R.append(f'{"yöntem":32s} {"log-loss":>9s} {"ilk-1":>7s} {"ilk-3":>7s}'); L = {}
    for mth, p in TAH.items():
        q = p[:, o0:o0 + KK].astype(np.float64); q /= q.sum(1, keepdims=True); l = -np.log(q[np.arange(len(c)), c]); L[mth] = l
        top = np.argsort(-q, 1, kind='stable'); R.append(f'{mth:32s} {l.mean():9.5f} {100*(top[:,0]==c).mean():6.2f}% {100*(top[:,:3]==c[:,None]).any(1).mean():6.2f}%')
    for a_, b_ in CIFT:
        f, lo, hi = ga(L[a_] - L[b_]); R.append(f'   fark {a_} vs {b_}: {f:+.5f} [{lo:+.5f},{hi:+.5f}]{isr(lo, hi)}')
    R.append('')
open('test_sonuc/prx.txt', 'w').write('\n'.join(R)); print('\n'.join(R))
