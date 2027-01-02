# Crown + Pinnacle geçmiş 2.5 Alt/Üst oranları (m.titan007.com). Maç kimlikleri titan-ham arşivinden gelir; yeniden eskiye tarar, kaldığı yerden sürer.
# Çıktı: ou/<YYYY-MM>.json { id: {cr: [ü,a,kü,ka], pn: [...]} }  (oran yoksa {}; ana çizgi 2.5 değilse adil gol beklentisiyle 2.5'e çevrilir)
# Kullanım: python titan25_gecmis.py <titan-ham/ham> <cikti_klasoru> <dakika>
import sys, os, json, glob, time, math, threading, requests
from concurrent.futures import ThreadPoolExecutor
HAM, OUT, DK = sys.argv[1], sys.argv[2], float(sys.argv[3]); BITIS = time.time() + DK * 60
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

def poi(l):
    p = [math.exp(-l)]
    for k in range(1, 16): p.append(p[-1] * l / k)
    return p
def ust(l, L):
    p = poi(l); C = (L - .25, L + .25) if (L * 2) % 1 else (L,)
    k = sum(v for h in C for g, v in enumerate(p) if g > h); y = sum(v for h in C for g, v in enumerate(p) if g < h); return k / (k + y)
def ou25(u, L, a):
    try: u, a, L = float(u) + 1, float(a) + 1, float(L)
    except (TypeError, ValueError): return None
    if not (1.05 < u < 20 and 1.05 < a < 20 and 1 <= L <= 6): return None
    if L == 2.5: return [round(u, 2), round(a, 2)]
    M = 1 / u + 1 / a; h = 1 / u / M; lo, hi = .2, 9
    for _ in range(30):
        c = (lo + hi) / 2
        if ust(c, L) < h: lo = c
        else: hi = c
    q = ust((lo + hi) / 2, 2.5); r = [round(1 / (q * M), 2), round(1 / ((1 - q) * M), 2)]
    return r if all(1.01 < x < 60 for x in r) else None
def coz(j):
    o = {}
    for c in j.get('companies') or []:
        k = {3: 'cr', 47: 'pn'}.get(c.get('companyId'))
        if not k: continue
        def sec(x, y, z):
            D = sorted((d for d in c.get('details') or [] if (d.get(y) or 0) > 0), key=lambda d: (abs(d[y] - 2.5), d.get('num', 9)))
            return ou25(D[0].get(x), D[0][y], D[0].get(z)) if D else None
        a = sec('firstHomeOdds', 'firstDrawOdds', 'firstAwayOdds'); b = sec('homeOdds', 'drawOdds', 'awayOdds')
        if a: o[k] = a + (b or a)
    return o

if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'ou'), exist_ok=True)
    bekle = [0.0]; engel = [0]; yer = threading.local()
    def al(mid):
        S = getattr(yer, 's', None) or requests.Session(); yer.s = S
        for _ in range(3):
            if time.time() > BITIS + 60 or engel[0] > 25: return None
            time.sleep(.6 + bekle[0])
            try:
                r = S.get(f'https://m.titan007.com/HandicapDataInterface.ashx?scheid={mid}&type=1&oddskind=1&isHalf=0', headers={'User-Agent': UA, 'Referer': f'https://m.titan007.com/overunder/{mid}.htm'}, timeout=30)
                if r.status_code in (403, 429, 503): bekle[0] = min(30, bekle[0] + 5); engel[0] += 1; continue
                bekle[0] = max(0, bekle[0] - .5); engel[0] = max(0, engel[0] - 1)
                return coz(r.json()) if r.status_code == 200 else None
            except ValueError: return None
            except Exception: time.sleep(4)
        return None
    n = au = kalan = 0
    with ThreadPoolExecutor(6) as ex:
        for yol in sorted(glob.glob(os.path.join(HAM, '*.json')), reverse=True):
            if time.time() > BITIS or engel[0] > 25: break
            H = json.load(open(yol, encoding='utf-8')); cik = os.path.join(OUT, 'ou', os.path.basename(yol)); V = json.load(open(cik)) if os.path.exists(cik) else {}
            L = [i for i, r in sorted(H.items(), key=lambda x: x[1]['t'], reverse=True) if i not in V and ('cr' in r['o'] or 'pn' in r['o']) and r.get('ms')]
            for k in range(0, len(L), 120):
                if time.time() > BITIS or engel[0] > 25: break
                P = L[k:k + 120]
                for i, o in zip(P, ex.map(al, P)):
                    if o is not None: V[i] = o; n += 1; au += 1 if o else 0
                    else: kalan += 1
            json.dump(V, open(cik, 'w'), separators=(',', ':')); print(os.path.basename(yol), len(V), '/', len(H), flush=True)
    if not n and not kalan and not engel[0] and time.time() < BITIS: open(os.path.join(OUT, 'TAMAM'), 'w').write('tamam\n')  # yeni maç kalmadı: zincir durur
    print(f'{n} maç tarandı, 2.5 bulunan {au}, engel {engel[0]}')
