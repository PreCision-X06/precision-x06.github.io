# Devre arası sinyali testi: maç öncesi oran + devre skoru biliniyorken, İLK YARI İSTATİSTİKLERİ
# 2. yarı golünü / MS 2.5 Üst'ü daha iyi tahmin ettiriyor mu?
# A: oran (Bet365 açılış 1X2 + 2.5) + devre skoru   B: A + ilk yarı şut/isabetli şut/korner/kırmızı kart   C: B + xG/büyük fırsat/ceza sahası (xG olan liglerde)
# 5 katlı çapraz doğrulama (lojistik regresyon), aynı maçlarda karşılaştırma, bootstrap %95 GA.
import json, sys, math
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import KFold
from sklearn.metrics import roc_auc_score

R = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
R = [r for r in R if r.get('ac') and r.get('au') and min(r['ac']) > 1.01 and min(r['au']) > 1.01]
print('maç (oranlı + İY istatistikli):', len(R))

def guc(o):
    l = np.log(1 / np.array(o, float)); c = 1.0
    for _ in range(60):
        p = np.exp(l * c); f = p.sum() - 1; c = min(200, max(1e-3, c - f / (p * l).sum()))
    p = np.exp(l * c); return p / p.sum()
def lam_ust(pO):  # Poisson: P(N>=3)=pO → λ
    lo, hi = 0.05, 8
    for _ in range(60):
        m = (lo + hi) / 2; q = 1 - math.exp(-m) * (1 + m + m * m / 2)
        lo, hi = (m, hi) if q < pO else (lo, m)
    return (lo + hi) / 2
def s(r, k, f=sum):
    v = r['h1'].get(k); return None if v is None or None in v else f(v)
X = {'A': [], 'B': [], 'C': []}; Y = {'2Y gol': [], 'MS 2.5 Üst': [], '2Y 2+ gol': []}; xgvar = []; durum = []
for r in R:
    p = guc(r['ac']); pO = guc(r['au'])[0]; L = lam_ust(pO)
    g1 = sum(r['iy']); d1 = r['iy'][0] - r['iy'][1]; fav_ev = p[0] > p[2]
    favgeride = (d1 < 0 and fav_ev) or (d1 > 0 and not fav_ev)
    A = [math.log(L), abs(math.log(p[0] / p[2])), g1, abs(d1), float(g1 == 0), float(favgeride)]
    sut, isb, krn = s(r, 'sut'), s(r, 'isb'), s(r, 'krn'); kk = s(r, 'kk') or 0
    B = A + [math.log1p(sut or 0), math.log1p(isb or 0), math.log1p(krn or 0), kk, float(isb is None), float(krn is None)]
    xg, bf, cs = s(r, 'xg'), s(r, 'bf'), s(r, 'cs')
    C = B + [xg or 0, math.log1p(bf or 0), math.log1p(cs or 0)]
    X['A'].append(A); X['B'].append(B); X['C'].append(C); xgvar.append(xg is not None)
    g2 = sum(r['ms']) - g1
    Y['2Y gol'].append(g2 >= 1); Y['MS 2.5 Üst'].append(sum(r['ms']) >= 3); Y['2Y 2+ gol'].append(g2 >= 2)
    durum.append((g1, xg, isb, L))
X = {k: np.array(v) for k, v in X.items()}; Y = {k: np.array(v, float) for k, v in Y.items()}; xgvar = np.array(xgvar)
rng = np.random.default_rng(3)
def cv(Xm, y):
    p = np.zeros(len(y))
    for tr, te in KFold(5, shuffle=True, random_state=1).split(Xm):
        mu, sd = Xm[tr].mean(0), Xm[tr].std(0) + 1e-9
        m = LogisticRegression(C=1.0, max_iter=2000).fit((Xm[tr] - mu) / sd, y[tr]); p[te] = m.predict_proba((Xm[te] - mu) / sd)[:, 1]
    return p
