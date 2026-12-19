// Geçici teşhis: Nesine bülten doğrulama (kullanıcı onaylı, 19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json();
console.log('sg anahtarları', Object.keys(j.sg), 'nsn', JSON.stringify(j.nsn).slice(0, 300));
for (const k of Object.keys(j.sg)) if (k !== 'EA') console.log(k, Array.isArray(j.sg[k]) ? j.sg[k].length : typeof j.sg[k], JSON.stringify(j.sg[k]).slice(0, 600));
const ev = j.sg.EA.filter(e => e.MA && e.MA.length && e.TYPE === 1);
const m3 = ev.find(e => String(e.C) === '3392641'); console.log('Marsilya kadın:', m3 && JSON.stringify({ C: m3.C, HN: m3.HN, AN: m3.AN, T: m3.T, LC: m3.LC, ms: m3.MA.find(m => m.MTID === 1)?.OCA, au: m3.MA.find(m => m.MTID === 12 && m.SOV === 2.5)?.OCA, kg: m3.MA.find(m => m.MTID === 38)?.OCA }));
// tutarlılık: 2.5 Üst düşükse KG Var düşük olmalı
const x = [], y = [], mar = [];
for (const e of ev) { const a = e.MA.find(m => m.MTID === 12 && m.SOV === 2.5), k = e.MA.find(m => m.MTID === 38), s = e.MA.find(m => m.MTID === 1);
  if (s) mar.push(s.OCA.reduce((t, o) => t + 1 / o.O, 0));
  if (a && k) { x.push(a.OCA[1].O); y.push(k.OCA[0].O); } }
const ort = v => v.reduce((a, b) => a + b, 0) / v.length, mx = ort(x), my = ort(y);
const kor = x.reduce((t, v, i) => t + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((t, v) => t + (v - mx) ** 2, 0) * y.reduce((t, v) => t + (v - my) ** 2, 0));
console.log('2.5 N2 ile KG N1 korelasyonu', kor.toFixed(3), 'n', x.length, '1X2 marj ort', ort(mar).toFixed(3), 'TYPE=1 maç', ev.length);
