// Geçici teşhis: hangi piyasa İY 0.5 / İY 1.5? (19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json(), ev = j.sg.EA.filter(e => e.TYPE === 1 && e.MA && e.MA.length);
const pU = m => { const a = 1 / m.OCA[0].O, b = 1 / m.OCA[1].O; return b / (a + b); }; // N2 = Üst varsayımı
const pois = (l, k) => { let s = 0, f = Math.exp(-l); for (let i = 0; i < k; i++) { s += f; f *= l / (i + 1); } return 1 - s; };
const sonuc = {};
for (const e of ev) {
  const m12 = e.MA.find(m => m.MTID === 12 && m.SOV === 2.5); if (!m12) continue;
  const p = pU(m12); let lo = 0.2, hi = 6; for (let i = 0; i < 40; i++) { const l = (lo + hi) / 2; if (pois(l, 3) < p) lo = l; else hi = l; } const L = (lo + hi) / 2;
  for (const [id, sov, beklenen] of [[256, 0.5, pois(L * 0.45, 1)], [14, 1.5, pois(L * 0.45, 2)], [29, 1.5, pois(L * 0.45, 2)], [20, 1.5, pois(L * 0.45, 2)], [29, 1.5, pois(L * 0.55, 2)], [455, 0.5, pois(L * 0.45, 1)], [457, 0.5, pois(L * 0.45, 1)], [11, 1.5, pois(L, 2)]]) {
    const m = e.MA.find(x => x.MTID === id && x.SOV === sov); if (!m || m.OCA.length !== 2) continue;
    const k = id + '@' + sov + ' (' + beklenen.toFixed(0) + ')'; const s = sonuc[id + '@' + sov] || (sonuc[id + '@' + sov] = { n: 0, gercek: 0, iy: 0, ikiy: 0, ms: 0 });
    s.n++; s.gercek += pU(m); s.iy += pois(L * 0.45, sov === 0.5 ? 1 : 2); s.ikiy += pois(L * 0.55, sov === 0.5 ? 1 : 2); s.ms += pois(L, sov === 0.5 ? 1 : 2);
  }
}
for (const [k, s] of Object.entries(sonuc)) console.log('SONUC', k, 'n', s.n, 'piyasa', (s.gercek / s.n).toFixed(3), 'İY tahmini', (s.iy / s.n).toFixed(3), '2Y tahmini', (s.ikiy / s.n).toFixed(3), 'MS tahmini', (s.ms / s.n).toFixed(3));
