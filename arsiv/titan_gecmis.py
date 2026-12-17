# Pinnacle / Crown geçmiş arşivi: Titan007 günlük sonuç sayfalarını (bf.titan007.com) dünden geriye tarar, her biten maçın oran dosyasını alır (1x2d.titan007.com/<id>.js)
# Her maç için Pinnacle, Crown, Bet365, Bwin, Betfair açılış + kapanış 1X2 oranları kaydedilir.
# Skorlar (MS, İY) Titan'ın sonuç sayfasından gelir.
# Çıktı: ham/<YYYY-MM>.json { id: {t, s, lig, h, a, o: {pn: [a1,ax,a2,k1,kx,k2], cr: [...], b365: [...], bw: [...], bf: [...]}} }
# Kullanım: python titan_gecmis.py <klasor> <dakika>
import json, os, re, sys, time, datetime, threading, requests
from concurrent.futures import ThreadPoolExecutor

OUT = sys.argv[1]; DK = float(sys.argv[2]) if len(sys.argv) > 2 else 50
BITIS = time.time() + DK * 60
os.makedirs(os.path.join(OUT, 'ham'), exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BURO = {'Pinnacle': 'pn', 'Crown': 'cr', 'Bet 365': 'b365', 'Bwin': 'bw', 'Betfair': 'bf'}
IS = 6               # eşzamanlı istek
dpath = os.path.join(OUT, 'durum.json')
durum = json.load(open(dpath)) if os.path.exists(dpath) else {'gun': None, 'sayac': 0, 'log': []}
if 'gun' not in durum: durum = {'gun': None, 'sayac': 0, 'log': []}
kilit = threading.Lock(); S = requests.Session(); bekle = [0.0]

def al(mid):
    for dene in range(3):
        time.sleep(0.6 + bekle[0])
        try:
            r = S.get(f'https://1x2d.titan007.com/{mid}.js', headers={'User-Agent': UA, 'Referer': f'https://1x2.titan007.com/oddslist/{mid}.htm'}, timeout=30)
            if r.status_code in (403, 429, 503):
                bekle[0] = min(30, bekle[0] + 5); continue
            bekle[0] = max(0, bekle[0] - 0.5); r.encoding = 'utf-8'
            return r.text if r.status_code == 200 else ''
        except Exception: time.sleep(5)
    return None

def coz(mid, t):
    if not t or 'game=Array' not in t: return None
    v = lambda k: (re.search(rf'var {k}="([^"]*)"', t) or [None, ''])[1]
    mt = v('MatchTime')  # "2026,12-1,17,14,15,00" (UTC, ay = 12-1 biçiminde)
    m = re.match(r'(\d{4}),(\d+)-1,(\d+),(\d+),(\d+)', mt)
    if not m: return None
    ko = datetime.datetime(int(m[1]), int(m[2]), int(m[3]), int(m[4]), int(m[5])) + datetime.timedelta(hours=3)  # İstanbul
    g = re.search(r'game=Array\(([\s\S]*?)\);', t)
    o = {}
    for s in re.findall(r'"([^"]*)"', g.group(1) if g else ''):
        p = s.split('|')
        if len(p) > 12 and p[2] in BURO:
            try: x = [float(p[i]) for i in (3, 4, 5, 10, 11, 12)]
            except ValueError: continue
            if all(y > 1 for y in x): o[BURO[p[2]]] = x
    if 'pn' not in o and 'cr' not in o: return None
    return {'t': ko.strftime('%Y-%m-%d'), 's': ko.strftime('%H:%M'), 'lig': v('matchname'), 'h': v('hometeam'), 'a': v('guestteam'), 'o': o}

def gun_listesi(d):
    # bf.titan007.com günlük sonuç sayfası: biten maçlar (kimlik, MS, İY)
    for dene in range(3):
        try:
            r = S.get(f'https://bf.titan007.com/football/Over_{d:%Y%m%d}.htm', headers={'User-Agent': UA, 'Referer': 'https://live.titan007.com/'}, timeout=40)
            r.encoding = r.apparent_encoding or 'utf-8'; t = r.text; break
        except Exception: time.sleep(5); t = ''
    out = []
    for m in re.finditer(r"sId='(\d+)'[^>]*>(.*?)</tr>", t, re.S):
        sat = m.group(2)
        if '完' not in sat: continue
        ms = re.search(r"showgoallist\(\d+\)'><font[^>]*>(\d+)</font>-<font[^>]*>(\d+)</font>", sat)
        iy = re.search(r"</td><td><font[^>]*>(\d+)</font>-<font[^>]*>(\d+)</font></td><td id='hdp", sat)
        if ms: out.append((int(m.group(1)), f'{ms[1]}-{ms[2]}', f'{iy[1]}-{iy[2]}' if iy else None))
    return out

if durum.get('gun') is None:
    durum['gun'] = str(datetime.date.today() - datetime.timedelta(days=1))
aylar = {}
def ay_oku(ay):
    if ay not in aylar:
        p = os.path.join(OUT, 'ham', ay + '.json'); aylar[ay] = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    return aylar[ay]
def kaydet():
    for ay, d in aylar.items(): json.dump(d, open(os.path.join(OUT, 'ham', ay + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(durum, open(dpath, 'w'), ensure_ascii=False)

n0 = durum['sayac']; t0 = time.time()
def isle(x):
    mid, ms, iy = x
    t = al(mid); r = coz(mid, t) if t else None
    if r: r['ms'] = ms; r['iy'] = iy
    return mid, r
with ThreadPoolExecutor(IS) as ex:
    while time.time() < BITIS:
        d = datetime.date.fromisoformat(durum['gun'])
        if d < datetime.date(2014, 1, 1): open(os.path.join(OUT, 'TAMAM'), 'w').write('tamam'); break
        L = gun_listesi(d)
        for mid, r in ex.map(isle, L):
            if r: ay_oku(r['t'][:7])[str(mid)] = r; durum['sayac'] += 1
        if time.time() > BITIS + 120: break  # gün yarıda kesildiyse yine de kaydet ve sonraki turda baştan al
        durum['gun'] = str(d - datetime.timedelta(days=1)); kaydet()
        print(d, len(L), 'maç', flush=True)
kaydet()
print(f"gün {durum['gun']} · bu tur {durum['sayac'] - n0} maç (toplam {durum['sayac']}) · {time.time() - t0:.0f} sn", flush=True)
