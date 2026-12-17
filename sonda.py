import json, os, re, requests, time
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
out = []
for mid in [3124700, 3124500, 3124300, 3123000, 3120000, 3110000, 3100000]:
    t0 = time.time()
    try:
        r = requests.get(f'https://1x2d.titan007.com/{mid}.js', headers={**H, 'Referer': f'https://1x2.titan007.com/oddslist/{mid}.htm'}, timeout=30); r.encoding = 'utf-8'; t = r.text
        g = re.search(r'game=Array\(([\s\S]*?)\);', t); n = len(re.findall(r'"([^"]*)"', g.group(1))) if g else -1
        out.append([mid, r.status_code, len(t), n, round(time.time() - t0, 2), (re.search(r'var MatchTime="([^"]*)"', t) or [0, ''])[1], (re.search(r'var matchname="([^"]*)"', t) or [0, ''])[1], 'Pinnacle' in t, 'Crown' in t, t[:120]])
    except Exception as e: out.append([mid, repr(e)])
json.dump(out, open('crown/ozet3.json', 'w'), ensure_ascii=False, indent=1)
