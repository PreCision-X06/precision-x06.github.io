# William Hill geçmiş arşivi: Flashscore oran yanıtı (büro 15, GB). Maç listesi betfair-ham + bwin-ham dallarından gelir; yeniden eskiye, kaldığı yerden sürer.
# Çıktı: ham/<YYYY-MM>.json {"satir": {id: {t,s,c,l,h,a,iy,ms,wh:{ac,kp,acAU,kpAU,acKG,kpKG}}}, "yok": [id]}
# Ev/deplasman tarafı, aynı yanıttaki Betfair/Bet365 oranının arşivdeki değeriyle bulunur (bulunamazsa Flashscore sırası: ev, dep).
# Kullanım: python wh_gecmis.py <cikti> <dakika> <betfair-ham/ham> <bwin-ham/ham>
import sys, os, json, glob, time, threading, collections, requests
from concurrent.futures import ThreadPoolExecutor
WH = 15
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
say = collections.Counter()
def sayi(v):
    try: x = [float(y) for y in v]
    except (TypeError, ValueError): return None
    return x if all(y > 1 for y in x) else None
def ucl(L):
    x = [y for y in L if not y.get('eventParticipantId')]; d = [y for y in L if y.get('eventParticipantId')]
    return (x[0], d[0], d[1]) if len(x) == 1 and len(d) == 2 else None
def coz(j, r):
    od = [b for b in (((j.get('data') or {}).get('findOddsByEventId') or {}).get('odds') or []) if b.get('bettingScope') == 'FULL_TIME']
    H = {b['bookmakerId']: ucl(b['odds']) for b in od if b['bettingType'] == 'HOME_DRAW_AWAY'}
    w = H.get(WH)
    if not w: return None
    x, d1, d2 = w; ters = 0
    for bid, ref in ((429, r.get('bf')), (16, r.get('b365'))):
        u = H.get(bid)
        if not u or not ref or not ref.get('ac') or not ref.get('kp'): continue
        h = {u[1]['eventParticipantId']: u[1], u[2]['eventParticipantId']: u[2]}; a, b = h.get(d1['eventParticipantId']), h.get(d2['eventParticipantId'])
        if not a or not b: continue
        f = lambda ev, dp: sum(abs(float(ev[k] or 0) - ref[z][0]) + abs(float(dp[k] or 0) - ref[z][2]) for k, z in (('opening', 'ac'), ('value', 'kp')))
        try: duz, tr = f(a, b), f(b, a)
        except (TypeError, ValueError): continue
        if abs(duz - tr) > 1e-6: ters = tr < duz; say['taraf_bulundu'] += 1; say['sira_ters'] += bool(ters); break
    if ters: d1, d2 = d2, d1
    o = {'ac': sayi([d1['opening'], x['opening'], d2['opening']]), 'kp': sayi([d1['value'], x['value'], d2['value']])}
    for b in od:
        if b['bookmakerId'] != WH: continue
        if b['bettingType'] == 'OVER_UNDER':
            z = {y.get('selection'): y for y in b['odds'] if str((y.get('handicap') or {}).get('value')) == '2.5'}; p = (z.get('OVER'), z.get('UNDER')); e = 'AU'
        elif b['bettingType'] == 'BOTH_TEAMS_TO_SCORE':
            z = {y.get('bothTeamsToScore'): y for y in b['odds']}; p = (z.get(True), z.get(False)); e = 'KG'
        else: continue
        if all(p): o['ac' + e] = sayi([q['opening'] for q in p]); o['kp' + e] = sayi([q['value'] for q in p])
    o = {k: v for k, v in o.items() if v}
    return o if 'ac' in o and 'kp' in o else None

