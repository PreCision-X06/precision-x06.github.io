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
# A) Titan geçmişi
H = collections.defaultdict(list)
for f in g('ls-tree', '--name-only', 'origin/titan-ham', 'ham/').split():
    if f[-7:-5] not in ('02', '04', '09', '11'): continue
    for i, r in json.loads(g('show', 'origin/titan-ham:' + f)).items(): H[f[4:8]].append((i, bool(BUYUK.match(r['lig'])), r['lig'], r['t']))
R['titan'] = {}
with ThreadPoolExecutor(3) as ex:
    for y in sorted(H):
        b = random.sample([x for x in H[y] if x[1]], 25); d = random.sample([x for x in H[y] if not x[1]], 25)
        P = b + d; T = list(ex.map(lambda x: titan(x[0]), P)); O = list(ex.map(lambda x: titanou(x[0]), P[:12]))
        v = [1 if 'wh' in t else 0 for t in T]; w = [t['wh'] for t in T if 'wh' in t]
        R['titan'][y] = {'mac': len(H[y]), 'buyuk': sum(v[:25]), 'diger': sum(v[25:]), 'hareketli': sum(x[:3] != x[3:] for x in w), 'marj': round(sum(sum(1 / z for z in x[3:]) for x in w) / max(1, len(w)), 4), 'ou': sum(1 for x in O if x), 'ouOrnek': next((x for x in O if x), None), 'ornek': next(([p[2], p[3], t['wh'], t.get('b365')] for p, t in zip(P, T) if 'wh' in t), None)}
        print(y, json.dumps(R['titan'][y], ensure_ascii=False), flush=True)
R['titanAd'] = [x for x in ADLAR if re.search('will|bet|bw|lad|pin', x, re.I)][:40]; R['ouFirma'] = FIRMA.most_common(40); print(R['titanAd'], R['ouFirma'], DUR, flush=True)
# B) Flashscore geçmişi (id'ler Betfair/Bwin taramalarından)
E = collections.defaultdict(list)
for br in ('origin/bwin-ham', 'origin/betfair-ham'):
    L = g('ls-tree', '--name-only', br, 'ham/').split(); random.shuffle(L)
    L = [f for f in L if re.search('england_(premier|champ)|spain_laliga|turkey_super|italy_serie-a|germany_bund', f)] + L[:140]
    for f in L:
        try: d = json.loads(g('show', br + ':' + f))['satir']
        except Exception: continue
        for i, r in d.items(): E[r['t'][:4]].append(i)
R['flash'] = {}
with ThreadPoolExecutor(3) as ex:
    for y in sorted(E):
        P = random.sample(sorted(set(E[y])), min(30, len(set(E[y])))); T = [x for x in ex.map(flash, P)]
        ok = [x for x in T if x is not None]; R['flash'][y] = {'n': len(P), 'yanit': len(ok), 'x': sum('x' in x for x in ok), 'au': sum('au' in x for x in ok), 'kg': sum('kg' in x for x in ok), 'ornek': next((x for x in ok if 'au' in x), next((x for x in ok if x), None))}
        print(y, json.dumps(R['flash'][y], ensure_ascii=False), flush=True)
R['bm'] = BM.most_common(40); R['whid'] = WHID.most_common(); print(R['bm'], R['whid'], DUR, flush=True)
# C) Bugün + yarın: bülten maçları
R['canli'] = []
for t in ('2027-01-01', '2027-01-02'):
    try: M = list(json.loads(g('show', f'origin/veri:kv/gun_{t}.json'))['m'].values())
    except Exception: continue
    M = [m for m in M if m.get('fs') and not m.get('iptal')]; M = random.sample(M, min(30, len(M)))
    for m in M:
        f = flash(m['fs']); tt = titan(m['tt']) if m.get('tt') else None
        R['canli'].append({'l': f"{m['c']} {m['l']}", 'ad': m['h'] + '-' + m['a'], 'fs': f, 'tt': (tt or {}).get('wh') if tt is not None else 'yok', 'fsH': m.get('fsH'), 'fsA': m.get('fsA')})
# D) football-data.co.uk
R['fd'] = {}
for y in ('1920', '2223', '2425', '2526', '2627'):
    t = al(f'https://www.football-data.co.uk/mmz4281/{y}/E0.csv', 'https://www.football-data.co.uk/')
    rows = list(csv.DictReader(io.StringIO((t or '').lstrip('\ufeff')))); R['fd'][y] = {'mac': len(rows), **{k: sum(1 for r in rows if r.get(k)) for k in ('WHH', 'WHCH')}}
R['dur'] = {str(k): v for k, v in DUR.items()}; print(R['fd'], R['dur'])
json.dump(R, open('sonda/sonuc.json', 'w'), ensure_ascii=False, indent=1)
