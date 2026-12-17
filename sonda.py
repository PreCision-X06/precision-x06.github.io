import json, re, os, requests
os.makedirs('sonuc5', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
F = dict(H); F['x-fsign'] = 'SW9D1eZo'
out = {}
r = requests.get('https://www.flashscore.com/football/england/premier-league-2024-2025/results/', headers=H, timeout=30)
t = r.text; open('sonuc5/pl.html', 'w').write(t)
ids = set(re.findall(r'AA÷([A-Za-z0-9]{8})', t)); out['ilk'] = len(ids)
for k in ['allEventsCount', 'initialFeeds', 'seasonId', 'season_id', 'tournamentStageId', 'feed']:
    out['ctx_' + k] = [t[m.start()-150:m.start()+200] for m in re.finditer(k, t)][:3]
cs = ['tr_1_198_dYlOSQOD_{p}_3_en_1', 'tr_1_198_xjLzNo5G_{p}_3_en_1', 'tr_1_198_dYlOSQOD_lAkHuyP3_{p}_3_en_1', 'tr_1_198_xjLzNo5G_lAkHuyP3_{p}_3_en_1', 'r_1_198_dYlOSQOD_{p}_3_en_1']
for c in cs:
    for p in [1, 2]:
        u = 'https://global.flashscore.ninja/2/x/feed/' + c.format(p=p)
        try:
            rr = requests.get(u, headers=F, timeout=30); x = set(re.findall(r'AA÷([A-Za-z0-9]{8})', rr.text))
            out[c.format(p=p)] = [rr.status_code, len(rr.text), len(x), len(x - ids)]
        except Exception as e: out[c] = repr(e)
r = requests.get('https://www.flashscore.com/football/england/premier-league/archive/', headers=H, timeout=30)
out['arsiv'] = sorted(set(re.findall(r'href="(/football/england/premier-league-[0-9-]+/)"', r.text)))[:12]
r = requests.get('https://www.flashscore.com/football/brazil/serie-a-betano/archive/', headers=H, timeout=30)
out['arsiv_br'] = [r.status_code, sorted(set(re.findall(r'href="(/football/brazil/[a-z0-9-]+/)"', r.text)))[:12]]
json.dump(out, open('sonuc5/ozet.json', 'w'), indent=1, ensure_ascii=False)
