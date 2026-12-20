// Handikap keşfi (tek seferlik): Nesine / Flashscore / Titan007 handikap pazarlarının yapısını çıkarır.
// Çıktı: handikap_sonuc/probe.txt
import fs from 'node:fs';
import { feedAyristir } from './flash.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const out = [];
const yaz = (...a) => { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); out.push(s); console.log(s); };
const al = async (u, h = {}) => { const r = await fetch(u, { headers: { 'user-agent': UA, ...h } }); return { st: r.status, txt: await r.text() }; };
const bekle = ms => new Promise(r => setTimeout(r, ms));

// ---------------- Nesine
try {
  yaz('==== NESINE ====');
  const r = await al('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { accept: 'application/json' });
  const j = JSON.parse(r.txt);
  yaz('top keys', Object.keys(j), 'sg keys', Object.keys(j.sg || {}));
  const ev = (j.sg.EA || []).filter(e => e.TYPE === 1 && e.MA && e.MA.length);
  yaz('futbol maç', ev.length);
  if (ev[0]) { yaz('EA ornek keys', Object.keys(ev[0])); yaz('MA ornek', ev[0].MA[0]); }
  const mt = new Map();
  for (const e of ev.slice(0, 300)) for (const m of e.MA) {
    const k = m.MTID; const x = mt.get(k) || { n: 0, sov: new Set(), ns: new Set(), ornek: null };
    x.n++; x.sov.add(m.SOV); for (const o of m.OCA || []) x.ns.add(o.N);
    if (!x.ornek) x.ornek = { mac: e.HN + ' - ' + e.AN, ms: (e.MA.find(y => y.MTID === 1) || {}).OCA?.map(o => o.O), m };
    mt.set(k, x);
  }
  for (const [k, x] of [...mt].sort((a, b) => a[0] - b[0]))
    yaz('MTID', k, 'adet', x.n, 'SOV', [...x.sov].slice(0, 12), 'N', [...x.ns], 'ornek', x.ornek.mac, 'MS', x.ornek.ms, 'OCA', (x.ornek.m.OCA || []).map(o => [o.N, o.O]), 'SOV', x.ornek.m.SOV);
  // pazar adları başka yerde mi?
  for (const k of Object.keys(j.sg || {})) if (k !== 'EA') yaz('sg.' + k, JSON.stringify(j.sg[k]).slice(0, 400));
} catch (e) { yaz('nesine hata', String(e)); }

// ---------------- Flashscore
try {
  yaz('==== FLASHSCORE ====');
  const f = await al('https://global.flashscore.ninja/2/x/feed/f_1_0_3_en_1', { referer: 'https://www.flashscore.com/', 'x-fsign': 'SW9D1eZo' });
  const L = feedAyristir(f.txt).filter(x => x.ko > Date.now() + 3600e3).slice(0, 8);
  yaz('feed', f.st, 'mac', L.length);
  const tipler = new Map(); let ornekAH = null, ornekEH = null;
  for (const m of L) {
    await bekle(400);
    for (const geo of ['DE', 'GB']) {
      const r = await al(`https://global.ds.lsapp.eu/odds/pq_graphql?_hash=oce&eventId=${m.id}&projectId=2&geoIpCode=${geo}&geoIpSubdivisionCode=${geo}1`, { referer: 'https://www.flashscore.com/', origin: 'https://www.flashscore.com' });
      let j; try { j = JSON.parse(r.txt); } catch { yaz('odds parse yok', r.st, r.txt.slice(0, 200)); continue; }
      for (const b of j?.data?.findOddsByEventId?.odds || []) {
        const k = b.bettingType + '|' + b.bettingScope; const s = tipler.get(k) || new Set(); s.add(b.bookmakerId); tipler.set(k, s);
        if (b.bookmakerId === 16 && b.bettingScope === 'FULL_TIME') {
          if (/ASIAN/.test(b.bettingType) && !ornekAH) ornekAH = { mac: m.ev + ' - ' + m.dep, odds: b.odds.slice(0, 12) };
          if (/EUROPEAN|HANDICAP/.test(b.bettingType) && !/ASIAN/.test(b.bettingType) && !ornekEH) ornekEH = { mac: m.ev + ' - ' + m.dep, odds: b.odds.slice(0, 12) };
        }
      }
    }
  }
  for (const [k, s] of tipler) yaz('tip', k, 'bürolar', [...s]);
  yaz('Bet365 AH ornek', ornekAH); yaz('Bet365 EH ornek', ornekEH);
} catch (e) { yaz('flash hata', String(e)); }

// ---------------- Titan007
try {
  yaz('==== TITAN ====');
  const r = await al(`https://live.titan007.com/vbsxml/bfdata_ut.js?r=007${Date.now()}`, { referer: 'https://live.titan007.com/' });
  const A = [...r.txt.matchAll(/A\[\d+\]="([^"]*)"/g)].map(m => m[1]);
  yaz('liste', r.st, 'mac', A.length); for (const a of A.slice(0, 3)) yaz('A', a);
  const id = A[0] ? A[0].split('^')[0] : null;
  if (id) for (const u of [
    `https://vip.titan007.com/AsianOdds_n.aspx?id=${id}`,
    `https://vip.titan007.com/changeDetail/handicap.aspx?id=${id}&companyID=3&l=0`,
    `https://vip.titan007.com/changeDetail/handicap.aspx?id=${id}&companyID=177&l=0`,
    `https://odds.titan007.com/AsianOdds_n.aspx?id=${id}`,
    `https://1x2d.titan007.com/${id}.js`,
  ]) {
    await bekle(500);
    try { const x = await al(u, { referer: 'https://live.titan007.com/' }); yaz('URL', u, x.st, x.txt.replace(/\s+/g, ' ').replace(/<script[\s\S]*?<\/script>/g, '').slice(0, 1500)); } catch (e) { yaz('URL', u, 'hata', String(e)); }
  }
} catch (e) { yaz('titan hata', String(e)); }

fs.mkdirSync('handikap_sonuc', { recursive: true });
fs.writeFileSync('handikap_sonuc/probe.txt', out.join('\n'));
