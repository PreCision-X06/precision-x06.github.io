"""🏀 Basketbol takım verisi → basket.json (GitHub'da her gün yeniden kurulur, yeni maçlar üstüne eklenir)
Kaynaklar (açık): NBA = sportsdataverse/hoopR-nba-data (CC BY 4.0), EuroLeague = KonstantinosLaloudakis/euroleague-analytics (MIT),
Türkiye = Wikipedia sezon sayfası (CC BY-SA). Kullanım: python basket_kur.py <basket.json> [önbellek klasörü] [wiki metni]"""
import sys, os, re, json, subprocess, datetime, urllib.request, urllib.parse
import numpy as np, pandas as pd

CIK = sys.argv[1]; KL = sys.argv[2] if len(sys.argv) > 2 else '/tmp/basket_ham'; WIKI = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(KL, exist_ok=True)
bugun = datetime.date.today(); SEZON = bugun.year if bugun.month >= 8 else bugun.year - 1  # sezonun başladığı yıl
TR = {'ULK': 'Fenerbahçe', 'IST': 'Anadolu Efes', 'BES': 'Beşiktaş', 'PAN': 'Panathinaikos', 'OLY': 'Olympiakos', 'MAD': 'Real Madrid', 'BAR': 'Barcelona', 'MUN': 'Bayern Münih',
      'TEL': 'Maccabi Tel Aviv', 'HTA': 'Hapoel Tel Aviv', 'RED': 'Kızılyıldız', 'PAR': 'Partizan', 'ZAL': 'Zalgiris', 'MIL': 'Olimpia Milano', 'MCO': 'Monaco', 'VIR': 'Virtus Bologna',
      'PRS': 'Paris Basketball', 'DUB': 'Dubai', 'BAS': 'Baskonia', 'PAM': 'Valencia', 'ASV': 'ASVEL', 'BER': 'Alba Berlin'}
AY = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()

def cek(repo, ad, dosyalar):
    d = os.path.join(KL, ad); g = lambda *a: subprocess.run(['git', '-C', d, *a], check=True, capture_output=True, text=True).stdout
    if not os.path.isdir(d + '/.git'):
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', f'https://github.com/{repo}.git', d], check=True)
    var = set(g('ls-tree', '-r', '--name-only', 'HEAD').split('\n')); al = [f for f in dosyalar if f in var]
    if al: g('checkout', '-q', 'HEAD', '--', *al)
    return d, al

def cizgi(x):
    if x is None or isinstance(x, float): return None
    return [float(v) for v in re.findall(r"'value': ([\d.]+)", x)] if isinstance(x, str) else [float(a['value']) for a in x]

# her maç: (sıra, sezon, ev, dep, ev sayı, dep sayı, ev İY, dep İY, tarih yazısı)
def nba():
    f = [f'nba/schedules/parquet/nba_schedule_{y}.parquet' for y in range(SEZON - 3, SEZON + 2)]; d, al = cek('sportsdataverse/hoopR-nba-data', 'nba', f); G = []
    for p in al:
        s = pd.read_parquet(f'{d}/{p}'); y = int(p[-12:-8]) - 1
        if 'home_linescores' not in s: continue
        for r in s[(s.status_type_completed == True) & s.season_type.isin([2, 3, 5])].itertuples():
            a, b = cizgi(r.home_linescores), cizgi(r.away_linescores)
            if not a or not b or len(a) < 4 or len(b) < 4 or r.home_score < 60 or r.away_score < 60 or re.search(r'^Team |All-Star|World|Stars', f'{r.home_display_name}|{r.away_display_name}'): continue
            t = pd.Timestamp(r.game_date_time).tz_convert('Europe/Istanbul').date()
            G.append((t.toordinal(), y, r.home_display_name, r.away_display_name, int(r.home_score), int(r.away_score), int(sum(a[:2])), int(sum(b[:2])), t.isoformat()))
    return sorted(G, key=lambda g: g[0])

