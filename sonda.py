# PreCision-X kaynak sondası: her kaynağı dener, sonucu sonuc/ klasörüne yazar
import json, os, re, time, traceback, csv, io
import requests
OUT = 'sonuc'; os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
S = requests.Session(); S.headers.update({'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9'})
OZET = {}
def kaydet(ad, veri):
    with open(f'{OUT}/{ad}', 'w', encoding='utf-8') as f:
        f.write(veri if isinstance(veri, str) else json.dumps(veri, ensure_ascii=False, indent=1))
def test(ad):
    def d(fn):
        t = time.time()
        try: OZET[ad] = {'ok': True, **(fn() or {})}
        except Exception as e: OZET[ad] = {'ok': False, 'hata': repr(e)[:400], 'iz': traceback.format_exc()[-800:]}
        OZET[ad]['sure'] = round(time.time() - t, 1)
        kaydet('ozet.json', OZET)
        return fn
    return d
def g(url, **kw):
    r = S.get(url, timeout=30, **kw); return r

@test('sofascore')
def _():
    out = {}
    r = g('https://api.sofascore.com/api/v1/sport/football/scheduled-events/2026-12-17')
    out['liste_kod'] = r.status_code
    if r.status_code != 200:
        r = g('https://www.sofascore.com/api/v1/sport/football/scheduled-events/2026-12-17'); out['liste_kod_www'] = r.status_code
    if r.status_code != 200: out['govde'] = r.text[:300]; return out
    ev = r.json().get('events', []); out['mac_sayisi'] = len(ev)
    hedef = [e for e in ev if 'Trabzon' in e['awayTeam']['name'] or 'Plock' in e['homeTeam']['name'] or 'Mardin' in e['homeTeam']['name']]
    out['bulunan'] = [(e['id'], e['homeTeam']['name'], e['awayTeam']['name'], e['tournament']['name']) for e in hedef]
    for host in ['https://api.sofascore.com', 'https://www.sofascore.com']:
        for p in ['/api/v1/odds/providers/TR/web', '/api/v1/odds/providers/GB/web']:
            try: rr = g(host + p); out[host[8:12] + p] = [rr.status_code, rr.text[:600]]
            except Exception as e: out[host + p] = repr(e)
    for e in hedef[:3]:
        for prov in [1, 3, 7]:
            rr = g(f"https://api.sofascore.com/api/v1/event/{e['id']}/odds/{prov}/all")
            kaydet(f"sofa_{e['id']}_{prov}.json", rr.text[:20000])
            out[f"odds_{e['id']}_{prov}"] = rr.status_code
    return out

@test('footballdata')
def _():
    out = {}
    for u in ['https://www.football-data.co.uk/fixtures.csv', 'https://www.football-data.co.uk/new_league_fixtures.csv']:
        r = g(u); out[u] = r.status_code
        if r.status_code == 200:
            t = r.content.decode('utf-8-sig', 'ignore'); kaydet(u.split('/')[-1], t[:30000])
            rows = list(csv.DictReader(io.StringIO(t))); out[u + '_satir'] = len(rows)
            out[u + '_sutun'] = list(rows[0].keys())[:60] if rows else []
            out[u + '_tarihler'] = sorted({x.get('Date') for x in rows})[:20]
    return out

