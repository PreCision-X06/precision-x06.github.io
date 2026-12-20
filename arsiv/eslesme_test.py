# Fizibilite: İdeal arşivi (1X2 + 2.5 açılış, isimsiz) sitedeki Bet365 açılış (D) ve kapanış (D2) arşivleriyle eşleşebiliyor mu?
# Anahtar: açılış 1/X/2 + İY/MS skor (+ sıra). Yalnız sayımlar yazılır, veri yazılmaz.
import os, re, sys, zlib, base64, collections
import numpy as np
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
html = open('index.html', encoding='utf-8').read()
m = re.search(r"const KILIT=\{tuz:'([^']+)',it:(\d+),s:'([^']+)'\}", html)
tuz, it, s = base64.b64decode(m.group(1)), int(m.group(2)), base64.b64decode(m.group(3))
k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=tuz, iterations=it).derive(os.environ['PX_SIFRE'].encode())
key = AESGCM(k).decrypt(s[:12], s[12:], None)
coz = lambda b: zlib.decompress(AESGCM(key).decrypt(b[:12], b[12:], None), -15)
def gomulu(ek):
    n = int(re.search(rf'const N{ek}=(\d+)', html).group(1))
    db = re.search(rf'[ ,]DB{ek}="([^"]+)"', html).group(1); dn = re.search(rf',DN{ek}="([^"]+)"', html).group(1)
    raw = coz(base64.b64decode(db)); names = coz(base64.b64decode(dn)).decode().split('\n')
    u = np.frombuffer(raw, np.uint16, 5 * n, 0).reshape(5, n); b8 = np.frombuffer(raw, np.int8, 4 * n, 10 * n).reshape(4, n)
    return n, u[0], u[1], u[2], u[3], u[4], b8, names
R = []
nD, a1, ax, a2, dt, tm, sD, names = gomulu('')
R.append(f'D (açılış) {nD} maç, takım adı sayısı {len(names)}, örnek ad: {names[tm[0]]!r} ... tarih aralığı gün {dt[dt>0].min()}-{dt.max()}')
b = open('ideal.bin', 'rb').read(); ham = coz(b)
nI = int(np.frombuffer(ham, np.uint32, 1, 0)[0]); OI = np.frombuffer(ham, np.uint16, 5 * nI, 4).reshape(5, nI); SI = np.frombuffer(ham, np.int8, 4 * nI, 4 + 10 * nI).reshape(nI, 4)
R.append(f'İdeal {nI} maç')
keyD = list(zip(a1.tolist(), ax.tolist(), a2.tolist(), sD[0].tolist(), sD[1].tolist(), sD[2].tolist(), sD[3].tolist()))
keyI = list(zip(OI[0].tolist(), OI[1].tolist(), OI[2].tolist(), SI[:, 0].tolist(), SI[:, 1].tolist(), SI[:, 2].tolist(), SI[:, 3].tolist()))
cD, cI = collections.Counter(keyD), collections.Counter(keyI)
tek_iki = sum(1 for k in keyI if cI[k] == 1 and cD.get(k, 0) == 1)
var = sum(1 for k in keyI if cD.get(k, 0) >= 1)
R.append(f'İdeal satırlarından anahtarı D de bulunan: {var} (%{100*var/nI:.1f}); iki tarafta da tekil (kesin eşleşme): {tek_iki} (%{100*tek_iki/nI:.1f})')
# sıra hizası: aynı sırayla mı dizilmişler? ardışık eşleşmelerde D indeksinin artışı
posD = {}
for i, kk in enumerate(keyD):
    if cD[kk] == 1: posD[kk] = i
seq = [posD[kk] for kk in keyI if cI[kk] == 1 and kk in posD]
artan = sum(1 for x, y in zip(seq, seq[1:]) if y > x)
R.append(f'Kesin eşleşmelerde D sırası artan oranı: %{100*artan/max(1,len(seq)-1):.1f} (yüksekse sıra hizasıyla belirsizler de çözülebilir)')
# kapanış D2: aynı maç kümesi mi? oa.bin açılışa bağlı (D indeksi) olduğundan D eşleşmesi yeterli
open('test_sonuc/eslesme.txt', 'w').write('\n'.join(R)); print('\n'.join(R))
