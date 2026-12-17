import os, requests, re
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://live.titan007.com/'}
o = []
for u in ['https://bf.titan007.com/football/Next_20261218.htm', 'https://bf.titan007.com/football/Next_20261219.htm', 'https://bf.titan007.com/football/next_20261218.htm',
          'https://live.titan007.com/football/Next_20261218.htm', 'https://bf.titan007.com/football/Over_20261217.htm']:
    try:
        r = requests.get(u, headers=H, timeout=40); r.encoding = r.apparent_encoding or 'utf-8'; t = r.text
        i = t.find("sId="); o.append(f"{u} {r.status_code} {len(t)} sId:{t.count('sId=')} || {t[i-200:i+900] if i>=0 else t[:600]}")
    except Exception as e: o.append(f'{u} {e!r}')
open('crown/next.txt', 'w', encoding='utf-8').write('\n\n'.join(o))
