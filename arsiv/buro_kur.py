# Büro arşivi (Bwin, Betfair) → sitenin okuduğu şifreli buro_<k>.bin
# Anahtar: PX_SIFRE (GitHub sırrı) + index.html'deki KILIT ile çözülen veri anahtarı (site girişindekiyle aynı)
# Kullanım:
#   python buro_kur.py w buro_w.bin --csv bwin_acilis.csv bwin_kapanis.csv
#   python buro_kur.py f buro_f.bin --ham betfair-ham/ham [--kv veri-dal/kv]
#   python buro_kur.py b25 buro_b25.bin --ham betfair-ham/ham        (Bet365: yalnız 1X2 + 2.5 kapanışı bilinen maçlar; V3 Plus kapanış ikizleri)
#   python buro_kur.py i25 buro_i25.bin --iddaa eski.csv yeni.csv          (iddaa: 1X2 + 2.5 kapanışı bilinen maçlar, 2015+; V3 Plus kapanış ikizleri)
#   python buro_kur.py w buro_w.bin --ek bwin-ham/ham [--kv veri-dal/kv]   (mevcut .bin korunur, üstüne eklenir)
import sys, os, re, json, csv, zlib, base64, struct, datetime, glob, functools, unicodedata, difflib, collections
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

def ham_oku(klasor, buro=None):
    out = []
    for yol in sorted(glob.glob(os.path.join(klasor, '*.json'))):
        for r in json.load(open(yol, encoding='utf-8'))['satir'].values():
            b = r.get(buro) if buro else r.get('bf') or r.get('bw')
            if not b: continue
            out.append({'t': r['t'], 'c': r['c'], 'l': r['l'], 'h': r['h'], 'a': r['a'], 'iy': r['iy'], 'ms': r['ms'],
                                     'ac': b.get('ac'), 'kp': b.get('kp'), 'acAU': b.get('acAU'), 'kpAU': b.get('kpAU'), 'acKG': b.get('acKG'), 'kpKG': b.get('kpKG')})
    return out

def iddaa_oku(yollar):
    out = []
    for yol in yollar:
        with open(yol, encoding='utf-8-sig', newline='') as fh:
            for r in csv.DictReader(fh):
                kp, au = [r['ms1'], r['ms0'], r['ms2']], [r['ust25'], r['alt25']]
                if r['tarih'] < '2015-01-01' or not dortlu(kp) or not dortlu(au): continue
                if not 1.05 < sum(1 / f(x) for x in au) < 1.35 or not 1.02 < sum(1 / f(x) for x in kp) < 1.45: continue  # bozuk oran
                out.append({'t': r['tarih'], 'c': r['ulke'], 'l': r['lig'], 'h': r['ev_sahibi'], 'a': r['deplasman'], 'iy': f"{r['iy_ev_gol']}-{r['iy_dep_gol']}", 'ms': f"{r['ms_ev_gol']}-{r['ms_dep_gol']}", 'kp': kp, 'kpAU': au})
    return out

def tekillestir(satirlar):
    # Aynı maç (tarih + ev + deplasman) birden çok kaynak dosyada olabilir: en dolu satır kalır
    dolu = lambda r: sum(1 for k in ('ac', 'kp', 'acAU', 'kpAU', 'acKG', 'kpKG') if r.get(k))
    tek = {}
    for r in satirlar:
        k = (r['t'], str(r['h']).strip().lower(), str(r['a']).strip().lower())
        if k not in tek or dolu(r) > dolu(tek[k]): tek[k] = r
    return list(tek.values())

GURULTU = {'fc', 'fk', 'sk', 'cf', 'ac', 'afc', 'sc', 'cd', 'sv', 'if', 'bk', 'club', 'de', 'the', 'and', 'kv', 'kaa', 'as', 'ss', 'us', 'ud', 'nk', 'utd', 'united', 'w', 'women'}
@functools.lru_cache(None)
def sade(s):
    s = unicodedata.normalize('NFD', str(s or '').lower().replace('ı', 'i')); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ' '.join(w for w in re.sub(r'[^a-z0-9 ]+', ' ', s).split() if w not in GURULTU)
def benzer(a, b):
    a, b = sade(a), sade(b)
    if not a or not b: return 0.0
    if a == b: return 1.0
    ka, kb = a.replace(' ', ''), b.replace(' ', '')
    if min(len(ka), len(kb)) >= 4 and (ka.startswith(kb) or kb.startswith(ka)): return 0.9
    return max(difflib.SequenceMatcher(None, a, b).ratio(), 0.75 if any(len(w) >= 4 and w in b.split() for w in a.split()) else 0.0)

