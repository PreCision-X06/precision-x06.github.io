import json, re, os, requests
os.makedirs('sonuc2', exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
def g(u, headers=None):
    h = dict(UA); h.update(headers or {}); return requests.get(u, headers=h, timeout=25)
def kaydet(ad, s):
    open('sonuc2/' + ad, 'w', encoding='utf-8').write(s)
out = {}
mid = 'MLnaq09N'  # Kizilyildiz-Trabzonspor
geo = {}
for gc in ['TR','GB','DE','IT','ES','CY','IE','MT','AT','GR','DK','SE','AU','CA','MX','BR','NG','IN','BG','CZ','PL','NL','FR','US','JP','ZA','AR','CO']:
    try:
        r = g(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={mid}&projectId=2&geoIpCode={gc}&geoIpSubdivisionCode={gc}1', {'Referer': 'https://www.flashscore.com/'})
        ids = sorted(set(re.findall(r'"bookmakerId":(\d+)', r.text)))
        names = sorted(set(re.findall(r'"id":(\d+),"name":"([^"]+)"', r.text)))
        geo[gc] = {'kod': r.status_code, 'boy': len(r.text), 'ids': ids, 'adlar': names}
        if '16' in ids: kaydet(f'flash_{mid}_{gc}.json', r.text)
    except Exception as e: geo[gc] = repr(e)
out['flash_geo'] = geo
for pid in [1, 3, 4, 5, 6, 10, 16, 20, 46]:
    try:
        r = g(f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={mid}&projectId={pid}&geoIpCode=TR&geoIpSubdivisionCode=TR34', {'Referer': 'https://www.flashscore.com/'})
        ids = sorted(set(re.findall(r'"bookmakerId":(\d+)', r.text)))
        out[f'flash_proj{pid}'] = [r.status_code, len(r.text), ids]
        if '16' in ids: kaydet(f'flash_{mid}_p{pid}.json', r.text)
    except Exception as e: out[f'flash_proj{pid}'] = repr(e)
for u in [f'https://www.betexplorer.com/match-odds-old/{mid}/1/1x2/', f'https://www.betexplorer.com/match-odds/{mid}/1/1x2/bestOdds/',
          f'https://www.betexplorer.com/match-odds-old/{mid}/1/ou/', f'https://www.betexplorer.com/match-odds-old/{mid}/1/bts/']:
    try:
        r = g(u, {'Referer': 'https://www.betexplorer.com/football/europe/conference-league/crvena-zvezda-trabzonspor/MLnaq09N/', 'X-Requested-With': 'XMLHttpRequest'})
        t = r.text.replace('\\"', '"').replace('\\/', '/')
        i = t.lower().find('bet365')
        out[u] = [r.status_code, len(r.text), t[max(0, i-200):i+1500] if i >= 0 else None]
        kaydet('betex_' + u.split('/')[-3] + '_' + u.split('/')[-2] + '.txt', r.text[:200000])
    except Exception as e: out[u] = repr(e)
json.dump(out, open('sonuc2/ozet.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False)[:3000])
