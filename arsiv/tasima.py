# Kullanıcının yüklediği arşiv dosyalarını (CSV) herkese açık depoya şifreli taşımak için.
#   anahtar : RSA anahtar çifti üretir; gizli anahtar sitenin veri anahtarıyla şifrelenip saklanır (arsiv/tasima/ozel.enc)
#   paketle : (yerelde) dosyayı xz + AES-GCM ile şifreler, AES anahtarını açık anahtarla sarar  → <dosya>.enc
#   ac      : (GitHub'da) PX_SIFRE ile gizli anahtarı açar, .enc dosyalarını çözer
import sys, os, lzma, struct
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tasima'); os.makedirs(K, exist_ok=True)
OAEP = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
cmd = sys.argv[1]
if cmd == 'anahtar':
    from buro_kur import veri_anahtari
    va = veri_anahtari()
    oz = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    pem = oz.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    iv = os.urandom(12); open(os.path.join(K, 'ozel.enc'), 'wb').write(iv + AESGCM(va).encrypt(iv, pem, None))
    open(os.path.join(K, 'acik.pem'), 'wb').write(oz.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo))
    print('anahtar çifti hazır')
elif cmd == 'paketle':
    ac = serialization.load_pem_public_key(open(os.path.join(K, 'acik.pem'), 'rb').read())
    for yol in sys.argv[2:]:
        z = lzma.compress(open(yol, 'rb').read(), preset=6); k = AESGCM.generate_key(256); iv = os.urandom(12)
        sar = ac.encrypt(k, OAEP); hedef = os.path.join(K, os.path.basename(yol) + '.enc')
        open(hedef, 'wb').write(struct.pack('<I', len(sar)) + sar + iv + AESGCM(k).encrypt(iv, z, None))
        print(hedef, os.path.getsize(hedef))
elif cmd == 'ac':
    from buro_kur import veri_anahtari
    b = open(os.path.join(K, 'ozel.enc'), 'rb').read()
    oz = serialization.load_pem_private_key(AESGCM(veri_anahtari()).decrypt(b[:12], b[12:], None), None)
    cikti = sys.argv[2]; os.makedirs(cikti, exist_ok=True)
    for ad in sorted(os.listdir(K)):
        if not ad.endswith('.csv.enc'): continue
        b = open(os.path.join(K, ad), 'rb').read(); n = struct.unpack('<I', b[:4])[0]
        k = oz.decrypt(b[4:4 + n], OAEP); iv = b[4 + n:16 + n]
        open(os.path.join(cikti, ad[:-4]), 'wb').write(lzma.decompress(AESGCM(k).decrypt(iv, b[16 + n:], None)))
        print('açıldı', ad[:-4])
