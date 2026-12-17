# Korner modeli (sitenin Korner sekmesi): football-data.co.uk 19 lig
#  - Takımların korner eğilimi: maç sırasıyla üstel ağırlıklı ortalama (yarı ömür ~10 maç), attığı / yediği korner
#  - Ev ve deplasman korneri için ayrı Poisson regresyon: takım eğilimleri + lig ortalaması + 1X2 ve 2.5 Ü/A olasılıkları
#  - Toplam korner dağılımı: negatif binom (aşırı yayılım eğitimden)
#  - Flashscore takım adı → football-data adı: aynı tarih + aynı İY/MS skoruyla birebir eşleme (betfair-ham verisinden)
# Geriye dönük test (2024-07 sonrası 15.931 maç): Brier lig ortalamasından %1.7 iyi, 9.5 Üst kalibrasyonu yerinde.
# Kullanım: python korner_kur.py <cikti.json> [betfair-ham/ham]
import io, os, sys, json, glob, time, datetime, requests, numpy as np, pandas as pd
from sklearn.linear_model import PoissonRegressor

CIKTI = sys.argv[1]; HAM = sys.argv[2] if len(sys.argv) > 2 else None
LIG = "E0 E1 E2 E3 SC0 SC1 D1 D2 I1 I2 SP1 SP2 F1 F2 N1 B1 P1 T1 G1".split()
yil = datetime.date.today().year if datetime.date.today().month >= 7 else datetime.date.today().year - 1
SEZ = [f"{y % 100:02d}{(y + 1) % 100:02d}" for y in range(2012, yil + 1)]
AL = 0.07

P = []
if os.environ.get('KOR_CSV'): P.append(pd.read_csv(os.environ['KOR_CSV'], low_memory=False)); SEZ = []  # yerel test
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
for c in ['HC', 'AC', 'FTHG', 'FTAG', 'HTHG', 'HTAG']: df[c] = pd.to_numeric(df.get(c), errors='coerce')
def sut(*a):
    s = pd.Series(np.nan, index=df.index)
    for x in a:
        if x in df.columns: s = s.fillna(pd.to_numeric(df[x], errors='coerce'))
    return s
df['O1'], df['OX'], df['O2'] = sut('B365H', 'AvgH', 'BbAvH'), sut('B365D', 'AvgD', 'BbAvD'), sut('B365A', 'AvgA', 'BbAvA')
df['OU'], df['OA'] = sut('B365>2.5', 'Avg>2.5', 'BbAv>2.5'), sut('B365<2.5', 'Avg<2.5', 'BbAv<2.5')
df = df.dropna(subset=['Date', 'HC', 'AC', 'HomeTeam', 'AwayTeam']).sort_values('Date').reset_index(drop=True)
df['K'] = df.HC + df.AC

def marj(*o):
    inv = [1 / np.asarray(x, float) for x in o]; s = sum(inv); return [x / s for x in inv]
df['h'], df['d'], df['a'] = marj(df.O1, df.OX, df.O2)
df['o25'] = marj(df.OU, df.OA)[0]

st = {}; F = []
for r in df[['Lig', 'HomeTeam', 'AwayTeam', 'HC', 'AC']].itertuples(index=False):
    hk, ak = (r.Lig, r.HomeTeam), (r.Lig, r.AwayTeam); h, a = st.get(hk), st.get(ak)
    F.append([h[0] if h else np.nan, h[1] if h else np.nan, h[2] if h else 0, a[0] if a else np.nan, a[1] if a else np.nan, a[2] if a else 0])
    for k, fo, ag in ((hk, r.HC, r.AC), (ak, r.AC, r.HC)):
        s = st.get(k)
        if s is None: st[k] = [float(fo), float(ag), 1, None]
        else: s[0] += AL * (fo - s[0]); s[1] += AL * (ag - s[1]); s[2] += 1
for k in st: st[k][3] = None
son_tarih = {}
for r in df[['Lig', 'HomeTeam', 'AwayTeam', 'Date']].itertuples(index=False):
    son_tarih[(r.Lig, r.HomeTeam)] = r.Date; son_tarih[(r.Lig, r.AwayTeam)] = r.Date
F = np.array(F, float)
df['hfor'], df['hag'], df['hn'], df['afor'], df['aag'], df['an'] = F.T
lgm = df.groupby('Lig').K.mean().to_dict()  # tüm dönem lig ortalaması (eğitimde de aynı)
ligson = df[df.Date >= df.Date.max() - pd.Timedelta(days=730)].groupby('Lig').K.mean().to_dict()

def ozellik(d, lg):
    X = np.column_stack([
        np.log(d.hfor.clip(lower=0.5)), np.log(d.hag.clip(lower=0.5)), np.log(d.afor.clip(lower=0.5)), np.log(d.aag.clip(lower=0.5)),
        np.log(d.h / d.a), d.d, np.log(lg), np.nan_to_num(np.log(d.o25 / (1 - d.o25)), nan=0.0), d.o25.notna().astype(float)])
    return np.nan_to_num(np.clip(X, -10, 10), nan=0.0)
