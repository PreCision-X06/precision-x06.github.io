# PreCision-X · Oran Hafızası

- `index.html`: site (GitHub Pages ile yayınlanır).
- `veri/`: CortenScore'dan Bet365 açılış / kapanış 1X2 + İY/MS skorlarını çeken program.
- `.github/workflows/veri.yml`: 5 dakikada bir çalışır, sonuçları `veri` dalına yazar.

Sitenin okuduğu dosyalar (`veri` dalı, `public/`):
`bugun.json`, `dun.json`, `arsiv.json`, `durum.json`, `arsiv_acilis.csv`, `arsiv_kapanis.csv`, `arsiv_tam.csv`.

Site: https://precision-x06.github.io

Gerekli gizli değerler (Settings → Secrets and variables → Actions): `CS_KEY1`, isteğe bağlı `CS_KEY2`.
