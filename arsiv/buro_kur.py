# Büro arşivi (Bwin, Betfair) → sitenin okuduğu şifreli buro_<k>.bin
# Anahtar: PX_SIFRE (GitHub sırrı) + index.html'deki KILIT ile çözülen veri anahtarı (site girişindekiyle aynı)
# Kullanım:
#   python buro_kur.py w buro_w.bin --csv bwin_acilis.csv bwin_kapanis.csv
#   python buro_kur.py f buro_f.bin --ham betfair-ham/ham
import sys, os, re, json, csv, zlib, base64, struct, datetime, glob
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

def veri_anahtari():
    if os.environ.get('PX_ANAHTAR_HEX'): return bytes.fromhex(os.environ['PX_ANAHTAR_HEX'])  # yalnız yerel test
    sifre = os.environ['PX_SIFRE'].encode()
    html = open(os.path.join(os.path.dirname(__file__), '..', 'index.html'), encoding='utf-8').read()
    m = re.search(r"const KILIT=\{tuz:'([^']+)',it:(\d+),s:'([^']+)'\}", html)
    tuz, it, s = base64.b64decode(m.group(1)), int(m.group(2)), base64.b64decode(m.group(3))
    k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=tuz, iterations=it).derive(sifre)
    return AESGCM(k).decrypt(s[:12], s[12:], None)  # şifre yanlışsa burada hata verir

def sifrele(anahtar, veri):
    c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(veri) + c.flush()
    iv = os.urandom(12); return iv + AESGCM(anahtar).encrypt(iv, z, None)

def f(x):
    try: v = float(x); return v if v > 1 else 0
    except (TypeError, ValueError): return 0

def skor(x):
    try:
        a, b = str(x).split('-'); a, b = int(a), int(b)
        return (a, b) if 0 <= a < 100 and 0 <= b < 100 else None
    except Exception: return None

def csv_oku(acilis, kapanis):
    satir = {}
    for yol, alan in ((acilis, 'ac'), (kapanis, 'kp')):
        with open(yol, encoding='utf-8-sig', newline='') as fh:
            for r in csv.DictReader(fh):
                k = (r['match_date'], r['home_team_name'], r['away_team_name'])
                d = satir.setdefault(k, {'t': r['match_date'], 'c': r['country_name'], 'l': r['league_name'], 'h': r['home_team_name'], 'a': r['away_team_name'],
                                         'iy': r['first_half_score'], 'ms': r['full_time_score']})
                d[alan] = [r['ft_1_odd'], r['ft_x_odd'], r['ft_2_odd']]
    return list(satir.values())

def ham_oku(klasor):
    out = []
    for yol in sorted(glob.glob(os.path.join(klasor, '*.json'))):
        for r in json.load(open(yol, encoding='utf-8'))['satir'].values():
            b = r['bf']; out.append({'t': r['t'], 'c': r['c'], 'l': r['l'], 'h': r['h'], 'a': r['a'], 'iy': r['iy'], 'ms': r['ms'],
                                     'ac': b.get('ac'), 'kp': b.get('kp'), 'acAU': b.get('acAU'), 'kpAU': b.get('kpAU'), 'acKG': b.get('acKG'), 'kpKG': b.get('kpKG')})
    return out

def tekillestir(satirlar):
    # Aynı maç (tarih + ev + deplasman) birden çok kaynak dosyada olabilir: en dolu satır kalır
    dolu = lambda r: sum(1 for k in ('ac', 'kp', 'acAU', 'kpAU', 'acKG', 'kpKG') if r.get(k))
    tek = {}
    for r in satirlar:
        k = (r['t'], str(r['h']).strip().lower(), str(r['a']).strip().lower())
        if k not in tek or dolu(r) > dolu(tek[k]): tek[k] = r
    return list(tek.values())

def kur(satirlar, gol):
    R = []
    satirlar = tekillestir(satirlar)
    for r in satirlar:
        iy, ms = skor(r['iy']), skor(r['ms'])
        ac = [f(x) for x in (r.get('ac') or [0, 0, 0])]; kp = [f(x) for x in (r.get('kp') or [0, 0, 0])]
        if not iy or not ms or not (all(ac) or all(kp)): continue
        try: g = (datetime.date.fromisoformat(r['t']) - datetime.date(1970, 1, 1)).days
        except Exception: continue
        R.append((r, iy, ms, ac, kp, g))
    R.sort(key=lambda x: x[5])
    takim, lig, ti, li = [], [], {}, {}
    def idx(d, L, v):
        if v not in d: d[v] = len(L); L.append(v)
        return d[v]
    n = len(R); ka = 17 if gol else 9
    A = [[0] * n for _ in range(ka)]; S = bytearray(4 * n)
    u = lambda v: max(0, min(65535, int(round(v * 100))))
    for i, (r, iy, ms, ac, kp, g) in enumerate(R):
        for q in range(3): A[q][i] = u(ac[q]); A[3 + q][i] = u(kp[q])
        A[6][i] = g; A[7][i] = idx(ti, takim, str(r['h'])); A[8][i] = idx(li, lig, f"{r['c']} | {r['l']}")
        if gol:
            for q, key in enumerate(('acAU', 'kpAU', 'acKG', 'kpKG')):
                v = r.get(key) or [0, 0]
                A[9 + 2 * q][i] = u(f(v[0])); A[10 + 2 * q][i] = u(f(v[1]))
        S[4 * i:4 * i + 4] = bytes([iy[0], iy[1], ms[0], ms[1]])
    tb, lb = '\n'.join(takim).encode(), '\n'.join(lig).encode()
    bas = struct.pack('<6I', 1, n, 1 if gol else 0, len(tb), len(lb), 0)
    govde = b''.join(struct.pack(f'<{n}H', *a) for a in A)
    return bas + govde + bytes(S) + tb + lb, n

if __name__ == '__main__':
    kod, cikti = sys.argv[1], sys.argv[2]
    if sys.argv[3] == '--csv': satir = csv_oku(sys.argv[4], sys.argv[5]); gol = False
    else: satir = ham_oku(sys.argv[4]); gol = True
    veri, n = kur(satir, gol)
    open(cikti, 'wb').write(sifrele(veri_anahtari(), veri))
    print(f'{kod}: {n} maç → {cikti} ({os.path.getsize(cikti) / 1e6:.1f} MB)')