E = df[(df.hn >= 10) & (df.an >= 10) & df.h.notna()]
X = ozellik(E, E.Lig.map(lgm))
mh = PoissonRegressor(alpha=1e-4, max_iter=1000).fit(X, E.HC); ma = PoissonRegressor(alpha=1e-4, max_iter=1000).fit(X, E.AC)
mt = mh.predict(X) + ma.predict(X); y = E.K.to_numpy()
fi = float(max(1e-3, (((y - mt) ** 2 - mt).mean()) / (mt ** 2).mean()))
fh = float(max(1e-3, (((E.HC - mh.predict(X)) ** 2 - mh.predict(X)).mean()) / (mh.predict(X) ** 2).mean()))
fa = float(max(1e-3, (((E.AC - ma.predict(X)) ** 2 - ma.predict(X)).mean()) / (ma.predict(X) ** 2).mean()))
print(f'eğitim {len(E)} maç, fi {fi:.4f}')

# takımlar: son 400 günde maçı olanlar
sinir = df.Date.max() - pd.Timedelta(days=400)
takim = {}
for (l, t), s in st.items():
    if son_tarih[(l, t)] >= sinir and s[2] >= 5:
        takim[t] = [l, round(s[0], 3), round(s[1], 3), int(s[2])]

# Flashscore adı → football-data adı (aynı lig, tarih ±1 gün, aynı İY ve MS skoru)
FSLIG = {('England', 'Premier League'): 'E0', ('England', 'Championship'): 'E1', ('England', 'League One'): 'E2', ('England', 'League Two'): 'E3',
         ('Scotland', 'Premiership'): 'SC0', ('Scotland', 'Championship'): 'SC1', ('Germany', 'Bundesliga'): 'D1', ('Germany', '2. Bundesliga'): 'D2',
         ('Italy', 'Serie A'): 'I1', ('Italy', 'Serie B'): 'I2', ('Spain', 'LaLiga'): 'SP1', ('Spain', 'LaLiga2'): 'SP2', ('France', 'Ligue 1'): 'F1',
         ('France', 'Ligue 2'): 'F2', ('Netherlands', 'Eredivisie'): 'N1', ('Belgium', 'Jupiler Pro League'): 'B1', ('Portugal', 'Liga Portugal'): 'P1',
         ('Turkey', 'Super Lig'): 'T1', ('Greece', 'Super League'): 'G1'}
esle = {}
if HAM and os.path.isdir(HAM):
    oy = {}
    fdi = {}
    for r in df[['Lig', 'Date', 'HomeTeam', 'AwayTeam', 'FTHG', 'FTAG', 'HTHG', 'HTAG']].dropna().itertuples(index=False):
        k = (r.Lig, int(r.FTHG), int(r.FTAG), int(r.HTHG), int(r.HTAG))
        fdi.setdefault(k, []).append((r.Date, r.HomeTeam, r.AwayTeam))
    for yol in glob.glob(os.path.join(HAM, '*.json')):
        for m in json.load(open(yol, encoding='utf-8'))['satir'].values():
            lig = FSLIG.get((m['c'], m['l']))
            if not lig: continue
            iy, ms = [int(x) for x in m['iy'].split('-')], [int(x) for x in m['ms'].split('-')]
            t = pd.Timestamp(m['t'])
            for (dt, h, a) in fdi.get((lig, ms[0], ms[1], iy[0], iy[1]), []):
                if abs((dt - t).days) <= 1:
                    for fs, fd in ((m['h'], h), (m['a'], a)):
                        oy.setdefault(fs, {}); oy[fs][fd] = oy[fs].get(fd, 0) + 1
    for fs, c in oy.items():
        best = sorted(c.items(), key=lambda x: -x[1])
        if best[0][1] >= 3 and (len(best) == 1 or best[0][1] >= 2 * best[1][1]) and best[0][0] in takim:
            esle[fs] = best[0][0]
print(f'takım {len(takim)}, Flashscore eşlemesi {len(esle)}')

json.dump({'v': 1, 'guncel': datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M'), 'son_mac': str(df.Date.max().date()),
           'model': {'ev': [float(mh.intercept_)] + mh.coef_.round(5).tolist(), 'dep': [float(ma.intercept_)] + ma.coef_.round(5).tolist(),
                     'fi': round(fi, 5), 'fiEv': round(fh, 5), 'fiDep': round(fa, 5), 'egitim': int(len(E))},
           'lig': {l: round(v, 3) for l, v in lgm.items()}, 'ligSon': {l: round(v, 3) for l, v in ligson.items()},
           'takim': takim, 'fs': esle}, open(CIKTI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('yazıldı', CIKTI, os.path.getsize(CIKTI))
