// Geçici teşhis: Nesine bülten yapısı (kullanıcı onaylı, 19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json(), ev = j.sg.EA.filter(e => e.MA && e.MA.length);
console.log('maçlı etkinlik', ev.length, 'anahtarlar', Object.keys(ev[0]).join(','));
const say = {};
for (const e of ev) for (const m of e.MA) { const k = m.MTID + ' ' + (m.MN || m.N || ''); say[k] = (say[k] || 0) + 1; }
console.log(Object.entries(say).sort((a, b) => b[1] - a[1]).slice(0, 25));
const ornek = ev.find(e => /Kadın|Women/i.test(e.LN || e.ENN || '')) || ev[0];
for (const e of [ev[0], ev[1], ornek]) { const k = { ...e, MA: e.MA.filter(m => [1, 2, 3, 12, 38, 48, 450].includes(m.MTID)).slice(0, 6) }; console.log(JSON.stringify(k).slice(0, 2500)); }
console.log('kod örnekleri', ev.slice(0, 15).map(e => [e.C, e.HN, e.AN, e.D, e.T, e.LN].join('|')).join('\n'));
