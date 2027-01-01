# William Hill sondası: yalnız ölçüm yapar, siteye dokunmaz. Kaynak dosyalar git dallarından okunur.
import json, re, random, subprocess, time, requests, collections, csv, io
from concurrent.futures import ThreadPoolExecutor
random.seed(3)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
g = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True).stdout
S = requests.Session(); DUR = collections.Counter(); R = {}
def al(u, ref, j=False):
    time.sleep(.7)
    if DUR['engel'] > 10: return None
    try:
        r = S.get(u, headers={'User-Agent': UA, 'Referer': ref}, timeout=30); r.encoding = 'utf-8'; DUR[r.status_code] += 1
        if r.status_code in (403, 429): DUR['engel'] += 1; time.sleep(10); return None
        return (r.json() if j else r.text) if r.status_code == 200 else None
    except Exception as e: DUR[type(e).__name__] += 1; return None
ADLAR = collections.Counter()
def titan(mid):
    t = al(f'https://1x2d.titan007.com/{mid}.js', f'https://1x2.titan007.com/oddslist/{mid}.htm'); o = {}
    G = re.search(r'game=Array\(([\s\S]*?)\);', t or '')
    for s in re.findall(r'"([^"]*)"', G.group(1) if G else ''):
        p = s.split('|')
        if len(p) < 13: continue
        ADLAR[p[2]] += 1
        k = 'wh' if re.search(r'will', p[2], re.I) else {'Pinnacle': 'pn', 'Crown': 'cr', 'Bet 365': 'b365'}.get(p[2])
        try: x = [float(p[i]) for i in (3, 4, 5, 10, 11, 12)]
        except ValueError: continue
        if k and all(y > 1 for y in x): o[k] = x
    return o
FIRMA = collections.Counter()
def titanou(mid):
    j = al(f'https://m.titan007.com/HandicapDataInterface.ashx?scheid={mid}&type=1&oddskind=1&isHalf=0', f'https://m.titan007.com/overunder/{mid}.htm', True) or {}; o = None
    for c in j.get('companies') or []:
        FIRMA[f"{c.get('companyId')}:{c.get('nameEn') or c.get('name') or c.get('nameCn') or ''}"] += 1
        if c.get('companyId') == 9 or re.search('will', str(c.get('nameEn') or ''), re.I):
            d = (c.get('details') or [{}])[0]; o = [d.get(k) for k in ('firstHomeOdds', 'firstDrawOdds', 'firstAwayOdds', 'homeOdds', 'drawOdds', 'awayOdds')]
    return o