def el():
    f = [f'data_cache/pbp_{y}.csv' for y in range(SEZON - 3, SEZON + 1)]; d, al = cek('KonstantinosLaloudakis/euroleague-analytics', 'el', f); G = []
    PUAN = {'2FGM': 2, '3FGM': 3, 'FTM': 1, 'LAYUPMD': 2, 'DUNK': 2}
    for p in al:
        y = int(p[-8:-4]); s = pd.read_csv(f'{d}/{p}', low_memory=False, usecols=['Round', 'Gamecode', 'CODETEAM', 'TEAM', 'POINTS_A', 'POINTS_B', 'PERIOD', 'PLAYTYPE'])
        s['CODETEAM'] = s.CODETEAM.astype('string').str.strip(); s['v'] = s.PLAYTYPE.astype('string').str.strip().map(PUAN).fillna(0)
        for k, t in s.dropna(subset=['CODETEAM', 'TEAM']).groupby('CODETEAM').TEAM.last().items(): TR.setdefault(k, str(t).strip().title())
        for (r, g), x in s.groupby(['Round', 'Gamecode']):
            say = x.dropna(subset=['CODETEAM']).groupby('CODETEAM').v.sum(); say = say[say.index != '']
            if len(say) != 2: continue
            mx = lambda q: (int(np.nanmax(q.POINTS_A.values, initial=0)), int(np.nanmax(q.POINTS_B.values, initial=0))); t, h = mx(x), mx(x[x.PERIOD <= 2])
            if min(t) < 40: continue
            a, b = say.index; ev, dep = (a, b) if abs(say[a] - t[0]) + abs(say[b] - t[1]) <= abs(say[b] - t[0]) + abs(say[a] - t[1]) else (b, a)
            G.append((y * 1000 + int(r) * 7, y, TR[ev], TR[dep], *t, *h, f'{int(r)}. hafta'))
    return sorted(G, key=lambda g: g[0])

def bsl():
    if WIKI: t = open(WIKI, encoding='utf8').read()
    else:
        u = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='parse', page=f'{SEZON}–{str(SEZON + 1)[2:]} Basketbol Süper Ligi', prop='wikitext', format='json', formatversion=2, redirects=1))
        t = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'PreCision-X/1.0 (https://precision-x06.github.io)'}), timeout=40))['parse']['wikitext']
    ad = {k: v.strip() for k, v in re.findall(r'name_(\w{3})\s*=\s*\[\[(?:[^|\]]*\|)?([^\]]+)\]\]', t)}
    KISA = [('Fenerbahçe', 'Fenerbahçe'), ('Galatasaray', 'Galatasaray'), ('Beşiktaş', 'Beşiktaş'), ('Efes', 'Anadolu Efes'), ('Körfez', 'Körfez Basket'), ('Çayırova', 'Çayırova Belediyesi'), ('Bandırma', 'Bandırma Bordo'), ('Denizli', 'Denizli Basket')]
    kis = lambda n: next((y for x, y in KISA if x in n), n)
    gun = re.search(r'invoke:sports results.*?update\s*=\s*\{\{dts\|(\d+)\|(\d+)\|(\d+)', t, re.S)
    return [(0, SEZON, kis(ad[a]), kis(ad[b]), int(x), int(y), None, None, '') for a, b, x, y in re.findall(r'match_(\w{3})_(\w{3})\s*=\s*(\d{2,3})\D+?(\d{2,3})', t) if a in ad and b in ad], (f'{int(gun[1]):04d}-{int(gun[2]):02d}-{int(gun[3]):02d}' if gun else '')

# zaman ağırlıklı hücum / savunma eğilimi (yalnız o maça kadarki veriyle; geriye dönük test: basket testi 24.12.2026)
def egilim(G, HA, A, K, m, y1, C=.6):
    S = {}; son = {}
    for t, s, H, W, h, a, h1, a1, ds in G:
        r = []
        for T in (H, W):
            z = S.setdefault(T, dict(o=0., d=0., o1=0., d1=0., n=0, s=s))
            if z['s'] != s:
                for k in ('o', 'd', 'o1', 'd1'): z[k] *= C
                z['s'] = s; z['n'] = 0
            r.append(z)
        x, y = r; mh = m + x['o'] + y['d'] + HA / 2; ma = m + y['o'] + x['d'] - HA / 2; h_ = y1 + x['o1'] + y['d1'] + HA * .3; a_ = y1 + y['o1'] + x['d1'] - HA * .3
        for z, f, k, f1, k1 in ((x, h - mh, a - ma, h1 - h_, a1 - a_), (y, a - ma, h - mh, a1 - a_, h1 - h_)):
            w = max(A, 1 / (z['n'] + K)) * .75; z['o'] += w * f; z['d'] += w * k; z['o1'] += w * f1; z['d1'] += w * k1; z['n'] += 1
        m += .01 * ((h + a) / 2 - (mh + ma) / 2); y1 += .01 * ((h1 + a1) / 2 - (h_ + a_) / 2)
        g = ds[8:10] + '.' + ds[5:7] if ds[:2] == '20' else ds.replace('hafta', 'hf')
        son.setdefault(H, []).append([g, 1, W, h, a, h1, a1]); son.setdefault(W, []).append([g, 0, H, a, h, a1, h1])
    return S, m, y1, son

