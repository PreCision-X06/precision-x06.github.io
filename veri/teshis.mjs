// Geçici teşhis: Nesine lig adları (kullanıcı onaylı, 19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json(), say = {};
for (const e of j.sg.EA) if (e.TYPE === 1 && e.MA && e.MA.length) say[e.LC] = (say[e.LC] || 0) + 1;
const L = j.sg.LA.filter(l => say[l.LID]).map(l => `${l.CC}|${l.N}|${say[l.LID]}`);
console.log('LIGLER', L.length); console.log(L.join('\n'));
