import json, os, re, requests
os.makedirs('kor_veri', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo'}
out = {}
for mid in ['jXP8f29S', '44RKa9ke']:
    for f in [f'df_st_1_{mid}', f'df_sui_1_{mid}', f'dc_1_{mid}']:
        try:
            r = requests.get('https://global.flashscore.ninja/2/x/feed/' + f, headers=H, timeout=30)
            t = r.text; i = t.lower().find('corner')
            out[f] = [r.status_code, len(t), t[max(0, i-300):i+300] if i >= 0 else t[:300]]
        except Exception as e: out[f] = repr(e)
json.dump(out, open('kor_veri/fs_stat.json', 'w'), ensure_ascii=False, indent=1)
