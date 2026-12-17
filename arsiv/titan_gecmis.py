# Pinnacle / Crown geçmiş arşivi: Titan007 maç kimliklerini yeniden eskiye tarar (1x2d.titan007.com/<id>.js)
# Her maç için Pinnacle, Crown, Bet365, Bwin, Betfair açılış + kapanış 1X2 oranları kaydedilir.
# Skorlar titan_kur.py'de Flashscore arşiviyle (betfair-ham) tarih + takım adıyla eşlenir.
# Çıktı: ham/<YYYY-MM>.json { id: {t, s, lig, h, a, o: {pn: [a1,ax,a2,k1,kx,k2], cr: [...], b365: [...], bw: [...], bf: [...]}} }
# Kullanım: python titan_gecmis.py <klasor> <dakika>
import json, os, re, sys, time, datetime, threading, requests
from concurrent.futures import ThreadPoolExecutor

OUT = sys.argv[1]; DK = float(sys.argv[2]) if len(sys.argv) > 2 else 50
BITIS = time.time() + DK * 60
os.makedirs(os.path.join(OUT, 'ham'), exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BURO = {'Pinnacle': 'pn', 'Crown': 'cr', 'Bet 365': 'b365', 'Bwin': 'bw', 'Betfair': 'bf'}
ALT_SINIR = 1000000  # bu kimliğin altına inilmez (≈ 2014)
IS = 3               # eşzamanlı istek
dpath = os.path.join(OUT, 'durum.json')
durum = json.load(open(dpath)) if os.path.exists(dpath) else {'alt': None, 'sayac': 0, 'bos': 0, 'log': []}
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

def baslangic():
    t = S.get(f'https://live.titan007.com/vbsxml/bfdata_ut.js?r=007{int(time.time()*1000)}', headers={'User-Agent': UA, 'Referer': 'https://live.titan007.com/'}, timeout=30).text
    ids = [int(x) for x in re.findall(r'A\[\d+\]="(\d{6,8})\^', t)]
    return max(ids) if ids else None

if durum['alt'] is None:
    ust = baslangic()
    if not ust: print('liste alınamadı'); sys.exit(0)
    durum['alt'] = ust; durum['ust'] = ust
aylar = {}
def ay_oku(ay):
    if ay not in aylar:
        p = os.path.join(OUT, 'ham', ay + '.json'); aylar[ay] = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    return aylar[ay]
def kaydet():
    for ay, d in aylar.items(): json.dump(d, open(os.path.join(OUT, 'ham', ay + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(durum, open(dpath, 'w'), ensure_ascii=False)

PAKET = 60; n0 = durum['sayac']; t0 = time.time(); paket = 0
with ThreadPoolExecutor(IS) as ex:
    while time.time() < BITIS and durum['alt'] > ALT_SINIR:
        ids = list(range(durum['alt'], max(ALT_SINIR, durum['alt'] - PAKET), -1))
        for mid, t in zip(ids, ex.map(al, ids)):
            if t is None: continue
            r = coz(mid, t)
            if r: ay_oku(r['t'][:7])[str(mid)] = r; durum['sayac'] += 1
        durum['alt'] = ids[-1] - 1
        paket += 1
        if paket % 25 == 0: kaydet()
kaydet()
print(f"kimlik {durum['alt']} · bu tur {durum['sayac'] - n0} maç (toplam {durum['sayac']}) · {time.time() - t0:.0f} sn", flush=True)
if durum['alt'] <= ALT_SINIR: open(os.path.join(OUT, 'TAMAM'), 'w').write('tamam')
