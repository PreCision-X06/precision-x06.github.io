# -*- coding: utf-8 -*-
# PreCision-X - iddaa KAPANIS arsivi (MS 1/X/2 + 2.5 Alt/Ust + IY/MS skor)
# Kaynak: Mackolik gunluk veri servisi. Tek istek = bir gunun BUTUN maclari.
# GitHub Actions icinde calisir (.github/workflows/iddaa25.yml); kaldigi gunden devam eder.
# Cikis kodu: 0 = bitti, 2 = sure doldu / eksik gun var, 3 = servis engelledi (zorlanmaz).
import csv
import gzip
import json
import os
import random
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta

# ---------------- AYARLAR ----------------
BASLANGIC = os.environ.get("PX_BAS") or "2019-08-17"   # en eski gun (oncesi hazir arsivde var)
BITIS = os.environ.get("PX_BIT") or ""   # bos = 2 gun once (gece biten maclar tamamlansin)
BEKLE = 2.5                # iki istek arasi saniye (dusurme)
SADECE_25 = True           # True: 2.5 orani olmayan maclar yazilmaz
# -----------------------------------------

SERVIS = os.environ.get("PX_SERVIS", "https://vd.mackolik.com/livedata?date={}")
KLASOR = sys.argv[1] if len(sys.argv) > 1 else "."
SURE = float(os.environ.get("PX_DK") or 30) * 60
CIKTI = os.path.join(KLASOR, "iddaa_kapanis25.csv")
HAM = os.path.join(KLASOR, "gunler")
SUTUN = ["tarih", "saat", "ulke", "lig", "ev_sahibi", "deplasman",
         "iy_ev_gol", "iy_dep_gol", "ms_ev_gol", "ms_dep_gol",
         "ms1", "ms0", "ms2", "iyms", "ust25", "alt25", "iddaa_kodu", "mac_id"]
BITTI = ("MS", "UZ", "Pen")   # UZ/Pen: skor alani 90 dakika skorudur


class Engel(Exception):
    pass


def oran(v):
    try:
        x = float(str(v).replace(",", "."))
    except ValueError:
        return None
    return x if x >= 1 else None


def yon(a, b):
    return "1" if a > b else "2" if a < b else "X"


def ayikla(j, gun):
    """Gunun JSON'undan biten futbol maclarini satira cevirir."""
    istenen = gun.strftime("%d/%m/%Y")
    satirlar, gorulen = [], set()
    for r in j.get("m") or []:
        try:
            if r[23] != 1 or r[6] not in BITTI or r[35] != istenen or r[0] in gorulen:
                continue
            iye, iyd, mse, msd = int(r[31]), int(r[32]), int(r[29]), int(r[30])
            o1, o0, o2, alt, ust = [oran(x) for x in r[18:23]]
            lig = r[36]
        except (IndexError, TypeError, ValueError):
            continue
        if iye > mse or iyd > msd or None in (o1, o0, o2):
            continue
        var25 = alt is not None and ust is not None and alt > 1 and ust > 1
        if not var25:
            if SADECE_25:
                continue
            alt = ust = ""
        gorulen.add(r[0])
        satirlar.append([gun.isoformat(), r[16], lig[1], lig[3], r[2], r[4],
                         iye, iyd, mse, msd, o1, o0, o2,
                         yon(iye, iyd) + "/" + yon(mse, msd), ust, alt, r[14], r[0]])
    return satirlar


def indir(gun):
    url = SERVIS.format(gun.strftime("%d/%m/%Y"))
    istek = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Linux; Android 14) PreCision-X arsiv",
        "Accept": "application/json", "Accept-Encoding": "gzip"})
    son = None
    for deneme in range(4):
        try:
            with urllib.request.urlopen(istek, timeout=40) as c:
                veri = c.read()
                if c.headers.get("Content-Encoding") == "gzip":
                    veri = gzip.decompress(veri)
            j = json.loads(veri.decode("utf-8"))
            if not isinstance(j.get("m"), list) or not j["m"]:
                raise ValueError("beklenmeyen yanit")
            return j
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 429):
                raise Engel("HTTP %d" % e.code)
            son = e
        except (urllib.error.URLError, OSError, ValueError, EOFError) as e:
            son = e
        time.sleep(5 * (deneme + 1))
    raise RuntimeError("%s" % son)


def yaz(yol, satirlar):
    gecici = yol + ".tmp"
    with open(gecici, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(SUTUN)
        w.writerows(satirlar)
    os.replace(gecici, yol)


def birlestir():
    hepsi = []
    for ad in sorted(os.listdir(HAM)):
        if ad.endswith(".csv"):
            with open(os.path.join(HAM, ad), encoding="utf-8-sig", newline="") as f:
                hepsi.extend(list(csv.reader(f))[1:])
    yaz(CIKTI, hepsi)
    return len(hepsi)


def main():
    os.makedirs(HAM, exist_ok=True)
    bas = datetime.strptime(BASLANGIC, "%Y-%m-%d").date()
    bit = datetime.strptime(BITIS, "%Y-%m-%d").date() if BITIS else date.today() - timedelta(days=2)
    gunler = [bit - timedelta(days=i) for i in range((bit - bas).days + 1)]  # yeniden eskiye
    kalan = [g for g in gunler if not os.path.exists(os.path.join(HAM, g.isoformat() + ".csv"))]
    print("Toplam gun: %d | kalan: %d" % (len(gunler), len(kalan)))
    t0, mac, hatali, islenen, engel = time.time(), 0, [], 0, False
    try:
        for i, g in enumerate(kalan, 1):
            if time.time() - t0 > SURE:
                break
            try:
                satir = ayikla(indir(g), g)
            except RuntimeError as e:
                hatali.append(g.isoformat())
                print(g, "atlandi:", e)
                if len(hatali) >= 10:
                    print("10 gun hata verdi, duruyorum. Sonraki calismada yeniden denenir.")
                    break
                continue
            yaz(os.path.join(HAM, g.isoformat() + ".csv"), satir)
            mac += len(satir)
            islenen += 1
            sure = (time.time() - t0) / i * (len(kalan) - i) / 60
            print("%s %4d mac | %d/%d | kalan ~%d dk" % (g, len(satir), i, len(kalan), sure))
            time.sleep(BEKLE + random.random())
    except Engel as e:
        print("\nServis simdilik izin vermiyor (%s). Zorlamiyorum." % e)
        engel = True
    except KeyboardInterrupt:
        print("\nDurduruldu.")
    print("Bu turda %d mac. Dosya: %s (toplam %d mac)" % (mac, CIKTI, birlestir()))
    if hatali:
        print("Atlanan gunler (tekrar calistirinca denenir):", ", ".join(hatali))
    if engel or len(hatali) >= 10:
        return 3
    return 0 if islenen == len(kalan) else 2


if __name__ == "__main__":
    sys.exit(main())