ll = lambda p, y: -(y * np.log(np.clip(p, 1e-9, 1)) + (1 - y) * np.log(np.clip(1 - p, 1e-9, 1)))
def ga(f):
    B = rng.integers(0, len(f), size=(1000, len(f))); m = f[B].mean(1); return f.mean(), *np.percentile(m, [2.5, 97.5])
out = [f'Devre arası testi — Flashscore son günler, {len(R)} maç (oran + ilk yarı istatistiği olan), xG olan {int(xgvar.sum())}',
       'A: oran + devre skoru · B: A + İY şut/isabetli/korner/kırmızı · C: B + İY xG/büyük fırsat/ceza sahası (yalnız xG olan liglerde)',
       'log-loss küçük = iyi. "fark" negatif = istatistik ekleyen model daha iyi. ilk%10 = modelin en yüksek verdiği %10 maçta gerçekleşme oranı.', '']
for ad, y in Y.items():
    out.append(f'--- {ad} (genel %{100*y.mean():.1f})')
    for alt, maske in [('tüm maçlar', np.ones(len(y), bool)), ('xG olan maçlar', xgvar)]:
        if maske.sum() < 200: continue
        P = {k: cv(X[k][maske], y[maske]) for k in (['A', 'B'] + (['C'] if alt.startswith('xG') else []))}
        yy = y[maske]; out.append(f'  [{alt}, {maske.sum()} maç]')
        for k, p in P.items():
            o = np.argsort(-p); t10 = yy[o[:len(o)//10]].mean(); t20 = yy[o[:len(o)//5]].mean()
            out.append(f'    {k}: log-loss {ll(p,yy).mean():.4f} · Brier {((p-yy)**2).mean():.4f} · AUC {roc_auc_score(yy,p):.3f} · ilk%10 %{100*t10:.1f} · ilk%20 %{100*t20:.1f}')
        for a, b in [('B', 'A')] + ([('C', 'A'), ('C', 'B')] if 'C' in P else []):
            f, lo, hi = ga(ll(P[a], yy) - ll(P[b], yy))
            out.append(f'    fark {a}-{b}: {f:+.4f} [{lo:+.4f},{hi:+.4f}]' + (' ✔ anlamlı iyi' if hi < 0 else ' ✘ anlamlı kötü' if lo > 0 else ''))
    out.append('')
# basit kural örnekleri (2Y gol)
y = Y['2Y gol']; D = np.array([(g, -1 if x is None else x, -1 if i is None else i, L) for g, x, i, L in durum], float)
out.append('--- Basit kural örnekleri: 2. yarıda gol oranı')
for ad, m in [('tüm maçlar', np.ones(len(y), bool)), ('İY 0-0', D[:, 0] == 0), ('İY 0-0 · İY xG toplam ≥1.0', (D[:, 0] == 0) & (D[:, 1] >= 1.0)),
              ('İY 0-0 · İY xG toplam <0.5', (D[:, 0] == 0) & (D[:, 1] >= 0) & (D[:, 1] < 0.5)), ('İY 0-0 · isabetli şut ≥5', (D[:, 0] == 0) & (D[:, 2] >= 5)),
              ('İY 0-0 · isabetli şut ≤2', (D[:, 0] == 0) & (D[:, 2] >= 0) & (D[:, 2] <= 2)), ('İY 0-0 · maç öncesi gol beklentisi ≥3.0', (D[:, 0] == 0) & (D[:, 3] >= 3.0)),
              ('İY 0-0 · beklenti ≥3.0 · xG ≥1.0', (D[:, 0] == 0) & (D[:, 3] >= 3.0) & (D[:, 1] >= 1.0))]:
    if m.sum(): out.append(f'  {ad}: {int(m.sum())} maç · 2Y gol %{100*y[m].mean():.1f}')
open('test_sonuc/iy_analiz.txt', 'w').write('\n'.join(out)); print('\n'.join(out))