def ridge(G, HA, lam=6.):  # tarihsiz lig (Türkiye): tüm maçlar eşit, takım etkileri ortalamaya çekilir
    T = sorted({x for g in G for x in g[2:4]}); ix = {t: i for i, t in enumerate(T)}; n = len(T); m = np.mean([g[4] + g[5] for g in G]) / 2
    X = np.zeros((2 * len(G), 2 * n)); y = np.zeros(2 * len(G))
    for i, g in enumerate(G):
        X[2 * i, ix[g[2]]] = X[2 * i, n + ix[g[3]]] = 1; y[2 * i] = g[4] - m - HA / 2; X[2 * i + 1, ix[g[3]]] = X[2 * i + 1, n + ix[g[2]]] = 1; y[2 * i + 1] = g[5] - m + HA / 2
    b = np.linalg.solve(X.T @ X + lam * np.eye(2 * n), X.T @ y); return T, m, {t: (b[ix[t]], b[n + ix[t]]) for t in T}

if __name__ == '__main__':
    try: B = json.load(open(CIK, encoding='utf8'))
    except Exception: B = {'v': 1, 'lig': {}}
    simdi = (datetime.datetime.utcnow() + datetime.timedelta(hours=3)).strftime('%Y-%m-%d %H:%M'); r2 = lambda x: round(float(x), 2); hata = 0
    for k, ad, f, HA, kw, sig in (('nba', 'NBA', nba, 2.2, dict(A=.05, K=8, m=112., y1=57.), (18.5, 14.1, 12.2, 11.3, 11.0, -.21)), ('el', 'EuroLeague', el, 4.4, dict(A=.06, K=10, m=82., y1=41.), (17.0, 11.9, 10.5, 9.4, 9.7, -.23))):
        try:
            G = f(); assert len(G) > 300, len(G); S, m, y1, son = egilim(G, HA, **kw); s = G[-1][1]; T = {}
            for t, z in sorted(S.items()):
                if z['s'] == s: T[t] = [r2(z['o']), r2(z['d']), r2(z['o1']), r2(z['d1']), z['n'], son[t][-8:][::-1]]
            B['lig'][k] = dict(ad=ad, m=r2(m), y=r2(y1), ha=HA, sig=sig, mac=len(G), son=G[-1][8], skor=[[g[8], *g[2:8]] for g in G if g[1] == s][-120:], takim=T); print(ad, len(G), len(T), G[-1])
        except Exception as e: hata += 1; print(ad, 'HATA', repr(e)[:300])  # eski veri kalır
    try:
        G, gun = bsl(); assert len(G) >= 20, len(G); T, m, E = ridge(G, 4.4); L = {}
        for t in T:
            x = [['', 1, g[3], g[4], g[5]] if g[2] == t else ['', 0, g[2], g[5], g[4]] for g in G if t in g[2:4]]
            L[t] = [r2(E[t][0]), r2(E[t][1]), r2(E[t][0] * .49), r2(E[t][1] * .49), len(x), x]
        B['lig']['bsl'] = dict(ad='Türkiye', m=r2(m), y=r2(m * .497), ha=4.4, sig=(17.0, 11.9, 10.5, 9.4, 9.7, -.23), mac=len(G), son=gun, deneme=1, skor=[['', *g[2:8]] for g in G], takim=L); print('Türkiye', len(G), len(T), gun)
    except Exception as e: hata += 1; print('Türkiye HATA', repr(e)[:300])
    B['guncel'] = simdi; json.dump(B, open(CIK, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); sys.exit(1 if hata == 3 else 0)
