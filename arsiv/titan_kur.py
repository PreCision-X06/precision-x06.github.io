# Pinnacle / Crown arşivi → şifreli buro_p.bin / buro_c.bin
# Titan oranları + skorlar (titan-ham)
# 2.5 Alt/Üst: titan25-ham (titan25_gecmis.py) · günlük canlı kayıtlar: veri dalı kv
# Kullanım: python titan_kur.py <titan-ham/ham> <cikti_klasoru> [--ou titan25-ham/ou] [--kv veri-dal/kv]
import sys, os, re, json, glob, datetime, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buro_kur import kur, sifrele, veri_anahtari, tekillestir, birlestir, kv_oku, dortlu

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

TH, OUT = sys.argv[1], sys.argv[2]
sec = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None
OU = {}
for yol in glob.glob(os.path.join(sec('--ou') or '/yok', '*.json')): OU.update(json.load(open(yol, encoding='utf-8')))
satir = {'pn': [], 'cr': []}; top = 0
for yol in glob.glob(os.path.join(TH, '*.json')):
    for mid, r in json.load(open(yol, encoding='utf-8')).items():
        top += 1
        if not r.get('ms') or not r.get('iy'): continue
        for k in ('pn', 'cr'):
            o = r['o'].get(k)
            if o: satir[k].append({'t': r['t'], 'c': '', 'l': r['lig'], 'h': r['h'], 'a': r['a'], 'iy': r['iy'], 'ms': r['ms'], 'ac': o[:3], 'kp': o[3:], 'acAU': ((OU.get(mid) or {}).get(k) or [None] * 4)[:2], 'kpAU': ((OU.get(mid) or {}).get(k) or [None] * 4)[2:]})
anahtar = veri_anahtari()
for k, ad in (('pn', 'p'), ('cr', 'c')):
    if not satir[k]: continue
    S = tekillestir(satir[k])
    if sec('--kv'): birlestir(S, kv_oku(sec('--kv'), {'p': 'pinnacle', 'c': 'crown'}[ad]))
    au = sum(1 for r in S if dortlu(r.get('ac')) and dortlu(r.get('acAU')))
    veri, n = kur(S, au > 0, False)
    open(os.path.join(OUT, f'buro_{ad}.bin'), 'wb').write(sifrele(anahtar, veri))
    print(f'{ad}: {n} maç, 2.5 açılışı bilinen {au}')
print(f'titan {top} maç')