def yon_duzelt(o, r):
    # Ev/deplasman sağlaması: aynı maçın Betfair / Bwin / Bet365 oranına göre açıkça ters duruyorsa çevrilir
    fark = 0
    for b in (r.get('bf'), r.get('bw'), r.get('b365')):
        for k in ('ac', 'kp'):
            x, y = (b or {}).get(k), o.get(k)
            if x and y: fark += abs(1 / y[0] - 1 / x[0]) + abs(1 / y[2] - 1 / x[2]) - abs(1 / y[2] - 1 / x[0]) - abs(1 / y[0] - 1 / x[2])
    if fark > .12:
        for k in ('ac', 'kp'): o[k] = o[k][::-1]
        say['yon_duzeltildi'] += 1
    return o

if __name__ == '__main__':
    OUT, DK = sys.argv[1], float(sys.argv[2]); BITIS = time.time() + DK * 60; os.makedirs(os.path.join(OUT, 'ham'), exist_ok=True)
    M = {}
    for kl in sys.argv[3:]:
        for yol in glob.glob(os.path.join(kl, '*.json')):
            for i, r in json.load(open(yol, encoding='utf-8'))['satir'].items():
                if i in M: M[i] = {**r, **{k: v for k, v in M[i].items() if v}}
                else: M[i] = r
    AY = collections.defaultdict(list)
    for i, r in M.items(): AY[r['t'][:7]].append(i)
    yer = threading.local(); engel = [0]
    def al(i):
        r = M[i]
        if 'wh' in r: say['hazir'] += 1; return i, r['wh'] or 0  # Betfair taramasında birlikte kaydedilmiş
        S = getattr(yer, 's', None) or requests.Session(); yer.s = S
        for d in range(3):
            if time.time() > BITIS or engel[0] >= 6: return i, None
            time.sleep(.4)
            try:
                q = S.get(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={i}&projectId=2&geoIpCode=GB&geoIpSubdivisionCode=GB1', headers=UA, timeout=30); say['istek'] += 1
                if q.status_code in (403, 429): engel[0] += 1; say['engel'] += 1; time.sleep(60); continue
                if q.status_code != 200: say[q.status_code] += 1; return i, None
                j = q.json()
                if not isinstance((j.get('data') or {}).get('findOddsByEventId'), dict): return i, 0
                engel[0] = 0; return i, coz(j, r) or 0
            except Exception as e: say[type(e).__name__] += 1; time.sleep(5)
        return i, None
    top = kalan = 0
    with ThreadPoolExecutor(2) as ex:
        for ay in sorted(AY, reverse=True):
            yol = os.path.join(OUT, 'ham', ay + '.json'); V = json.load(open(yol, encoding='utf-8')) if os.path.exists(yol) else {'satir': {}, 'yok': []}
            for i, v in V['satir'].items():
                if i in M: yon_duzelt(v['wh'], M[i])
            yok = set(V['yok']); L = sorted((i for i in AY[ay] if i not in V['satir'] and i not in yok), key=lambda i: M[i]['t'], reverse=True)
            for k in range(0, len(L), 100):
                if time.time() > BITIS or engel[0] >= 6: break
                for i, o in ex.map(al, L[k:k + 100]):
                    if o is None: continue
                    if o: V['satir'][i] = {**{z: M[i].get(z) for z in ('t', 's', 'c', 'l', 'h', 'a', 'iy', 'ms')}, 'wh': yon_duzelt(o, M[i])}; say['yeni'] += 1
                    else: yok.add(i)
            V['yok'] = sorted(yok)
            if L or V['satir']: json.dump(V, open(yol, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            top += len(V['satir']); kalan += sum(1 for i in AY[ay] if i not in V['satir'] and i not in yok)
    json.dump({'toplam': top, 'kalan': kalan, 'liste': len(M), 'say': {str(k): v for k, v in say.items()}}, open(os.path.join(OUT, 'durum.json'), 'w'))
    if not kalan: open(os.path.join(OUT, 'TAMAM'), 'w').write('tamam')
    elif os.path.exists(os.path.join(OUT, 'TAMAM')): os.remove(os.path.join(OUT, 'TAMAM'))
    print('William Hill toplam', top, 'kalan', kalan, dict(say))
