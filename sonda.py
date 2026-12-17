import json, os, re, requests
os.makedirs('crown', exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://live.titan007.com/'}
r = requests.get('https://bf.titan007.com/football/Over_20241215.htm', headers=H, timeout=30); r.encoding = r.apparent_encoding or 'utf-8'
t = r.text; open('crown/over.html', 'w', encoding='utf-8').write(t)
i = t.find('2601491'); open('crown/over_kesit.txt', 'w', encoding='utf-8').write(t[max(0, i - 3000):i + 3000])
