import json, os, re, requests
os.makedirs('kor_veri', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/'}
out = {}
r = requests.get('https://www.flashscore.com/team/crvena-zvezda/ncRzHK14/results/', headers=H, timeout=30)
t = r.text; ids = re.findall(r'AA÷([A-Za-z0-9]{8})', t)
out['takim'] = [r.status_code, len(t), len(ids), ids[:5]]
bl = [b for b in t.split('~') if b.startswith('AA÷')][:3]
out['ornek'] = [b[:400] for b in bl]
H2 = dict(H); H2['x-fsign'] = 'SW9D1eZo'
if ids:
    s = requests.get('https://global.flashscore.ninja/2/x/feed/df_st_1_' + ids[0], headers=H2, timeout=30).text
    out['stat'] = s[:3000]
json.dump(out, open('kor_veri/fs_takim.json', 'w'), ensure_ascii=False, indent=1)