def dortlu(o): return bool(o) and all(f(x) for x in o)
def birlestir(ana, ek):
    # ek satırlarını ana arşive ekler. Aynı maç (gün + İY + MS, ayrıca aynı oran ya da benzer ev sahibi adı) varsa yeni satır açılmaz, yalnız boş alanlar doldurulur.
    ix = collections.defaultdict(list)
    for r in ana: ix[(r['t'], r['iy'], r['ms'])].append(r)
    yeni = dolan = 0
    for e in ek:
        es = None
        for r in ix[(e['t'], e['iy'], e['ms'])]:
            ayni = any(dortlu(e.get(k)) and dortlu(r.get(k)) and all(abs(f(x) / f(y) - 1) < 0.012 for x, y in zip(e[k], r[k])) for k in ('ac', 'kp'))
            yakin = all(abs(1 / f(x) - 1 / f(y)) < 0.12 for x, y in zip(e.get('ac') or e['kp'], r.get('ac') or r['kp'])) if dortlu(e.get('ac') or e.get('kp')) and dortlu(r.get('ac') or r.get('kp')) else False
            ad = min(benzer(e['h'], r['h']), benzer(e['a'], r['a']) if r.get('a') and e.get('a') else 1)
            if (ayni and ad >= 0.45) or (yakin and ad >= 0.75): es = r; break
        if es is None: ana.append(e); ix[(e['t'], e['iy'], e['ms'])].append(e); yeni += 1; continue
        d = 0
        for k in ('ac', 'kp', 'acAU', 'kpAU', 'acKG', 'kpKG'):
            if not dortlu(es.get(k)) and dortlu(e.get(k)): es[k] = e[k]; d = 1
        dolan += d
    print(f'  birleştir: +{yeni} yeni, {dolan} maçın eksiği doldu'); return ana

def kv_oku(klasor, ad):
    # Her gün canlı kaydedilen oranlar (veri dalı kv/<büro>_arsiv_<ay>.json): t, s, ülke, lig, ev, dep, iy, ms, ac×3, kp×3, iyms, acAU×2, kpAU×2, acKG×2, kpKG×2
    out = []
    for yol in sorted(glob.glob(os.path.join(klasor, ad + '_arsiv_*.json'))):
        for r in json.load(open(yol, encoding='utf-8')):
            if len(r) < 15: continue
            r = list(r) + [''] * (23 - len(r)); al = lambda a, b: r[a:b] if dortlu(r[a:b]) else None
            out.append({'t': r[0], 'c': r[2], 'l': r[3], 'h': r[4], 'a': r[5], 'iy': r[6], 'ms': r[7], 'ac': al(8, 11), 'kp': al(11, 14), 'acAU': al(15, 17), 'kpAU': al(17, 19), 'acKG': al(19, 21), 'kpKG': al(21, 23)})
    return out

def bin_oku(yol, anahtar):
    b = open(yol, 'rb').read(); d = zlib.decompress(AESGCM(anahtar).decrypt(b[:12], b[12:], None), -15)
    _, n, fl, tl, ll, _ = struct.unpack('<6I', d[:24]); ka = 17 if fl & 1 else 9
    A = [struct.unpack_from(f'<{n}H', d, 24 + q * 2 * n) for q in range(ka)]; o = 24 + ka * 2 * n; S = d[o:o + 4 * n]; o += 4 * n
    T, L = d[o:o + tl].decode().split('\n'), d[o + tl:o + tl + ll].decode().split('\n'); out = []
    g = lambda i, *q: [A[x][i] / 100 for x in q] if all(A[x][i] > 100 for x in q) else None
    for i in range(n):
        c, _, l = L[A[8][i]].partition(' | ')
        r = {'t': (datetime.date(1970, 1, 1) + datetime.timedelta(A[6][i])).isoformat(), 'c': c, 'l': l, 'h': T[A[7][i]], 'a': '', 'iy': f'{S[4*i]}-{S[4*i+1]}', 'ms': f'{S[4*i+2]}-{S[4*i+3]}', 'ac': g(i, 0, 1, 2), 'kp': g(i, 3, 4, 5)}
        if fl & 1: r.update(acAU=g(i, 9, 10), kpAU=g(i, 11, 12), acKG=g(i, 13, 14), kpKG=g(i, 15, 16))
        out.append(r)
    return out

def kur(satirlar, gol, tek=True):
    R = []
    if tek: satirlar = tekillestir(satirlar)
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
    elif sys.argv[3] == '--ek':
        gol = True; satir = bin_oku(cikti, veri_anahtari()); n0 = len(satir); birlestir(satir, ham_oku(sys.argv[4]))
    elif sys.argv[3] == '--iddaa':
        gol = True; satir = tekillestir(iddaa_oku(sys.argv[4:]))
        if len(satir) < 200000: raise SystemExit(f'iddaa arşivi eksik ({len(satir)}), yazılmadı')
    elif kod == 'h':  # William Hill: yeterli maç birikmeden siteye kurulmaz (site düğmesi dosya varsa açılır)
        gol = True; satir = tekillestir(ham_oku(sys.argv[4], 'wh')); print('William Hill:', len(satir), 'maç')
        if len(satir) < 50000 and not os.path.exists(cikti): raise SystemExit(0)
    elif kod == 'b25': satir = [r for r in tekillestir(ham_oku(sys.argv[4], 'b365')) if dortlu(r.get('kp')) and dortlu(r.get('kpAU'))]; gol = True
    else: satir = tekillestir(ham_oku(sys.argv[4])); gol = True
    if '--kv' in sys.argv: birlestir(satir, kv_oku(sys.argv[sys.argv.index('--kv') + 1], {'w': 'bwin', 'f': 'betfair', 'h': 'williamhill'}[kod]))
    veri, n = kur(satir, gol, sys.argv[3] == '--csv')
    if sys.argv[3] == '--ek' and n < n0: raise SystemExit(f'arşiv küçülüyor ({n0} → {n}), yazılmadı')
    print(f"  2.5 açılışı bilinen: {sum(1 for r in satir if dortlu(r.get('ac')) and dortlu(r.get('acAU')))}")
    open(cikti, 'wb').write(sifrele(veri_anahtari(), veri))
    print(f'{kod}: {n} maç → {cikti} ({os.path.getsize(cikti) / 1e6:.1f} MB)')
