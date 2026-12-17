# Pinnacle / Crown arşivi → şifreli buro_p.bin / buro_c.bin
# Titan oranları (titan-ham) + skorlar Flashscore arşivinden (betfair-ham): aynı gün (±1) + İngilizce takım adı benzerliği
# Kullanım: python titan_kur.py <titan-ham/ham> <betfair-ham/ham> <cikti_klasoru>
import sys, os, re, json, glob, datetime, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buro_kur import kur, sifrele, veri_anahtari

GURULTU = {'fc', 'fk', 'sk', 'cf', 'ac', 'afc', 'sc', 'cd', 'sv', 'if', 'bk', 'club', 'de', 'the', 'and', 'kv', 'kaa', 'as', 'ss', 'us', 'ud', 'nk', 'utd', 'united', 'w', 'women'}
def norm(s):
    s = unicodedata.normalize('NFD', str(s or '').lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ' '.join(w for w in re.sub(r'[^a-z0-9 ]+', ' ', s).split() if w not in GURULTU)
def ikili(s):
    t = f' {s} '; d = {}
    for i in range(len(t) - 1): d[t[i:i + 2]] = d.get(t[i:i + 2], 0) + 1
    return d
def benzer(a, b):
    a, b = norm(a), norm(b)
    if not a or not b: return 0.0
    if a == b: return 1.0
    ka, kb = a.replace(' ', ''), b.replace(' ', '')
    if len(ka) >= 4 and len(kb) >= 4 and (ka.startswith(kb) or kb.startswith(ka)): return 0.9
    wa, wb = a.split(), b.split(); ortak = any(len(w) >= 4 and w in wb for w in wa)
    A, B = ikili(a), ikili(b); k = sum(min(c, B.get(x, 0)) for x, c in A.items()); n = sum(A.values()) + sum(B.values())
    return max(2 * k / n, 0.75 if ortak else 0.0)

TH, FH, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
gun = {}
for yol in glob.glob(os.path.join(FH, '*.json')):
    for r in json.load(open(yol, encoding='utf-8'))['satir'].values():
        gun.setdefault(r['t'], []).append(r)
satir = {'pn': [], 'cr': []}; esles = top = 0
for yol in glob.glob(os.path.join(TH, '*.json')):
    for r in json.load(open(yol, encoding='utf-8')).values():
        top += 1; d = datetime.date.fromisoformat(r['t'])
        aday = [x for g in (-1, 0, 1) for x in gun.get(str(d + datetime.timedelta(days=g)), [])]
        if not aday: continue
        puan = sorted(((benzer(r['h'], x['h']) + benzer(r['a'], x['a']), i) for i, x in enumerate(aday)), reverse=True)
        if puan[0][0] < 1.5 or (len(puan) > 1 and puan[0][0] - puan[1][0] < 0.3): continue
        x = aday[puan[0][1]]; esles += 1
        for k in ('pn', 'cr'):
            o = r['o'].get(k)
            if o: satir[k].append({'t': x['t'], 'c': x['c'], 'l': x['l'], 'h': x['h'], 'a': x['a'], 'iy': x['iy'], 'ms': x['ms'], 'ac': o[:3], 'kp': o[3:]})
anahtar = veri_anahtari()
for k, ad in (('pn', 'p'), ('cr', 'c')):
    if not satir[k]: continue
    veri, n = kur(satir[k], False)
    open(os.path.join(OUT, f'buro_{ad}.bin'), 'wb').write(sifrele(anahtar, veri))
    print(f'{ad}: {n} maç')
print(f'titan {top} maç, skorla eşlenen {esles}')