@test('flashscore')
def _():
    out = {}
    H = {'x-fsign': 'SW9D1eZo', 'Referer': 'https://www.flashscore.com/'}
    for host in ['https://local-global.flashscore.ninja/2/x/feed/', 'https://d.flashscore.com/x/feed/', 'https://global.flashscore.ninja/2/x/feed/']:
        try:
            r = g(host + 'f_1_0_3_en_1', headers=H); out[host] = [r.status_code, len(r.text)]
            if r.status_code == 200 and len(r.text) > 1000:
                kaydet('flash_liste.txt', r.text[:60000])
                ids = re.findall(r'AA÷([A-Za-z0-9]{8})¬[^~]*?AE÷([^¬]*)¬[^~]*?AF÷([^¬]*)', r.text)
                out['ornek'] = ids[:5]; out['mac'] = len(ids)
                hed = [i for i in ids if 'Trabzon' in i[2] or 'Plock' in i[1] or 'Mardin' in i[1]]
                out['hedef'] = hed
                for mid, h, a in hed[:3]:
                    for gc in ['TR', 'GB']:
                        u = f'https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId={mid}&projectId=2&geoIpCode={gc}&geoIpSubdivisionCode={gc}1'
                        rr = g(u, headers={'Referer': 'https://www.flashscore.com/'}); out[f'odds_{mid}_{gc}'] = rr.status_code
                        kaydet(f'flash_odds_{mid}_{gc}.json', rr.text[:40000])
                break
        except Exception as e: out[host] = repr(e)
    return out

@test('betexplorer')
def _():
    out = {}
    r = g('https://www.betexplorer.com/next/soccer/'); out['liste'] = [r.status_code, len(r.text)]
    kaydet('betex_liste.html', r.text[:80000])
    m = re.findall(r'href="(/football/[^"]+/([A-Za-z0-9]{8})/)"', r.text)
    out['mac_link'] = len(m)
    hed = [x for x in m if 'trabzon' in x[0] or 'plock' in x[0] or 'mardin' in x[0]]
    out['hedef'] = hed[:3]
    for link, mid in hed[:2]:
        rr = g(f'https://www.betexplorer.com/match-odds/{mid}/1/1x2/', headers={'Referer': 'https://www.betexplorer.com' + link, 'X-Requested-With': 'XMLHttpRequest'})
        out['odds_' + mid] = rr.status_code; kaydet(f'betex_{mid}.json', rr.text[:60000])
        b365 = re.findall(r'bet365.{0,2000}', rr.text.replace('\\', ''))[:1]
        out['b365_' + mid] = b365[0][:1500] if b365 else None
    return out

def pw_test(ad, urller, metin_bul=None):
    from playwright.sync_api import sync_playwright
    out = {'istekler': []}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--disable-blink-features=AutomationControlled'])
        c = b.new_context(user_agent=UA, locale='en-US', viewport={'width': 1366, 'height': 900})
        pg = c.new_page(); govdeler = []
        def resp(r):
            u = r.url
            if r.request.resource_type in ('xhr', 'fetch') or 'api' in u:
                out['istekler'].append([r.status, r.request.resource_type, u[:300]])
                try:
                    if len(govdeler) < 40: govdeler.append({'url': u, 'ct': r.headers.get('content-type'), 'body': r.text()[:4000]})
                except Exception: pass
        pg.on('response', resp)
        for i, u in enumerate(urller):
            try:
                rr = pg.goto(u, wait_until='domcontentloaded', timeout=60000); pg.wait_for_timeout(8000)
                out[f'sayfa{i}'] = [rr.status if rr else None, pg.title()]
                txt = pg.inner_text('body')[:20000]; kaydet(f'{ad}_sayfa{i}.txt', txt)
                pg.screenshot(path=f'{OUT}/{ad}_sayfa{i}.png')
            except Exception as e: out[f'sayfa{i}'] = repr(e)[:300]
        kaydet(f'{ad}_govdeler.json', govdeler); b.close()
    return out

@test('aiscore_tarayici')
def _():
    return pw_test('aiscore', ['https://www.aiscore.com/20261217', 'https://www.aiscore.com/match-crvena-zvezda-trabzonspor/xvkjoi8e6vni879/odds'])

@test('oddsportal_tarayici')
def _():
    return pw_test('oddsportal', ['https://www.oddsportal.com/matches/football/20261217/'])

@test('flashscore_tarayici')
def _():
    return pw_test('flash', ['https://www.flashscore.com/'])

@test('ip')
def _():
    return {'ip': g('https://api.ipify.org?format=json').text}
kaydet('ozet.json', OZET)
