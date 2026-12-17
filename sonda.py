# football-data.co.uk: 20 lig, 2012/13-2026/27 sezonları → korner arşivi (test için)
import io, os, time, requests, pandas as pd
os.makedirs('kor_veri', exist_ok=True)
LIG = "E0 E1 E2 E3 EC SC0 SC1 D1 D2 I1 I2 SP1 SP2 F1 F2 N1 B1 P1 T1 G1".split()
SEZ = [f"{y%100:02d}{(y+1)%100:02d}" for y in range(2012, 2027)]
P = []
for s in SEZ:
    for l in LIG:
        try:
            r = requests.get(f"https://www.football-data.co.uk/mmz4281/{s}/{l}.csv", timeout=30)
            if r.status_code != 200: print('yok', s, l, r.status_code); continue
            d = pd.read_csv(io.StringIO(r.content.decode('latin-1')), on_bad_lines='skip'); d['Lig'] = l; d['Sezon'] = s; P.append(d)
        except Exception as e: print('hata', s, l, e)
        time.sleep(0.2)
df = pd.concat(P, ignore_index=True)
keep = [c for c in ['Lig','Sezon','Date','Time','HomeTeam','AwayTeam','FTHG','FTAG','HTHG','HTAG','HS','AS','HST','AST','HC','AC',
        'B365H','B365D','B365A','AvgH','AvgD','AvgA','BbAvH','BbAvD','BbAvA','B365>2.5','B365<2.5','Avg>2.5','Avg<2.5','BbAv>2.5','BbAv<2.5',
        'B365CH','B365CD','B365CA','B365C>2.5','B365C<2.5'] if c in df.columns]
df[keep].to_csv('kor_veri/fd_korner.csv.gz', index=False)
print(len(df), df.groupby('Lig').HC.count().to_dict())
