# Seçki: Chrono-X yerine V3 Plus (sabah) + V3 kapanış onayı — eşik seçimi ve karşılaştırma
# Bet365 açılış arşivi (D) + 2.5 açılış (v25.bin) + kapanış farkları (oa.bin). Havuz: 2015-01 .. 2024-06, test: 2024-07 sonrası.
# Seçim ölçüsü "kat" = yöntemin olasılığı / havuz genel oranı (Seçki'deki gibi). V3 Plus eşiği, Chrono-X'in seçtiği maç sayısına
# eşitlenir (sonuca bakmadan) → aynı hacimde hangisi daha isabetli?
import os, re, sys, zlib, base64, json, subprocess, math
import numpy as np
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
html = open('index.html', encoding='utf-8').read()
m = re.search(r"const KILIT=\{tuz:'([^']+)',it:(\d+),s:'([^']+)'\}", html)
tuz, it, s = base64.b64decode(m.group(1)), int(m.group(2)), base64.b64decode(m.group(3))
KEY = AESGCM(PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=tuz, iterations=it).derive(os.environ['PX_SIFRE'].encode())).decrypt(s[:12], s[12:], None)
coz = lambda b: zlib.decompress(AESGCM(KEY).decrypt(b[:12], b[12:], None), -15)
N = int(re.search(r'const N=(\d+)', html).group(1))
raw = coz(base64.b64decode(re.search(r'const N=\d+,DB="([^"]+)"', html).group(1)))
u = np.frombuffer(raw, np.uint16, 5 * N, 0).reshape(5, N); DT = u[3].astype(np.int64)
SD = np.frombuffer(raw, np.int8, 4 * N, 10 * N).reshape(4, N).T.astype(int)
O = u[:3].T.astype(float) / 100
U = np.frombuffer(coz(open('v25.bin', 'rb').read()), np.uint16).reshape(2, N).T.astype(float) / 100
dl = np.frombuffer(coz(open('oa.bin', 'rb').read()), np.int16).reshape(N, 3).astype(float)
K = O + dl / 100
ok = (O > 1.01).all(1) & (SD >= 0).all(1) & (DT >= 16436) & (O[:, [0, 2]].min(1) >= 1.10)
okU = ok & (U > 1.01).all(1); okK = ok & (dl[:, 0] != -32768) & (K > 1.01).all(1)
KES = 19905  # 2024-07-01 (gün)
def guc(o):
    l = np.log(1 / o); c = np.ones(len(o))
    for _ in range(40):
        p = np.exp(l * c[:, None]); f = p.sum(1) - 1; c = np.clip(c - f / (p * l).sum(1), 1e-3, 200)
    p = np.exp(l * c[:, None]); return p / p.sum(1, keepdims=True)
def alr(o): p = guc(o); return np.c_[np.log(p[:, 0] / p[:, 1]), np.log(p[:, 2] / p[:, 1])]
hh, ha, fh, fa = SD.T; iy, ms = np.sign(hh - ha), np.sign(fh - fa)
Y = np.c_[(fh + fa) >= 6, (iy < 0) & (ms > 0), (iy > 0) & (ms < 0)].astype(np.float32); HED = ['alti', 't21', 't12']; ADI = {'alti': '6+ gol', 't21': 'İY/MS 2/1', 't12': 'İY/MS 1/2'}
tmax = DT.max(); Z = 0.5 ** ((tmax - DT) / 365.25 / 8)
rng = np.random.default_rng(9)
test = np.where(okU & okK & (DT >= KES))[0]; test = np.sort(rng.choice(test, min(20000, len(test)), replace=False))
print('test', len(test))
def kernel(F, havuz, q, KK=1500, chunk=24):
    Fp, Fq, Zp, Yp = F[havuz], q, Z[havuz], Y[havuz]; out = np.zeros((len(q), 3)); gen = Yp.mean(0)
    for s0 in range(0, len(q), chunk):
        b = Fq[s0:s0 + chunk]; d2 = np.zeros((len(b), len(Fp)))
        for j in range(F.shape[1]): d2 += (Fp[None, :, j] - b[:, j, None]) ** 2
        kth = np.partition(d2, KK - 1, axis=1)[:, KK - 1]; sig = np.maximum(0.7 * np.sqrt(kth), 0.004)
        w = np.exp(-d2 / (2 * sig[:, None] ** 2)) * Zp[None, :]
        out[s0:s0 + chunk] = (w @ Yp) / w.sum(1, keepdims=True)
    return out / gen, gen
