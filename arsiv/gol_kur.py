# Gol motoru (Korner modelinin gol karşılığı): football-data.co.uk 19 lig
#  - Takım eğilimleri: maç sırasıyla üstel ağırlıklı ortalama — attığı / yediği gol, isabetli şut, şut
#  - Ev ve deplasman golü için ayrı Poisson regresyon (maç sonu ve ilk yarı ayrı): takım eğilimleri + lig ortalaması + 1X2 ve 2.5 Ü/A olasılıkları
# --test: 2024-07 öncesiyle eğit, sonrasında sına. "Oran" modeli (yalnız oranlar + lig) ile "Tam" model (oran + takım eğilimi) karşılaştırılır.
import io, os, sys, json, time, datetime, requests, numpy as np, pandas as pd
from sklearn.linear_model import PoissonRegressor
from scipy.stats import poisson

CIKTI = sys.argv[1]; TEST = '--test' in sys.argv
LIG = "E0 E1 E2 E3 SC0 SC1 D1 D2 I1 I2 SP1 SP2 F1 F2 N1 B1 P1 T1 G1".split()
yil = datetime.date.today().year if datetime.date.today().month >= 7 else datetime.date.today().year - 1
SEZ = [f"{y % 100:02d}{(y + 1) % 100:02d}" for y in range(2012, yil + 1)]
AL = float(os.environ.get('GOL_AL', 0.07))
P = []
if os.environ.get('GOL_CSV'): P.append(pd.read_csv(os.environ['GOL_CSV'], low_memory=False)); SEZ = []
for s in SEZ:
    for l in LIG:
        try:
            r = requests.get(f"https://www.football-data.co.uk/mmz4281/{s}/{l}.csv", timeout=30)
            if r.status_code != 200: continue
            d = pd.read_csv(io.StringIO(r.content.decode('latin-1')), on_bad_lines='skip'); d['Lig'] = l; P.append(d)
        except Exception as e: print('hata', s, l, e)
        time.sleep(0.15)
df = pd.concat(P, ignore_index=True)
df['Date'] = pd.to_datetime(df['Date'], dayfirst=True, errors='coerce')
for c in ['FTHG', 'FTAG', 'HTHG', 'HTAG', 'HS', 'AS', 'HST', 'AST']: df[c] = pd.to_numeric(df.get(c), errors='coerce')
def sut(*a):
    s = pd.Series(np.nan, index=df.index)
    for x in a:
        if x in df.columns: s = s.fillna(pd.to_numeric(df[x], errors='coerce'))
    return s
df['O1'], df['OX'], df['O2'] = sut('B365H', 'AvgH', 'BbAvH'), sut('B365D', 'AvgD', 'BbAvD'), sut('B365A', 'AvgA', 'BbAvA')
df['OU'], df['OA'] = sut('B365>2.5', 'Avg>2.5', 'BbAv>2.5'), sut('B365<2.5', 'Avg<2.5', 'BbAv<2.5')
df = df.dropna(subset=['Date', 'FTHG', 'FTAG', 'HomeTeam', 'AwayTeam']).sort_values('Date').reset_index(drop=True)
df['G'] = df.FTHG + df.FTAG
def marj(*o):
    inv = [1 / np.asarray(x, float) for x in o]; s = sum(inv); return [x / s for x in inv]
df['h'], df['d'], df['a'] = marj(df.O1, df.OX, df.O2)
df['o25'] = marj(df.OU, df.OA)[0]

# takım eğilimleri (maç öncesi değerler): [gol at, gol ye, isb at, isb ye, şut at, şut ye, n]
st = {}; F = []
for r in df[['Lig', 'HomeTeam', 'AwayTeam', 'FTHG', 'FTAG', 'HST', 'AST', 'HS', 'AS']].itertuples(index=False):
    hk, ak = (r.Lig, r.HomeTeam), (r.Lig, r.AwayTeam); h, a = st.get(hk), st.get(ak)
    F.append((h[:7] if h else [np.nan] * 6 + [0]) + (a[:7] if a else [np.nan] * 6 + [0]))
    for k, gf, ga, sf, sa, tf, ta in ((hk, r.FTHG, r.FTAG, r.HST, r.AST, r.HS, r.AS), (ak, r.FTAG, r.FTHG, r.AST, r.HST, r.AS, r.HS)):
        v = [gf, ga, sf, sa, tf, ta]; s = st.get(k)
        if s is None: st[k] = [float(x) if x == x else np.nan for x in v] + [1]
        else:
            for i, x in enumerate(v):
                if x == x: s[i] = float(x) if s[i] != s[i] else s[i] + AL * (x - s[i])
            s[6] += 1
F = np.array(F, float)
from collections import deque
son = {}; K6 = []
for r in df[['Lig', 'HomeTeam', 'AwayTeam', 'FTHG', 'FTAG', 'HTHG', 'HTAG']].itertuples(index=False):
    hk, ak = (r.Lig, r.HomeTeam), (r.Lig, r.AwayTeam); row = []
    for k in (hk, ak):
        q = son.get(k)
        row += list(np.mean(q, 0)) if q and len(q) >= 4 else [np.nan] * 4
    K6.append(row)
    if r.HTHG == r.HTHG and r.HTAG == r.HTAG:
        for k, v in ((hk, [r.FTHG, r.FTAG, r.HTHG, r.HTAG]), (ak, [r.FTAG, r.FTHG, r.HTAG, r.HTHG])):
            son.setdefault(k, deque(maxlen=6)).append(v)
