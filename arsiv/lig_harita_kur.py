# Lig adı haritası → lig_harita.json (site lig filtresi: bülten adı → her büronun kendi arşiv dili)
#   tr: "Ülke|Lig" (Maçkolik/Nesine bülteni, Türkçe) → [Flashscore adı "Country | League"]  (Bet365, Bwin, Betfair arşiv dili)
#   tt: "Country | League" (Flashscore) → [Titan adı]                                       (Pinnacle, Crown arşiv dili)
# Eşleme ada göre değil, aynı maçlara göre çıkarılır.
# Kullanım: python lig_harita_kur.py <veri-dal/kv> <betfair-ham/ham> <titan-ham/ham> <cikti.json>
import sys, os, re, json, glob, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buro_kur import benzer, sade

def taban(l):  # aşama / grup ekleri atılır: "Serie D - Group A" → "Serie D" (sitedeki ligTaban ile aynı)
    l = l.split(' - ')[0].strip(); l = re.sub(r'\s+(?:(?:Red|White)\s+)?Group(?:\s+.*)?$', '', l); return l.rstrip('.').strip()
def fs_ad(c, l): return c.strip().upper() + ' | ' + taban(l)

if __name__ == '__main__':
    KV, BF, TT, OUT = sys.argv[1:5]
    ulke, F = {}, []
    for y in glob.glob(BF + '/*.json'):
        for r in json.load(open(y, encoding='utf-8'))['satir'].values():
            ulke[r['c'].upper()] = r['c']; F.append(r)
    tr = collections.defaultdict(collections.Counter)
    for y in glob.glob(KV + '/fs_feed_*.json'):
        feed = {e['id']: e['lig'] for e in json.load(open(y, encoding='utf-8'))['e']}
        g = os.path.join(KV, os.path.basename(y).replace('fs_feed_', 'gun_'))
        if not os.path.exists(g): continue
        for m in json.load(open(g, encoding='utf-8'))['m'].values():
            if m.get('fs') in feed and ': ' in feed[m['fs']]:
                c, l = feed[m['fs']].split(': ', 1); tr[m['c'] + '|' + m['l']][fs_ad(c, l)] += 1
    # Tek tük yanlış maç eşleşmeleri elenir: adın en sık karşılığının %20'sinden az geçenler alınmaz; ülkesi tutmayan tekil kayıt da
    TR, ulkeler = {}, collections.defaultdict(collections.Counter)
    for k, v in tr.items():
        for a, n in v.items(): ulkeler[k.split('|')[0]][a.split(' | ')[0]] += n
    for k, v in tr.items():
        if re.search(r'Genç|Kadın', k): v = {a: n for a, n in v.items() if re.search(r'Women|WSL|Primavera|Youth|U\d\d', a)}
        if not v: continue
        en = ulkeler[k.split('|')[0]].most_common(1)[0][0]; v = {a: n for a, n in v.items() if a.split(' | ')[0] == en}
        if v: TR[k] = [a for a, n in sorted(v.items(), key=lambda x: -x[1]) if n >= 0.2 * max(v.values())]
    # Bültende bu aralar maçı olmayan büyük ligler: mackolik.mjs'deki elle yazılmış ING listesi
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'veri', 'mackolik.mjs'), encoding='utf-8').read()
    for k, c, l in re.findall(r"'([^'|]+\|[^'|]+)': \['([^']+)', '([^']+)'\]", src[src.index('const ING = {'):src.index('const ingLig')]): TR.setdefault(k, [fs_ad(c, 'Ligue 3' if (c, l) == ('France', 'National') else l)])
    # Flashscore ↔ Titan: aynı gün + İY + MS + benzer takım adları
    ix, bilgi = collections.defaultdict(list), collections.defaultdict(lambda: [set(), []])
    for y in glob.glob(TT + '/*.json'):
        for r in json.load(open(y, encoding='utf-8')).values():
            b = bilgi[r['lig']]; b[0].add(sade(r['h'])); b[1].append(r['t'])
            if r.get('iy') and r.get('ms'): ix[(r['t'], r['iy'], r['ms'])].append(r)
    es, say = collections.defaultdict(collections.Counter), 0
    for r in F:
        for t in ix.get((r['t'], r['iy'], r['ms']), ()):
            if (sade(r['h'])[:3] == sade(t['h'])[:3] or sade(r['a'])[:3] == sade(t['a'])[:3]) and min(benzer(r['h'], t['h']), benzer(r['a'], t['a'])) >= 0.75:
                es[fs_ad(r['c'], r['l'])][t['lig']] += 1; say += 1; break
    T = {}
    for k, v in es.items():
        top = sum(v.values()); a = [x for x, n in v.most_common() if n >= 3 and n >= 0.05 * top]
        if a: T[k] = a
    # Titan'ın sonradan değiştirdiği adlar (ör. "J1 League" → "Japan J1 League"): takımları aynı, tarihleri peş peşe olan ad da eklenir
    U = {x: (b[0], min(b[1]), max(b[1])) for x, b in bilgi.items() if len(b[1]) >= 40 and len(b[0]) >= 8}; ad_ek = 0; sahip = {x for a in T.values() for x in a}
    for k, a in T.items():
        for x in list(a):
            if x not in U: continue
            tk, bas, _ = U[x]
            for y, (t2, _, son) in U.items():
                if y not in sahip and son <= bas and len(tk & t2) >= 0.6 * max(len(tk), len(t2)): a.append(y); sahip.add(y); ad_ek += 1; print('  eski ad:', y, '→', x)
    json.dump({'tr': dict(sorted(TR.items())), 'tt': dict(sorted(T.items()))}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'bülten adı {len(TR)}, Flashscore→Titan {len(T)} lig ({say} ortak maç)')
