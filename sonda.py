import json, re, os, requests
os.makedirs('sonuc4', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
out = {}
for sezon in ['premier-league-2023-2024', 'premier-league-2024-2025']:
    r = requests.get(f'https://www.flashscore.com/football/england/{sezon}/results/', headers=H, timeout=30)
    ids = re.findall(r'AA÷([A-Za-z0-9]{8})', r.text)
    out[sezon] = {'kod': r.status_code, 'boy': len(r.text), 'mac_id': len(ids), 'ornek': ids[:3]}
    open(f'sonuc4/{sezon}.html', 'w').write(r.text[:300000])
    for mid in ids[:2]:
        for geo in ['GB', 'DE']:
            rr = requests.get(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={mid}&projectId=2&geoIpCode={geo}&geoIpSubdivisionCode={geo}1', headers=H, timeout=30)
            t = rr.text
            bk = sorted(set(re.findall(r'"bookmakerId":(\d+)', t)))
            ozet = {}
            try:
                for b in rr.json()['data']['findOddsByEventId']['odds']:
                    if b['bookmakerId'] in (429, 16, 2) and b['bettingScope'] == 'FULL_TIME' and b['bettingType'] == 'HOME_DRAW_AWAY':
                        ozet[b['bookmakerId']] = [(x['opening'], x['value']) for x in b['odds']]
            except Exception as e: ozet['hata'] = repr(e)
            out[f'{sezon}_{mid}_{geo}'] = {'kod': rr.status_code, 'bk': bk, '1x2': ozet}
json.dump(out, open('sonuc4/ozet.json', 'w'), indent=1)
print(json.dumps(out)[:2000])