A_ac = np.zeros((N, 2)); A_ac[ok] = alr(O[ok])
A_kp = np.zeros((N, 2)); A_kp[okK] = alr(K[okK])
PU = np.zeros(N); PU[okU] = guc(U[okU])[:, 0]; LG = np.log(np.clip(PU, 1e-6, 1 - 1e-6) / np.clip(1 - PU, 1e-6, 1))
hv = np.where(ok & (DT < KES))[0]; hvU = np.where(okU & (DT < KES))[0]; hvK = np.where(okK & (DT < KES))[0]
olc = (A_ac[hvU, 0].std() + A_ac[hvU, 1].std()) / 2; L3 = LG * olc / LG[hvU].std()
F_plus = np.c_[A_ac, L3]
print('V3 Plus (sabah)', flush=True); KP_, _ = kernel(F_plus, hvU, F_plus[test])
print('V3 (sabah)', flush=True); KV_, _ = kernel(A_ac, hv, A_ac[test])
print('V3 kapanış', flush=True); KK_, _ = kernel(A_kp, hvK, A_kp[test])
# Chrono-X kat (sitedeki kodla)
json.dump({'ac': O[test].round(2).tolist(), 'kp': K[test].round(2).tolist()}, open('/tmp/sk_in.json', 'w'))
subprocess.run(['node', 'veri/chrono_kat.mjs', '/tmp/sk_in.json', '/tmp/sk_out.json'], check=True)
CX = json.load(open('/tmp/sk_out.json')); CXa, CXk, ESIK = np.array(CX['ac']), np.array(CX['kp']), CX['esik']
y = Y[test]; n = len(test)
def wil(h, t, z=1.96):
    if t == 0: return 0
    p = h / t; return (p + z * z / (2 * t) - z * math.sqrt(p * (1 - p) / t + z * z / (4 * t * t))) / (1 + z * z / t)
R = [f'Seçki testi — Bet365 arşivi, test {n:,} maç (2024-07 sonrası, rastgele örnek), havuz 2015-01..2024-06',
     'kat = olasılık / genel oran. Chrono-X: sitedeki eşikler. V3 Plus / V3: aynı sayıda maç seçecek eşik (sonuca bakmadan).', '']
oneri = {'sabah': {}, 'kapanis': {}, 'sabahV3': {}}
for j, h in enumerate(HED):
    yy = y[:, j]; R.append(f'--- {ADI[h]} (test genel %{100*yy.mean():.2f})')
    cs = CXa[:, j] >= ESIK['sabah'][h]; ck = cs & (CXk[:, j] >= ESIK['kapanis'][h]); ns, nk = int(cs.sum()), int(ck.sum())
    R.append(f'  Chrono-X sabah : {ns} maç (%{100*ns/n:.1f}) → isabet %{100*yy[cs].mean():.2f} (alt sınır %{100*wil(yy[cs].sum(), ns):.2f})')
    R.append(f'  Chrono-X onaylı: {nk} maç → isabet %{100*yy[ck].mean():.2f}')
    for ad, KX, key in (('V3 Plus sabah', KP_, 'sabah'), ('V3 sabah (diğer bürolar)', KV_, 'sabahV3')):
        e = np.sort(KX[:, j])[::-1][max(ns - 1, 0)]; sel = KX[:, j] >= e; oneri[key][h] = round(float(e), 3)
        R.append(f'  {ad:24s}: eşik kat ≥ {e:.3f} → {int(sel.sum())} maç → isabet %{100*yy[sel].mean():.2f} (alt sınır %{100*wil(yy[sel].sum(), sel.sum()):.2f})')
        if key == 'sabah':
            selP = sel
            # kapanış onayı: V3 kapanış kat eşiği, Chrono-X onay oranına eşitlenir (sabah seçilenlerin içinde)
            oran = nk / max(ns, 1); kk = KK_[selP, j]; ek = np.sort(kk)[::-1][max(int(round(oran * selP.sum())) - 1, 0)] if selP.sum() else 9
            onay = selP & (KK_[:, j] >= ek); oneri['kapanis'][h] = round(float(ek), 3)
            R.append(f'  V3 Plus + V3 kapanış onayı : kapanış kat ≥ {ek:.3f} → {int(onay.sum())} maç → isabet %{100*yy[onay].mean():.2f} · elenen {int((selP & ~onay).sum())} maçta %{100*yy[selP & ~onay].mean() if (selP & ~onay).sum() else 0:.2f}')
    # eşik tablosu (V3 Plus sabah)
    R.append('  V3 Plus eşik tablosu (kat → maç / isabet):  ' + ' · '.join(f'{t:.1f}: {int((KP_[:, j] >= t).sum())}/%{100*yy[KP_[:, j] >= t].mean():.1f}' for t in np.arange(1.2, 3.21, 0.2) if (KP_[:, j] >= t).sum() >= 20))
    R.append('')
R.append('ÖNERİLEN EŞİKLER (site için): ' + json.dumps(oneri, ensure_ascii=False))
os.makedirs('test_sonuc', exist_ok=True); open('test_sonuc/secki_test.txt', 'w').write('\n'.join(R)); print('\n'.join(R))
