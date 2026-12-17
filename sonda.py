import json, re, os, requests
os.makedirs('sonuc6', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
F = dict(H); F['x-fsign'] = 'SW9D1eZo'
out = {}
t = requests.get('https://www.flashscore.com/football/england/premier-league-2024-2025/results/', headers=H, timeout=30).text
ids = set(re.findall(r'AA÷([A-Za-z0-9]{8})', t))
base = 'https://global.flashscore.ninja/2/x/feed/'
cs = []
for a in ['dYlOSQOD', 'xjLzNo5G', 'lAkHuyP3']:
    for mid in ['184_', '']:
        for p in ['1', '2', '0']:
            cs.append(f'tr_1_198_{a}_{mid}{p}_3_en_1')
for c in cs:
    try:
        rr = requests.get(base + c, headers=F, timeout=30); x = set(re.findall(r'AA÷([A-Za-z0-9]{8})', rr.text))
        out[c] = [rr.status_code, len(rr.text), len(x), len(x - ids)]
    except Exception as e: out[c] = repr(e)
# js dosyalarinda feed kalibi ara
js = re.findall(r'src="(https://static\.flashscore\.com/res/_fs/build/[^"]+\.js)"', t)
out['js'] = js[:20]
bul = {}
for u in js[:25]:
    try:
        s = requests.get(u, headers=H, timeout=30).text
        for m in re.finditer(r'"tr_"|\'tr_\'|`tr_|tr_\$\{|"tr"', s):
            bul.setdefault(u.split('/')[-1], []).append(s[max(0, m.start()-300):m.start()+300])
    except Exception as e: pass
out['js_tr'] = {k: v[:3] for k, v in bul.items()}
json.dump(out, open('sonuc6/ozet.json', 'w'), indent=1, ensure_ascii=False)
