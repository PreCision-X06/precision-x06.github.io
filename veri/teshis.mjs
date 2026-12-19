// Geçici teşhis: Nesine ilk yarı alt/üst piyasası (19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json(), ev = j.sg.EA.filter(e => e.TYPE === 1 && e.MA && e.MA.length), T = {};
for (const e of ev) for (const m of e.MA) { if (m.OCA.length !== 2 || m.SOV == null || m.SOV === 0) continue; const k = m.MTID + '@' + m.SOV; const t = T[k] || (T[k] = { n: 0, a: 0, b: 0, ad: m.MN || m.N || '' }); t.n++; t.a += m.OCA[0].O; t.b += m.OCA[1].O; }
console.log('PIYASA', Object.entries(T).filter(([k, t]) => t.n > 50).map(([k, t]) => `${k} n=${t.n} N1ort=${(t.a / t.n).toFixed(2)} N2ort=${(t.b / t.n).toFixed(2)} ${t.ad}`).join('\n'));
console.log('ornek', JSON.stringify(ev[0].MA.map(m => [m.MTID, m.SOV, m.OCA.map(o => o.N + ':' + o.O).join(' ')])).slice(0, 2500));
