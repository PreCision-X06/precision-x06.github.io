import json, os, re, requests, time
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
out = {'ornek': []}
def oyun(mid):
    try:
        r = requests.get(f'https://1x2d.titan007.com/{mid}.js', headers={**H, 'Referer': f'https://1x2.titan007.com/oddslist/{mid}.htm'}, timeout=30)
        r.encoding = 'utf-8'; t = r.text
        m = re.search(r'game=Array\((.*?)\);', t, re.S); g = re.findall(r'"([^"]*)"', m.group(1)) if m else []
        lig = re.search(r'var matchname="([^"]*)"', t); ev = re.search(r'var hometeam="([^"]*)"', t); dp = re.search(r'var guestteam="([^"]*)"', t); tm = re.search(r'var MatchTime="([^"]*)"', t)
        bk = {x.split('|')[2]: x.split('|')[3:6] + x.split('|')[10:13] for x in g if x.split('|')[2] in ('Pinnacle', 'Bet 365', 'Bwin', 'Betfair', 'Crown', 'SBOBET')}
        return {'id': mid, 'lig': lig and lig.group(1), 'mac': f"{ev and ev.group(1)} - {dp and dp.group(1)}", 't': tm and tm.group(1), 'buro': len(g), 'sec': bk}
    except Exception as e: return {'id': mid, 'hata': repr(e)}
for mid in list(range(2300000, 3100001, 50000)):
    for d in range(0, 40, 7):
        o = oyun(mid + d); out['ornek'].append(o)
        if o.get('buro', 0) > 20: break
        time.sleep(0.3)
for ad, u in [('ah1', 'https://vip.titan007.com/AsianOdds_n.aspx?id=3123711&l=0'), ('ah2', 'https://vip.titan007.com/changeDetail/handicap.aspx?id=3123711&companyID=3&l=0'),
              ('ah3', 'https://vip.titan007.com/OverDown_n.aspx?id=3123711&l=0'), ('ah4', 'https://zq.titan007.com/analysis/3123711cn.htm'),
              ('crown1x2', 'https://vip.titan007.com/changeDetail/1x2.aspx?id=3123711&companyid=3&l=0')]:
    try:
        r = requests.get(u, headers={**H, 'Referer': 'https://live.titan007.com/'}, timeout=30); r.encoding = r.apparent_encoding or 'utf-8'
        t = r.text; open(f'crown/{ad}.txt', 'w', encoding='utf-8').write(t[:300000])
        i = max(t.find('皇冠'), t.find('Crown')); out[ad] = [r.status_code, len(t), t[max(0, i-300):i+700] if i >= 0 else t[:500]]
    except Exception as e: out[ad] = repr(e)
json.dump(out, open('crown/ozet2.json', 'w'), ensure_ascii=False, indent=1)
