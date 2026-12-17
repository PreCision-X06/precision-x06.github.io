import json, os, re, requests, time
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://live.titan007.com/'}
out = {}
for ad, u in [('over_bf', 'https://bf.titan007.com/football/Over_20241215.htm'), ('over_live', 'https://live.titan007.com/football/Over_20241215.htm'),
              ('oldindex', 'https://live.titan007.com/oldIndexall.aspx?d=2024-12-15'), ('ut_date', 'https://live.titan007.com/vbsxml/bfdata_ut.js?date=2024-12-15'),
              ('bfdata_old', 'https://live.titan007.com/vbsxml/bfdata.js?date=2024-12-15'), ('index_date', 'https://live.titan007.com/index2in1.aspx?d=2024-12-15'),
              ('result', 'https://live.titan007.com/vbsxml/result.js?date=2024-12-15'), ('old2', 'https://bf.titan007.com/football/hg/Over_20241215.htm')]:
    try:
        r = requests.get(u, headers=H, timeout=30); r.encoding = r.apparent_encoding or 'utf-8'; t = r.text
        ids = re.findall(r'(?:ScheduleID|showgoallist\(|\b)(2[67]\d{5})\b', t)
        out[ad] = [r.status_code, len(t), len(set(ids)), sorted(set(ids))[:5], t[:300]]
    except Exception as e: out[ad] = repr(e)
json.dump(out, open('crown/ozet4.json', 'w'), ensure_ascii=False, indent=1)
