import json, os, re, requests, time
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}
out = {}
def al(ad, u, ref=None, n=2500):
    try:
        h = dict(H); h['Referer'] = ref or u
        r = requests.get(u, headers=h, timeout=30); r.encoding = r.apparent_encoding or 'utf-8'
        t = r.text; open(f'crown/{ad}.txt', 'w', encoding='utf-8').write(t[:400000])
        out[ad] = [r.status_code, len(t), t[:n]]
        return t
    except Exception as e: out[ad] = repr(e); return ''
# titan007: günün maç listesi
t = al('titan_liste', f'https://live.titan007.com/vbsxml/bfdata_ut.js?r=007{int(time.time()*1000)}', 'https://live.titan007.com/')
ids = re.findall(r'A\[\d+\]="(\d{6,8})\^', t) or re.findall(r'\b(2\d{6})\b', t)
out['titan_ids'] = ids[:10]
for i, mid in enumerate(ids[:2]):
    x = al(f'titan_1x2_{mid}', f'https://1x2d.titan007.com/{mid}.js', f'https://1x2.titan007.com/oddslist/{mid}.htm', 4000)
    out[f'titan_crown_{mid}'] = [m.start() for m in re.finditer('Crown|皇冠|SingBet|Sbobet|Bet 365|Bet365', x)][:10]
# geçmiş: eski bir maç kimliği
if ids:
    eski = str(int(ids[0]) - 400000)
    x = al(f'titan_1x2_eski_{eski}', f'https://1x2d.titan007.com/{eski}.js', f'https://1x2.titan007.com/oddslist/{eski}.htm', 3000)
    out['titan_eski_crown'] = [m.start() for m in re.finditer('Crown|皇冠|Bet 365|Bet365', x)][:10]
    al('titan_ah_eski', f'https://vip.titan007.com/AsianOdds_n.aspx?id={eski}', 'https://vip.titan007.com/', 2000)
# nowgoal
for ad, u in [('ng_ana', 'https://www.nowgoal.com/'), ('ng_live', 'https://live.nowgoal.com/'), ('ng29', 'https://www.nowgoal29.com/'),
              ('ng_data', f'https://www.nowgoal.com/gf/data/bf_en-idn.js?{int(time.time()*1000)}')]:
    al(ad, u, None, 1500)
if ids:
    for ad, u in [('ng_oddscomp', f'https://www.nowgoal.com/oddscomp/{ids[0]}'), ('ng_1x2', f'https://www.nowgoal.com/1x2/{ids[0]}.htm'),
                  ('ng_h2h', f'https://www.nowgoal.com/match/h2h-{ids[0]}')]:
        x = al(ad, u, None, 2000); out[ad + '_crown'] = [m.start() for m in re.finditer('Crown|SingBet|Bet365', x)][:10]
json.dump(out, open('crown/ozet.json', 'w'), ensure_ascii=False, indent=1)
