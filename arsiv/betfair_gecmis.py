# Betfair geçmiş arşivi: Flashscore sezon sonuçları + Betfair (id 429, GB) açılış/kapanış oranları
# Kaldığı yerden devam eder (durum.json). Önce her ligin son 2 sezonu (güncel + önceki), sonra daha eskiler.
# Çıktı: ham/<lig>__<sezon>.json  satırlar: {t,s,c,l,h,a,iy,ms,bf:{ac,kp,acAU,kpAU,acKG,kpKG},b365:{ac,kp}}
# Kullanım: python betfair_gecmis.py <cikti_klasoru> <dakika>
import json, os, re, sys, time, datetime, requests

OUT = sys.argv[1] if len(sys.argv) > 1 else 'betfair-ham'
DK = float(sys.argv[2]) if len(sys.argv) > 2 else 50
# 3. değer 'bw' ise aynı tarama Bwin (id 2, DE) için yapılır: 1X2 + 2.5 Alt/Üst + KG geçmişi
BK, BUROID, GEO = ('bw', 2, 'DE') if len(sys.argv) > 3 and sys.argv[3] == 'bw' else ('bf', 429, 'GB')
BITIS = time.time() + DK * 60
os.makedirs(os.path.join(OUT, 'ham'), exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
F = dict(H); F['x-fsign'] = 'SW9D1eZo'
S = requests.Session()
SEZON_SAYI = 60  # sınır yok: Betfair oranı olan en eski sezona kadar (oranı olmayan sezonda o lig durur)

LIGLER = '''england/premier-league england/championship england/league-one england/league-two
spain/laliga spain/laliga2 italy/serie-a italy/serie-b germany/bundesliga germany/2-bundesliga germany/3-liga
france/ligue-1 france/ligue-2 france/national turkey/super-lig turkey/1-lig greece/super-league greece/super-league-2
austria/bundesliga austria/2-liga netherlands/eredivisie netherlands/eerste-divisie scotland/premiership scotland/championship
saudi-arabia/saudi-professional-league australia/a-league brazil/serie-a-betano brazil/serie-b argentina/liga-profesional usa/mls
poland/ekstraklasa poland/division-1 norway/eliteserien norway/obos-ligaen finland/veikkausliiga hungary/nb-i japan/j1-league
mexico/liga-mx south-korea/k-league-1 switzerland/super-league belgium/jupiler-pro-league portugal/liga-portugal denmark/superliga
sweden/allsvenskan sweden/superettan europe/champions-league europe/europa-league europe/conference-league
turkey/2-lig china/super-league asia/afc-champions-league south-america/copa-libertadores south-america/copa-sudamericana'''.split()

dpath = os.path.join(OUT, 'durum.json')
durum = json.load(open(dpath)) if os.path.exists(dpath) else {'lig': {}, 'bitti': {}, 'log': []}
istek = [0]

def al(u, h=H, json_=False):
    for dene in range(3):
        try:
            time.sleep(0.35); istek[0] += 1
            r = S.get(u, headers=h, timeout=30)
            if r.status_code in (403, 429):
                durum['log'].insert(0, f'{datetime.datetime.utcnow():%Y-%m-%d %H:%M} {r.status_code} {u[:80]}'); time.sleep(60); continue
            if r.status_code != 200: return None
            return r.json() if json_ else r.text
        except Exception:
            time.sleep(5)
    return None

def kaydet():
    json.dump(durum, open(dpath, 'w'), ensure_ascii=False)

def lig_bilgi(yol):
    x = durum['lig'].get(yol)
    if x and x.get('v') == 3: return None if x.get('yok') else x
    t = al(f'https://www.flashscore.com/football/{yol}/results/')
    if not t: durum['lig'][yol] = {'v': 3, 'yok': 1}; return None
    c = re.search(r'country_id\s*=\s*(\d+)', t); tt = re.search(r'tournamentTemplateId:\s*"(\w+)"', t)
    sz = re.findall(r'\{"id":(\d+),"name":"([^"]+)","pathname"', t)
    zy = re.search(r'ZY÷([^¬]*)', t); za = re.search(r'ZA÷[^:¬]*:\s*([^¬]*)', t)
    if not (c and tt and sz): durum['lig'][yol] = {'v': 3, 'yok': 1}; return None
    def yil(n): m = re.findall(r'\d{4}', n); return int(m[-1]) if m else 0
    sz = sorted({(int(i), n.replace('\\/', '/')) for i, n in sz}, key=lambda x: -yil(x[1]))[:SEZON_SAYI]
    sz = [[None, n] for _, n in sz]  # gerçek seasonId sezon sayfasından alınır
    b = {'c': c.group(1), 't': tt.group(1), 'sezon': sz, 'ulke': zy.group(1) if zy else yol.split('/')[0], 'ad': za.group(1).strip() if za else yol.split('/')[1]}
    eski = (durum['lig'].get(yol) or {}).get('sezon') or []
    ek = {n: i for i, n in eski if i}
    for x in b['sezon']: x[0] = ek.get(x[1])
    b['v'] = 3; durum['lig'][yol] = b; kaydet(); return b

def sezon_id(yol, b, k):
    if b['sezon'][k][0]: return b['sezon'][k][0]
    ek = '' if k == 0 else '-' + re.sub(r'\D+', '-', b['sezon'][k][1]).strip('-')
    t = al(f'https://www.flashscore.com/football/{yol}{ek}/results/')
    m = re.search(r'seasonId:\s*(\d+)', t or '')
    if not m: return None
    b['sezon'][k][0] = int(m.group(1)); kaydet(); return b['sezon'][k][0]

def maclar(b, sid):
    out, p, gor = [], 0, set()
    while p < 40:
        t = al(f'https://global.flashscore.ninja/2/x/feed/tr_1_{b["c"]}_{b["t"]}_{sid}_{p}_3_en_1', F)
        if not t or 'AA÷' not in t: break
        yeni = set(re.findall(r'AA÷(\w{8})', t)) - gor
        if not yeni: break
        gor |= yeni
        for blok in t.split('~'):
            if not blok.startswith('AA÷'): continue
            f = {}
            for x in blok.split('¬'):
                if '÷' in x:
                    k, v = x.split('÷', 1); f.setdefault(k, v)
            if f.get('AC') != '3' or 'AG' not in f or 'AH' not in f: continue  # yalnız normal sürede biten
            try:
                g1, g2 = int(f['AG']), int(f['AH']); s1, s2 = int(f.get('BC', 0)), int(f.get('BD', 0))
            except ValueError: continue
            if s1 > g1 or s2 > g2: continue
            out.append({'id': f['AA'], 'ko': int(f['AD']), 'h': f.get('AE'), 'a': f.get('AF'), 'jh': f.get('JA'), 'ja': f.get('JB'),
                        'iy': f'{g1 - s1}-{g2 - s2}', 'ms': f'{g1}-{g2}'})
        p += 1
    return {m['id']: m for m in out}.values()

def oran(j, buro, jh, ja):
    try: od = j['data']['findOddsByEventId']['odds'] or []
    except Exception: return None
    o = {}
    for b in od:
        if b['bookmakerId'] != buro or b['bettingScope'] != 'FULL_TIME': continue
        L = b['odds']; t = b['bettingType']
        if t == 'HOME_DRAW_AWAY':
            x = next((y for y in L if not y['eventParticipantId']), None); ev = next((y for y in L if y['eventParticipantId'] == jh), None); dp = next((y for y in L if y['eventParticipantId'] == ja), None)
            if x and ev and dp: o['ac'] = [ev['opening'], x['opening'], dp['opening']]; o['kp'] = [ev['value'], x['value'], dp['value']]
        elif t == 'OVER_UNDER':
            u = next((y for y in L if str((y.get('handicap') or {}).get('value')) == '2.5' and y.get('selection') == 'OVER'), None)
            a = next((y for y in L if str((y.get('handicap') or {}).get('value')) == '2.5' and y.get('selection') == 'UNDER'), None)
            if u and a: o['acAU'] = [u['opening'], a['opening']]; o['kpAU'] = [u['value'], a['value']]
        elif t == 'BOTH_TEAMS_TO_SCORE':
            y_ = next((y for y in L if y.get('bothTeamsToScore') is True), None); n_ = next((y for y in L if y.get('bothTeamsToScore') is False), None)
            if y_ and n_: o['acKG'] = [y_['opening'], n_['opening']]; o['kpKG'] = [y_['value'], n_['value']]
    def ok(v): return isinstance(v, list) and all(x and float(x) > 1 for x in v)
    o = {k: [float(x) for x in v] for k, v in o.items() if ok(v)}
    return o if 'ac' in o else None

def kesif():
    # Flashscore'daki bütün ülkeler ve ligler (bir kez)
    if durum.get('kesif'): return durum['kesif']
    t = al('https://www.flashscore.com/football/') or ''
    ulkeler = sorted(set(re.findall(r'href="/football/([a-z0-9-]+)/"', t)))
    L = []
    for u in ulkeler:
        if time.time() > BITIS: return []
        tt = al(f'https://www.flashscore.com/football/{u}/') or ''
        for l in sorted(set(re.findall(rf'href="/football/{u}/([a-z0-9-]+)/"', tt))):
            if l not in ('results', 'fixtures', 'standings', 'archive', 'news', 'odds'): L.append(f'{u}/{l}')
    durum['kesif'] = L; kaydet(); print('keşif:', len(ulkeler), 'ülke,', len(L), 'lig', flush=True)
    return L

def isle(yol, b, sid, sad):
    anahtar = f'{yol}|{sid}'
    if durum['bitti'].get(anahtar): return True
    dosya = os.path.join(OUT, 'ham', yol.replace('/', '_') + '__' + re.sub(r'\W', '-', sad) + '.json')
    eski = json.load(open(dosya)) if os.path.exists(dosya) else {'satir': {}, 'yok': []}
    yok = set(eski['yok']); n0 = len(eski['satir'])
    for m in sorted(maclar(b, sid), key=lambda m: -m['ko']):  # yeni maçlar önce
        if time.time() > BITIS: json.dump(eski, open(dosya, 'w'), ensure_ascii=False); return False
        if m['id'] in eski['satir'] or m['id'] in yok: continue
        j = al(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={m["id"]}&projectId=2&geoIpCode={GEO}&geoIpSubdivisionCode={GEO}1', H, True)
        bf = oran(j, BUROID, m['jh'], m['ja']) if j else None
        if not bf:
            yok.add(m['id']); eski['yok'] = sorted(yok)
            if len(yok) >= 15 and not eski['satir']:  # bu sezonda Betfair yok → ligin daha eski sezonlarına inme
                durum.setdefault('olu', {})[yol] = sad; durum['bitti'][anahtar] = 0; json.dump(eski, open(dosya, 'w'), ensure_ascii=False); kaydet(); return True
            continue
        d = datetime.datetime.utcfromtimestamp(m['ko'] + 3 * 3600)
        eski['satir'][m['id']] = {'t': d.strftime('%Y-%m-%d'), 's': d.strftime('%H:%M'), 'c': b['ulke'], 'l': b['ad'], 'h': m['h'], 'a': m['a'],
                                  'iy': m['iy'], 'ms': m['ms'], BK: bf, 'b365': oran(j, 16, m['jh'], m['ja']), **({'wh': oran(j, 15, m['jh'], m['ja'])} if GEO == 'GB' else {})}  # William Hill aynı GB yanıtında
        if len(eski['satir']) % 50 == 0: json.dump(eski, open(dosya, 'w'), ensure_ascii=False)
    json.dump(eski, open(dosya, 'w'), ensure_ascii=False)
    durum['bitti'][anahtar] = len(eski['satir']); kaydet()
    print(f'{yol} {sad}: {len(eski["satir"])} maç (+{len(eski["satir"]) - n0}), betfair yok {len(yok)}', flush=True)
    return True

TUM = LIGLER + [l for l in kesif() if l not in LIGLER]
olu_sira = {}
for k in range(SEZON_SAYI):  # önce bütün liglerin güncel sezonu, sonra bir önceki... (sınırsız)
    var = False
    for yol in TUM:
        if time.time() > BITIS: break
        b = lig_bilgi(yol)
        if not b or k >= len(b['sezon']): continue
        olu = durum.get('olu', {}).get(yol)
        adlar = [n for _, n in b['sezon']]
        if olu in adlar and adlar.index(olu) < k: continue
        var = True
        sid = sezon_id(yol, b, k)
        if sid: isle(yol, b, sid, b['sezon'][k][1])
        else: print('sezon bulunamadı:', yol, b['sezon'][k][1], flush=True)
    if not var or time.time() > BITIS: break
if time.time() < BITIS: open(os.path.join(OUT, 'TAMAM'), 'w').write('tamam')  # her şey bitti
durum['log'] = durum['log'][:30]; durum['son'] = f'{datetime.datetime.utcnow():%Y-%m-%d %H:%M} istek {istek[0]}'
kaydet()
print('istek', istek[0])