K6 = np.array(K6, float)
for i, c in enumerate(['h6gf', 'h6ga', 'h6if', 'h6ia', 'a6gf', 'a6ga', 'a6if', 'a6ia']): df[c] = K6[:, i]
kol = ['hgf', 'hga', 'hsf', 'hsa', 'htf', 'hta', 'hn', 'agf', 'aga', 'asf', 'asa', 'atf', 'ata', 'an']
for i, c in enumerate(kol): df[c] = F[:, i]
son_tarih = {}
for r in df[['Lig', 'HomeTeam', 'AwayTeam', 'Date']].itertuples(index=False):
    son_tarih[(r.Lig, r.HomeTeam)] = r.Date; son_tarih[(r.Lig, r.AwayTeam)] = r.Date

lg = lambda x: np.log(np.clip(x, 0.05, None))
def ozellik(d, lgm, tam):
    X = [np.log(d.h / d.a), d.d, np.log(lgm), np.nan_to_num(np.log(d.o25 / (1 - d.o25)), nan=0.0), d.o25.notna().astype(float)]
    if tam:
        X += [lg(d.hgf), lg(d.hga), lg(d.agf), lg(d.aga), lg(d.hsf.fillna(d.hgf * 3)), lg(d.hsa.fillna(d.hga * 3)), lg(d.asf.fillna(d.agf * 3)), lg(d.asa.fillna(d.aga * 3))]
    if tam == 'kisa':
        X += [lg(d[c].fillna(d[c].mean()) + 0.1) for c in ['h6gf', 'h6ga', 'h6if', 'h6ia', 'a6gf', 'a6ga', 'a6if', 'a6ia']]
    return np.nan_to_num(np.clip(np.column_stack(X), -10, 10), nan=0.0)

def egit(E, lgm, lgmIY, tam):
    X = ozellik(E, E.Lig.map(lgm), tam); XI = ozellik(E, E.Lig.map(lgmIY), tam)
    m = {k: PoissonRegressor(alpha=1e-4, max_iter=2000).fit(XX, y) for k, XX, y in
         (('ev', X, E.FTHG), ('dep', X, E.FTAG), ('iyEv', XI, E.HTHG), ('iyDep', XI, E.HTAG))}
    return m

