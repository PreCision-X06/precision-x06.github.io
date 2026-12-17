import json, re, os, requests, time
os.makedirs('sonuc3', exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
S = requests.Session(); S.headers.update(UA)
feed = S.get('https://global.flashscore.ninja/2/x/feed/f_1_0_3_en_1', headers={'x-fsign': 'SW9D1eZo', 'Referer': 'https://www.flashscore.com/'}, timeout=25).text
open('sonuc3/feed.txt', 'w', encoding='utf-8').write(feed)
lig = ''; maclar = []
for blok in feed.split('~'):
    if blok.startswith('ZA÷'):
        lig = blok.split('¬')[0][3:]
    elif blok.startswith('AA÷'):
        f = dict(p.split('÷', 1) for p in blok.split('¬') if '÷' in p)
        maclar.append({'id': f.get('AA'), 'ts': f.get('AD'), 'ev': f.get('AE'), 'dep': f.get('AF'), 'lig': lig, 'evp': f.get('PX'), 'depp': f.get('PY')})
def oran(mid):
    r = S.get(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={mid}&projectId=2&geoIpCode=DE&geoIpSubdivisionCode=DE1', headers={'Referer': 'https://www.flashscore.com/'}, timeout=25)
    d = r.json()['data']['findOddsByEventId']; o = {}
    for b in d.get('odds') or []:
        if b['bookmakerId'] != 16 or b['bettingScope'] != 'FULL_TIME': continue
        t = b['bettingType']
        for x in b['odds']:
            if t == 'HOME_DRAW_AWAY': k = '1x2_' + (x['eventParticipantId'] or 'X')
            elif t == 'OVER_UNDER': k = 'ou_' + str((x.get('handicap') or {}).get('value')) + '_' + str(x.get('selection'))
            elif t == 'BOTH_TEAMS_TO_SCORE': k = 'kg_' + str(x.get('bothTeamsToScore'))
            else: continue
            o[k] = [x['opening'], x['value']]
    return o
t0 = time.time()
for m in maclar:
    try: m['b365'] = oran(m['id'])
    except Exception as e: m['hata'] = repr(e)
json.dump({'sure': round(time.time() - t0, 1), 'adet': len(maclar), 'b365li': sum(1 for m in maclar if m.get('b365')), 'maclar': maclar}, open('sonuc3/ozet.json', 'w'), ensure_ascii=False, indent=0)
print(len(maclar), sum(1 for m in maclar if m.get('b365')), round(time.time() - t0, 1))
