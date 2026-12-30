# İkiz maç tablosu + skor olasılıkları → PNG.  python3 surpriz_gorsel.py veri.json cikti.png
# Yeni görünümde bir hata olursa eski kağıt görünümü (surpriz_gorsel_eski.py) çizilir, mesaj resimsiz kalmaz.
import json, sys, os, runpy
BU = os.path.dirname(os.path.abspath(__file__))
try:
    sys.path.insert(0, BU); from gorsel import ciz; ciz(json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2])
except Exception as e:
    print('yeni görünüm çizilemedi, eskisi kullanılıyor:', repr(e), file=sys.stderr); runpy.run_path(os.path.join(BU, 'surpriz_gorsel_eski.py'), run_name='__main__')