BM = collections.Counter(); WHID = collections.Counter()
def flash(ev, geo='GB'):
    j = al(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={ev}&projectId=2&geoIpCode={geo}&geoIpSubdivisionCode={geo}1', 'https://www.flashscore.com/', True)
    try: d = j['data']['findOddsByEventId'] or {}
    except Exception: return None
    ad = {b['bookmaker']['id']: b['bookmaker']['name'] for b in ((d.get('settings') or {}).get('bookmakers') or []) if b.get('bookmaker')}
    o = {}
    for b in d.get('odds') or []:
        if b['bettingScope'] != 'FULL_TIME': continue
        n = ad.get(b['bookmakerId'], ''); wh = b['bookmakerId'] == 15 or 'will' in n.lower()
        if b['bettingType'] == 'HOME_DRAW_AWAY': BM[f"{geo} {b['bookmakerId']}:{n}"] += 1
        if not wh: continue
        WHID[f"{b['bookmakerId']}:{n}"] += 1; L = b['odds']; t = b['bettingType']
        if t == 'HOME_DRAW_AWAY': o['x'] = [[y['eventParticipantId'], y['opening'], y['value']] for y in L]
        elif t == 'OVER_UNDER':
            z = [y for y in L if str((y.get('handicap') or {}).get('value')) == '2.5']
            if len(z) >= 2: o['au'] = [[y.get('selection'), y['opening'], y['value']] for y in z]
        elif t == 'BOTH_TEAMS_TO_SCORE': o['kg'] = [[y.get('bothTeamsToScore'), y['opening'], y['value']] for y in L]
    return o
BUYUK = re.compile(r'^(English|Spanish|Italian|German|French|Turkey|Turkish|England|Spain|Italy|Germany|France|Holland|Portugal|Belgi)', re.I)
dolu = lambda L: L if L and all(a is not None and o and v and float(o) > 1 and float(v) > 1 for a, o, v in [(1, *z[1:]) for z in L]) else None
def fl(ev):
    f = flash(ev)
    return None if f is None else {k: v for k, v in f.items() if dolu(v) and len(v) == (3 if k == 'x' else 2)}
ek = {'EN': ['england_premier-league', 'england_championship'], 'DIGER': []}
# 1) Flashscore geçmişi: yıl başına, gerçekten dolu oranlar
E = collections.defaultdict(list)
for br in ('origin/bwin-ham', 'origin/betfair-ham'):
    L = g('ls-tree', '--name-only', br, 'ham/').split(); random.shuffle(L)
    for f in L[:900]:
        try: d = json.loads(g('show', br + ':' + f))['satir']
        except Exception: continue
        for i, r in d.items(): E[r['t'][:4]].append((i, r['t'], r['c'] + ' ' + r['l']))
R['flash'] = {}
with ThreadPoolExecutor(3) as ex:
    for y in sorted(E):
        P = random.sample(sorted(set(E[y])), min(60, len(set(E[y])))); T = list(ex.map(lambda p: fl(p[0]), P)); ok = [x for x in T if x is not None]
        R['flash'][y] = {'havuz': len(set(E[y])), 'n': len(ok), 'x': sum('x' in x for x in ok), 'au': sum('au' in x for x in ok), 'kg': sum('kg' in x for x in ok), 'hareket': sum('x' in x and any(z[1] != z[2] for z in x['x']) for x in ok)}
        print(y, R['flash'][y], flush=True)
# 2) Doğruluk: football-data WHCH/WHCD/WHCA ve WHH ile Flashscore / Titan
R['dogru'] = []
fd = {}
for y, lig in (('2425', 'E0'), ('2425', 'E1'), ('2324', 'E0')):
    t = al(f'https://www.football-data.co.uk/mmz4281/{y}/{lig}.csv', 'https://www.football-data.co.uk/')
    for r in csv.DictReader(io.StringIO((t or '').lstrip('\ufeff'))):
        if r.get('WHCH') and r.get('WHH'): dd = r['Date'].split('/'); fd[(f'{dd[2]}-{dd[1]}-{dd[0]}', r['HomeTeam'])] = [float(r[k]) for k in ('WHH', 'WHD', 'WHA', 'WHCH', 'WHCD', 'WHCA')] + [f"{r['FTHG']}-{r['FTAG']}"]
TT = collections.defaultdict(list)
for f in g('ls-tree', '--name-only', 'origin/titan-ham', 'ham/').split():
    if '2023-08' <= f[4:11] <= '2025-05':
        for i, r in json.loads(g('show', 'origin/titan-ham:' + f)).items():
            if r['lig'].startswith('England') or r['lig'].startswith('English'): TT[r['t']].append((r['h'], i, r['ms']))
FS = collections.defaultdict(list)
for br in ('origin/bwin-ham', 'origin/betfair-ham'):
    for s_ in ('england_premier-league__2024-2025', 'england_championship__2024-2025', 'england_premier-league__2023-2024'):
        try: d = json.loads(g('show', f'{br}:ham/{s_}.json'))['satir']
        except Exception: continue
        for i, r in d.items(): FS[r['t']].append((r['h'], i, r['ms']))
def bul(D, t, h, ms):
    a = {i for n, i, m in D.get(t, []) if m == ms and n.split()[0][:4].lower() == h.split()[0][:4].lower()}; return a.pop() if len(a) == 1 else None
K = list(fd.items()); random.shuffle(K); print('fd', len(K), 'tt', len(TT), 'fs', len(FS))
def bir(x):
    (t, h), o = x; i, j = bul(FS, t, h, o[6]), bul(TT, t, h, o[6])
    if not i or not j: return None
    return {'m': f'{t} {h}', 'fd': o[:6], 'fs': (fl(i) or {}).get('x'), 'tt': titan(j).get('wh')}
with ThreadPoolExecutor(3) as ex: R['dogru'] = [x for x in ex.map(bir, K[:160]) if x]
R['dur'] = {str(k): v for k, v in DUR.items()}; print(R['dur'], len(R['dogru']))
json.dump(R, open('sonda/sonuc2.json', 'w'), ensure_ascii=False, indent=1)