if TEST:
    D = df[(df.hn >= 10) & (df.an >= 10) & df.h.notna() & df.HTHG.notna()].copy()
    kes = pd.Timestamp('2024-07-01'); tr, te = D[D.Date < kes], D[D.Date >= kes]
    lgm = tr.groupby('Lig').G.mean().to_dict(); lgmIY = (tr.HTHG + tr.HTAG).groupby(tr.Lig).mean().to_dict()
    out = [f'Gol motoru testi — football-data 19 lig · eğitim {len(tr)} maç (2024-07 öncesi) · test {len(te)} maç (sonrası)',
           'Oran: yalnız 1X2 + 2.5 oranları + lig ortalaması · Tam: + takım eğilimleri (gol / isabetli şut / şut, atılan ve yenen)',
           'Brier / log-loss küçük = iyi; fark negatif = Tam daha iyi. "piyasa" = 2.5 oranının marjsız olasılığı (yalnız 2.5 Üst için).', '']
    P = {}
    for ad, tam in (('Oran', False), ('Tam', True), ('Kısa', 'kisa')):
        m = egit(tr, lgm, lgmIY, tam); X = ozellik(te, te.Lig.map(lgm), tam); XI = ozellik(te, te.Lig.map(lgmIY), tam)
        P[ad] = {k: m[k].predict(X if not k.startswith('iy') else XI) for k in m}
    yh, ya, yih, yia = te.FTHG.to_numpy(), te.FTAG.to_numpy(), te.HTHG.to_numpy(), te.HTAG.to_numpy()
    def olas(lh, la, cizgi):
        k = np.arange(15); ph = poisson.pmf(k[None, :], lh[:, None]); pa = poisson.pmf(k[None, :], la[:, None])
        M = ph[:, :, None] * pa[:, None, :]; T = k[:, None] + k[None, :]
        return {f'{c} Üst': (M * (T > c)).sum((1, 2)) for c in cizgi} | {'KG Var': (M * ((k[:, None] > 0) & (k[None, :] > 0))).sum((1, 2))}
    G = yh + ya; GI = yih + yia
    Y = {'1.5 Üst': G > 1.5, '2.5 Üst': G > 2.5, '3.5 Üst': G > 3.5, 'KG Var': (yh > 0) & (ya > 0), 'İY 0.5 Üst': GI > 0.5, 'İY 1.5 Üst': GI > 1.5, 'İY 2.5 Üst': GI > 2.5,
         '0-1 gol': G <= 1, '2-3 gol': (G >= 2) & (G <= 3), '4-5 gol': (G >= 4) & (G <= 5), '6+ gol': G >= 6}
    rng = np.random.default_rng(1); B = rng.integers(0, len(te), size=(1000, len(te)))
    PR = {}
    for ad in P:
        o = olas(P[ad]['ev'], P[ad]['dep'], [1.5, 2.5, 3.5, 5.5]); oi = olas(P[ad]['iyEv'], P[ad]['iyDep'], [0.5, 1.5, 2.5])
        PR[ad] = {**{k: o[k] for k in ['1.5 Üst', '2.5 Üst', '3.5 Üst', 'KG Var']}, 'İY 0.5 Üst': oi['0.5 Üst'], 'İY 1.5 Üst': oi['1.5 Üst'], 'İY 2.5 Üst': oi['2.5 Üst'],
                  '0-1 gol': 1 - o['1.5 Üst'], '2-3 gol': o['1.5 Üst'] - o['3.5 Üst'], '4-5 gol': o['3.5 Üst'] - o['5.5 Üst'], '6+ gol': o['5.5 Üst']}
    pz = te.o25.to_numpy()
    for k, y in Y.items():
        y = y.astype(float); b = {ad: (PR[ad][k] - y) ** 2 for ad in PR}
        fk = (b['Kısa'] - b['Oran'])[B].mean(1); klo, khi = np.percentile(fk, [2.5, 97.5])
        f = (b['Tam'] - b['Oran'])[B].mean(1); lo, hi = np.percentile(f, [2.5, 97.5])
        ek = ''
        if k == '2.5 Üst':
            ok = ~np.isnan(pz); ek = f' · piyasa Brier {((pz[ok]-y[ok])**2).mean():.4f}'
        o = np.argsort(-PR['Tam'][k]); oo = np.argsort(-PR['Oran'][k]); n10 = len(y) // 10
        out.append(f'{k:11s} genel %{100*y.mean():.1f} · Oran Brier {b["Oran"].mean():.4f} · Tam Brier {b["Tam"].mean():.4f} · fark {(b["Tam"]-b["Oran"]).mean():+.5f} [{lo:+.5f},{hi:+.5f}]'
                   + (' ✔ anlamlı iyi' if hi < 0 else ' ✘ anlamlı kötü' if lo > 0 else '') + f' · ilk%10 Oran %{100*y[oo[:n10]].mean():.1f} / Tam %{100*y[o[:n10]].mean():.1f}' + ek
                   + f'\n            Kısa form (son 6 maç MS+İY) fark {(b["Kısa"]-b["Oran"]).mean():+.5f} [{klo:+.5f},{khi:+.5f}]' + (' ✔ anlamlı iyi' if khi < 0 else ' ✘ anlamlı kötü' if klo > 0 else '') + f' · ilk%10 %{100*y[np.argsort(-PR["Kısa"][k])[:n10]].mean():.1f}')
    for ad in P:
        dev = lambda mu, y: 2 * np.sum(np.where(y > 0, y * np.log(np.where(y > 0, y, 1) / mu), 0) - (y - mu))
        out.append(f'{ad}: ev gol sapma {dev(P[ad]["ev"], yh)/len(yh):.4f} · dep gol sapma {dev(P[ad]["dep"], ya)/len(ya):.4f} · beklenen/gerçek toplam {np.mean(P[ad]["ev"]+P[ad]["dep"]):.3f}/{G.mean():.3f}')
    os.makedirs('test_sonuc', exist_ok=True); open('test_sonuc/gol_motoru_test.txt', 'w').write('\n'.join(out)); print('\n'.join(out))
    sys.exit()

# ---- site modeli (tüm veriyle)
E = df[(df.hn >= 10) & (df.an >= 10) & df.h.notna() & df.HTHG.notna()]
lgm = E.groupby('Lig').G.mean().to_dict(); lgmIY = (E.HTHG + E.HTAG).groupby(E.Lig).mean().to_dict()
m = egit(E, lgm, lgmIY, True)
sinir = df.Date.max() - pd.Timedelta(days=400)
takim = {t: [l] + [round(float(x), 3) for x in s[:6]] + [int(s[6])] for (l, t), s in st.items() if son_tarih[(l, t)] >= sinir and s[6] >= 5}
ligson = df[df.Date >= df.Date.max() - pd.Timedelta(days=730)].groupby('Lig').G.mean().to_dict()
json.dump({'v': 1, 'guncel': datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M'), 'son_mac': str(df.Date.max().date()),
           'model': {k: [float(v.intercept_)] + v.coef_.round(5).tolist() for k, v in m.items()} | {'egitim': int(len(E))},
           'lig': {l: round(v, 3) for l, v in lgm.items()}, 'ligIY': {l: round(v, 3) for l, v in lgmIY.items()}, 'ligSon': {l: round(v, 3) for l, v in ligson.items()},
           'takim': takim}, open(CIKTI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('yazıldı', CIKTI, os.path.getsize(CIKTI), 'eğitim', len(E), 'takım', len(takim))
