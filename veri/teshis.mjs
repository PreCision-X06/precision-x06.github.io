// Geçici teşhis: iki yönlü piyasaların anlamını modelle bul (19.12.2026)
const r = await fetch('https://cdnbulten.nesine.com/api/bulten/getprebultenfull', { headers: { 'user-agent': 'PreCision-X veri (github actions)', accept: 'application/json' } });
const j = await r.json(), ev = j.sg.EA.filter(e => e.TYPE === 1 && e.MA && e.MA.length);
const pN2 = m => { const a = 1 / m.OCA[0].O, b = 1 / m.OCA[1].O; return b / (a + b); };
const pmf = (l, k) => { let f = Math.exp(-l); for (let i = 0; i < k; i++) f *= l / (i + 1); return f; };
const ust = (l, sov) => { let s = 0; for (let k = 0; k <= Math.floor(sov); k++) s += pmf(l, k); return 1 - s; };
const H = { 'İY toplam': (h, a) => h * 0.45 + a * 0.45, '2Y toplam': (h, a) => (h + a) * 0.55, 'MS toplam': (h, a) => h + a, 'ev MS': (h) => h, 'dep MS': (h, a) => a, 'ev İY': h => h * 0.45, 'dep İY': (h, a) => a * 0.45 };
const S = {};
for (const e of ev) {
  const m1 = e.MA.find(m => m.MTID === 1), m12 = e.MA.find(m => m.MTID === 12 && m.SOV === 2.5); if (!m1 || !m12) continue;
  const q = m1.OCA.map(o => 1 / o.O), t = q[0] + q[1] + q[2], p1 = q[0] / t, p2 = q[2] / t, pu = pN2(m12);
  let L = 2.5; { let lo = .3, hi = 7; for (let i = 0; i < 40; i++) { const l = (lo + hi) / 2; if (ust(l, 2.5) < pu) lo = l; else hi = l; } L = (lo + hi) / 2; }
  let best = [1e9, .5]; for (let s = .1; s <= .9; s += .01) { const h = L * s, a = L - h; let P1 = 0, P2 = 0; for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) { const v = pmf(h, x) * pmf(a, y); if (x > y) P1 += v; else if (y > x) P2 += v; } const d = (P1 - p1) ** 2 + (P2 - p2) ** 2; if (d < best[0]) best = [d, s]; }
  const h = L * best[1], a = L - h;
  for (const m of e.MA) { if (m.OCA.length !== 2 || !(m.SOV === 0.5 || m.SOV === 1.5)) continue; const k = m.MTID + '@' + m.SOV, p = pN2(m), z = S[k] || (S[k] = { n: 0, e: {} }); z.n++;
    for (const [ad, f] of Object.entries(H)) { const ex = ust(f(h, a), m.SOV); z.e[ad] = (z.e[ad] || 0) + (p - ex) ** 2; } }
}
for (const [k, z] of Object.entries(S)) if (z.n > 100) { const s = Object.entries(z.e).map(([a, v]) => [a, Math.sqrt(v / z.n)]).sort((x, y) => x[1] - y[1]); console.log('ESLES', k, 'n', z.n, s.slice(0, 3).map(([a, v]) => a + ' ' + v.toFixed(3)).join(' | ')); }
