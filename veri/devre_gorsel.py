# Devre arası tablosu (Canlı sekmesi hesabı) → PNG.  python3 devre_gorsel.py veri.json cikti.png
# Yeni görünümde bir hata olursa eski kağıt görünümü (devre_gorsel_eski.py) çizilir, mesaj resimsiz kalmaz.
import json, sys, os, runpy
BU = os.path.dirname(os.path.abspath(__file__))
try:
    sys.path.insert(0, BU); from gorsel import ciz; ciz(json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2])
except Exception as e:
    print('yeni görünüm çizilemedi, eskisi kullanılıyor:', repr(e), file=sys.stderr); runpy.run_path(os.path.join(BU, 'devre_gorsel_eski.py'), run_name='__main__')
